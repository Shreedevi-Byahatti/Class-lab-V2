/**
 * Archery blocks for the G5-6 "archery" stage ("Hawkeye: The Origin").
 *
 * The 5-concept ladder the lesson teaches, each block emitting an awaited `rt`
 * call the worker dispatches to ArcheryStage's handlers:
 *   - MOTION       archery_glide      "glide the arrow to x [ ] y [ ]" -> rt.glideArrow(x,y)
 *                  archery_nudge      "nudge aim [up/down/left/right]"  -> rt.nudgeAim(dir)
 *   - VARIABLES    archery_add_score  "add [N] to score"               -> rt.addScore(N)   (the score box)
 *   - EVENTS       archery_when_space "when [space] pressed" (hat)      -> registers a handler the stage fires
 *                  archery_shoot      "shoot the arrow!"               -> rt.shoot()       (scores current aim)
 *   - CONDITIONALS archery_touching   "arrow on [gold/red/blue/black]?" -> rt.touching(color)  (boolean sensor)
 *   - BROADCAST    archery_broadcast  "signal [message]"               -> rt.broadcastArchery(msg)
 *                  archery_when_get   "when I get [message]" (hat)      -> registers a handler
 *                  archery_light_rooftops "light the rooftops!"        -> rt.lightRooftops() (the receiver payoff)
 *
 * There is deliberately NO set-score block: score is stage-owned (only a real
 * scoring hit via add_score raises it), the same structural anti-cheat shootout
 * uses for myScore.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator, Order } from "blockly/javascript";

const COLOR_MOVE = "#7c3aed"; // motion (mauve)
const COLOR_VAR = "#ff922b"; // variables (orange)
const COLOR_EVENT = "#f6c445"; // events (gold)
const COLOR_SENSE = "#22a6b3"; // sensing/conditionals (teal)
const COLOR_CAST = "#e64980"; // broadcast (pink)
const COLOR_NUM = "#0ca678"; // numbers / pick random (green)

/** Ring sensor output type — deliberately Boolean so it plugs into `if`. */

// ── MOTION: glide the reticle to coordinates ────────────────────────────────
Blockly.Blocks["archery_glide"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("glide the arrow to");
    this.appendValueInput("X").setCheck("Number").appendField("x");
    this.appendValueInput("Y").setCheck("Number").appendField("y");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_MOVE);
    this.setTooltip("Steer the aim to a spot. (0, 0) is the bullseye, dead centre!");
  },
};
javascriptGenerator.forBlock["archery_glide"] = function (block) {
  const x = javascriptGenerator.valueToCode(block, "X", Order.NONE) || "0";
  const y = javascriptGenerator.valueToCode(block, "Y", Order.NONE) || "0";
  return `await rt.glideArrow(${x}, ${y});\n`;
};

// ── MOTION: nudge the aim one step in a direction ───────────────────────────
Blockly.Blocks["archery_nudge"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("nudge aim")
      .appendField(
        new Blockly.FieldDropdown([
          ["up", "up"],
          ["down", "down"],
          ["left", "left"],
          ["right", "right"],
        ]),
        "DIR",
      );
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_MOVE);
    this.setTooltip("Move the aim a little in one direction. Line it up on the gold!");
  },
};
javascriptGenerator.forBlock["archery_nudge"] = function (block) {
  const dir = block.getFieldValue("DIR") || "up";
  return `await rt.nudgeAim("${dir}");\n`;
};

// ── NUMBERS: pick a random number (why the aim jumps around in the dark) ──────
// A Number reporter that plugs into glide's x/y. Math.random runs in the worker's
// generated JS (available in a Web Worker), so it needs NO stage RPC.
Blockly.Blocks["archery_pick_random"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("MIN").setCheck("Number").appendField("pick random");
    this.appendValueInput("MAX").setCheck("Number").appendField("to");
    this.setInputsInline(true);
    this.setOutput(true, "Number");
    this.setColour(COLOR_NUM);
    this.setTooltip("A different number every time, between the two you pick. This is how the aim jumps around in the dark!");
  },
};
javascriptGenerator.forBlock["archery_pick_random"] = function (block) {
  const lo = javascriptGenerator.valueToCode(block, "MIN", Order.NONE) || "0";
  const hi = javascriptGenerator.valueToCode(block, "MAX", Order.NONE) || "0";
  return [`(Math.floor(Math.random() * (((${hi}) - (${lo})) + 1)) + (${lo}))`, Order.ATOMIC];
};

// ── VARIABLES: add to the score box ─────────────────────────────────────────
Blockly.Blocks["archery_add_score"] = {
  init(this: Blockly.Block) {
    this.appendValueInput("N").setCheck("Number").appendField("add");
    this.appendDummyInput().appendField("to score");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_VAR);
    this.setTooltip("Your score is a box that remembers a number. Add points to it after a hit!");
  },
};
javascriptGenerator.forBlock["archery_add_score"] = function (block) {
  const n = javascriptGenerator.valueToCode(block, "N", Order.NONE) || "0";
  return `await rt.addScore(${n});\n`;
};

