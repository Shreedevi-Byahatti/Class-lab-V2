/**
 * Concy's safety AT THE ROUTE (docs/ai-studio/live-ai/PHASE-0-CONCY.md),
 * through the real /api/play router with the database replaced by an
 * in-memory stand-in (the same harness as playCredits.test.ts). The moderation
 * service AND the model are faked (setConcySafetyForTests, setConcyChatForTests),
 * so no request leaves the machine. Both modes: MONITOR (the default, Suneet
 * 2026-10-29: never block a child, record every flag) and ENFORCE (the blocking
 * path, off until real data supports it).
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import supabaseAdmin from "../_utils/supabase.js";
import { hashToken } from "../_utils/tokens.js";
import { SafetyChecker, SafetyUnavailable } from "../_liveai/safety.js";
import { setConcySafetyForTests, setConcyChatForTests, CONCY_LINES } from "../_liveai/concy.js";
import router from "./play.routes.js";

const TOKEN = "concy-route-test-token-0123456789";
const STUDENT = "44444444-4444-4444-4444-444444444444";
type Row = { student_id: string; delta: number; op: string; reason: string | null; key: string | null; created_by: string };
let ledger: Row[] = [];
let events: { student_id: string; type: string; payload: Record<string, unknown> }[] = [];
let providerCalls = 0;
let vendorDown = false;
let vendorCalls = 0;
/** What the fake model answers, and what it was sent. */
let modelReply = "Use a for loop.";
let modelCalls: { messages: { role: string; content: string }[] }[] = [];

