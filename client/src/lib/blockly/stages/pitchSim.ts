/**
 * pitchSim — the PURE game logic for the Football "pitch" stage (G3-5).
 *
 * This module is the SINGLE SOURCE OF TRUTH for scoring + the win condition. It
 * is imported by BOTH the on-screen stage (`PitchStage.tsx`) AND the headless
 * playtest harness (`scripts/football-playtest.mjs`, via Node's native TS type
 * stripping) so the two can never diverge — the number a kid sees on the live
 * scoreboard and the number the harness proves-forcing against come from the
 * exact same code.
 *
 * DESIGN (Option 1, turn-based): the kid writes the RULES — "set score to N",
 * "change score by N", "if … → win" — and the sim owns the score state + decides
 * the win. No React, no DOM, no timers here: it is a plain deterministic value
 * object so it runs identically in a browser Worker callback and in Node.
 *
 * ── TWO WIN MODES + why "claim" hides the target ──────────────────────────────
 * "score" mode (Bronze first-goal / hat-trick / make-it-yours): the board win
 * fires the instant `score >= scoreTarget`, and forcing requires the score to
 * have accumulated GOAL BY GOAL. The VARIABLE concept is airtight here because a
 * `set score to N` shortcut leaves `singleGoalChanges` short.
 *
 * "claim" mode (the conditional / operator steps) hides the winning target so a
 * kid can't hardcode "win at 5": the "gaffer's call" is DYNAMIC and HIDDEN —
 * chosen per match from `winTargetChoices` (the scoreboard shows `?`). To win, the
 * score must land on the hidden target and be claimed there. A claim at the WRONG
 * score (too early OR overshoot) is "celebrating at the wrong moment": it does NOT
 * win and permanently spoils forcing. The intended solution READS the call
 * (`⚽ goals to win`) and COMPARES (`if score >= goalsToWin → win`).
 *
 * ── What the RUNTIME gate (this file) can and CANNOT force ─────────────────────
 * `forcingSatisfied()` in claim mode rejects the claims it can SEE are wrong:
 *   • unconditional `win` in the loop → fires at score 1 → wrong-moment → rejected;
 *   • `repeat 9 [+1]; win`           → overshoots past the target → rejected;
 *   • `change +1 ×5; win`            → claims at 5 when the gaffer wanted 6 →
 *                                       wrong-moment → rejected.
 * It CANNOT, however, tell a guarded win from the "loop-count" cheat
 * `repeat (⚽ goals to win) [ ⚽ change +1 ]; 🏆 win`: reading the hidden target
 * into the LOOP COUNT scores exactly `target` goals, then claims validly. At the
 * sim level that is a BYTE-IDENTICAL call sequence to the guarded solution
 * (`change +1 ×target`, then `win` at score===target) — same score, same
 * `singleGoalChanges`, same valid claim. No runtime signal distinguishes them; a
 * turn-based sim whose only observable is the call stream simply cannot. Any gate
 * here that "closed" it would be a gate that only LOOKS airtight.
 *
 * ── Where the conditional is ACTUALLY forced: the BLOCK TYPE, not this gate ────
 * The loop-count cheat is made UNBUILDABLE in the editor: `⚽ score` and
 * `⚽ goals to win` carry a bespoke "GoalCount" output type (NOT "Number"), so
 * Blockly's connection checker forbids them in the `Number`-typed `repeat` loop
 * count, the score verbs' inputs, and arithmetic. Their ONLY legal destination is
 * a `logic_compare` operand — opposite each other (a hardcoded `math_number` is a
 * "Number" and is rejected too, so the threshold can't be hardcoded). The ONE
 * buildable way to stop on the hidden target is therefore `if (⚽ score >= ⚽ goals
 * to win) → 🏆 win`. See `blocks-football.ts` (GOAL_COUNT). So the forcing is
 * LAYERED: the block type makes the conditional the only path; this runtime gate
 * catches the wrong-moment claims a mis-built conditional would produce; and the
 * static `requireBlockType` demands the blocks be present. The harness proves the
 * runtime half and DOCUMENTS the sim-blind loop-count case explicitly (it asserts
 * that program satisfies the sim gate — the honest boundary — and points at the
 * block type as the real closure).
 *
 * HONEST RESIDUAL (documented, not hidden): a determined child could hardcode a
 * loop-count GUESS and add an unconditional `win`, then RE-RUN until the random
 * gaffer's call happens to match the guess (and, to pass `requireBlockType`, park
 * a dead `if`/compare decoy in the stack). That needs a lucky guess AND a decoy
 * AND repeated re-rolls — strictly weaker than the old deterministic hole — and it
 * is the true ceiling of Option 1 (a live clock / stage-fed goals, Option 2,
 * removes it). We ship this honest boundary, not a gate that only LOOKS airtight.
 *
 * Deliberately NO TS-only runtime syntax (no enums, no namespaces, no parameter
 * properties) — only erasable type annotations — so `node scripts/football-
 * playtest.mjs` can strip the types and import it directly.
 */

