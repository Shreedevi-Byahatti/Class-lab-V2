# Benchmark brief: Teach the Machine L1-L5, and what AI02 must be

Written 2026-12-03 by the G1-5 session (context lead) for the Studio builder. Read it before D-1 screens that show
lesson content, and before any AI02 authoring. Everything here was read from production
(`claude/relaxed-galileo-vspgn`) on 2026-12-03 unless tagged. `CONTEXT.md` has the full product map; this brief is
about the lessons themselves.

**Source order when two things disagree:** Suneet's decisions (`ANSWERS-T1.md`, `ANSWERS-CONTEXT-CHECK.md`, this
file) -> `docs/LESSON-RULES.md` -> `docs/ai-studio/g1-2/PLAY-DESIGN-RULES.md` -> the benchmark lesson files ->
everything older (`authoring-guide.md`, `docs/paid-experience/`, legacy lessons).

---

## 1. Three sets of "Teach the Machine". Only one is the benchmark.

| Set | Files | What it is | What you do with it |
| --- | --- | --- | --- |
| **Benchmark** | `client/src/data/projects/doodle-l1-meet-ai.json`, `doodle-l2-make-examples`, `doodle-l3-how-it-answers`, `doodle-l4-find-where`, `doodle-l5-make-better` (+ `-slides.ts`, `DoodleM8L<n>*.tsx`, `public/tiny/doodle/m8l<n>/`) | Published, `railTeacherBrief: true`, rebuilt Nov 2026 to the current rules. Suneet's quality bar. | Study it; reuse a board or picture **as it is** where it fits the new words. Never edit. |
| **Legacy** | `doodle-l1-two-jobs`, `doodle-l2-teach-it`, `doodle-l3-tester`, `doodle-l4-which-way-up`, `doodle-l5-mixed-up-tray`, `doodle-l6-mystery` ... `doodle-l10-expo` (`projects/index.json:34-48`) | The older module. Still in `catalog/modules.json` `teach-the-machine.lessonIds`; no rail brief. | Ignore. Not a benchmark, not a source of patterns, never edited. |
| **New: AI02** | none yet. Source: `docs/curriculum-v2/lesson-master.csv` rows `AI02-N01` ... `AI02-N11` | Curriculum V2's Teach the Machine, 11 lessons, authored **from scratch** through the Studio. | The pilot. The curriculum rows are the spec; the benchmark is the bar. |

Also: the G1-5 session has an unmerged Lesson 6 in progress for the live module. It is not on production and not a
benchmark; ignore it.

**Name traps:** legacy titles match AI02 curriculum titles ("Meet the guessing machine" = `doodle-l1-two-jobs`,
"The sneaky wrong card" = `doodle-l6-mystery`). Same title does not mean same lesson. Map nothing.

## 2. What the benchmark teaches, lesson by lesson

| Lesson | Central question (from the lesson file) | Big ideas | Code thread (Sorting Yard, BlockLab) |
| --- | --- | --- | --- |
| L1 What Is AI? (50 min) | Meet AI: it learned from examples, it can be wrong, people are in charge. | steps vs examples; check every answer; people decide | `code-first-program`: a program is steps in order |
| L2 What Do Examples Teach It? (45) | Make examples for your own picture AI, check every name, press Teach. | an example = drawing + name; same name for the same kind; check before Teach | none |
| L3 How Does It Answer? (51) | How your picture AI picks a name, and how to test it fairly. | it compares to what it was shown; it "finds itself"; fair test = new drawings | `code-repeat`: repeat 3 (requires `controls_repeat_ext`) |
| L4 Can I Find Where It Goes Wrong? (51) | Try to trick it, and find out why it was fooled. | it only knows the kinds it was shown; a fool is not "broken" | `code-when-fooled` |
| L5 Can I Make It Better? (50) | Teach it the missing kind, test the same drawings before and after. | missing kind; same drawings before/after; is it really fixed | `code-test-teach-test` |

**The thread a child carries:** their own picture AI, made in L2, tested in L3, fooled in L4, fixed in L5. Each lesson
is the same frame plus one new thing (`LESSON-RULES.md` section 2, Variety).

## 3. The ingredients every benchmark lesson uses (not a fixed order)

