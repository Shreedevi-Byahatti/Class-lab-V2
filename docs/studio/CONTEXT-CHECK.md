# Context check: the readiness gate before D-1

Written 2026-12-03 by the Studio builder session, for the G1-5 session to mark (`DESIGN-FIRST.md`, "Readiness
check"). Six answers, (a) to (f), each from the repo with file paths, then the corrections to `CONTEXT.md` and new
findings the design must carry. **Revised the same day** for Suneet's decisions (handover commit `a6e1284b`).

**What this describes, under those decisions.** Every coding Curriculum V2 module is authored **from scratch** in the
Lesson Studio, and its lesson count may change. Nothing existing is tracked, mapped or edited. Teach the Machine
Lessons 1-5 are the **quality benchmark**: the answers below describe how they are built, so that the Studio produces
lessons at least that good, and so it knows which of their pictures and boards a new lesson can reuse. Maths is out
of scope. New lessons are planned for 50-60 minutes. The teacher key shows answers only; teaching guidance lives in
the teacher notes.

**Status tags on every finding:** **Benchmark-only** (true of the existing lessons; the Studio neither tracks nor
fixes it, but new lessons must not repeat it), **Future code work** (needs a code change in a later, separate PR; not
part of D-1), **Design input** (D-1 must show how the Studio handles it).

**Code read:** `agent/studio-kickoff`, which is production `516774de` plus docs only (the handover commits and
this PR). Tags: **Verified** = read in the file or seen in command output; **Inferred** = believed, not checked.
**Lessons studied:** the benchmark, Teach the Machine L1-L5 (`doodle-l1-meet-ai` to `doodle-l5-make-better`), in
full, with their slides, boards and rail code; `blip-l1-hatch` (Grades 3-5 paid); `world-cup-penalties` and
`robo-big-day-out` (coding demos).

---

## (a) How a Grades 1-2 lesson is put together, onboarding to summary

Worked example: the benchmark Lesson 1, `doodle-l1-meet-ai`. Everything below is Verified unless tagged.

**The files one lesson is made of.** This is also the file set the Studio's Build must write for every new lesson
(D1), so it is **Design input**: one new lesson touches seven places (two of them hand-wired TypeScript), plus board and diagram TSX whenever it
needs a board or diagram that does not exist yet.

| Piece | File |
| --- | --- |
| Lesson data (steps, beats, quiz questions, teacher fields) | `client/src/data/projects/doodle-l1-meet-ai.json` |
| Registered as a live lesson | `client/src/data/projects/index.json:35` |
| Placed in a module | `client/src/data/catalog/modules.json` (`teach-the-machine`), and the module page's manifest `client/src/data/modules/teach-the-machine.json` (lesson 1, `open`) |
| Onboarding slides (4 painted pictures, 3 concept chips) | `client/src/data/projects/doodle-l1-meet-ai-slides.ts` |
| Onboarding wiring (by hand, no lesson field) | `client/src/data/projects/onboarding.ts:356` (`DOODLE_M8L1`), `:419` (`getOnboarding`) |
| Boards (hands-on activities) | `client/src/components/concepts/DoodleM8L1Activities.tsx:288-291` |
| Coded teaching diagrams | `DoodleM8L1Better.tsx`, `DoodleM8L1Scenes.tsx`, merged in `client/src/components/concepts/diagramRegistry.ts` |
| Painted art | `client/public/tiny/doodle/m8l1/*.jpg` (+ `.webp` twins, checked by `scripts/doodle-art-check.mjs`) |

**What the player does with it**

1. **Load.** `/projects/doodle-l1-meet-ai` opens `ProjectWorkspacePage`, which imports the JSON at runtime
   (`ProjectWorkspacePage.tsx:474`, `:536`). The lesson's flags set the shell: `sidebarMode: "stepFocus"` (the
   `SproutSidebar` rail), `quizLook: "play"`, `railTeacherBrief: true`, `focusMode`, `strictOrder`, `celebrations`.
