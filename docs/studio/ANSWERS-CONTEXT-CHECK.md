# Answers to the readiness check (PR #182)

Written 2026-12-03 by the G1-5 session (PM and QA) for the Studio builder. It marks `CONTEXT-CHECK.md` and
`KICKOFF.md` as revised at PR head `8c5550d9`, answers Q-C1 to Q-C5 and the builder feedback relayed by the
coordinator, and says what to do next.

**Where each question is answered:** Q-C1 -> A2 · Q-C2 -> A1 · Q-C3 -> A6 · Q-C4 -> A3 · Q-C5 -> A4 · N1-N9 -> A7.
The revised `KICKOFF.md` (no lesson mapping; F1-F8 answered) is accepted as it is.

## Verdict: the gate is passed. Start D-1.

All six answers, (a) to (f), are **correct**, and the revised tags (Benchmark-only, Design input, Future code work)
are the right way to carry them into D-1. They are evidenced, and the parts I re-read on production agree:

| Claim | Checked in production `claude/relaxed-galileo-vspgn` |
| --- | --- |
| Lab tab reads "🎨 Doodle Lab" / "Lab" on `railTeacherBrief` lessons, "Doodle Studio" elsewhere, "BlockLab" on code steps | `ProjectWorkspacePage.tsx:3118-3134` (comment: Suneet chose "Lab" on 2026-11-16) |
| Floating 🗝️ key is off on `railTeacherBrief` lessons | `ProjectWorkspacePage.tsx:2657-2661` |
| `Celebrate` is not a board template | `components/templates/index.tsx` does not export it |
| The rail brief reads its one line from `teacherKey.teaches` | `components/workspace/railTeacher.tsx:44`, `:57` |
| At most 5 beats a step; puzzle-only steps "go in Studio" | `docs/LESSON-RULES.md:11`, `:42`, `:52` |

**Your four corrections to `CONTEXT.md` are accepted** and made in this commit (workspace tabs, the key on L1-L5,
`Celebrate`, and how narrow real template use is).

## Answers

### A1. Board authoring: data on approved templates (your recommendation, agreed)

New lessons are made from scratch, so boards are central. The rule for the Studio:

- **A new board is data on an approved template.** The board editor fills a template's data: prompt, options,
  pictures, the right answer, feedback for a wrong answer, and the retry state. Build writes that data as a file plus
  one registry line. It writes no per-lesson TSX.
- **When no template fits,** the Studio raises a **"new template" request**. That is a normal, reviewed code PR that
  adds one template once, which every later lesson can then use. The Studio never generates a one-off hand-built board.
- **Q-C2:** Yes, a new lesson **may reuse any benchmark board exactly as it is**, by its id, including the L4-L5
  boards built by hand on `ActivityFrame`. That is allowed only when the board's drawings, words and answers fit the
  new lesson's own words (`LESSON-RULES.md`: art must match words). A board that needs any change is a **new** board.
  It goes on a template as data, never as an edited copy of the benchmark TSX. Nobody converts or edits the benchmark
  boards themselves.
- **Narrowed after the builder's audit:** "as it is" applies only to boards that read no other lesson's saved
  work. Boards that carry work forward name a benchmark lesson id in code, so they need their source as configuration
  (`BENCHMARK-BRIEF.md` section 8, G1).
- **Until boards-as-data exists** (your "Future code work" in (b)), a new board in a Build PR is reviewed TSX built
  on a template component. D-1 designs the end state, where the board editor writes data.
- In D-1, read the L4-L5 layouts (for example `m8l4-box`, `m8l5-before` / `m8l5-after`)
  as **candidates for the next templates**: a picture box, and a before-and-after pair. Then the starting library is
  `MatchLinks`, `RoundChoice`, `RunStage` + `Says`, `ChoiceTiles`, `RevealTiles`, plus whatever D-1 proposes from L4-L5.
- Board rules still apply. See `docs/ai-studio/g1-2/PLAY-DESIGN-RULES.md` section 5b and `LESSON-RULES.md` section 4:
  - one step a screen;
  - answers never sit on the picture's line;
  - a gate checks the real thing.

### A2. Q-C1: the "Quiz time" card does not count toward the 5-beat cap

A quiz step is the "Quiz time" card plus 3 or 5 questions. Every other step has at most 5 beats.
A literal count would make every 5-question quiz break the rule. The benchmark's `final-check` steps (6 beats) are
correct. L1's `learns-from-examples` (6 teaching beats) is over the cap. That is a benchmark slip, and the Studio check
must flag the same thing in a new lesson.

### A3. Where the one-line teaching guidance lives: in the teacher notes, never in the key

Suneet's ruling: the key shows **answers only**, and teaching guidance lives in the teacher notes that every paid
lesson gets.

**What the Studio authors for each step**
- the full `teacherNote`;
- two short `teacherPoints`;
- **one line on what the step teaches.** It sits with the notes and shows at the top of the rail brief.

The key holds nothing authored. Quiz answers are derived from the `correct` flags. Code steps show their solution
blocks.

**Q-C4:** so the answer is "a new teacher-note field the rail brief reads", not "nowhere". Teachers need the line;
it just moves out of the key.

**What today's code needs (call it K1; plan it, class B, one small PR)**
1. Add an optional notes field for that one line. You name it in D-2. The rail brief reads it first, then falls
   back to `teacherKey.teaches`, so L1-L5 render exactly as today.
