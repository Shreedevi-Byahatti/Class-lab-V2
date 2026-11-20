/**
 * The @blockly/continuous-toolbox COMPONENT registrations — deliberately kept
 * lazy, and deliberately NOT bundled with the CSS half.
 *
 * `registerContinuousToolbox()` from the plugin does two unrelated things:
 *   1. registers a stylesheet (must happen BEFORE the first Blockly.inject, or
 *      Blockly throws "CSS already injected") — handled, scoped, in
 *      ./continuousToolboxCss;
 *   2. registers five classes in Blockly's GLOBAL registry, two of which
 *      REPLACE Blockly's defaults for the entire app:
 *        - TOOLBOX_ITEM / ToolboxCategory.registrationName -> ContinuousCategory
 *          (swaps the category DOM: a <div> label and a `.categoryBubble` dot
 *          instead of a <span> label and the inline colour stripe), and
 *        - FLYOUT_INFLATER / "block" -> RecyclableBlockFlyoutInflater
 *          (behaviourally identical while `recyclingEnabled` is false, which is
 *          its default and nothing in this app changes; ContinuousFlyout throws
 *          if it is not registered, so it is not optional).
 *      The other three are registered under NAMES ("ContinuousToolbox",
 *      "ContinuousFlyout", "ContinuousMetrics") and only take effect for a
 *      workspace that asks for them by name in its inject `plugins` config —
 *      which AppLabPanel does.
 *
 * Registry registration never throws, so it has no ordering constraint. Calling
 * it from here — at AppLabPanel's module scope, i.e. exactly when and where it
 * already happened — keeps the default-class overrides confined to pages that
 * actually mount AppLabPanel, which is the behaviour every other surface was
 * built and shipped against. Hoisting these calls into a shared module (so all
 * six injectors ran them) is what broke WebBlockLab's toolbox in the candidate
 * fixes that came before this one.
 */
import * as Blockly from "blockly/core";
import {
  ContinuousCategory,
  ContinuousFlyout,
  ContinuousMetrics,
  ContinuousToolbox,
  RecyclableBlockFlyoutInflater,
} from "@blockly/continuous-toolbox";
import { ensureContinuousToolboxCss } from "./continuousToolboxCss";

let registered = false;

/**
 * Idempotent replacement for the plugin's own `registerContinuousToolbox()`:
 * the same five registry entries, WITHOUT its unscoped `Blockly.Css.register`.
 */
export function registerContinuousToolboxComponents(): void {
  if (registered) return;
  registered = true;

  // The stylesheet half. A no-op here in practice (this module imports it, so
  // it already ran), but it states the dependency rather than assuming it.
  ensureContinuousToolboxCss();

  Blockly.registry.register(
    Blockly.registry.Type.TOOLBOX_ITEM,
    Blockly.ToolboxCategory.registrationName,
    ContinuousCategory,
    true,
  );
  Blockly.registry.register(
    Blockly.registry.Type.METRICS_MANAGER,
    "ContinuousMetrics",
    ContinuousMetrics,
    true,
  );
  Blockly.registry.register(
    Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX,
    "ContinuousFlyout",
    ContinuousFlyout,
    true,
  );
  Blockly.registry.register(
    Blockly.registry.Type.TOOLBOX,
    "ContinuousToolbox",
    ContinuousToolbox,
    true,
  );
  Blockly.registry.register(
    Blockly.registry.Type.FLYOUT_INFLATER,
    "block",
    RecyclableBlockFlyoutInflater,
    true,
  );
}
