#!/usr/bin/env node
/**
 * seed-staging.mjs — seed ONE walkable DEMO play-flow into STAGING Supabase.
 *
 *   node scripts/seed-staging.mjs
 *
 * Creates the minimum needed to click the /play student flow on staging:
 *   1. a room-owner auth user (teachers.id → auth.users FK; NO login is ever used)
 *   2. a teachers row for that owner
 *   3. one DEMO class (room)  — type='demo'
 *   4. one DEMO student with a sha256-hashed play token
 * Then prints the play URL:  <APP>/play/<plaintext-token>
 *
 * Uses raw fetch against the Supabase REST + Auth Admin API (same pattern as
 * scripts/smoke.mjs) — no @supabase/supabase-js dep (it lives only in the
 * api/client workspaces, not at repo root).
 *
 * SAFETY — this writes to a DB, so:
 *   • reads creds ONLY from .env.staging (STAGING_* keys) — never api/.env (prod)
 *   • HARD GUARD: refuses unless the Supabase host is the known staging ref
 *
 * PREREQ: the staging schema bootstrap must already be applied (bootstrap-staging.sql).
 *
 * Field shapes verified against api/migrations/{001_classroom,002_rooms,006a,012}.sql
 * and api/_utils/tokens.ts; play route client/src/App.tsx:99 ("/play/:token").
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash, randomBytes } from "node:crypto";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const STAGING_HOST = "wbtxcesxuabjuykhqljc.supabase.co"; // verified staging project ref
const APP = "https://class-lab-staging.vercel.app";
const DEMO_PROJECT = "world-cup-penalties"; // a real, student-visible demo lesson (projects/index.json)
const SEED_EMAIL = "staging-seed-teacher@brightchamps.com"; // room owner; never logged in
const ROOM_NAME = "Staging Demo Room";

const fail = (m) => { console.error("✗ " + m); process.exit(1); };

// ── load STAGING creds only (mirror smoke.mjs cfg parsing) ──────────────────
const file = path.join(ROOT, ".env.staging");
if (!existsSync(file)) fail(".env.staging not found");
const e = {};
for (const l of readFileSync(file, "utf8").split("\n")) {
  const m = l.match(/^([A-Z_]+)=(.*)$/);
  if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
}
const url = e.STAGING_SUPABASE_URL;
const svc = e.STAGING_SUPABASE_SERVICE_ROLE_KEY;
if (!url || !svc) fail("missing STAGING_SUPABASE_URL / STAGING_SUPABASE_SERVICE_ROLE_KEY in .env.staging");

// ── HARD staging guard ──────────────────────────────────────────────────────
const host = new URL(url).host;
if (host !== STAGING_HOST) {
  fail(`REFUSING: Supabase host is "${host}", not the staging host "${STAGING_HOST}". Aborting to avoid a prod write.`);
}

const H = { apikey: svc, Authorization: `Bearer ${svc}`, "Content-Type": "application/json" };
const rest = (p, init = {}) => fetch(`${url}/rest/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });
const auth = (p, init = {}) => fetch(`${url}/auth/v1/${p}`, { ...init, headers: { ...H, ...(init.headers || {}) } });

// ── token: mirrors api/_utils/tokens.ts exactly ─────────────────────────────
const plaintext = randomBytes(16).toString("base64url"); // 128-bit, ~22 chars (>=16)
const token_hash = createHash("sha256").update(plaintext).digest("hex");
const token_prefix = plaintext.slice(0, 6);

async function jsonOrThrow(r, what) {
  const text = await r.text();
  let body;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  if (!r.ok) fail(`${what}: HTTP ${r.status} ${typeof body === "string" ? body : JSON.stringify(body)}`);
  return body;
}

async function findOwner() {
  // Try to create the owner auth user; if it already exists, look it up.
  const r = await auth("admin/users", {
    method: "POST",
    body: JSON.stringify({ email: SEED_EMAIL, email_confirm: true, password: randomBytes(18).toString("base64url") }),
  });
  if (r.ok) {
    const u = await r.json();
    return u.id ?? u.user?.id ?? fail("createUser returned no id");
  }
  // exists (or other) → list and find by email (fresh staging DB is tiny)
  const list = await jsonOrThrow(await auth("admin/users?per_page=200"), "listUsers");
  const users = list.users ?? list ?? [];
  const found = users.find((u) => u.email === SEED_EMAIL);
  if (found) return found.id;
  const err = await r.text().catch(() => "");
  fail(`createUser failed (HTTP ${r.status}) and owner not found: ${err}`);
}

async function main() {
  console.log(`seed-staging → ${host}  (guard OK)\n`);

  const ownerId = await findOwner();
  console.log("owner auth user:", ownerId);

  // teachers upsert (merge on PK=id)
  const t = await jsonOrThrow(
    await rest("teachers", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify({ id: ownerId, email: SEED_EMAIL, display_name: "Staging Seed" }),
    }),
    "teachers upsert",
  );
  console.log("teachers row  :", (Array.isArray(t) ? t[0] : t)?.id ?? ownerId);

  // find-or-create the demo room (idempotent on re-run)
  const existing = await jsonOrThrow(
    await rest(`classes?teacher_id=eq.${ownerId}&name=eq.${encodeURIComponent(ROOM_NAME)}&archived_at=is.null&select=id`),
    "classes lookup",
  );
  let classId;
  if (Array.isArray(existing) && existing.length) {
    classId = existing[0].id;
    console.log("demo room     :", classId, "(reused)");
  } else {
    const c = await jsonOrThrow(
      await rest("classes", {
        method: "POST",
        headers: { Prefer: "return=representation" },
        body: JSON.stringify({ teacher_id: ownerId, name: ROOM_NAME, kind: "group", project_id: DEMO_PROJECT, type: "demo" }),
      }),
      "classes insert",
    );
    classId = (Array.isArray(c) ? c[0] : c).id;
    console.log("demo room     :", classId, "(created, project=" + DEMO_PROJECT + ")");
  }

  // always mint a fresh student + token
  const s = await jsonOrThrow(
    await rest("students", {
      method: "POST",
      headers: { Prefer: "return=representation" },
      body: JSON.stringify({ class_id: classId, name: "Demo Kid", token: plaintext, token_hash, token_prefix, grade: 2, type: "demo" }),
    }),
    "students insert",
  );
  console.log("demo student  :", (Array.isArray(s) ? s[0] : s).id);

  console.log("\n✅ Seeded a demo play-flow on staging.");
  console.log("\n  OPEN THIS to become the demo student:");
  console.log("  " + APP + "/play/" + plaintext);
  console.log("\n  (token prefix " + token_prefix + "… — full token shown only here)");
}

main().catch((err) => fail(err?.message ?? String(err)));
