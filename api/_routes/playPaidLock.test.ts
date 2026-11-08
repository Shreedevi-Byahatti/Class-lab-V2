/**
 * A paid child, through the real /api/play router with the database replaced
 * by an in-memory stand-in and every provider request refused:
 *
 *  - /hello tells the app the room's course + grade (paid curriculum), so Home
 *    shows the classroom's lessons whatever the child's own grade says.
 *  - The AI routes refuse a lesson the teacher has not unlocked, WHEN the app
 *    names one. The current app names none on image/chat/explain, so an
 *    unnamed request still works (AI stays on); that is a known, open gap.
 *  - A new classroom's anchor lesson (project_id, never unlocked) is no way in.
 *  - Unpublishing a lesson (status change, regenerated policy) stops new work
 *    in it even where it was unlocked; the unlock and saved work are kept.
 *
 * No request leaves this process: the models are faked, and installNoNetwork
 * refuses any non-loopback socket (the OpenAI SDK ignores a fetch block).
 */
import { test, before, after, beforeEach } from "node:test";
import assert from "node:assert/strict";
import express from "express";
import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import https from "node:https";
import { installNoNetwork } from "../_utils/testNoNetwork.js";
import supabaseAdmin from "../_utils/supabase.js";
import { hashToken } from "../_utils/tokens.js";
import { SafetyChecker } from "../_liveai/safety.js";
import { setConcySafetyForTests, setConcyChatForTests } from "../_liveai/concy.js";
import { setExplainForTests } from "../_liveai/lessonAi.js";
import { setLessonPolicyForTests } from "../_utils/lessonPolicy.js";
import { buildPaidPolicy } from "../../scripts/lib/paid-policy.mjs";
import catalog from "../../client/src/data/catalog.generated.json" with { type: "json" };
import router from "./play.routes.js";

const net = installNoNetwork();
/** The real catalog with some lessons' status changed: a publish or unpublish. */
const policyWith = (changes: Record<string, string>) => {
  const cat = catalog as unknown as Parameters<typeof buildPaidPolicy>[0];
  return buildPaidPolicy({ ...cat, lessons: cat.lessons.map((l) => (l.id in changes ? { ...l, status: changes[l.id] } : l)) });
};

type Cls = { teacher_id: string; project_id: string; archived_at: null; type: string; unlocked_projects: string[]; module_id: string | null };
type Kid = { id: string; name: string; type: string; grade: number | null; class_id: string; deleted_at: null; token_expires_at: null; classes: Cls };
const kid = (id: string, type: string, grade: number | null, classes: Cls): Kid =>
  ({ id, name: id, type, grade, class_id: `c-${id}`, deleted_at: null, token_expires_at: null, classes });
const KIDS: Record<string, Kid> = {
  // QA Gus as root read him on staging: grade 4, Hatch room, L1 unlocked
  "gus-token-0123456789abcdef": kid("33333333-0000-0000-0000-000000000001", "paid", 4,
    { teacher_id: "t1", project_id: "blip-l1-hatch", archived_at: null, type: "classroom", unlocked_projects: ["blip-l1-hatch"], module_id: "how-ai-works" }),
  // a new classroom: nothing unlocked, project_id is only its anchor
  "new-token-0123456789abcdef": kid("33333333-0000-0000-0000-000000000002", "paid", 4,
    { teacher_id: "t1", project_id: "blip-l1-hatch", archived_at: null, type: "classroom", unlocked_projects: [], module_id: "how-ai-works" }),
  // a paid child whose own grade is outside the room's band: still the room's curriculum
  "off-token-0123456789abcdef": kid("33333333-0000-0000-0000-000000000003", "paid", 7,
    { teacher_id: "t1", project_id: "doodle-l1-two-jobs", archived_at: null, type: "classroom", unlocked_projects: ["doodle-l1-two-jobs"], module_id: "teach-the-machine" }),
  "g68-token-0123456789abcdef": kid("33333333-0000-0000-0000-000000000005", "paid", 7,
    { teacher_id: "t1", project_id: "agent-l1-full-command", archived_at: null, type: "classroom", unlocked_projects: ["agent-l1-full-command", "agent-l2-structure"], module_id: "build-an-ai-agent" }),
  "demo-token-0123456789abcdef": kid("33333333-0000-0000-0000-000000000004", "demo", null,
    { teacher_id: "t1", project_id: "candy-shop-combos", archived_at: null, type: "demo", unlocked_projects: [], module_id: null }),
};