/** The `pitch` stage config, kept in lockstep with `PitchConfig` in
 *  `client/src/data/projects/schema.ts`. */
export type PitchConfig = {
  /** Display cap — the biggest number the scoreboard shows as `/ N`. In "score"
   *  mode it IS the goals-needed target. In "claim" mode the REAL winning target
   *  is hidden (`winTargetChoices`); `scoreTarget` is just the shots cap shown as
   *  `score / ?`, so set it to the largest possible gaffer's call. */
  scoreTarget: number;
  /** Reserved match-clock (seconds) — decorative stage flavor (the countdown
   *  clock/goalie run on the stage's own loop). NOT part of the win logic. */
  timerSeconds?: number;
  /**
   * Which side of the pitch the goal + net sit on (PURELY VISUAL — the score
   * and win logic are identical for every side). Default "right". Read only by
   * PitchStage.
   */
  goalSide?: "right" | "top" | "left" | "bottom";
  /**
   * How the win is decided (the runtime concept-forcing knob):
   *   • "score" (DEFAULT — Bronze): the board win fires at `score >= scoreTarget`
   *     and forcing requires goal-by-goal accumulation (the VARIABLE concept).
   *   • "claim" (conditional / operator steps): the board win fires ONLY when the
   *     kid's `🏆 win` block runs while `score` equals the HIDDEN, per-match
   *     `winTarget` (drawn from `winTargetChoices`). A claim at any other score is
   *     a wrong-moment claim — it does NOT win and spoils forcing — so the kid
   *     MUST read the gaffer's call and guard the win with a conditional/operator.
   */
  winMode?: "score" | "claim";
  /**
   * ("claim" mode) The pool of possible HIDDEN winning targets ("the gaffer's
   * call"). One is chosen at kickoff (and re-chosen on reset) — random in the
   * live game so it can't be hardcoded, and passed as a SINGLE-element pool by
   * the headless harness for a deterministic target it can sweep. Omit ⇒ the
   * target is fixed at `scoreTarget` (a single, knowable value — only for a step
   * that does not rely on the conditional being forced).
   */
  winTargetChoices?: number[];
};

/** A running pitch game. All mutation goes through `setScore` / `changeScore` /
 *  `claimWin` so the score, the win, and the concept-forcing check stay
 *  consistent. */
