/**
 * SHARED REGISTER MODULE — the one place @blockly/continuous-toolbox is turned on.
 *
 * The plugin registers its classes (and, critically, its CSS) from INSIDE
 * registerContinuousToolbox(), not at module scope. Blockly latches its stylesheet
 * on the first inject(): Css.register() throws "CSS already injected" afterwards.
 * So a bare `import "@blockly/continuous-toolbox"` does nothing at all — and Rollup
 * elides it, since the module has no module-scope side effects.
 *
 * Every module that calls Blockly.inject() statically imports THIS module and calls
 * ensureContinuousToolbox(). The module-scope call below means ES module evaluation
 * order alone guarantees registration happens before any inject in the graph.
 */
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";

let registered = false;

/** Idempotent: safe to call from every injector, on every mount. */
export function ensureContinuousToolbox(): void {
  if (registered) return;
  registered = true;
  registerContinuousToolbox();
}

// Module scope: runs when this module is evaluated, i.e. before the body of any
// module that imports it.
ensureContinuousToolbox();
