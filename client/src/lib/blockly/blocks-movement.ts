/**
 * Movement blocks for grid-based projects (MazeStage).
 *
 * Four cardinal-direction blocks, UP / DOWN / LEFT / RIGHT, that emit
 * `await rt.move("<dir>")` and are picked up by the worker's `case "move"`
 * dispatch, which forwards to the active stage's `move(direction)` handler.
 *
 * Why absolute directions (not relative forward/turn): for UKG / G1 / G2
 * the cognitive cost of mentally rotating into the robot's reference frame
 * is real and developmentally late. "Up" just means up. Code.org's Hour of
 * Code uses relative for older kids; we strip that prerequisite here.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";

const COLOR_MOVE = "#4EA1FF"; // friendly blue, distinct from the Magic Pet palette

type Direction = "up" | "down" | "left" | "right";

const DIRS: { dir: Direction; opcode: string; label: string; emoji: string }[] = [
  { dir: "up",    opcode: "movement_up",    label: "Move up",    emoji: "⬆️" },
  { dir: "down",  opcode: "movement_down",  label: "Move down",  emoji: "⬇️" },
  { dir: "left",  opcode: "movement_left",  label: "Move left",  emoji: "⬅️" },
  { dir: "right", opcode: "movement_right", label: "Move right", emoji: "➡️" },
];

for (const { dir, opcode, label, emoji } of DIRS) {
  Blockly.Blocks[opcode] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(`${emoji}  ${label}`);
      this.setPreviousStatement(true, null);
      this.setNextStatement(true, null);
      this.setColour(COLOR_MOVE);
      this.setTooltip(`Move one tile ${dir}.`);
    },
  };
  javascriptGenerator.forBlock[opcode] = function () {
    return `await rt.move(${JSON.stringify(dir)});\n`;
  };
}

/* ─────────────────────────────────────────────────────────────────────────
 * 🦘 TINY-WORLD VERBS, jump (leap forward over a gap/twig) and call (call
 * for Pib). Emit `await rt.jump()` / `await rt.call()`, handled by the
 * stage's jump()/call(). Stages without them no-op safely.
 * ───────────────────────────────────────────────────────────────────── */

Blockly.Blocks["movement_jump"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("⤴️  Jump over");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#9b6bff");
    this.setTooltip("Leap forward over a gap or a twig.");
  },
};
javascriptGenerator.forBlock["movement_jump"] = function () {
  return `await rt.jump();\n`;
};

Blockly.Blocks["tiny_call"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("📣  Call for Pib");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#ff9f43");
    this.setTooltip("Call out, Pib calls back!");
  },
};
javascriptGenerator.forBlock["tiny_call"] = function () {
  return `await rt.call();\n`;
};

/* ─────────────────────────────────────────────────────────────────────────
 * 🚦 DECISIONS, sensor block that asks the stage "is the path clear in
 * direction X?" Returns true/false. Pairs with Blockly's stdlib
 * controls_if for "if path clear then …" branches.
 * ───────────────────────────────────────────────────────────────────── */

const COLOR_DECISIONS = "#FF6680";

const PATH_DIRS: [string, string][] = [
  ["up",    "up"],
  ["right", "right"],
  ["down",  "down"],
  ["left",  "left"],
];

Blockly.Blocks["sensor_path_clear"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🚦  path clear")
      .appendField(new Blockly.FieldDropdown(PATH_DIRS), "DIR");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True if the next tile in that direction is empty (no wall, no edge).");
  },
};
javascriptGenerator.forBlock["sensor_path_clear"] = function (block) {
  const dir = block.getFieldValue("DIR") || "up";
  return [
    `(await rt.pathClear(${JSON.stringify(dir)}))`,
    1, // Order.ATOMIC, safe for use anywhere
  ];
};

/* ─────────────────────────────────────────────────────────────────────────
 * 🐈 STEALTH, the L5 "sneak past the cat" primitives. `sensor_cat_looking`
 * asks the stage "is the guard cat looking right now?" (true/false) so the
 * kid can branch: `if cat looking → hold still, else → move`. `tiny_wait` (the
 * "hold still" action) FREEZES for one beat and does not move, so the child
 * must `move` on the safe beats; the `keep going` loop repeats the check every
 * step (a fixed count can't map to the random gaze).
 * ───────────────────────────────────────────────────────────────────── */

Blockly.Blocks["sensor_cat_looking"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👀  cat is looking");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True while the cat's eyes are open. Moving now gets you caught!");
  },
};
javascriptGenerator.forBlock["sensor_cat_looking"] = function () {
  return [`(await rt.catLooking())`, 1 /* Order.ATOMIC */];
};

// L8 "The Great Stairs" re-skins the L5 cat as a garden owl, so it needs its own
// SENSOR labelled "owl" (not "cat"). Same runtime as sensor_cat_looking, the
// stage's gaze sensor is guard-generic, so this reuses rt.catLooking() and adds
// no stage/worker change. Kept separate from sensor_cat_looking so L5 is untouched.
Blockly.Blocks["sensor_owl_looking"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👀  owl is looking");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True while the owl's eyes are open. Moving now gets you caught!");
  },
};
javascriptGenerator.forBlock["sensor_owl_looking"] = function () {
  return [`(await rt.catLooking())`, 1 /* Order.ATOMIC */];
};

