/**
 * Shootout blocks for the G3-5 "shootout" stage ("World Cup: Penalty Shootout")
 * — the aim/power VARIABLE verbs + the shoot action + read-only reporters.
 *
 * The variable lifecycle the lesson teaches:
 *   • shootout_set_aim    — "🎯 set aim to [left/centre/right]" → rt.setAim(dir)   (SET a choice box)
 *   • shootout_set_power  — "💪 set power to [N]"               → rt.setPower(N)    (SET a number box)
 *   • shootout_change_power — "💪 change power by [N]"          → rt.changePower(N) (CHANGE a number box)
 *   • shootout_shoot      — "⚽ shoot!"                          → rt.shoot()
 * Reporters (defined for P2/P3, NOT surfaced in any P1 toolbox):
 *   • shootout_my_score / _rival_score / _round / _saves / _power
 * The reporters share the bespoke "GoalCount" output type (NOT "Number"), reused
 * verbatim from blocks-football.ts — so a reporter can never feed a loop count or
 * a power input (see GOAL_COUNT below). There is deliberately NO set-myScore block
 * (the structural anti-cheat: myScore is sim-owned, only a genuine goal raises it).
 *
 * The generators emit awaited `rt` calls the worker dispatches to ShootoutStage's
 * handlers, which drive the sim + scoreboard.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator, Order } from "blockly/javascript";

// The worker wraps generated code in new Function("rt","registerTap",
// "registerWhen","setVar", ...) — a kid variable with one of those names
// would emit `var rt;` and shadow the runtime, killing the whole program.
// Reserving them makes Blockly rename such variables (rt → rt2) at gentime.
javascriptGenerator.addReservedWords("rt,registerTap,registerWhen,setVar");

const COLOR_SHOOT = "#2f9e44"; // pitch green (PitchStage COLOR)

/**
 * The output type shared by every shootout reporter. Deliberately NOT "Number"
 * (see blocks-football.ts GOAL_COUNT for the full argument): Blockly's connection
 * checker rejects an output whose `check` doesn't intersect the target input's, so
 * a "GoalCount" reporter PHYSICALLY cannot plug into `controls_repeat_ext`'s TIMES
 * (`Number`) or the power `NUM` inputs (`Number`) — while `logic_compare` still
 * lets two "GoalCount" operands (e.g. my score vs rival score) agree. Zero-cost P3
 * forward-compat for the read/compare Final. */
const GOAL_COUNT = "GoalCount";

// ── SET a choice box (aim) ──────────────────────────────────────────────────
Blockly.Blocks["shootout_set_aim"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🎯  set aim to")
      .appendField(
        new Blockly.FieldDropdown([
          ["◀ left", "left"],
          ["⏺ centre", "centre"],
          ["right ▶", "right"],
        ]),
        "AIM",
      );
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Aim your kick to a side. The keeper can't guard every lane!");
  },
};
javascriptGenerator.forBlock["shootout_set_aim"] = function (block) {
  const dir = block.getFieldValue("AIM") || "centre";
  return `await rt.setAim("${dir}");\n`;
};

// ── SET a number box (power) ────────────────────────────────────────────────
// A DROPDOWN of the 5 real levels (not a free number input): every choice is a
// legal kick, nothing to typo, and "power" reads as one of five meter bars the
// kid can SEE — the box still holds a number, the lesson is unchanged.
Blockly.Blocks["shootout_set_power"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("💪  set power to")
      .appendField(
        new Blockly.FieldDropdown([
          ["1", "1"],
          ["2", "2"],
          ["3", "3"],
          ["4", "4"],
          ["5", "5"],
        ]),
        "POWER",
      );
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Set how hard you kick (1-5). Too soft is caught, too hard flies over!");
  },
};
javascriptGenerator.forBlock["shootout_set_power"] = function (block) {
  const n = Number(block.getFieldValue("POWER") ?? 0) || 0;
  return `await rt.setPower(${n});\n`;
};

// ── CHANGE a number box (power) ─────────────────────────────────────────────
Blockly.Blocks["shootout_change_power"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("NUM").setCheck("Number").appendField("💪  change power by");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Add to your power. The variable remembers. Nudge it up before the next kick!");
  },
};
javascriptGenerator.forBlock["shootout_change_power"] = function (block) {
  const n = javascriptGenerator.valueToCode(block, "NUM", Order.NONE) || "0";
  return `await rt.changePower(${n});\n`;
};