type Row = { student_id: string; delta: number; op: string; key: string | null };
let ledger: Row[] = [];
let providerCalls = 0;
let progressWrites = 0;

function install() {
  (supabaseAdmin as { rpc: unknown }).rpc = async (_fn: string, a: Record<string, unknown>) => {
    const mine = ledger.filter((r) => r.student_id === a.p_student);
    const balance = mine.reduce((n, r) => n + r.delta, 0);
    const delta = a.p_delta as number;
    if (delta < 0 && balance + delta < 0) return { data: [{ status: "insufficient", balance }], error: null };
    ledger.push({ student_id: a.p_student as string, delta, op: a.p_op as string, key: (a.p_key as string) ?? null });
    return { data: [{ status: "applied", balance: balance + delta }], error: null };
  };
  (supabaseAdmin as { from: unknown }).from = (table: string) => {
    const filters: [string, unknown][] = [];
    let op = "select";
    const rows = (): unknown[] => {
      if (table === "students") {
        const hit = Object.entries(KIDS).find(([t]) => filters.some(([k, v]) => k === "token_hash" && v === hashToken(t)));
        return hit ? [hit[1]] : [];
      }
      if (table === "student_credit_ledger") return ledger.filter((r) => filters.every(([k, v]) => (r as Record<string, unknown>)[k] === v));
      return [];
    };
    const q: Record<string, unknown> = {};
    for (const m of ["select", "gte", "in", "order", "limit", "is", "neq", "like"]) q[m] = () => q;
    q.update = () => { op = "update"; return q; };
    q.upsert = () => { op = "upsert"; if (table === "student_progress") progressWrites += 1; return q; };
    q.insert = () => { op = "insert"; return q; };
    q.eq = (k: string, v: unknown) => { filters.push([k, v]); return q; };
    q.maybeSingle = async () => ({ data: op === "select" ? rows()[0] ?? null : null, error: null });
    q.single = q.maybeSingle;
    q.then = (resolve: (v: { data: unknown; error: null }) => unknown) => resolve({ data: op === "select" ? rows() : null, error: null });
    return q;
  };
}

