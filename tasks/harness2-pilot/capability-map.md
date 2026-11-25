# Maze pilot capability audit

Audited 2026-11-02 at `79bdb95053537ce5c5e3330b469090755d65c589`, branch `agent/g5-6-python-demo`. No application source changed. Probe and fixture source hashes are recorded per run. This is a capability audit, not lesson approval.

## Verified source capabilities

| Capability | Source | Scope/limitation |
| --- | --- | --- |
| Grid, walls, target, collectibles | `client/src/data/projects/schema.ts:66` | Schema declarations, not playability proof |
| Exact endpoint and wall crash options | `client/src/lib/blockly/stages/MazeStage.tsx:886`, `:1055` | `runToEnd` prevents early stopping at first target contact |
| Direction sensing | `client/src/lib/blockly/stages/MazeStage.tsx:855` | Bounds and wall checks; does not itself demonstrate meaningful conditional use |
| Guard gaze and wait | `client/src/lib/blockly/stages/MazeStage.tsx:996`, `:1026` | Straight and weave modes advance gaze differently |
| Random guard schedule | `client/src/lib/blockly/stages/MazeStage.tsx:676` | 64 sampled entries cycle; probabilistic outcomes need repeated, controlled evidence |
| Required block and block budget | `client/src/components/workspace/AppLabPanel.tsx:182` | Counts descendants under hats, not executed branches/iterations |
| Actual completion gate | `client/src/components/workspace/AppLabPanel.tsx:722` | Stage win alone is insufficient; forcing can prevent store completion |
| Generated program hat semantics | `client/src/lib/blockly/runCode.ts:55` | Disconnected stacks are not run |
| Existing path evaluator | `scripts/eval-lesson.mjs:50` | Reachability check, not full worker semantics |
| Existing variable simulation | `scripts/maze-playtest.mjs:3` | Copied rules; not a universal maze oracle |

## Browser evidence

`probe.mjs` mounts the real `AppLabPanel`, which runs real Blockly-generated code through the real Web Worker and `MazeStage`. The fixture uses a synthetic 5×2 board with a four-step route and an intentionally loose eight-block budget. It is not a lesson or a production-data test.

Observed first run:

```text
PASS intended: expected complete=true, actual=true, errors=0, blocked=0
PASS equivalent: expected complete=true, actual=true, errors=0, blocked=0
PASS unrolled: expected complete=false, actual=false, errors=0, blocked=0
PASS disconnected: expected complete=false, actual=false, errors=0, blocked=0
FAIL zero-loop: expected complete=false, actual=true, errors=0, blocked=0
PASS short: expected complete=false, actual=false, errors=0, blocked=0
```

The zero-loop case attaches `repeat 0 { move right }` under the flag and follows it with four unrolled moves. Completion occurs despite the loop doing no work. This is a runtime reproduction of the structural limitation at `AppLabPanel.tsx:186`. It does not establish that a published lesson with a tighter block budget is exploitable.

First-run evidence: `/private/var/folders/qx/1y4s229j1pz0px4ml7v00jdw0000gn/T/classlab-harness2-probe-r8rTNv/report.json`. The first run lacked the proper Tailwind configuration and source hashes. A subsequent corrected run reproduces all six outcomes; use its report for the current runner's evidence.

Independent review identified two runner issues: negative controls needed explicit expected rejection evidence rather than incompletion alone; HEAD alone did not identify untracked fixture changes. The runner now checks feedback, rejects stderr, and hashes fixture/runner/runtime files. It records dirty tracked files too.

## Isolation design and observed limits

- Separate programmatic Vite server: `configFile: false`, fresh empty env directory, nonstandard env prefix, dummy Supabase URL/key, no API proxy.
- API and env-file route probes returned 403. Existing `.env` files are not loaded by this configuration.
- New Chrome process and fresh browser context per case; service workers blocked. Browser request routing rejects other origins and API requests. No production browser profile is used.
- Test page CSP restricts requests to its own origin. Real store writes occur only in the fresh context's local storage. No app backend is started.
- Six cases produced zero external/API request attempts recorded by the browser route guard in the observed runs.
- This is isolation for trusted synthetic fixture code, not a secure executor for arbitrary generated scripts. The local Vite server permits the repository root; held-out data must not be placed under that served root. Browser background traffic is not audited by Playwright's page request log.

## Capability gate

Latest retained evidence: [corrected 17-case report](evidence/2026-11-02-controls-v2/report.json), [loose-budget bypass](evidence/2026-11-02-controls-v2/zero-loop.png), [tight-budget rejection](evidence/2026-11-02-controls-v2/tight-zero-loop.png), [conditional completion](evidence/2026-11-02-controls-v2/conditional.png). All six recorded source hashes matched the files when evidence was copied.

Correction history: the first 17-case fixture labeled one blocked route "unreachable", but a detour existed through the second row. Independent review caught the mistake. The v2 fixture blocks columns 2 and 3 across both rows, preventing both walking and the two-cell rightward jump (`MazeStage.tsx:964`). The previous report is retained as superseded evidence; it does not prove unreachable-target coverage. The corrected fixture was rerun through all 17 cases.

Final run: 16 controls passed; `zero-loop` failed with actual completion. Three tight-budget cases passed: intended loop, equivalent two-move loop, and rejection of the zero-loop bypass. Sequencing passed; overshoot and unreachable target were rejected. Correct conditional programs passed two deterministic gaze schedules; always-move, always-wait, and reversed branches were rejected. These are finite synthetic controls, not randomized generalization or full lesson proofs. Zero page errors, runtime-error events, and blocked API/external request attempts were reported across all 17 cases.

Verification output observed:

```text
pnpm typecheck: api typecheck: Done; client typecheck: Done (exit 0)
pnpm build: ✓ built in 7.86s (exit 0)
pnpm validate:lessons: OK — all 40 project(s) valid (exit 0)
fixture tsc --noEmit: exit 0
node --check probe.mjs: exit 0
browser probe: 16 PASS / 1 FAIL (exit 1; retained zero-loop finding)
```

Build emitted warnings about stale Browserslist data, Blockly default exports, mixed static/dynamic imports, and chunk sizes; validation emitted five teacher-key warnings. The initial sandboxed validation hit a local tsx IPC permission error; rerunning the same validation with approved escalation completed. The initial fixture typecheck caught a ConsoleEntry union access error, which was fixed and rechecked. No claim that the overall experiment gate is green.

Loop execution and rejection controls are demonstrated. Semantic use of required blocks is not guaranteed by the product's structural gate. Keep the failing negative control visible; reject generated lesson configurations that permit it. Do not alter product completion rules as part of this pilot.

`static-controls.ts` also passed 9/9 calibration controls: real ProjectSchema acceptance/rejection, an independently specified question answer key, multiple correct flags, missing feedback, and local-asset existence/path containment. Its positive asset control is the existing props catalog resource; it does not decode or visually validate images. A single independently specified question is not a general semantic judge.

Before freezing the evaluator, connect these checks to generated lesson configurations rather than only fixed synthetic controls, establish independent expected answers for held-out questions, and test asset rendering. Tight-budget, conditional/sequence, unreachable-target and valid-alternative controls now exist. Conditional schedules must include both meaningful branches; do not claim perfect safety or liveness from a small random sample. Full lesson pedagogy and visual review remain outstanding.

Budget: user answered `5`; assistant recorded an interpretation of US$5 maximum for model calls. Spent by this pilot: US$0. Exact generation model and educator reviewer remain unset. Do not claim the 36-output comparison fits this cap without calibration.