2. **Onboarding.** `getOnboarding()` returns the four painted slides ("The Doodle Expo is coming!" ... "What will it
   say? Let's find out!") and the chips "Learns From Examples", "AI Can Be Wrong", "People Check". The captions set
   the scene and never state an AI result (comment at the top of the slides file).
3. **Steps.** Each `task` is one rail step. Its `theory.beats[]` play in the LabConcepts tab (`ConceptBeatsPlayer`,
   `components/concepts/ConceptBeats.tsx`). Beat kinds used: `story` (a painted picture, full canvas), `concept` with
   an `explainer` (term + text + a coded diagram id), `example` with an `interaction` (a board, looked up in
   `ALL_INTERACTIONS`, `ConceptBeats.tsx:80`), `question` (options with exactly one `correct`), `recap`,
   `celebrate`, `cliffhanger`.
4. **Puzzle-only steps play in the Lab tab, not LabConcepts.** A step with `stageType: "doodle"` and no teaching
   beats is a "Studio" step (`ProjectWorkspacePage.tsx:1860`). With `stageConfig.mode: "activity"` it draws a
   board inside the standard Lab chrome (`lib/blockly/stages/DoodleStage.tsx:51` ->
   `DoodleStudioActivity.tsx`, `LabBoardChrome`). On L1-L5 that tab is labelled "🎨 Doodle Lab"
   (`ProjectWorkspacePage.tsx:3133-3134`).
   **Design input:** this split (teaching steps in LabConcepts, puzzle-only steps in the Lab tab) is a rule new lessons
   follow (`authoring-guide.md` rule 4, `LESSON-RULES.md` section 2), so the lesson-plan stage must assign each step a side.
5. **Code steps.** A `stageType: "yard"` step is a real BlockLab step: BlockLab in the centre, the Sorting Yard in
   the rail (`ProjectWorkspacePage.tsx:2581-2583`).
6. **Quizzes.** A step with `stepType: "checkpoint"`: a `concept` beat titled "Quiz time", then 3 (middle) or 5
   (before the summary) `question` beats. The teacher's answers are derived from the `correct` flags
   (`lib/teacherKey.ts`), never retyped.
7. **Summary.** The `celebrate` step: a painted "you did it" picture, a `recap` explainer "The big ideas ⭐" with a
   diagram, and a painted `cliffhanger` for next time.

**L1's eleven steps** (`stepType` -> rail label from `STEP_META`, `components/workspace/railParts.tsx:15-28`):

| # | Step id | Type (rail label) | Min | Plays in | What it holds |
| --- | --- | --- | --- | --- | --- |
| 1 | `something-new` | intro (Introduction) | 4 | LabConcepts | painted story picture + 2 explainers |
| 2 | `learns-from-examples` | teach (Learn) | 6 | LabConcepts | 4 explainers + 2 boards (`m8l1-make-examples`, `m8l1-steps-or-examples`) |
| 3 | `checkpoint-1` | checkpoint (Quiz) | 3 | LabConcepts | "Quiz time" + 3 questions |
| 4 | `meet-a-picture-ai` | practice (Puzzle) | 5 | LabConcepts | 2 explainers + board `m8l1-ask` |
| 5 | `it-can-be-wrong` | teach (Learn) | 4 | LabConcepts | 4 explainers |
| 6 | `be-the-checker` | unplugged (Unplugged) | 6 | LabConcepts | 3 explainers (paper game) |
| 7 | `find-the-wrong-answer` | debug (Debug) | 4 | Doodle Lab tab | board `m8l1-check-answers`, no beats |
| 8 | `code-first-program` | practice (Puzzle) | 5 | BlockLab + yard rail | 1 explainer, then blocks |
| 9 | `people-in-charge` | teach (Learn) | 6 | LabConcepts | 4 explainers + painted picture (meet Concy in LabChat) |
| 10 | `final-check` | checkpoint (Quiz) | 4 | LabConcepts | "Quiz time" + 5 questions |
| 11 | `you-did-it` | celebrate (Celebrate) | 3 | LabConcepts | painted picture, recap, painted next-time |

**L2-L5 follow the same skeleton** (Verified with a script over the five files): intro -> 1-2 Learn or Puzzle steps -> Checkpoint 1
(3 questions) -> a mix of Learn, Puzzle, Unplugged, Debug, Lab boards and one yard code step (L1, L3, L4, L5) ->
Checkpoint 2 (5 questions) -> "You did it!". 11-12 steps; 45-51 minutes, and the step minutes sum exactly to the
lesson's `estimatedMinutes` in all five. Every step but intro and celebrate has a `teacherKey`; every step has two
`teacherPoints`.

- **Benchmark-only:** L2 is planned for 45 minutes, under the new 50-60 target. Existing lessons are not re-timed.
- **Design input:** the shape itself (the six anchors around a flexible middle, one yard code step where the module
  codes, minutes per step summing to the lesson) is what the lesson-plan stage drafts for every new lesson.

## (b) The board templates, and which lesson uses which

**Three kinds of "board" exist.** (Verified)

1. **Play templates**, `client/src/components/templates/` (exported by `index.tsx`): `ChoiceTiles` (single, check,
   multi), `MatchLinks`, `RevealTiles`, `RoundChoice`, `RunStage` + `Says`. Options use Adhyayan's shape
   `{id, contents:[{type, value}], isCorrect, feedback}` (`types.ts`). The rules for them are
   `docs/ai-studio/g1-2/PLAY-DESIGN-RULES.md` section 5b.
2. **Hand-built boards on the frame:** `ActivityFrame` and its `Choice` button
   (`components/concepts/ActivityFrame.tsx:117`), with the layout drawn in each board's own TSX.
3. **Engine stages:** 18 `stageType`s (`STAGE_TYPES`, `schema.ts:61`; `StageType`, `stages/registry.tsx:18`), each
   with a strict `stageConfig` schema (`schema.ts:515`). Teach the Machine uses `teach`, `doodle` and `yard`; Blip
   uses `trainer`; the coding demos use `maze`, `shootout`, `workshop` and `archery` (the maths stages are out of
   scope).

**A lesson never names a template.** It names a board id: `beat.interaction` (played in LabConcepts) or
`stageConfig.activity` (played in the Lab tab). The id resolves in `ALL_INTERACTIONS` (`ConceptBeats.tsx:80`) or
`ACTIVITIES` (`DoodleStudioActivity.tsx:24`), and the board's TSX holds its pictures, options and answers. So every
board's content is code today.

- **Design input:** a new lesson can reuse a benchmark board only exactly as it is (its drawings, words and answers),
  by naming its id. Changing any of that, or adding a board that does not exist, means new TSX in the Build PR.
- **Future code work:** boards stored as data and drawn by the templates. That is what a board studio needs to edit
  (`CONTEXT.md` gap 1), and what an answers-only key needs to read board answers from (see (c)).

**Which benchmark board uses what: the reuse candidates** (Verified: each board's function in `DoodleM8L<n>Activities.tsx`, and
each id's step in the lesson JSON):

| Lesson | Board id | Step (type) | Built from |
| --- | --- | --- | --- |
| L1 | `m8l1-make-examples` | learns-from-examples (Learn) | `MatchLinks` |
| L1 | `m8l1-steps-or-examples` | learns-from-examples (Learn) | `RoundChoice` |
| L1 | `m8l1-ask` | meet-a-picture-ai (Puzzle) | `RunStage` + `ActivityFrame`/`Choice` |
| L1 | `m8l1-check-answers` | find-the-wrong-answer (Debug, Lab tab) | `RunStage` + `ActivityFrame`/`Choice` |
| L2 | `m8l2-could-it-say` | what-is-an-example (Learn) | `RoundChoice` |
| L2 | `m8l2-wrong-name` | same-name-right-name (Learn) | `ActivityFrame` only |
| L2 | `m8l2-check-agree` | check-every-name (Puzzle) | `RoundChoice` in `ActivityFrame` |
| L2 | `m8l2-make-examples` | make-my-examples (Puzzle, Lab tab) | `ActivityFrame`/`Choice` |
| L2 | `m8l2-ready-check` | ready-for-teach (Debug) | `ActivityFrame` only |
| L2 | `m8l2-teach` | press-teach (Puzzle) | `ActivityFrame`/`Choice` |
| L3 | `m8l3-compare` | how-it-answers (Learn) | `RunStage` + `Says` |
| L3 | `m8l3-finds-itself` | it-finds-itself (Learn) | `RunStage` + `Says` + `Choice` (tap; "it was a drag", comment at its line 209) |
| L3 | `m8l3-fair-sort` | a-fair-test (Learn) | `RoundChoice` |
| L3 | `m8l3-habit` | our-habit (Puzzle) | `ActivityFrame`/`Choice` |
| L3 | `m8l3-friend` | is-it-perfect (Debug, Lab tab) | `ActivityFrame`/`Choice` |
| L3 | `m8l3-test-mine` | test-my-ai (Puzzle, Lab tab) | `ActivityFrame`/`Choice` |
| L4 | `m8l4-box`, `m8l4-why`, `m8l4-fool-it` (Lab tab), `m8l4-same` (Debug) | picture-box, why-circle, fool-it, is-it-broken | `ActivityFrame`/`Choice` only |
| L5 | `m8l5-which`, `m8l5-before` (Lab), `m8l5-teach` (Lab), `m8l5-after`, `m8l5-is-it-fixed` (Debug) | missing-kind, before, teach-missing, after, is-it-fixed | `ActivityFrame`/`Choice` only |

- **Benchmark-only:** `ChoiceTiles` and `RevealTiles` are used by no lesson, only `client/src/preview-templates.tsx`;
  no benchmark board uses the drag variant.
- **Benchmark-only:** only L1-L3 use template components; L4 and L5 are hand-built on `ActivityFrame`. "A board is
  data fed to a template" (`LESSON-RULES.md` section 4) is the rule; the benchmark only partly follows it, and new
  lessons should not copy the hand-built pattern.
- **Design input:** the board studio's starting kit is the five templates, two of them proven only on the preview page.
- Yard code steps (L1, L3, L4, L5) use the `yard` engine with `stageConfig.source` naming a saved set.
- Elsewhere: Blip L1 boards are the `trainer` engine (`lab-hatch`, `fix-the-name`, `my-hatch`); World Cup's are
  `shootout` steps plus a `workshop` step (Inferred: their beat boards come from `LESSON_INTERACTIONS`).

## (c) What the right rail shows a teacher and a child

The rail is picked by `lesson.sidebarMode` (`ProjectWorkspacePage.tsx:3320-3365`): `codeLab` -> `CodeLabSidebar`,
`shell` -> `ShellSidebar`, `stepFocus` -> `SproutSidebar` (every Grades 1-5 lesson I studied), otherwise
`LessonSidebar`. For `SproutSidebar` (Verified):

**A child sees**
- The step list: one white card per step with its icon and label from `STEP_META` and an XP pill
  (`StepListCard`, `railParts.tsx:33-60`; XP = 25 + 5 per quiz question). Steps past the current one show as
  locked until done or reached (`railParts.tsx:51`).
- On a step with a stage: the step title, a "📚 Learn" button that opens the step's slides in LabConcepts, and the
  instruction, above the stage (`SproutSidebar.tsx:539-573`).
- The embedded stage for engine steps (the yard on code steps) (`SproutSidebar.tsx:579-600`).
- When an activity claims the rail, its live output instead of the list (`lib/railLive.ts`, `useRailClaimed` at
  `SproutSidebar.tsx:225`; today the picture-AI TV, `components/concepts/RailTv.tsx`).
- Never the brief or a key: a `/play` session returns early before the teacher check
  (`ProjectWorkspacePage.tsx:1757`, `isStudentSession()`).

**A teacher sees, in addition**, only when verified (`apiWhoami()` -> `teacherKeyAllowed`,
`ProjectWorkspacePage.tsx:1749-1762`) and only on a `railTeacherBrief` lesson (`teacherBrief={teacherKeyAllowed &&
!!lesson.railTeacherBrief}`, `:3399`):
- **The brief under each step card** (`railTeacher.tsx`, `teacherBriefOf`): the step's minutes
  (`estimatedMinutes`), what it teaches (`teacherKey.teaches`) and up to two numbered `teacherPoints` (else the
  first sentences of `teacherNote`). The current step's brief stays open; others open on hover or focus. No label,
  no difficulty, no "mark done".
- **On a Lab step**, where the step list is not on screen: a 🎓 beside "Learn" that opens this step's card over the
  rail (`StudioBriefPeek`, `SproutSidebar.tsx:555-558`).
- **Keys.** On a `railTeacherBrief` lesson the floating 🗝️ key is turned off (`ProjectWorkspacePage.tsx:2657-2661`).
  Quiz steps keep a 🗝️ in LabConcepts with the derived answers and the `teaches` line (`LabConceptsPanel.tsx:190`,
  fed at `ProjectWorkspacePage.tsx:2418-2427`). BlockLab code steps show solution blocks in the BlockLab key
  (`WebBlockLab.tsx:358`, `AppLabPanel.tsx:1282`).
- **Preview:** `/preview-teacher-rail.html?lesson=<id>&view=teacher|student` renders the real `StepListCard` both
  ways, but lists only L1-L3 (`client/src/preview-teacher-rail.tsx`, `LESSONS`). **Future code work:** the Studio's
  rail preview must load any lesson, including an unbuilt draft.

**What "the key shows answers only" means against this code** (Suneet, 2026-12-03; Verified unless tagged)
- **Future code work + Design input:** the brief's "what it teaches" line is read from `teacherKey.teaches`
  (`teacherBriefOf`, `railTeacher.tsx:44` and `:57`). The Studio will not author `teaches`, so a new lesson's brief
  shows only its minutes and `teacherPoints`, unless the brief is changed to read that line from a teacher-note
  field (Q-C4).
- **Future code work:** the quiz key still prints the `teaches` line (`LabConceptsPanel.tsx:190`); answers only means
  dropping it there.
- The gate does not fail a new lesson that has no `teaches` lines: `scripts/teacher-key-check.mjs` calls such a lesson
  "not migrated" and passes it (`:102-106`, `:139-141`).
- **Benchmark-only, and Design input:** the benchmark's seven Lab-tab board steps carry no answer in the lesson data,
  only a `teacherNote` (`find-the-wrong-answer`, `make-my-examples`, `is-it-perfect`, `test-my-ai`, `fool-it`,
  `before`, `teach-missing`). `teacher-key-check.mjs` warns that their key "falls back to prose", and it fails a step
  with neither an answer nor a note (`:169`). Their answers exist only in the board TSX. For a new lesson's key to
  show a board's answer, the answer has to be data the key can read, which is the same change as boards as data
  (section (b)).

## (d) Where demo and paid lessons differ

**In the code** (Verified)
- **Set by the curriculum, not the lesson:** `audience: "demo" | "paid"` in `client/src/data/catalog/curricula.json`
  (17 curricula: 14 demo, 3 paid). `isPaidContent` / `isPaidOnly` in `client/src/lib/catalog.ts:142-145`.
- **Access:** a student opens a paid lesson only when it is in their room's unlocked list
  (`ProjectWorkspacePage.tsx:227-237`); the server backstops it with `lessonLocked` (`api/_routes/play.routes.ts:887`,
  used at `:912`, `:972`, `:1033`). Rooms carry `type` and `unlocked_projects` (`api/_routes/rooms.routes.ts:42-46`).
  Demo lessons open for anyone.
- **Credits:** `lib/unlockToll.ts`: Grades K-2 lessons are free; a paid student's unlocked paid lesson is free;
  demo students and teachers pay the project-unlock toll.
- **Publication status** (`published | teacher-preview | draft`) applies to both and is checked only in the browser
  (`lib/catalog.ts:117`, its comment says so).

**In the lesson shape** (`LESSON-RULES.md` sections 1, 2 and 8, confirmed in the files)

| | Demo (`world-cup-penalties`, Grades 3-5) | Paid (`doodle-l1-meet-ai`, Grades 1-2) | Paid (`blip-l1-hatch`, Grades 3-5) |
| --- | --- | --- | --- |
| Purpose | one self-contained, story-driven first project | one class in an 11-lesson module toward a capstone | one class in a 9-lesson module |
| Six anchors | no: quizzes of 3 and 4, no unplugged step | yes, all six | no intro step (opens on unplugged); quizzes 3 and 5; `reflect` summary |
| Rail teacher brief | no (teacher notes stay in data, never render) | `railTeacherBrief: true`, two `teacherPoints` per step | no brief, no `teacherPoints` |
| Engine | `shootout` + a `workshop` "make your shirt" step | `teach`, `doodle`, `yard` | `trainer` |
| Ending | celebrate step | celebrate: painted picture, big ideas, painted next time | "What We Learned" |

So the full paid shape exists today only in Teach the Machine L1-L5. The rule says not to apply the paid shape
blindly to a demo (`LESSON-RULES.md` section 1).

- **Benchmark-only:** Blip L1 and the demos are context; their gaps against the paid shape are not the Studio's to fix.
- **Design input:** every new paid lesson gets the six anchors and the rail teacher notes. (Inferred: Curriculum V2's
  modules are all paid; Q-C5.)

## (e) The six lesson anchors and the picture minimums

**The rule** (`docs/LESSON-RULES.md` section 2 and section 6):
- Six anchors in every paid lesson: (1) introduction: the lesson's own story, painted pictures, today's question;
  (2) unplugged: off-screen with a real reason; (3) debug: the child must see the fault to pass; (4) a 3-question
  quiz around the middle; (5) a 5-question quiz just before the summary; (6) summary: painted closure, "the big
  ideas" from the child's real work, painted "Next time". No fixed step count; at most 5 beats a step; two quizzes
  never adjacent.
- Pictures: at least 4 painted onboarding pictures, plus 4-5 painted story pictures in the lesson, 9-10 in total.
  Avatars, icons, thumbnails and repeats do not count; coded diagrams are not pictures.

**Measured on the benchmark** (Verified with a script over the JSON and `-slides.ts` files; **Benchmark-only**: these
lessons are not fixed or re-timed):

| Lesson | Intro | Unplugged | Debug | Quiz 3 | Quiz 5 | Summary | Onboarding pics | In-lesson painted | Total |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| L1 `meet-ai` | something-new | be-the-checker | find-the-wrong-answer | checkpoint-1 | final-check | you-did-it | 4 | 4 | **8** |
| L2 `make-examples` | my-own-picture-ai | paper-examples | ready-for-teach | checkpoint-1 | final-check | you-did-it | 4 | 5 | 9 |
| L3 `how-it-answers` | my-picture-ai | paper-picture-ai | is-it-perfect | checkpoint-1 | final-check | you-did-it | 4 | 5 | 9 |
| L4 `find-where` | detectives | be-the-box | is-it-broken | checkpoint-1 | final-check | you-did-it | 4 | 6 | 10 |
| L5 `make-better` | make-it-better | paper-before-after | is-it-fixed | checkpoint-1 | final-check | you-did-it | 4 | 7 | 11 |

- **Benchmark-only:** L1 has 8 pictures, under the 9-10 total. New lessons must meet the minimum.
- **Benchmark-only, and Design input:** every `final-check` has 6 beats (the "Quiz time" card + 5 questions), and
  L1's `learns-from-examples` has 6. The Studio's beat check needs to know whether the "Quiz time" card counts (Q-C1).
- **Future code work (D-3):** no automated check covers anchors, beat caps or picture counts (Inferred from the names
  and output of the 15 sub-checks in `validate:lessons`; I did not read each script).

## (f) How a lesson reaches children today

1. **Files.** The lesson JSON, its line in `projects/index.json`, its id in `catalog/modules.json`, its row in the
   module manifest `data/modules/<module>.json`, the `-slides.ts` file + `onboarding.ts` wiring, any board or
   diagram TSX, art under `client/public/`. Concepts must exist in `client/src/data/concepts/registry.json`.
2. **Local checks.** `pnpm validate:lessons` (schema, catalog, teacher key, tiles, art, vocabulary, assessment,
   format, visuals, proofs, step titles, pacing, cassettes, consistency, after a self-test of the gates),
   `pnpm typecheck`, `pnpm build`, the lesson's tests. Ran on this branch:
   ```
   ✓ catalog artifact + id-lock up to date  (2 courses · 17 curricula · 20 modules · 68 lessons · 107 concepts)
   ✓ teacher-key check passed · 22 warning(s)
   ✓ hands-on pacing: 36 lessons between 45% and 85%
   OK — all 68 project(s) valid        (exit 0, 3.3 s)
   ```
   Preview pages (`client/preview-*.html`, 54 of them) run on the dev server only: `client/vite.config.ts` has no
   build inputs for them.
3. **Branch and PR.** Work on an `agent/*` branch; the pre-push hook blocks `claude/relaxed-galileo-vspgn` and
   `main`. CI (`.github/workflows/ci.yml`) runs on every PR: ESM-import guard, Blockly inject guard, typecheck,
   build, `validate:lessons`, `test:client`, teacher key, preview capability, headless playtests (maze, shootout,
   archery).
4. **Staging.** The `staging` branch deploys the `class-lab-staging` Vercel app with its own database. "See", "try"
   or "review" means staging, then stop (`LESSON-RULES.md` section 11). Staging is far from production today, and per
   `ANSWERS-T1.md` Q4 it is synced only when there is something to try, by the G1-5 session with Suneet.
5. **Production.** A PR with base `claude/relaxed-galileo-vspgn`. Only Suneet merges; merge = deploy in about a
   minute. `.github/workflows/verify-preview.yml` runs `scripts/verify-release.mjs` on every deployment (preview and
   production).
6. **Reaching a child.** The module is not `unpublished`, the lesson is `published` (browser-only check). For a paid
   lesson the teacher's room unlocks it, and the child opens it from their `/play/<token>` link. A demo lesson is
   open. `teacher-preview` lessons show to teachers only (`ModulePage.tsx:168`).
7. **Rollback.** Revert the merge commit or promote an earlier Vercel deploy. Migrations are applied by hand and
   are not undone by a revert.

For the Studio (D1): "Build" writes the same set of files and opens the same PR. Nothing after step 3 changes.

- **Design input:** Build must write both module lists, the catalog's `modules.json` and the module manifest, and keep
  them in step (`CONTEXT.md` gap 3); a new module also needs its curriculum-to-catalog link (Q7).
- **Future code work (D-3):** `scripts/hands-on-pacing-check.mjs` is written around "a 45-minute class" (line 3); new
  lessons are planned for 50-60 minutes.
- **Future code work (D-4):** preview pages are dev-server only, so the hosted Studio needs its own preview route
  (`CONTEXT.md` gap 4).

---

## Corrections to `CONTEXT.md`

1. **The "Doodle Lab" tab is not BlockLab.** `CONTEXT.md` section 4 says BlockLab is "shown as 'Doodle Lab' on
   lessons with the rail teacher brief". In the code, the tab that hosts the doodle bench and Lab boards reads
   "🎨 Doodle Lab" on `railTeacherBrief` lessons and "🎨 Doodle Studio" on the old set
   (`ProjectWorkspacePage.tsx:3133-3134`). On yard code steps the same slot reads "BlockLab" (`:3118-3120`).
   Effect on the design: `LESSON-RULES.md` says puzzle-only steps "go in Studio", but in L1-L5 that tab is labelled
   "Lab".
2. **`Celebrate` is not a board template.** `CONTEXT.md` lists it with the templates. `templates/Celebrate.tsx` is
   the burst and confetti effect, used by `CelebrateWatcher.tsx` when a lesson sets `celebrations`. `index.tsx` does
   not export it.
3. **Template use is narrower than "the template library".** `ChoiceTiles` and `RevealTiles` are in no lesson, and
   L4 and L5 use no template at all (section (b)). The board studio's starting set is smaller than it looks.
4. **The teacher key on L1-L5.** `CONTEXT.md` says teachers see "the 🗝️ teacher key". On `railTeacherBrief` lessons
   the floating key is off (`ProjectWorkspacePage.tsx:2657-2661`). Only quiz steps (LabConcepts) and BlockLab keep
   a key, and the quiz key still prints the `teaches` line. This is the code side of `CONTEXT.md` gap 5, now decided
   (answers only); see section (c).

Accurate as written (spot-checked): `schema.ts` line numbers (61, 515, 1636, 1911, 2033, 2332, 2390),
`registry.tsx:18`, `onboarding.ts:417`, `ProjectWorkspacePage.tsx:474/536/1860`, `api/_utils/auth.ts:20-29`,
`api/index.ts:49-59`, `ModulePage.tsx:168`, `TopNav.tsx:215`, 68 lessons, 17 curricula (14 demo, 3 paid),
20 modules, 18 stage types, 54 preview pages, and the Teach the Machine manifest (10 lessons, 6-10 `placeholder`).

## New findings, with their status

| # | Finding | Evidence | Status |
| --- | --- | --- | --- |
| N1 | **Corrected 2026-12-03.** The first version said seven BlockLab code steps lacked a solution. Wrong: every benchmark yard code step has `solutionBlocks`. The seven steps whose key "falls back to prose" are the **Lab-tab board steps**, which carry only a `teacherNote`; their answers live in the board TSX. | `validate:lessons` warnings; a script over `teacher-key-check.mjs`'s own filter | Benchmark-only (not fixed). Design input + Future code work for new lessons: an answers-only key needs board answers as data (section (c)). |
| N2 | L1 has 8 painted pictures, under the 9-10 minimum. | table in (e) | Benchmark-only |
| N3 | Every `final-check` has 6 beats if the "Quiz time" card counts. | table in (e) | Benchmark-only; Design input (Q-C1) |
| N4 | The rule books disagree. `authoring-guide.md` (2026-10-09) says 45-minute lessons and 1366x768, 1024x768, 1180x820; `LESSON-RULES.md` and Suneet now say 50-60 minutes and 1470x695, 1920x907, 1194x834. | both files; `ANSWERS-T1.md` | Design input: the rules page shows the winning rule (`LESSON-RULES.md` and Suneet's decisions). |
| N5 | `/preview-teacher-rail.html` lists only L1-L3. | `preview-teacher-rail.tsx` `LESSONS` | Future code work (a Studio rail preview loads any lesson) |
| N6 | `CLAUDE.md` section 5 says 13 stage types; there are 18. | `schema.ts:61` | Doc drift, outside this PR |
| N7 | A code comment cites `play.routes.ts:608` for `lessonLocked`; it is at `:887`. | `lib/catalog.ts` comment above `isStudentVisible` | Doc drift in code, outside this PR |
| N8 | The rail brief's "what it teaches" line comes from `teacherKey.teaches`, which the Studio will not author. | `railTeacher.tsx:44`, `:57` | Future code work + Design input (Q-C4) |
| N9 | The gate passes a lesson with no `teaches` lines ("not migrated"), so new answers-only lessons are not blocked by it. | `teacher-key-check.mjs:102-106`, `:139-141` | Verified; no action |

## Questions this raised (for the G1-5 session, before D-1)

- **Q-C1.** Does the "Quiz time" card count toward the 5-beat cap? The Studio's beat check needs one answer.
- **Q-C2.** (Revised: existing lessons are not edited, so converting them is off the table.) May a new lesson reuse a
  hand-built benchmark board (the L4 and L5 ones) as it is, or must every new board sit on a template?
- **Q-C3.** Can the Studio's "Lab tab" stage say "Lab" to match L1-L5, while `LESSON-RULES.md` keeps "Studio"?
- **Q-C4.** Where does a new lesson's one-line "what this step teaches" live, now that the key holds answers only:
  a new teacher-note field the rail brief reads, or nowhere (the brief shows minutes and two teacher points only)?
- **Q-C5.** Are all Curriculum V2 coding modules paid (six anchors and rail notes on every lesson), and are the ten
  bridge modules in the Studio's scope?

Stopping here for the readiness review. No D-1 design work has started.