// ── EVENTS: when SPACE pressed (hat) ────────────────────────────────────────
Blockly.Blocks["archery_when_space"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("when")
      .appendField(
        new Blockly.FieldDropdown([["space", "space"]]),
        "KEY",
      )
      .appendField("pressed");
    this.appendStatementInput("DO");
    this.setColour(COLOR_EVENT);
    this.setTooltip("The blocks under here run the moment SPACE is pressed. Timing is everything!");
  },
};
javascriptGenerator.forBlock["archery_when_space"] = function (block) {
  // registerWhen keys the SPACE hat under "key:space"; the stage fires it on keydown.
  const body = javascriptGenerator.statementToCode(block, "DO");
  return `registerWhen("key:space", async () => {\n${body}});\n`;
};

// ── EVENTS: shoot the arrow (score the current aim) ─────────────────────────
Blockly.Blocks["archery_shoot"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("shoot the arrow!");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_EVENT);
    this.setTooltip("Fire! The arrow lands wherever the aim is right now.");
  },
};
javascriptGenerator.forBlock["archery_shoot"] = function () {
  return `await rt.shoot();\n`;
};

// ── EVENTS: the round driver (keeps the show going for N shots) ─────────────
Blockly.Blocks["archery_take_shots"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("take")
      .appendField(
        new Blockly.FieldDropdown([
          ["1", "1"],
          ["3", "3"],
          ["5", "5"],
        ]),
        "N",
      )
      .appendField("shots");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_EVENT);
    this.setTooltip("Start the round. Aim, then press SPACE or tap SHOOT to fire each arrow!");
  },
};
javascriptGenerator.forBlock["archery_take_shots"] = function (block) {
  const n = Number(block.getFieldValue("N") ?? 1) || 1;
  return `await rt.aimRound(${n});\n`;
};

// ── CONDITIONALS: ring sensor (Boolean) ─────────────────────────────────────
Blockly.Blocks["archery_touching"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("arrow on")
      .appendField(
        new Blockly.FieldDropdown([
          ["gold", "gold"],
          ["red", "red"],
          ["blue", "blue"],
          ["black", "black"],
        ]),
        "RING",
      )
      .appendField("?");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_SENSE);
    this.setTooltip("True if the arrow is on that ring. Read the target: gold is worth most!");
  },
};
javascriptGenerator.forBlock["archery_touching"] = function (block) {
  const ring = block.getFieldValue("RING") || "gold";
  return [`(await rt.touching("${ring}"))`, Order.ATOMIC];
};

// ── BROADCAST: signal a message ─────────────────────────────────────────────
Blockly.Blocks["archery_broadcast"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("signal")
      .appendField(
        new Blockly.FieldDropdown([
          ["hit!", "hit"],
          ["new arrow", "new-arrow"],
        ]),
        "MSG",
      );
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_CAST);
    this.setTooltip("Send a signal. Every 'when I get' block waiting on it springs to life!");
  },
};
javascriptGenerator.forBlock["archery_broadcast"] = function (block) {
  const msg = block.getFieldValue("MSG") || "hit";
  // broadcastArchery pops the mascot on stage AND fires the `when I get` hats.
  return `await rt.broadcastArchery("${msg}");\n`;
};

// ── BROADCAST: light the rooftops (the receiver's visible payoff) ───────────
// A lightweight action meant to live INSIDE `when I get`: the stage sweeps the
// skyline beacons alight, so one broadcast visibly reaches many receivers.
Blockly.Blocks["archery_light_rooftops"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("light the rooftops!");
    this.setInputsInline(true);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_CAST);
    this.setTooltip("Light the skyline! Put this inside 'when I get' so the rooftops answer your signal.");
  },
};
javascriptGenerator.forBlock["archery_light_rooftops"] = function () {
  return `await rt.lightRooftops();\n`;
};

// ── BROADCAST: when I get [message] (hat) ───────────────────────────────────
Blockly.Blocks["archery_when_get"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("when I get")
      .appendField(
        new Blockly.FieldDropdown([
          ["hit!", "hit"],
          ["new arrow", "new-arrow"],
        ]),
        "MSG",
      );
    this.appendStatementInput("DO");
    this.setColour(COLOR_CAST);
    this.setTooltip("These blocks run when that signal is sent. This is how sprites talk to each other!");
  },
};
javascriptGenerator.forBlock["archery_when_get"] = function (block) {
  const msg = block.getFieldValue("MSG") || "hit";
  const body = javascriptGenerator.statementToCode(block, "DO");
  return `registerWhen("${msg}", async () => {\n${body}});\n`;
};

export {}; // side-effect module (registers blocks + generators on import)
