/**
 * Workshop blocks — used by WorkshopStage steps (Robo's rocket-building).
 *
 * One block today: `workshop_paint_part`. Single-block macro that:
 *   1. Takes a kid-typed PROMPT string ("a tiger with sunglasses")
 *   2. Takes a SLOT dropdown (nose / body / fins / window / decal)
 *   3. Emits `await rt.paintPart("<slot>", <prompt>);`
 *   4. The worker generates an AI sticker for the prompt and the
 *      WorkshopStage attaches it to the named rocket slot.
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
  ["🚀 rocket", "rocket"],
  ["🔺 nose",   "nose"],
  ["🚀 body",   "body"],
  ["🪽 fins",   "fins"],
  ["👀 window", "window"],
  ["⭐ decal",  "decal"],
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
  const slot = block.getFieldValue("SLOT") || "decal";
  const prompt = javascriptGenerator.valueToCode(block, "PROMPT", Order.NONE) || '"a colorful sticker"';
  return `await rt.paintPart(${JSON.stringify(slot)}, ${prompt});\n`;
};

/**
 * `workshop_paint_rocket` — the ONE block the rocket-paint step uses.
 *
 * Three typed-in fields (NOSE / BODY / FINS) describe the three parts of a
 * single rocket. The kid fills all three, then the three little phrases are
 * stitched into ONE prompt sentence and sent as ONE AI image request →
 * ONE rocket sticker showing all three features → ONE credit.
 *
 * Why fields-on-the-block (not value inputs): the three parts of a rocket are
 * a fixed, known set. Three FieldTextInputs read like a fill-in-the-blanks
 * worksheet ("nose: ___, body: ___, fins: ___"), which is exactly the mental
 * model we want — one rocket, three describable parts — with zero block
 * nesting. The AppLabPanel reads these fields directly to validate "all 3
 * filled" before Play.
 */
Blockly.Blocks["workshop_paint_rocket"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput().appendField("🚀  paint my rocket");
    this.appendDummyInput()
      .appendField("nose like")
      .appendField(new Blockly.FieldTextInput(""), "NOSE");
    this.appendDummyInput()
      .appendField("body like")
      .appendField(new Blockly.FieldTextInput(""), "BODY");
    this.appendDummyInput()
      .appendField("fins like")
      .appendField(new Blockly.FieldTextInput(""), "FINS");
    this.setInputsInline(false);
    this.setPreviousStatement(true, null);
    this.setNextStatement(true, null);
    this.setColour(COLOR_WORKSHOP);
    this.setTooltip(
      "Type what the nose, body, and fins look like. AI paints them all as ONE rocket.",
    );
  },
};
javascriptGenerator.forBlock["workshop_paint_rocket"] = function (block) {
  const nose = block.getFieldValue("NOSE") || "";
  const body = block.getFieldValue("BODY") || "";
  const fins = block.getFieldValue("FINS") || "";
  return `await rt.paintRocket(${JSON.stringify(nose)}, ${JSON.stringify(body)}, ${JSON.stringify(fins)});\n`;
};
