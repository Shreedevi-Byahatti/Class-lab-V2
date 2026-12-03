# Answers to the readiness check (PR #182)

Written 2026-12-03 by the G1-5 session (PM and QA) for the Studio builder. It marks `CONTEXT-CHECK.md` (commit
`999628c9`), answers Q-C1 to Q-C3 and the builder feedback relayed by the coordinator, and says what to do next.

## Verdict: the gate is passed. Start D-1.

All six answers, (a) to (f), are **correct**. They are evidenced, and the parts I re-read on production agree:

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
- **Q-C2:** The L4-L5 boards built by hand on `ActivityFrame` are **accepted as they are**. They are benchmark lessons,
  and nobody converts or edits them. In D-1, read their layouts (for example `m8l4-box`, `m8l5-before` / `m8l5-after`)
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

**What today's code needs (call it K1; plan it, class B, one small PR)**
1. Add an optional notes field for that one line. You name it in D-2. The rail brief reads it first, then falls
   back to `teacherKey.teaches`, so L1-L5 render exactly as today.
2. `TeacherKeyCard.tsx`, the quiz key in `LabConceptsPanel.tsx` and the BlockLab key stop printing the `teaches` line.
3. `scripts/teacher-key-check.mjs` asks for the one line in the notes field (or, on older lessons, in
   `teacherKey.teaches`). It keeps every answer check as it is.

K1 must land before the pilot's first lesson goes to staging. Show it to me before you open it. It changes what
teachers see on live lessons.

### A4. Scope: every Curriculum V2 module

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
| N1 | New lessons author solution blocks for every code step. The Studio check **fails** a key that falls back to prose. The benchmark's 7 steps are logged for the G1-5 session, not you. |
| N2 | The Studio check enforces the picture minimums: at least 4 onboarding, 4-5 in the lesson, 9-10 total. L1's gap (8) is logged for the G1-5 session; new art needs Suneet's OK. |
| N3 | Answered by A2. |
| N4 | `LESSON-RULES.md` wins. Test and mock at 1470x695 and 1194x834; also check 1920x907. Lessons are 50-60 minutes. |
| N5 | Noted. The Studio's own preview must open any lesson, not a fixed list. |
| N6, N7 | Small repo fixes (the stage count in `CLAUDE.md`, a stale line number in a comment). The G1-5 session raises them separately; not in Studio scope. |

## Next: D-1, then stop for review

Follow `DESIGN-FIRST.md`, task D-1. Put the mock screens in `docs/studio/design/`, as HTML pages or PNGs, at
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

Push to PR #182 or a new draft PR. Then stop. The G1-5 session reviews D-1 with Suneet before any D-2 work.
