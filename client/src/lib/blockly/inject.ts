/**
 * The ONE place this app calls `Blockly.inject()`, and the one place the
 * continuous-toolbox stylesheet is registered.
 *
 * THE BUG THIS EXISTS TO CLOSE (production outage, "CSS already injected")
 * -----------------------------------------------------------------------
 * `Blockly.Css.register()` throws "CSS already injected" once ANY workspace has
 * been injected — the latch is one-shot and process-wide. @blockly/continuous-
 * toolbox registers its stylesheet from inside `registerContinuousToolbox()`,
 * which AppLabPanel (a `React.lazy` chunk) called at module scope. Any lesson
 * that injected Blockly first — ConceptBeats renders hidden block figures on
 * essentially every lesson — made opening BlockLab throw, and the ErrorBoundary
 * reported it as "Something didn't load", which reads like a chunk failure and
 * is not one.
 *
 * WHY THE FIX LIVES HERE AND NOT IN A SIDE-EFFECT IMPORT
 * -----------------------------------------------------
 * `import "@blockly/continuous-toolbox"` registers NOTHING: the package's module
 * body only declares classes and a function, so Rollup elides the import
 * entirely (the build is byte-identical with and without it). Only a real call
 * registers anything.
 *
 * So the order is guaranteed by construction instead: a module cannot call
 * `injectBlockly()` without statically importing this file, ES modules evaluate
 * their static imports before their own body, and the `Css.register()` below is
 * a module-scope call Rollup cannot prove pure. Registration therefore precedes
 * every injection, in dev, in prod, and under any chunking Rollup picks.
 * `scripts/blockly-inject-check.mjs` fails the build if a new surface steps
 * outside this rule.
 *
 * NOTE: only the STYLESHEET is registered eagerly. The continuous-toolbox
 * COMPONENTS stay in `./continuousToolbox`, are registered under their own
 * names, and are opted into per-workspace — so no Blockly default is replaced
 * app-wide and no other surface changes. See continuousToolbox.ts.
 */
import * as Blockly from "blockly/core";
import { CONTINUOUS_TOOLBOX_CSS } from "./continuousToolboxCss";

// MODULE SCOPE, ON PURPOSE. This is the whole fix: it runs when the first
// injector's imports are evaluated, which is strictly before that injector can
// call injectBlockly() below. It is deliberately NOT wrapped in try/catch — if
// it ever throws, something injected Blockly outside this module and the gate
// above has a hole we want to see loudly, not a silently half-styled toolbox.
Blockly.Css.register(CONTINUOUS_TOOLBOX_CSS);

/**
 * `Blockly.inject()`, and nothing else. The value is the import edge, not the
 * wrapper: importing this module is what pins the CSS registration ahead of the
 * injection.
 */
export function injectBlockly(
  container: Element | string,
  options?: Blockly.BlocklyOptions,
): Blockly.WorkspaceSvg {
  // Blockly's sprites and sounds are served from this app (public/blockly-media,
  // copied from node_modules/blockly/media), not Blockly's default
  // blockly-demo.appspot.com, an outside host a school firewall can block
  // (QA1-13). A caller's own `media` still wins.
  return Blockly.inject(container, { media: BLOCKLY_MEDIA, ...options });
}

/** Where Blockly loads its media from. Copied from blockly 12.5.1; re-copy the folder when Blockly is upgraded. */
export const BLOCKLY_MEDIA = "/blockly-media/";
