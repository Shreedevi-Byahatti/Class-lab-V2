/**
 * football-playtest — headless playtest harness for the Football "pitch" stage.
 *
 * Proves a student program forces its concept BEFORE it ships (the same
 * discipline as the maze-generator skill), with NO DB, NO AI, NO browser.
 *
 * SINGLE SOURCE OF TRUTH: it imports the REAL `pitchSim.ts` the on-screen stage
 * uses — Node (v22.18+/v23.6+/v24) strips the TS types natively, so the harness
 * and the live scoreboard run the exact same scoring + win code. No mirror, no
 * divergence.
 *
 * FIDELITY — the score/win LOGIC lives in `pitchSim` (shared), but the win
 * TIMING lives in the worker, so the harness must model it too or it is not a
 * faithful gate. In the live game the worker HALTS execution the instant the
 * score reaches the target: after each `setScore`/`changeScore` it checks
 * `stage.isSolved?.()` and, if solved, posts `{type:"stop"}` and returns
 * (`worker.ts:418-431`); the worker-runtime then rejects every pending RPC with
 * `Error("STOP")`, which `runProgram` swallows as a clean halt — so the winning
 * block's mutation IS applied but EVERY LATER BLOCK IS SKIPPED
 * (`worker-runtime.ts:32,126-131`). This harness reproduces that exactly: its
 * mock ⚽ verbs throw a `STOP` sentinel after the mutation once `sim.won`, and
 * `runProgram` treats STOP as a clean stop (not an error). Without this the
 * harness would run the whole program body regardless of when the sim won and
 * could BLESS a program the real game rejects — e.g. `set score 3; change +1×3`
 * (target 3): the real game stops at `set score 3` (score>=target) so the three
 * `change +1` never dispatch, `singleGoalChanges` stays 0, and forcing FAILS;
 * a run-to-completion harness would instead see 3 single-goal changes and
 * wrongly report `forcingSatisfied:true`. Modeling halt-on-win keeps the gate
 * honest for FUTURE authored steps whose forcing relies on that timing.
 *
 * Run:  node scripts/football-playtest.mjs
 *
 * `runProgram(programFn)` builds a fresh sim, hands the program a mock `rt`
 * whose ⚽ verbs are wired to that sim (mirroring worker-runtime's rt + the
 * worker's setScore/changeScore dispatch, INCLUDING halt-on-win), runs the
 * program, and reports { finalScore, won, forcingSatisfied, halted, error }.
 */

import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";

import { createPitchSim } from "../client/src/lib/blockly/stages/pitchSim.ts";

const HERE = dirname(fileURLToPath(import.meta.url));
export const PITCH_SIM_PATH = resolve(HERE, "../client/src/lib/blockly/stages/pitchSim.ts");

/**
 * Run one student program against a fresh pitch game.
 *
 * @param {(rt: object) => (void | Promise<void>)} programFn - the student
 *   program body; receives a mock `rt` with the ⚽ score verbs (and no-op stubs
 *   for the other stage verbs a program might contain).
 * @param {{ scoreTarget?: number, timerSeconds?: number }} [config]
 * @returns {Promise<{ finalScore: number, won: boolean, forcingSatisfied: boolean, halted: boolean, error: (string|null) }>}
 */
export async function runProgram(programFn, config = {}) {
  const sim = createPitchSim({ scoreTarget: config.scoreTarget ?? 3, timerSeconds: config.timerSeconds });

  // The worker's halt-on-win signal. worker-runtime rejects pending RPCs with
  // `Error("STOP")` and runProgram treats that message as a clean stop, so we
  // reuse the exact same sentinel string here.
  const STOP = "STOP";

  // Mock rt — mirrors worker-runtime.ts rt + worker.ts dispatch: the ⚽ verbs
  // drive the sim; everything else no-ops (so a program with stray blocks runs).
  // CRITICAL fidelity detail: after mutating, if the sim has won, throw STOP so
  // NO further block runs — this is the worker's halt-on-win (worker.ts:418-431
  // → worker-runtime.ts:32,126-131). The mutation is applied BEFORE the check,
  // matching the worker (it awaits the verb, THEN tests isSolved).
  const haltIfWon = () => { if (sim.won) throw new Error(STOP); };
  const rt = {
    setScore: async (n) => { sim.setScore(n); haltIfWon(); },
    changeScore: async (n) => { sim.changeScore(n); haltIfWon(); },
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    speak: async () => {},
    move: async () => {},
    jump: async () => {},
    call: async () => {},
    wait: async () => {},
    changeVar: async () => {},
  };

  let error = null;
  let halted = false;
  try {
    await programFn(rt);
  } catch (e) {
    const msg = e instanceof Error ? e.message : String(e);
    // STOP is the worker's clean halt-on-win, not a program error (matches
    // worker-runtime's `if (err.message !== "STOP")` swallow).
    if (msg === STOP) halted = true;
    else error = msg;
  }

  return {
    finalScore: sim.score,
    won: sim.won,
    forcingSatisfied: sim.forcingSatisfied(),
    halted,
    error,
  };
}

