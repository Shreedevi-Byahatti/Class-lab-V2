/**
 * THE ONLY WAY TO INJECT A BLOCKLY WORKSPACE IN THIS APP.
 *
 * Why this module exists (production outage, "CSS already injected"):
 *
 *   Blockly's `Css.register()` is a ONE-SHOT: `blockly/core` keeps a module-level
 *   `injected` latch that `Css.inject()` (called from the first `Blockly.inject()`)
 *   flips to true forever, and `Css.register()` throws `Error("CSS already
 *   injected")` once it is set. It is never reset.
 *
 *   `@blockly/continuous-toolbox` ends `registerContinuousToolbox()` with exactly
 *   that call. NOTE: the plugin does NOT register at module scope — a bare
 *   `import "@blockly/continuous-toolbox"` registers NOTHING (and, the package
 *   declaring no `sideEffects`, is tree-shaken away entirely). Only CALLING
 *   `registerContinuousToolbox()` registers.
 *
 *   Six modules inject Blockly workspaces and five of them live in their own lazy
 *   chunks, so their evaluation order is decided by what the child clicks. Whenever
 *   any of them injected before the chunk holding the `registerContinuousToolbox()`
 *   call evaluated, that call threw, the lazy chunk failed to evaluate, and the
 *   ErrorBoundary rendered "Something didn't load".
 *
 * The fix is structural, not an ordering guess: the registration lives HERE, and
 * every inject site goes through `injectBlockly()`. A module cannot call it without
 * having statically imported this module, and ES modules evaluate their static
 * imports before their own body — so the registration provably precedes the first
 * inject in EVERY order, in dev and in any chunking the bundler picks.
 *
 * Do not call `Blockly.inject()` directly. `pnpm verify:blockly-inject` fails the
 * build if you do.
 */
import * as Blockly from "blockly/core";
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";

// Module scope: runs exactly once, before any importer's body.
registerContinuousToolbox();

export function injectBlockly(
  container: Element | string,
  options: Blockly.BlocklyOptions,
): Blockly.WorkspaceSvg {
  return Blockly.inject(container, options);
}
