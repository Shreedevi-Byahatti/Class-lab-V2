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
