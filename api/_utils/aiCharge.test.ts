/**
 * aiCharge — the server deciding a student's AI action. Same in-memory
 * stand-in for migration 021's ledger + student_credit_apply() as
 * studentCredits.test.ts (per-student key dedupe, no overdraft).
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import supabaseAdmin from "./supabase.js";
import { chargeAi, refundAi, withDeadline, DeadlineExceeded, CREDITS_DOWN } from "./aiCharge.js";
import { spendStudentCredits, refundStudentCredits, SPENT_BY_STUDENT, SPENT_BY_AI_ROUTE, type CreditStudent } from "./studentCredits.js";

type Row = { student_id: string; delta: number; op: string; reason: string | null; key: string | null; created_by: string };
let ledger: Row[] = [];
let rpcError: (Error & { code?: string }) | null = null;

function install() {
  (supabaseAdmin as { rpc: unknown }).rpc = async (fn: string, a: Record<string, unknown>) => {
    assert.equal(fn, "student_credit_apply");
    if (rpcError) return { data: null, error: rpcError };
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
    assert.equal(table, "student_credit_ledger");
    const filters: [string, unknown][] = [];
    const rows = () => ledger.filter((r) => filters.every(([k, v]) => (r as Record<string, unknown>)[k] === v));
    const q = {
      select: () => q,
      eq: (k: string, v: unknown) => { filters.push([k, v]); return q; },
      maybeSingle: async () => ({ data: rows()[0] ?? null, error: null }),
      then: (resolve: (v: { data: Row[]; error: null }) => unknown) => resolve({ data: rows(), error: null }),
    };
    return q;
  };
}

beforeEach(() => { ledger = []; rpcError = null; install(); });

const KID: CreditStudent = { id: "22222222-2222-2222-2222-222222222222", type: "demo", unlockedProjects: [] };
const balance = () => ledger.filter((r) => r.student_id === KID.id).reduce((n, r) => n + r.delta, 0);

test("an unmarked request is not charged here (Blockly blocks on Run, old tabs)", async () => {
  const c = await chargeAi(KID, "image-basic", undefined, "sticker");
  assert.deepEqual(c, { status: "free" });
  assert.equal(ledger.length, 0, "not even the starter is written for a free call");
});

test("a marked picture is paid for before the call, by the route", async () => {
  const c = await chargeAi(KID, "image-basic", { key: "k1" }, "picture: hero.png");
  assert.equal(c.status, "charged");
  assert.equal(c.status === "charged" && c.balance, 21);
  const row = ledger.find((r) => r.op === "image-basic")!;
  assert.equal(row.created_by, SPENT_BY_AI_ROUTE);
});

test("a key buys exactly one call: replaying it is refused, not 'already paid'", async () => {
  await chargeAi(KID, "ai-chat", { key: "same" }, "chat");
  const again = await chargeAi(KID, "ai-chat", { key: "same" }, "chat");
  assert.equal(again.status, "key_used");
  assert.equal(balance(), 24, "charged once");
});

test("out of credits: refused before any call, nothing written", async () => {
  for (let i = 0; i < 6; i++) await chargeAi(KID, "image-basic", { key: `p${i}` }, "picture"); // 25 → 1
  const before = ledger.length;
  const c = await chargeAi(KID, "image-basic", { key: "one-more" }, "picture");
  assert.deepEqual(c, { status: "insufficient", balance: 1, cost: 4 });
  assert.equal(ledger.length, before);
});

test("the route's own failure gives the credits back, once", async () => {
  const c = await chargeAi(KID, "image-basic", { key: "fails" }, "picture");
  assert.equal(await refundAi(KID, c, "picture failed"), 25);
  assert.equal(await refundAi(KID, c, "picture failed"), 25, "a second refund adds nothing");
  assert.equal(balance(), 25);
  assert.equal(ledger.filter((r) => r.op === "refund").length, 1);
});

test("a client cannot refund a picture the route already delivered", async () => {
  await chargeAi(KID, "image-basic", { key: "delivered" }, "picture");
  // what POST /credits/refund does: only the app's own /credits/spend charges
  const r = await refundStudentCredits(KID, "image-basic", "delivered", null, { onlyBy: SPENT_BY_STUDENT });
  assert.equal(r.status, "not_found");
  assert.equal(balance(), 21);
});

test("an old tab still works: its /credits/spend charge stays refundable through the public route", async () => {
  await spendStudentCredits(KID, "ai-chat", "old-tab", "AI chat"); // by "student"
  const r = await refundStudentCredits(KID, "ai-chat", "old-tab", "Chat failed", { onlyBy: SPENT_BY_STUDENT });
  assert.equal(r.status, "applied");
  assert.equal(balance(), 25);
});

test("no credits table on this server: the call goes ahead uncharged, as before", async () => {
  rpcError = Object.assign(new Error("Could not find the function public.student_credit_apply"), { code: "PGRST202" });
  assert.deepEqual(await chargeAi(KID, "ai-chat", { key: "k" }, "chat"), { status: "free" });
});

test("any other database error stops the call, and the child sees a sentence, not the database", async () => {
  rpcError = Object.assign(new Error("connection reset by peer on 10.0.0.4"), { code: "08006" });
  await assert.rejects(() => chargeAi(KID, "ai-chat", { key: "k" }, "chat"), (e: Error) => e.message === CREDITS_DOWN);
});

test("a deadline ends a slow call (so the route refunds before the app gives up), and lets a fast one through", async () => {
  assert.equal(await withDeadline(Promise.resolve("fast"), 50, "too slow"), "fast");
  const slow = new Promise((r) => setTimeout(() => r("late"), 200));
  await assert.rejects(() => withDeadline(slow, 20, "too slow"), (e: Error) => e instanceof DeadlineExceeded && e.message === "too slow");
});
