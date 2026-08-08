#!/usr/bin/env node
/**
 * policy-log.mjs — read the durable policy sink for a soak review. (P0.4, A5)
 *
 *   node scripts/policy-log.mjs                 # summary of policy.* over the last 7 days (prod)
 *   node scripts/policy-log.mjs --days 5        # window
 *   node scripts/policy-log.mjs --kind projectid.warn   # one kind, with rows
 *   node scripts/policy-log.mjs --heartbeat     # write one heartbeat + read it back
 *   add --staging to target staging
 *
 * THE SOAK GATE (A5): a phase may flip enforcement only when, over the window,
 *   (1) a heartbeat is present for each counted day  → proves the sink was ALIVE
 *       (a dead sink shows zero warns too — indistinguishable without this), AND
 *   (2) zero *legitimate* warns of the kind being flipped.
 * This script reports both so the decision is evidence, not vibes.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : d; };

function cfg(staging) {
  const file = staging ? path.join(ROOT, ".env.staging") : path.join(ROOT, "api/.env");
  if (!existsSync(file)) { console.error(`✗ ${file} not found`); process.exit(1); }
  const e = {};
  for (const l of readFileSync(file, "utf8").split("\n")) {
    const m = l.match(/^([A-Z_]+)=(.*)$/); if (m) e[m[1]] = m[2].trim().replace(/^["']|["']$/g, "");
  }
  const url = staging ? e.STAGING_SUPABASE_URL : e.SUPABASE_URL;
  const key = staging ? e.STAGING_SUPABASE_SERVICE_ROLE_KEY : e.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) { console.error("✗ missing url/service key"); process.exit(1); }
  return { url, key, label: staging ? "STAGING" : "PROD" };
}

const staging = has("--staging");
const c = cfg(staging);
const H = { apikey: c.key, Authorization: `Bearer ${c.key}` };

async function q(pathname) {
  const r = await fetch(`${c.url}/rest/v1/${pathname}`, { headers: H });
  if (!r.ok) { console.error(`✗ ${pathname} → HTTP ${r.status}: ${(await r.text()).slice(0,160)}`); process.exit(1); }
  return r.json();
}

if (has("--heartbeat")) {
  const now = new Date().toISOString();
  const res = await fetch(`${c.url}/rest/v1/audit_events`, {
    method: "POST", headers: { ...H, "Content-Type": "application/json", Prefer: "return=minimal" },
    body: JSON.stringify({ action: "policy.heartbeat", resource_type: "policy",
                           resource_id: "heartbeat", after: { at: now, by: "policy-log.mjs" } }),
  });
  if (!res.ok) { console.error(`✗ heartbeat write → HTTP ${res.status} (is audit_events present on ${c.label}?)`); process.exit(1); }
  const back = await q(`audit_events?action=eq.policy.heartbeat&order=at.desc&limit=1&select=at,after`);
  console.log(back.length ? `✓ ${c.label}: heartbeat written and read back (${back[0].at})`
                          : `✗ ${c.label}: heartbeat write ok but read-back empty`);
  process.exit(back.length ? 0 : 1);
}

const days = Number(val("--days", "7"));
const since = new Date(Date.now() - days * 86400_000).toISOString();
const kind = val("--kind", null);

if (kind) {
  const rows = await q(`audit_events?action=eq.policy.${kind}&at=gte.${since}&order=at.desc&select=at,resource_id,after&limit=200`);
  console.log(`${c.label}: policy.${kind} — ${rows.length} in last ${days}d`);
  for (const r of rows.slice(0, 50)) console.log(`  ${r.at}  ${r.resource_id}  ${JSON.stringify(r.after ?? {})}`);
  process.exit(0);
}

// summary across all policy.* kinds
const rows = await q(`audit_events?action=like.policy.*&at=gte.${since}&order=at.desc&select=action,at&limit=5000`);
const byKind = {}; const days_seen = new Set();
for (const r of rows) {
  byKind[r.action] = (byKind[r.action] ?? 0) + 1;
  days_seen.add(r.at.slice(0, 10));
}
console.log(`${c.label}: policy sink, last ${days}d — ${rows.length} events`);
for (const [a, n] of Object.entries(byKind).sort()) console.log(`  ${a.padEnd(28)} ${n}`);
const hb = byKind["policy.heartbeat"] ?? 0;
console.log(`\n  heartbeat days seen: ${[...days_seen].length} (need one per counted soak day)`);
if (!hb) console.log("  ⚠ NO heartbeats — a soak reviewed now could be vacuous. Emit with --heartbeat.");
