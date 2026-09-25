/**
 * studentCredits — the rules the money depends on. The ledger and
 * student_credit_apply() are replaced by an in-memory stand-in with the SAME
 * semantics as migration 021 (lock is moot in one thread; the per-student
 * key dedupe and the no-overdraft check are what matter here). The SQL
 * function itself is exercised on staging, with parallel spends.
 */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import supabaseAdmin from "./supabase.js";
import {
  getStudentCredits,
  spendStudentCredits,
  refundStudentCredits,
  CreditsUnavailable,
  STUDENT_STARTER_CREDITS,
  REFUNDABLE_OPS,
} from "./studentCredits.js";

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

const S = "11111111-1111-1111-1111-111111111111";

test("a student starts with the old wallet's 25, granted once however often it is read", async () => {
  assert.deepEqual(await getStudentCredits(S), { balance: STUDENT_STARTER_CREDITS, granted: STUDENT_STARTER_CREDITS });
  assert.deepEqual(await getStudentCredits(S), { balance: 25, granted: 25 });
  assert.equal(ledger.filter((r) => r.op === "starter").length, 1);
});

test("a lesson unlock is charged once, however many devices ask", async () => {
  const a = await spendStudentCredits(S, "project-unlock", "agent-l1", "Unlocked agent-l1");
  assert.deepEqual([a.status, a.balance, a.cost], ["applied", 20, 5]);
  const b = await spendStudentCredits(S, "project-unlock", "agent-l1", "Unlocked agent-l1");
  assert.deepEqual([b.status, b.balance], ["duplicate", 20]);
});

test("a key reused for a DIFFERENT action is not 'already paid'", async () => {
  await spendStudentCredits(S, "project-unlock", "k1", null);
  const r = await spendStudentCredits(S, "image-basic", "k1", null);
  assert.equal(r.status, "applied", "the op prefix keeps keys per action");
  const starterKey = await spendStudentCredits(S, "ai-chat", "starter", null);
  assert.equal(starterKey.status, "applied", "the reserved starter key cannot be borrowed");
});

test("a spend larger than the balance is refused and changes nothing", async () => {
  await spendStudentCredits(S, "video-pro-10s", null, null); // 24 of 25
  const r = await spendStudentCredits(S, "image-basic", null, null);
  assert.deepEqual([r.status, r.balance], ["insufficient", 1]);
  assert.equal((await getStudentCredits(S)).balance, 1);
});

test("a refund gives back exactly one earlier spend, once, and cannot mint credits", async () => {
  await spendStudentCredits(S, "image-basic", "gen-1", null);
  assert.equal((await getStudentCredits(S)).balance, 21);
  const r1 = await refundStudentCredits(S, "image-basic", "gen-1", "Image gen failed");
  assert.deepEqual([r1.status, r1.balance], ["applied", 25]);
  const r2 = await refundStudentCredits(S, "image-basic", "gen-1", null);
  assert.equal(r2.status, "duplicate");
  const r3 = await refundStudentCredits(S, "image-basic", "never-spent", null);
  assert.equal(r3.status, "not_found");
  const r4 = await refundStudentCredits(S, "ai-chat", "gen-1", null);
  assert.equal(r4.status, "not_found", "a key refunds only the action it was spent on");
  assert.deepEqual(await getStudentCredits(S), { balance: 25, granted: 25 }, "a refund is not counted as new credits");
});

test("a free action writes nothing", async () => {
  const r = await spendStudentCredits(S, "ai-explain", "x", null);
  assert.deepEqual([r.status, r.cost, r.balance], ["applied", 0, 25]);
  assert.equal(ledger.filter((l) => l.op === "ai-explain").length, 0);
});

test("before migration 021 is applied, every call says so instead of pretending", async () => {
  rpcError = Object.assign(new Error("Could not find the function public.student_credit_apply"), { code: "PGRST202" });
  await assert.rejects(() => getStudentCredits(S), CreditsUnavailable);
  await assert.rejects(() => spendStudentCredits(S, "ai-chat", null, null), CreditsUnavailable);
});

test("any OTHER database error is a real failure, not 'credits unavailable'", async () => {
  // e.g. a unique-index violation or an outage: answering 503 here would send
  // the app back to its browser wallet and charge a lesson unlock twice
  rpcError = Object.assign(new Error("duplicate key value violates unique constraint"), { code: "23505" });
  await assert.rejects(() => spendStudentCredits(S, "project-unlock", "l1", null), (e: Error) => !(e instanceof CreditsUnavailable));
  rpcError = new Error("fetch failed");
  await assert.rejects(() => getStudentCredits(S), (e: Error) => !(e instanceof CreditsUnavailable));
});

test("a lesson unlock can never be refunded (it would stay 'paid' forever for free)", () => {
  assert.ok(!(REFUNDABLE_OPS as readonly string[]).includes("project-unlock"));
});
