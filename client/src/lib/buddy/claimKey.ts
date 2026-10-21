/** Module 8 L4/L5: judging a claim check against its curated key. Pure (no
 *  React, no data), so the claim-check board, The Wrong Proof and the tests
 *  share one rule. Moved out of BuddyBoardsL4.tsx in 8.4a. */
import type { ClaimCheck } from "./labs";
import type { ClaimKey } from "./claimSims";

export type Part = "claim" | "verdict" | "evidence" | "reason";

/** Which part of a check differs from the curated key (first one only). A
 *  supporting / contradicting check needs at least one key sentence and no
 *  other; "not in the notes" needs none. */
export function wrongPart(c: ClaimCheck, k: ClaimKey): Part | null {
  if (c.claim !== k.claimIndex) return "claim";
  if (c.verdict !== k.verdict) return "verdict";
  const ev = c.evidence;
  if (k.verdict === "not-in-notes" ? ev.length > 0 : ev.length === 0 || ev.some((id) => !k.evidence.includes(id))) return "evidence";
  if (c.reason !== k.reason) return "reason";
  return null;
}
/** Names the wrong part. The claim-check board shows it only from the second
 *  wrong check ("look again" first). */
export const HINT: Record<Part, string> = {
  claim: "Pick the sentence that tells you something.",
  verdict: "Read the note again. Does it say the same, the opposite, or nothing at all?",
  evidence: "Tap only a note that is about this claim. Not in the notes means no note.",
  reason: "Does your reason match your verdict?",
};
/** The form is complete (not "right"): every part picked, evidence as the verdict needs. */
export const complete = (c: ClaimCheck) => c.claim !== undefined && !!c.verdict && !!c.reason
  && (c.verdict === "not-in-notes" ? c.evidence.length === 0 : c.evidence.length > 0);
