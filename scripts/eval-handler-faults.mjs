#!/usr/bin/env node
/**
 * eval-handler-faults — controlled handler integration for the E3 dependency
 * boundaries. Runs the REAL shipped route handlers over real HTTP against a
 * test-owned adapter that can fail a specific dependency call.
 *
 *   cd api && node --experimental-test-module-mocks --import tsx \
 *     ../scripts/eval-handler-faults.mjs
 *
 * This is CONTROLLED HANDLER INTEGRATION, not deployed-server fault injection
 * and not a browser test. It proves handler control flow at a dependency
 * boundary; it says nothing about the deployed function or the UI.
 *
 * The seam is `node:test`'s module mocking, so nothing ships: there is no
 * fault-trigger parameter, header or runtime switch in application code. The
 * superseded handler is loaded from git history rather than re-implemented, so
 * "the old rule fails this" is a fact about the real old code.
 */
import { mock } from "node:test";
import { createRequire } from "node:module";
import { execFileSync } from "node:child_process";
import { writeFileSync, mkdirSync, rmSync } from "node:fs";
import path from "node:path";

const HERE = new URL(".", import.meta.url);
const histDirs = new Set();
process.on("exit", () => { for (const d of histDirs) { try { rmSync(d, { recursive: true, force: true }); } catch { /* best effort */ } } });
// express is a dependency of the api workspace, not of scripts/, so resolve it
// from there rather than from this file's own directory.
const express = createRequire(new URL("../api/package.json", HERE))("express");
const SUPABASE_MOD = new URL("../api/_utils/supabase.ts", HERE).href;
const AUTH_MOD = new URL("../api/_utils/auth.ts", HERE).href;

const TEACHER = "teacher-under-test";
const OTHER = "a-different-teacher";

/* ── the test-owned adapter ────────────────────────────────────────────────
 * A minimal stand-in for the supabase client surface these handlers use, with
 * a call log and a per-call failure switch. Rows live in memory; storage is a
 * set of paths. Nothing here talks to a network. */
function makeAdapter(rows, objects, faults = {}) {
  const calls = [];
  const note = (action, detail) => calls.push({ action, ...detail });

  function table(name) {
    const state = { op: null, filters: [], payload: null };
    const api = {
      select() { state.op ??= "select"; return api; },
      insert(v) { state.op = "insert"; state.payload = v; return api; },
      update(v) { state.op = "update"; state.payload = v; return api; },
      delete() { state.op = "delete"; return api; },
      eq(col, val) { state.filters.push([col, "eq", val]); return api; },
      in(col, vals) { state.filters.push([col, "in", vals]); return api; },
      limit() { return api; },
      maybeSingle() { return settle(true); },
      single() { return settle(true); },
      then(res, rej) { return settle(false).then(res, rej); },
    };
    const match = (r) => state.filters.every(([c, o, v]) =>
      o === "eq" ? r[c] === v : Array.isArray(v) && v.includes(r[c]));

    async function settle(singleRow) {
      const sel = state.filters.map(([c, , v]) => `${c}=${JSON.stringify(v)}`).join("&");
      // A lookup that asks for ids by storage_path IS the alias discovery.
      const isAliasLookup = state.op === "select"
        && state.filters.some(([c]) => c === "storage_path");
      if (isAliasLookup && faults.aliasLookup) {
        note("alias_lookup", { failed: true });
        return { data: null, error: { message: "injected alias lookup failure" } };
      }
      if (state.op === "select") {
        const hit = rows.filter(match);
        note("select", { table: name, where: sel, found: hit.length });
        return { data: singleRow ? (hit[0] ?? null) : hit, error: null };
      }
      if (state.op === "delete") {
        const doomed = rows.filter(match);
        note("delete_rows", { ids: doomed.map((r) => r.id) });
        for (const r of doomed) rows.splice(rows.indexOf(r), 1);
        return { data: doomed, error: null };
      }
      if (state.op === "update") {
        if (faults.metadataWrite) {
          note("update_rows", { failed: true });
          return { data: null, error: { message: "injected metadata update failure" } };
        }
        const hit = rows.filter(match);
        note("update_rows", { ids: hit.map((r) => r.id) });
        for (const r of hit) Object.assign(r, state.payload);
        return { data: hit, error: null };
      }
      if (state.op === "insert") {
        if (faults.metadataWrite) {
          note("insert_row", { failed: true });
          return { data: null, error: { message: "injected metadata insert failure" } };
        }
        const created = { id: `row-${rows.length + 1}`, ...state.payload };
        rows.push(created);
        note("insert_row", { id: created.id });
        return { data: [created], error: null };
      }
      return { data: null, error: null };
    }
    return api;
  }

  const storage = {
    from() {
      return {
        async upload(p) {
          if (faults.storageUpload) {
            note("storage_upload", { path: p, failed: true });
            return { error: { message: "injected storage upload failure" } };
          }
          objects.add(p); note("storage_upload", { path: p });
          return { error: null };
        },
        async remove(paths) {
          note("remove_object", { paths });
          for (const p of paths) objects.delete(p);
          return { error: null };
        },
        getPublicUrl(p) { return { data: { publicUrl: `https://stub.invalid/${p}` } }; },
        async list() { return { data: [], error: null }; },
      };
    },
  };
  return { client: { from: table, storage }, calls };
}

