/**
 * Blockly-free hook for force-closing an open Blockly field editor / dropdown.
 *
 * The Blockly-hosting chunks (AppLabPanel, WebBlockLab) register the real
 * implementation at module load. Callers that live OUTSIDE those chunks
 * (LevelCompleteSplash) call hideBlocklyChaff() without importing blockly/core,
 * so a Blockly-free lesson (pizza, every math lesson) never downloads Blockly
 * just to celebrate a win. If Blockly was never loaded, nothing can be open.
 */
let hider: (() => void) | null = null;

export function registerBlocklyChaffHider(fn: () => void): void {
  hider = fn;
}

export function hideBlocklyChaff(): void {
  try {
    hider?.();
  } catch {
    /* Blockly not mounted; nothing to hide */
  }
}
