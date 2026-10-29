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
import { setLessonAskForTests, LESSON_AI_LINES, LESSON_AI_PROMPT_VERSION } from "../_liveai/lessonAi.js";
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
          classes: { teacher_id: "t1", project_id: studentType === "paid" ? L1 : "candy-shop-combos", archived_at: null, type: studentType, unlocked_projects: [L1] },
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
});
after(() => { server.close(); setConcySafetyForTests(null); setLessonAskForTests(null); delete process.env.CONCY_SAFETY_MODE; });
beforeEach(() => {
  events = []; ledgerWrites = 0; providerCalls = 0; vendorDown = false; lessonOff = false;
  studentType = "paid"; modelReply = "Carbon dioxide."; modelFails = false; modelCalls = [];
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
