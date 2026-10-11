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

/* ── declared tries (config.declare) ──────────────────────────────────── */

/** With `declare`, the child says what they drew BEFORE the guess
 *  ("circle", "triangle" or "outside"). The slot asks for one of those; a
 *  different declaration keeps the slot closed (draw what it asks for). */
export function declarationFitsSlot(declared: string, expected: string | undefined): boolean {
  return !expected || declared === expected;
}

/** The child's name contradicts what the drawing clearly is (lib/doodle/
 *  shapeLooks): never saved, so a board cannot record false evidence.
 *  `looks` null (unsure) never clashes. */
export function nameClashes(declared: string | null, looks: string | null, classOrder: string[]): boolean {
  return !!declared && !!looks && classOrder.includes(looks) && declared !== looks;
}

/** The check must agree with the child's OWN declaration, every time (no
 *  "second answer stands" here: they told us what they drew).
 *  - drew a group shape: ✅ if the AI said that shape, ✏️ if it said the other;
 *  - drew something else: only 🚫 Neither fits (the AI can only say a group). */
export function checkAgreesWithDeclaration(kind: "use" | "relabel" | "neither", returned: string, declared: string): boolean {
  if (declared === "outside") return kind === "neither";
  if (kind === "use") return returned === declared;
  if (kind === "relabel") return returned !== declared;
  return false;
}

/* ── the Tricky List (config.tricky) ──────────────────────────────────── */
type TrialLike = { cardId: string | null; judgment: string; taskId?: string };

/** Wrong tries in this step that still need a Tricky decision. A try is
 *  wrong when the child said the AI's answer did not fit their drawing. */
export function undecidedWrongTries<T extends TrialLike>(trials: T[], taskId: string, decided: ReadonlySet<string>): T[] {
  return trials.filter((t) => t.taskId === taskId && t.cardId !== null && (t.judgment === "not-what-i-drew" || t.judgment === "neither") && !decided.has(t.cardId));
}

/* ── "What happened?" (L3) ─────────────────────────────────────────────── */
/** The true sentence for r right out of n, and two plausible wrong ones. Pure. */
export function rowSentences(right: number, n: number): { truth: string; options: string[] } {
  const say = (r: number) => (r === n ? `It got all ${n} right.` : r === 0 ? "It got none right." : `It got ${r} right and ${n - r} wrong.`);
  const truth = say(right);
  const others = [n, 0, n - 1, Math.max(1, n - 2), 1].filter((r) => r !== right).map(say).filter((x, i, a) => a.indexOf(x) === i && x !== truth).slice(0, 2);
  const options = [...others];
  options.splice(right % 3, 0, truth); // the true one moves with the child's count
  return { truth, options };
}
