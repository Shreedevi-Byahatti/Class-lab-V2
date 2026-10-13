#!/usr/bin/env node
// Module 8 batch 8.0 Gate C: the DEPLOYED staging app (Node ESM on Vercel,
// real Supabase with migration 022) with the buddy feature at its default.
// Creates one throwaway student (class "M8 Gate C deployed check (delete me)"),
// calls the deployed routes with its real play token, and expects every
// student buddy route to answer 503 BUDDY_OFF and write nothing.
//
//   node scripts/buddy-sql/staging-deployed.mjs https://class-lab-staging.vercel.app
import { spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const BASE = (process.argv[2] ?? "https://class-lab-staging.vercel.app").replace(/\/+$/, "");
if (/classlab-brightchamps\.vercel\.app/.test(BASE)) throw new Error("refusing: production");
const sql = (q) => {
  const r = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-gate.mjs"), "sql", q], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sql failed: ${r.stderr}`);
  return r.stdout.trim();
};
let fails = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
};
const FIXTURE = "M8 Gate C deployed check (delete me)";
sql(`delete from students where class_id in (select id from classes where name='${FIXTURE}'); delete from classes where name='${FIXTURE}';`);
const TEACHER = sql("select teacher_id from classes order by created_at desc limit 1;");
const tok = randomBytes(16).toString("base64url"), h = createHash("sha256").update(tok).digest("hex");
const classId = randomUUID(), kid = randomUUID();
sql(`insert into classes (id, teacher_id, name, type, project_id) values ('${classId}', '${TEACHER}', '${FIXTURE}', 'demo', 'blip-l1-hatch');
     insert into students (id, class_id, name, token, token_hash, token_prefix) values ('${kid}', '${classId}', 'Gate C deployed kid', 'gatec:${h}', '${h}', '${tok.slice(0, 6)}');`);

async function call(method, path, token, body, extra = {}) {
  const r = await fetch(`${BASE}/api${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}), ...extra }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const t = await r.text(); let j = null; try { j = JSON.parse(t); } catch { /* html */ }
  return { status: r.status, body: j };
}
console.log(`deployed: ${BASE}`);
check("deployed: the play token is real (GET /api/play/hello-style check: /play/buddy/state reaches the mode gate, not 401)", (await call("GET", "/play/buddy/state", tok)).status !== 401, true);
for (const [m, p] of [["GET", "/state"], ["POST", "/card"], ["POST", "/turn"], ["POST", "/facts"]]) {
  const r = await call(m, `/play/buddy${p}`, tok, m === "POST" ? {} : undefined);
  check(`deployed default: ${m} /api/play/buddy${p} → 503 BUDDY_OFF`, [r.status, r.body?.code], [503, "BUDDY_OFF"]);
}
check("deployed: no token → 401", (await call("GET", "/play/buddy/state", null)).status, 401);
check("deployed: teacher deletion route unauthenticated → 401", (await call("DELETE", `/buddy-teacher/students/${kid}/text`, null, { target: { kind: "all" } })).status, 401);
check("deployed: bypass header is refused on the deployed server (401)", (await call("DELETE", `/buddy-teacher/students/${kid}/text`, null, { target: { kind: "all" } }, { "x-classlab-bypass": "1" })).status, 401);
const bad = await fetch(`${BASE}/api/play/buddy/turn`, { method: "POST", headers: { "Content-Type": "application/json", "X-Student-Token": tok }, body: "{not json" });
check("deployed: a malformed JSON body → 400, not 500 (#15)", bad.status, 400);
check("deployed: nothing was written for the student", sql(`select (select count(*) from buddy_owners where student_id='${kid}') + (select count(*) from buddy_actions where student_id='${kid}') + (select count(*) from buddy_cards where student_id='${kid}');`), "0");
console.log(fails ? `${fails} FAIL` : "ALL DEPLOYED CHECKS PASS");
process.exit(fails ? 1 : 0);
