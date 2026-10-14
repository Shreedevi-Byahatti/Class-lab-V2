# Batch 8.1 design: M8 L1 "Hatch's Voice" as a developer-only preview

Written 2026-10-14, before code, after Codex passed batch 8.0 Gate C. Scope
source: `step-by-step.md` Part B "M8 L1" and Part D row 8.1: "L1 as a ⟲R2
developer-only preview on simulation: no child completion, rewards or
publish".

**8.1 is not learner-ready.** Every buddy reply is the fake provider's,
badged SIMULATION. Nothing in the lesson counts as progress, XP, a reward or
a recap claim. Provider, moderation, caps, recordings and paintings are 8.2
decisions.

## Confidence block

**Verified (source):**
- `status: "draft"` blocks students in the client only (`lib/catalog.ts:100-111`
  `isStudentVisible`; `ProjectWorkspacePage.tsx:207`). There is no server twin.
- A lesson outside every module is not listed in any catalog (memberships come
  from `client/src/data/modules`).
- Steps lock only in strict order for students (`SproutSidebar.tsx:244-246`
  `strict = lesson.strictOrder && isStudentSession()`).
- Completion and XP pass through `markTaskComplete`, `markProjectComplete`,
  `markTaskWon` and `awardXp` (`store.ts:768, 1300, 1600, 1768`). Quiz XP calls
  `awardXp` directly (`ConceptBeats.tsx:311`, `LabConceptsPanel.tsx:762,1508`,
  `QuizModal.tsx:43`).
- The buddy routes need a student play token (`api/_routes/buddy.routes.ts`);
  `/api` is proxied to the local api in the vite dev server.
- The fake provider is deterministic (`api/_buddy/provider.ts` `simulatedReply`).

**Inferred:** a module-level "simulation preview" flag in the store, set by the
workspace while the lesson is open, catches every XP path, including quiz XP
that carries no project id.

**Guessing:** none needed for 8.1.

## Decisions

1. **Developer-only.** `voice-l1-hatchs-voice` has `status: "draft"` and belongs
   to no module, so no catalog lists it. Teachers and developers open it by URL. A student
   session may open it **only in a dev build** (`import.meta.env.DEV`, compiled
   out of production) and only because it carries `preview: "simulation"`; that
   is how the owned board reaches the student-only buddy route locally.
2. **Nothing counts.** A new lesson field `preview: "simulation"`. While such a
   lesson is open, the store's `markTaskComplete`, `markProjectComplete`,
   `markTaskWon`, `unlockConcepts` and `awardXp` do nothing. A banner on every step says
   so. `strictOrder` is off, so every step stays reachable without a
   completion record. The rail's forward door on a board follows the board's
   own validity.
3. **Prepared replies are generated, not written.** R1, R2, R3 and R3a-c come
   from the server's own `simulatedReply` (fake-buddy-1) run on the 8.0 practice
   cards, by `scripts/buddy-sim-fixtures.ts`, into
   `client/src/data/buddy/voice-l1-sim.json`. An api test fails if the file
   drifts from the provider. Each carries `mode: "simulation"` and a behaviour
   key (`answered` / `asked` / `hinted`) computed by the script, so the child's
   judgement is checked against what the reply actually does. In 8.2 the same
   ids become real recordings with keys written before capture.
4. **Prepared-board outcomes stay on the device** (`classlab.voice.v1` in
   localStorage, like saved quiz answers). They are option ids only, never child
   text. In 8.2 they move to server facts when completion becomes real.
5. **Meet My Buddy uses the real 8.0 routes**: `GET /state`, `POST /card` and
   `POST /turn` with one idempotency key per child action. Its reply shows mode,
   card revision and status. Every D3 state has its own copy: off-topic
   redirect, personal-detail refusal, harm, distress help path, unavailable
   with a retry on the same key, and the cap. **The step never completes in
   simulation.** It says so and offers "Continue the preview".
