/**
 * Workshop blocks — used by WorkshopStage steps (Robo's rocket-building).
 *
 * One block: `workshop_paint_part`.
 *   1. Takes a kid-typed PROMPT string ("a tiger with sunglasses")
 *   2. Takes a SLOT dropdown (nose / body / fins)
 *   3. Emits `await rt.paintPart("<slot>", <prompt>);`
 *
 * The kid drags THREE of these — one for the nose, one for the body, one for
 * the fins — and types a short description into each. That keeps the
 * composing-a-program feel (three parts → three blocks). The three prompts
 * are NOT generated separately, though: the worker BUFFERS all three
 * paintPart calls and, when the program finishes, stitches them into ONE
 * combined prompt → ONE AI image → ONE credit (see worker.ts done handler).
 * So three blocks of input, one rocket out, one charge.
 *
 * Why single-block macro vs Lego-style compose: K-2 kids struggle with
 * nesting two value blocks (generateSticker → setSlot). One block, one
 * gesture, big visible result. Same design philosophy as Magic Pet's
 * `gameui_win_prize` macro.
 */

import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";
import { Order } from "blockly/javascript";

const COLOR_WORKSHOP = "#22D3EE"; // cyan — matches WorkshopStage accent

const SLOT_DROPDOWN: [string, string][] = [
  ["🔺 nose", "nose"],
  ["🚀 body", "body"],
  ["🪽 fins", "fins"],
];

Blockly.Blocks["workshop_paint_part"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🎨  paint the")
      .appendField(new Blockly.FieldDropdown(SLOT_DROPDOWN), "SLOT");
    this.appendValueInput("PROMPT")
      .setCheck("String")
      .appendField("like");
    // External (not-inline) inputs put the "like [____]" on its own row, so
    // the block stays NARROW even when the kid types a long prompt. Inline
    // made the block grow far off the right edge — opening its dropdown then
    // scrolled the whole canvas to bring the block into view, which read as
    // a jarring "shift right" every time you touched the dropdown.
    this.setInputsInline(false);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_WORKSHOP);
    this.setTooltip(
      "AI draws your prompt and sticks it to that part of the rocket.",
    );
  },
};
javascriptGenerator.forBlock["workshop_paint_part"] = function (block) {
  const slot = block.getFieldValue("SLOT") || "nose";
  const prompt = javascriptGenerator.valueToCode(block, "PROMPT", Order.NONE) || '"a colorful sticker"';
  return `await rt.paintPart(${JSON.stringify(slot)}, ${prompt});\n`;
};
