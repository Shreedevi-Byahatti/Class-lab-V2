/**
 * The continuous ("Scratch-style, always-open palette") toolbox, as a
 * PER-WORKSPACE OPT-IN instead of an app-wide default.
 *
 * WHAT THE PLUGIN DOES, AND WHY WE DO NOT CALL IT
 * ----------------------------------------------
 * `registerContinuousToolbox()` (@blockly/continuous-toolbox@7.0.9) does two
 * unrelated jobs in one call:
 *
 *   1. five `Blockly.registry.register(..., true)` calls. THREE are harmless —
 *      they add ContinuousToolbox / ContinuousFlyout / ContinuousMetrics under
 *      their own names, which is exactly how AppLabPanel asks for them in its
 *      inject `plugins` config. TWO are not: they OVERWRITE Blockly's app-wide
 *      defaults —
 *        TOOLBOX_ITEM   / ToolboxCategory.registrationName -> ContinuousCategory
 *        FLYOUT_INFLATER/ "block"                          -> RecyclableBlockFlyoutInflater
 *      so EVERY Blockly toolbox in the SPA silently gets the continuous DOM from
 *      the moment AppLabPanel's chunk evaluates, forever, across in-app
 *      navigation. WebBlockLab's planner palette is the visible casualty: the
 *      category grows a colour bubble, its row turns into a column, and Blockly's
 *      inline `border-left` colour stripe disappears.
 *   2. one `Blockly.Css.register()` with BARE selectors — which both styles every
 *      toolbox in the app and, being the source of the "CSS already injected"
 *      crash, has to happen before ANY inject. That half lives in
 *      `./continuousToolboxCss` + `./inject` and is registered eagerly and scoped.
 *
 * WHAT THIS MODULE DOES INSTEAD
 * -----------------------------
 * Registers the components under CLASSLAB-PREFIXED NAMES ONLY. Nothing Blockly
 * ships is replaced, so a surface that does not name these plugins is bit-for-bit
 * unaffected no matter when this module evaluates.
 *
 * Two subclasses carry what the plugin got from the two global overwrites:
 *   · ScopedContinuousToolbox builds its own categories from ContinuousCategory
 *     instead of going through the global TOOLBOX_ITEM registry.
 *   · ScopedContinuousFlyout hands itself a RecyclableBlockFlyoutInflater
 *     instead of going through the global FLYOUT_INFLATER registry.
 *
 * The matching stylesheet is scoped to CONTINUOUS_TOOLBOX_SCOPE, so the
 * continuous DOM and the continuous CSS always travel together: put the class on
 * the container you inject into, name these plugins in the inject config, and
 * you get the whole look — and only there.
 */
import * as Blockly from "blockly/core";
import {
  ContinuousCategory,
  ContinuousFlyout,
  ContinuousMetrics,
  ContinuousToolbox,
  RecyclableBlockFlyoutInflater,
} from "@blockly/continuous-toolbox";
// Pins the stylesheet registration ahead of any inject — see inject.ts. Imported
// for its module-scope effect even though this file also uses injectBlockly's
// neighbours; keep it.
import "./inject";
import { CONTINUOUS_TOOLBOX_SCOPE } from "./continuousToolboxCss";

export { CONTINUOUS_TOOLBOX_SCOPE };

/** How Blockly constructs a toolbox item: `new Ctor(itemDef, parentToolbox)`. */
type ToolboxItemCtor = new (
  itemDef: Blockly.utils.toolbox.ToolboxItemInfo,
  parentToolbox: Blockly.IToolbox,
) => Blockly.IToolboxItem;

/**
 * ContinuousToolbox that resolves its OWN category class.
 *
 * Blockly's `Toolbox.renderContents_()` asks the global registry for the class
 * behind each item's `kind`, and `kind` must stay the literal "category" — the
 * `hasCategories()` check that decides "category toolbox vs. simple flyout"
 * hard-codes that string (blockly 12.5.1). So we cannot express the opt-in as a
 * custom kind; we reimplement the ten lines of `renderContents_` and pick
 * ContinuousCategory ourselves. That is the entire reason the plugin needed a
 * global default, and the entire reason we no longer do.
 */
