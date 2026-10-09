# Runtime probes (v2, rerun 2026-10-10)

**What was run.** The probe is a page built by `scripts/probes/build-agent-shim-probe.mjs` (`agent-shim-probe.html`), which you can rerun. It contains:
- the **real** `CLASSLAB_AI_PY` source, extracted from `client/src/lib/agent/pythonShim.ts`;
- Pyodide **0.26.4**, the app's CDN version (`client/src/lib/pyodide.ts:17`);
- a **fake** bridge, an async `step()` that counts calls.

**Identity of this run:** shim SHA-256 prefix `a1091503c5e6dae1`, git revision `9aeace69`.

**Raw output:** `probes/agent-shim-probe-output-2026-10-10.txt`.

**Not exercised:**
- the app's real bridge (`client/src/lib/agent/runtime.ts` `makeBridge`, `session.ts`);
- the app console;
- any request counter;
- any model.

Note that Pyodide runs on the **main thread** in this app (`pyodide.ts:66`); there is no Python worker.

| # | Probe | Observed | What it shows (bounded) |
|---|---|---|---|
| P1 | `await ai.ask(...)` | reply printed; fake bridge called 1× | Awaiting runs the shim's `step` |
| P2 | `ai.ask(...)` without `await` | `<coroutine object _AI.ask …>`; stderr `RuntimeWarning: coroutine '_AI.ask' was never awaited`; 0 bridge calls | In this shim, without `await` the coroutine body never runs, so the bridge is never called. Python warns; it doesn't raise |
| P3 | `ask()` on an error step | `TypeError: ask() expected text but this step was a error…` | `ask()` raises on non-text steps. The shim's wording "a error" is a bug to fix |
| P4 | `step()` on an error step | `Step(error 503: live AI is off)` | `error` is a Step type returned by `step()` |
| P5a / P5b | Tool call with `chapter: "4"` / `chapter: 4` from the bridge | str `'4'` / int `4` arrive unchanged | **The shim preserves whatever JSON type the bridge supplies** (`pythonShim.ts:86` assigns the decoded args without converting). It does **not** show that real tool arguments arrive as strings; that depends on the model and bridge. A string argument is a valid debug fixture; tests should cover both types |
| P6 | `run_tool` on a text step | TypeError naming `step.type` | Matches the shim's own guard |
| P7 | Unknown tool | KeyError, plus an error recorded on the bridge | — |
| P8 | `ai.step(..., tool_result=…)` | TypeError: unexpected keyword | **The follow-up API does not exist** |
| J1 | A JS `async` function called without `await` | `[object Promise]`; the body ran up to its first `await` once | **Generic JS only.** For a future M8 bridge whose `explain` sends *before* its first `await`, a missing `await` would still send. The real bridge is unbuilt; probe it when built |

**Still to verify in the app itself:**
- **Stderr:** whether `ConsolePanel` shows stderr in the lesson. Per code, it shows in the rail console when `outputInRail` is on (`ConsolePanel.tsx:14,96`).
- **Call count:** `AgentSession.callCount` exists (`session.ts:138-144`) but isn't exposed to the UI. A counter is new UI.
- **Errors:** how errors surface through the real bridge.
