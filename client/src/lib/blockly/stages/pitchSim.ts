/**
 * pitchSim — the PURE game logic for the Football "pitch" stage (G3-5 Bronze).
 *
 * This module is the SINGLE SOURCE OF TRUTH for scoring + the win condition. It
 * is imported by BOTH the on-screen stage (`PitchStage.tsx`) AND the headless
 * playtest harness (`scripts/football-playtest.mjs`, via Node's native TS type
 * stripping) so the two can never diverge — the number a kid sees on the live
 * scoreboard and the number the harness proves-forcing against come from the
 * exact same code.
 *
 * DESIGN (Option 1, turn-based): the kid writes the RULES — "set score to N",
 * "change score by N" — and the sim owns the score state + decides the win. No
 * React, no DOM, no timers here: it is a plain deterministic value object so it
 * runs identically in a browser Worker callback and in Node.
 *
 * Deliberately NO TS-only runtime syntax (no enums, no namespaces, no parameter
 * properties) — only erasable type annotations — so `node scripts/football-
 * playtest.mjs` can strip the types and import it directly.
 */

/** The `pitch` stage config, kept in lockstep with `PitchConfig` in
 *  `client/src/data/projects/schema.ts`. */
export type PitchConfig = {
  /** Goals needed to win — the sim reports `won` once `score >= scoreTarget`. */
  scoreTarget: number;
  /** Reserved match-clock (seconds) for later tiers; unused in the Bronze slice. */
  timerSeconds?: number;
};

/** A running pitch game. All mutation goes through `setScore` / `changeScore`
 *  so the score, the win, and the concept-forcing check stay consistent. */
export type PitchSim = {
  /** Current goals scored. */
  readonly score: number;
  /** Goals needed to win. */
  readonly scoreTarget: number;
  /** True once `score >= scoreTarget`. The win is derived, never set directly.
   *  NOTE: this is the *board* win (the worker's halt-on-win signal), NOT the
   *  lesson win — a cheat (`set score to 3`) makes `won` true. Gate any VICTORY
   *  CELEBRATION on `forcingSatisfied()`, never on `won` (see PitchStage). */
  readonly won: boolean;
  /** Genuine goals scored so far — the count of `change score` rules that added
   *  EXACTLY one goal (+1). This is the same signal `forcingSatisfied()` trusts.
   *  The stage drives its per-goal GOOOAL flash off a rise in this counter so the
   *  celebration fires ONLY on a real goal-by-goal score, never on a `set score`
   *  jump or a single big `change score by N`. */
  readonly goals: number;
  /** Set the score to an absolute value (the "⚽ set score to N" block). */
  setScore(n: number): void;
  /** Add to the score (the "⚽ change score by N" block). */
  changeScore(n: number): void;
  /** Back to kickoff — score 0, forcing counters cleared. */
  reset(): void;
  /**
   * Concept-forcing gate (VARIABLE / accumulation) — the RUNTIME win gate:
   * `PitchStage.getResult()` only reports "win" when this is true, so a program
   * that reaches the target the wrong way is nudged instead of completing.
   *
   * True only when the target was reached AND the score variable did the work,
   * GOAL BY GOAL — i.e. the win required at least `scoreTarget` separate
   * `change score by 1` rules, one per goal. Two conditions:
   *   • `score >= scoreTarget`      — the board actually reached the target.
   *   • `singleGoalChanges >= scoreTarget` — at least `scoreTarget` `change
   *     score` calls that each added EXACTLY one goal (+1). This is the tight
   *     definition of goal-by-goal, and it closes every known hole at once:
   *       – `set score to 3`                → 0 single-goal changes (fails).
   *       – `set score to 3` + `change 0`   → the +0 is not a goal (fails).
   *       – a single `change score by 3`    → the +3 is not a single goal (fails).
   *       – `set score to 2` + `change 1`   → only 1 single-goal change (fails).
   *       – `change +3, +0, +0` (padding)   → only the +3, not a goal → 0 (fails).
   *       – `change +5, -1, -1` (padding)   → no +1 among them → 0 (fails).
   *   A counter of raw call-count or a net-total (the earlier gate) can both be
   *   padded to `scoreTarget` with `+0`/negative/oversized deltas; requiring
   *   `scoreTarget` deltas that are each exactly one goal cannot.
   *
   * This mirrors the maze-generator discipline: the win can't be reached
   * without the concept. AppLabPanel ALSO enforces `requireBlockType`
   * statically; this is the runtime twin the headless harness proves against.
   */
  forcingSatisfied(): boolean;
};

/** Coerce any block input to a whole, finite goal count. Blockly math_number
 *  shadows can emit floats/strings; goals are integers, so we floor + guard. */
function toInt(n: number): number {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) ? v : 0;
}

/**
 * Create a fresh pitch game. `scoreTarget` is clamped to at least 1 so a
 * mis-authored `scoreTarget: 0` can never make the game start already "won".
 */
export function createPitchSim(config: PitchConfig): PitchSim {
  const scoreTarget = Math.max(1, toInt(config.scoreTarget));
  let score = 0;
  // Forcing counter: how many `change score` rules added EXACTLY one goal (+1).
  // This is the sole accumulation signal `forcingSatisfied()` trusts, so the win
  // requires the score VARIABLE to have been driven up goal-by-goal (see the doc
  // above). A raw call-count or net-total can be padded to target with
  // +0/negative/oversized deltas; a count of genuine single goals cannot.
  let singleGoalChanges = 0;

  return {
    get score() {
      return score;
    },
    get scoreTarget() {
      return scoreTarget;
    },
    get won() {
      return score >= scoreTarget;
    },
    get goals() {
      return singleGoalChanges;
    },
    setScore(n: number) {
      score = Math.max(0, toInt(n));
    },
    changeScore(n: number) {
      const delta = toInt(n);
      // A single goal is exactly +1. Only such calls count toward forcing, so
      // padding (+0, negatives) and one-jump shortcuts (+3) never satisfy it.
      if (delta === 1) singleGoalChanges += 1;
      score = Math.max(0, score + delta);
    },
    reset() {
      score = 0;
      singleGoalChanges = 0;
    },
    forcingSatisfied() {
      return score >= scoreTarget && singleGoalChanges >= scoreTarget;
    },
  };
}
