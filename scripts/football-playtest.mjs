/**
 * football-playtest — headless playtest harness for the Football "pitch" stage.
 *
 * Proves a student program forces its concept BEFORE it ships (the same
 * discipline as the maze-generator skill), with NO DB, NO AI, NO browser.
 *
 * SCOPE — what this harness can and cannot prove. It exercises the RUNTIME gate
 * (`pitchSim.forcingSatisfied`): goal-by-goal accumulation for "score" mode, and
 * rejection of wrong-moment / unconditional / overshoot claims for "claim" mode.
 * It CANNOT prove the claim-mode conditional is the only PATH: the "loop-count"
 * cheat (read the hidden target into the repeat count) is call-sequence-identical
 * to a guarded win, so it passes the sim gate (asserted explicitly below as an
 * honest boundary). That hole is closed at the BLOCK level — the "GoalCount"-typed
 * reporters cannot feed a "Number" loop count (blocks-football.ts) — which is a
 * Blockly connection-type fact, outside this sim-only harness.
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
 * @param {{ scoreTarget?: number, timerSeconds?: number, winMode?: ("score"|"claim"), winTargetChoices?: number[] }} [config]
 * @returns {Promise<{ finalScore: number, won: boolean, forcingSatisfied: boolean, halted: boolean, error: (string|null) }>}
 */