// ── (C2) TRUE student-created variables ─────────────────────────────────────
// The kid clicks "make a variable", NAMES it, and uses Blockly's real
// `variables_set`. Two pieces make that drive the sim:
//
//  1. `shootout_aim_value` — a kid-proof VALUE block for the aim variable: a
//     choice box (left/centre/right) that plugs into `set [aim] to …`, so a
//     G3-5 kid never types a string. Emits a plain string literal.
//  2. A GLOBAL `variables_set` generator override that keeps Blockly's default
//     JS assignment byte-for-byte (`x = value;`) and ALSO mirrors the write to
//     the runtime via `setVar(displayName, x)` (a scope function injected by
//     worker-runtime, exactly like registerWhen). On a shootout stage the
//     write is routed onto power/aim per the task's `variableSlots`
//     (shootoutSim.routeShootoutVar); on every other stage the RPC no-ops, so
//     variables behave exactly as stock Blockly everywhere else.
//
// BACKWARD COMPATIBLE by construction: the fixed-field verbs above stay
// defined and generated, so an old saved workspace (perTaskRetain restores
// them) still runs unchanged. Additive only.
Blockly.Blocks["shootout_aim_value"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField(
        new Blockly.FieldDropdown([
          ["◀ left", "left"],
          ["⏺ centre", "centre"],
          ["right ▶", "right"],
        ]),
        "AIM",
      );
    this.setOutput(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("A side for your aim variable: left, centre or right.");
  },
};
javascriptGenerator.forBlock["shootout_aim_value"] = function (block) {
  const dir = block.getFieldValue("AIM") || "centre";
  return [JSON.stringify(dir), 1 /* Order.ATOMIC */];
};

// Mirrors Blockly's stock variables_set generator (assignment via the nameDB
// JS name, valueToCode with Order.ASSIGNMENT, "0" fallback) + the setVar echo.
javascriptGenerator.forBlock["variables_set"] = function (block, generator) {
  const value = generator.valueToCode(block, "VALUE", Order.ASSIGNMENT) || "0";
  const varId = block.getFieldValue("VAR");
  const jsName = generator.getVariableName(varId);
  const model = block.workspace.getVariableMap().getVariableById(varId);
  const display = model ? model.getName() : jsName;
  return `${jsName} = ${value};\nawait setVar(${JSON.stringify(display)}, ${jsName});\n`;
};

// ── The action ──────────────────────────────────────────────────────────────
Blockly.Blocks["shootout_shoot"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⚽  shoot!");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Take the penalty using your current aim and power.");
  },
};
javascriptGenerator.forBlock["shootout_shoot"] = function () {
  return `await rt.shoot();\n`;
};

// ── The Final's claim (the compare payoff) ──────────────────────────────────
// "🏆 lift the cup!" — wins ONLY if my score > rival score (sim-checked). Lives
// inside the child's `if my score > rival score` so the COMPARE is the winning
// move; requireBlockType forces logic_compare + this block statically.
Blockly.Blocks["shootout_lift_cup"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🏆  lift the cup!");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_SHOOT);
    this.setTooltip("Claim the trophy! It only counts if your score beats the rival's.");
  },
};
javascriptGenerator.forBlock["shootout_lift_cup"] = function () {
  return `await rt.liftCup();\n`;
};

// ── Read-only reporters (GoalCount) — defined for P2/P3, not surfaced in P1 ──
function reporter(opcode: string, label: string, verb: string, tooltip: string) {
  Blockly.Blocks[opcode] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(label);
      this.setOutput(true, GOAL_COUNT);
      this.setColour(COLOR_SHOOT);
      this.setTooltip(tooltip);
    },
  };
  javascriptGenerator.forBlock[opcode] = function () {
    // Order.ATOMIC (1) — a self-contained awaited call, safe as any operand.
    return [`(await rt.${verb}())`, 1];
  };
}

reporter("shootout_my_score", "⚽  my score", "myScore", "How many penalties you have scored.");
reporter("shootout_rival_score", "🧤  rival score", "rivalScore", "How many penalties the rival has scored.");
reporter("shootout_round", "🔢  round", "round", "Which kick you are on.");
reporter("shootout_saves", "🧤  saves", "saves", "How many of your shots the keeper has stopped.");
reporter("shootout_power", "💪  power", "power", "Your current power.");

export {}; // side-effect module (registers blocks + generators on import)