// L10 "Home at Last" reskins the gaze guard as a party spotlight / twinkle light,
// so it needs its own SENSOR labelled "light" (not "owl"). Same runtime as
// sensor_cat/owl_looking (the guard-generic gaze), so no stage/worker change.
// Kept separate so L5/L8 are untouched.
Blockly.Blocks["sensor_light_on"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("💡  the light is on");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True while the party light is on. Move now and you break the freeze!");
  },
};
javascriptGenerator.forBlock["sensor_light_on"] = function () {
  return [`(await rt.catLooking())`, 1 /* Order.ATOMIC */];
};

// L10 "Set Every Place" (STRUCTURED plates, CapstoneStage). Unlike the gaze
// sensors above (a random guard), THIS reads a FIXED, deterministic fact about
// the table: is the CURRENT spot already taken? The child's if/else uses it to
// branch, `if the spot is taken → skip it, else → set a plate`. Deterministic
// so the branching is genuine and the puzzle is verifiable (capstone-check.mjs).
Blockly.Blocks["sensor_spot_taken"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("👀  the spot is taken");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True if this spot on the table already has something. Skip it, do not set a plate there!");
  },
};
javascriptGenerator.forBlock["sensor_spot_taken"] = function () {
  return [`(await rt.spotTaken())`, 1 /* Order.ATOMIC */];
};

Blockly.Blocks["tiny_wait"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🙈  hold still");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_MOVE);
    this.setTooltip("Freeze, stay right where you are, safe while the cat watches. You won't move, so MOVE on the safe steps!");
  },
};
javascriptGenerator.forBlock["tiny_wait"] = function () {
  return `await rt.wait();\n`;
};

// 🎵 board is creaky?, true if the next tile ahead squeaks. Step on it and the
// cat wakes (caught); the answer lets the kid branch `if creaky → hop, else → move`.
Blockly.Blocks["sensor_board_creaky"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🎵  board is creaky");
    this.setOutput(true, "Boolean");
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("True if the next board creaks. Step on it and the cat wakes, hop over it!");
  },
};
javascriptGenerator.forBlock["sensor_board_creaky"] = function () {
  return [`(await rt.boardCreaky())`, 1 /* Order.ATOMIC */];
};

// 🔁 keep going, loop the decision until Tiny reaches Pib. The random cat means
// you can't pre-count turns, so instead of "repeat N" the kid says "keep going"
// and Tiny stops the instant he arrives. Bounded (the worker halts on the goal;
// a program that never advances safely ends instead of looping forever).
Blockly.Blocks["tiny_keep_going"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🔁  keep going");
    this.appendStatementInput("DO");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour("#0FBD8C");
    this.setTooltip("Keep doing this, checking every step, until Tiny reaches Pib.");
  },
};
javascriptGenerator.forBlock["tiny_keep_going"] = function (block) {
  const body = javascriptGenerator.statementToCode(block, "DO");
  return "for (let __kg = 0; __kg < 50; __kg++) {\n" + body + "}\n";
};

/* ─────────────────────────────────────────────────────────────────────────
 * ✏️ ARTIST, the L3 "draw with a loop" primitives (TurtleStage). A pen that
 * moves forward drawing a line, plus a turn. `repeat 4 [draw forward, turn a
 * corner]` makes a square; `repeat 8 [draw forward, turn a little]` makes a
 * sun. The loop is what turns a few blocks into a whole shape, code.org's
 * Artist model, re-themed as Tiny's glowing brush (the L1 signal brush,
 * returning to light the dark way to Pib).
 * ───────────────────────────────────────────────────────────────────── */

const COLOR_DRAW = "#9B6DFF"; // artist purple

Blockly.Blocks["pen_forward"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("✏️  draw forward");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_DRAW);
    this.setTooltip("Draw a line one step forward.");
  },
};
javascriptGenerator.forBlock["pen_forward"] = function () {
  return `await rt.forward();\n`;
};

// A turn with a kid-friendly angle picker: "a little" (45°) for suns/stars,
// "a corner" (90°) for squares, "a lot" (120°) for triangles.
const TURN_ANGLES: [string, string][] = [
  ["a little ↪", "45"],
  ["a corner ↪", "90"],
  ["a lot ↪", "120"],
];

Blockly.Blocks["pen_turn"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("↪️  turn")
      .appendField(new Blockly.FieldDropdown(TURN_ANGLES), "ANGLE");
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_DRAW);
    this.setTooltip("Turn the brush. A little makes round shapes; a corner makes squares.");
  },
};
javascriptGenerator.forBlock["pen_turn"] = function (block) {
  const deg = block.getFieldValue("ANGLE") || "90";
  return `await rt.turn(${JSON.stringify(deg)});\n`;
};