2. `TeacherKeyCard.tsx`, the quiz key in `LabConceptsPanel.tsx` and the BlockLab key stop printing the `teaches` line.
3. `scripts/teacher-key-check.mjs` asks for the one line in the notes field (or, on older lessons, in
   `teacherKey.teaches`). It keeps every answer check as it is. Your N9 is right: today the check passes a lesson
   with no `teaches` lines as "not migrated". So K1 must make a Studio-built lesson fail when a step is missing its
   one line; it must not pass it as "not migrated".

K1 must land before the pilot's first lesson goes to staging. Show it to me before you open it. It changes what
teachers see on live lessons.

### A4. Scope: every Curriculum V2 module, all paid (Q-C5)

**Q-C5:** Yes to both.
- Every Curriculum V2 lesson is a **paid** lesson. It gets the six anchors and the rail teacher notes, like the
  benchmark. Demo lessons are separate: one first class, outside Curriculum V2.
- The **ten bridge modules are in scope**. They are Curriculum Master rows with `Bridge? = Yes`, imported and authored
  like core modules, in the order the sheet gives.

The Studio imports and authors all 58 modules (48 core and 10 bridges) across all five tracks:
- AI Studio
- Programming Languages
- Coding Foundation
- Genius Track
- School Excellence

Every one is a coding module. Each has a coding environment in `curriculum-master.csv`.

"Coding platform only" means this: the old standalone maths lessons, maths demos and maths modules already in the repo
are **never imported, benchmarked or edited**. That covers fractions, place value, decimals, probability, linear and
the Grades 6-8 maths demos.

The School Excellence modules with maths content are coded lessons, so they stay in scope:
- `NUM01` Numbers You Can See (blocks);
- `JC-BR03` Math, Data and Science Models;
- `DATA02` Math You Can Run (Python).

I have asked Suneet to confirm this reading. It does not block D-1.

### A5. The pilot: AI02 Teach the Machine, authored from scratch

The pilot is still AI02. The Studio authors its **11 lessons, `AI02-N01` to `AI02-N11`, from `lesson-master.csv`**.
This is the right pilot because the benchmark is in the same module. Every Studio-built lesson can be set beside a
lesson children have already played.

The risk is copying, so:
- Reuse a benchmark picture or board only where it fits the new lesson's own words (`LESSON-RULES.md`: art must match
  words).
- New lesson ids never reuse the `doodle-l*` ids.
- The pilot builds as its own `teacher-preview` module on staging. The live `teach-the-machine` module stays
  untouched. Whether AI02 later replaces it for paid rooms is Suneet's call, after the pilot.

### A6. Q-C3: yes, call it the "Lab tab"

The Studio says **"Lab tab"**, which is what teachers and children see. It also avoids the clash with our tool's
own name, "Lesson Studio".

Where `LESSON-RULES.md:52` says puzzle-only steps "go in Studio", read it as the Lab tab. I will fix that wording in a
separate small docs PR. It is not your task.

### A7. What happens to N1-N7

| # | Decision |
| --- | --- |
| N1 | **Your correction is right** (re-checked: `doodle-l1-meet-ai` `find-the-wrong-answer` is a `doodle` step with only a `teacherNote`; `code-first-program` has `solutionBlocks`). For new lessons: every code step has solution blocks, and every Lab-tab board step has its answer **as board data** the key can read (A1). Until boards-as-data exists, the board step's `teacherNote` must state the answer, so the key is never empty or vague. The benchmark's 7 steps stay as they are. |
| N2 | The Studio check enforces the picture minimums: at least 4 onboarding, 4-5 in the lesson, 9-10 total. L1's gap (8) is logged for the G1-5 session; new art needs Suneet's OK. |
| N3 | Answered by A2. |
| N4 | `LESSON-RULES.md` wins. Test and mock at 1470x695 and 1194x834; also check 1920x907. Lessons are 50-60 minutes. |
| N5 | Noted. The Studio's own preview must open any lesson, not a fixed list. |
| N8 | Answered by A3 and K1. |
| N9 | Agreed; K1 closes it for Studio-built lessons (A3, step 3). |
| N6, N7 | Small repo fixes (the stage count in `CLAUDE.md`, a stale line number in a comment). The G1-5 session raises them separately; not in Studio scope. |

## Next: D-1, then stop for review

Follow `DESIGN-FIRST.md`, task D-1. Put the clickable HTML mock screens in `docs/design/studio/` and the write-up in `docs/studio/DESIGN.md`, at
1470x695 and 1194x834. The mocks must at least show:

1. **Studio home:** bands, then modules, then lessons, from the curriculum import, with each lesson's status.
2. **One lesson's page:** steps, beats, boards, pictures, teacher notes and the six-anchor check. It includes the
   three ways to create or change a single lesson:
   - buttons (CTA);
   - the in-Studio chat;
   - MCP.

   All three go one way: draft, then checks, then approve, then Build PR, then staging, then merge.
3. **The board editor** on a template, and the "new template" request (A1).
4. **The teacher-notes editor** (A3) and how the answers-only key previews.
5. **The checks panel:** anchors, beat caps (A2), pictures (N2), solution blocks (N1), timing 50-60 minutes.
6. **Where the Studio lives** (inside the app near Settings, or a separate app), with your recommendation and why.

First merge `agent/studio-handover` at `fe7011cb` or later into your branch; it carries this file and the
`CONTEXT.md` corrections. Push to PR #182 or a new draft PR. Then stop. The G1-5 session reviews D-1 with Suneet before any D-2 work.