Measured from the five files. These are **ingredients, not slots**: the six anchors are fixed, everything else moves
(`LESSON-RULES.md` section 2, "no fixed order beyond" the anchors). Learn steps also follow Checkpoint 1 (L1, L3, L4);
Debug comes before the Lab and code steps in L1-L3 and after them in L4-L5; Debug is on the Lab tab in L1 and L3,
in LabConcepts in L2, L4, L5. The Studio checks the anchors plus this ingredient list and **never offers a
nine-slot template**: eleven AI02 lessons in one frame would break the variety rule. The usual order:

1. **Intro** (3-4 min, LabConcepts): one painted story picture + 1-2 explainer cards with today's question.
2. **1-3 Learn steps** (3-7 min): explainer cards (term, definition, example, coded diagram), each ending in a board
   that applies the idea where possible (`m8l1-make-examples`, `m8l2-could-it-say`, `m8l3-compare`, `m8l4-box`...).
3. **Checkpoint 1** (3 min): "Quiz time" card + 3 questions.
4. **Unplugged** (5-6 min): a paper game with a real reason to be off-screen (be the checker, paper examples, paper
   picture AI, be the picture box, paper before-and-after). Explainers only, no board.
5. **Lab tab steps** (4-8 min, `stageType: "doodle"`, no teaching beats): the child draws, teaches and tests on the
   bench (`make-my-examples`, `test-my-ai`, `fool-it`, `before`, `teach-missing`).
6. **Code step** (5 min, `stageType: "yard"`): one slide teaches the blocks, then real BlockLab with the Sorting Yard
   in the rail, built from the flag hat.
7. **Debug** (4-5 min): the child must see the fault (`find-the-wrong-answer`, `ready-for-teach`, `is-it-perfect`,
   `is-it-broken`, `is-it-fixed`).
8. **Checkpoint 2** (4 min): "Quiz time" card + 5 questions.
9. **You did it!** (3 min): painted closure, "The big ideas" recap with a diagram, painted "Next time".

Lesson flags to copy: `sidebarMode: "stepFocus"`, `railTeacherBrief`, `focusMode`, `strictOrder`, `quizLook: "play"`,
`celebrations`. Every step has two `teacherPoints` and a `teacherNote`.

## 4. Benchmark slips: do not copy these

| Slip | Where | Rule for new lessons |
| --- | --- | --- |
| Lessons are 45-51 minutes | all five (L2 = 45) | 50-60 minutes; step minutes sum to the lesson total |
| A teaching step with 6 beats | L1 `learns-from-examples` | at most 5 beats; the "Quiz time" card is exempt (A2) |
| 8 painted pictures | L1 | at least 4 onboarding + 4-5 in-lesson, 9-10 total (`LESSON-RULES.md` section 6) |
| One-line teaching guidance in `teacherKey.teaches` | all five | it goes in the teacher notes; the key shows answers only (A3) |
| Lab-tab board answers exist only in board TSX | 7 steps | board answers are data the key can read (A1, N1) |
| L4-L5 boards hand-built on `ActivityFrame` | L4, L5 | new boards sit on templates as data (A1) |

## 5. Authoring expectations (the short list; rule book sections in brackets)

- **Design order** [2]: module story and variety table first; then per lesson, core learning only -> examples ->
  story, activities, screens; full outline pressure-tested three times; one lesson built as a vertical slice first.
- **Six anchors** [2]; 6-7 Learn or Puzzle sections and 4-5 meaningful puzzles around them; no two quizzes adjacent;
  step tags match what the child does; step titles 23 characters at most [7].
- **Teach before any puzzle needs it** [Read first, 2]; quizzes ask only what was taught, balanced options, real
  misconceptions with feedback that explains the mistake [4].
- **Learning slides are kept** [3]: each designed on its own, every teaching slide has a figure, real lesson objects.
- **Boards** [4]: one step a screen, six layers, answers never on the picture's line, puzzles look like puzzles, honest
  results, storyboard each new board and get Suneet's OK first.
- **Code steps** [5]: real BlockLab, tab named "BlockLab", standard blocks, the puzzle forces its concept, an
  instruction names a required block.
- **Art** [6]: pictures match their words, American children, no text in pictures, 16:9 safe zones, ask before
  generating.
- **Words** [7]: Grade 1 reading level, no em dashes, US spelling, house voice ("Your turn!", "Quick check,"), honest
  about AI.
- **Teacher side** [8]: answers-only key on every step with a right answer; rail brief with minutes, the one line and
  two points; a pause-show-predict point in every Learn step; never name a grade.
- **Class format** [1]: remote, one child per device at home, 60-minute class; Concy is the help chat, never the
  teacher.