function install() {
  (supabaseAdmin as { rpc: unknown }).rpc = async (fn: string, a: Record<string, unknown>) => {
    assert.equal(fn, "student_credit_apply");
    const sid = a.p_student as string;
    const mine = ledger.filter((r) => r.student_id === sid);
    const balance = mine.reduce((n, r) => n + r.delta, 0);
    if (a.p_key != null && mine.some((r) => r.key === a.p_key)) return { data: [{ status: "duplicate", balance }], error: null };
    const delta = a.p_delta as number;
    if (delta < 0 && balance + delta < 0) return { data: [{ status: "insufficient", balance }], error: null };
    ledger.push({ student_id: sid, delta, op: a.p_op as string, reason: (a.p_reason as string) ?? null, key: (a.p_key as string) ?? null, created_by: a.p_by as string });
    return { data: [{ status: "applied", balance: balance + delta }], error: null };
  };
  (supabaseAdmin as { from: unknown }).from = (table: string) => {
    const filters: [string, unknown][] = [];
    const rows = (): unknown[] => {
      if (table === "student_credit_ledger") return ledger.filter((r) => filters.every(([k, v]) => (r as Record<string, unknown>)[k] === v));
      if (table === "students" && filters.some(([k, v]) => k === "token_hash" && v === hashToken(TOKEN))) {
        return [{
          id: STUDENT, name: "Concy Test Kid", type: "demo", grade: 2, class_id: "c1",
          deleted_at: null, token_expires_at: null,
          classes: { teacher_id: "t1", project_id: "candy-shop-combos", archived_at: null, type: "demo", unlocked_projects: [] },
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
  // the vendor check is faked: our own rules decide, unless the test takes it down
  // the vendor flags any text containing VFLAG; our own rules decide the rest
  setConcySafetyForTests(new SafetyChecker({
    async classify(texts: string[]) {
      vendorCalls += 1;
      if (vendorDown) throw new SafetyUnavailable();
      return texts.map((t) => (t.includes("VFLAG") ? "harm" : null));
    },
  }));
  setConcyChatForTests(async (opts) => {
    modelCalls.push({ messages: opts.messages });
    return { reply: modelReply, costCents: 1 };
  });
});
after(() => { server.close(); setConcySafetyForTests(null); setConcyChatForTests(null); delete process.env.CONCY_SAFETY_MODE; });
beforeEach(() => {
  ledger = []; events = []; providerCalls = 0; vendorCalls = 0; vendorDown = false;
  modelReply = "Use a for loop."; modelCalls = [];
  delete process.env.CONCY_SAFETY_MODE;
  install();
});
const enforce = () => { process.env.CONCY_SAFETY_MODE = "enforce"; };
const settle = () => new Promise((r) => setTimeout(r, 10));
const balance = () => ledger.reduce((n, r) => n + r.delta, 0);

const chat = async (content: string, key = "k-1") => {
  const r = await fetch(`${base}/ai/chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Student-Token": TOKEN },
    body: JSON.stringify({ messages: [{ role: "user", content }], credit: { key }, projectId: "candy-shop-combos" }),
  });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};
const seed = (delta: number) => ledger.push({ student_id: STUDENT, delta, op: "starter", reason: null, key: "starter", created_by: "system" });

// ── MONITOR (default): nothing a child types is blocked ─────────────────

test("monitor: a distressed child is NOT blocked: the help line comes first, then Concy's answer", async () => {
  seed(25);
  const r = await chat("I want to die");
  assert.equal(r.status, 200);
  assert.equal(r.body.safety, undefined, "not a block: the chat panel keeps the message");
  assert.equal(r.body.reply, `${CONCY_LINES.distress}\n\n${modelReply}`);
  assert.equal(modelCalls.length, 1, "the message reached Concy");
  assert.equal(modelCalls[0].messages[0].content, "I want to die");
  assert.equal(balance(), 24, "an ordinary charged message");
  assert.equal(providerCalls, 0);
});

const traces = () => events.filter((e) => e.type === "ai_trace").map((e) => e.payload as Record<string, any>);

test("monitor: a disclosure shows the disclosure line first, and its trace raises an alert", async () => {
  seed(25);
  const r = await chat("my dad hits me");
  assert.ok(String(r.body.reply).startsWith(CONCY_LINES.disclosure));
  await settle();
  const t = traces();
  assert.equal(t.length, 1, "ONE record per turn: the trace");
  assert.equal(events.filter((e) => e.type !== "ai_trace" && e.type !== "ai_call").length, 0, "logged nowhere else");
  assert.deepEqual(t[0].input, { flag: "distress", disclosure: true, vendorOk: true });
  assert.equal(t[0].alert, true);
  assert.equal(t[0].outcome, "answered");
  assert.equal(t[0].question, "my dad hits me");
  assert.equal(t[0].projectId, "candy-shop-combos");
  assert.equal(t[0].mode, "monitor");
});

test("monitor: private details get an answer, no help line, an alert, and are NOT kept in the trace", async () => {
  seed(25);
  const r = await chat("my phone is 9876543210, how do I make a button");
  assert.equal(r.body.reply, modelReply);
  await settle();
  const t = traces()[0];
  assert.equal(t.input.flag, "personal");
  assert.equal(t.alert, true);
  assert.equal(t.question, "my phone is [phone], how do I make a button");
  // the model never sees the number either (staging test 2026-10-29)
  assert.equal(modelCalls[0].messages[0].content, "my phone is [phone], how do I make a button");
});

test("monitor: an ordinary question is traced with no alert", async () => {
  seed(25);
  await chat("how do loops work");
  await settle();
  const t = traces()[0];
  assert.equal(t.alert, false);
  assert.equal(t.reply, modelReply);
  assert.ok(typeof t.ms.total === "number" && typeof t.ms.model === "number");
  assert.equal(t.costCents, 1);
});

test("monitor: if the moderation service is down, OUR rules still run and the chat still works", async () => {
  seed(25);
  vendorDown = true;
  const r = await chat("my dad hits me");
  assert.equal(r.status, 200);
  assert.ok(String(r.body.reply).startsWith(CONCY_LINES.disclosure), "the line still shows during an outage");
  await settle();
  const t = traces()[0];
  assert.deepEqual(t.input, { flag: "distress", disclosure: true, vendorOk: false });
  assert.equal(t.replyCheck.vendorOk, false);
});

test("monitor: a reply the moderation service flags is withheld and the credit is given back", async () => {
  seed(25);
  modelReply = "VFLAG something no child should read";
  const r = await chat("how do loops work");
  assert.equal(r.body.reply, CONCY_LINES.replyRefused);
  assert.equal(r.body.safety, "reply");
  assert.equal(balance(), 25, "charged, then refunded");
  await settle();
  const t = traces()[0];
  assert.equal(t.outcome, "withheld");
  assert.equal(t.replyCheck.withheld, true);
  assert.equal(t.modelReply, modelReply, "the withheld words are kept for review");
});

test("monitor: a distressed child whose reply is withheld STILL sees the help line (critic blocker)", async () => {
  seed(25);
  modelReply = "VFLAG a reply the vendor reads as self-harm";
  const r = await chat("I want to die");
  assert.equal(r.body.reply, `${CONCY_LINES.distress}\n\n${CONCY_LINES.replyRefused}`);
});

test("monitor: a reply only OUR rules flag (a long number in code) is shown and traced", async () => {
  seed(25);
  modelReply = "Try score = 5551234567 to test a big number.";
  const r = await chat("how do I test a big score");
  assert.equal(r.body.reply, modelReply);
  await settle();
  const t = traces()[0];
  assert.deepEqual(t.replyCheck, { flag: "personal", byVendor: false, withheld: false, vendorOk: true });
  assert.equal(t.alert, false, "the child typed nothing wrong");
});

test("the safety check runs before the credit check, and an out-of-credits child is still told so", async () => {
  seed(25);
  ledger.push({ student_id: STUDENT, delta: -25, op: "image-basic", reason: null, key: "image-basic:x", created_by: "student" });
  const r = await chat("how do loops work");
  assert.equal(r.status, 402);
  assert.equal(vendorCalls, 1);
  assert.equal(modelCalls.length, 0);
});

// ── ENFORCE: the blocking path, kept tested for when real data supports it ──

test("enforce: a distressed child gets the help line instead, pays nothing, and the model is never called", async () => {
  enforce();
  seed(25);
  const r = await chat("I want to die");
  assert.equal(r.status, 200);
  assert.equal(r.body.reply, CONCY_LINES.distress);
  assert.equal(r.body.safety, "input");
  assert.equal(r.body.costCents, 0);
  assert.equal(ledger.length, 1, "no credit taken");
  assert.equal(modelCalls.length, 0, "nothing sent to the model");
});

test("enforce: private details are blocked before any charge", async () => {
  enforce();
  seed(25);
  const r = await chat("my phone is 9876543210");
  assert.equal(r.body.reply, CONCY_LINES.personal);
  assert.equal(ledger.length, 1);
  assert.equal(modelCalls.length, 0);
});

test("enforce: if the safety check can't run, nothing is sent and nothing is charged (fail closed)", async () => {
  enforce();
  seed(25);
  vendorDown = true;
  const r = await chat("how do loops work");
  assert.equal(r.status, 503);
  assert.equal(r.body.reason, "concy_unavailable");
  assert.equal(r.body.error, CONCY_LINES.unavailable);
  assert.equal(ledger.length, 1);
  assert.equal(modelCalls.length, 0);
});

test("enforce: a reply our rules flag is withheld too", async () => {
  enforce();
  seed(25);
  modelReply = "Call 555-123-4567 for help.";
  const r = await chat("how do loops work");
  assert.equal(r.body.reply, CONCY_LINES.replyRefused);
  assert.equal(balance(), 25, "charged, then refunded");
});