class ScopedContinuousToolbox extends ContinuousToolbox {
  protected override renderContents_(
    toolboxDef: Blockly.utils.toolbox.ToolboxItemInfo[],
  ): void {
    const fragment = document.createDocumentFragment();
    for (const itemDef of toolboxDef) {
      const Ctor = this.resolveToolboxItemClass(itemDef);
      if (!Ctor) continue;
      const item = new Ctor(itemDef, this);
      item.init();
      this.addToolboxItem_(item);
      const div = item.getDiv();
      if (div) fragment.appendChild(div);
      const clickTarget = (item as Blockly.ISelectableToolboxItem).getClickTarget?.();
      clickTarget?.setAttribute("id", item.getId());
    }
    this.contentsDiv_?.appendChild(fragment);
  }

  /** Mirrors Blockly's own resolution, with ContinuousCategory substituted for
   *  the one case the plugin cared about: a plain, non-nested category. */
  private resolveToolboxItemClass(
    itemDef: Blockly.utils.toolbox.ToolboxItemInfo,
  ): ToolboxItemCtor | null {
    const kind = String((itemDef as { kind?: unknown }).kind ?? "");
    if (kind.toUpperCase() === "CATEGORY") {
      // A category holding sub-categories stays Blockly's collapsible class —
      // which is exactly what the plugin did too, since it only ever replaced
      // ToolboxCategory.registrationName and never the collapsible one.
      if (
        Blockly.utils.toolbox.isCategoryCollapsible(
          itemDef as Blockly.utils.toolbox.CategoryInfo,
        )
      ) {
        return Blockly.registry.getClass<Blockly.IToolboxItem>(
          Blockly.registry.Type.TOOLBOX_ITEM,
          Blockly.CollapsibleToolboxCategory.registrationName.toLowerCase(),
        ) as ToolboxItemCtor | null;
      }
      return ContinuousCategory as unknown as ToolboxItemCtor;
    }
    return Blockly.registry.getClass<Blockly.IToolboxItem>(
      Blockly.registry.Type.TOOLBOX_ITEM,
      kind.toLowerCase(),
    ) as ToolboxItemCtor | null;
  }
}

/**
 * ContinuousFlyout that owns its recyclable block inflater.
 *
 * `ContinuousFlyout.getRecyclableInflater()` demands that `getInflaterForType
 * ("block")` return a RecyclableBlockFlyoutInflater and throws otherwise — which
 * is what forced the plugin to overwrite the global FLYOUT_INFLATER default for
 * "block". Supplying it here, into the flyout's own inflater cache, keeps every
 * other flyout in the app on Blockly's stock BlockFlyoutInflater.
 *
 * No class fields here on purpose: ContinuousFlyout's constructor already calls
 * this (via setRecyclingEnabled), which is before a subclass field initializer
 * would have run. `this.inflaters` is the base Flyout's map and exists by then.
 */
class ScopedContinuousFlyout extends ContinuousFlyout {
  protected override getInflaterForType(
    type: string,
  ): Blockly.IFlyoutInflater | null {
    if (type !== "block") return super.getInflaterForType(type);
    const cached = this.inflaters.get(type);
    if (cached) return cached;
    const inflater = new RecyclableBlockFlyoutInflater();
    this.inflaters.set(type, inflater);
    return inflater;
  }
}

export const CONTINUOUS_TOOLBOX_NAME = "ClassLabContinuousToolbox";
export const CONTINUOUS_FLYOUT_NAME = "ClassLabContinuousFlyout";
export const CONTINUOUS_METRICS_NAME = "ClassLabContinuousMetrics";

// NAME-ONLY registrations. Every name here is one we made up, so none of these
// can displace a Blockly default the way registerContinuousToolbox() did.
Blockly.registry.register(
  Blockly.registry.Type.TOOLBOX,
  CONTINUOUS_TOOLBOX_NAME,
  ScopedContinuousToolbox,
  true,
);
Blockly.registry.register(
  Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX,
  CONTINUOUS_FLYOUT_NAME,
  ScopedContinuousFlyout,
  true,
);
Blockly.registry.register(
  Blockly.registry.Type.METRICS_MANAGER,
  CONTINUOUS_METRICS_NAME,
  ContinuousMetrics,
  true,
);

/** Hand this to `injectBlockly()` as `plugins` — together with
 *  CONTINUOUS_TOOLBOX_SCOPE on the container element. */
export const CONTINUOUS_TOOLBOX_PLUGINS = {
  toolbox: CONTINUOUS_TOOLBOX_NAME,
  flyoutsVerticalToolbox: CONTINUOUS_FLYOUT_NAME,
  metricsManager: CONTINUOUS_METRICS_NAME,
} as const;
