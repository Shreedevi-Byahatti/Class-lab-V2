# Modules 7–8 · Assets, activity states and dependencies (v2)

v2, 2026-10-09. No assets have been generated, no recordings captured and nothing built. "Supported today" means found in the code, not browser-verified. Runtime facts come from `runtime-probes-2026-10-09.md`.

## 1. Art direction (a proposal: approve it through a 3-image sample first)

**Style:**
- Painted, warm and grown-up (11–14), within the ClassLab palette, set in Indian school life.
- **No mascot.**
- **No legible text inside images.** Every word is rendered by code.

**Cast:**
- **Mrs. Iyer:** class 7B teacher, 40s, glasses, cotton saree or kurta.
- **The learner:** shown over-the-shoulder, by their hands, or in silhouette. No fixed face or gender.
- **Riya and Aarav:** 7B classmates.
- **Others:** the principal; a parent; a younger cousin.

**Sets** (reused, to keep the world coherent and the cost down):
- the staffroom desk;
- the 7B classroom;
- the learner's desk at home;
- the school bus;
- the computer lab;
- the canteen;
- the noticeboard;
- the dinner table.

**Framing** (the kit's 2026-10-09 rule):
- Show the complete, sharp image, with a scene-colour extension; never cover-crop.
- Keep subjects in the central safe area, about 60% × 70%.
- Put overlay lines (at most two) on a lower-third contrast band.
- Check against the **actual codeLab LabConcepts canvas**, which isn't measured yet: narrow desktop, 1024×768, 1180×820, 1366×768 and large desktop, with the sidebar open and closed.

**Process:**
- One brief per image.
- Inspect every generated image and its rendered crop.
- **Sample first:** M7 L1's O1 (opener), S (mid-lesson) and R (payoff) are rendered and approved before any batch.
- No paid generation without your approval.

## 2. Story-turn image plan

**Image types:**
- **O** = opener (onboarding, slide 1). Slide 2 sits on O, or on O2 where one is listed. The mission card is coded.
- **M** = a story turn inside the lesson, at its teaching step, with the next beat carrying the teaching.
- **R** = recap payoff.
- **↺** = a reused scene, with a different overlay line, used where the moment truly shares the scene.

| Lesson | O (opener) | M (in-lesson turn: step · kind) | R (payoff) | Keep visible |
|---|---|---|---|---|
| M7 L1 | Mrs. Iyer, 10 p.m., stacked papers (+O2: laptop beside the 7B timetable) | S6 · *discovery*: textbook beside a laptop question card | Mrs. Iyer reading the check entry, slight smile | Faces; book plus card together |
| M7 L2 | Mrs. Iyer frowning at a printed question (+O2: learner's notebook) | S4 · *new request*: Mrs. Iyer pointing at the classroom clock | Rules card on the staffroom board | The clock; the card |
| M7 L3 | Question card on the class screen | S6 · *consequence*: a student answering before Mrs. Iyer finishes (↺ O with a new line) | Two cards side by side | Screen; both cards |
| M7 L4 | Game screen filled with text | S6 · *consequence*: Riya tapping all four buttons, none right | Neat card, 4 buttons | The buttons |
| M7 L5 | Mrs. Iyer comparing a card with the book | S6 · *new request*: she holds up the textbook, "Use this" (↺ O) | 📖-badged card | Badge, book |
| M7 L6 | Laptop with a speech-bubble shape and a crash bar | S5 · *discovery*: a request slip "ch. 12" beside a shelf ending at 6 | The loop on a whiteboard | Shelf numbers (drawn as spines, no text) |
| M7 L7 | The Friday sheet with five empty boxes | S3 · *consequence*: Riya and Aarav trying the five questions at tiffin | The filled sheet | The players; the sheet |
| M7 L8 | Phone glowing at 2 a.m. | S5 · *new request*: Mrs. Iyer's phone, "Approve?" shape | 🔒 seal plus stamp | Phone; seal |
| M7 L9 | Desk of sticky notes | S5 · *discovery*: the teacher grinning, trying to break it | Sealed quiz on the desk, morning | Teacher; the quiz |
| M7 L10 | The adult with a phone | S4 · *discovery*: a teacher pausing at the screen while the learner watches | The handover (hands, laptop) | The pause; the hands |
| M8 L1 | Dinner table, printed quiz | S6 · *new request*: Riya writing a new question at night | Cousin playing on a tablet | Riya's notebook; the tablet |
| M8 L2 | Riya on the bus, ❌ on her phone | S5 · *new request*: Riya, "say it like a friend" (↺ O) | Riya relieved | Her face; the phone |
| M8 L3 | Aarav at a frozen screen | S5 · *discovery*: Aarav tapping Hide | Aarav smiling at the "thinking" panel | Finger on the button |
| M8 L4 | Mrs. Iyer, arms folded | S6 · *discovery*: Mrs. Iyer circling a failing row | Mrs. Iyer reading the table | The circled row |
| M8 L5 | One sheet, two stamps | S6 · *consequence*: the learner and teacher comparing stamps over the textbook (↺ O) | The learner holding two stamps | Stamps; book |
| M8 L6 | Two score sheets | S6 · *new request*: Mrs. Iyer asks "better?" (↺ O) | Pointing at overlapping bars | The bars |
| M8 L7 | The principal at the lab door | S6 · *discovery*: the canteen counter with pre-made snacks | The principal with the estimate | The snacks; the page |
| M8 L8 | 7B with error banners | S5 · *consequence*: the clock near the bell, the spinner still turning | The class carrying on | Clock; spinner |
| M8 L9 | Boastful box vs honest box | S4 · *discovery*: the teacher picking up the report card | The card on the noticeboard | The card |
| M8 L10 | Ribbon, two players | S4 · *discovery*: players at the screen, the learner silent | Players laughing, card visible | Players; card |

**Totals:**
- O: 20, plus 2 O2.
- M: 15 new, plus 5 reused scenes.
- R: 20.
- That gives **57 new paintings**, plus 20 thumbnails cropped from O (each crop inspected).
- There is no existing G6–8 art. TTM and G1–2 art belong to a different age group and world.

**[Open]:** the batch size is your decision **after** the 3-image sample.

## 3. Diagrams (coded SVG; no generation)

**Reuse candidates** (inspect before using): the 35 figures in `client/src/components/concepts/AgentDiagrams.tsx`, notably:
- `agent-call`;
- `agent-json-wrapped`;
- `agent-tool-loop`;
- `agent-chain`, `agent-chain-decay`;
- `agent-guardrail`;
- `m8-five-states`;
- `m8-eval-case`;
- `m8-four-graders`;
- `m8-regression`;
- `m8-cost-model`;
- `m8-fallback`;
- `m8-results-panel`.

**New diagrams:**

| Lesson | Diagrams |
|---|---|
| M7 L1 | `qm-journey`, `await-sends`, `finished-not-true` (copies the real Output panel), `three-routes` |
| M7 L2 | Need → setting |
| M7 L3 | Prompt builder; exact vs judgment |
| M7 L4 | Valid ≠ parsed |
| M7 L5 | Step types including `error` |
| M7 L6 | Branch plus feed-back |
| M7 L7 | Area model; paired outcome table; expected vs sampled |
| M7 L9 | Literal-check catches / misses / false alarms |
| M8 L1 | Reviewed vs AI cases |
| M8 L2 | Event → call → show |
| M8 L3 | Request-id lifecycle |
| M8 L4 | Coverage table |
| M8 L5 | Rubric plus reference review |
| M8 L6 | Per-case comparison with regressions |
| M8 L7 | Fingerprint inputs |
| M8 L8 | Late-reply timeline |
| M8 L10 | Independent vs regression |

**Rules:**
- Set the ink token explicitly.
- Never repeat the step title.
- Every count and label must match the copy.

## 4. Activity states

**The shared rules:**
- The sidebar ticks and the footer's "Next step" read **one** completion record.
- Replay is temporary: no new evidence, no XP, no log entries.
- Supported today vs new is marked on every table.

### A. Beats and choices

| State | Story / recap beats | Native quiz | Prediction | Choice / sort with reasons |
|---|---|---|---|---|
| Not started | First beat | Question 1, options shuffled (`ConceptBeats.tsx:1628-1645`) | None chosen; "Prediction, not marked" | Unplaced |
| Incomplete | Next | Unanswered questions block Finish | Next disabled | Check disabled |
| Wrong → retry | n/a | Misconception feedback; first-try kept | n/a | Card-specific feedback; selection kept |
| Correct | n/a | Explanation; selection kept | n/a | Accepted, in full colour |
| Change after success | n/a | Locked after answering | Locked after the reveal | Allowed; gate re-evaluated |
| Visible selection | n/a | The chosen option stays highlighted | Shown beside the result | Kept |
| Reload | Saved beat | Saved answers | Saved | Saved |
| Missing asset | Coded "image unavailable" placeholder | n/a | n/a | n/a |
| Valid but not the story | n/a | n/a | Any prediction | No single right sort where the criteria are the point |
| Recap text | **Composed from evidence** (identical replies, no issue found, prepared parts, REC-only) | — | — | — |
| Today | **Supported** (TTM beats; `activityLayout` in codeLab: **verify**) | **Supported** | **New** in codeLab | **New** in codeLab |

### B. Code and AI

| State | Python code step | REC card exercise plus check panel | Simulation | JS web page step |
|---|---|---|---|---|
| Not started | Starter | Starter; cards; panel disabled | Starter plus the provided outcome table | Starter page |
| Code error | Reworded, with the line. Missing `await` → coroutine plus RuntimeWarning plus "0 requests" (P2; console stderr display: **verify**) | Same | Same | Console error. Missing `await` → the request *started*; `[object Promise]` shown (J1) |
| Error step from the service | `ask()` → TypeError (P3); `step()` → `type == "error"` (P4) | Same | n/a | The bridge's error is shown with the fallback |
| REC with an edited prompt | Pre-call message; nothing sent | Same | n/a | Same contract for prepared questions |
| Wrong → retry | Gate reason updates | Misconception feedback; selection kept; **the same wrong answer never passes**; attempts counted; first-try shown to the teacher | Reason | Probe reason |
| Not-covered route | n/a | Pick the missing words **plus** tick "read every sentence"; no sentence required | n/a | n/a |
| Correct | Output stays | Accepted; Check Log entry | Counts equal the reference on the same table | Probe passes |
| Change after success | Re-gates; history kept | A new card, reply or excerpt version closes the gate | Re-run | Re-probe |
| Late or stale reply | n/a | n/a | n/a | Request id; a late reply is used only if current, not hidden and unchanged; offered, never replacing what's on screen |
| Reload / replay | Restored / temporary | Restored / temporary | Same | Same |
| Missing prerequisite | "Use the ready-made …", labelled, and recorded as provenance | Recording missing: production blocks the step ("practice not ready"); development shows a labelled fixture | n/a | Ready-made quiz, labelled |
| Valid but not the story | Parsed first time; identical replies; all held | Supported verdicts | Any honest count | No issue |
| Unlock | Gate | Correct judgment | Reference match | Probe |
| Today | Static validators **supported** (`pyodide.ts:714`, `:830`); check run (PR 4) **new**; live (PR 3) **new**; follow-up API **missing** (P8) | **New** | **Supported** (plain Python) | Web runtime **supported** (planner); bridge, request ids and switches **new** |

### C. Evidence

| State | Evaluation runner / results store | Unplugged | Teacher-reviewed text | Check Log |
|---|---|---|---|---|
| Not started | Planned list | Instructions plus example | Empty, with a prompt | "No checks yet" |
| Run | Each case: passed / failed / **unavailable (reason)**; header shows planned · ran · unavailable · passed of ran | Done tap | **Submitted** | Entry with run, reply hash, source version |
| Change | Test edit → a new test version; old results kept apart. After a fix, a rerun of the fresh set is **labelled a regression check** | n/a | Edit allowed; history kept | Never edited; "fixed (Lx)" or "practice repair" are added and linked |
| Review | n/a | n/a | The teacher marks it **reviewed** against the rubric in the room view (or shared-screen for the slice) | n/a |
| Valid but not the story | All pass; no issue observed | n/a | n/a | Passes count |
| Today | **New** | `unplugged` in stepFocus; codeLab **verify** | **New** (PR 1's PeekPanel shows only AI calls) | **New** |

## 5. Recordings (estimates; each batch needs your approval)

**The rules:**
- Capture the real model with the stated prompt, model, temperature and `max_tokens`.
- **No `requires` filter** on keyed exercises (`record-cassettes.mjs:16-21` would cherry-pick).
- Write keys after capture.
- The capture log holds the response id, created time, model and system fingerprint.
- **Recordings never stand in for learner-authored experiments.**

**First batch (M7 L1):** 5 calls, hard limit 7, about US$0.001. The exact spec is in `m7-l1-authoring-spec.md` §4. It needs excerpt v0.1 reviewed first.

**Later batches (rough):**
- **M7, about 50 more:** prepared ladder, shapes, tool and loop steps, chain, prepared break attempts.
- **M8, about 150–180:** prepared "new this week" explanations × voices, judge replies, 3 runs × 10 tests × 2 versions, fresh set, an odd reply.
- **Cost:** all are cents. The approval is about *which* calls are made.

## 6. Dependencies and risks

| # | Dependency | Needed by | State today |
|---|---|---|---|
| D1 | Live AI: route (PR 1), migration 022 (PR 2, **not yet run on staging**), client caller (PR 3), two-run Run (PR 4), validator ops (PR 5) | All LIVE steps; check runs | PR 1–2 pushed; PR 3–5 not started |
| D2 | Card contract (card → cassette; scoped pre-call check) | REC prompt steps | New |
| D3 | Check Log plus its persistence | All lessons | New |
| D4 | codeLab: beats, `checkpoint` quiz, onboarding (TTM precedent); verify `activityLayout` and `unplugged` | All lessons | Partly proven |
| D5 | **Web AI bridge** with request ids, persistence, SIM switches and quiz-game probes | All of M8 | New; **prove first** (M8 L2 slice) |
| D6 | Results store with coverage and versions | M8 L4–L10 | New |
| D7 | Carrying work across lessons and modules (settings, quiz, tests, policy), with ready-made fallbacks recorded as provenance | Most lessons | `carryFiles`: one file, within a module, Python only (`ProjectWorkspacePage.tsx:1106`, `:954`) |
| D8 | Excerpts: Science v0.1 drafted; subject review; then the other two | Keys, recordings | Draft only |
| D9 | Recording captures | REC | None fit; batch 1 specified |
| D10 | Art: a 3-image sample, then the batch | All | None |
| D11 | **Teacher view:** `teacherNotesHidden`, rubrics, submitted→reviewed, unresolved judgments, own-experiment status | All | Neither exists |
| D12 | Portfolio feature | Capstones | Not built |
| D13 | Surprise and call-count harness; budgets | LIVE | Budget knobs in PR 1 |
| D14 | Console stderr display; the real worker's request count and trace | M7 L1 debug | Shim probed (P1–P8); worker **not** probed |
| D15 | **Teacher-run mode** for adoption (a teacher runs the learner's agent to make a real quiz) | M7 L9–L10 | New |
| D16 | **Follow-up (feed-back) API** in the shim | M7 L6 step 6 | Missing (P8) |

**Risks:**
- **Infrastructure:** M8 rests on D5 and D6.
- **Pacing:** now protected by provided/written labels, but unmeasured.
- **Volume:** 154 questions, 3 excerpts, about 230 recordings, 57 paintings.
- **Under-13 live AI** depends on moderation and the teacher view (D11).
- **The adoption outcome** depends on cadence and the teacher-run mode, both open.
