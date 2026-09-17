/**
 * Teach the Machine (Grades 1–2), Lessons 7–10 — the child's WHOLE
 * programming contract, three blocks:
 *
 *     when a checked drawing is [CIRCLE]      ← hat; fires on a CONFIRMED label
 *       open world [Ocean]
 *       play [fish swim]
 *
 * The hat compiles to `registerWhen("checked:<id>", …)` plus ONE shared
 * `await rt.awaitChecks()` driver that holds the program open while a guest
 * draws and a person checks (the archery `aimRound` shape). It sorts LAST in
 * runCode so both stacks' handlers exist before the driver waits. The model
 * never writes these blocks; Check My Code fires the same event without it.
 */
import * as Blockly from "blockly/core";
import { javascriptGenerator } from "blockly/javascript";
import { ACTION_ORDER, ACTIONS, WORLD_ORDER, WORLDS } from "./stages/worlds";

const COLOR_EVENT = "#FFAB19";
const COLOR_WORLD = "#4EA1FF";
const COLOR_PLAY = "#9966FF";

/** The lesson's two groups, set by AppLabPanel from the step's stageConfig
 *  (the same pattern as setShootoutVariableSlots). Dropdown options are a
 *  function, so a workspace re-render after the set picks them up. */
let doodleClasses: { id: string; label: string; emoji: string }[] = [
  { id: "circle", label: "circle", emoji: "⭕" },
  { id: "triangle", label: "triangle", emoji: "🔺" },
];
export function setDoodleClasses(classes?: { id: string; label: string; emoji: string }[]) {
  if (classes && classes.length >= 2) doodleClasses = classes;
}
const classOptions = (): [string, string][] => doodleClasses.map((c) => [`${c.emoji} ${c.label}`, c.id]);

Blockly.Blocks["doodle_when_checked"] = {
  init(this: Blockly.Block) {
    // Two ROWS, not one. On one row this hat renders 388px wide, and the
    // BlockLab column a Teach-the-Machine step leaves (the right rail holds the
    // bench) gives the workspace ~373px — the child's own first block could not
    // fit on screen at any scroll position, and the floating Play/Reset cluster
    // covered its dropdown. Stacked, it is ~230px and reads as two lines.
    this.appendDummyInput().appendField("✅ when a checked drawing is");
    this.appendDummyInput().appendField(new Blockly.FieldDropdown(classOptions), "LABEL");
    this.setInputsInline(false);
    this.appendStatementInput("DO");
    this.setColour(COLOR_EVENT);
    this.setTooltip("These blocks run when a PERSON has checked the drawing and said it is this group.");
  },
};
javascriptGenerator.forBlock["doodle_when_checked"] = function (block) {
  const label = block.getFieldValue("LABEL") || doodleClasses[0]?.id || "circle";
  const body = javascriptGenerator.statementToCode(block, "DO");
  // NOT awaited inline: an `await` here would block the NEXT hat's registerWhen
  // until the hold resolved, so stack B would never hear anything. The runtime
  // awaits the shared hold after the whole program body has run.
  return `registerWhen(${JSON.stringify(`checked:${label}`)}, async () => {\n${body}});\nrt.awaitChecks();\n`;
};

Blockly.Blocks["world_open"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🌍 open world")
      .appendField(new Blockly.FieldDropdown(WORLD_ORDER.map((w) => [`${WORLDS[w].emoji} ${WORLDS[w].label}`, w] as [string, string])), "WORLD");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour(COLOR_WORLD);
    this.setTooltip("Open one of the six worlds.");
  },
};
javascriptGenerator.forBlock["world_open"] = function (block) {
  const w = block.getFieldValue("WORLD") || "ocean";
  return `await rt.openWorld(${JSON.stringify(w)});\n`;
};

Blockly.Blocks["world_play"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🎬 play")
      .appendField(new Blockly.FieldDropdown(ACTION_ORDER.map((a) => [`${ACTIONS[a].emoji} ${ACTIONS[a].label}`, a] as [string, string])), "ACTION");
    this.setPreviousStatement(true);
    this.setNextStatement(true);
    this.setColour(COLOR_PLAY);
    this.setTooltip("Play a small action in the open world. Each world has two.");
  },
};
javascriptGenerator.forBlock["world_play"] = function (block) {
  const a = block.getFieldValue("ACTION") || "fish-swim";
  return `await rt.playAction(${JSON.stringify(a)});\n`;
};

export {}; // side-effect module (registers blocks + generators on import)
