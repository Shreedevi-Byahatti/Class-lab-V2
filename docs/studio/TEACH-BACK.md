# Teach-back: the benchmark, the new AI02, and the rules (DRAFT)

**Status: compared with the G1-5 lead's `BENCHMARK-BRIEF.md` (handover `bb9e15a5`); three disagreements wait for
the lead (section 5).** Sections 1-4 were written before the brief arrived, on purpose, so the check was not anchored
on it. They are kept as written, except where section 5 marks a line corrected. D-1 is not marked ready until section 5
is reconciled.

Written 2026-12-03 by the Studio builder session. Tags: **Verified** (checked, with the file or command named),
**Inferred** (believed, not checked).

Source for sections 1-2, unless a line says otherwise: the five lesson files
`client/src/data/projects/doodle-l{1..5}-*.json` and their `-slides.ts`, read with a script that prints every step's
tag, stage, minutes, beats, board and `teacherKey.teaches`.

## 1. The benchmark's progression (Teach the Machine L1-L5, read-only)

| Lesson | Minutes | The one idea | What the child does with their own picture AI | Code step (Sorting Yard) |
| --- | --- | --- | --- | --- |
| L1 What Is AI? (`doodle-l1-meet-ai`) | 50 | AI learned from examples; it can be wrong even when it sounds sure; people check and decide | Meets a ready-made picture AI and checks its answers with hand signals (fits / does not fit / not sure) | "My first program": steps in order |
| L2 What Do Examples Teach It? (`doodle-l2-make-examples`) | 45 | An example is a drawing plus its right name; a wrong name teaches it wrong | Draws 2 circles and 2 triangles, names them, checks every name, fixes the wrong one, presses Teach | none |
| L3 How Does It Answer? (`doodle-l3-how-it-answers`) | 51 | It finds the most alike example and says its name; a fair test is a new drawing | Tests its own AI: "I thought, it said, I checked" | "Code: repeat" |
| L4 Can I Find Where It Goes Wrong? (`doodle-l4-find-where`) | 51 | It only learned the kinds it was shown; its picture box fixes size and place, never turning; fooled is not broken | Designs a drawing to fool its own AI and reports it honestly | "Code: when it's fooled" |
| L5 Can I Make It Better? (`doodle-l5-make-better`) | 50 | Teach the missing kind; test the same drawings before and after; changed is not always better | Picks drawings, tests, teaches one new example, tests the same drawings again | "Code: test, Teach, test" |

**Verified.** The minutes are each file's `estimatedMinutes` and the sum of its steps.

**The spine that runs through all five:**
- **Same check every time.** L1's hand signals become L3's habit, "I thought, it said, I checked". L4 and L5 use
  the same habit.
- **The child's own AI.** It is made in L2, and L3-L5 work on that same AI.
- **The story.** The onboarding pictures count down to the Expo: L1 "The Doodle Expo is coming!", L2 "getting
  closer", L3 "almost here", L4 "very close now". Each summary's painted "Next time" picture sets up the next lesson.

**The shape every lesson follows** (Verified, from the step lists):
1. Introduction: a story picture, then "last time" (from L3 on), then "today".
2. One or two Learn steps.
3. Checkpoint 1 (Quiz time + 3 questions), at step 3 or 4.
4. Unplugged, at step 5-7.
5. One or two Lab-tab boards, then the Sorting Yard code step.
6. Debug, at step 7-10. It is always a real fault the child must see.
7. Checkpoint 2 (Quiz time + 5 questions).
8. "You did it!": the celebrate picture, the big ideas, then the "Next time" picture.

The two quizzes are never next to each other.

## 2. The benchmark versus the new AI02

| | Benchmark (Teach the Machine L1-L5) | New AI02 (the pilot) |
| --- | --- | --- |
| What it is | Five published lessons children play today | Eleven lessons, `AI02-N01` to `AI02-N11`, from `lesson-master.csv` |
| Studio's relation | The quality bar only. Never tracked, edited, converted or re-timed | Authored from scratch in the Studio |
| Ids | `doodle-l1-meet-ai` ... `doodle-l5-make-better` | New ids; never `doodle-l*` |
| Where it runs | The live `teach-the-machine` module | Its own teacher-preview module on staging; whether it replaces the live module is Suneet's call after the pilot |
| Length | 45-51 minutes | 50-60 minutes; under 50 is a finding |
| Teacher key | Prints answers and a `teaches` line | Answers only. The one line moves to the teacher notes (K1) |
| Reuse | Its pictures and boards may be reused as they are, only where they fit the new words | Anything that needs a change is new: a new picture, or a new board on a template |