## 6. Pedagogical choices still open

### 6a. Resolved by the rules and Suneet's decisions (no further question)

| # | Choice | Resolution | Source |
| --- | --- | --- | --- |
| P1 | Lesson length | 50-60 minutes | Suneet 2026-12-03 |
| P2 | Beat cap on quiz steps | "Quiz time" card exempt | A2 |
| P3 | Teaching line | teacher notes, not the key | A3, `LESSON-RULES.md` 8 |
| P4 | Board answers in the key | yes, as board data; until then the note states the answer | A1, A7 N1 |
| P5 | Concy and AI helpers in AI02 | stay on | `LESSON-RULES.md` 9 |
| P6 | First meeting with AI and Concy | AI02 is the first AI Studio module in the LC band (after SAFE01, CT01), so AI02-N01 introduces both, as benchmark L1 does | `curriculum-master.csv`, `LESSON-RULES.md` 1 |
| P7 | Puzzle-only steps | the Lab tab; mixed teach-and-try stays a Learn step in LabConcepts | `LESSON-RULES.md` 2, A6 |

### 6b. My recommendation; the builder proceeds on it unless Suneet says otherwise

| # | Choice | Recommendation | Why |
| --- | --- | --- | --- |
| R1 | How to fill 50-60 minutes | aim for 55; spend the extra time on puzzles and teacher moments, never padding or more quiz | benchmark is 45-51; `LESSON-RULES.md` 2 "fix boredom with varied hands-on, never by removing learning" |
| R2 | Re-teaching "a program is steps in order" | don't. AI02 comes after CT01 (Think Like a Computer), so code steps practice CT01 skills | `curriculum-master.csv` prerequisites "Uses skills from: CT01" |
| R3 | The Lesson Master "individual check, 3-5 min" | each becomes one Puzzle or board step that tests that skill on its own | `lesson-master.csv` column "How practiced skills are used" |
| R4 | Skill IDs vs concepts | skill IDs (`AI02-S01`...) live in the Studio's data and drive its coverage check; lesson JSON keeps registry concepts, and onboarding chips match them | `LESSON-RULES.md` 5; registry is the app's contract |
| R5 | Step order lock | copy the benchmark (`strictOrder` on); recap copy still never claims skipped work | benchmark flags; `LESSON-RULES.md` 2 |
| R6 | The module thread | one picture AI per child, grown across N02-N09, with the Tricky List (started in N01) as the visible thread into the Expo (N10-N11) | AI02 flagship build in `curriculum-master.csv` |

### 6c. Only Suneet can decide (the G1-5 session asks him; none blocks D-1)

| # | Question | My recommendation |
| --- | --- | --- |
| S1 | Do the School Excellence modules with maths content (NUM01, JC-BR03, DATA02) stay in scope? | Yes: they are coding modules |
| S2 | After the pilot, does AI02 replace the live `teach-the-machine` module for paid rooms? | Decide after the pilot is played |
| S3 | Which AI02 lessons beyond N08, N10 and N11 (required by the curriculum) carry a BlockLab code step? | N03, N04, N05 get a short code step; N01, N02, N06, N07, N09 none (`REVIEW-TEACH-BACK.md` round 2) |
| S4 | ~~How does a visitor try a child's picture AI?~~ **Closed by the curriculum rows:** N09 "the friend's drawings arrive through playtest mode, or the teacher adds them from her screen"; N11 "playtest mode; until it exists, the teacher plays it on her shared screen while the classmate says what to tap". | The pilot uses the teacher's shared screen. Playtest mode is a separate later build. No external share link. |
| S5 | Are the individual checks (R3) recorded per child and shown to the teacher, or only played? | Only played in the pilot; no new tracking UI |
| S6 | Art for AI02: new painted art budget, and approval per lesson | Reuse benchmark art only where it matches the words; ask before any new art |
| S7 | Board storyboards need his OK [4]. Is the Studio's "approve" step that OK? | Yes: one approval screen per new board, by Suneet |

Not for AI02: `LESSON-RULES.md` "Open questions for Suneet" 1 (live-AI safety switch) applies to lessons that send a
child's words to a model. AI02's picture AI learns from drawings, so it does not block the pilot.

## 7. What D-1 should show from this brief

- The lesson page uses the benchmark's real shape (section 3) as its example data, with the slips (section 4) shown
  as failing checks.
