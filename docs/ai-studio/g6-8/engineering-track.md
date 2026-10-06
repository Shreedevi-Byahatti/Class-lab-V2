# AI Studio · Grades 6-8 — engineering track

Companion to [`DESIGN.md`](./DESIGN.md). Blast-radius classes per CLAUDE.md §2;
every `api/` touch runs the release-verification protocol; every C item gets
the adversarial critic pass + a written rollback; every AI item gets quality +
child-safety + cost evals.

**The ordering law, learned next door:**
> The capability ships **before** the lesson that needs it. Grades 3-5 specced
> four lessons against a `.strict()` `TrainerConfig` surface that was never
> built; those specs are not "close", they are unauthorable, and that module
> has been frozen at 5 of 9 lessons since (`../STATE-2026-09-22.md` §1).

---

## 0. Honest starting position

**What already exists and is genuinely useful:**

| | Where | Note |
|---|---|---|
| Python runtime | `client/src/lib/pyodide.ts` | main-thread Pyodide + Pillow, with a SharedArrayBuffer interrupt byte so a runaway loop can be killed |
| Code-lesson surface | `sidebarMode: "codeLab"`, `FilesPanel`, `CodeLabSidebar`, `runOutputs.ts`, `outputInRail` | proven on `hero-comic-studio` (ageBand 7-8) and `planner-blocks` |
| **Student-facing AI, already live in production** | `api/_routes/play.routes.ts` | `POST /play/ai/chat` `:468` · `/play/ai/image` `:350` · `/play/ai/prompt` `:844` · `/output` · `/outputs` · `/upload`, all `requireStudent` |
| Teacher AI | `api/_routes/ai.routes.ts` | prompt · code · explain · chat |
| Image + video generation | `api/_routes/tools.routes.ts` | `/image`, `/video/submit`, `/video/poll` — **teacher-auth only** |
| Spend caps | `api/_utils/limits.ts` | 50¢ lifetime/student, 600¢/day/teacher |
| Personas | `api/_generation/aiAssist.ts` | hardcoded **grades 9-12** — for once, roughly right for this band |

**What does not exist, and Module 7 cannot start without the first four:**

1. **A bridge from the child's code to a model.** Today Python cannot call a
   model; `hero-comic-studio` generates images through the *UI*, then the file
   lands in the Pyodide filesystem. Module 7 **lesson 1** is "call a model from
   your own code."
2. **Structured output** (schema-constrained JSON). M7 L2.
3. **Tool / function calling.** M7 L4-L5, the centre of the module.
4. **Budgets that fit.** 50¢ *lifetime* is off by orders of magnitude, and the
   counter is in-instance memory on multi-instance serverless.
5. **An eval runner.** M8's entire second half.
6. **Cost and latency telemetry visible to the student.** M8 L7.
7. **Audio / music generation.** M9. Nothing exists.
8. **Student-side video at length + a timeline assembler.** M9. The biggest new
   UI in the band.
9. **E10 — the written child-safety case.** Gates all three modules.

---

## 1. The gate that governs everything: E10

NORTH-STAR H5 permits child-facing AI "only behind the written safety case and
evals". Grades 3-5' module 7 escaped it by construction — client-side,
non-generative, nothing leaving the device. **No module in this band escapes
it.** Lesson 1 of module 7 is a twelve-year-old's code calling a language model.

Two things make this less bad than it sounds, and one makes it worse:

- E10 has been scheduled since the Grades 3-5 track was planned and is
  **still unwritten** — so it is already the oldest blocker on the board.
- The student chat and image routes **are live in production today**, without
  it. E10's first job is therefore to regularise what is already shipping, not
  only to unlock what is new. That is a reason to write it regardless of this
  band.
- Worse: this band's usage is not a supervised single prompt. It is **the
  child's own code, calling a model in a loop, with tools that do things.**
  The safety case has to cover autonomy and blast radius, not just content.

**E10 is the critical path and nothing else in this document can start ahead of
it except G1a and G9.**

---

## 2. The architectural problem, and the answer: fixtures

ClassLab's pedagogy is forcing-by-construction plus headless proof — a gate the
child cannot pass without the concept, asserted in CI. **A model breaks both.**
It is non-deterministic, it costs money per run, and CI cannot call it.

> **The answer: record, do not fake.** Every lesson ships a **cassette** — a
> set of *real* recorded model responses captured at authoring time, including
> the malformed, the wrong-tool and the confidently-false ones. The child's
> code is graded against the cassette, deterministically, offline, in CI. Live
> calls are for the experience; the cassette is for the proof.

