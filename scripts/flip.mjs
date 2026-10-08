#!/usr/bin/env node
/**
 * flip.mjs — the ONLY sanctioned way to flip a platform flag. (P0.3, amendment A2)
 *
 *   node scripts/flip.mjs --key WIPE_GUARD_ENFORCE --on  --by suneet --note "soak clean 5 days"
 *   node scripts/flip.mjs --key WIPE_GUARD_ENFORCE --off --by suneet --note "false positives"
 *   node scripts/flip.mjs --list                  # read-only: current state of every flag
 *   add --staging to target the staging project instead of prod
 *
 * Why a script instead of the SQL editor: every flip (1) lands in the audit
 * sink as a policy.flag.flip row — enforcement changes on a live classroom
 * product must leave a trail — and (2) immediately runs the smoke suite, so
 * a flip that breaks something is caught in the same minute it happens.
 * A raw UPDATE works in an emergency; it just records nothing and checks
 * nothing, so it is for emergencies only.
 *
 * Effect latency: the API's reader caches ~30s per instance, so a flip is
 * fully live everywhere within ~30 seconds. That is the whole point of the
 * table (a Vercel env change would need a redeploy).
 */
import { readFileSync, existsSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };

const KNOWN = ["CLASSROOM_CREATE_ADMIN_ONLY", "WIPE_GUARD_ENFORCE", "PROJECTID_ENFORCE", "ENTITLEMENT_ENFORCE", "LESSON_AI_LIVE"];

function env(staging) {
  const file = staging ? path.join(ROOT, ".env.staging") : path.join(ROOT, "api/.env");
  if (!existsSync(file)) fail(`env file not found: ${file}`);
  const out = {};
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const m = line.match(/^([A-Z_]+)=(.*)$/);
    if (m) out[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  const url = staging ? out.STAGING_SUPABASE_URL : out.SUPABASE_URL;
  const key = staging ? out.STAGING_SUPABASE_SERVICE_ROLE_KEY : out.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key || /PASTE/.test(key)) fail(`missing url/key in ${path.basename(file)}`);
  return { url, key, label: staging ? "STAGING" : "PROD" };
}

function fail(msg) { console.error(`✗ ${msg}`); process.exit(1); }

async function rest(cfg, method, pathname, body, headers = {}) {
  const res = await fetch(`${cfg.url}/rest/v1/${pathname}`, {
    method,
    headers: {
      apikey: cfg.key, Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json", Prefer: "return=representation", ...headers,
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) fail(`${method} ${pathname} → HTTP ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return text; }
}

const staging = has("--staging");
const cfg = env(staging);

if (has("--list")) {
  const rows = await rest(cfg, "GET", "platform_flags?select=key,enabled,updated_by,note,updated_at&order=key");
  console.log(`platform_flags on ${cfg.label}:`);
  for (const r of rows) {
    console.log(`  ${r.enabled ? "ON " : "off"}  ${r.key.padEnd(28)} ${r.updated_by ?? ""} ${r.note ? "— " + r.note : ""}`);
  }
  process.exit(0);
}

const key = val("--key");
const on = has("--on"), off = has("--off");
const by = val("--by");
const note = val("--note");

if (!key || !KNOWN.includes(key)) fail(`--key must be one of: ${KNOWN.join(", ")}`);
if (on === off) fail("exactly one of --on / --off");
if (!by) fail("--by <who> is required — flips are accountable changes");
if (!note) fail("--note <why> is required — future-you will want the reason");

// 1. the flip itself
const updated = await rest(cfg, "PATCH", `platform_flags?key=eq.${key}`,
  { enabled: on, updated_by: by, note, updated_at: new Date().toISOString() });
if (!Array.isArray(updated) || updated.length !== 1)
  fail(`expected exactly 1 row updated, got ${JSON.stringify(updated).slice(0, 120)} — was 016 applied?`);
console.log(`✓ ${cfg.label}: ${key} → ${on ? "ON" : "off"} (by ${by})`);

// 2. the trail — best-effort; the flip must succeed even if the sink is absent
try {
  const res = await fetch(`${cfg.url}/rest/v1/audit_events`, {
    method: "POST",
    headers: { apikey: cfg.key, Authorization: `Bearer ${cfg.key}`,
               "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ action: "policy.flag.flip", resource_type: "policy",
                           resource_id: key, after: { enabled: on, by, note, target: cfg.label } }),
  });
  if (res.ok) console.log("  ↳ recorded in audit sink");
  else console.warn(`  ↳ audit sink unavailable (HTTP ${res.status}) — flip succeeded, trail not written`);
} catch {
  console.warn("  ↳ audit sink unreachable — flip succeeded, trail not written");
}

// 3. immediate verification
const smoke = path.join(ROOT, "scripts/smoke.mjs");
if (existsSync(smoke)) {
  console.log("running smoke…");
  const r = spawnSync("node", [smoke, ...(staging ? ["--staging"] : [])], { stdio: "inherit" });
  if (r.status !== 0) console.error("⚠ SMOKE FAILED after the flip — consider flipping back NOW");
} else {
  console.warn("⚠ scripts/smoke.mjs not present yet (lands in P0.5) — no post-flip verification ran");
}
console.log(`note: instances refresh their flag cache within ~30s.`);
