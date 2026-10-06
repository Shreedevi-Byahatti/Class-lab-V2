// Student credits, kept on the server (migration 021).
//
// The balance is SUM(delta) over public.student_credit_ledger, and every
// write goes through the SQL function student_credit_apply(), which locks
// per student (no overspend from parallel requests) and dedupes by key (a
// retried request is never charged twice). This module is the only caller.
//
// If the migration has not been applied yet, every call throws
// CreditsUnavailable; the routes answer 503 and the app keeps using the
// browser wallet exactly as before, so this code is safe to deploy first.
import { supabaseAdmin } from "./supabase.js";
import { CREDIT_COST, type CreditOp } from "./creditCosts.js";
import { creditsForLesson } from "./lessonCredits.js";
import { canonicalProjectId } from "./projectAlias.js";

/** What a DEMO student starts with: one demo lesson's worth, the same as the
 *  old browser wallet (client/src/lib/credits.ts STUDENT_LIFETIME_CREDITS),
 *  granted once. A PAID student gets no starter; they get credits per lesson
 *  shared with them instead (lessonCredits.ts). */
export const STUDENT_STARTER_CREDITS = 25;

/** Who the credits belong to: the play-token student (playAuth.ts). `type`
 *  and `unlockedProjects` decide the grants; `id` owns the ledger rows. */
export type CreditStudent = { id: string; type: "demo" | "paid"; unlockedProjects: string[] };

/** The ledger op and key of a per-lesson grant. Only the server writes them:
 *  the spend route takes `op` from CREDIT_OPS (which has no "lesson-grant")
 *  and always writes a negative delta, so no client can mint one. */
export const LESSON_GRANT_OP = "lesson-grant";
export const lessonGrantKey = (lessonId: string) => `${LESSON_GRANT_OP}:${lessonId}`;

/** An idempotency key from the app: short, printable, no spaces. */
export const CREDIT_KEY_RE = /^[A-Za-z0-9:_.\-]{1,120}$/;

export class CreditsUnavailable extends Error {
  constructor(detail: string) {
    super(`credits are not available on this server: ${detail}`);
    this.name = "CreditsUnavailable";
  }
}

/** ONLY "the table or function does not exist" means the migration is not
 *  applied (→ 503, the app keeps its browser wallet). Any other database
 *  error is a real failure and must surface as one, not quietly send the
 *  app back to the browser wallet. */
const MISSING_CODES = new Set(["PGRST202", "PGRST205", "42P01", "42883"]);
function dbError(error: { message: string; code?: string }): Error {
  return error.code && MISSING_CODES.has(error.code)
    ? new CreditsUnavailable(error.message)
    : new Error(`credits database error: ${error.message}`);
}

export type ApplyStatus = "applied" | "duplicate" | "insufficient";
export type ApplyResult = { status: ApplyStatus; balance: number };

async function apply(
  studentId: string,
  delta: number,
  op: string,
  reason: string | null,
  key: string | null,
  by: string,
): Promise<ApplyResult> {
  const { data, error } = await supabaseAdmin.rpc("student_credit_apply", {
    p_student: studentId,
    p_delta: delta,
    p_op: op,
    p_reason: reason,
    p_key: key,
    p_by: by,
  });
  if (error) throw dbError(error);
  const row = (Array.isArray(data) ? data[0] : data) as { status?: string; balance?: number } | null;
  if (!row || (row.status !== "applied" && row.status !== "duplicate" && row.status !== "insufficient") || typeof row.balance !== "number") {
    throw new Error(`unexpected reply from student_credit_apply: ${JSON.stringify(data)}`);
  }
  return { status: row.status, balance: row.balance };
}

/** Write any grant this student is owed and does not have yet. Every grant is
 *  keyed, so a repeat (or two requests racing) comes back 'duplicate' and
 *  adds nothing.
 *   • DEMO: the one-off 25 starter.
 *   • PAID: no starter. Each lesson their room has unlocked grants
 *     creditsForLesson(id) once. The ledger is read once to skip grants
 *     already written, so a steady-state request writes nothing. */
