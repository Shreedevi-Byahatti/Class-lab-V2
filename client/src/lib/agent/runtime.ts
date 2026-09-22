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
  globals: { set(name: string, value: unknown): void };
  runPythonAsync(code: string): Promise<unknown>;
};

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
    trace: () => session.formatTrace(),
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