**Topic overlap, for setting lessons side by side** (Inferred from titles and skills; this is not a file mapping):
- N01 ↔ L1. N01 adds rules-versus-learned (two machines, one with a rule card) and people-or-computer sorting. L1's
  Concy safety and first program are not in N01's skills.
- N02 ↔ L2. N02 adds "the drawing as a grid of filled and empty squares, the way the machine sees it".
- N03 ↔ L3, but N03's skills are the fair test set and testing with new examples. "It finds the most alike example"
  is not named.
- N04 ↔ L4.
- N05 ↔ L5.
- **N06-N11 have no benchmark lesson**: the sneaky wrong card, things it never learned, the AI's answer in code,
  fairness across drawers, Expo build, Expo day.

## 3. The rules I treat as non-negotiable

**Shape** (`docs/LESSON-RULES.md` section 2):
- Every lesson has the six anchors.
- At most 5 beats a step. The "Quiz time" card is not counted (A2).
- One idea a beat.
- The two quizzes are never adjacent.
- No standalone puzzle that teaches nothing.
- About 6-7 Learn or Puzzle sections and at least 4-5 meaningful puzzles.
- Step titles of 23 characters or fewer.

**Boards:**
- One step a screen.
- Only tappable things look tappable.
- Answers never sit on the picture's row.
- A gate checks the real thing.
- Puzzles look like puzzles.

**Pictures:**
- At least 4 onboarding, 4-5 in-lesson, 9-10 in total.
- Every picture matches the exact words of every slide that uses it.
- No text in pictures.
- Ask Suneet before any art is generated.

**Teacher:**
- The key shows answers only, derived from the lesson.
- The teaching line, the notes and the two points live in the rail notes. Every paid lesson has them.
- The rail never shows prep lists or invented banners.

**Learning slides are the teacher's explain time.** Never cut them to fix pacing.

**AI:**
- Concy never teaches or narrates.
- Where AI may appear comes from the curriculum's AI Access column.

**Words:**
- US English and plain words.
- No em dashes.
- No "ClassLab" in anything a child, parent or the public sees.

**Release:**
- The gates pass, and someone plays the lesson as a child and as a teacher.
- A layout fault is a defect.
- Every review ends with "Found this run".

## 4. Teaching and build questions this read raised

Two of these are code facts that change D-1. **Verified** unless tagged.

**Q-T1. The benchmark's continuity is wired to its own lesson ids.** It changes A1 (Q-C2), "reuse a benchmark board
as it is".
- L3-L5 boards and the Sorting Yard read the child's picture AI from Lesson 2's ledger by a fixed id:
  - `L2_LESSON = "doodle-l2-make-examples"` (`lib/doodle/m8l3Activities.ts:23`);
  - `L3_LESSON` and `L4_LESSON` (`m8l4Activities.ts:18`, `:116`; `m8l5Activities.ts:25-26`);
  - read at `YardStage.tsx:157-159`, `DoodleM8L4Activities.tsx:285-286` and `DoodleM8L5Activities.tsx:62`.
- `m8l2-make-examples` saves to the lesson that hosts it (`DoodleM8L2Activities.tsx:106`).
- So in a new AI02 lesson, a reused L3-L5 board would read the child's **benchmark** AI, or the practice AI, never
  the one the child made in AI02-N02.
- **Proposal:**
  - Reuse as-is is safe only for boards that read no other lesson's data. The Studio marks every board "stateless"
    or "reads lesson X".
  - The child's AI should come from a module-level lookup, not a fixed id. That is a code change (call it K2). It
    must land before AI02-N03 can use the child's own AI.
- Needs Suneet and the lead.

**Q-T2. The benchmark look is a fixed list of five ids.** `STANDARD_SIZE_LESSONS` (`lib/standardSizes.ts:5-11`)
gives L1-L5 their standard type scale, the "getting ready" cover and the Concy avatar. It is used at 6 call sites.
- A new AI02 lesson would get none of that unless the list changes.
- `HELD_REWARD_LESSONS` (`lib/doodleWorld.ts:24`) is the same kind of list.
- **Proposal:** make both a lesson-file field (call it K3, with K1). It must land before the first pilot lesson
  reaches staging.