/* ── mount a real route module on a real express app ───────────────────────
 * The mocks register ONCE (node:test refuses to re-mock a specifier), so they
 * delegate to a swappable adapter that each case sets. */
let active = null;
const delegating = {
  from: (...a) => active.client.from(...a),
  storage: { from: (...a) => active.client.storage.from(...a) },
};
mock.module(SUPABASE_MOD, {
  defaultExport: delegating,
  namedExports: { supabaseAdmin: delegating, supabaseAuth: null },
});
mock.module(AUTH_MOD, {
  namedExports: {
    requireAuth: (req, _res, next) => { req.userId = TEACHER; next(); },
    optionalAuth: (req, _res, next) => next(),
    isAdminEmail: () => false,
    canManageInvites: async () => false,
  },
});

async function mountRoute(moduleHref, adapter) {
  active = adapter;
  const mod = await import(`${moduleHref}?t=${Math.random()}`);
  const app = express();
  app.use(express.json({ limit: "8mb" }));
  app.use("/api/library", mod.default);
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** The superseded handler, taken from git history rather than re-implemented,
 *  so "the old rule fails this" is a fact about the real old code. */
function historicalRoute(sha) {
  const src = execFileSync("git", ["show", `${sha}:api/_routes/library.routes.ts`],
    { cwd: new URL("..", HERE).pathname, encoding: "utf8" });
  // Inside the api workspace so `express` resolves the same way it does for the
  // real route; under node_modules so it is gitignored. Removed on exit.
  const dir = path.join(new URL("../api/node_modules/.histroute", HERE).pathname, sha);
  mkdirSync(dir, { recursive: true });
  histDirs.add(dir);
  const f = path.join(dir, "library.routes.ts");
  // rewrite the two relative imports to absolute hrefs so the copy resolves
  writeFileSync(f, src
    .replace('from "../_utils/auth.js"', `from ${JSON.stringify(AUTH_MOD)}`)
    .replace('from "../_utils/supabase.js"', `from ${JSON.stringify(SUPABASE_MOD)}`));
  return `file://${f}`;
}

const results = [];
const check = (id, what, ok, detail = "") => {
  results.push({ id, ok });
  console.log(`  ${id.padEnd(6)} ${(ok ? "pass" : "FAIL").padEnd(5)} ${what}${detail ? "  — " + detail : ""}`);
};

const fixture = () => ({
  rows: [
    { id: "alias-a", user_id: TEACHER, storage_path: "u/t/out/page.png", filename: "page.png", source: "code-output", source_project_id: "p1" },
    { id: "alias-b", user_id: TEACHER, storage_path: "u/t/out/page.png", filename: "page.png", source: "code-output", source_project_id: "p1" },
    { id: "same-name-other-path", user_id: TEACHER, storage_path: "u/t/OTHER/page.png", filename: "page.png", source: "code-output", source_project_id: "p1" },
    { id: "other-owner", user_id: OTHER, storage_path: "u/t/out/page.png", filename: "page.png", source: "code-output", source_project_id: "p1" },
  ],
  objects: new Set(["u/t/out/page.png", "u/t/OTHER/page.png"]),
});

const CURRENT = new URL("../api/_routes/library.routes.ts", HERE).href;
const OLD_SHA = "20a91bb0"; // the candidate whose alias lookup ignored its error

async function main() {
  console.log("\ncontrolled handler integration — E3 dependency boundaries\n");
  console.log("  (real handlers, real HTTP, test-owned adapter; NOT a deployed-server");
  console.log("   fault injection and NOT a browser test)\n");

  // --- F1: alias lookup failure must abort before anything destructive -----
  for (const [label, href, expectDestructive] of [
    ["current", CURRENT, false],
    ["20a91bb0", historicalRoute(OLD_SHA), true],
  ]) {
    const { rows, objects } = fixture();
    const ad = makeAdapter(rows, objects, { aliasLookup: true });
    const srv = await mountRoute(href, ad);
    const res = await fetch(`${srv.base}/api/library/alias-a`, { method: "DELETE" });
    srv.close();
    const destructive = ad.calls.filter((c) => c.action === "remove_object" || c.action === "delete_rows");
    if (label === "current") {
      check("F1", "alias lookup failure → refuses, ZERO destructive calls",
        res.status >= 500 && destructive.length === 0, `HTTP ${res.status}, destructive=${destructive.length}`);
      check("F1b", "the shared object survives a failed lookup", objects.has("u/t/out/page.png"));
      check("F1c", "no row is removed on a failed lookup", rows.length === 4, `rows=${rows.length}`);
    } else {
      check("F1old", "the superseded handler FAILS this (control is effective)",
        destructive.length > 0 && res.status === 200,
        `HTTP ${res.status}, destructive=${destructive.length}`);
    }
    void expectDestructive;
  }

  // --- F2: healthy path deletes the whole alias set, and only it -----------
  {
    const { rows, objects } = fixture();
    const ad = makeAdapter(rows, objects);
    const srv = await mountRoute(CURRENT, ad);
    const res = await fetch(`${srv.base}/api/library/alias-a`, { method: "DELETE" });
    const body = await res.json();
    srv.close();
    const left = rows.map((r) => r.id);
    check("F2", "both aliases are deleted", res.status === 200 && !left.includes("alias-a") && !left.includes("alias-b"), `left=${left.join(",")}`);
    check("F2b", "deletedIds reports both", (body.deletedIds ?? []).includes("alias-a") && (body.deletedIds ?? []).includes("alias-b"), JSON.stringify(body.deletedIds));
    check("F2c", "same filename on ANOTHER path is untouched", left.includes("same-name-other-path"));
    check("F2d", "another owner's row is untouched", left.includes("other-owner"));
    check("F2e", "the shared object is removed exactly once",
      ad.calls.filter((c) => c.action === "remove_object").length === 1);
    check("F2f", "the other path's object survives", objects.has("u/t/OTHER/page.png"));
  }

  // --- F3: superseded rule leaves an orphan on the same fixture -----------
  {
    const { rows, objects } = fixture();
    const ad = makeAdapter(rows, objects);
    const srv = await mountRoute(historicalRoute("0835f121"), ad);
    await fetch(`${srv.base}/api/library/alias-a`, { method: "DELETE" });
    srv.close();
    const orphan = rows.some((r) => r.id === "alias-b") && !objects.has("u/t/out/page.png");
    check("F3old", "the single-alias rule orphans its sibling (control is effective)", orphan,
      orphan ? "alias-b survives with its object gone" : "no orphan produced");
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n  ${results.length - failed.length}/${results.length} passed\n`);
  if (failed.length) { console.error("HANDLER-FAULT CHECKS FAILED"); process.exit(1); }
  console.log("ALL HANDLER-FAULT CHECKS PASS");
}
main().catch((e) => { console.error(e); process.exit(1); });