export async function runProgram(programFn, config = {}) {
  // Forward the FULL PitchConfig (not just scoreTarget/timerSeconds) so the
  // harness exercises winMode "claim" + the bonus mechanic exactly as the live
  // stage does — otherwise every program would silently run in "score" mode.
  const sim = createPitchSim({ ...config, scoreTarget: config.scoreTarget ?? 3 });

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
    // ⚽ score REPORTER — the live scoreboard number, read by the kid's
    // comparison. Mirrors worker case "score" → stage.score() (a plain read).
    score: () => sim.score,
    // ⚽ goals to win REPORTER — the HIDDEN gaffer's call (winning target) for
    // this match. Mirrors worker case "goalsToWin" → stage.goalsToWin(). The
    // harness fixes it per run via a single-element winTargetChoices pool so the
    // target is deterministic and can be swept.
    goalsToWin: () => sim.winTarget,
    // 🏆 win — claim the win, then halt-on-win exactly like the ⚽ verbs. In
    // "claim" mode sim.won only flips on a VALID claim (score >= target), so an
    // early claim doesn't halt (the program keeps running), matching the worker.
    win: async () => { sim.claimWin(); haltIfWon(); },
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

  // ── CONDITIONAL step ("win the match", winMode "claim", HIDDEN target) ────
  //    The winning target is drawn per-match from a pool and shown as `?`, so the
  //    kid can't hardcode it — they must READ it (goalsToWin) and COMPARE
  //    (`if score >= goalsToWin → win`). A claim at any goal other than the exact
  //    hidden target is a wrong-moment claim that spoils forcing — so this RUNTIME
  //    gate rejects the wrong-moment claims a MISSING or mis-built conditional
  //    produces (unconditional / early / overshoot). It does NOT, by itself, force
  //    the conditional: the "loop-count" cheat is call-sequence-identical to a
  //    guarded win and PASSES this gate (proven explicitly below) — that hole is
  //    closed at the BLOCK level (the "GoalCount"-typed reporters can't feed a loop
  //    count; see blocks-football.ts), not here. We SWEEP the whole pool: the
  //    guarded program wins for EVERY target; unconditional/overshoot/fixed-guess
  //    programs fail for every target they didn't happen to guess.
  const CLAIM_POOL = [4, 5, 6, 7];
  const claimCfg = (t) => ({ scoreTarget: 7, winMode: "claim", winTargetChoices: [t] });

  // The intended, guarded solution: repeat 8 [ change +1, if score>=goalsToWin win ].
  const guardedWin = async (rt) => {
    for (let i = 0; i < 8; i++) {
      await rt.changeScore(1);
      if ((await rt.score()) >= (await rt.goalsToWin())) await rt.win();
    }
  };

  // Sweep: the guarded program wins + satisfies forcing for EVERY hidden target.
  for (const t of CLAIM_POOL) {
    const r = await runProgram(guardedWin, claimCfg(t));
    console.log(`Conditional correct (hidden target ${t}, guarded win):`, r);
    check(`cond correct t=${t}: finalScore === ${t} (stops on the exact goal)`, r.finalScore === t);
    check(`cond correct t=${t}: won === true`, r.won === true);
    check(`cond correct t=${t}: forcingSatisfied === true`, r.forcingSatisfied === true);
  }

  // Cheat A — the OLD fixed-target hole: a purely linear `change +1 ×5; win`
  // (no if). It wins ONLY when the hidden target is exactly 5; for every other
  // target in the pool it claims at the wrong goal → wrong-moment → forcing
  // false (and it never validly wins). Proves the fixed number no longer passes.
  const linearFive = async (rt) => {
    for (let i = 0; i < 5; i++) await rt.changeScore(1);
    await rt.win();
  };
  for (const t of CLAIM_POOL.filter((x) => x !== 5)) {
    const r = await runProgram(linearFive, claimCfg(t));
    console.log(`Conditional cheat A (linear +1 ×5; win vs hidden target ${t}):`, r);
    check(`cond cheat A t=${t}: won === false (claimed at wrong goal)`, r.won === false);
    check(`cond cheat A t=${t}: forcingSatisfied === false`, r.forcingSatisfied === false);
  }

  // Cheat B — unconditional win INSIDE the loop (the reviewer's B3/B4 cheat, the
  // `if` missing). It fires on goal 1 (wrong moment) → spoils forcing for EVERY
  // hidden target, even though a later goal eventually equals the target.
  const uncondInLoop = async (rt) => {
    for (let i = 0; i < 8; i++) {
      await rt.changeScore(1);
      await rt.win(); // no guard — celebrates every goal
    }
  };
  for (const t of CLAIM_POOL) {
    const r = await runProgram(uncondInLoop, claimCfg(t));
    console.log(`Conditional cheat B (unconditional win in loop vs target ${t}):`, r);
    check(`cond cheat B t=${t}: forcingSatisfied === false (claimed at wrong goal)`, r.forcingSatisfied === false);
  }

  // Cheat C — unconditional win AFTER a full-length loop (`repeat 8[+1]; win`),
  // the residual the OLD design admitted. Score overshoots to 8, past every
  // target in the pool → overshoot claim → wrong-moment → forcing false for ALL.
  const uncondAfterLoop = async (rt) => {
    for (let i = 0; i < 8; i++) await rt.changeScore(1);
    await rt.win();
  };
  for (const t of CLAIM_POOL) {
    const r = await runProgram(uncondAfterLoop, claimCfg(t));
    console.log(`Conditional cheat C (repeat 8[+1]; win — overshoot vs target ${t}):`, r);
    check(`cond cheat C t=${t}: won === false (overshoot, wrong moment)`, r.won === false);
    check(`cond cheat C t=${t}: forcingSatisfied === false`, r.forcingSatisfied === false);
  }

  // Loop-count case (the reviewer's major blocker) — HONEST SIM BOUNDARY, NOT a
  // pass/fail the sim can enforce. `repeat (⚽ goals to win) [ ⚽ change +1 ]; win`
  // reads the hidden target into the LOOP COUNT, scores exactly that many goals,
  // then claims validly — with NO if/compare. At the sim level this is a
  // BYTE-IDENTICAL call sequence to the guarded solution (change +1 ×target, then
  // win at score===target), so it MUST satisfy this runtime gate — no observable
  // distinguishes it. We assert it DOES (documenting the boundary honestly) and
  // rely on the BLOCK TYPE to make it UNBUILDABLE in the editor: ⚽ goals to win /
  // ⚽ score are typed "GoalCount", not "Number", so they cannot connect to the
  // "Number"-typed repeat TIMES slot (blocks-football.ts). This is the half of the
  // forcing the harness canNOT prove — flagged here so nobody mistakes a green
  // sweep above for "the sim closes the loop-count hole." It does not; the type does.
  const loopCount = async (rt) => {
    const n = await rt.goalsToWin();            // read hidden target into loop count
    for (let i = 0; i < n; i++) await rt.changeScore(1);
    await rt.win();                              // claims validly at score===target
  };
  for (const t of CLAIM_POOL) {
    const r = await runProgram(loopCount, claimCfg(t));
    console.log(`Loop-count SIM boundary (repeat(goalsToWin)[+1]; win vs target ${t}):`, r);
    check(`loop-count t=${t}: won === true (sim can't distinguish from guarded)`, r.won === true);
    check(`loop-count t=${t}: forcingSatisfied === true (SIM-BLIND — closed by block type, not the sim)`, r.forcingSatisfied === true);
  }

  // Wrong (honest incomplete): guarded correctly but too few shots — the loop
  // runs 3× and can never reach a target of 4+, so `win` never fires.
  const condWrong = await runProgram(async (rt) => {
    for (let i = 0; i < 3; i++) {
      await rt.changeScore(1);
      if ((await rt.score()) >= (await rt.goalsToWin())) await rt.win();
    }
  }, claimCfg(6));
  console.log("Conditional wrong (only 3 shots, target 6):", condWrong);
  check("cond wrong: won === false (never reaches the target)", condWrong.won === false);
  check("cond wrong: forcingSatisfied === false", condWrong.forcingSatisfied === false);

  // ── OPERATOR step ("signature move", claim + HIDDEN target, harder pool) ──
  //    The kid COMPOSES the comparison themselves (`if score >= goalsToWin →
  //    win`) — an operator over a value they can't know at authoring time. Same
  //    hidden-target forcing as the conditional steps, over a tougher pool. The
  //    +2 bonusThreshold mechanic was REMOVED because it was not forceable at
  //    runtime (a bare `+1,+1,+1,+2` naturally lands the +2 at the threshold,
  //    indistinguishable from a guarded one — the deleted blocker).
  const OP_POOL = [5, 6, 7, 8];
  const opCfg = (t) => ({ scoreTarget: 8, winMode: "claim", winTargetChoices: [t] });

  // The intended, composed solution: repeat 9 [ change +1, if score>=goalsToWin win ].
  const composedWin = async (rt) => {
    for (let i = 0; i < 9; i++) {
      await rt.changeScore(1);
      if ((await rt.score()) >= (await rt.goalsToWin())) await rt.win();
    }
  };
  for (const t of OP_POOL) {
    const r = await runProgram(composedWin, opCfg(t));
    console.log(`Operator correct (hidden target ${t}, composed compare):`, r);
    check(`op correct t=${t}: finalScore === ${t}`, r.finalScore === t);
    check(`op correct t=${t}: won === true`, r.won === true);
    check(`op correct t=${t}: forcingSatisfied === true`, r.forcingSatisfied === true);
  }

  // Cheat — the reviewer's B2 linear path `+1,+1,+1,+2; win` (no compare/if).
  // With a hidden target it claims at score 5 (3+2) which matches the target
  // ONLY when the target is exactly 5; for every other target it's a wrong-moment
  // claim → forcing false. Proves the operator can't be skipped.
  const linearBonus = async (rt) => {
    for (let i = 0; i < 3; i++) await rt.changeScore(1);
    await rt.changeScore(2);
    await rt.win();
  };
  for (const t of OP_POOL.filter((x) => x !== 5)) {
    const r = await runProgram(linearBonus, opCfg(t));
    console.log(`Operator cheat (linear +1×3,+2; win vs hidden target ${t}):`, r);
    check(`op cheat t=${t}: won === false (no compare ⇒ wrong goal)`, r.won === false);
    check(`op cheat t=${t}: forcingSatisfied === false`, r.forcingSatisfied === false);
  }

  // Wrong: composed correctly but too few shots — never reaches the target.
  const opWrong = await runProgram(async (rt) => {
    for (let i = 0; i < 4; i++) {
      await rt.changeScore(1);
      if ((await rt.score()) >= (await rt.goalsToWin())) await rt.win();
    }
  }, opCfg(7));
  console.log("Operator wrong (only 4 shots, target 7):", opWrong);
  check("op wrong: won === false", opWrong.won === false);
  check("op wrong: forcingSatisfied === false", opWrong.forcingSatisfied === false);

  // ── HAT-TRICK step ("go on a scoring run", winMode "score", target 5) ─────
  //    Same Bronze mechanic as first-goal but a HIGHER target — the loop is the
  //    obvious tool. Proves the score-mode gate scales past 3: forcing needs 5
  //    genuine single goals, so a `set score to 5` shortcut is rejected.
  const HAT = { scoreTarget: 5 };

  // Correct: repeat 5 [ change +1 ] — five goal-by-goal changes to target.
  const hatCorrect = await runProgram(async (rt) => {
    await rt.setScore(0);
    for (let i = 0; i < 5; i++) await rt.changeScore(1);
  }, HAT);
  console.log("Hat-trick correct (set 0, change +1 ×5):", hatCorrect);
  check("hat correct: finalScore === 5", hatCorrect.finalScore === 5);
  check("hat correct: won === true", hatCorrect.won === true);
  check("hat correct: forcingSatisfied === true (5 goal-by-goal)", hatCorrect.forcingSatisfied === true);

  // Cheat: set score straight to 5 — board hits target, zero accumulation.
  const hatCheat = await runProgram(async (rt) => { await rt.setScore(5); }, HAT);
  console.log("Hat-trick cheat (set score to 5):", hatCheat);
  check("hat cheat: won === true (board hits target)", hatCheat.won === true);
  check("hat cheat: forcingSatisfied === false (no change score used)", hatCheat.forcingSatisfied === false);

  // ── BEAT-THE-CLOCK step (winMode "claim", HIDDEN target — the clock is
  //    stage-only flavor, so FORCING is the same class as win-the-match;
  //    timerSeconds is decorative and never touches the win logic). Sweep the
  //    pool with the decorative clock present to prove it's inert.
  const clockCfg = (t) => ({ scoreTarget: 7, winMode: "claim", timerSeconds: 30, winTargetChoices: [t] });
  for (const t of CLAIM_POOL) {
    const r = await runProgram(guardedWin, clockCfg(t));
    console.log(`Beat-the-clock correct (hidden target ${t}, clock present):`, r);
    check(`clock correct t=${t}: won === true`, r.won === true);
    check(`clock correct t=${t}: forcingSatisfied === true (clock is decorative)`, r.forcingSatisfied === true);
  }

  // Beat-the-clock cheat: unconditional win in the loop fires at the wrong goal
  // for every hidden target — rejected, exactly like win-the-match.
  for (const t of CLAIM_POOL) {
    const r = await runProgram(uncondInLoop, clockCfg(t));
    console.log(`Beat-the-clock cheat (unconditional win vs target ${t}):`, r);
    check(`clock cheat t=${t}: forcingSatisfied === false (wrong goal)`, r.forcingSatisfied === false);
  }

  // ── MAKE-IT-YOURS step (create/sandbox, winMode "score", target 4) ────────
  //    Open-ended, but the same proven Bronze gate: any genuine goal-by-goal
  //    path to 4 wins; a `set score to 4` jump is rejected.
  const YOURS = { scoreTarget: 4 };

  // Correct (one valid path of many): repeat 4 [ change +1 ].
  const yoursCorrect = await runProgram(async (rt) => {
    await rt.setScore(0);
    for (let i = 0; i < 4; i++) await rt.changeScore(1);
  }, YOURS);
  console.log("Make-it-yours correct (set 0, change +1 ×4):", yoursCorrect);
  check("yours correct: finalScore === 4", yoursCorrect.finalScore === 4);
  check("yours correct: won === true", yoursCorrect.won === true);
  check("yours correct: forcingSatisfied === true (4 goal-by-goal)", yoursCorrect.forcingSatisfied === true);

  // Alt-correct path: 2 goals + a guarded +2 bonus of the kid's own (no
  // bonusThreshold set here, so the +2 just adds to the score; the gate only
  // needs 4 single goals — so THIS path must NOT satisfy forcing, proving the
  // sandbox still demands real goal-by-goal work). 2 singles + a +2 = score 4
  // but only 2 single goals ⇒ forcing false. Documents the boundary honestly.
  const yoursBonusPath = await runProgram(async (rt) => {
    await rt.changeScore(1);
    await rt.changeScore(1);
    await rt.changeScore(2); // a self-invented double — reaches 4 but only 2 real goals
  }, YOURS);
  console.log("Make-it-yours bonus path (2 goals + a +2 double):", yoursBonusPath);
  check("yours bonus: won === true (board reaches 4)", yoursBonusPath.won === true);
  check("yours bonus: forcingSatisfied === false (needs 4 single goals, only 2)", yoursBonusPath.forcingSatisfied === false);

  // Cheat: set score straight to 4 — board hits target, zero accumulation.
  const yoursCheat = await runProgram(async (rt) => { await rt.setScore(4); }, YOURS);
  console.log("Make-it-yours cheat (set score to 4):", yoursCheat);
  check("yours cheat: won === true (board hits target)", yoursCheat.won === true);
  check("yours cheat: forcingSatisfied === false (no change score used)", yoursCheat.forcingSatisfied === false);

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
