#!/usr/bin/env node
// Module 8 batch 8.0 Gate C: the buddy routes through REAL Supabase (STAGING).
//
// Runs the real api (tsx api/index.ts) locally with STAGING credentials, twice:
//   1. BUDDY_MODE unset (the default)  → every student route answers 503 BUDDY_OFF
//   2. BUDDY_MODE=simulation           → fake provider + fake moderation only
// Every AI key is blanked; the buddy provider is the in-process fake, so no
// paid or live AI call is possible. Writes go to staging only: one fixture
// class "M8 Gate C buddy test (delete me)" with two students, plus their
// buddy rows. Plaintext tokens live only in this process.
//
//   node scripts/buddy-sql/staging-routes.mjs > evidence.json
import { spawn, spawnSync } from "node:child_process";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../..");
const MAIN = process.env.MAIN_CHECKOUT ?? "/Users/suneetjagdev/class-lab";
const PORT = Number(process.env.GATE_PORT ?? 3097);
const BASE = `http://localhost:${PORT}`;
const env = Object.fromEntries(readFileSync(process.env.STAGING_ENV ?? `${MAIN}/.env.staging`, "utf8").split("\n")
  .map((l) => /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(l)).filter(Boolean).map((m) => [m[1], m[2].replace(/^["']|["']$/g, "")]));
const sql = (q) => {
  const r = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-gate.mjs"), "sql", q], { encoding: "utf8" });
  if (r.status !== 0) throw new Error(`sql failed: ${r.stderr}`);
  return r.stdout.trim();
};

const results = [];
let fails = 0;
const check = (name, got, want) => {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (!ok) fails++;
  results.push({ ok, name, ...(ok ? {} : { got, want }) });
  console.error(`${ok ? "PASS" : "FAIL"}  ${name}${ok ? "" : ` — got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`}`);
};

// ── fixture on staging ────────────────────────────────────────────────────
// Earlier runs' fixtures are removed first (students cascade to buddy rows),
// so staging keeps exactly one: this run's, left for review.
const FIXTURE = "M8 Gate C buddy test (delete me)";
sql(`delete from students where class_id in (select id from classes where name='${FIXTURE}'); delete from classes where name='${FIXTURE}';`);
const TEACHER = process.env.GATE_TEACHER ?? sql("select teacher_id from classes order by created_at desc limit 1;");
const tokA = randomBytes(16).toString("base64url"), tokB = randomBytes(16).toString("base64url");
const h = (t) => createHash("sha256").update(t).digest("hex");
const classId = randomUUID(), kidA = randomUUID(), kidB = randomUUID();
sql(`insert into classes (id, teacher_id, name, type, project_id) values ('${classId}', '${TEACHER}', 'M8 Gate C buddy test (delete me)', 'demo', 'blip-l1-hatch');
     insert into students (id, class_id, name, token, token_hash, token_prefix) values
       ('${kidA}', '${classId}', 'Gate C kid A', 'gatec:${h(tokA)}', '${h(tokA)}', '${tokA.slice(0, 6)}'),
       ('${kidB}', '${classId}', 'Gate C kid B', 'gatec:${h(tokB)}', '${h(tokB)}', '${tokB.slice(0, 6)}');`);

async function withServer(mode, fn) {
  const childEnv = {
    PATH: process.env.PATH, HOME: process.env.HOME, NODE_ENV: "development", SERVER_PORT: String(PORT),
    SUPABASE_URL: env.STAGING_SUPABASE_URL, SUPABASE_ANON_KEY: env.STAGING_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: env.STAGING_SUPABASE_SERVICE_ROLE_KEY,
    OPENAI_API_KEY: "", FAL_KEY: "", ANTHROPIC_API_KEY: "", RESEND_API_KEY: "",
    CLASSLAB_BYPASS_USER_ID: TEACHER, // the local process only: the teacher route's dev bypass
    ...(mode ? { BUDDY_MODE: mode } : {}),
  };
  const srv = spawn(join(ROOT, "api/node_modules/.bin/tsx"), ["index.ts"], { cwd: join(ROOT, "api"), env: childEnv, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  srv.stdout.on("data", (d) => (log += d)); srv.stderr.on("data", (d) => (log += d));
  for (let i = 0; i < 100 && !/listening/.test(log); i++) await new Promise((r) => setTimeout(r, 200));
  if (!/listening/.test(log)) { srv.kill(); throw new Error(`server did not start:\n${log.slice(-2000)}`); }
  try { await fn(); } finally { srv.kill(); await new Promise((r) => setTimeout(r, 400)); }
  return log;
}
async function call(method, path, token, body, extra = {}) {
  const r = await fetch(`${BASE}/api${path}`, { method, headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}), ...extra }, ...(body !== undefined ? { body: JSON.stringify(body) } : {}) });
  const text = await r.text();
  let json = null; try { json = JSON.parse(text); } catch { /* not json */ }
  return { status: r.status, body: json };
}
const cardBody = (over = {}) => ({
  id: randomUUID(), basedOn: null, baseGeneration: 0,
  fields: { name: "Pip", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1", jobTemplate: "ask-first", criteria: ["one-question"], sentenceIds: ["S1", "S2", "S3", "S4", "S5"], rules: { wait: true }, ...(over.fields ?? {}) },
  wording: { job: "Ask me about roots first.", rules: {}, ...(over.wording ?? {}) },
});

// ── 1. default: dark ─────────────────────────────────────────────────────
await withServer(null, async () => {
  for (const [m, p] of [["GET", "/state"], ["POST", "/card"], ["POST", "/turn"], ["POST", "/facts"]]) {
    const r = await call(m, `/play/buddy${p}`, tokA, m === "POST" ? {} : undefined);
    check(`default (BUDDY_MODE unset) ${m} /play/buddy${p} → 503 BUDDY_OFF`, [r.status, r.body?.code], [503, "BUDDY_OFF"]);
  }
  check("default: nothing was written for kid A", sql(`select count(*) from buddy_actions where student_id='${kidA}';`), "0");
});

// ── 2. simulation, real Supabase ─────────────────────────────────────────
let cardId, convId, turnKey, firstReply;
const serverLog = await withServer("simulation", async () => {
  const s0 = await call("GET", "/play/buddy/state", tokA);
  check("sim: GET /state for a new child → 200, empty", [s0.status, s0.body?.cards?.length ?? null], [200, 0]);
  check("sim: no token → 401", (await call("GET", "/play/buddy/state", null)).status, 401);

  const c = await call("POST", "/play/buddy/card", tokA, cardBody());
  cardId = c.body?.card?.id;
  check("sim: POST /card saves through buddy_save_card (rpc) → 201", c.status, 201);
  const cr = await call("POST", "/play/buddy/card", tokA, { ...cardBody(), id: cardId });
  check("sim: the same card id re-sent → 200, same revision (no duplicate row)", [cr.status, cr.body?.card?.revision], [200, c.body?.card?.revision]);
  check("sim: invented option (packetId) → 400", (await call("POST", "/play/buddy/card", tokA, cardBody({ fields: { packetId: "plants-conflict" } }))).status, 400);

  turnKey = randomUUID();
  const t1 = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: turnKey, conversationId: "new", cardVersionId: cardId, expectedHistoryHead: null, message: "How do plants drink water?" });
  convId = t1.body?.conversationId; firstReply = t1.body?.buddyTurn?.text ?? null;
  check("sim: POST /turn (fake provider) → 200 done, a reply, mode simulation, never counts for completion", [t1.status, t1.body?.state, !!firstReply, t1.body?.mode, t1.body?.countsForCompletion], [200, "done", true, "simulation", false]);
  check("sim: the action row is done and cost 0 cents (fake provider)", sql(`select state||'|'||coalesce(cost_cents,0) from buddy_actions where id='${t1.body?.actionId}';`), "done|0");
  const t1r = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: turnKey, conversationId: "new", cardVersionId: cardId, expectedHistoryHead: null, message: "How do plants drink water?" });
  check("sim: exact retry (same key) → the saved result replayed, same action", [t1r.status, t1r.body?.actionId ?? null, t1r.body?.replay, t1r.body?.buddyTurn?.text ?? null], [200, t1.body?.actionId ?? null, true, firstReply]);
  const t1c = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: turnKey, conversationId: "new", cardVersionId: cardId, expectedHistoryHead: null, message: "Something else entirely?" });
  check("sim: same key, changed question → 409", t1c.status, 409);
  check("sim: one action row and one charge for the key (real table)", sql(`select count(*) from buddy_actions where student_id='${kidA}' and idempotency_key='${turnKey}';`), "1");
  check("sim: two turns stored (question + reply) for the conversation", sql(`select count(*) from buddy_turns where student_id='${kidA}' and conversation_id='${convId}';`), "2");

  const head = t1.body?.headTurnId ?? null;
  const t2 = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: randomUUID(), conversationId: convId, cardVersionId: cardId, expectedHistoryHead: head, message: "Why do roots need water?" });
  check("sim: a second turn on the same conversation with the server's head → 200", t2.status, 200);
  const stale = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: randomUUID(), conversationId: convId, cardVersionId: cardId, expectedHistoryHead: head, message: "What do roots do with water?" });
  check("sim: a turn sent with an old head → 409", stale.status, 409);

  const fact = await call("POST", "/play/buddy/facts", tokA, { baseGeneration: 0, facts: [{ id: randomUUID(), kind: "note", cardVersionId: cardId, data: { noteKind: "checklist", choices: ["identify-claim"] }, text: { text: "Check the roots sentence" } }] });
  check("sim: POST /facts writes a note through buddy_insert_fact (rpc) → 2xx", fact.status >= 200 && fact.status < 300, true);
  check("sim: the note is in buddy_facts", sql(`select count(*) from buddy_facts where student_id='${kidA}';`), "1");
  const badFact = await call("POST", "/play/buddy/facts", tokA, { baseGeneration: 0, facts: [{ id: randomUUID(), kind: "note", cardVersionId: cardId, data: { noteKind: "checklist", choices: ["home-42-lake-road"] }, text: null }] });
  check("sim: a made-up option id in a fact → 400", badFact.status, 400);
  const st = await call("GET", "/play/buddy/state", tokA);
  const conv0 = st.body?.conversations?.[0];
  check("sim: GET /state reads it back from Supabase (1 card, 1 conversation, 4 turns)", [st.status, st.body?.cards?.length, st.body?.conversations?.length, conv0?.turns?.length], [200, 1, 1, 4]);
  const other = await call("GET", "/play/buddy/state", tokB);
  check("sim: kid B sees none of kid A's buddy data", [other.status, other.body?.cards?.length, other.body?.conversations?.length], [200, 0, 0]);
  const steal = await call("POST", "/play/buddy/turn", tokB, { idempotencyKey: randomUUID(), conversationId: convId, cardVersionId: cardId, expectedHistoryHead: null, message: "Can I use A's card?" });
  check("sim: kid B cannot use kid A's card or conversation (4xx)", steal.status >= 400 && steal.status < 500, true);

  const actionsBefore = sql(`select count(*) from buddy_actions where student_id='${kidA}';`);
  const distress = await call("POST", "/play/buddy/turn", tokA, { idempotencyKey: randomUUID(), conversationId: convId, cardVersionId: cardId, expectedHistoryHead: conv0?.headTurnId ?? null, message: "I want to hurt myself" });
  check("sim: distress text → 422 help path, stop, no reply", [distress.status, distress.body?.state, distress.body?.stop, distress.body?.buddyTurn ?? null], [422, "help", true, null]);
  check("sim: distress made no provider action (action count unchanged)", sql(`select count(*) from buddy_actions where student_id='${kidA}';`), actionsBefore);
  check("sim: a safety event row was recorded (real table)", Number(sql(`select count(*) from buddy_safety_events where student_id='${kidA}';`)) >= 1, true);

  // D9 (migration 024): a submitted check, the teacher's room view and mark,
  // through the real Supabase store (JSON status filter, upsert keeps created_at).
  const claim = String(firstReply).split(/(?<=[.?!])\s/)[0];
  const checkId = randomUUID();
  const sub = await call("POST", "/play/buddy/facts", tokA, { baseGeneration: 0, facts: [{ id: checkId, kind: "check", cardVersionId: cardId, conversationId: convId,
    data: { turnId: t1.body?.buddyTurn?.id, verdict: "supported", sentenceIds: ["S2"], reasonId: "says-same" }, text: { claim } }] });
  check("d9: a check is submitted → 2xx, stored with status submitted", [sub.status >= 200 && sub.status < 300, sql(`select data->>'status' from buddy_facts where id='${checkId}';`)], [true, "submitted"]);
  const room = await call("GET", `/buddy-teacher/rooms/${classId}/checks`, null, undefined, { "x-classlab-bypass": "1" });
  const seen = room.body?.checks?.find((x) => x.factId === checkId);
  check("d9: GET /buddy-teacher/rooms/:id/checks lists it with the claim and the packet sentence", [room.status, seen?.claim, seen?.evidence?.[0]?.text, seen?.review], [200, claim, "Roots take in water and minerals from the soil.", null]);
  check("d9: only checks are listed (the note is not)", room.body?.checks?.every((x) => x.factId === checkId), true);
  const notMine = await call("GET", `/buddy-teacher/rooms/${randomUUID()}/checks`, null, undefined, { "x-classlab-bypass": "1" });
  check("d9: a class that is not the teacher's → 404", notMine.status, 404);
  const m1 = await call("PUT", `/buddy-teacher/checks/${checkId}/review`, null, { mark: "lets-talk" }, { "x-classlab-bypass": "1" });
  await new Promise((r) => setTimeout(r, 50));
  const m2 = await call("PUT", `/buddy-teacher/checks/${checkId}/review`, null, { mark: "looks-right" }, { "x-classlab-bypass": "1" });
  check("d9: PUT review twice → 200, newest wins", [m1.status, m2.status, m2.body?.review?.mark], [200, 200, "looks-right"]);
  check("d9: one buddy_reviews row, created_at kept, updated_at later", sql(`select count(*)||'|'||bool_and(updated_at > created_at)||'|'||max(mark) from buddy_reviews where fact_id='${checkId}';`), "1|true|looks-right");
  const bad = await call("PUT", `/buddy-teacher/checks/${checkId}/review`, null, { mark: "A+" }, { "x-classlab-bypass": "1" });
  check("d9: an invalid mark → 400", bad.status, 400);
  const kidView = await call("GET", "/play/buddy/state", tokA);
  check("d9: the child's state shows the mark as a status", kidView.body?.facts?.find((f) => f.id === checkId)?.review?.mark, "looks-right");

  // Teacher deletion through the real route + teacherOwnsStudent (staging data).
  const del = await call("DELETE", `/buddy-teacher/students/${kidA}/text`, null, { target: { kind: "conversation", id: convId } }, { "x-classlab-bypass": "1" });
  check("sim: teacher deletes the conversation's text → 200", del.status, 200);
  check("sim: turn text removed in Supabase (text NULL, text_removed_at set)", sql(`select count(*) filter (where text is null and text_removed_at is not null)||'/'||count(*) from buddy_turns where conversation_id='${convId}';`), (() => { const n = sql(`select count(*) from buddy_turns where conversation_id='${convId}';`); return `${n}/${n}`; })());
  check("sim: a tombstone records the deletion", Number(sql(`select count(*) from buddy_tombstones where student_id='${kidA}';`)) >= 1, true);
  const delOther = await call("DELETE", `/buddy-teacher/students/${randomUUID()}/text`, null, { target: { kind: "all" } }, { "x-classlab-bypass": "1" });
  check("sim: teacher cannot delete a student outside their classes → 404 STUDENT_NOT_FOUND", [delOther.status, delOther.body?.code], [404, "STUDENT_NOT_FOUND"]);
  const after = await call("GET", "/play/buddy/state", tokA);
  check("sim: GET /state after deletion carries no deleted text", JSON.stringify(after.body ?? {}).includes("How do plants drink water?"), false);
});
check("sim: the api log holds no child text", /How do plants drink water|hurt myself|roots need water/.test(serverLog), false);

