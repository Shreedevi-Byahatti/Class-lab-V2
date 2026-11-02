/**
 * Wires an AgentSession into a Pyodide interpreter.
 *
 * Deliberately thin: everything interesting is in `session.ts` (pure, tested in
 * node) or in `pythonShim.ts` (the module the child imports). This file is only
 * the adapter between them, so the part that cannot run in CI is the part with
 * the least logic in it.
 */

import { BRIDGE_GLOBAL, CLASSLAB_AI_PY, type AgentBridge } from "./pythonShim";
import type { AgentSession } from "./session";

/** The slice of Pyodide this needs. Structural so a test can fake it. */
export type PyLike = {
  globals: {
    set(name: string, value: unknown): void;
    /** Present on the real Pyodide globals map; optional so a fake can omit it. */
    get?(name: string): unknown;
    delete?(name: string): void;
  };
  runPythonAsync(code: string): Promise<unknown>;
};

/** Every name the install leaves in the interpreter, so the uninstall can be
 *  read against the shim rather than remembered. */
const INSTALLED_GLOBALS = ["ai", "Step", "_AI", "_mod", "_json", "_functools", "_sys", "_types", "PracticeRecordingOnly", "AIUnavailable", BRIDGE_GLOBAL];

/** Builds the JS half of the bridge. Exported so it can be tested without
 *  Pyodide, which is most of what could go wrong here. */
export function makeBridge(session: AgentSession): AgentBridge {
  return {
    step: async (prompt: string) => JSON.stringify(await session.step(prompt)),
    registerTool: (name: string) => session.registerTool(name),
    recordToolResult: (json: string) => {
      const parsed = JSON.parse(json) as { value?: unknown; error?: string };
      session.recordToolResult(parsed);
    },
    recordToolRan: (name: string) => session.recordToolRan(name),
    trace: () => session.formatTrace(),
    precheck: (prompt: string) => session.precheckPrompt(prompt),
  };
}

/**
 * Must run BEFORE the child's code. Installs `classlab` into `sys.modules` so
 * `from classlab import ai` resolves with no file on disk — a learner's own
 * `classlab.py`, or one left in /home/pyodide by an earlier run, cannot shadow
 * it. Same reasoning as `AST_ANALYZER_PY` in lib/pyodide.ts.
 */
export async function installAgentRuntime(py: PyLike, session: AgentSession): Promise<void> {
  py.globals.set(BRIDGE_GLOBAL, makeBridge(session));
  await py.runPythonAsync(CLASSLAB_AI_PY);
}

/**
 * Withdraws everything installAgentRuntime wrote.
 *
 * `getPyodide()` is a tab-wide singleton, so without this an agent lesson left
 * `classlab` in `sys.modules` and seven names bound in the interpreter for
 * every lesson the child visited afterwards in the same tab. Nothing collides
 * today — no other lesson imports `classlab` or binds those names — but
 * "nothing happens to collide" is the same guarantee the Blockly plugin had
 * the day before it broke production for every teacher.
 *
 * Also destroys the JS proxy the bridge was handed. Each Run mints a new one,
 * and Pyodide does not collect them for you.
 *
 * Never throws: this runs in a Run handler's `finally`, and a cleanup failure
 * must not become the error the child sees instead of their own output.
 */
export async function uninstallAgentRuntime(py: PyLike): Promise<void> {
  try {
    const prior = py.globals.get?.(BRIDGE_GLOBAL) as { destroy?: () => void } | undefined;
    if (prior && typeof prior.destroy === "function") prior.destroy();
  } catch { /* a proxy that cannot be destroyed is not worth a broken Run */ }
  try {
    await py.runPythonAsync(
      "import sys as _cl_sys\n" +
      "_cl_sys.modules.pop('classlab', None)\n" +
      "for _cl_n in " + JSON.stringify(INSTALLED_GLOBALS) + ":\n" +
      "    globals().pop(_cl_n, None)\n" +
      "del _cl_sys, _cl_n\n",
    );
  } catch { /* best effort, see above */ }
  try { py.globals.delete?.(BRIDGE_GLOBAL); } catch { /* ignore */ }
}
