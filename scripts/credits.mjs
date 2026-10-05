#!/usr/bin/env node
/**
 * credits.mjs — add credits to a student, or read their balance.
 *
 * Until parents can recharge in the app, this is how bought credits reach a
 * child. Every grant is a row in student_credit_ledger (migration 021) with
 * who added it and why, so the ledger IS the audit trail.
 *
 *   node scripts/credits.mjs --staging --find "Aarav"                 # read-only: look a student up
 *   node scripts/credits.mjs --staging --student <uuid>               # read-only: balance + history
 *   node scripts/credits.mjs --staging --student <uuid> --add 100 --by suneet --note "paid: 3-month plan" [--ref <payment-id>]
 *   ...the same with --prod; a WRITE to prod also needs --yes
 *
 * --staging or --prod is REQUIRED: there is no default, because the wrong
 * database is the one mistake here that cannot be undone quietly.
 * --ref makes a grant idempotent: the same reference is never granted twice
 * (use the payment id), so re-running a command cannot double-credit.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const has = (f) => args.includes(f);
const val = (f) => { const i = args.indexOf(f); return i >= 0 ? args[i + 1] : undefined; };
const fail = (msg) => { console.error(`✗ ${msg}`); process.exit(1); };

if (has("--staging") === has("--prod")) fail("say which database: --staging or --prod (exactly one)");
const staging = has("--staging");

function env() {
  // staging creds live in the repo-root .env.staging; this worktree may not
  // have one, so the main checkout's is tried too (same as the playtest).
  const candidates = staging
    ? [path.join(ROOT, ".env.staging"), path.join(ROOT, "../../../.env.staging")]
    : [path.join(ROOT, "api/.env")];
  const file = candidates.find((f) => existsSync(f));
  if (!file) fail(`env file not found: ${candidates.join(" or ")}`);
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
const cfg = env();

async function rest(method, pathname, body) {
  const res = await fetch(`${cfg.url}/rest/v1/${pathname}`, {
    method,
    headers: {
      apikey: cfg.key, Authorization: `Bearer ${cfg.key}`,
      "Content-Type": "application/json", Prefer: "return=representation",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await res.text();
  if (!res.ok) fail(`${method} ${pathname.split("?")[0]} → HTTP ${res.status}: ${text.slice(0, 200)}`);
  try { return JSON.parse(text); } catch { return text; }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// ── --find: read-only lookup by name ────────────────────────────────────
if (has("--find")) {
  const name = val("--find");
  if (!name) fail("--find needs a name");
  const rows = await rest("GET", `students?select=id,name,type,class_id,deleted_at&name=ilike.*${encodeURIComponent(name)}*&limit=20`);
  console.log(`${cfg.label}: ${rows.length} student(s) matching "${name}"`);
  for (const r of rows) console.log(`  ${r.id}  ${r.name}  (${r.type ?? "demo"})${r.deleted_at ? "  [deleted]" : ""}  class ${r.class_id}`);
  process.exit(0);
}

const student = val("--student");
if (!student || !UUID.test(student)) fail("--student <uuid> is required (use --find <name> to look one up)");
const [who] = await rest("GET", `students?select=id,name,type,deleted_at&id=eq.${student}`);
if (!who) fail(`${cfg.label}: no student ${student}`);

async function show() {
  const rows = await rest("GET", `student_credit_ledger?select=delta,op,reason,created_by,created_at&student_id=eq.${student}&order=created_at.asc`);
  const balance = rows.reduce((n, r) => n + r.delta, 0);
  console.log(`${cfg.label}: ${who.name} (${who.type ?? "demo"}) — balance ${balance} credit(s)`);
  for (const r of rows.slice(-15)) {
    console.log(`  ${r.created_at.slice(0, 16).replace("T", " ")}  ${String(r.delta).padStart(5)}  ${r.op.padEnd(15)} ${r.reason ?? ""}  (${r.created_by})`);
  }
  if (rows.length > 15) console.log(`  … ${rows.length - 15} earlier row(s)`);
  // demo: a one-off 25 starter; paid: 25 per lesson shared (api/_utils/lessonCredits.ts), no starter
  if ((who.type ?? "demo") === "paid") {
    if (!rows.some((r) => r.op === "lesson-grant")) console.log("  (paid: credits are added per lesson the teacher shares, the next time the app reads the balance)");
  } else if (!rows.some((r) => r.op === "starter")) console.log("  (the 25 starting credits are added the first time the app reads the balance)");
}

// ── read-only: balance ──────────────────────────────────────────────────
if (!has("--add")) { await show(); process.exit(0); }

// ── write: a grant ──────────────────────────────────────────────────────
const amount = Number(val("--add"));
if (!Number.isInteger(amount) || amount <= 0 || amount > 100000) fail("--add must be a whole number of credits, 1 to 100000");
const by = val("--by");
const note = val("--note");
if (!by) fail("--by <your name> is required (it is recorded on the grant)");
if (!note) fail('--note "why" is required (e.g. "paid: 3-month plan")');
if (who.deleted_at) fail(`${who.name} is deleted; not granting`);
if (!staging && !has("--yes")) {
  fail(`this adds ${amount} credits to ${who.name} on PROD. Re-run with --yes to confirm.`);
}
const ref = val("--ref");
const [r] = await rest("POST", "rpc/student_credit_apply", {
  p_student: student, p_delta: amount, p_op: "grant", p_reason: note,
  p_key: ref ? `grant:${ref}` : null, p_by: by,
});
if (r.status === "duplicate") console.log(`${cfg.label}: reference ${ref} was already granted — nothing added.`);
else console.log(`${cfg.label}: added ${amount} credit(s) to ${who.name}.`);
await show();