This is the never-fake doctrine adapted rather than abandoned. Grades 3-5
authored *datasets* and proved the outcome through the real engine; this band
authors *transcripts* and proves the outcome through the child's real code.
Nothing is invented — every fixture is a response a real model actually gave.

Consequences, all of them good:
- `eval` runs in CI, free, offline, deterministically.
- **Every lesson can guarantee the child meets the bad case.** L5's wrong-tool
  call is not "hopefully it misbehaves today" — it is a recorded misbehaviour
  that always arrives.
- Rule **R3** becomes enforceable: the gate tests the child's parser, validator
  and guardrail, never the model's output.
- A lesson whose gate depends on a live model response is rejected by the
  validator, by construction.

---

## 3. Phase 0 — unblock Module 7

| # | Item | Class | Notes |
|---|---|---|---|
| **G0** | **E10 — the written child-safety case + evals**, extended to cover autonomous/tool-using use by a minor, plus the NORTH-STAR H5 amendment | **doc gate for everything below** | Also regularises the already-live student chat/image routes. Start now; it is the critical path |
| **G1** | **`classlab.ai` — the model bridge callable from the child's Python** (and JS): `ask()` returning text, over the existing `POST /play/ai/chat`, with an in-lesson call ceiling and a hard client timeout | **C + AI** | CLAUDE.md gotcha: worker AI RPCs have **no client-side timeout** today — a hung call freezes a kid's Run with no recovery. Do not repeat it |
| **G1a** | **The cassette layer** — record/replay of real model responses; `eval` runs against cassettes offline (§2) | tooling | **The load-bearing item.** Can be built before E10 closes, since recording is done by an adult at authoring time |
| **G2** | **Structured output** — schema-constrained JSON, exposed as `ask_json(schema)`, with validation errors surfaced to the child rather than swallowed | **C + AI** | M7 L2. The lesson needs the *failure* path too, so the API must be able to return a malformed response, not hide one |
| **G3** | **Tool calling** — the child registers a Python function, the model chooses to call it, the runtime dispatches it in the Pyodide sandbox and returns the result | **C + AI** | M7 L4-L5, the module's centrepiece and the largest single build. Arguments crossing the boundary are **untrusted input** |
| **G4** | **Budgets, re-sized and durable** — per-module allowance, per-student and per-room ceilings, teacher top-up, and accounting that survives multiple serverless instances | **C (money)** | Blocks L1. The 50¢ lifetime cap is not a tuning problem, it is a different design |
| **G5** | **Ship-lesson capability, built FIRST** — the Agent Card / handover doc, its export, and the week-later report surface | B | **D3.** The Grades 3-5 portfolio project (Drop Day + the Ghost Map) had its platform work scheduled LAST and was never reached; the module is still 5 of 9. Build the last lesson's dependency before the middle lessons' |
| **G6** | **The engineering logbook** — one append-only ledger across all 30 classes, modelled on `client/src/lib/doodle/` (`fold.ts`), extended for cards, suites, costs and logs | B | Chosen over `blipCarry`: newer, evidence-shaped, already survives a change of device |
| **G7** | **Lesson/stage surface for code-plus-agent lessons** — extend `codeLab` with a run log, a tool-call trace and a cost readout | B | The trace view is what makes L5-L6 teachable at all: an agent you cannot watch think is an agent you cannot debug |
| **G8** | **`scripts/eval-agent.ts`** — runs every lesson's starter code + cassette and asserts the teaching outcome before the JSON is written | tooling | The `eval-trainer` law, for this band |
| **G9** | **Validators for this band**: code-runs check · no-gate-depends-on-a-live-call · every AI step declares a proven cost · reading level **up** not down · the four Grades 1-2 checks (vocab, assessment, pacing, titles) rescoped | tooling | The four G1-2 checks are engine-agnostic and each exists because of a shipped defect. Adopt on day one rather than earning them again |
| **G10** | **Playthrough harness** — opens every step in a browser and finishes it | tooling | Four Grades 3-5 steps once shipped that **no input could complete**, through typecheck, validate and eval all green |
| **G11** | **Catalog wiring** — `coding-g6-8-paid` + the three modules + **the `courses.json` listing** + entitlements | **C** | Ids freeze at first publish (ADR-001). The missing-`courses.json` orphan bug already bit math-g5/g6 |
| **G12** | **Teacher layer renders on the new surface** — verify once, at the start | B | Grades 3-5 authored 51 `teacherKey` lines of which 36 were unreachable, because the stage fell inside `isMathStage` (`ProjectWorkspacePage.tsx:2097`) |

**Critical path:** `G0 ─► G1 + G4 ─► G2 ─► G3 ─► L1 authored`, with
G1a/G8/G9/G10 in parallel and G6/G7 before L2.