6. **Art.** No paid generation in 8.1. The three story slides, the payoff and
   the recap are **coded SVG illustrations** (`client/public/tiny/voice/*.svg`)
   and coded diagrams. Painted scenes (the plan's "Voice socket opening") are an
   8.2 decision with a cost estimate.

## What is deliberately not in 8.1

Real recordings (R1-R3c), live provider, real moderation, D5 caps, the daily
retention job, teacher view, L2+, and any child-facing publish.

## Built and verified (2026-10-14)

**What exists:** `client/src/data/projects/voice-l1-hatchs-voice.json` with 9 steps (42 min):
- the solo unplugged "Guess the Next Word";
- "Eye or Voice?" (5 beats);
- the **Two Ways to Help** board;
- Crew Check (Q1-Q3);
- "Ask, Then Wait" (4 beats);
- the **Fix the Buddy's Job** board (the debug step);
- the **Meet My Buddy** board (owned, real routes);
- Ready to Explain (Q4-Q8);
- an illustrated recap that reads the buddy from the server.

Supporting pieces:
- 3 coded story slides and a payoff still (`client/public/tiny/voice/*.svg`);
- 16 coded diagrams (`VoiceDiagrams.tsx`);
- `BuddyStage.tsx`;
- the store's simulation-preview guard;
- the rail showing "no XP" with no padlocks;
- a banner on every step.

**Gates:**
- `pnpm typecheck`, `pnpm build`;
- `pnpm validate:lessons`: 64 projects. The preview is enrolled in ALL five quality gates (titles, pacing, assessment, vocab, format) as its own cohort, and the new simulation-preview rule passes;
- `pnpm test:client` 269/269;
- api tests 119/119, including the fixture drift test and the option-list drift test;
- the ESM import check and `tsc nodenext`.

**Played** (`scripts/voice-playtest.mjs`, real Chromium, staging students through the local api on staging Supabase, fake provider, AI keys blank): **102/102** at 1366x768 mouse and 1180x820 touch, plus the dev-sandbox check. Evidence: `~/Downloads/hatch-m8-8.1-evidence/`, numbered per viewport. It covers:
- every story slide (pictures load) and every teaching beat (counted against the JSON);
- **Two Ways to Help:** the wrong buddy and a wrong reason, then the correct ones; the card draft; the rail's forward door; a reload keeps the picks.
- **Fix the Buddy's Job:** a wrong first verdict; a rerun judged wrongly by the job instead of the reply, then correctly; a second repair kept as history; a reload keeps both.
- **Meet My Buddy:**
  - private details in the card wording are refused;
  - the card saves as revision 1, and saving it unchanged mints nothing;
  - an off-topic question is redirected;
  - a network failure keeps the question and offers a retry on the SAME key, then the retry gets a SIMULATION reply with its card revision;
  - a question sent from an older second tab gets "chat changed";
  - a reload brings back the card and both answered questions;
  - distress gets the help path and the chat stops;
  - the step never completes.
- **Both quizzes:** wrong first, then right, with per-option feedback.
- **Recap:** reads card revision 1 and says "Not counted"; no line for home.
- **Nothing counted:** XP +0, 0 completions, 0 wins, no project completion, no concept unlocks.
- **A non-student session:** Meet My Buddy explains that it needs a student session and shows no chat.

**Reviewed by eye** at both sizes (contact sheets): fixed a false quiz-board distractor ("shorter": Buddy B's reply is longer), the "Two machines" labels colliding, the paper caption overflowing, the "You can now" overflow, the grey theme-forced inputs and the banner overlapping a tab.

## Not done, or not proven, in 8.1

- **Replies are SIMULATION, not recordings.** R1-R3c are generated from the fake provider; real captures, the provider (D1), moderation (D3), caps (D5) and the daily retention job are 8.2.
- **Art is coded SVG**, not painted. A painted "Voice socket" scene needs a yes and a cost estimate.
- **Prepared-board picks live on the device only** (localStorage), like quiz answers.
- **Not exercised through the UI:** `BUDDY_OFF` (proven on the deployed staging route in 8.0), the 429 cap, a refused OUTPUT, and a provider timeout (the fake provider has no runtime switch for these).
- **Student access exists only in a dev build.** A teacher can open the draft by URL in any build (it is listed nowhere); a student cannot outside dev. If this branch ever merges, the lesson stays unlisted and student-blocked, and every step still counts nothing.
- Not tested: a real iPad, Safari, classroom timing, cross-device saving.
- Staging rows: classes "M8 8.1 L1 preview (delete me)" (test students and their buddy rows).

**Not learner-ready. Not live-AI certified.**

## Codex review of `1f89a7c8` (2026-10-14) and fixes

| Severity | Finding | Fix (with a check that fails on the old content) |
|---|---|---|
| High | A child could jump straight to the recap and read "Three things you did" with three green ticks, with nothing done: a recap claim the 8.1 contract forbids | The recap claims nothing. The celebrate line and caption now describe the idea, not the child's work. "You can now" is replaced by **What this lesson practises**: a picture (`voice-practice-status`) that reads only what THIS DEVICE saved (Crew Check answers, the two prepared boards) with neutral markers, "finished here" or "not done here", and "PREVIEW, NOT COUNTED". It has no bullet ticks. `validate-lessons` fails any achievement wording in a preview's recap ("you did", "you can now", "today you", "now you have", "well done"…). `voice-playtest.mjs` adds a **fresh student who skips straight to the recap** at both sizes: 0 rows saved, no claim anywhere, "No Buddy Card saved yet", no line for home. |
| Medium | 4 of 8 quiz keys were the uniquely longest option (Crew Check Q3, Ready to Explain Q1, Q3, Q4) | Distractors rebalanced, with their feedback unchanged in meaning. `validate-lessons` fails a preview lesson whose key is the uniquely longest option. **Negative control:** on `1f89a7c8`'s JSON the new rules report exactly these 4 keys and the recap claims. |
| (found while fixing) | Prepared-board picks were stored under one device-wide key, so a shared device would show one child's practice status to another | `classlab.voice.v1` is now scoped per student and room, captured at module load, the same as saved quiz answers. |

After the fixes: typecheck, build, `validate:lessons` (64), client 269/269, api 119/119; `voice-playtest.mjs` **112/112** (102 earlier checks plus the skip-to-recap pass and the practice-status checks).

## Codex re-review of `8d8ace5e` (2026-10-14) and fixes

| Severity | Finding | Fix |
|---|---|---|
| Medium | The recap's practice status called Crew Check "not done here" unless all three answers were correct, although the quiz finishes a question by revealing the answer after the retry (`isCheckCleared`) | Each question now counts `correct \|\| revealed`, the same rule as `isCheckCleared`. The playtest adds a **revealed-answer pass** at both sizes: Crew Check Q1 wrong twice, so its answer is revealed; Q2 and Q3 right; the quiz saves `revealed, correct, correct`, and the recap says "Crew Check answered here" (1 row saved). |
| Harness | Timing races: runs could time out while the story or the lesson was still loading | Explicit waits replace fixed sleeps: `openLesson` waits for the lesson's banner and then the story button; slide pictures are awaited before they are judged; `dismissStory` waits for the overlay to go; `afterReload` waits for the lesson to load. `step()` CONFIRMS the live store's current step and re-confirms after a settle, because the lesson's own load effect could restore the stored step after a select (the race that stopped a run here). A quiz that never renders now saves a STOPPED screenshot. |

After the fixes: typecheck, build, client 269/269; `voice-playtest.mjs` **116/116 three times in a row** (112 earlier checks plus the 4 revealed-answer checks).

## Codex play review of the painted L1 (2026-10-14) and fixes

Codex played the current L1 (paintings included) from story to recap. It ran
116 checks with 0 failures, but found three presentation defects and one
teaching gap that those checks missed.

| Finding | Fix |
|---|---|
| The Fix-the-Job picture said "now it asks" before the child ran the repair, which gave away the outcome the board asks them to check | The repaired run is drawn as a dashed "?" captioned "run it to find out" |
| The success note read "with this job it it asked…" | Past-tense wording (`DID`) is used in the note and the history line, never the "It …" verdict labels |
| The no-session recap line ran off the canvas | Every recap line is word-wrapped. Real-data lines can reach about 55 characters, so they would also have overflowed; the fix covers them too |
| Teaching gap: L1 teaches that fluent words can be wrong, but the child never checks a claim | A new 3-minute board, **Sure Isn't True** (`check-the-claim`). Vik found two sure-sounding notes on Hatch's bench, and the child checks them against the buddy's notes (plants S1-S5). Note 1 says the opposite of the notes (proof S4 or S5). Note 2 is TRUE but not in the notes: the answer is "our notes don't say", and the feedback never calls it false. The notes are crew notes, never shown as buddy output, and the notes text comes from the server (drift-tested). The recap's practice status gains a row |
| Story fades mid-lesson | Board headers name the crew's mission ("Juno tries…", "Bo plugs in…", "plugged into Hatch's Voice"); the new board is set on Hatch's bench |

**Verified:**
- `voice-playtest.mjs` **146/146** at 1366×768 and 1180×820. Its new checks:
  - the new board, including wrong answers and a reload;
  - the repair picture no longer gives the result away;
  - no "it it";
  - four practice rows;
  - a measured overflow check (every SVG text box against its viewBox) on every recap beat and on the no-session recap.
- Gates: API 158/158, client 269/269, typecheck, `validate:lessons` (all quality gates), the ESM import check and the build all pass.
- Evidence: `~/Downloads/hatch-m8-8.2-evidence/l1-review-fixes/`.

**Still not done:** L1 remains a developer-only SIMULATION preview. It is not
learner-ready.

## Step 4 aligned with its board (2026-10-14, after Codex's replay)

**The problem Codex found:** Step 4's teaching picture showed a buddy claim
about leaves ("Plants drink water through their leaves"), but the board
checked two different notes that Vik found. **The fix:**

- **The picture now shows the board's own notes.** Step 4's beat uses a new
  picture, `voice-check-notes`. It shows the EXACT two notes the board checks,
  read from the same generated data (`voice-l1-sim.json`), so the picture and
  the board can never differ.
- **The source is labelled honestly:** "TWO NOTES VIK FOUND · NOT FROM THE
  BUDDY".
- **No answer is given away.** The answer chips are blank: the same? the
  opposite? nothing about it?
- **The cactus case is kept.** It is true, but our notes don't say it, so the
  board's answer is "our notes don't say", and it is never called false.
- **The look-closely picture's made-up reply** is now labelled "AN EXAMPLE
  REPLY".
- **The rename.** The step was to be called "Sounding Sure Isn't Proof", but
  that is 25 characters and the rail fits 23
  (`scripts/step-title-check.mjs`): it would read "Sounding Sure Isn't Pr…".
  The step title is therefore **"Sure Isn't Proof"**; the beat's heading and
  the board's text say the full "Sounding sure isn't proof".
- **The "sounds sure" tags** now sit on their own note's corner. Before, the
  first tag floated between the notes and looked like it belonged to the second.

**New checks in the replay:** the teaching beat shows both notes and Vik's
label, with no leaves claim and no answer; the picture fits its canvas; the
board's notes match the picture's notes exactly. The earlier wrong-answer
paths and the reload are unchanged.

**Results:**
- `voice-playtest.mjs` **152/152** at 1366×768 and 1180×820 on three runs:
  two before the tag move and one after it.
- One attempt before those stopped without writing a log; its cause was not
  captured, and no failing check was ever observed.
- Gates: typecheck, `validate:lessons` (all quality gates), client 269/269,
  API 158/158, build.
- Evidence: `~/Downloads/hatch-m8-8.2-evidence/l1-step4-align*/`, `l1-step4-final/`.

**Still not done:** L1 remains a developer-only SIMULATION preview. It is not
learner-ready.
