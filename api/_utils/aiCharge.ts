// The server deciding a student's AI action: charge BEFORE the provider is
// called, refund if the call then fails.
//
// Which actions are charged is unchanged from the browser wallet (the plan's
// rule: pictures and the Concy chat panel cost credits as they do today;
// Blockly AI blocks on Run stay free). The app marks a charged request with
// `credit: { key }`; an unmarked request is not charged here, exactly as
// before. A tab still running the old app charges through /credits/spend and
// sends no mark, so no request is ever charged twice.
//
// Every charge is written by SPENT_BY_AI_ROUTE, so the public /credits/refund
// route cannot give it back: only the route that charged refunds, and only
// when its own call failed.
import {
  spendStudentCredits,
  refundStudentCredits,
  CreditsUnavailable,
  SPENT_BY_AI_ROUTE,
  type CreditStudent,
} from "./studentCredits.js";

/** The AI actions a route can charge for. */
export type AiChargeOp = "ai-chat" | "image-basic";

export type AiCharge =
  /** not charged here: no mark, or no credits table on this server yet */
  | { status: "free" }
  | { status: "charged"; op: AiChargeOp; key: string; balance: number }
  | { status: "insufficient"; balance: number; cost: number }
  /** the key was already used: a key buys exactly one call */
  | { status: "key_used"; balance: number };

export async function chargeAi(
  student: CreditStudent,
  op: AiChargeOp,
  credit: { key: string } | undefined,
  reason: string,
): Promise<AiCharge> {
  if (!credit) return { status: "free" };
  let r;
  try {
    r = await spendStudentCredits(student, op, credit.key, reason, SPENT_BY_AI_ROUTE);
  } catch (e) {
    // migration absent: behave exactly as before server credits existed
    if (e instanceof CreditsUnavailable) return { status: "free" };
    throw e;
  }
  if (r.status === "insufficient") return { status: "insufficient", balance: r.balance, cost: r.cost };
  // 'duplicate' is NOT "already paid" here. The app mints a new key per call;
  // a repeated key is a replay, and treating it as paid would let one charge
  // buy unlimited calls.
  if (r.status === "duplicate") return { status: "key_used", balance: r.balance };
  return { status: "charged", op, key: credit.key, balance: r.balance };
}

/** Give a charge back after the route's own call failed. Never throws: the
 *  child's error is the call's failure, not a refund problem (logged). */
export async function refundAi(student: CreditStudent, charge: AiCharge, reason: string): Promise<number | null> {
  if (charge.status !== "charged") return null;
  try {
    const r = await refundStudentCredits(student, charge.op, charge.key, reason, { onlyBy: SPENT_BY_AI_ROUTE, by: SPENT_BY_AI_ROUTE });
    return r.balance;
  } catch (e) {
    console.error(`[credits] refund failed for ${charge.op}:${charge.key}:`, e);
    return null;
  }
}

/** The answer when a charged call cannot be paid for. */
export const NOT_ENOUGH_CREDITS = "You're out of credits. Ask your teacher or parent for more.";
