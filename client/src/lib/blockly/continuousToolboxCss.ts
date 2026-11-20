/**
 * The @blockly/continuous-toolbox stylesheet — our copy, SCOPED.
 *
 * WHY WE OWN A COPY OF SOMEONE ELSE'S CSS
 * ---------------------------------------
 * The plugin ships this stylesheet inside `registerContinuousToolbox()`, whose
 * LAST statement is `Blockly.Css.register(...)`. Blockly latches its stylesheet
 * on the first `Blockly.inject()` and `Css.register` throws "CSS already
 * injected" forever after — so the plugin's registration has a hard ordering
 * constraint (register before ANY inject, anywhere in the SPA) while the rest of
 * what that function does (five `registry.register` calls) has none.
 *
 * Splitting the stylesheet out here is what lets `lib/blockly/inject.ts` satisfy
 * that one constraint eagerly, for every surface, without ALSO dragging the
 * plugin's two global registry-default overwrites along with it.
 *
 * WHY EVERY SELECTOR IS PREFIXED
 * ------------------------------
 * The plugin's selectors are bare (`.blocklyToolboxCategory`, `.categoryBubble`,
 * …), so registering them styles EVERY Blockly toolbox in the app — including
 * WebBlockLab's planner palette, which is not a continuous toolbox and looks
 * wrong in continuous clothes. Scoping it to the container class below means the
 * continuous DOM and the continuous CSS travel together: both apply to the
 * AppLab workspace, neither applies anywhere else, in any evaluation order.
 *
 * The rules are otherwise byte-for-byte the plugin's own (v7.0.9,
 * @blockly/continuous-toolbox/src/index.ts). Keep them in sync on upgrade.
 */

/** Put this class on the element you hand to `injectBlockly()` to opt that ONE
 *  workspace into the continuous-toolbox look. Nothing else is affected. */
export const CONTINUOUS_TOOLBOX_SCOPE = "classlab-continuous-toolbox";

export const CONTINUOUS_TOOLBOX_CSS = `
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
