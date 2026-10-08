/**
 * The credit rules AT THE ROUTES, through the real /api/play router mounted on
 * express, with the database replaced by an in-memory stand-in (the same
 * ledger semantics as migration 021). Every case here is decided BEFORE any
 * provider call, so the tests need no network and no AI key does anything.
 * Charge-then-refund on a real provider failure is proven on staging instead.
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import supabaseAdmin from "../_utils/supabase.js";
import { hashToken } from "../_utils/tokens.js";
import router from "./play.routes.js";

const TOKEN = "route-test-token-0123456789";
const STUDENT = "33333333-3333-3333-3333-333333333333";
type Row = { student_id: string; delta: number; op: string; reason: string | null; key: string | null; created_by: string };
let ledger: Row[] = [];
let providerCalls = 0;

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
      if (table === "student_credit_ledger") {
        return ledger.filter((r) => filters.every(([k, v]) => (r as Record<string, unknown>)[k] === v));
      }
      if (table === "students" && filters.some(([k, v]) => k === "token_hash" && v === hashToken(TOKEN))) {
        return [{
          id: STUDENT, name: "Route Test Kid", type: "demo", grade: null, class_id: "c1",
          deleted_at: null, token_expires_at: null,
          classes: { teacher_id: "t1", project_id: "candy-shop-combos", archived_at: null, type: "demo", unlocked_projects: [] },
        }];
      }
      return []; // spend caps, events, last_seen: nothing to report
    };
    const q: Record<string, unknown> = {};
    for (const m of ["select", "update", "insert", "gte", "in", "order", "limit"]) q[m] = () => q;
    q.eq = (k: string, v: unknown) => { filters.push([k, v]); return q; };
    q.maybeSingle = async () => ({ data: rows()[0] ?? null, error: null });
    q.then = (resolve: (v: { data: unknown[]; error: null }) => unknown) => resolve({ data: rows(), error: null });
    return q;
  };
}

let server: Server;
let base = "";
before(async () => {
  // set so the config check passes; every case below stops before using it
  process.env.OPENAI_API_KEY = "sk-route-test-never-called";
  process.env.FAL_KEY = "route-test-never-called";
  const app = express();
  app.use(express.json());
  app.use("/api/play", router);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/play`;
  // any request leaving for a provider fails this test run
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("http://127.0.0.1")) { providerCalls += 1; throw new Error(`unexpected network call: ${url}`); }
    return realFetch(input, init);
  }) as typeof fetch;
});
after(() => { server.close(); });
beforeEach(() => { ledger = []; providerCalls = 0; install(); });

const post = async (path: string, body: unknown) => {
  const r = await fetch(`${base}${path}`, { method: "POST", headers: { "Content-Type": "application/json", "X-Student-Token": TOKEN }, body: JSON.stringify(body) });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};
const chat = (credit?: { key: string }, extra: Record<string, unknown> = {}) =>
  post("/ai/chat", { messages: [{ role: "user", content: "hi" }], ...(credit ? { credit } : {}), ...extra });
const seed = (delta: number, op: string, key: string | null, by: string) =>
  ledger.push({ student_id: STUDENT, delta, op, reason: null, key, created_by: by });

test("out of credits: 402 with the real balance and who to ask, before any provider call", async () => {
  seed(25, "starter", "starter", "system");
  seed(-25, "image-basic", "image-basic:x", "student");
  const r = await chat({ key: "k-broke" });
  assert.equal(r.status, 402);
  assert.equal(r.body.reason, "not_enough_credits");
  assert.equal(r.body.balance, 0);
  assert.match(String(r.body.error), /teacher or parent/);
  assert.equal(providerCalls, 0);
  assert.equal(ledger.length, 2, "nothing written");
});

test("a replayed key: 409, nothing charged, no provider call", async () => {
  seed(25, "starter", "starter", "system");
  seed(-1, "ai-chat", "ai-chat:k-used", "ai-route");
  const r = await chat({ key: "k-used" });
  assert.equal(r.status, 409);
  assert.equal(r.body.reason, "credit_key_used");
  assert.equal(providerCalls, 0);
  assert.equal(ledger.length, 2);
});

test("POST /credits/refund cannot give back a charge an AI route made", async () => {
  seed(25, "starter", "starter", "system");
  seed(-4, "image-basic", "image-basic:delivered", "ai-route");
  const r = await post("/credits/refund", { op: "image-basic", key: "delivered" });
  assert.equal(r.status, 404);
  assert.equal(ledger.length, 2);
});

test("POST /credits/refund still gives back an old tab's own /credits/spend charge", async () => {
  seed(25, "starter", "starter", "system");
  seed(-1, "ai-chat", "ai-chat:old-tab", "student");
  const r = await post("/credits/refund", { op: "ai-chat", key: "old-tab" });
  assert.equal(r.status, 200);
  assert.equal(r.body.balance, 25);
});

test("a demo student on a foreign lesson is refused BEFORE any charge", async () => {
  seed(25, "starter", "starter", "system");
  const r = await chat({ key: "k-foreign" }, { projectId: "agent-l1-full-command" });
  assert.equal(r.status, 403);
  assert.equal(ledger.length, 1, "no charge for a refused request");
});

test("a malformed credit key is refused and charges nothing", async () => {
  seed(25, "starter", "starter", "system");
  const r = await chat({ key: "has spaces" });
  assert.equal(r.status, 400);
  assert.equal(ledger.length, 1);
});

// ── POST /api/play/ai/lesson (Quiz Master live AI) at the route ──────────
// The gates are unit-tested in lessonAi.test.ts; these prove the route is
// mounted behind requireStudent and stops before any provider call.
const lesson = (extra: Record<string, unknown> = {}, token: string | null = TOKEN) =>
  fetch(`${base}/ai/lesson`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...(token ? { "X-Student-Token": token } : {}) },
    body: JSON.stringify({ projectId: "agent-l1-full-command", taskId: "first-call", kind: "text", prompt: "hi", ...extra }),
  }).then(async (r) => ({ status: r.status, body: await r.json() as Record<string, unknown> }));

test("lesson AI: no play token is a 401", async () => {
  const r = await lesson({}, null);
  assert.equal(r.status, 401);
  assert.equal(providerCalls, 0);
});

test("lesson AI: a non-Quiz-Master project is a 400, before any provider call", async () => {
  const r = await lesson({ projectId: "candy-shop-combos" });
  assert.equal(r.status, 400);
  assert.equal(providerCalls, 0);
});

test("lesson AI: a demo student cannot use a Quiz Master lesson that is not their own", async () => {
  const r = await lesson();
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "lesson_locked");
  assert.equal(providerCalls, 0);
});