let server: Server;
let base = "";
before(async () => {
  process.env.OPENAI_API_KEY = "sk-route-test-never-called";
  process.env.FAL_KEY = "route-test-never-called";
  const app = express();
  app.use(express.json());
  app.use("/api/play", router);
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api/play`;
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (input: Parameters<typeof fetch>[0], init?: RequestInit) => {
    const url = String(input instanceof Request ? input.url : input);
    if (!url.startsWith("http://127.0.0.1")) { providerCalls += 1; throw new Error(`blocked provider call: ${url}`); }
    return realFetch(input, init);
  }) as typeof fetch;
  setConcySafetyForTests(new SafetyChecker({ async classify(texts: string[]) { return texts.map(() => null); } }));
  // The OpenAI SDK does not use globalThis.fetch, so the block above does not
  // stop it: the model calls are replaced outright, and as a backstop any SDK
  // call that slips past them is sent to a dead local port, never off-machine.
  process.env.OPENAI_BASE_URL = "http://127.0.0.1:9/v1";
  setConcyChatForTests(async () => { providerCalls += 1; return { reply: "fake reply", costCents: 0 }; });
  setExplainForTests(async () => { providerCalls += 1; return { explanation: "fake", costCents: 0 }; });
});
after(() => {
  server.close();
  setConcySafetyForTests(null);
  setConcyChatForTests(null);
  setExplainForTests(null);
  delete process.env.OPENAI_BASE_URL;
});
beforeEach(() => { ledger = []; providerCalls = 0; progressWrites = 0; install(); setLessonPolicyForTests(null); });

test("network guard: a raw HTTPS request to api.openai.com is refused inside this process", async () => {
  // https.get goes straight to a socket (the way the OpenAI SDK does), past any fetch stub
  await assert.rejects(new Promise((resolve, reject) => {
    try {
      const req = https.get("https://api.openai.com/v1/models", resolve);
      req.on("error", reject);
    } catch (e) { reject(e); }
  }));
  assert.equal(net.refused(), 1);
});

const send = async (method: string, token: string, path: string, body?: unknown) => {
  const r = await fetch(`${base}${path}`, {
    method,
    headers: { "Content-Type": "application/json", "X-Student-Token": token },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: r.status, body: await r.json() as Record<string, unknown> };
};
const GUS = "gus-token-0123456789abcdef";
const NEW = "new-token-0123456789abcdef";
const OFF = "off-token-0123456789abcdef";
const DEMO = "demo-token-0123456789abcdef";
const G68 = "g68-token-0123456789abcdef";
const chat = (token: string, extra: Record<string, unknown> = {}) =>
  send("POST", token, "/ai/chat", { messages: [{ role: "user", content: "hi" }], credit: { key: `k-${Math.random()}` }, ...extra });
const image = (token: string, extra: Record<string, unknown> = {}) =>
  send("POST", token, "/ai/image", { prompt: "a cat", filename: "cat.png", credit: { key: `k-${Math.random()}` }, ...extra });
const explain = (token: string, extra: Record<string, unknown> = {}) =>
  send("POST", token, "/ai/explain", { language: "python", code: "print(", traceback: "SyntaxError", ...extra });

// ── Home's curriculum ───────────────────────────────────────────────────

test("hello: a paid child gets the ROOM's curriculum (Gus, grade 4: Grades 3-5)", async () => {
  const r = await send("POST", GUS, "/hello", { token: GUS });
  assert.equal(r.status, 200);
  assert.equal(r.body.curriculumId, "coding-g3-5-paid");
  assert.deepEqual(r.body.unlocked, ["blip-l1-hatch"]);
});

test("hello: a child whose grade is outside the room's band still gets the room's curriculum", async () => {
  assert.equal((await send("POST", OFF, "/hello", { token: OFF })).body.curriculumId, "coding-g1-2-paid");
});

test("hello: a demo child gets no paid curriculum", async () => {
  assert.equal((await send("POST", DEMO, "/hello", { token: DEMO })).body.curriculumId, null);
});

// ── AI routes: a NAMED lesson must be unlocked ──────────────────────────

test("chat: a paid child naming a locked lesson is refused before any charge or provider call", async () => {
  for (const projectId of ["blip-l2-feed-it", "tiny-l1-signal"]) {
    const r = await chat(GUS, { projectId });
    assert.equal(r.status, 403, projectId);
    assert.equal(r.body.error, "lesson_locked");
  }
  assert.equal(ledger.length, 0);
  assert.equal(providerCalls, 0);
});

test("chat: an unlocked lesson, or no lesson named (today's app), reaches Concy", async () => {
  const a = await chat(GUS, { projectId: "blip-l1-hatch" });
  assert.equal(a.status, 200, JSON.stringify(a.body));
  const b = await chat(GUS);
  assert.equal(b.status, 200, JSON.stringify(b.body));
  assert.equal(providerCalls, 2, "the (fake) model answered both");
});

test("image: same rule; a named locked lesson is refused before any charge or provider call", async () => {
  const r = await image(GUS, { projectId: "blip-l3-train-test" });
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "lesson_locked");
  assert.equal(ledger.length, 0);
  assert.equal(providerCalls, 0);
  // unlocked or unnamed: past the lesson check, up to the (blocked) picture provider
  const a = await image(GUS, { projectId: "blip-l1-hatch" });
  assert.notEqual(a.body.error, "lesson_locked", JSON.stringify(a.body));
  const b = await image(GUS);
  assert.notEqual(b.body.error, "lesson_locked", JSON.stringify(b.body));
  assert.equal(providerCalls, 2);
});

test("explain: a named locked lesson is refused with no provider call; an unlocked one is not", async () => {
  const r = await explain(GUS, { projectId: "blip-l2-feed-it" });
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "lesson_locked");
  assert.equal(providerCalls, 0);
  const ok = await explain(GUS, { projectId: "blip-l1-hatch" });
  assert.equal(ok.status, 200, JSON.stringify(ok.body));
  assert.equal(providerCalls, 1, "the (fake) model answered: the lesson check let it through");
});

test("demo: a foreign lesson is still refused as before", async () => {
  const r = await chat(DEMO, { projectId: "agent-l1-full-command" });
  assert.equal(r.status, 403);
  assert.equal(r.body.error, "demo_locked");
});

// ── a new classroom's anchor lesson is no way in ────────────────────────

test("zero unlocks: the room's anchor lesson cannot be saved to, chatted about or drawn for", async () => {
  const hello = await send("POST", NEW, "/hello", { token: NEW });
  assert.deepEqual(hello.body.unlocked, []);
  const put = await send("PUT", NEW, "/progress", { projectId: "blip-l1-hatch", state: {} });
  assert.equal(put.status, 403);
  assert.equal(put.body.error, "lesson_locked");
  assert.equal(progressWrites, 0);
  assert.equal((await chat(NEW, { projectId: "blip-l1-hatch" })).status, 403);
  assert.equal((await image(NEW, { projectId: "blip-l1-hatch" })).status, 403);
  assert.equal(providerCalls, 0);
});

// ── publish / unpublish (a status change in the generated policy) ───────

test("unpublished: Gus's unlocked Hatch L1 takes no new work; his unlock and saved work stay", async () => {
  for (const status of ["draft", "teacher-preview"]) {
    setLessonPolicyForTests(policyWith({ "blip-l1-hatch": status }));
    const put = await send("PUT", GUS, "/progress", { projectId: "blip-l1-hatch", state: {} });
    assert.equal(put.status, 403, status);
    assert.equal(put.body.error, "lesson_locked");
    assert.equal((await chat(GUS, { projectId: "blip-l1-hatch" })).body.error, "lesson_locked");
    assert.equal((await explain(GUS, { projectId: "blip-l1-hatch" })).body.error, "lesson_locked");
    // history kept: still unlocked for the room, and his own saved row is still readable
    assert.deepEqual((await send("POST", GUS, "/hello", { token: GUS })).body.unlocked, ["blip-l1-hatch"]);
    assert.equal((await send("GET", GUS, "/progress?projectId=blip-l1-hatch")).status, 200);
  }
  assert.equal(progressWrites, 0);
  assert.equal(providerCalls, 0);
});

test("republished: the same unlocked lesson takes work again, with nothing re-unlocked", async () => {
  setLessonPolicyForTests(policyWith({ "blip-l1-hatch": "draft" }));
  assert.equal((await send("PUT", GUS, "/progress", { projectId: "blip-l1-hatch", state: {} })).status, 403);
  setLessonPolicyForTests(null);
  const put = await send("PUT", GUS, "/progress", { projectId: "blip-l1-hatch", state: {} });
  assert.notEqual(put.body.error, "lesson_locked", JSON.stringify(put.body));
  assert.equal((await chat(GUS, { projectId: "blip-l1-hatch" })).status, 200);
});

test("draft -> published: an unlocked lesson that was a draft opens once published", async () => {
  // a room that unlocked agent-l2 while it was published, then it went back to draft (today's catalog)
  assert.equal((await send("PUT", G68, "/progress", { projectId: "agent-l2-structure", state: {} })).body.error, "lesson_locked");
  setLessonPolicyForTests(policyWith({ "agent-l2-structure": "published" }));
  assert.notEqual((await send("PUT", G68, "/progress", { projectId: "agent-l2-structure", state: {} })).body.error, "lesson_locked");
});

test("no test in this file reached the network (only the guard's own probe was refused)", () => {
  assert.equal(net.refused(), 1);
});
