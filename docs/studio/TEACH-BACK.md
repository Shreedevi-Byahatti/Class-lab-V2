# Teach-back: the benchmark, the new AI02, and the rules (DRAFT)

**Status: reconciled.** The lead accepted D1, D2 and D3 (`REVIEW-TEACH-BACK.md` round 3, handover `a7132e3b`).
Sections 1-4 were written before the brief arrived, on purpose, and are kept as written except where section 5 marks a
line corrected. Section 5 is the record of the comparison. The remaining owner choices are non-blocking defaults
(section 5c). D-1 resumes on them.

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

## 5. Check against the lead's documents (`BENCHMARK-BRIEF.md` with section 8, `REVIEW-TEACH-BACK.md`; handover `4bc6cc25`)

### 5a. Agreed, and re-checked in the files

| Point | Evidence I re-checked | Result |
| --- | --- | --- |
| Benchmark vs legacy vs new AI02; the legacy ids are still in `teach-the-machine.lessonIds` | `projects/index.json:34-48`; `catalog/modules.json` (script) | Agrees |
| Minutes 50 / 45 / 51 / 51 / 50; code-step ids; `controls_repeat_ext` in L3 | step ids, `stageType: "yard"`, the step sums | Agrees |
| The six lesson flags, the same on all five | script over the five files | Agrees |
| Two `teacherPoints` and a `teacherNote` on every step | script over every step | Agrees: none missing |
| The six benchmark slips | `CONTEXT-CHECK.md` (a)-(e); section 1 here | Agrees |
| Q-T1, Q-T2: continuity is fixed to benchmark ids; tag boards "stateless" or "reads X from lesson Y"; K2 with a labeled practice fallback; K3 lesson-file fields | `m8l3Activities.ts:7-9`, `:23`; `standardSizes.ts:5-11`; `doodleWorld.ts:24` | Agreed. Also, by my count of each `DoodleM8L<n>*.tsx` file's references, the L1 and L2 board files read no other lesson, so they are the stateless candidates. |
| Honest carry-forward; every lesson works without the earlier work (section 8, pedagogy 1-3) | `LESSON-RULES.md` 2 and 4 | Accepted |
| Q-T3: the code step is a per-lesson choice in D-1, with minutes planned both ways | brief S3 | Accepted |
| Q-T4: "most alike" is taught in N03, linked to N02's grid and N04's tricks (R7) | `m8l3Activities.ts:11-13` | Accepted |
| Q-T5: **my guess was wrong.** SAFE01 never mentions AI or Concy, so N01 keeps a short "meet Concy" moment | `LESSON-RULES.md:26`; SAFE01-N01..N05 titles | Accepted (already struck through in section 4) |
| Q-T6: aim for 55 minutes; Q-T7: the Expo runs N01 to N11 | brief R1, R6 | Accepted |

### 5b. Three disagreements, with evidence (all accepted, round 3)

**D1. Continuity: agreed in principle; three facts change the plan.** *Accepted (round 3).*

1. **A fourth id-keyed mechanism: the `doodle-` prefix.** Section 8 lists three id lists. A fourth keys the module
   "world" by a name prefix, in the client and on the server:
   - **Client:** `isDoodleProject` is `startsWith("doodle-")`, and `DOODLE_LESSON_ORDER` is every `doodle-` id in
     global index order (`lib/doodleWorld.ts:44-52`). The fold built from it holds the Tricky List
     (`DoodleRecordDiagrams.tsx:89-228` reads `world.tricky`). It is also used at 8 call sites, including the
     teacher's peek (`PeekPanel.tsx`).
   - **Server:** the teacher's student view gathers sibling lessons with `/^(blip|doodle)-/` and
     `.like("project_id", "doodle-%")` (`api/_routes/rooms.routes.ts:497-516`).
   - **Effect:** a new AI02 id is either outside the world (no Tricky List, no teacher peek) or, if it starts with
     `doodle-`, folded together with the benchmark and legacy lessons.
   - **Consequence:** K2 is module scope, not only "find the picture AI". It also touches `api/`, so K2 is
     deploy-affecting and goes through the release-verification protocol.
2. **K2 must land before N01 reaches staging, not N03.**
   - N01 starts the Tricky List (its curriculum row says "Tricky List started").
   - The teacher's peek is part of every lesson's teacher layer.
   - Both depend on the prefix world above.
3. **G4 / S8: the work is already saved on the server. What is missing is the child's app reading it.**
   - `PUT /api/play/progress` stores the whole state blob in `student_progress.extra`, per student and lesson
     (`play.routes.ts:174-190`, `:284`).
   - The teacher's route reads `extra->doodle` from it (`rooms.routes.ts:509`).
   - The child's app loads only the lesson being opened. My Hatch already solved this: `blipCarry` fetches the sibling
     lessons' rows from the server each session (`lib/blipCarry.ts:9-26`, `store.ts:2245-2262`). Teach the Machine
     has no equivalent, so L3 says "on this device".
   - **What I'd do instead:** K2 copies the `blipCarry` pattern for the module. That needs no new table, so S8 becomes
     "is the existing per-lesson row enough for the Expo?" rather than a class C storage change.
   - **The risk of the current framing:** Suneet is asked to approve new server storage that may not be needed.
   - Inferred: rows exist only for room students on `/play` sessions; not traced for teacher sandbox use.

**D2. The brief's section 3 (the nine parts) is a list of ingredients, not an order.** *Accepted (round 3).*

