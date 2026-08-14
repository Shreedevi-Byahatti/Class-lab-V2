/**
 * ClassLab's Blockly theme, shared by the editor canvas and the read-only
 * teacher-key canvas so a solution never renders in foreign colours.
 */
import * as Blockly from "blockly/core";

/**
 * Custom Blockly theme that matches ClassLab's identity. Mocha dark base +
 * the same vibrant block colors we already use in our toolbox config, so
 * the editor doesn't feel like a foreign tab from a different product.
 */
export const CLASSLAB_THEME = Blockly.Theme.defineTheme("classlab", {
  name: "classlab",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#1e1e2e",     // canvas stays dark
    toolboxBackgroundColour:   "#ffffff",     // light category rail
    toolboxForegroundColour:   "#3a3f55",     // dark label on light
    flyoutBackgroundColour:    "#f7f8fc",     // light palette
    flyoutForegroundColour:    "#3a3f55",
    flyoutOpacity:             1,
    scrollbarColour:           "#45475a",
    insertionMarkerColour:     "#cba6f7",     // ctp-mauve
    insertionMarkerOpacity:    0.4,
    scrollbarOpacity:          0.6,
    cursorColour:              "#cba6f7",
  },
  fontStyle: {
    family: "Inter, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    weight: "700",
    size: 13,
  },
});
