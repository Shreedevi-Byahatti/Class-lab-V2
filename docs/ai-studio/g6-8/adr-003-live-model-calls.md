# ADR 003 · The model is real: live calls for the run, recordings for the check

**Status:** PROPOSED, 2026-09-24. Needs Suneet's review before any code, because it is
C-class (AI + money + an API contract) and it is the E10 critical path (DESIGN.md §7.1).
**Decides:** where a G6-8 child's model calls go, how a step is still graded
deterministically, and what has to be true for child safety before the first live call.

## Why

**Suneet, 2026-09-24, on the benchmark fix plan:** *"the module is about AI, and need to
show real usage, so cant fake it."* And: *"we will figure out the credit spend separately,
but while designing, dont restrict the real work because of that. kid's learning is more
important, and parent wont pay for fake calls."*

DESIGN.md R1 always said *"live calls give the experience; the cassette gives the proof."*
Only the second half was built. What a child meets today, measured on this branch:

| | What the child's code talks to |
|---|---|
| **Module 7** (14 model-calling steps in 8 lessons) | A recording replayed **by call order**. It cannot hear the prompt: in `agent-l3` ("the prompt is source code"), editing the prompt changes nothing, which is the lesson's own claim, undone. In `agent-l9`, the recording calls `do_job` whatever the child named their tool. |
| **Module 8** (10 lessons) | **One** lesson has a model step (`m8-l3`). In L4-L9 the replies are **string literals in the starter**: `m8-l5`'s `SUITE` carries each case's `"reply"`, and `m8-l6`'s `RUNS` holds three hard-coded runs. The child writes an eval suite for a feature that is never called. |

No page claims these replies are live. The M7 pages say they are "a real recording". But
the module promises a child who engineers *with* a model, and on this evidence they don't.

## Decision

### D1 · Every model call in a G6-8 Run is live

`ai.ask`, `ai.ask_json` and `ai.step` go to the real model, in student and teacher
sessions alike. Use the **same model the recordings were made with** (`OPENAI_MODEL`,
default `gpt-4o-mini`). A lesson that teaches "what this model does" must not run a
different one.

- **Transport.** `AgentSession` already has a `live` mode with an injected `LiveSource`
  (`client/src/lib/agent/session.ts:35,55`). The seam exists; nothing calls it yet.
  - Add `POST /api/play/ai/agent` (student) and `POST /api/ai/agent` (teacher preview).
  - Body: `{ projectId, taskId, kind: "text" | "json" | "step", prompt, tools }`.
  - Reply: the existing `CassetteResponse` shape (`text` / `json` / `tool_call` / `error`),
    so the child's program cannot tell a live reply from a recorded one by its shape.
- **Tools are the child's own.** `@ai.tool` sends the function's real name, docstring and
  parameters (read with `inspect.signature`) to the bridge. The model sees what the child
  wrote, loose types included: M7 L5 needs the model to be free to misuse them.
- **R2 is unchanged.** The server does not repair JSON, validate arguments or reject an
  invented tool, just as the session does not today. A live model misbehaving is the
  curriculum, not a bug.
- **A hung call must not freeze a Run** (CLAUDE.md §7). Add a client timeout on every live
  call. On timeout the program receives an `error` step (status 504), the same shape M8 L8
  teaches a child to handle. Nothing is swallowed.
- **Runaway protection stays** (`maxCalls`, default 12 per Run). It exists to catch a loop
  with no exit, which is a correctness bug. It is not a budget control.

### D2 · Grading still runs on recorded replies: the check run

A live reply is different every time, so a gate on live output is either flaky or a gate
on the model, which R2 forbids. So every Run of a model-calling step is **two runs**:

1. **The live run.** The child's program against the real model. This is what the child
   reads, what writes their output files, and what they keep.
2. **The check run.** The same program against the step's recording, in a reset
   interpreter and filesystem. The eval harness already does this reset program by
   program (`scripts/eval-agent.mjs`). Only this run is graded.

The output rail shows both, labelled:
- **YOUR RUN**: live;
- **THE CHECK**: recorded replies, including the ones that break programs.

This makes the R1 guarantee honest, not luck. If today's live reply was well-formed and
the child's parser never got tested, the check still meets the malformed reply and says
so: *"Your program worked on today's reply. Here is a real reply that broke it. Does your
code survive this one?"* Working engineers call that a fixture, and it is worth teaching
by name.

The harness is unchanged in kind. `eval:agent` proves the check run, which is the only run
that grades. CI never calls a model.

### D3 · Module 8 runs on the child's own cases, for real

