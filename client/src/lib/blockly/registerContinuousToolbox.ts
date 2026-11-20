/**
 * The ONE place @blockly/continuous-toolbox is registered.
 *
 * ── The bug this exists to kill ──────────────────────────────────────────────
 * Blockly core keeps a module-level "css already injected" latch. `Css.register()`
 * throws `Error("CSS already injected")` once `Css.inject()` has run, and
 * `Css.inject()` runs inside the FIRST `Blockly.inject()` on the page (it is what
 * appends `<style id="blockly-common-style">`). The latch is never reset.
 *
 * `@blockly/continuous-toolbox@7.0.9` calls `Blockly.Css.register()` as the last
 * statement INSIDE `registerContinuousToolbox()` — see
 * node_modules/@blockly/continuous-toolbox/src/index.ts:69 — NOT at module scope.
 * So:
 *   • importing the package registers NOTHING (a bare `import "@blockly/continuous-toolbox"`
 *     is pure from Rollup's point of view and is dropped from the production bundle
 *     outright — verified: adding one produced a byte-identical build);
 *   • only CALLING the function registers, and that call must happen before any
 *     `Blockly.inject()` anywhere on the page.
 *
 * That call used to live at module scope of AppLabPanel.tsx, which is React.lazy'd.
 * ConceptBeats renders hidden Blockly block previews on ordinary lesson steps, so on
 * every path where a lesson injected before the child opened BlockLab, evaluating the
 * AppLabPanel chunk threw "CSS already injected" — surfaced by the ErrorBoundary as the
 * misleading "Something didn't load. A part of the app failed to load."
 *
 * ── The fix ─────────────────────────────────────────────────────────────────
 * Do the registration HERE, at module scope, and have every module that calls
 * `Blockly.inject()` statically import `ensureContinuousToolbox` and call it at ITS
 * module scope. ES module semantics then do the ordering for us: a module's imports
 * are fully evaluated before its own body runs, so this file's registration is
 * guaranteed to precede any inject reachable from those modules — whatever order the
 * bundler chunks them into, and whichever surface the child reaches first.
 *
 * The named import + call matter. A bare side-effect import of THIS file would also
 * work today (the module-scope call is impure, so Rollup keeps it), but a real call
 * is un-elidable by construction and cannot be "tidied away" by a future refactor.
 *
 * The six injectors that must import this: AppLabPanel, WebBlockLab,
 * AppLabSidebarToolbox, TeacherKeyBlocks, ReadOnlyBlocklyMirror, ConceptBeats.
 */
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";

let registered = false;

/**
 * Register the continuous-toolbox plugin (toolbox, flyout, metrics manager,
 * flyout inflater + its CSS) exactly once.
 *
 * Idempotent and safe to call from any number of modules. Call it at MODULE
 * SCOPE of anything that injects a Blockly workspace — calling it from inside a
 * component/effect would run after the first inject and defeat the point.
 */
export function ensureContinuousToolbox(): void {
  if (registered) return;
  registered = true;
  registerContinuousToolbox();
}

// Module scope: merely evaluating this file registers the plugin. This is what
// makes a static import of it sufficient to pin the ordering.
ensureContinuousToolbox();
