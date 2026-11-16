/**
 * Teach the Machine (Grades 1–2), the Sorting Yard's blocks (stages/YardStage.tsx, in the rail).
 *
 *     when green flag clicked          ← the standard hat (blocks.ts)
 *     repeat 3 times                   ← the standard loop (controls_repeat_ext), Lesson 3
 *       🤖 ask the picture AI           → await rt.yardAsk("<block id>")
 *       🧺 put it in its row            → await rt.yardPut("<block id>")
 *
 * No block pauses for the child: the program runs over drawings the child ALREADY made (the tray), and the rail
 * only watches. Each call carries its block's id so BlockLab can light the block that is running
 * (AppLabPanel: `workspace.highlightBlock`, for yard stages only).
 *
 * Later lessons add `yard_when_fooled`, `yard_keep`, `yard_test_all`, `yard_teach` (docs/ai-studio/g1-2/ttm-coding-yard.md).
 */
import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";

export const YARD_COLOURS = { ask: "#4EA1FF", put: "#9966FF" } as const;

function yardBlock(type: string, text: string, colour: string, tip: string, call: string) {
  Blockly.Blocks[type] = {
    init(this: Blockly.Block) {
      this.appendDummyInput().appendField(text);
      this.setPreviousStatement(true);
      this.setNextStatement(true);
      this.setColour(colour);
      this.setTooltip(tip);
    },
  };
  javascriptGenerator.forBlock[type] = (block: Blockly.Block) => `await rt.${call}(${JSON.stringify(block.id)});\n`;
}

yardBlock("yard_ask", "🤖 ask the picture AI", YARD_COLOURS.ask, "The next drawing goes into the TV. Your picture AI looks at it and answers.", "yardAsk");
yardBlock("yard_put", "🧺 put it in its row", YARD_COLOURS.put, "The drawing in the TV goes into the row of its answer.", "yardPut");

export {}; // side-effect module (registers blocks + generators on import)
