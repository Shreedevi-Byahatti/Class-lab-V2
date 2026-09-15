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
const STORAGE_MOD = new URL("../api/_utils/storage.ts", HERE).href;
const USERKEYS_MOD = new URL("../api/_utils/userKeys.ts", HERE).href;
const LIMITS_MOD = new URL("../api/_utils/limits.ts", HERE).href;
const IMAGEGEN_MOD = new URL("../api/_generation/imageGenerator.ts", HERE).href;

const TEACHER = "teacher-under-test";
const OTHER = "a-different-teacher";

/* ── the test-owned adapter ────────────────────────────────────────────────
 * A minimal stand-in for the supabase client surface these handlers use, with
 * a call log and a per-call failure switch. Rows live in memory; storage is a
 * set of paths. Nothing here talks to a network. */
function makeAdapter(rows, objects, faults = {}) {
  const calls = [];
  // exposed so the mocked storage module can see the same switches/state
  const self = { rows, objects, faults, calls };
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
        // `.single()` yields the row itself, `.select()` an array -- as supabase-js does.
        return { data: singleRow ? created : [created], error: null };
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
          objects.set(p, Buffer.alloc(0)); note("storage_upload", { path: p });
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
  self.client = { from: table, storage };
  return self;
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
mock.module(STORAGE_MOD, {
  namedExports: {
    buildStoragePath: ({ userId, projectId, folder, filename }) =>
      `users/${userId}/projects/${projectId}/${folder}/${filename}`,
    uploadToStorage: async (p, buf) => {
      if (active.faults.storageUpload) throw new Error("injected storage upload failure");
      active.objects.set(p, Buffer.from(buf));
      active.calls.push({ action: "storage_upload", path: p, bytes: buf.length });
      return { storagePath: p, publicUrl: `https://stub.invalid/${p}` };
    },
    getPublicUrl: (p) => `https://stub.invalid/${p}`,
    listStorageFolder: async () => [],
    removeStorageObjects: async () => {},
    deleteStorageFolder: async () => {},
    downloadFromStorage: async () => Buffer.alloc(0),
  },
});
mock.module(USERKEYS_MOD, { namedExports: { getEffectiveKey: async () => "stub-key" } });
// The image route's paid call and its download, stubbed: each generation yields
// a distinct marker URL, and "downloading" stores that marker as the object's
// bytes, so a later object can be told from an earlier one.
let genCounter = 0;
mock.module(IMAGEGEN_MOD, {
  namedExports: {
    generateImage: async (opts) => {
      if (active.faults.generate) throw new Error("injected generation failure");
      genCounter += 1;
      return { url: `https://fal.invalid/gen-${genCounter}`, model: opts.model ?? "nano-banana-2", costCents: 4, requestId: `req-${genCounter}` };
    },
    downloadAndStoreImage: async (sourceUrl, storagePath) => {
      active.objects.set(storagePath, Buffer.from(sourceUrl));
      active.calls.push({ action: "storage_upload", path: storagePath, from: sourceUrl });
      return { storagePath, publicUrl: `https://stub.invalid/${storagePath}` };
    },
  },
});
mock.module(LIMITS_MOD, {
  namedExports: {
    reserveTeacherAi: async () => ({ ok: true, settle: () => {} }),
  },
});
mock.module(AUTH_MOD, {
  namedExports: {
    requireAuth: (req, _res, next) => { req.userId = TEACHER; next(); },
    optionalAuth: (req, _res, next) => next(),
    isAdminEmail: () => false,
    canManageInvites: async () => false,
  },
});

async function mountRoute(moduleHref, adapter, mountPath = "/api/library") {
  active = adapter;
  const mod = await import(`${moduleHref}?t=${Math.random()}`);
  const app = express();
  app.use(express.json({ limit: "8mb" }));
  app.use(mountPath, mod.default);
  const server = app.listen(0);
  await new Promise((r) => server.once("listening", r));
  return { base: `http://127.0.0.1:${server.address().port}`, close: () => server.close() };
}

/** The superseded handler, taken from git history rather than re-implemented,
 *  so "the old rule fails this" is a fact about the real old code. */
function historicalRoute(sha, file = "library.routes.ts") {
  const src = execFileSync("git", ["show", `${sha}:api/_routes/${file}`],
    { cwd: new URL("..", HERE).pathname, encoding: "utf8" });
  // Inside the api workspace so `express` resolves the same way it does for the
  // real route; under node_modules so it is gitignored. Removed on exit.
  const dir = path.join(new URL("../api/node_modules/.histroute", HERE).pathname, sha);
  mkdirSync(dir, { recursive: true });
  histDirs.add(dir);
  const f = path.join(dir, file);
  // Rewrite every relative `../_dir/name.js` import to the absolute .ts href, so
  // the copy resolves the SAME module specifiers the mocks above are keyed on.
  writeFileSync(f, src.replace(/from "\.\.\/(_[a-z]+)\/([A-Za-z]+)\.js"/g,
    (_m, dir, name) => `from ${JSON.stringify(new URL(`../api/${dir}/${name}.ts`, HERE).href)}`));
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
  objects: new Map([["u/t/out/page.png", Buffer.from("SHARED")], ["u/t/OTHER/page.png", Buffer.from("OTHER")]]),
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

  // --- S: the SAVE route's dependency boundaries ---------------------------
  const TOOLS = new URL("../api/_routes/tools.routes.ts", HERE).href;
  const saveBody = (b64) => ({
    projectId: "p1", filename: "page.png", mimeType: "image/png",
    dataBase64: b64, kind: "image", source: "code-output",
  });
  const A_BYTES = Buffer.from("VERSION-A").toString("base64");
  const B_BYTES = Buffer.from("VERSION-B").toString("base64");

  // S1 upload fails BEFORE commit: no object, no row, API error
  {
    const ad = makeAdapter([], new Map(), { storageUpload: true });
    const srv = await mountRoute(TOOLS, ad, "/api/tools");
    const res = await fetch(`${srv.base}/api/tools/output`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(saveBody(A_BYTES)),
    });
    srv.close();
    check("S1", "upload rejected before commit → error, no object, no row",
      res.status >= 400 && ad.objects.size === 0 && ad.rows.length === 0,
      `HTTP ${res.status}, objects=${ad.objects.size}, rows=${ad.rows.length}`);
  }

  // S2 object WRITTEN then metadata fails: object exists, API fails, no row
  {
    const ad = makeAdapter([], new Map(), { metadataWrite: true });
    const srv = await mountRoute(TOOLS, ad, "/api/tools");
    const res = await fetch(`${srv.base}/api/tools/output`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify(saveBody(A_BYTES)),
    });
    srv.close();
    const wrote = [...ad.objects.keys()].some((k) => k.endsWith("page.png"));
    check("S2", "object written but metadata fails → API error, object observable, no row",
      res.status >= 400 && wrote && ad.rows.length === 0,
      `HTTP ${res.status}, objectWritten=${wrote}, rows=${ad.rows.length}`);
  }

  // S3 retry after S2 repairs the record, and the stored BYTES are the retry's
  {
    const ad = makeAdapter([], new Map(), { metadataWrite: true });
    let srv = await mountRoute(TOOLS, ad, "/api/tools");
    await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(A_BYTES)) });
    srv.close();
    ad.faults.metadataWrite = false;                       // the retry succeeds
    srv = await mountRoute(TOOLS, ad, "/api/tools");
    const res = await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(B_BYTES)) });
    srv.close();
    const key = [...ad.objects.keys()].find((k) => k.endsWith("page.png"));
    const stored = key ? ad.objects.get(key).toString() : "";
    check("S3", "retry repairs the record and the stored BYTES are the retry's",
      res.status === 200 && ad.rows.length === 1 && stored === "VERSION-B",
      `HTTP ${res.status}, rows=${ad.rows.length}, stored=${JSON.stringify(stored)}`);
  }

  // S4 a second save REPLACES rather than duplicating, bytes follow
  {
    const ad = makeAdapter([], new Map());
    let srv = await mountRoute(TOOLS, ad, "/api/tools");
    await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(A_BYTES)) });
    srv.close();
    srv = await mountRoute(TOOLS, ad, "/api/tools");
    await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(B_BYTES)) });
    srv.close();
    const key = [...ad.objects.keys()].find((k) => k.endsWith("page.png"));
    check("S4", "corrected save replaces the row and the bytes",
      ad.rows.length === 1 && ad.objects.get(key).toString() === "VERSION-B",
      `rows=${ad.rows.length}, stored=${ad.objects.get(key)?.toString()}`);
  }

  // S5 the EXISTING-row path: object write succeeds, metadata UPDATE fails,
  //    identical retry repairs the record and the stored bytes are the retry's.
  //    S2/S3 covered a fresh INSERT; a same-name row already present takes the
  //    update branch, which is the one a corrected teacher save actually uses.
  {
    const ad = makeAdapter([], new Map());
    let srv = await mountRoute(TOOLS, ad, "/api/tools");
    await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(A_BYTES)) });
    srv.close();
    const rowIdBefore = ad.rows[0]?.id;
    ad.faults.metadataWrite = true;                        // object will write; UPDATE will fail
    srv = await mountRoute(TOOLS, ad, "/api/tools");
    const failed = await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(B_BYTES)) });
    srv.close();
    const key = [...ad.objects.keys()].find((k) => k.endsWith("page.png"));
    const objAfterFail = ad.objects.get(key)?.toString();
    const rowUrlAfterFail = ad.rows[0]?.public_url;
    ad.faults.metadataWrite = false;
    srv = await mountRoute(TOOLS, ad, "/api/tools");
    const retry = await fetch(`${srv.base}/api/tools/output`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(saveBody(B_BYTES)) });
    srv.close();
    check("S5", "existing row: object written, UPDATE fails → API error; row unchanged; identical retry repairs, one row, bytes B",
      failed.status >= 400 && objAfterFail === "VERSION-B" && ad.rows.length === 1 && ad.rows[0].id === rowIdBefore
        && retry.status === 200 && ad.rows.length === 1 && ad.objects.get(key).toString() === "VERSION-B" && ad.rows[0].public_url !== rowUrlAfterFail,
      `fail HTTP ${failed.status}, objectAfterFail=${objAfterFail}, retry HTTP ${retry.status}, rows=${ad.rows.length}, sameRowId=${ad.rows[0]?.id === rowIdBefore}, urlRefreshed=${ad.rows[0]?.public_url !== rowUrlAfterFail}`);
  }

  // --- I: every AI-image generation is its OWN object and row -------------
  // Codex reproduced on staging (2026-09-15): with the cfe0e7b8 rule a
  // regeneration REPLACED the same-name row and overwrote its object, so the
  // picture the learner had kept was gone before the review card could ask,
  // and the id-keyed review never saw a new candidate.
  const imageBody = (prompt) => ({ prompt, model: "nano-banana-2", projectId: "p1", filename: "hero.png", aspectRatio: "1:1" });
  const gen = (srv, prompt) => fetch(`${srv.base}/api/tools/image`, {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(imageBody(prompt)),
  });
  const heroRows = (ad) => ad.rows.filter((r) => r.user_id === TEACHER && r.filename === "hero.png" && r.source === "ai-image");

  // I1 current handler: keep A, generate B → two rows, two ids, two objects, A's bytes untouched
  {
    genCounter = 0;
    const ad = makeAdapter([
      { id: "other-owner-hero", user_id: OTHER, storage_path: "users/o/projects/p1/assets/hero.png", public_url: "https://stub.invalid/o", filename: "hero.png", source: "ai-image", source_project_id: "p1" },
    ], new Map());
    const srv = await mountRoute(TOOLS, ad, "/api/tools");
    const ra = await (await gen(srv, "hero A")).json();
    const aPath = ra.asset?.storage_path;
    const aBytesBefore = ad.objects.get(aPath)?.toString();
    const rb = await (await gen(srv, "hero B")).json();
    srv.close();
    const mine = heroRows(ad);
    check("I1", "two generations of hero.png → two rows with distinct ids",
      mine.length === 2 && ra.asset?.id !== rb.asset?.id, `rows=${mine.length}, ids=${ra.asset?.id},${rb.asset?.id}`);
    check("I1b", "two distinct storage objects, both present",
      aPath && rb.asset?.storage_path && aPath !== rb.asset.storage_path && ad.objects.has(aPath) && ad.objects.has(rb.asset.storage_path),
      `paths=${aPath} | ${rb.asset?.storage_path}`);
    check("I1c", "the FIRST picture's bytes are untouched by the second generation",
      aBytesBefore === "https://fal.invalid/gen-1" && ad.objects.get(aPath)?.toString() === aBytesBefore,
      `before=${aBytesBefore} after=${ad.objects.get(aPath)?.toString()}`);
    check("I1d", "each response carries exactly its own row in `assets`",
      ra.assets?.length === 1 && ra.assets[0].id === ra.asset.id && rb.assets?.length === 1 && rb.assets[0].id === rb.asset.id);
    check("I1e", "another owner's same-name row is untouched",
      ad.rows.some((r) => r.id === "other-owner-hero" && r.storage_path === "users/o/projects/p1/assets/hero.png"));
    check("I1f", "rows are owned by the caller and the lesson filename stays on them",
      mine.every((r) => r.user_id === TEACHER && r.filename === "hero.png" && r.source_project_id === "p1"));
  }

  // I1old the superseded handler (cfe0e7b8) replaces the row and the object (control is effective)
  {
    genCounter = 0;
    const ad = makeAdapter([], new Map());
    const srv = await mountRoute(historicalRoute("cfe0e7b8", "tools.routes.ts"), ad, "/api/tools");
    const ra = await (await gen(srv, "hero A")).json();
    const aPath = ra.asset?.storage_path;
    const rb = await (await gen(srv, "hero B")).json();
    srv.close();
    const mine = heroRows(ad);
    const replaced = mine.length === 1 && ra.asset?.id === rb.asset?.id && aPath === rb.asset?.storage_path
      && ad.objects.get(aPath)?.toString() === "https://fal.invalid/gen-2";
    check("I1old", "the superseded handler REPLACES the kept picture in place (one id, one path, bytes now B)",
      replaced, `rows=${mine.length}, sameId=${ra.asset?.id === rb.asset?.id}, samePath=${aPath === rb.asset?.storage_path}, bytes=${ad.objects.get(aPath)?.toString()}`);
  }

  // I2 a failed generation leaves nothing behind
  {
    const ad = makeAdapter([], new Map(), { generate: true });
    const srv = await mountRoute(TOOLS, ad, "/api/tools");
    const res = await gen(srv, "hero A");
    srv.close();
    check("I2", "generation failure → API error, no row, no object",
      res.status >= 400 && ad.rows.length === 0 && ad.objects.size === 0, `HTTP ${res.status}, rows=${ad.rows.length}, objects=${ad.objects.size}`);
  }

  // I3 a metadata insert failure after the object is stored is an API error, not a phantom row
  {
    genCounter = 0;
    const ad = makeAdapter([], new Map(), { metadataWrite: true });
    const srv = await mountRoute(TOOLS, ad, "/api/tools");
    const res = await gen(srv, "hero A");
    srv.close();
    check("I3", "row insert fails → API error and no row (the stored object is observable, as for outputs)",
      res.status >= 400 && ad.rows.length === 0 && ad.objects.size === 1, `HTTP ${res.status}, rows=${ad.rows.length}, objects=${ad.objects.size}`);
  }

  const failed = results.filter((r) => !r.ok);
  console.log(`\n  ${results.length - failed.length}/${results.length} passed\n`);
  if (failed.length) { console.error("HANDLER-FAULT CHECKS FAILED"); process.exit(1); }
  console.log("ALL HANDLER-FAULT CHECKS PASS");
}
main().catch((e) => { console.error(e); process.exit(1); });
