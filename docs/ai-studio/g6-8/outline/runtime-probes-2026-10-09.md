# Runtime probes · 2026-10-09

**Setup:** Pyodide **0.26.4** (the app's CDN version, `client/src/lib/pyodide.ts:17`) in the in-app browser, running the **actual** `CLASSLAB_AI_PY` source extracted from `client/src/lib/agent/pythonShim.ts`. The bridge was a **fake**: an async `step()` returning queued steps and counting calls.

**Not exercised:**
- the real worker bridge, trace and request counting (`worker.ts`, `session.ts`);
- how the app's console displays stderr;
- any model.

The probe page lived in a temporary scratch file, now deleted. Probe source: the scratchpad `probe.html`.

| # | Probe | Observed output |
|---|---|---|
| P1 | `answer = await ai.ask("q")`; print | `recorded reply` · bridge calls **1** |
| P2 | `answer = ai.ask("q")` (no await); print | stdout `<coroutine object _AI.ask at 0x…>` · stderr `RuntimeWarning: coroutine '_AI.ask' was never awaited` · bridge calls **0** |
| P3 | `await ai.ask(...)` on an `error` step | `TypeError: ask() expected text but this step was a error. Use ai.step() to handle it.` (note the shim's grammar: "a error") |
| P4 | `await ai.step(...)` on an `error` step | `Step(error 503: live AI is off)`; `.type == "error"`, `.status == 503`. **An error IS a Step variant via `step()`** |
| P5 | Tool call with args `{"chapter": "4"}` | `Step(tool_call=get_chapter_notes, args={'chapter': '4'})`; the argument arrives as the **string** `'4'`; `run_tool` runs it, and the bridge records `ran` and `toolResult` |
| P6 | `run_tool(s.tool, s.args)` on a text step | `TypeError: run_tool() needs a tool name, but this step was not a tool call (step.tool is None). Check step.type before you use step.tool.` |
| P7 | `run_tool` for an unregistered tool | bridge records `{"error": "unknown tool: post_quiz"}`; `KeyError: 'post_quiz'` |
| P8 | `await ai.step("q", tool_result="notes")` | `TypeError: _AI.step() got an unexpected keyword argument 'tool_result'` · calls 0. **The follow-up API does not exist yet** |
| J1 | JS: `String(ai.explain("q"))` with an async `explain` that counts before its first `await` | rendered `[object Promise]` · requests started **1**. **In JS a missing `await` still starts the request** (for a bridge that sends before its first await; the real M8 bridge doesn't exist yet) |

**Consequences for the outlines:**
- **M7 L1 debug:** the clue is the `RuntimeWarning … was never awaited` line plus 0 requests. [Verify] that the app's console shows stderr; if it doesn't, the step must surface it.
- **M7 L5 debug** (string `'4'`) matches P5.
- **M7 L6:** "check the step type" matches P6. The feed-back lesson is **blocked until a follow-up API is designed** (P8, Phase 1 PR 3). Its exact syntax is not taught until it exists.
- **Errors** are taught as a Step type via `ai.step()`, and as a `TypeError` from `ai.ask()` (P3, P4).
- **M8 L2's missing-`await` debug** teaches "the request was sent; the page shows the promise, not its result" (J1). It is not the Python behaviour.
- **Engineering note:** fix the shim's "a error" wording to "an error" when PR 3 touches the shim.
