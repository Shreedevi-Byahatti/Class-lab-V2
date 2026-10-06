/**
 * The bench's "look again" and summary rules for Teach the Machine, kept pure
 * so they can be tested without a browser (benchChecks.test.ts). DoodleBench
 * renders them; nothing here writes to the ledger.
 *
 * The judgement is always the child's. These rules only decide WHEN the bench
 * asks them to look again (once), and make sure an end-of-step line never
 * states something false about what the learner did.
 */

/* ── test pad ─────────────────────────────────────────────────────────── */

/** What the child's check SAYS the drawing is: "use" agrees with the guess,
 *  "relabel" names the other group, "neither" puts it outside both. */
export function assertedGroup(kind: "use" | "relabel" | "neither", returned: string, label?: string): string {
  return kind === "use" ? returned : kind === "relabel" ? (label ?? "") : "outside";
}

/** The step asked for `expected` ("circle", "triangle" or "outside"); a check
 *  that places the drawing anywhere else contradicts the prompt. No
 *  expectation, no contradiction. */
export function testCheckContradicts(kind: "use" | "relabel" | "neither", returned: string, label: string | undefined, expected: string | undefined): boolean {
  return !!expected && assertedGroup(kind, returned, label) !== expected;
}

/* ── demo tray ────────────────────────────────────────────────────────── */
type TrayCard = { id: string; classId: string; tag?: string };

/** A child's check contradicts a CLEAR tray card when they say "did not match"
 *  to a right guess, or "it matched" to a wrong one. Tricky (ambiguous) cards
 *  and "not sure" never contradict anything. */
export function demoCheckContradicts(j: "matches" | "not-what-i-drew" | "unclear", returned: string, card: TrayCard): boolean {
  if (card.tag === "ambiguous" || j === "unclear") return false;
  const right = returned === card.classId;
  return (j === "matches" && !right) || (j === "not-what-i-drew" && right);
}

/** The end-of-tray line. It reports what the learner REALLY did on these
 *  tries (the tray cards' groups are known), not a count of the child's taps:
 *  a child who tapped "not sure" three times used to be told "it matched 0"
 *  about a learner that got every clear drawing right. */
export function demoSummary(cards: TrayCard[], returned: (string | null | undefined)[]): string {
  const clear = cards.map((c, i) => ({ c, r: returned[i] })).filter(({ c }) => c.tag !== "ambiguous");
  const right = clear.filter(({ c, r }) => r === c.classId).length;
  const tricky = cards.length - clear.length;
  const trickyLine = tricky === 1 ? " One was tricky, so not sure was a fair answer." : tricky > 1 ? ` ${tricky} were tricky, so not sure was a fair answer.` : "";
  return `You tried ${cards.length} new drawings. In these tries it matched ${right} of the ${clear.length} clear ones.${trickyLine} People still need to check.`;
}