export type PitchSim = {
  /** Current goals scored. */
  readonly score: number;
  /** Display cap (see PitchConfig.scoreTarget). */
  readonly scoreTarget: number;
  /**
   * The winning target for THIS match. In "score" mode this equals `scoreTarget`.
   * In "claim" mode it is the HIDDEN gaffer's call drawn from `winTargetChoices`
   * — the stage shows it as `?` until the match is won, and the kid reads it via
   * the `⚽ goals to win` reporter (this value) to guard the win. Re-chosen on
   * `reset()`.
   */
  readonly winTarget: number;
  /** True once the match is WON. In "score" mode: `score >= scoreTarget`. In
   *  "claim" mode: the kid claimed the win at the exact (hidden) `winTarget`.
   *  NOTE: the *board* win — a cheat can still make it true in score mode
   *  (`set score to 3`), so gate every VICTORY CELEBRATION on `forcingSatisfied()`,
   *  never on `won` (see PitchStage). */
  readonly won: boolean;
  /** Genuine goals scored so far — the count of `change score` rules that added
   *  EXACTLY one goal (+1). Drives the stage's per-goal GOOOAL flash and is the
   *  accumulation signal `forcingSatisfied()` trusts. */
  readonly goals: number;
  /** ("claim" mode) True once the kid ran a `🏆 win` block at all — validly OR at
   *  the wrong moment. Lets PitchStage.getResult() show the concept-specific
   *  forcingHint (result "unforced") when the win block fired but the guard was
   *  wrong, instead of the bland "fell short" nudge. */
  readonly winTouched: boolean;
  /** Set the score to an absolute value (the "⚽ set score to N" block). */
  setScore(n: number): void;
  /** Add to the score (the "⚽ change score by N" block). */
  changeScore(n: number): void;
  /**
   * Claim the win (the "🏆 win the match" block) — the "claim" win-mode action.
   * A claim made while `score === winTarget` WINS (drives `won`). A claim at any
   * other score (too early, or overshoot) is a wrong-moment claim: it does NOT
   * win and permanently spoils forcing, so an unconditional / mis-guarded win is
   * rejected. No-op in "score" mode (the board win ignores claims there).
   */
  claimWin(): void;
  /** Back to kickoff — score 0, forcing counters cleared, a fresh gaffer's call. */
  reset(): void;
  /**
   * Concept-forcing gate — the RUNTIME win gate PitchStage.getResult() consults
   * (and the headless harness proves against). True only when the concept did the
   * work:
   *   • "score" mode (VARIABLE): the score reached the target AND did so GOAL BY
   *     GOAL — at least `scoreTarget` separate `change score by 1` rules. A
   *     `set score to N` or one big `change score by N` falls short.
   *   • "claim" mode (CONDITIONAL / OPERATOR): the win was claimed at the exact
   *     hidden `winTarget` (`winClaimedValid`), was NEVER claimed at the wrong
   *     moment (`!winClaimedWrong`), and was built on real goal-by-goal
   *     accumulation (`singleGoalChanges >= winTarget`). This rejects the
   *     wrong-moment claims a MISSING or mis-built conditional produces
   *     (unconditional / early / overshoot win). It does NOT, on its own, force
   *     the conditional: a "loop-count" program that reads the hidden target into
   *     the repeat count is call-sequence-identical to a guarded win and passes
   *     here. That cheat is closed at the BLOCK level (the "GoalCount"-typed
   *     reporters can't feed a loop count), NOT here — see this file's header.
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
  const winMode = config.winMode === "claim" ? "claim" : "score";
  // "claim" mode: the pool of possible HIDDEN winning targets (the gaffer's
  // call). Sanitised to whole positive numbers; defaults to a single fixed
  // target (= scoreTarget) when omitted. In the live game one is picked at
  // random each match; the harness passes a single-element pool for a
  // deterministic target it can sweep.
  const rawChoices = (config.winTargetChoices ?? [])
    .map(toInt)
    .filter((n) => n >= 1);
  const targetPool = rawChoices.length > 0 ? rawChoices : [scoreTarget];
  const pickTarget = () =>
    targetPool[Math.floor(Math.random() * targetPool.length)] ?? targetPool[0];

  let score = 0;
  // Forcing counter: how many `change score` rules added EXACTLY one goal (+1).
  // The sole accumulation signal `forcingSatisfied()` trusts, so the win requires
  // the score VARIABLE to have been driven up goal-by-goal. A raw call-count or
  // net-total can be padded to target with +0/negative/oversized deltas; a count
  // of genuine single goals cannot.
  let singleGoalChanges = 0;
  // The winning target for THIS match. Score mode: the fixed target. Claim mode:
  // the hidden gaffer's call, re-picked on reset().
  let winTarget = winMode === "claim" ? pickTarget() : scoreTarget;
  // "claim" mode: did the kid claim the win at the EXACT target (valid), and did
  // it ever claim at the WRONG score (too early or overshoot — the missing/wrong
  // guard tell)?
  let winClaimedValid = false;
  let winClaimedWrong = false;

  return {
    get score() {
      return score;
    },
    get scoreTarget() {
      return scoreTarget;
    },
    get winTarget() {
      return winTarget;
    },
    get won() {
      // The board win (the worker's halt signal). In "score" mode reaching the
      // target IS the win; in "claim" mode ONLY a valid (exact-target) claim ends
      // the match, so scoring past the target does NOT halt — the kid's guarded
      // win must fire on the exact goal.
      return winMode === "claim" ? winClaimedValid : score >= scoreTarget;
    },
    get goals() {
      return singleGoalChanges;
    },
    get winTouched() {
      return winClaimedValid || winClaimedWrong;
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
    claimWin() {
      // Only meaningful in "claim" mode (see `won`). A claim at the EXACT hidden
      // target wins; a claim at any other score is a wrong-moment celebration —
      // it does not win and permanently spoils forcing, which is what forces the
      // kid to read the gaffer's call and guard the win with a conditional.
      if (winMode !== "claim") return;
      if (score === winTarget) winClaimedValid = true;
      else winClaimedWrong = true;
    },
    reset() {
      score = 0;
      singleGoalChanges = 0;
      winClaimedValid = false;
      winClaimedWrong = false;
      // Fresh gaffer's call for the next attempt (score mode: unchanged target).
      winTarget = winMode === "claim" ? pickTarget() : scoreTarget;
    },
    forcingSatisfied() {
      if (winMode === "claim") {
        // The conditional/operator gate. The win must have been:
        //   • CLAIMED at the exact hidden target — the `→ win` inside the guard;
        //   • NEVER claimed at the wrong moment — an unconditional / mis-guarded
        //     win fires at the wrong score, sets winClaimedWrong, and fails here
        //     (this rejects a wrongly-built conditional; the conditional is MADE
        //     the only buildable path by the "GoalCount" block type, not here —
        //     see the header + blocks-football.ts);
        //   • built on real goal-by-goal accumulation (>= the hidden target).
        return (
          winClaimedValid &&
          !winClaimedWrong &&
          singleGoalChanges >= winTarget
        );
      }
      // "score" mode (Bronze): the score reached the target AND did so
      // goal-by-goal (at least `scoreTarget` single +1 changes).
      return score >= scoreTarget && singleGoalChanges >= scoreTarget;
    },
  };
}
