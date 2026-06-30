/**
 * Movement blocks for grid-based projects (MazeStage).
 *
 * Four cardinal-direction blocks — UP / DOWN / LEFT / RIGHT — that emit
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
 * 🦘 TINY-WORLD VERBS — jump (leap forward over a gap/twig) and call (call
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
    this.setTooltip("Call out — Pib calls back!");
  },
};
javascriptGenerator.forBlock["tiny_call"] = function () {
  return `await rt.call();\n`;
};

/* ─────────────────────────────────────────────────────────────────────────
 * 🚦 DECISIONS — sensor block that asks the stage "is the path clear in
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
    1, // Order.ATOMIC — safe for use anywhere
  ];
};