**G5 is deliberately NOT last.** Per `DESIGN.md` D3, the ship lesson's
capability is built before the middle lessons', because when a module runs out
of budget the thing it should be missing is a middle lesson, never its
portfolio project. Each module's artifact is declared through `outputs` so
that curriculum v2's portfolio surface (a first-class project with its own
shareable link, future release) can pick it up without re-authoring — but **no
module is blocked on that surface, and no lesson copy promises a link until
sharing ships.**

---

## 4. Phase 1 — Module 8

| # | Item | Class |
|---|---|---|
| G20 | **Eval runner** — the child's own cases, a grader (exact / contains / rubric / model-as-judge), a pass rate, and a stored run history so L6's regression is visible | B + AI |
| G21 | **Cost and latency telemetry surfaced to the student** — per call, per run, projected per user per month | B |
| G22 | **Model switching** in-lesson, so L7's cheaper-model comparison is real | **C + AI** |
| G23 | **The AI feature runs inside the child's own module-6 app** — the integration seam between this band's app-building track and the AI track. Scope this early; it is easy to discover late | B/C |

## 5. Phase 2 — Module 9

| # | Item | Class |
|---|---|---|
| G30 | Student-side long-form video generation + budgets + moderation | **C + AI** |
| G31 | **Audio / music generation** — nothing exists. Evaluate fal audio endpoints first | **C + AI** |
| G32 | Mic capture for the child's own narration (no voice cloning, ever) | B/C |
| G33 | **Timeline / assembler stage** — clips, audio, titles. The biggest new UI in the band | B |
| G34 | Consistency tooling — seeds, reference locks, an iteration log | B |
| G35 | Release kit — in-room playback + a durable exported file (sharing is disabled product-wide) | B |

**§5 is larger than §3 and §4 combined.** If Module 9 must ship on schedule,
choosing **one** of film or EP is the decision that makes it possible.

---

## 6. Verification expectations

- **Bridge and tools:** typecheck/build green; driven in a browser with
  screenshots; **a hard client-side timeout on every model call**, proven by
  test; no authored runtime numbers anywhere.
- **Content:** `validate:lessons`, `eval-agent`, the rescoped Grades 1-2
  checks, and the playthrough harness green on every lesson.
- **Any `api/` touch:** release-verification protocol against the Vercel
  preview before merge; schema-diff empty; written rollback.
- **Workflow:** local → Suneet review on local port → staging → production.

## 7. Items surfaced by the master positioning doc

| # | Item | Class | Notes |
|---|---|---|---|
| G40 | **Junior vs Concy.** The master doc names the child's AI mentor **Junior** ("Socratic by design, it will not write the code"); the live platform persona is **Concy** (`api/_generation/aiAssist.ts`, the student chat route). Resolve before any lesson copy is written | B | ADR-001 id-freeze risk. `DESIGN.md` §1.1 makes the Junior/model distinction load-bearing in M7 L1, so the name has to be settled first |
| G41 | **The weekly visible signal.** Every lesson names what leaves the room (D5); the churn window is weeks two to four of every module. A surface that captures and shows that per-lesson artifact to a parent | B | Named in the risk register as an unbuilt platform gap, not just a content habit |
| G42 | **The week-later report-back** after M7 L10 — a place for a real person's answer to land, outside the 45 minutes, read at the start of M8 L1 | B | Without it, "saves somebody real time each week" is a claim rather than the outcome |
| G43 | **Under-13 provider limits.** The master doc's open items include COPPA review and *"provider age limits on generative AI tools, which needs education agreements or a walled-garden layer."* Grades 6-8 spans 11-14, so part of the band is under 13 | **C + AI** | Folds into G0. It may constrain *which* provider can serve this band at all, which is a procurement question, not only an engineering one |
| G44 | **Re-entry.** A child joining at class 76 has no path in; the risk register names this as a weekly operational reality with nothing designed | B | Out of scope for these three modules, recorded so it is not rediscovered |

## 8. The four questions that decide the schedule

1. **When does E10 get written, and by whom?** Nothing ships until it exists.
2. **What is the per-child AI budget for this band?** A business decision that
   sets the ceiling on every lesson design in modules 7-9.
3. **Film or EP for Module 9** — or both, at roughly double the Phase 2 cost? **Recommendation: Film first.** It carries the risk register's "make the outputs useful" fix, it is one of the band's two headline sellers, and EP needs music generation, which does not exist at all today.
4. **Grades 3-5 module 7 is 5 of 9 with its artifact unbuilt.** Both tracks
   want the same weeks.
