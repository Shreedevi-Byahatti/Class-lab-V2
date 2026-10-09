# Runtime probes · addendum (2026-10-10, M7 L1 slice build)

Bounded to: Pyodide 0.26.4 on the main thread, the shim at sha `78a9f261dd859402`
(working tree of `agent/qm-l1-slice` over `279dde43`), in-app browser at 1366×768.
Re-run output: `probes/agent-shim-probe-output-2026-10-10b.txt` (P1–P8 unchanged in
behaviour; P3 now reads "an error" after the `_a()` fix).

**Resolved from "still to verify":**
- **Stderr is visible.** In the lesson, the rail console shows the STDERR entry
  `sys:1: RuntimeWarning: coroutine '_AI.ask' was never awaited` (step 7, first Run).
- **Counters shipped.** The panel shows "AI function calls: 0 · new model requests: 0"
  after the un-awaited run and "1 · 0 (recording replayed)" after the fix.

**New finding: the warning was shown once per page, not once per Run.**
Python's default filter prints a given warning once per interpreter, and the page keeps
one interpreter across Runs. In the lesson, the SECOND Run of the same un-awaited
program printed the coroutine object but **no** RuntimeWarning (observed 02:28:25).
Step 7 tells the learner to read that warning, so the shim now sets
`warnings.filterwarnings("always", message="coroutine .* was never awaited", category=RuntimeWarning)`
at install. After a page reload, two consecutive Runs (02:29:02 and 02:29:06) both showed
the warning. The single-run probe page cannot show this; it was verified in the lesson only.

**Not covered:** other browsers (Safari, Firefox), a physical iPad, a worker-hosted Pyodide,
and how the warning reads when the program also raises.
