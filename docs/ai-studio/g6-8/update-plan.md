# Update plan v2: rebuilding the 20 Grades 6-8 AI lessons as Quiz Master

**Goal:** rebuild Modules 7 and 8 **once**, so Suneet never has to work on these 20 lessons again.

**Inputs:**
- `redesign-quiz-master.md` (what to build, lesson by lesson);
- `teardown-2026-10-08.md` (why);
- `played-audit-2026-10-08-findings.js` (92 findings to close);
- `adr-003-live-model-calls.md` (the live-AI design, amended below).

**Status:**
- **v1:** reviewed by three independent reviewers (the child and 1:1 teacher; engineering and release safety;
  rework risk).
- **v2 (this document):** applies their findings and Suneet's answers of 2026-10-08. The redesign it builds is
  v2.1, which also applies a parent-and-fit review and a sign-off audit. Every change is listed in the review log (§9).
- Every engineering claim in this version was checked against the code on 2026-10-08, and is cited.

---

## 1. Why these lessons keep getting reworked, and what stops it this time

| What caused rework before (evidence) | What this plan does |
|---|---|
| **Product decisions changed after lessons were written:** published state, recordings vs live, what the child builds (this review, PR #155) | Every decision that shapes lesson text is closed **before** authoring (§2). An open one blocks its phase |
| **The first plan was written before the curriculum was read** (`1cab14d5`, the superseded plan) | The curriculum map is frozen in Phase 0 and signed off by Suneet |
| **Lessons were written before the machine could make them happen** (recordings; M-01) | Platform first, then each surprise proven live, then lesson text (Phases 1-2) |
| **The module shipped as text only, then figures were added in a second pass** that mixed formats (`b6d4e478` "text text text", `34e2a80d`) | The visual and format bar is in the Definition of Done from the first lesson (§6) |
| **Pages gave away the surprise before the child ran the code** (`b263f7bf`; A2-01) | "No slide or figure shows the surprise before the child's run" is a Definition of Done line |
| **All lessons were built, then reviewed,** so a systemic flaw meant 20 fixes | Pilots plus a batch-1 checkpoint, and every template change goes back to Suneet (§5) |
| **Owner preferences on record were overridden without asking** (Concy, teacher notes) | Recorded preferences are applied, and conflicts are asked, never assumed (§2) |
| **"Done" meant gates green** | One Definition of Done, including **real children** and **timed** hands-on (§6) |

---

## 2. Decisions

**Closed (Suneet, 2026-10-08):**
- live AI;
- one frozen build (Quiz Master);
- modules 3-6 assumed;
- rebuild in place;
- **lesson ids kept** (used in order as slots);
- a safety filter plus a teacher view;
- mostly 1:1 classes;
- one ready chapter per subject plus bring your own;
- no printables;
- no mapping guard;
- L10 of each module is a portfolio placeholder;
- step-dot skipping is allowed.

**Applied from Suneet's recorded preferences (tell me if any is wrong):**
- **No mascot for Grades 6-8.** "After 65 classes they have shipped a CLI tool and a deployed site; a character
  patronises them" (memory `lesson-visual-bar.md`). Concy does not speak in these lessons.
  - The story is carried by Mrs. Iyer's problem and by Quiz Master itself.
  - The catch-up is "Use the ready-made Quiz Master".
- **Teacher notes are written but never shown** (Suneet, 2026-10-08). Teachers often share their screen, so a note
  on screen would be read by the child.
  - Each teacher moment gets a brief 1-2 line note, stored in the lesson file in a field that nothing renders
    (`teacherNotesHidden`). The existing `teacherNote` field is shown on screen and is not used.
  - The notes appear only when Suneet adds a teacher-notes feature to the platform.
  - On the child's screen a teacher moment is a short instruction ("Ask your teacher to try to break it").
- **Step-dot skipping stays allowed.** The redesign's "navigation cannot skip" line is struck; the honest "Not done
  yet" screen stays.

**Decided by me as engineering defaults (low risk, reversible):**
- **Teacher moments are verbal** (the teacher says, the child does) in a 1:1 online class, so no teacher console is
  built. Where the teacher must run something, they use the lesson's own teacher preview.
- **Batches never reach prod one by one.** All rebuild work merges into an integration branch that goes to staging,
  and one swap PR takes the whole set to prod (§4).

**Answered by Suneet, 2026-10-08 (after v2):**
- **Under-13s may use live AI.** Parents want it: schools don't teach it, and their children already use ChatGPT and
  other tools. Student live calls are not blocked on a legal question. (The server switch `LESSON_AI_LIVE` stays as a
  safety lever, not a legal gate.)
- **All three ready chapters first:** Science, Maths and Social Science are written and proven before any lesson is
  built (Phase 2 waits for all three).
- **Art:** coded figures in every teaching step, plus one painted opening picture and a thumbnail per lesson.
- **One group for both modules:** the same paid group holds M7 and M8 lessons, so the child's saved work (settings,
  agent code, files) carries into M8 with no database change. The backend adds the M8 lessons to the group's
  unlocked list.

