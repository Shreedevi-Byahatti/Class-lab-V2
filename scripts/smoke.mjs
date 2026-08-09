#!/usr/bin/env node
/**
 * smoke.mjs — post-release verification against a LIVE deployment. (P0.5, amendment B3)
 *
 *   node scripts/smoke.mjs                 # read-only checks against prod (safe anytime)
 *   node scripts/smoke.mjs --staging       # against staging
 *   node scripts/smoke.mjs --write         # + canary round-trip (writes ONLY to the documented canary ids)
 *
 * WHY IT EXISTS: deploy = merge with no staging gate, and local UI-clicking hits prod
 * (CLAUDE.md §4) so it is forbidden. Without this, every merge flies blind. smoke.mjs is
 * the standing post-release check: read-only invariants that must hold on a healthy
 * deployment, plus an optional write round-trip scoped EXCLUSIVELY to the canary fixtures.
 *
 * SAFETY: the default run performs ZERO writes — safe to run during a live class. The
 * --write path touches ONLY the documented canary student ids (allowlist below); it
 * refuses if the target isn't one. It never reads or writes real child
 * data. A failing check exits non-zero (so flip.mjs / CI can gate on it).
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const staging = args.includes("--staging");
const doWrite = args.includes("--write");

// Canary fixtures (documented in 00-db-ground-truth.md). Writes touch ONLY these.
const CANARY_STUDENTS = [
  "233d9e5e-e934-4ea3-9295-3a9fcae2734a", "b4e71a01-0cb2-477f-b238-380bbd822363",
  "28c5f14c-dc80-4c9b-83e7-4f6c432c045e", "414a664e-69f9-40f2-9c02-bfe17d61077b",
  "ab13638d-40c4-416c-8102-0b1b400ea169",
];

function cfg() {
  const file = staging ? path.join(ROOT, ".env.staging") : path.join(ROOT, "api/.env");
  if (!existsSync(file)) fail(`env file ${file} not found`);
  const e = {};
  for (const l of readFileSync(file, "utf8").split("\n")) {
    const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  return {
    url: staging ? e.STAGING_SUPABASE_URL : e.SUPABASE_URL,
    svc: staging ? e.STAGING_SUPABASE_SERVICE_ROLE_KEY : e.SUPABASE_SERVICE_ROLE_KEY,
    anon: staging ? e.STAGING_SUPABASE_ANON_KEY : e.SUPABASE_ANON_KEY,
    label: staging ? "STAGING" : "PROD",
  };
}
function fail(m) { console.error(`✗ ${m}`); process.exit(1); }

let pass = 0, failed = 0;
function check(name, ok, detail = "") {
  console.log(`  ${ok ? "✓" : "✗"} ${name}${detail ? " — " + detail : ""}`);
  ok ? pass++ : failed++;
}

const c = cfg();
if (!c.url || !c.svc) fail(`missing url/service key for ${c.label}`);
const svcH = { apikey: c.svc, Authorization: `Bearer ${c.svc}` };
const anonH = c.anon ? { apikey: c.anon, Authorization: `Bearer ${c.anon}` } : null;

async function get(key, pathname) {
  const r = await fetch(`${c.url}/rest/v1/${pathname}`, { headers: key });
  return { status: r.status, body: await r.text() };
}

console.log(`\nsmoke — ${c.label}${doWrite ? " (+write)" : " (read-only)"}\n`);

// 1 · reachability
const health = await get(svcH, "").catch(() => ({ status: 0 }));
check("REST reachable (service role)", health.status === 200, `HTTP ${health.status}`);

// 2 · security invariant: the anon key must NOT read sensitive tables (guards 017 + RLS posture)
if (anonH) {
  for (const t of ["students", "student_progress", "bug_reports", "student_progress_bak_013"]) {
    const r = await get(anonH, `${t}?select=*&limit=1`);
    const blocked = r.body === "[]" || /"code"/.test(r.body);
    check(`anon blocked on ${t}`, blocked, blocked ? "" : "LEAK: returned rows");
  }
} else {
  check("anon key present for leak checks", false, "no anon key in env (skipped)");
}

// 3 · the flag lever is readable (rollback path intact)
const flags = await get(svcH, "platform_flags?select=key,enabled");
let flagRows = []; try { flagRows = JSON.parse(flags.body); } catch {}
check("platform_flags readable", flags.status === 200 && Array.isArray(flagRows) && flagRows.length >= 4,
  `${flagRows.length} flags`);

// 4 · canary write round-trip (opt-in; only touches a type='test' row)
if (doWrite) {
  const sid = CANARY_STUDENTS[0];
  // The guard is the ID ALLOWLIST itself: we only ever write to a documented
  // canary id, and we confirm the row exists first. No students.type change is
  // needed (that column has a demo|paid CHECK constraint) — exclusion from
  // metrics is by this documented id set, in code, not a DB flag.
  const who = await get(svcH, `students?id=eq.${sid}&select=id,name`);
  let row = []; try { row = JSON.parse(who.body); } catch {}
  const isCanary = CANARY_STUDENTS.includes(sid) && row[0]?.id === sid;
  if (!isCanary) {
    check("canary target is a documented canary id that exists", false,
      `student ${sid} not confirmed — refusing to write`);
  } else {
    // harmless idempotent touch: bump last_seen_at on the canary student, read it back
    const stamp = await fetch(`${c.url}/rest/v1/students?id=eq.${sid}`, {
      method: "PATCH", headers: { ...svcH, "Content-Type": "application/json", Prefer: "return=representation" },
      body: JSON.stringify({ last_seen_at: new Date().toISOString() }),
    });
    const back = await stamp.json().catch(() => []);
    check("canary write round-trip", stamp.ok && Array.isArray(back) && back.length === 1 && back[0].id === sid);
  }
}

console.log(`\n${failed === 0 ? "✅ ALL PASS" : "❌ " + failed + " FAILED"}  (${pass} ok, ${failed} failed)\n`);
process.exit(failed === 0 ? 0 : 1);
