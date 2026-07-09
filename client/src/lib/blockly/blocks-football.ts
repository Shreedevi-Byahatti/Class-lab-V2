/**
 * Football (soccer) blocks for the G3-5 "pitch" stage — the ⚽ Score verbs +
 * the claim-step reporters.
 *
 * Bronze (VARIABLE) verbs, modelled on `var_change_crumbs` + `looks_say_for_seconds`:
 *   • football_set_score    — "⚽ set score to [N]"  → await rt.setScore(N)
 *   • football_change_score — "⚽ change score by [N]" → await rt.changeScore(N)
 * Each takes a Number value input (a math_number shadow). `change score by 1` is
 * accumulation — the live scoreboard is the child-authored variable.
 *
 * Silver/Gold (CONDITIONAL / OPERATOR) blocks:
 *   • football_score        — "⚽ score" reporter        → (await rt.score())
 *   • football_goals_to_win — "⚽ goals to win" reporter → (await rt.goalsToWin())
 *   • football_win          — "🏆 win the match" action  → await rt.win()
 * The two reporters share a bespoke "GoalCount" output type (NOT "Number") — the
 * load-bearing forcing gate for the claim steps. See GOAL_COUNT below and the
 * pitchSim.ts header for WHY the type (not the runtime gate) is what closes the
 * "read the target into the loop count" cheat.
 *
 * The generators emit awaited `rt` calls the worker dispatches to PitchStage's
 * handlers, which drive the sim + scoreboard.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator, Order } from "blockly/javascript";

const COLOR_SCORE = "#f59f00"; // football amber, distinct from the maze palette

/**
 * The output type shared by the TWO score-comparison reporters (⚽ score +
 * ⚽ goals to win). It is deliberately NOT "Number".
 *
 * ── Why a bespoke type is the load-bearing forcing gate for the claim steps ──
 * The conditional/operator steps hide the winning target ("the gaffer's call")
 * so the kid must READ it and COMPARE. But a plain-Number `goals to win` reopened
 * a hole the SIM CANNOT SEE: a child could read the target straight into the LOOP
 * COUNT — `repeat (⚽ goals to win) [ ⚽ change score by 1 ]; 🏆 win` — landing the
 * score on the exact hidden target with NO `if`/compare. At the pitchSim level
 * that program is a byte-identical call sequence to the guarded solution
 * (`change +1 ×target`, then `win` at score===target), so no runtime gate can
 * reject it (see pitchSim.ts header). It has to be made UNBUILDABLE instead.
 *
 * Blockly's connection checker rejects a connection whose output `check` doesn't
 * intersect the target input's `check`. `controls_repeat_ext`'s TIMES input, the
 * score verbs' NUM inputs, and `math_*` inputs are all `check:"Number"`. By typing
 * these two reporters as "GoalCount" (never "Number") they PHYSICALLY cannot plug
 * into a loop count, a `change/set score by` slot, or arithmetic — closing the
 * loop-count cheat at the block level. `logic_compare` inputs are unchecked and
 * its type-match extension only requires the two OPERANDS to agree, so a
 * "GoalCount" `score` still compares against a "GoalCount" `goals to win` — while
 * a hardcoded `math_number` (a "Number") dropped opposite `score` is rejected too,
 * so the kid can't even hardcode the threshold. The ONLY buildable way to stop on
 * the hidden target is `if (⚽ score ≥ ⚽ goals to win) → 🏆 win`. That is what
 * genuinely forces the conditional/operator — not the runtime gate, which is
 * defense-in-depth (it rejects wrong-moment / unconditional / overshoot claims).
 */
const GOAL_COUNT = "GoalCount";

Blockly.Blocks["football_set_score"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("NUM").setCheck("Number").appendField("⚽  set score to");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SCORE);
    this.setTooltip("Set the scoreboard to an exact number. Kick off at 0!");
  },
};
javascriptGenerator.forBlock["football_set_score"] = function (block) {
  const n = javascriptGenerator.valueToCode(block, "NUM", Order.NONE) || "0";
  return `await rt.setScore(${n});\n`;
};