**Q-T3. Code steps.** L1, L3, L4 and L5 each have a Sorting Yard code step, about 5 minutes each. AI02's curriculum
names code only in N08 (S09, using an AI answer in code). Does every new AI02 lesson keep a code step, or only N08?
It changes the minutes and the step plan of every lesson.

**Q-T4. The mechanism.**
- In the benchmark:
  - L3 teaches "it finds the most alike example" (k = 1, `m8l3Activities.ts:11-13`);
  - L4 teaches the picture box.
- In the curriculum:
  - N02 asks for the grid of filled and empty squares;
  - no later skill names "most alike".
- Is "most alike" still taught? If yes, where: in N02 with the grid, or in N03?

**Q-T5. Concy safety.** L1 teaches it; N01's skills do not include it. LC runs SAFE01, then CT01, then AI02.
~~Inferred: AI02-N01 drops it because SAFE01 has already covered safety.~~ **Corrected (section 5):** wrong.
`LESSON-RULES.md:26` says Grades 1-2 meet AI and Concy for the first time in the AI Studio modules, so AI02-N01
introduces Concy, as the brief's P6 says.

**Q-T6. The extra minutes.** The benchmark runs 45-51 minutes; new lessons run 50-60. Inferred: the extra 5-10
minutes go to more meaningful puzzles, never to padding the learning slides. Confirm.

**Q-T7. The story arc.** The benchmark's Expo arrives after L5. In AI02 it is N10-N11, so the countdown must stretch
over nine lessons. Benchmark onboarding art such as "The Expo is getting closer!" fits a new lesson only if its words
match that lesson.

## 5. Check against the G1-5 brief (`BENCHMARK-BRIEF.md`, handover `bb9e15a5`)

### 5a. What I re-checked in the files, and it agrees

| Brief claim | How I checked | Result |
| --- | --- | --- |
| Benchmark = the five `meet-ai` ... `make-better` files; legacy = `doodle-l1-two-jobs` ... `doodle-l10-expo`, still in `teach-the-machine.lessonIds` | `projects/index.json:34-48`; `catalog/modules.json` read with a script | Agrees |
| L1-L5 minutes 50 / 45 / 51 / 51 / 50 | `estimatedMinutes` and the step sums | Agrees (matches section 1) |
| Code steps `code-first-program`, none in L2, `code-repeat` (with `controls_repeat_ext`), `code-when-fooled`, `code-test-teach-test` | step ids and `stageType: "yard"`; `controls_repeat_ext` in the L3 file | Agrees |
| Flags `sidebarMode: "stepFocus"`, `railTeacherBrief`, `focusMode`, `strictOrder`, `quizLook: "play"`, `celebrations` | all five files | Agrees: all six are set the same way on all five |
| Every step has two `teacherPoints` and a `teacherNote` | script over every step of all five | Agrees: no step is missing either |
| Six slips (45-51 minutes; L1's 6-beat step; L1's 8 pictures; `teaches` in the key; 7 board answers only in TSX; L4-L5 boards on `ActivityFrame`) | my `CONTEXT-CHECK.md` (a)-(e) and section 1 here | Agrees, all six |
| The child's thread: one picture AI made in L2, then tested, fooled and fixed | section 1 here | Agrees |
| P6: AI02-N01 introduces AI and Concy | `LESSON-RULES.md:26` | Agrees; **corrects my Q-T5** |
| R1 (aim for 55 minutes, extra time on puzzles and teacher moments) and S3 (code steps) | my Q-T6 and Q-T3 | Agrees; S3 is the same question |

### 5b. Where I disagree (for the lead to reconcile)

**D1. "Reuse a board as it is" and "flags to copy" are not enough for new AI02 ids.** **Verified** in code.

1. **Cross-lesson state is keyed by id.**
   - The L3, L4 and L5 boards and diagrams read the child's picture AI from fixed benchmark ids: `L2_LESSON`,
     `L3_LESSON`, `L4_LESSON` (`lib/doodle/m8l3Activities.ts:23`, `m8l4Activities.ts:18`, `:116`,
     `m8l5Activities.ts:25-26`). So does the Sorting Yard (`YardStage.tsx:157-159`).
   - The L1 and L2 board files read no other lesson. I counted each `DoodleM8L<n>*.tsx` file's references.
