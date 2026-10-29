#!/usr/bin/env node
// Module 8 batch 8.0, Gate C on STAGING (and a read-only look at prod).
// Reads credentials from env files itself and never prints them.
//
//   node scripts/buddy-sql/staging-gate.mjs sql "<select ...>"        staging psql, read
//   node scripts/buddy-sql/staging-gate.mjs file <path.sql>           staging psql -f (writes!)
//   node scripts/buddy-sql/staging-gate.mjs dump <out.sql>            staging schema-only pg_dump
//   node scripts/buddy-sql/staging-gate.mjs rest-schema <staging|prod> <out.json>
//       PostgREST's OpenAPI description of the public schema (GET only):
//       tables/views with column types, and RPC functions with arguments.
//
// ENV FILES: STAGING_ENV (default <main checkout>/.env.staging) and
// PROD_ENV (default <main checkout>/api/.env). Prod is only ever read with GET.
import { readFileSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";

const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const PGBIN = process.env.PGBIN ?? "/opt/homebrew/opt/postgresql@16/bin";
function readEnv(path) {
  const out = {};
  for (const line of readFileSync(path, "utf8").split("\n")) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
  return out;
}
const staging = () => readEnv(process.env.STAGING_ENV ?? `${MAIN}/.env.staging`);
const prod = () => readEnv(process.env.PROD_ENV ?? `${MAIN}/api/.env`);
const scrub = (s) => String(s).replace(/postgres(ql)?:\/\/[^\s"']+/g, "<db-url>").replace(/eyJ[\w-]+\.[\w-]+\.[\w-]+/g, "<jwt>");

function psql(args) {
  const url = staging().STAGING_DB_URL;
  if (!url) throw new Error("STAGING_DB_URL missing");
  const r = spawnSync(`${PGBIN}/psql`, [url, "-X", "-v", "ON_ERROR_STOP=1", ...args], { encoding: "utf8", maxBuffer: 64 << 20 });
  process.stdout.write(scrub(r.stdout)); process.stderr.write(scrub(r.stderr));
  return r.status ?? 1;
}

const [cmd, a, b] = process.argv.slice(2);
if (cmd === "sql") process.exit(psql(["-A", "-t", "-F", "\t", "-c", a]));
else if (cmd === "file") process.exit(psql(["-q", "-f", a]));
else if (cmd === "dump") {
  const r = spawnSync(`${PGBIN}/pg_dump`, [staging().STAGING_DB_URL, "--schema-only", "--no-owner", "--no-privileges", "--schema=public", "-f", a], { encoding: "utf8" });
  process.stderr.write(scrub(r.stderr)); process.exit(r.status ?? 1);
} else if (cmd === "rest-schema") {
  const e = a === "prod" ? { url: prod().SUPABASE_URL, key: prod().SUPABASE_SERVICE_ROLE_KEY } : { url: staging().STAGING_SUPABASE_URL, key: staging().STAGING_SUPABASE_SERVICE_ROLE_KEY };
  if (!e.url || !e.key) throw new Error(`${a}: url/key missing`);
  const res = await fetch(`${e.url.replace(/\/+$/, "")}/rest/v1/`, { method: "GET", headers: { apikey: e.key, Authorization: `Bearer ${e.key}`, Accept: "application/openapi+json" } });
  if (!res.ok) throw new Error(`${a}: HTTP ${res.status}`);
  const spec = await res.json();
  const tables = {};
  for (const [name, def] of Object.entries(spec.definitions ?? {})) {
    tables[name] = Object.fromEntries(Object.entries(def.properties ?? {}).map(([c, p]) => [c, `${p.format ?? p.type}${(def.required ?? []).includes(c) ? " not null" : ""}`]).sort());
  }
  const rpcs = {};
  for (const [path, ops] of Object.entries(spec.paths ?? {})) {
    if (!path.startsWith("/rpc/")) continue;
    const body = (ops.post?.parameters ?? []).find((p) => p.in === "body");
    const props = body?.schema?.properties ?? {};
    rpcs[path.slice(5)] = Object.keys(props).sort().map((k) => `${k}:${props[k].format ?? props[k].type}`);
  }
  const out = { project: a, host: new URL(e.url).host.split(".")[0].slice(0, 4) + "…", tables: Object.fromEntries(Object.entries(tables).sort()), rpcs: Object.fromEntries(Object.entries(rpcs).sort()) };
  writeFileSync(b, JSON.stringify(out, null, 1));
  console.log(`${a}: ${Object.keys(out.tables).length} tables/views, ${Object.keys(out.rpcs).length} rpc functions → ${b}`);
} else if (cmd === "anon-probe") {
  // Staging only: what the PUBLIC anon key can do to the buddy tables and
  // functions through PostgREST. Reads and a harmless rpc call; writes nothing
  // (an insert is attempted and must be refused).
  const e = staging(), url = e.STAGING_SUPABASE_URL.replace(/\/+$/, ""), key = e.STAGING_SUPABASE_ANON_KEY;
  const h = { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" };
  const out = [];
  for (const t of ["buddy_owners", "buddy_cards", "buddy_conversations", "buddy_turns", "buddy_actions", "buddy_facts", "buddy_tombstones", "buddy_safety_events", "buddy_reviews"]) {
    const r = await fetch(`${url}/rest/v1/${t}?select=*&limit=5`, { headers: h });
    const body = await r.text();
    out.push({ probe: `anon GET ${t}`, status: r.status, rows: r.ok ? JSON.parse(body).length : null });
  }
  const ins = await fetch(`${url}/rest/v1/buddy_owners`, { method: "POST", headers: { ...h, Prefer: "return=minimal" }, body: JSON.stringify({ student_id: "00000000-0000-0000-0000-000000000000" }) });
  out.push({ probe: "anon INSERT buddy_owners", status: ins.status, code: (await ins.json().catch(() => ({}))).code ?? null });
  const rpc = await fetch(`${url}/rest/v1/rpc/buddy_expire_text`, { method: "POST", headers: h, body: JSON.stringify({ p_cutoff: "2000-01-01T00:00:00Z", p_now: "2000-01-01T00:00:00Z" }) });
  out.push({ probe: "anon RPC buddy_expire_text", status: rpc.status, code: (await rpc.json().catch(() => ({}))).code ?? null });
  console.log(JSON.stringify(out, null, 1));
} else if (cmd === "rest-diff") {
  // rest-diff <a.json> <b.json>: tables/columns/rpcs present or different.
  const A = JSON.parse(readFileSync(a, "utf8")), B = JSON.parse(readFileSync(b, "utf8"));
  const diff = { [`only ${A.project}`]: [], [`only ${B.project}`]: [], columns: {}, rpcs: {} };
  for (const t of Object.keys(A.tables)) if (!B.tables[t]) diff[`only ${A.project}`].push(t);
  for (const t of Object.keys(B.tables)) if (!A.tables[t]) diff[`only ${B.project}`].push(t);
  for (const t of Object.keys(A.tables)) {
    if (!B.tables[t]) continue;
    const cols = new Set([...Object.keys(A.tables[t]), ...Object.keys(B.tables[t])]);
    for (const c of cols) if (A.tables[t][c] !== B.tables[t][c]) (diff.columns[t] ??= {})[c] = { [A.project]: A.tables[t][c] ?? null, [B.project]: B.tables[t][c] ?? null };
  }
  for (const f of new Set([...Object.keys(A.rpcs), ...Object.keys(B.rpcs)])) {
    if (JSON.stringify(A.rpcs[f]) !== JSON.stringify(B.rpcs[f])) diff.rpcs[f] = { [A.project]: A.rpcs[f] ?? null, [B.project]: B.rpcs[f] ?? null };
  }
  console.log(JSON.stringify(diff, null, 1));
} else {
  console.error("usage: sql|file|dump|rest-schema|rest-diff"); process.exit(2);
}
