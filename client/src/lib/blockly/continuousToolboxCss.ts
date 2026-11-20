/**
 * The @blockly/continuous-toolbox stylesheet, registered EARLY and SCOPED.
 *
 * ── THE CRASH THIS EXISTS TO KILL ───────────────────────────────────────────
 * `@blockly/continuous-toolbox@7.0.9` puts `Blockly.Css.register(...)` as the
 * LAST STATEMENT INSIDE `registerContinuousToolbox()` (its src/index.ts:69) —
 * not at module scope. AppLabPanel called that function at module scope, and
 * AppLabPanel is `React.lazy`, so the register ran only when a child opened the
 * BlockLab tab. Blockly latches its stylesheet on the FIRST `Blockly.inject()`:
 *
 *     Css.register = function (s) { if (injected) throw Error("CSS already injected"); ... }
 *
 * On a lesson whose concept beats draw a real Blockly figure (ConceptBeats'
 * <BlockBeat>), that inject happens first — so opening BlockLab threw, and the
 * throw reached the ErrorBoundary as "Something didn't load". Every block
 * lesson on classlab-brightchamps.com.
 *
 * A bare `import "@blockly/continuous-toolbox"` does NOT fix it: importing the
 * package registers nothing (proven — the built bytes were identical), because
 * only the function call registers.
 *
 * ── WHY THE CSS IS SCOPED, AND WHY THAT IS THE WHOLE POINT ──────────────────
 * The obvious fix — call `registerContinuousToolbox()` from a module every
 * injector imports — cures the crash and causes a NEW bug, because that one
 * function does TWO jobs. Besides the CSS it overrides Blockly's DEFAULT
 * registry classes app-wide (`ToolboxCategory` -> `ContinuousCategory`, the
 * "block" flyout inflater -> `RecyclableBlockFlyoutInflater`), and its CSS
 * targets BARE selectors (`.blocklyToolboxCategory`, `.blocklyTreeRowContentContainer`,
 * `.blocklyToolboxCategoryLabel`). Surfaces that never loaded AppLabPanel —
 * WebBlockLab on the planner-blocks web lessons — therefore rendered with
 * Blockly's defaults before and with Scratch's palette after. Measured on the
 * production build: planner-blocks step 4's drawer went 101.97x22 -> 85.97x63,
 * the content container went display:block/row -> flex/column, the inline
 * `border-left: 8px solid rgb(124,77,255)` colour stripe vanished and a 20x20
 * `.categoryBubble` dot appeared. Three drawers on step 9, so the rail tripled
 * in height.
 *
 * So this module registers ONLY the stylesheet, and only under the opt-in class
 * below — the half the crash actually needs, with nothing global about it. The
 * registry overrides stay exactly where they already were (lazily, at
 * AppLabPanel's module scope — see continuousToolboxComponents.ts), so every
 * other surface keeps the rendering it has today.
 *
 * ── THE RULE FOR ANY FUTURE INJECTOR ────────────────────────────────────────
 * EVERY module that calls `Blockly.inject()` must import this module and call
 * `ensureContinuousToolboxCss()` at module scope. ES modules evaluate their
 * imports before their own body, so that ordering is guaranteed by the language
 * rather than by chunking luck. `scripts/blockly-css-order-check.mjs` fails CI
 * if a seventh injector ever forgets.
 *
 * This module deliberately does NOT import `@blockly/continuous-toolbox`: the
 * plugin stays inside the lazy AppLabPanel chunk, so the six injectors share
 * only this ~600-byte string.
 */
import * as Blockly from "blockly/core";

/**
 * The opt-in class. A surface gets the continuous-toolbox LOOK only if this
 * class is on an ancestor of its injection div AND it passes the plugin
 * components in its inject `plugins` config. Today that is AppLabPanel alone.
 */
export const CONTINUOUS_TOOLBOX_SCOPE = "classlab-continuous-toolbox";

/**
 * @blockly/continuous-toolbox@7.0.9's stylesheet, declaration-for-declaration,
 * with every selector prefixed by the scope class. Kept honest by
 * scripts/blockly-css-order-check.mjs, which parses the plugin's own source and
 * fails if the two ever drift.
 */
const SCOPED_CSS = `
.${CONTINUOUS_TOOLBOX_SCOPE} .categoryBubble {
  margin: 0 auto 0.125rem;
  border-radius: 100%;
  border: 1px solid;
  width: 1.25rem;
  height: 1.25rem;
}
.${CONTINUOUS_TOOLBOX_SCOPE} .blocklyToolboxCategory {
  height: initial;
  padding: 3px 0;
}
.${CONTINUOUS_TOOLBOX_SCOPE} .blocklyTreeRowContentContainer {
  display: flex;
  flex-direction: column;
}
.${CONTINUOUS_TOOLBOX_SCOPE} .blocklyToolboxCategoryLabel {
  margin: auto;
}
.${CONTINUOUS_TOOLBOX_SCOPE} .blocklyToolboxCategoryLabel {
  text-align: center;
}
`;

let registered = false;

/**
 * Register the scoped stylesheet with Blockly. Idempotent, and safe to call
 * from as many module bodies as import it.
 */
export function ensureContinuousToolboxCss(): void {
  if (registered) return;
  registered = true;
  try {
    Blockly.Css.register(SCOPED_CSS);
  } catch (e) {
    // Only reachable if some module injected Blockly WITHOUT importing this one
    // — i.e. the CI gate was bypassed. Blockly's stylesheet is already written
    // at that point, so these rules could never have applied anyway; the honest
    // outcome is a loud log and an AppLab palette that looks wrong, NOT a
    // white-screened classroom. Do not "fix" this by removing the gate.
    console.error(
      "[blockly] continuous-toolbox CSS registered too late — some module called " +
        "Blockly.inject() without importing continuousToolboxCss. " +
        "Run: node scripts/blockly-css-order-check.mjs",
      e,
    );
  }
}

// Registered on module evaluation, so merely importing this module is enough to
// order it ahead of the importer's own inject. The explicit call in each
// injector is what keeps Rollup from eliding the import.
ensureContinuousToolboxCss();