async function ensureGrants(s: CreditStudent): Promise<void> {
  if (s.type !== "paid") {
    await apply(s.id, STUDENT_STARTER_CREDITS, "starter", "starting credits", "starter", "system");
    return;
  }
  const lessons = [...new Set(s.unlockedProjects.map(canonicalProjectId).filter(Boolean))];
  if (lessons.length === 0) return;
  const { data, error } = await supabaseAdmin
    .from("student_credit_ledger")
    .select("key")
    .eq("student_id", s.id)
    .eq("op", LESSON_GRANT_OP);
  if (error) throw dbError(error);
  const have = new Set(((data ?? []) as { key: string | null }[]).map((r) => r.key));
  for (const lessonId of lessons) {
    const key = lessonGrantKey(lessonId);
    if (have.has(key)) continue;
    await apply(s.id, creditsForLesson(lessonId), LESSON_GRANT_OP, `credits for lesson ${lessonId}`, key, "system");
  }
}

/** Balance, plus the total ever added (the app shows balance / granted). */
export async function getStudentCredits(s: CreditStudent): Promise<{ balance: number; granted: number }> {
  await ensureGrants(s);
  const { data, error } = await supabaseAdmin
    .from("student_credit_ledger")
    .select("delta, op")
    .eq("student_id", s.id);
  if (error) throw dbError(error);
  let balance = 0;
  let granted = 0;
  for (const r of (data ?? []) as { delta: number; op: string }[]) {
    balance += r.delta;
    // refunds give back what was spent; they are not new credits
    if (r.delta > 0 && r.op !== "refund") granted += r.delta;
  }
  return { balance, granted };
}

/** The key actually stored: always prefixed with the action. A client key
 *  can therefore only ever dedupe a retry of the SAME action. Without the
 *  prefix, one key reused across actions (or the reserved "starter") would
 *  come back 'duplicate' and read as already paid. */
export function storedCreditKey(op: CreditOp, key: string): string {
  return `${op}:${key}`;
}

/** Charge one action at the server's price. A free action is never
 *  written. `key` makes the charge idempotent: a lesson unlock uses the
 *  lesson id, so the same lesson is never charged twice, on any device. */
/** Who wrote a spend row. "student" = the app's /credits/spend; "ai-route" =
 *  an AI route charging before it calls the provider (aiCharge.ts). The
 *  difference matters for refunds: only the route that made a charge may
 *  give it back, so a client cannot refund a picture it already received. */
export const SPENT_BY_STUDENT = "student";
export const SPENT_BY_AI_ROUTE = "ai-route";

export async function spendStudentCredits(
  s: CreditStudent,
  op: CreditOp,
  key: string | null,
  reason: string | null,
  by: string = SPENT_BY_STUDENT,
): Promise<ApplyResult & { cost: number }> {
  const cost = CREDIT_COST[op];
  if (!cost) {
    const { balance } = await getStudentCredits(s);
    return { status: "applied", balance, cost: 0 };
  }
  await ensureGrants(s);
  const r = await apply(s.id, -cost, op, reason, key ? storedCreditKey(op, key) : null, by);
  return { ...r, cost };
}

/** The actions the app refunds when their generation fails. A lesson unlock
 *  is deliberately NOT here: refunding one would leave its spend row in
 *  place, so the lesson would read as paid forever at no cost. */
export const REFUNDABLE_OPS = ["image-basic", "image-premium", "video-fast-5s", "video-pro-5s", "video-fast-10s", "video-pro-10s", "ai-chat", "ai-code"] as const satisfies readonly CreditOp[];

/** Give back ONE earlier spend, found by its key. Refunds only what that
 *  spend took, only once, and only the student's own spend: nothing here
 *  can add credits that were not first taken. `onlyBy` limits it to spends
 *  written by that writer: the public /credits/refund route passes
 *  SPENT_BY_STUDENT, so a charge an AI route made can only be refunded by
 *  that route, when its own call fails. */
export async function refundStudentCredits(
  s: CreditStudent,
  op: (typeof REFUNDABLE_OPS)[number],
  key: string,
  reason: string | null,
  opts: { onlyBy?: string; by?: string } = {},
): Promise<ApplyResult | { status: "not_found"; balance: number }> {
  const stored = storedCreditKey(op, key);
  const { data, error } = await supabaseAdmin
    .from("student_credit_ledger")
    .select("delta, op, created_by")
    .eq("student_id", s.id)
    .eq("key", stored)
    .maybeSingle();
  if (error) throw dbError(error);
  const spend = data as { delta: number; op: string; created_by: string } | null;
  if (!spend || spend.delta >= 0 || (opts.onlyBy && spend.created_by !== opts.onlyBy)) {
    const { balance } = await getStudentCredits(s);
    return { status: "not_found", balance };
  }
  return apply(s.id, -spend.delta, "refund", reason ?? `${spend.op} refunded`, `refund:${stored}`, opts.by ?? SPENT_BY_STUDENT);
}