This is fix #8 of the benchmark plan, now doable honestly.
- **L3** writes `eval_cases.json` (it already does).
- **L4-L7 read that file** (via `carryFiles`) and call the model on the child's own notes:
  - L5's pass rate is the child's real number;
  - L6's wobble is three real runs of their own suite;
  - L7's cost comes from the **real token usage** the server returns with each reply.
- **Figures that quote numbers** (`m8-regression`, `m8-cost-model`, `m8-pass-rate`) show
  the child's run, or show no number at all. A number the child did not produce is not
  shown as theirs.
- **The check run** stages the lesson's fixture suite and its recorded replies, so the
  gate stays deterministic. The live run uses the child's own suite.

### D4 · `agent-l3` and `agent-l9` (fixes #11 and #10)

- **agent-l3** needs no special mechanism. Live, the prompt edit changes the output,
  because it is real. The check run grades the engineering (the format line was added, and
  the reply is parsed), never whether the model complied.
- **agent-l9.** The model sees the child's real tool name, so re-keying the recording
  disappears.
  - The starter also **provides one risky tool** (in the style of L7's `send_message`), so
    the check has a real, recorded unsafe call to catch.
  - That turn is **recorded fresh** with `scripts/record-cassettes.mjs`, with true
    provenance.
  - No recording is edited or renamed (memory rule: recordings keep true provenance).
  - The existing `tool_not_run` gate then works on a real call.

### D5 · Child safety: required before the first live call to a student

**Measured:** the existing student AI routes (`/api/play/ai/chat`, `/ai/prompt`) have **no
moderation**. Their only safety line is a system-prompt redirect
(`api/_generation/aiAssist.ts:201`). That was a known risk for a chat helper. For a child's
program sending arbitrary text in a loop, it isn't enough.

1. **Moderate both directions** on every live call:
   - the prompt before it is sent, and the reply before it is returned;
   - a flagged call returns an `error` step (status 400, "blocked by the safety filter"),
     which the program sees and the teacher log records;
   - the message is plain and not shaming.
2. **System prompt** for the agent route: the audience is 11-14; no personal data; refuse
   out-of-scope content. It is recorded with the prompt version, and it is part of the
   cassette provenance.
3. **Teacher visibility:** every live prompt and reply goes to `student_events`
   (`ai_call`, with `projectId` and `taskId`), readable in the teacher report.
4. **A per-room teacher switch, "Live AI off".** Runs then use recordings only, under a
   visible banner that says so. It never switches silently: honestly degraded beats faked
   live.
5. **Not an engineering decision; needs Suneet or legal.** COPPA and the model provider's
   age terms for under-13 learners (the band spans 11-14). DESIGN.md §7.1 names this as
   the critical path. This ADR does not settle it, and no student-facing live call ships
   until it is settled.

### D6 · Cost is accounted, not designed around

Per Suneet, cost is a separate workstream and does not shape these lessons.
- Every live call is still accounted through the existing `reserveSpend` / `noteSpend`,
  so the separate workstream has real numbers.
- **Blocker to raise, not a constraint to design around:** the student cap is **50¢
  lifetime** (`api/_utils/limits.ts:32`). One class of M7 at this design will hit it. It
  must be re-sized for this track (engineering-track G4) before students get live calls.
  Until then, the teacher-preview route is the only live surface.

## Phases (each lands on `agent/*`, is proven on staging, and ships through a PR)

| # | What | Class | Proof |
|---|---|---|---|
| P1 | Agent route (text + json) + moderation + event log + client timeout; **teacher preview only** | C + AI | route tests; a staging smoke that makes real calls; a moderation test with known-flagged input |
| P2 | Live tool calling (tool schemas from the child's functions) | C + AI | runtime tests; M7 L4-L5 played live on staging |
| P3 | Two-run Run: live run + check run, both shown in the rail | B | `eval:agent` unchanged and green; `playtest:agent:all`; screenshots of both panels |
| P4 | M8 L4-L7 on the child's own cases, and data-driven figures | A + B | carry-path play on staging with a child-written suite |
| P5 | agent-l3 copy; agent-l9 risky tool + fresh recording | A + AI | the harness gate on the new real recording |
| P6 | Room "Live AI off" switch | B | play with the switch on and off |
| — | **Student-facing live calls** | — | **only after D5.5 is settled and G4 re-sizes the cap** |

## What does not change

- Recordings stay, for the check run, CI and the harness. `eval:agent` never calls a model.
- R2: no gate reads live model output.
- The recorder's honesty rule: a turn that does not show the property the lesson needs is
  reported unrecorded, never saved.

## Rollback

- P1-P2 and P6 are additive routes and flags. Reverting the merge removes them.
- P3 is client-only. Reverting restores replay-only Runs.
- No migration is planned. If D5.3's event payload needs a new column, that gets its own
  expand-only migration, flagged in its PR.
