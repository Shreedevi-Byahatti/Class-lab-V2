/**
 * Football (soccer) blocks for the G3-5 "pitch" stage — the ⚽ Score verbs.
 *
 * Two blocks, modelled on `var_change_crumbs` + `looks_say_for_seconds` in
 * blocks.ts:
 *   • football_set_score    — "⚽ set score to [N]"  → await rt.setScore(N)
 *   • football_change_score — "⚽ change score by [N]" → await rt.changeScore(N)
 *
 * Each takes a Number value input (wired with a math_number shadow in the
 * toolbox). The generators emit the awaited rt calls the worker dispatches to
 * PitchStage's setScore / changeScore handlers, which drive the sim + scoreboard.
 *
 * This is the VARIABLE concept for the Bronze slice: `change score by 1` is
 * accumulation — the live scoreboard is the child-authored variable.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator, Order } from "blockly/javascript";

const COLOR_SCORE = "#f59f00"; // football amber, distinct from the maze palette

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

export {}; // side-effect module (registers blocks + generators on import)