**Still open:**

| # | Question | Who | Blocks |
|---|---|---|---|
| Q3 | **Real children for the pilots:** 3 G6-8 students (one aged 11-12, one 13-14, plus one more) with their teacher, timed. Who arranges it? | Suneet | Phase 3 |
| Q4 | Who on the content team writes the three ready chapters? | Suneet + content | Phase 2 |
| Q7 | **Classes 75 and 85** (the L10 placeholders) until the portfolio feature exists. **Proposed** (from the parent-and-fit review, using the sales doc's "make the parent the first user"): class 75 = family test (a parent plays Quiz Master while the child watches silently and logs what goes wrong); class 85 = report-card reading (the child reads the card aloud, then the parent tries "Why was I wrong?"). No platform work. Accept, or another use? | Suneet | Phase 6 |
| Q8 | **"Bring your own notes" beyond the textbook?** Allow any topic the child knows well (cricket rules, a book series, Minecraft mobs) as well as their own textbook, filtered, with the honest fallback? The three proven chapters stay the default. This widens decision 6 | Suneet | Phase 2 |


---

## 3. Shared pieces with the Grades 1-2 rebuild

`agent/ttm-redesign` has already built its Tricky List (`DoodleTrickyList.tsx`, tied to the doodle ledger), plus
`stepGate.ts`, `mentor` and `strictOrder`, and it edits `schema.ts` and `ProjectWorkspacePage`. So:
- **Share only a presentational shell** (list layout, header chip, status pills) and the finish screen. The G6-8
  Mistake Log is its own component, with different entries for a different age.
- **Rebase on G1-2 after it lands;** don't block on a cross-branch agreement.
- **Concy's speech bubble is not needed here** (no mascot).

---

## 4. Branching and release

- **Integration branch `agent/quiz-master`** (off the latest prod; it rebases as prod moves, and prod is already
  2 PRs past this review's base: #156, #157).
  - Every phase PR merges into it, and it is deployed to **staging** for play.
- **The live prod lessons stay untouched until the swap.** The 20 ids are published with old content and old
  `carryFiles`. Merging any single new lesson to prod would put new L2 next to old L3.
- **One swap PR** takes the integration branch to `claude/relaxed-galileo-vspgn` (Phase 6). Only Suneet merges.
- **Live AI is opt-in per lesson** (`liveAi: true` in the lesson JSON), so the platform work in Phase 1 cannot change
  the 20 lessons now on prod even if it reaches prod early.
- **New task ids and new file names inside the kept lesson ids.** Otherwise a child's browser restores old code,
  completions and quiz answers (task-keyed `codeBuffers`) into the new content.
  - If the prod read-only re-check before the swap finds progress on these ids, the swap waits, and Suneet decides.
- Deploy-affecting PRs follow the release-verification protocol: verify-release on the preview, then prod.
  - `scripts/verify-release.mjs` gains the new route (unauthenticated → 401).

---

## 5. Phases and Suneet's checkpoints

**Suneet's approvals (five, each short):**
1. the spec at the end of Phase 0;
2. the M7 L1 pilot;
3. M7 batch 1 (L2-L4);
4. the M8 L2 pilot;
5. the swap PR.

Every other batch PR carries a one-screen "what differs from the template" note, and is merged into the integration
branch by the agent after its Definition of Done passes. A finding that would change the template goes back to
Suneet. It is never patched lesson by lesson.

### Phase 0 · Fix the spec, then sign it off (1-2 days) [A]
- **Fix the redesign first** (the reviews found these):
  - the curriculum map and the "visible thread" still use the lesson numbers from before the interview moved to L2;
  - the M7 L6 surprise ("calls a tool you never wrote") is not possible with live tool calling, which only returns
    declared tools, and it duplicates L8's "post without asking";
  - the lesson-level fixes in §8.
- **The redesign's Part B tables are the single source of truth.** No separate spec JSON to drift.
- **Add a "gate reads" column to every step:** static code check / recorded check run / live run (advisory only).
  A step whose pass condition depends on live output must be changed: a live-only gate is either flaky or
  meaningless (`cassette.ts:223` replays by call order).
- **Suneet signs off:** the curriculum map, the variety table and the lesson list (about 15 minutes).

### Phase 1 · Live-AI platform (amends ADR-003 P1-P3) [C + AI]
Five reviewable PRs into the integration branch:
1. **The lesson AI route, server-side** (`ask`, `ask_json`, `step` with tool schemas):
   - moderation in both directions plus an 11-14 system prompt (no moderation exists in `api/` today);
   - logging with a **server-only event type** (`lesson_ai`, not accepted by `POST /play/event`, which today accepts
     `ai_call` from the student, `play.routes.ts:303-325`), truncated, with a retention rule;
   - a teacher view of the child's prompts and replies;
   - **its own limiter key and budget.** The shared `ai:${id}` key allows 30 calls/hour (`limits.ts:31`) and there
     is a 50¢ lifetime cap (`:32`): one M8 L6 or three M7 L7 runs would lock a child out. Size the budget from the
     per-lesson call counts (Phase 2), at real token cost. Lesson AI stays free to the child and does not count
     toward the existing caps.
2. **Migration 022** (expand-only, rehearsed on staging, schema-diff, hand-applied, code tolerant of its absence):
   - a per-room "Live AI off" column;
   - a `LESSON_AI_LIVE` platform flag.
   - **The server refuses student live calls while the flag is off** (a safety lever); a client-only gate can be
     bypassed.
   - ADR-003's "no migration is planned" is corrected.
3. **The client live caller,** opt-in per lesson:
   - a per-call `AbortController` tied to Run and Stop;
   - an agent Run budget separate from the 15-second Run timeout (`pyodide.ts:22`; a pending `await` cannot be
     interrupted, and a timed-out call keeps spending);
   - a per-call timeout longer than the server deadline (the `aiCharge.ts` pattern).
   - **The `LiveSource` contract becomes `(kind, prompt, tools, history)`.** Today it takes only `(prompt)`
     (`session.ts:55`), so tool calling needs the contract change (ADR-003 P2, its own PR).
4. **The two-run Run:**
   - the child's live run is shown;
   - a recorded check run grades the step, with its inputs re-staged and its outputs never saved;
   - **when the two differ, the check run is shown to the child, labelled** ("We also tried your code on this reply").
     Feedback only ever refers to what is on screen.
5. **Validator ops:**
   - pass the run trace to the grader (today `gradeSolution` gets only `toolsRan`, `pyodide.ts:681`);
   - add `tool_called`, `answer_in_options` and `file_read` (needs a read hook), then `json_parsed_via` (AST plus
     line tracing);
   - define `gate_before_action` and `decision_matches` precisely, or drop them;
   - `runs_count` needs state across Runs and is replaced by the test runner's stored runs (Phase 5).

**Exit:**
- route, moderation and limiter tests;
- a staging smoke with real calls;
- `eval:agent` and `playtest:agent:all` green on the current lessons;
- verify-release on the preview.

### Phase 2 · Prove the surprises, count the calls [AI + content]
1. **Surprise-proof harness,** calling the **deployed staging route** (same system prompt, moderation and
   temperature as prod).
   - For each lesson's surprise on each of the three chapters: 10 live runs, and the rate must be at least 9/10.
   - "Different" means a difference a child would notice (a different fact or answer), not a reworded sentence.
   - It re-runs on model or prompt changes and before each release; **no weekly job.**
2. **Call counts.** The harness records the calls per lesson (max and typical). These size the Phase 1 budget, and
   the Definition of Done requires a lesson's maximum calls × 2 to fit under it. Hitting the budget shows the
   labelled recorded run, never a dead end.
3. **The three ready chapters** (Science, Maths, Social Science; writer per Q4): each a page of notes plus 2-3 trap
   facts, each passing the harness. Moderation is tested on them and on each lesson's own words (e.g. "kill two").
4. **Exit:** a harness report with every surprise at least 9/10, call counts, and a ₹ cost per child per lesson.

### Phase 3 · Shared parts to their final shape, then the M7 L1 pilot [B]
- **Build first, to their final contract:**
  - the quiz preview, in every state it will ever show (1 card → 4 buttons → 📖 and 🔒 badges → 5-10 cards);
  - the Mistake Log;
  - the finish screen built from the record;
  - "Use the ready-made Quiz Master" catch-up;
  - carry within M7 (`quiz_master.json`, the agent code).
- **Pilot M7 L1 "Ask It Anything" end to end,** including a forced no-surprise run and a hit-the-budget run.
- **Play it:**
  - on staging, the four-ways method, as a paid 1:1 student;
  - then **with 3 real G6-8 children and their teacher, timed** (Q3).
  - Measured: hands-on minutes, the words and code a child asked "what does this mean?" about, whether the child can
    say the idea in their own words, and whether they'd show it to a friend.
- **Suneet approves.** The approved lesson becomes the template: step shapes, rail, words, voice, finish screen,
  and how teacher moments are worded.

### Phase 4 · Module 7, L2-L9 [A + B + AI]
- **Batch 1 (L2-L4)** goes through the same real-child play. **Suneet approves it** before batch 2.
  - It holds the off-screen interview (L2) and the core JSON lesson (L3), so it tests the template on lessons unlike
    L1.
- **Batch 2 (L5-L7)** includes the tool lesson. **M7 L5 gets the real-child session**, being the most code-dense
  lesson.
- **Batch 3 (L8-L9).**
- **For each batch:**
  - author against Part B and the template;
  - record fresh check-run recordings (`record-cassettes.mjs`, honest provenance, staging);
  - run the Definition of Done;
  - one real-child session;
  - a PR into the integration branch.
- **Exit:** M7 L1-L9 pass §6; L10 remains a placeholder.

### Phase 5 · Module 8 [C + B + AI]
1. **Platform:**
   - **M8 changes runtime.** All ten M8 lessons are Python today; the rebuilt ones are web-page lessons.
   - **An AI bridge for web lessons:** a `postMessage` relay through the parent page, because the preview frame is
     `sandbox="allow-scripts allow-forms"` (`PhonePreview.tsx:268`). The student token never enters the page.
   - **Grading in web lessons:** the hidden grading frames (`webBehaviour.ts`) use recorded replies, and new probes
     are written for the quiz game (today's probes fit only the planner).
   - **A results store for web lessons** (they have no output saving today), the test runner and markers (exact,
     contains, checklist, AI judge), and the report card page.
   - **A cheaper second AI** for M8 L7's comparison.
   - **Carry from M7 into M8** (one group for both modules, so the same student and storage). Today `carryFiles` is read only on the Python path
     (`ProjectWorkspacePage.tsx:1106`, the web path returns early at `:954`), and a new room means a new student.
2. **Pilot M8 L2 "Put the AI in the Game"** with real children; **Suneet approves.**
3. **Batches:** L1 + L3, then L4-L6 (**M8 L4 gets a real-child session**, because test-writing is the lesson most
   likely to read as homework), then L7-L9. The same per-batch steps as Phase 4.
4. **Exit:** M8 L1-L9 pass §6.

### Phase 6 · The swap [B + C]
1. Re-check prod read-only for rooms and progress on the 20 ids (0 expected).
2. One real paid 1:1 student flow on staging through all 18 playable lessons.
3. The swap PR: preview verify-release, Suneet merges, prod verify-release.
4. Student live calls are switched on (`LESSON_AI_LIVE`).
5. Read the lesson-AI event log, read-only, for errors in the first week.

---

## 6. Definition of Done (every lesson, before its PR)

**The child (kid lens):**
- [ ] It matches its Part B row: one idea, at most one new word, the surprise, the centrepiece, who-with. It
      differs from the lessons either side of it (variety is checked against neighbours, not only its own row).
- [ ] **Words:**
  - no step over 150 words on screen;
  - slide sentences ≤ 15 words, instructions ≤ 20;
  - no banned words, checked on **everything the child reads**: prose, starter code comments, error and feedback
    text, quiz text;
  - added to `validate:lessons`, not a new script.
- [ ] **At most one new code surface per lesson,** and at most about 4 free-text fields to type.
- [ ] **Hands-on ≥ 65%, timed in real-child play,** not computed from authored minutes.
- [ ] **The surprise happens in play, caused by the child's own input.** Its harness rate is ≥ 9/10; there is an
      honest labelled fallback; and no slide or figure shows it before the child's run.
- [ ] **Waiting:** no wait over about 10 seconds without visible progress, and under about 5 minutes of waiting per
      lesson.
- [ ] **Visuals:** at least one coded figure per teaching step, plus a painted opening picture and thumbnail per
      lesson; `check:agentvisuals` and `format-check` green; one
      format (the learning page, as the current lessons).
- [ ] **The finish screen is built from the record,** and the quiz preview or report card visibly grows.
- [ ] **A child who missed the previous lesson** gets "Use the ready-made Quiz Master", never a dead end.
- [ ] **Tone is right for 11-14:** no baby voice, no mascot, light on emoji. Checked by the real-child session.
- [ ] **World:** an Indian 11-14-year-old's (school, the Friday quiz, ₹).
- [ ] **Teacher notes:** each teacher moment has a 1-2 line note in `teacherNotesHidden`, never rendered (checked:
      the field appears in no component).
- [ ] **Quick checks:** 3 options at least, one of them a real misconception, each with its own feedback.

**Gates:**
- [ ] Every code step is played four ways: starter, intended, child-literal (2+), cheap non-answer. Child-literal
      passes, the non-answer fails, and every required word is named on screen. The programs are saved in `proofs/`.
- [ ] Every gate's "reads" column is a static check or the recorded check run, never the live run alone.
- [ ] The lesson plays to the end with **Live AI off** (labelled recordings). Playtests run in both modes.
- [ ] Maximum calls × 2 fit under the lesson AI budget.

**Engineering:**
- [ ] `typecheck`, `build`, `validate:lessons`, `test:client`, `eval:agent`, `playtest:agent:all`, plus the
      all-lessons sweep (existing lessons unaffected).
- [ ] Played on staging as a paid 1:1 student, with screenshots; one real-child session per batch.

---

## 7. Risks

| Risk | Handled by |
|---|---|
| The chosen provider's own terms for under-13 use through a platform are not yet recorded | Read and record them once in Phase 1 (an engineering check, not a product question) |
| The model changes and the surprise rates drop | The harness re-runs on model or prompt change and before each release; an honest fallback in every lesson |
| Moderation blocks real chapter content | Tested on the chapter and on each lesson's words in Phase 2 |
| Cost or limits lock a child out | Lesson AI's own budget, sized from the measured call counts |
| A gate reads the live output and is flaky | The "gate reads" column, enforced in Phase 0 and in the Definition of Done |
| The G1-2 rebuild conflicts in shared files | Share only the shell; rebase after G1-2 lands |
| The M8 web bridge and carry are harder than expected | M8 has its own platform phase; M7 does not depend on it |
| A template change discovered mid-batch | It goes back to Suneet; never patched lesson by lesson |

---

## 8. Changes the reviews require in the redesign (applied 2026-10-08, redesign v2)

- **Numbering:** the curriculum map and the "visible thread" are renumbered to match Part B (Structure = L3, Prompts
  = L4, Tools = L5-L6, Chaining = L7, Guardrails = L8; M8 "five screens" = L3).
- **M7 L2:** Mrs. Iyer's answers are **scripted in the lesson** (a role card on the child's screen, 4 answers, one of
  which surprises the child). The rules the child writes are **read by later lessons** (L4's prompt, L8's safe list,
  L9).
- **M7 L6:** the surprise becomes "it asks back" plus "it asks for a chapter your notes tool doesn't have" (a
  declared tool with an argument the child must refuse). It no longer duplicates L8's "post without asking", and it
  is possible live.
- **M7 L7:** the simulation uses the chain's own three steps, then "add a check between steps".
- **M7 L9:** the finish screen sets one take-home: play this week's quiz with a family member. That also covers M8
  L1's report-back and its second answer.
- **M8 L1:** the report-back is worded to be true whether or not M7 L10 happened ("Who has played your quiz so
  far?").
- **M8 L4:** each question and wrong option is filled in from the child's own quiz. The child writes the "must
  contain" words for 5 cases by tapping them in the textbook line, and the ready-made build supplies 5.
- **M8 L5:** opens with the child hand-marking 3 replies themselves, before any automatic marker, so L4-L6 are not
  three "run tests, read a table" lessons in a row.
- **Throughout:** Concy's lines are removed (no mascot); "Concy's problem" becomes the problem as Mrs. Iyer or the
  build presents it. Teacher moments are one line on the child's screen. The step-dot line is struck.

---

## 9. Review log (v1 → v2)

| Reviewer | Their main point | What v2 changed |
|---|---|---|
| **The child and 1:1 teacher** | No real child plays a lesson before ship, and hands-on was computed, not timed | Real-child pilots and one session per batch; timed hands-on; three kid signals measured (§5, §6) |
| | Teacher moments assume the teacher can act on the child's build | Verbal teacher moments plus the teacher's own preview; no console (§2) |
| | Teacher delivery needs more than nothing | Brief hidden teacher notes in the lesson file, shown later by a platform feature (Suneet, 2026-10-08) |
| | The spec's curriculum map uses old lesson numbers | Renumbered in Phase 0 (§8) |
| | The two-run Run could grade a run the child never saw | The check run is shown and labelled when it differs (Phase 1.4) |
| | The daily cap isn't sized to M8's heavy lessons | Calls counted in Phase 2; maximum × 2 under the budget (§6) |
| | M7 L1 alone is a weak template | Batch-1 approval, plus real-child sessions on M7 L5 and M8 L4 |
| | DoD gaps: words in code and errors, one new code surface, typing load, waiting, tone, 3-option quizzes, a noticeable difference | All added to §6 |
| | Lesson fixes: L6 surprise impossible and duplicated, L7 count, M8 L4-L6 sameness, L2 settings unused | §8 |
| **Engineering** | Batch PRs to prod would mix new and old lessons in front of paid students | Integration branch → staging, one swap PR (§4) |
| | The 15 s Run timeout can't hold a live chain; timed-out calls keep spending | AbortController, an agent Run budget, per-call timeout (Phase 1.3) |
| | The existing limits (30/hour, 50¢ lifetime) would lock children out | Its own limiter key and budget, sized from call counts (Phase 1.1) |
| | The room switch and kill switch need a migration; the ADR says none | Migration 022 plus `LESSON_AI_LIVE`, enforced server-side (Phase 1.2) |
| | Students can forge the teacher's AI log | A server-only event type, truncation, retention (Phase 1.1) |
| | Many pass conditions can't be graded on a recording | A "gate reads" column; no live-only gates (Phase 0, §6) |
| | Lessons must work with Live AI off | A DoD row; playtests in both modes |
| | Shared parts were scheduled after the template froze | Built to final shape in Phase 3 |
| | M7 → M8 carry is blocked by the room/student model | Answered: one group for both modules; carry built in Phase 5 |
| | `LiveSource` can't carry tools; the web bridge needs `postMessage`; new probes, results store | Phase 1.3, Phase 5.1 |
| | Kept ids would restore old code into new lessons | New task ids and file names inside the kept ids (§4) |
| | Prod is 2 PRs ahead; G1-2 already built its Tricky List | Rebase notes (§4); share only the shell (§3) |
| **Rework risk** | §1 missed past causes: no curriculum read, text-only then figures, spoiled surprises, overridden preferences | Added to §1 and §6 |
| | Q1 was gated too late; recordings at launch would repeat M-01 | Raised; Suneet answered: under-13 live use is allowed |
| | Concy contradicts "no mascot for G6-8"; teacher notes contradict "no teacher tips" | No mascot (recorded preference). Teacher notes: Suneet's newer rule, written but hidden (§2) |
| | Step-dot rule contradicts the redesign | Struck (§2, §8) |
| | The quiz preview and Mistake Log looks weren't frozen at the pilot | Built to final shape in Phase 3 |
| | Too many moving parts | No weekly job; no group variants; no spec JSON; words check folded into `validate:lessons`; five Suneet checkpoints |
| | Open decisions not listed: art, rooms, classes 75/85, legal consent | Asked; answered or still open in §2 |