**Evidence** from the step lists:
- Learn steps also come after Checkpoint 1: L1 step 9, L3 step 5, L4 step 6.
- Debug comes before the Lab and code steps in L1-L3 and after them in L4-L5.
- Debug is on the Lab tab in L1 and L3, and in LabConcepts in L2, L4 and L5.
- `LESSON-RULES.md:31`: "no fixed order beyond" the anchors.
- Also: the Lab-tab steps in L2-L5 and the unplugged steps in L4-L5 open with one painted story picture, which counts
  toward the in-lesson minimum.

**What I'd do instead:** the Studio checks the six anchors plus the ingredients, and never offers a nine-slot template.

**The risk:** eleven AI02 lessons with the same frame, against the variety rule (`LESSON-RULES.md` section 2,
"Variety").

**D3. S4 (the Expo visitor): the curriculum rows already answer it.** *Accepted (round 3).*
- N09: the friend's drawings arrive "through playtest mode, or the teacher adds them from her screen".
- N11: "playtest mode; until it exists, the teacher plays it on her shared screen while the classmate says what to
  tap".
- The brief recommends a portfolio share link, and section 8 (G4) builds on it. That is a bigger build: a trained AI
  shared outside the class is a child-safety question for the AI gate.

**What I'd do instead:** follow the rows. The pilot uses the teacher's shared screen; playtest mode is its own later
build. Inferred: no playtest mode exists for the picture AI today (`playtest` hits in `client/src` are unrelated).

**The risk:** S8 and S4 get approved for a sharing feature the curriculum did not ask for.

### 5c. Reconciled, and what stays with Suneet (non-blocking defaults)

**Closed (`REVIEW-TEACH-BACK.md` round 3, `a7132e3b`):**

- **D1** accepted. K2 scopes the client world (fold, Tricky List, bench, boards, record diagrams, code-step plan) and
  the server's teacher view by **module**, not by id prefix.
  - It copies the `blipCarry` pattern: no new storage.
  - It lands **before AI02-N01 reaches staging** (round 3 supersedes round 2's "N01 not blocked").
  - It touches `api/`, so it needs full release verification: a green `verify-release` on the preview before merge.
  - **S8 is closed.**
- **D2** accepted. No nine-slot template. The Studio checks the six anchors plus an ingredient list in any order, and
  runs the variety table across the module. One painted story picture opening a Lab or unplugged step counts toward
  the in-lesson minimum.
- **D3** accepted. Pilot visitors use the teacher's shared screen (N09, N11 rows). Playtest mode is a later build. No
  portfolio share link. **S4 is closed.**

**Also settled (round 2):**
- **N02:** the grid of squares is a teacher-led learning slide with a coded diagram of the child's own drawing. It is
  not a child task.
- **N03:** "most alike" is taught there as one Learn step (default; the owner may move it to N04).
- **N01:** keeps a short meet-Concy safety moment inside the people-are-in-charge step.
- **N08, N10, N11:** real BlockLab steps, practicing CT01-S02 and never re-teaching it.
- **AI02 ids never start with `doodle-`.**

**Owner choices left to Suneet.** None blocks D-1; the Studio proceeds on each default and records his answer once in
the decisions register.

| # | Choice | Default the D-1 mock uses |
| --- | --- | --- |
| S1 | School Excellence modules with maths content (NUM01, JC-BR03, DATA02) stay in scope | Yes: they are coding modules |
| S2 | AI02 replaces the live `teach-the-machine` module for paid rooms | Decided after the pilot is played |
| S3 | Code steps beyond N08, N10, N11 | Short code steps in N03, N04, N05; none in N01, N02, N06, N07, N09. Minutes are shown both ways. |
| S5 | Individual checks recorded per child and shown to the teacher | Played only in the pilot; no new tracking UI |
| S6 | Art budget and per-lesson approval for AI02 | Reuse benchmark art only where its words match; ask before any new art |
| S7 | Is the Studio's "approve" on a board storyboard Suneet's OK | Yes: one approval screen per new board, by Suneet |

### 5d. What D-1 shows for new AI02 ids

1. **Ids.** New ids from the curriculum Lesson ID (format in D-2). `doodle-l*` is refused.
2. **Carry-forward map on the module page** (brief section 8):
   - each lesson's produces and consumes, by reference within the module, each with its labeled practice fallback;
   - the failing check when a lesson consumes something no earlier lesson produces, or has no fallback.
3. **Wiring blockers on the module page:**
   - K1 and K3 before the first lesson reaches staging;
   - K2 (module world, including the teacher peek) before N01 (D1, closed).
4. **Board tags.** Each board is "stateless" or "reads <what> from <lesson in this module>". A benchmark board that
   reads a fixed `doodle-l*` id is "Not reusable as it is", with the file and line. No screen implies that a reused
   board brings saved work with it.
5. **Lesson look.** Standard look and held rewards come from lesson fields (K3), not a list.
6. **Lesson plan.** The anchors plus an ingredients checklist, with no fixed order (D2). The code step is a per-lesson
   choice on the S3 default (N03/N04/N05 short; N08/N10/N11 required), with minutes shown both ways. The plan aims
   for 55 minutes.
7. **Honest copy.** The child sees "your picture AI" only when it is theirs; otherwise "a practice AI".
8. **Decisions register:** S1-S8 and D1-D3, each recorded once with its answer. S4, S8 and D1-D3 show as closed.
9. **N11 Expo screen:** the teacher's shared-screen flow, with no share link.