// ── Self-check ─────────────────────────────────────────────────────────────
// A correct program scores to target (won + forcing); a no-op program does not.
async function selfCheck() {
  let failures = 0;
  const check = (label, cond) => {
    const ok = !!cond;
    console.log(`${ok ? "  ✓" : "  ✗"} ${label}`);
    if (!ok) failures++;
  };

  // Correct: kick off at 0, then change score by 1 three times (repeat 3).
  const correct = await runProgram(async (rt) => {
    await rt.setScore(0);
    for (let i = 0; i < 3; i++) await rt.changeScore(1);
  }, { scoreTarget: 3 });
  console.log("Correct program (set 0, change +1 ×3):", correct);
  check("scores to target (finalScore === 3)", correct.finalScore === 3);
  check("won === true", correct.won === true);
  check("forcingSatisfied === true (accumulated via change score)", correct.forcingSatisfied === true);
  check("no error", correct.error === null);

  // No-op: green flag only, no score verbs.
  const noop = await runProgram(async () => { /* empty */ }, { scoreTarget: 3 });
  console.log("No-op program (green flag only):", noop);
  check("finalScore === 0", noop.finalScore === 0);
  check("won === false", noop.won === false);
  check("forcingSatisfied === false", noop.forcingSatisfied === false);

  // Alt-correct: one change-score inside a repeat 3 (the 3-star path) — the loop
  // body runs 3×, so 3 change-score calls accumulate the target goal-by-goal.
  const loop = await runProgram(async (rt) => {
    await rt.setScore(0);
    for (let i = 0; i < 3; i++) await rt.changeScore(1); // repeat 3 [ change +1 ]
  }, { scoreTarget: 3 });
  console.log("Loop program (repeat 3 [change +1]):", loop);
  check("won === true", loop.won === true);
  check("forcingSatisfied === true (goal-by-goal accumulation)", loop.forcingSatisfied === true);

  // ── Cheat classes — each reaches the board target the WRONG way and MUST
  //    fail forcing, so getResult() reports "unforced" (nudge) not "win". These
  //    are the holes an earlier `changeScoreCalls > 0 && score >= target` gate
  //    let through; the harness now proves they're closed.

  // Cheat A: set score straight to 3 — board hits target, zero accumulation.
  const setOnly = await runProgram(async (rt) => { await rt.setScore(3); }, { scoreTarget: 3 });
  console.log("Cheat A (set score to 3):", setOnly);
  check("A won === true (board hits target)", setOnly.won === true);
  check("A forcingSatisfied === false (no change score used)", setOnly.forcingSatisfied === false);

  // Cheat B: set score to 3, then a decorative change score by 0. TWO gates fail
  // it: (1) halt-on-win — `set score 3` already wins, so the `change by 0` never
  // runs (halted); (2) even if it ran, +0 is not a single goal. Either way zero
  // single-goal changes ⇒ forcing false.
  const setPad = await runProgram(async (rt) => {
    await rt.setScore(3);
    await rt.changeScore(0);
  }, { scoreTarget: 3 });
  console.log("Cheat B (set 3 + change by 0):", setPad);
  check("B won === true", setPad.won === true);
  check("B halted at set-score (change by 0 never ran)", setPad.halted === true);
  check("B forcingSatisfied === false (no single-goal change)", setPad.forcingSatisfied === false);

  // Cheat C: a single big change score by 3 — one jump, not goal-by-goal. The
  // goal-count condition (calls >= target) catches it.
  const bigJump = await runProgram(async (rt) => { await rt.changeScore(3); }, { scoreTarget: 3 });
  console.log("Cheat C (change score by 3, one block):", bigJump);
  check("C won === true", bigJump.won === true);
  check("C forcingSatisfied === false (reached target in one jump, not goal-by-goal)", bigJump.forcingSatisfied === false);

  // Cheat D: set most of the way (2), then a single change +1 — the change
  // rule did NOT do the target's worth of work. Caught by the accumulation
  // total + the goal-count condition.
  const partial = await runProgram(async (rt) => {
    await rt.setScore(2);
    await rt.changeScore(1);
  }, { scoreTarget: 3 });
  console.log("Cheat D (set 2 + change +1):", partial);
  check("D won === true", partial.won === true);
  check("D forcingSatisfied === false (set-score did most of the work)", partial.forcingSatisfied === false);

  // Cheat E: a big change +3 that would have been padded with two change +0.
  // The +3 wins immediately, so halt-on-win means the +0s never run; and even
  // pre-halt the single-goal (+1 only) condition rejected +3/+0/+0. Forcing
  // fails and the program halts on the first block.
  const bigJumpPadded = await runProgram(async (rt) => {
    await rt.changeScore(3);
    await rt.changeScore(0);
    await rt.changeScore(0);
  }, { scoreTarget: 3 });
  console.log("Cheat E (change +3, +0, +0):", bigJumpPadded);
  check("E won === true (board hits target)", bigJumpPadded.won === true);
  check("E halted on the +3 (the +0 padding never ran)", bigJumpPadded.halted === true);
  check("E forcingSatisfied === false (one jump, not goal-by-goal)", bigJumpPadded.forcingSatisfied === false);

  // Cheat F: +5 that would have been netted down by two −1. The +5 (>= target)
  // wins immediately, so halt-on-win drops the two −1 — the board actually ends
  // at 5, NOT 3, in the real game. This is exactly the divergence a run-to-
  // completion harness hides. Either way no single goal ⇒ forcing false.
  const negPadded = await runProgram(async (rt) => {
    await rt.changeScore(5);
    await rt.changeScore(-1);
    await rt.changeScore(-1);
  }, { scoreTarget: 3 });
  console.log("Cheat F (change +5, -1, -1):", negPadded);
  check("F won === true (board hits target on the +5)", negPadded.won === true);
  check("F halted on the +5 (the −1 padding never ran → finalScore 5)", negPadded.halted === true && negPadded.finalScore === 5);
  check("F forcingSatisfied === false (one jump, not goal-by-goal)", negPadded.forcingSatisfied === false);

  // ── Halt-on-win fidelity — the harness's whole reason to model the worker.
  //    These prove the harness reports what the LIVE GAME does (halt the instant
  //    score >= target), not what a run-to-completion loop would.

  // Divergence case (the blocker's exact example): set score straight to 3, THEN
  // three change +1. A run-to-completion harness runs all three changes and
  // WRONGLY blesses it (singleGoalChanges 3 → forcingSatisfied true). The real
  // game halts at `set score 3` (score >= target), so the three +1 NEVER
  // dispatch: singleGoalChanges stays 0 and forcing FAILS. The harness must agree.
  const setThenChanges = await runProgram(async (rt) => {
    await rt.setScore(3);
    await rt.changeScore(1);
    await rt.changeScore(1);
    await rt.changeScore(1);
  }, { scoreTarget: 3 });
  console.log("Halt case (set 3, then change +1 ×3):", setThenChanges);
  check("halt: won === true (set-score hit target)", setThenChanges.won === true);
  check("halt: halted === true (worker stops at set-score)", setThenChanges.halted === true);
  check("halt: finalScore === 3 (the three +1 never ran)", setThenChanges.finalScore === 3);
  check("halt: forcingSatisfied === false (NOT blessed — matches live game)", setThenChanges.forcingSatisfied === false);

  // Positive control: the winning goal's own block still counts. `change +1 ×3`
  // to target — the third +1 wins and halts AFTER its mutation (worker awaits the
  // verb, then tests isSolved), so all three single goals are counted.
  const changesToWin = await runProgram(async (rt) => {
    await rt.changeScore(1);
    await rt.changeScore(1);
    await rt.changeScore(1);
    await rt.changeScore(1); // extra goal — must never run (halted on the 3rd)
  }, { scoreTarget: 3 });
  console.log("Halt control (change +1 to target, +1 extra):", changesToWin);
  check("control: halted === true after the winning goal", changesToWin.halted === true);
  check("control: finalScore === 3 (the extra +1 never ran)", changesToWin.finalScore === 3);
  check("control: forcingSatisfied === true (winning block counted)", changesToWin.forcingSatisfied === true);

  console.log("");
  if (failures > 0) {
    console.log(`FAILED — ${failures} check(s) failed`);
    process.exit(1);
  }
  console.log("OK — football pitch harness self-check passed");
}

// Run the self-check when invoked directly.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  selfCheck();
}
