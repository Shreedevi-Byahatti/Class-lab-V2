/**
 * THE ONLY PLACE THIS APP INJECTS A BLOCKLY WORKSPACE.
 *
 * ── The outage this module exists to end ────────────────────────────────────
 *
 *   Error: CSS already injected
 *     at Object.it [as register] (blockly-*.js)
 *     at io                      (AppLabPanel-*.js)   ← registerContinuousToolbox()
 *
 * reaching children as the ErrorBoundary's "Something didn't load."
 *
 * Two facts combine into it:
 *
 *   1. `Blockly.Css.register()` is a ONE-SHOT. `blockly/core` keeps a
 *      module-level "injected" latch that the first `Blockly.inject()` flips
 *      to true forever; from then on `Css.register()` throws
 *      `Error("CSS already injected")`. The latch is never reset.
 *      (blockly@12.5.1 — `<style id="blockly-common-style">` in the DOM is
 *      exactly the observable proof that the latch is set.)
 *
 *   2. `@blockly/continuous-toolbox@7.0.9` ends `registerContinuousToolbox()`
 *      with that very call — and it is the LAST statement of the function,
 *      after all five `Blockly.registry.register()` calls.
 *      (node_modules/@blockly/continuous-toolbox/src/index.ts:69.)
 *
 * Six modules in this app inject Blockly workspaces, five of them from their own
 * lazy chunks, so which one evaluates first is decided by what the child clicks.
 * Any order where something injected before the chunk holding the
 * `registerContinuousToolbox()` call had evaluated blew that chunk up on
 * evaluation, and the lesson died.
 *
 * NOTE for anyone tempted by a one-liner: a bare
 * `import "@blockly/continuous-toolbox";` registers NOTHING — the plugin does
 * not register at module scope, and the package declares no `sideEffects`, so
 * the production build elides the import entirely (proven: adding it produced a
 * byte-identical bundle). Only CALLING the function registers anything.
 *
 * ── The fix: safe in EVERY order, not merely earlier ────────────────────────
 *
 * Ordering alone would be a guess about future chunking. Instead:
 *
 *   • Registration lives HERE, at module scope, and every inject site goes
 *     through `injectBlockly()`. A module cannot call it without having
 *     imported this one, and ES modules evaluate their imports before their own
 *     body — so registration provably precedes the first inject in that path.
 *
 *   • AND the registration itself is made order-proof: we intercept the plugin's
 *     single `Css.register()` call and place its stylesheet ourselves. If
 *     Blockly has not injected yet it goes through Blockly's own sheet exactly
 *     as before; if it already has, the same rules go in as an ordinary
 *     `<style>` instead. Either way nothing throws and the toolbox still LOOKS
 *     right — not-crashing-but-unstyled would not be a fix.
 */
import * as Blockly from "blockly/core";
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";

/** Our stand-in for the plugin's slice of `<style id="blockly-common-style">`. */
const LATE_CSS_ID = "blockly-continuous-toolbox-css";

function isCssLatchError(err: unknown): boolean {
  return err instanceof Error && /css already injected/i.test(err.message);
}

/**
 * Blockly's own sheet is closed, so ship the plugin's rules as a normal one.
 *
 * Blockly puts `#blockly-common-style` at `document.head.firstChild`, so we sit
 * immediately after it: same relative position the rules would have had, still
 * ahead of the app's own stylesheets, so nothing else changes.
 */
function appendLateStylesheet(css: string): void {
  if (typeof document === "undefined") return;
  if (document.getElementById(LATE_CSS_ID)) return;
  const style = document.createElement("style");
  style.id = LATE_CSS_ID;
  style.appendChild(document.createTextNode(css));
  const common = document.getElementById("blockly-common-style");
  if (common?.parentNode) common.parentNode.insertBefore(style, common.nextSibling);
  else document.head.appendChild(style);
}

let registered = false;

/**
 * Register the continuous toolbox exactly once, whatever has already happened.
 *
 * Exported for tests and for any future entry point that needs the registration
 * without injecting; normal code just calls `injectBlockly()`.
 */
export function ensureContinuousToolbox(): void {
  if (registered) return;
  registered = true;

  const realRegister = Blockly.Css.register;
  let pluginCss = "";

  // Capture the plugin's stylesheet rather than handing it to the one-shot.
  // `Blockly.Css` is a plain, unfrozen object in every build of blockly@12
  // (blockly.mjs destructures it out of blockly_compressed.js), so the swap
  // takes — but we never depend on that: if some future bundler froze the
  // namespace the assignment throws here and the guarded call below still
  // keeps the app alive.
  let swapped = false;
  try {
    Blockly.Css.register = ((css: string) => {
      pluginCss = css;
    }) as typeof Blockly.Css.register;
    swapped = true;
  } catch {
    /* namespace not writable — handled by the catch below */
  }

  try {
    registerContinuousToolbox();
  } catch (err) {
    // Reachable only if the swap above did not take. `Css.register` is the LAST
    // statement of `registerContinuousToolbox()`, so all five registry entries
    // (ContinuousToolbox / ContinuousFlyout / ContinuousCategory /
    // ContinuousMetrics / RecyclableBlockFlyoutInflater) are already installed
    // and the toolbox works; only its stylesheet is lost. Anything else is a
    // real failure and must not be swallowed.
    if (!isCssLatchError(err)) throw err;
  } finally {
    if (swapped) {
      try {
        Blockly.Css.register = realRegister;
      } catch {
        /* nothing useful to do */
      }
    }
  }

  if (!pluginCss) return;
  try {
    // Nothing has injected yet: the normal path, byte-for-byte what the plugin
    // would have done on its own.
    realRegister.call(Blockly.Css, pluginCss);
  } catch (err) {
    if (!isCssLatchError(err)) throw err;
    appendLateStylesheet(pluginCss);
  }
}

// Module scope: runs exactly once, before any importer's body — and safely, in
// any order, even if some other code already injected a workspace.
ensureContinuousToolbox();

/**
 * Inject a Blockly workspace.
 *
 * Do NOT call `Blockly.inject()` directly — `pnpm check:blockly-inject` fails
 * the build if you do. Going through here is what guarantees the continuous
 * toolbox is registered first.
 */
export function injectBlockly(
  container: Element | string,
  options: Blockly.BlocklyOptions,
): Blockly.WorkspaceSvg {
  return Blockly.inject(container, options);
}
