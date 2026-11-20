// Single owner of @blockly/continuous-toolbox registration.
//
// The plugin's registerContinuousToolbox() ends with Blockly.Css.register(),
// and Blockly's Css.register throws "CSS already injected" once any workspace
// has been injected. A bare `import "@blockly/continuous-toolbox"` is ELIDED by
// Rollup (the module has no observable side effect at module scope), so only a
// real FUNCTION CALL registers anything.
//
// This module value-imports the plugin and calls it at MODULE SCOPE, so every
// module that statically imports this one is guaranteed to have the plugin
// registered before its own body (and therefore before any Blockly.inject()).
import { registerContinuousToolbox } from "@blockly/continuous-toolbox";

let registered = false;

export function ensureContinuousToolbox(): void {
  if (registered) return;
  registered = true;
  registerContinuousToolbox();
}

ensureContinuousToolbox();