2. **The module "world" is keyed by an id prefix.**
   - The fold that builds the Tricky List and the module plan takes only ids that start with `doodle-`, in global
     index order (`lib/doodleWorld.ts:44-52`).
   - Its readers include the teacher's peek panel (`PeekPanel.tsx`; 8 call sites of `isDoodleProject` in all).
   - A new AI02 id that does not start with `doodle-` is left out of the Tricky List and the teacher peek.
   - One that does start with `doodle-` is mixed with the benchmark and legacy ledgers.
   - So the brief's R6 thread (one AI across N02-N09, Tricky List from N01) cannot work on today's code with new ids.
3. **The benchmark look and the held rewards are lists of ids, not flags.**
   - `STANDARD_SIZE_LESSONS` (`lib/standardSizes.ts:5-11`) gives the type scale, the "getting ready" cover and the
     Concy avatar.
   - `HELD_REWARD_LESSONS` (`lib/doodleWorld.ts:24`) holds back reward pop-ups so they do not cover a held visual.
     Its comment records confetti and "Level up!" firing on wrong answers before the fix (played audit 2026-11-11).
   - Copying the six flags gives a new lesson neither.

**What I'd do instead:** two more small, planned code PRs beside K1, each shown before it is opened:
- **K2:** a module-scoped doodle world. The fold order comes from the lesson's catalog module, and "the child's
  picture AI" is the latest child model in that module.
- **K3:** the standard look and the held rewards become lesson-file fields.

K3 must land with K1, before the first pilot lesson reaches staging. K2 must land before N01, because the Tricky List
starts there.

Reuse rule: a benchmark board is reusable as it is only if it reads no other lesson's data (today: the L1 and L2
boards) **and** fits the new words.

**The risk if we don't:** pilot lessons render in the wrong type scale, pop rewards over teacher holds, and lose the
child's AI between lessons. None of these shows in `validate:lessons`.

**D2. Section 3's nine parts are the ingredients, not an order.** **Verified** from the step lists:
- Learn steps also come after Checkpoint 1: L1 step 9, L3 step 5, L4 step 6.
- Debug comes before the Lab and code steps in L1-L3, and after them in L4-L5.
- Debug is on the Lab tab in L1 and L3, and in LabConcepts in L2, L4 and L5.
- `LESSON-RULES.md:31` says there is "no fixed order beyond" the anchors.

Small fact: the Lab-tab steps in L2-L5 and the unplugged steps in L4-L5 open with one painted story picture. That counts toward the
in-lesson picture minimum.

**What I'd do instead:** the Studio's lesson plan checks the six anchors and the ingredients. It never offers a
nine-slot template.

**The risk if we don't:** every AI02 lesson gets the same frame, which the variety rule forbids.

**D3. S4 (the Expo visitor): the curriculum rows already answer it.**
- N09: the friend's drawings arrive "through playtest mode, or the teacher adds them from her screen".
- N11: "playtest mode; until it exists, the teacher plays it on her shared screen while the classmate says what to
  tap".

The brief recommends a portfolio share link instead. That is a bigger build (a trained AI that persists and is shared
outside the class) and a child-safety question for the AI gate.

**What I'd do instead:** follow the rows. The pilot uses the teacher's shared screen; "playtest mode" is a later build
of its own. Inferred: no playtest mode exists for the picture AI today; `playtest` hits in `client/src` are unrelated.

### 5c. Still open after the brief

- **Q-T4, the "most alike" mechanism.** The brief does not cover it. L3 teaches it; no AI02 skill names it; N02 asks
  for the drawing as a grid of squares. Is it taught, and where?
- **Q-T7, the story arc.** Partly covered by R6. The Expo countdown art fits only lessons whose words match it.

### 5d. What D-1 must show for new AI02 ids (from D1-D3)

1. **Ids.** The Studio assigns each lesson a new id from its curriculum Lesson ID (format decided in D-2) and refuses
   `doodle-l*`.
2. **Module wiring on the module page.**
   - Where the child's picture AI and the Tricky List live: the module-scoped world.
   - K1, K2 and K3 as blockers. Staging is blocked until K1 and K3; N01 onward also needs K2.
3. **Board reuse check.** Every board shows what it reads: nothing, its own lesson, or the module world. A benchmark
   board that reads a fixed benchmark id shows "Not reusable as it is", with the file and line.
4. **Lesson look.** The standard look and the held rewards are set as lesson fields once K3 exists, not by a list.
5. **Lesson plan.** The anchors plus an ingredients checklist, with no fixed order (D2).
6. **Decisions register.** S1-S7 and Q-T4, each recorded once with its answer (brief section 7).
