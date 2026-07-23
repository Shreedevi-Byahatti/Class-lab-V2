// One place that wires Blockly's message catalog, so every surface (the main
// AppLab workspace, the read-only teacher mirror, the teacher-key canvas) gets
// the SAME kid vocabulary no matter which module loads first.
import * as Blockly from "blockly/core";
import * as En from "blockly/msg/en";

export function installBlocklyLocale(): void {
  Blockly.setLocale(En as unknown as Record<string, string>);
  // Kid-vocabulary override: the if-block's statement label reads "then", not
  // Blockly's default "do" (CONTROLS_IF_MSG_THEN aliases CONTROLS_REPEAT_INPUT_DO
  // = "do" in en.js). Every lesson teaches "YES runs THEN, NO runs ELSE", and a
  // field report flagged that the checkpoint quiz asked about a THEN branch the
  // block never showed. One word — blocks now match the taught language.
  // (Repeat blocks intentionally keep their own "do".)
  Blockly.Msg["CONTROLS_IF_MSG_THEN"] = "then";
}