- The module page holds the module story, the variety table and the thread (R6) before any lesson.
- A place where a 6c answer is recorded once it comes, so the builder never has to re-ask.

## 8. Carry-forward: what is pedagogy, what is a code gap (added after the builder's audit)

**Verified on production:**
- Each benchmark lesson keeps the child's work in its own ledger, stored per lesson id in the client store
  (`s.projects[projectId].doodle`, `DoodleM8L2Activities.tsx:104-106`). The L3 code says it reads the picture AI
  "on this device" (`lib/doodle/m8l3Activities.ts:7`).
- Later lessons find earlier work by **hard-coded benchmark ids**: `L2_LESSON = "doodle-l2-make-examples"`
  (`m8l3Activities.ts:23`), `L3_LESSON` (`m8l4Activities.ts:18`), `L4_LESSON` (`m8l5Activities.ts:25`).
- When the earlier work is missing (new device, Lesson 2 not done), L3 uses the practice picture AI (Lesson 1's six
  examples) **and says so on screen** (`m8l3Activities.ts:7-9`).
- Three more lists are keyed by benchmark id: onboarding (`onboarding.ts:419-423`), no confetti on wrong drops
  (`HELD_REWARD_LESSONS`, `lib/doodleWorld.ts:24`), standard type sizes (`lib/standardSizes.ts:6-10`).

**Pedagogy (decided; the Studio must make these true for AI02):**
1. The child's own work is the module thread: their picture AI and Tricky List grow from lesson to lesson (R6).
   Carry-forward is part of the learning, not decoration.
2. **Honest carry-forward.** A lesson that builds on earlier work shows the child's real earlier work, or says plainly
   that it is using a practice AI. It never shows practice data as "yours". Recaps and celebrations never claim work
   the child did not do (`LESSON-RULES.md` 2 and 4, "Honest results").
3. **Every lesson works without the earlier work** (absent child, skipped lesson, new device): a labeled practice
   fallback and a way to recover (`LESSON-RULES.md` 4, "Every missing-work path has a way to recover").

**Implementation gaps (Future code work; D-1 designs for them, nobody builds them yet):**
- **G1. A reused benchmark board carries no state into AI02.** Its source lesson is a hard-coded `doodle-l*` id, so
  in an AI02 lesson it would read the benchmark lessons' saved work or fall back to practice. This narrows A1/Q-C2:
  reuse "as it is" applies only to boards that read no other lesson's work. A board that consumes earlier work needs
  its source as configuration (for example "the picture AI from AI02-N02"), written by the Studio, not a constant.
  **Wider still:** the whole doodle world (bench, C and D boards, record diagrams, code-step plan, teacher peek)
  folds every lesson whose id starts with `doodle-` (`lib/doodleWorld.ts:44-52`). AI02 ids never start with
  `doodle-`, and no AI02 lesson that uses these surfaces reaches staging before K2 (`REVIEW-TEACH-BACK.md` round 2).
- **G2. Produces / consumes as lesson data.** In the Studio's model (D-2) each lesson declares what it produces (a
  picture AI, Tricky List entries, the Expo stand) and what it consumes, by reference within the module. The Studio's
  check fails a lesson that consumes something no earlier lesson produces, or has no labeled fallback.
- **G3. The three id lists** (onboarding, held rewards, standard sizes) become lesson fields or Studio-written
  registrations, so a new lesson does not silently miss them.
- **G4. The child's app reads only the lesson it opens.** The work is saved per student and lesson on the server
  (`student_progress.extra`, `play.routes.ts:174-190`), and the teacher's route already reads it
  (`rooms.routes.ts:497-516`), but the child's app loads only the open lesson, so L3 says "on this device". K2 copies
  the My Hatch fix (`lib/blipCarry.ts`: sibling rows fetched per session). No new table.

**Added to 6c (Suneet only):**

| # | Question | My recommendation |
| --- | --- | --- |
| S8 | ~~New server storage for a child's AI02 work?~~ **Closed, no new storage:** each lesson's work is already saved per student on the server (`student_progress.extra`, `play.routes.ts:174-190`); what is missing is the child's app reading sibling lessons, which K2 adds with the existing My Hatch pattern (`lib/blipCarry.ts`). | Only reopen if Suneet wants work shown outside the class. |

**What D-1 shows:** on the module page, a carry-forward map (each lesson's produces and consumes, with its fallback),
and the failing check when a link is missing. No D-1 screen implies that a reused benchmark board brings saved work
with it.
