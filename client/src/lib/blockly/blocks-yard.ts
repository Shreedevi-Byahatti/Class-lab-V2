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

export const YARD_COLOURS = { ask: "#4EA1FF", put: "#9966FF", keep: "#FF6680", teach: "#7C3AED", fooled: "#FFAB19", tally: "#17A58E" } as const;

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

// Lesson 4: the event and the pocket
yardBlock("yard_keep", "❗ put it in the ! pocket", YARD_COLOURS.keep, "The drawing in the TV goes into the ! pocket, instead of a row.", "yardKeep");
/** 😮 when it's fooled: an event hat. It runs right after a 🤖 ask whose answer is not the name you gave that drawing. */
Blockly.Blocks["yard_when_fooled"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("😮 when it's fooled");
    this.appendStatementInput("DO");
    this.setColour(YARD_COLOURS.fooled);
    this.setTooltip("These blocks run when the picture AI's answer is not what you drew.");
  },
};
javascriptGenerator.forBlock["yard_when_fooled"] = function (block) {
  const body = javascriptGenerator.statementToCode(block, "DO");
  return `registerWhen("yard:fooled", async () => {\n${body}});\n`;
};

// Lesson 5: the same test block is used twice (the first is BEFORE, the second AFTER), so the ORDER is the lesson
yardBlock("yard_test_all", "🧪 test my drawings", YARD_COLOURS.ask, "Ask your picture AI about every drawing in the tray, and put each in its row.", "yardTestAll");
yardBlock("yard_teach", "📚 Teach", YARD_COLOURS.teach, "Teach your picture AI one more example.", "yardTeach");

// Lesson 6: the tally. It marks the drawing that was just put with a ✓ (the picture AI's answer is its true name) or a ✗.
yardBlock("yard_tally", "📊 tally it ✓ or ✗", YARD_COLOURS.tally, "Mark the drawing you just put: ✓ when the picture AI got its name right, ✗ when it did not.", "yardTally");

export {}; // side-effect module (registers blocks + generators on import)