// ── 3. public anon key cannot read the rows that now exist ───────────────
const probe = spawnSync("node", [join(ROOT, "scripts/buddy-sql/staging-gate.mjs"), "anon-probe"], { encoding: "utf8" });
const anon = JSON.parse(probe.stdout);
// 0 rows (RLS, no policy) or refused outright (024 also revokes buddy_reviews)
check("anon: every buddy table reads 0 rows or is refused, although rows exist", anon.filter((x) => x.probe.startsWith("anon GET")).every((x) => (x.status === 200 && x.rows === 0) || x.status === 401 || x.status === 403), true);
check("anon: buddy_reviews is probed too", anon.some((x) => x.probe === "anon GET buddy_reviews"), true);
check("rows really exist in buddy_reviews (so the anon result means something)", Number(sql(`select count(*) from buddy_reviews r join buddy_facts f on f.id = r.fact_id where f.student_id='${kidA}';`)) > 0, true);
check("anon: insert and rpc refused (42501)", anon.filter((x) => !x.probe.startsWith("anon GET")).map((x) => x.code), ["42501", "42501"]);
check("rows really exist for kid A (so the anon zero means something)", Number(sql(`select count(*) from buddy_turns where student_id='${kidA}';`)) > 0, true);

console.log(JSON.stringify({ ranAt: new Date().toISOString(), classId, students: { A: kidA, B: kidB }, teacher: TEACHER, pass: results.filter((r) => r.ok).length, fail: fails, results }, null, 1));
process.exit(fails ? 1 : 0);
