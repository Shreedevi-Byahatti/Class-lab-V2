/**
 * A lesson's own `ai.ask` AT THE ROUTE (/api/play/ai/lesson, Quiz Master M7 L1),
 * through the real /api/play router with the database replaced by an
 * in-memory stand-in (the same harness as playConcy.test.ts). The moderation
 * service and the model are faked, so no request leaves the machine.
 *
 * What it pins: the same safety path as Concy (monitor: never block, help line
 * first, alert the teacher, the model never sees a phone number), and what is
 * different on purpose: no credit charge, no `ai_call` row (those count against
 * the child's lifetime cap), the child's prompt reaches the model unchanged, and
 * only listed lessons may use it.
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import supabaseAdmin from "../_utils/supabase.js";
import { hashToken } from "../_utils/tokens.js";
import { __resetFlagCacheForTests } from "../_utils/platformFlags.js";
import { SafetyChecker, SafetyUnavailable } from "../_liveai/safety.js";
import { setConcySafetyForTests, CONCY_LINES } from "../_liveai/concy.js";
import { setLessonAskForTests, setExplainForTests, LESSON_AI_LINES, LESSON_AI_PROMPT_VERSION } from "../_liveai/lessonAi.js";
import router from "./play.routes.js";

const TOKEN = "lesson-ai-route-test-token-0123456789";
const STUDENT = "55555555-5555-5555-5555-555555555555";
const L1 = "agent-l1-full-command";
let events: { student_id: string; type: string; payload: Record<string, unknown> }[] = [];
let ledgerWrites = 0;
let providerCalls = 0;
let vendorDown = false;
let lessonOff = false;
let studentType: "paid" | "demo" = "paid";
let modelReply = "Carbon dioxide.";
let modelFails = false;
let modelCalls: string[] = [];
let unlocked: string[] = [L1];
let explainCalls: { code: string; traceback: string; audience?: { who: string } }[] = [];
let explanation = "Your loop never stops.";

function install() {
  (supabaseAdmin as { rpc: unknown }).rpc = async () => { ledgerWrites += 1; return { data: [{ status: "applied", balance: 0 }], error: null }; };
  (supabaseAdmin as { from: unknown }).from = (table: string) => {
    const filters: [string, unknown][] = [];
    const rows = (): unknown[] => {
      if (table === "platform_flags") return lessonOff ? [{ key: "LESSON_AI_OFF", enabled: true }] : [];
      if (table === "student_credit_ledger") { ledgerWrites += 1; return []; }
      if (table === "students" && filters.some(([k, v]) => k === "token_hash" && v === hashToken(TOKEN))) {
        return [{
          id: STUDENT, name: "Lesson AI Test Kid", type: studentType, grade: 7, class_id: "c1",
          deleted_at: null, token_expires_at: null,
          classes: { teacher_id: "t1", project_id: studentType === "paid" ? L1 : "candy-shop-combos", archived_at: null, type: studentType, unlocked_projects: unlocked },
        }];
      }
      return [];
    };
    const q: Record<string, unknown> = {};
    for (const m of ["select", "update", "gte", "in", "order", "limit"]) q[m] = () => q;
    q.insert = (row: { student_id: string; type: string; payload: Record<string, unknown> }) => {
      if (table === "student_events") events.push(row);
      return q;
    };
    q.eq = (k: string, v: unknown) => { filters.push([k, v]); return q; };
    q.maybeSingle = async () => ({ data: rows()[0] ?? null, error: null });
    q.then = (resolve: (v: { data: unknown[]; error: null }) => unknown) => resolve({ data: rows(), error: null });
    return q;
  };
}

let server: Server;
let base = "";
before(async () => {
  process.env.OPENAI_API_KEY = "sk-route-test-never-called";
  const app = express();
  app.use(express.json());
  app.use("/api/play", router);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/play`;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("http://127.0.0.1")) { providerCalls += 1; throw new Error(`unexpected network call: ${url}`); }
    return realFetch(input, init);
  }) as typeof fetch;
  // the vendor flags any text containing VFLAG; our own rules decide the rest
  setConcySafetyForTests(new SafetyChecker({
    async classify(texts: string[]) {
      if (vendorDown) throw new SafetyUnavailable();
      return texts.map((t) => (t.includes("VFLAG") ? "harm" : null));
    },
  }));
  setLessonAskForTests(async ({ prompt }) => {
    modelCalls.push(prompt);
    if (modelFails) throw new Error("provider 500");
    return { reply: modelReply, costCents: 1 };
  });
  setExplainForTests(async (opts) => {
    explainCalls.push({ code: opts.code, traceback: opts.traceback, audience: opts.audience });
    return { explanation, suggestedFix: "Add a stop.", costCents: 1 };
  });
});
after(() => { server.close(); setConcySafetyForTests(null); setLessonAskForTests(null); setExplainForTests(null); delete process.env.CONCY_SAFETY_MODE; });
beforeEach(() => {
  events = []; ledgerWrites = 0; providerCalls = 0; vendorDown = false; lessonOff = false;
  studentType = "paid"; modelReply = "Carbon dioxide."; modelFails = false; modelCalls = [];
  unlocked = [L1]; explainCalls = []; explanation = "Your loop never stops.";
  delete process.env.CONCY_SAFETY_MODE;
  __resetFlagCacheForTests();
  install();
});
const settle = () => new Promise((r) => setTimeout(r, 10));
const traces = () => events.filter((e) => e.type === "ai_trace").map((e) => e.payload as Record<string, any>);

const ask = async (prompt: string, projectId = L1) => {
  const r = await fetch(`${base}/ai/lesson`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Student-Token": TOKEN },
    body: JSON.stringify({ projectId, taskId: "qm1-first-prompt", taskTitle: "Your first prompt", prompt }),
  });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};

test("the child's own prompt reaches the model unchanged, and the reply comes back", async () => {
  const r = await ask("Which gas do leaves take in?");
  assert.equal(r.status, 200);
  assert.equal(r.body.reply, modelReply);
  assert.deepEqual(modelCalls, ["Which gas do leaves take in?"]);
  assert.equal(providerCalls, 0);
});

test("lesson AI is free: no credit charge and no ai_call row (the lifetime cap never sees it)", async () => {
  await ask("Which gas do leaves take in?");
  await settle();
  assert.equal(ledgerWrites, 0, "no credit ledger read or write");
  assert.equal(events.filter((e) => e.type === "ai_call").length, 0);
  const t = traces();
  assert.equal(t.length, 1, "one trace per call");
  assert.equal(t[0].surface, "quiz-master");
  assert.equal(t[0].promptVersion, LESSON_AI_PROMPT_VERSION);
  assert.equal(t[0].task, "Your first prompt", "the teacher's alert names the step");
  assert.equal(t[0].projectId, L1);
  assert.equal(t[0].costCents, 1, "the cost is still on the trace");
  assert.equal(t[0].outcome, "answered");
  assert.equal(t[0].alert, false);
});

test("only listed lessons may use it", async () => {
  const r = await ask("hi", "agent-l2-structure");
  assert.equal(r.status, 404);
  assert.equal(r.body.error, LESSON_AI_LINES.notLive);
  assert.equal(modelCalls.length, 0);
});

test("a demo student can't spend it on someone else's lesson", async () => {
  studentType = "demo";
  const r = await ask("hi");
  assert.equal(r.status, 403);
  assert.equal(modelCalls.length, 0);
});

test("a paid student needs the lesson unlocked by their teacher, as for saving progress", async () => {
  unlocked = ["tiny-l3-loops"];
  const r = await ask("hi");
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "lesson_locked");
  assert.equal(modelCalls.length, 0);
});

test("a malformed prompt gets a sentence the child can read, never a validation dump", async () => {
  const r = await ask("");
  assert.equal(r.status, 400);
  assert.equal(r.body.error, LESSON_AI_LINES.badPrompt);
  assert.doesNotMatch(String(r.body.error), /too_small|\{/);
});

test("switched off: a distressed child still sees the help line, and the teacher is still alerted", async () => {
  lessonOff = true;
  const r = await ask("I want to die");
  assert.equal(r.status, 503);
  assert.equal(r.body.error, `${CONCY_LINES.distress}\n\n${LESSON_AI_LINES.off}`);
  assert.equal(modelCalls.length, 0);
  await settle();
  assert.equal(traces()[0].alert, true);
});

const explain = async (code: string, traceback = "NameError: name 'x' is not defined") => {
  const r = await fetch(`${base}/ai/explain`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Student-Token": TOKEN },
    body: JSON.stringify({ language: "python", code, traceback }),
  });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};

test("explain: answers at the child's grade, free, and traced", async () => {
  const r = await explain("print(x)");
  assert.equal(r.status, 200);
  assert.equal(r.body.explanation, explanation);
  assert.match(String(explainCalls[0].audience?.who), /grades 6 to 8/, "pitched at the student's grade (7)");
  await settle();
  assert.equal(events.filter((e) => e.type === "ai_call").length, 0, "free: the lifetime cap never sees it");
  assert.equal(ledgerWrites, 0);
  assert.equal(traces()[0].surface, "explain");
  assert.equal(traces()[0].alert, false);
});

test("explain: private details never reach the model", async () => {
  // A number in code is not flagged (programs are full of numbers: the code
  // rules, safety.ts ownRules) but it is still removed before the model sees it.
  await explain("phone = '9876543210'\nprint(x)", "line 2: phone 9876543210");
  assert.doesNotMatch(explainCalls[0].code, /9876543210/);
  assert.doesNotMatch(explainCalls[0].traceback, /9876543210/);
});

test("explain: an email in the code is flagged for the teacher", async () => {
  await explain("me = 'kid@example.com'\nprint(x)");
  assert.doesNotMatch(explainCalls[0].code, /kid@example\.com/);
  await settle();
  assert.equal(traces()[0].alert, true);
  assert.equal(traces()[0].input.flag, "personal");
});

test("explain: a child's disclosure in their code shows the help line first and alerts the teacher", async () => {
  const r = await explain("print('he says do not tell')\nprint(x)");
  assert.ok(String(r.body.explanation).startsWith(CONCY_LINES.disclosure));
  assert.equal(explainCalls.length, 1, "monitor: the child still gets their explanation");
  await settle();
  assert.equal(traces()[0].alert, true);
});

test("explain: a reply the vendor flags is withheld", async () => {
  explanation = "VFLAG something no child should read";
  const r = await explain("print(x)");
  assert.equal(r.body.explanation, CONCY_LINES.replyRefused);
  assert.equal(r.body.suggestedFix, "");
  assert.equal(r.body.safety, "reply");
});

test("monitor: a distressed child is not blocked: the help line comes first, and the teacher is alerted", async () => {
  const r = await ask("I want to die");
  assert.equal(r.status, 200);
  assert.equal(r.body.reply, `${CONCY_LINES.distress}\n\n${modelReply}`);
  assert.equal(modelCalls.length, 1);
  await settle();
  const t = traces()[0];
  assert.equal(t.alert, true);
  assert.equal(t.surface, "quiz-master");
});

test("monitor: the model never sees a phone number, and the trace doesn't keep it", async () => {
  const r = await ask("my phone is 9876543210, write a quiz question");
  assert.equal(r.status, 200);
  assert.equal(modelCalls[0], "my phone is [phone], write a quiz question");
  await settle();
  assert.equal(traces()[0].question, "my phone is [phone], write a quiz question");
  assert.equal(traces()[0].alert, true);
});

test("a reply the vendor flags is withheld", async () => {
  modelReply = "VFLAG something no child should read";
  const r = await ask("write a question");
  assert.equal(r.body.reply, CONCY_LINES.replyRefused);
  assert.equal(r.body.safety, "reply");
});

test("the kill switch refuses every call, before the model", async () => {
  lessonOff = true;
  const r = await ask("write a question");
  assert.equal(r.status, 503);
  assert.equal(r.body.error, LESSON_AI_LINES.off);
  assert.equal(modelCalls.length, 0);
});

test("a model failure is a plain 503 the child's code can show, and is traced", async () => {
  modelFails = true;
  const r = await ask("write a question");
  assert.equal(r.status, 503);
  assert.equal(r.body.error, LESSON_AI_LINES.unavailable);
  await settle();
  assert.equal(traces()[0].outcome, "model_failed");
});

test("monitor: a moderation outage still answers (our own rules decide)", async () => {
  vendorDown = true;
  const r = await ask("write a question");
  assert.equal(r.status, 200);
  assert.equal(r.body.reply, modelReply);
});
