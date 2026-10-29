#!/usr/bin/env node
/**
 * storage-probe.mjs — is the `class-lab` bucket listable by the public anon key?
 *
 *   node scripts/storage-probe.mjs --staging   # reads .env.staging
 *   node scripts/storage-probe.mjs --prod      # reads api/.env (explicit flag required)
 *
 * WHY IT EXISTS: migration 027 drops the bucket's anon SELECT policy and its
 * authenticated write policies (004_library_and_states.sql:67-81). This probe is
 * the before/after evidence: run it before applying 027 (expect EXPOSED), apply,
 * run it again (expect CLOSED, and public URLs still working).
 *
 * SAFETY: READ-ONLY. It never uploads, updates or deletes. It:
 *   1. asks the storage LIST API, as the anon key (what any visitor holds), for
 *      the bucket root and for `students/`, and reports only a COUNT;
 *   2. with the service-role key, lists down to ONE existing object (read-only),
 *      then fetches that object's PUBLIC URL anonymously with `Range: bytes=0-0`
 *      (one byte), to prove the lockdown did not break the URLs the app serves.
 * It never prints object names: paths carry child ids. Exit 0 = closed and URLs
 * work; 1 = still listable; 2 = public URL broken; 3 = setup error.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const staging = args.includes("--staging");
const prod = args.includes("--prod");
const BUCKET = "class-lab";

function fail(m, code = 3) { console.error(`✗ ${m}`); process.exit(code); }
if (staging === prod) fail("pass exactly one of --staging or --prod");

function cfg() {
  // --env-file lets a test point the probe at a mock; real runs use the two defaults.
  const i = args.indexOf("--env-file");
  const file = i >= 0 ? path.resolve(args[i + 1])
    : staging ? path.join(ROOT, ".env.staging") : path.join(ROOT, "api/.env");
  if (!existsSync(file)) fail(`env file ${file} not found`);
  const e = {};
  for (const l of readFileSync(file, "utf8").split("\n")) {
    const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return {
    url: (staging ? e.STAGING_SUPABASE_URL : e.SUPABASE_URL)?.replace(/\/$/, ""),
    svc: staging ? e.STAGING_SUPABASE_SERVICE_ROLE_KEY : e.SUPABASE_SERVICE_ROLE_KEY,
    anon: staging ? e.STAGING_SUPABASE_ANON_KEY : e.SUPABASE_ANON_KEY,
    label: staging ? "STAGING" : "PROD",
  };
}

const c = cfg();
if (!c.url || !c.anon || !c.svc) fail(`missing url, anon or service key for ${c.label}`);
const headers = (key) => ({ apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" });

/** POST /storage/v1/object/list/<bucket>. Returns {ok, items, status, error}. */
async function list(key, prefix, limit = 100) {
  const r = await fetch(`${c.url}/storage/v1/object/list/${BUCKET}`, {
    method: "POST", headers: headers(key),
    body: JSON.stringify({ prefix, limit, offset: 0, sortBy: { column: "name", order: "asc" } }),
  });
  let body = null;
  try { body = await r.json(); } catch { /* non-JSON error body */ }
  return { ok: r.ok && Array.isArray(body), items: Array.isArray(body) ? body : [], status: r.status, error: Array.isArray(body) ? null : body };
}

/** Service-role walk down to the first real file (folders have id === null). */
async function findOneObject(prefix = "students", depth = 0) {
  if (depth > 5) return null;
  const r = await list(c.svc, prefix, 20);
  if (!r.ok) fail(`service-role list of ${prefix}/ failed (${r.status}): ${JSON.stringify(r.error)}`);
  for (const it of r.items) {
    const p = `${prefix}/${it.name}`;
    if (it.id) return p;
    const deeper = await findOneObject(p, depth + 1);
    if (deeper) return deeper;
  }
  return null;
}

const redact = (p) => p.replace(/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/gi, "<uuid>")
  .replace(/[^/]+$/, (f) => `<file …${f.slice(f.lastIndexOf("."))}>`);

console.log(`storage-probe → ${c.label} (${new URL(c.url).host}), bucket "${BUCKET}", read-only\n`);

// 0. An empty bucket would make "anon lists nothing" meaningless, so the service
//    role must see something first.
const svcRoot = await list(c.svc, "");
if (!svcRoot.ok) fail(`service-role list failed (${svcRoot.status}): ${JSON.stringify(svcRoot.error)}`);
if (svcRoot.items.length === 0) fail(`"${BUCKET}" is empty to the service role, so an empty anon list proves nothing`);

// 1. What can a visitor with the anon key list?
const root = await list(c.anon, "");
const students = await list(c.anon, "students");
const listed = root.items.length + students.items.length;
console.log(`  anon list ""          → HTTP ${root.status}, ${root.items.length} entr${root.items.length === 1 ? "y" : "ies"}`);
console.log(`  anon list "students/" → HTTP ${students.status}, ${students.items.length} entr${students.items.length === 1 ? "y" : "ies"}`);

// 2. Do public URLs still work? (the thing 027 must not break)
const obj = await findOneObject();
let urlOk = null;
if (!obj) {
  console.log("  public URL check      → skipped: no object under students/ to test with");
} else {
  const r = await fetch(`${c.url}/storage/v1/object/public/${BUCKET}/${obj.split("/").map(encodeURIComponent).join("/")}`, {
    headers: { Range: "bytes=0-0" },
  });
  urlOk = r.status === 200 || r.status === 206;
  console.log(`  public URL (anon GET) → HTTP ${r.status} for ${redact(obj)}`);
}

console.log("");
if (listed > 0) {
  console.log(`EXPOSED: the anon key lists ${listed} entr${listed === 1 ? "y" : "ies"} in "${BUCKET}". Migration 027 is not applied (or not working).`);
  process.exit(1);
}
if (urlOk === false) {
  console.log("CLOSED to listing, but a public object URL FAILED. Roll 027 back (its footer) and investigate.");
  process.exit(2);
}
console.log(`CLOSED: the anon key lists nothing${urlOk ? ", and public object URLs still work" : ""}.`);
process.exit(0);