Blockly.Blocks["football_change_score"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("NUM").setCheck("Number").appendField("⚽  change score by");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SCORE);
    this.setTooltip("Add to the scoreboard. Score a goal → change score by 1!");
  },
};
javascriptGenerator.forBlock["football_change_score"] = function (block) {
  const n = javascriptGenerator.valueToCode(block, "NUM", Order.NONE) || "1";
  return `await rt.changeScore(${n});\n`;
};

/**
 * ⚽ score REPORTER — returns the live scoreboard number so the kid can COMPARE
 * it: `if (⚽ score >= 5) → 🏆 win`. Modelled on `sensor_path_clear` in
 * blocks-movement.ts (a Boolean reporter that emits `(await rt.<verb>())`): a
 * value block with an output backed by the sim's score via the stage's `score`
 * handler. Async because the score lives on the main thread (the worker RPCs for
 * it), which is safe — the generated expression sits inside the run's async IIFE,
 * exactly like the maze sensors.
 *
 * Output type is "GoalCount", NOT "Number" (see GOAL_COUNT above): it may be
 * compared ONLY against ⚽ goals to win, and can never be dropped into a loop
 * count / score verb / arithmetic — so the compare can't be bypassed and its
 * threshold can't be hardcoded.
 */
Blockly.Blocks["football_score"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⚽  score");
    this.setOutput(true, GOAL_COUNT);
    this.setColour(COLOR_SCORE);
    this.setTooltip("The number on the scoreboard right now. Compare it to decide when you've won!");
  },
};
javascriptGenerator.forBlock["football_score"] = function () {
  // Order.ATOMIC (1) — a self-contained awaited call, safe as any operand.
  return [`(await rt.score())`, 1];
};

/**
 * ⚽ goals to win — the GAFFER'S CALL reporter (used in `winMode: "claim"` steps).
 * Returns the HIDDEN winning target for this match — a number that changes every
 * game — so the kid can't hardcode "win at 5": they must READ it and COMPARE
 * (`if (⚽ score >= ⚽ goals to win) → 🏆 win`). Modelled on `football_score` (an
 * async reporter backed by a stage handler). The scoreboard shows the target as
 * `?`, so this block is the only way to know it.
 *
 * Output type is "GoalCount", NOT "Number" (see GOAL_COUNT above) — the crux of
 * the claim-step forcing. Because it is not a Number it CANNOT be plugged into a
 * `repeat` loop count, so the "read the target into the loop count and score
 * exactly that many goals" cheat (which the pitchSim runtime gate is blind to —
 * it is call-sequence-identical to a guarded win) is unbuildable. Its ONLY
 * compatible destination is a `logic_compare` operand opposite ⚽ score, which
 * forces the conditional. See pitchSim.ts header for the full argument.
 */
Blockly.Blocks["football_goals_to_win"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⚽  goals to win");
    this.setOutput(true, GOAL_COUNT);
    this.setColour(COLOR_SCORE);
    this.setTooltip("The number of goals the gaffer wants THIS match. It changes every game — read it and compare!");
  },
};
javascriptGenerator.forBlock["football_goals_to_win"] = function () {
  // Order.ATOMIC (1) — a self-contained awaited call, safe as any operand.
  return [`(await rt.goalsToWin())`, 1];
};

/**
 * 🏆 win the match — the "claim the win" action (used only in `winMode: "claim"`
 * steps). It ENDS the match ONLY if the score has actually reached the HIDDEN
 * target; a claim at any other score (too early OR overshoot) is "celebrating at
 * the wrong moment" — it does not win and spoils forcing. That rejects an
 * unconditional / mis-guarded win at runtime; combined with the "GoalCount" block
 * type (which makes the guarded compare the only way to stop on the hidden target)
 * it forces `if (⚽ score ≥ ⚽ goals to win) → 🏆 win`. Modelled on
 * `football_change_score` (a statement block that emits an awaited rt call).
 */
Blockly.Blocks["football_win"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🏆  win the match");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SCORE);
    this.setTooltip("Blow the final whistle and win — but ONLY on the gaffer's exact goal! Guard it with an if that reads ⚽ goals to win.");
  },
};
javascriptGenerator.forBlock["football_win"] = function () {
  return `await rt.win();\n`;
};

export {}; // side-effect module (registers blocks + generators on import)
