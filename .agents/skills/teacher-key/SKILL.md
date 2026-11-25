---
name: teacher-key
description: Load when authoring, reviewing or migrating the 🗝️ TEACHER KEY on any ClassLab lesson step — writing a `teacherKey.teaches` line, deciding whether a step should have a key at all, adding keys to a new lesson, or auditing an existing lesson's key coverage. Also load when a teacher reports the key is missing, wrong, long, or unhelpful. Encodes the one format every coding lesson uses: at most TWO sections (the solution, shown not described; and one plain line naming the idea), keys ONLY on steps with a right answer, quiz answers derived from the lesson data rather than authored. Maths lessons are out of scope.
---

# The teacher key

The 🗝️ key is what a facilitator opens mid-class, one-handed, with about eight
seconds of attention. Everything below follows from that.

## The one rule: a key only exists where an answer can be right or wrong

A key is shown when the step has ONE of:

- `solutionBlocks` — the finished build (block lessons)
- `intendedSolution` — the finished code (code lessons)
- question beats in `theory.beats` — a check step's own quiz

…and is **never** shown when:

- `stepType: "create"` — open-ended by design (design your kit, paint the
  rocket, your signature pizza). Any thoughtful answer wins, so there is
  nothing to key. This is enforced in code (`hasTeacherKey`), not per lesson.
- the step is a story, a celebration, or a recap. Nothing to be right about.

Never invent a placeholder ("no key here"). Where there is no key, there is no
key button. Silence is the correct UI.

## The format: two sections, never more

```jsonc
"teacherKey": { "teaches": "A loop runs the blocks inside it again and again, without repeating yourself." }
```

1. **The solution** — rendered by the engine, not authored: the real Blockly
   canvas (`BLOCK SOLUTION`), the code (`CODE SOLUTION`), or the derived
   answers (`QUIZ ANSWERS`). Authors write nothing here. Do NOT add a prose
   restatement of the blocks; the blocks say it better.
2. **`teaches`** — one plain line naming the idea the step lands.

Quiz answers are derived at render time from each question beat's `correct`
option (`deriveQuizAnswers`). Never restate a quiz answer by hand: a restated
answer drifts the moment someone edits the question.

## Writing the `teaches` line

- ONE sentence, roughly 8-16 words. Two only if the step genuinely holds two
  ideas (the finale).
- Name the concept in plain words a teacher can reuse aloud without translating
  it. "Written once, run three times" beats "demonstrates iteration."
- Describe the LESSON or the STUDENTS, never instruct the teacher. No "say
  this", no "watch for", no "make sure students…". She is running the class;
  the key hands her information, not stage directions.
- No em-dashes (this repo's copy convention). No emoji. No exclamation marks.
- Use ClassLab's real vocabulary — module, lesson, demo project, teacher key —
  and the lesson's own words for its blocks (see `vocab` rules in AGENTS.md).

Good:
> A variable is a named box: make it, name it, put a number in it.
> An if asks a question and picks a path based on the answer.
> Debugging is reading what the code really says, not what you meant.

Bad:
> Watch for students who stack shoot three times. (instruction, not information)
> This step demonstrates the application of iterative constructs. (jargon)
> Say: "Great job everyone!" (a script to perform)

## Where each key appears

- **Block / code steps** → the 🗝️ button on the BlockLab canvas
  (`AppLabPanel`), showing the solution + `teaches`.
- **Check steps** → the 🗝️ button on the teaching screen
  (`LabConceptsPanel`), showing the quiz answers + `teaches`. A check step's
  answers belong where its questions are, never in BlockLab.

Both are gated on `teacherKeyAllowed` (verified teacher/admin via whoami) and
are NEVER rendered for a `/play` student session. Preserve that gate in any
change.

## Scope

**Published lessons only.** A draft is in front of no teacher, so it carries no
key obligation; the moment its `status` flips to `published` the eval starts
demanding one. Coding lessons only: robo-junior, robo-big-day-out, world-cup-penalties,
archery-game, hero-comic-studio, planner-blocks, tiny-l1…l9. **Maths lessons are out of
scope** — they carry their own teaching model and were deliberately excluded. The
authoritative exclusion list is `OUT_OF_SCOPE` in `scripts/teacher-key-check.mjs`
(today: pizza-fractions, plus the reserved ids cookie-jar / merge-orchard / ten-tower,
none of which have lesson JSON yet).

## Verifying

1. **`pnpm check:teacher-key`** — the real gate (`scripts/teacher-key-check.mjs`, wired
   into CI). It proves quiz answers are real, solutions load, coverage is honest both
   ways, the lines are usable, no coding activity step is answer-less, and the student
   gate still holds. Run it before anything else; step 5 below is what it automates.
2. `pnpm validate:lessons` — the schema accepts `teacherKey` as an optional
   task field; a typo in the key fails here.
3. `pnpm typecheck` and `pnpm -F @class-lab/client build`.
4. Look at it: `client/preview-key.html` renders the REAL card against real
   lesson JSON with no auth and no DB.
   `open http://localhost:5173/preview-key.html?lesson=<id>` — every eligible
   step's key, and nothing for the steps that should have none.
5. Coverage check — every key-eligible step in a migrated lesson has a
   `teaches` line, and no `create`/story/celebration step has one. (Step 1
   enforces this; do it by hand only when you are changing the rule itself.)

## Files

- `client/src/components/workspace/TeacherKeyCard.tsx` — the card + the
  `hasTeacherKey` rule
- `client/src/lib/teacherKey.ts` — `deriveQuizAnswers`
- `client/src/data/projects/schema.ts` — the optional `teacherKey` field
- `client/src/preview-key.tsx` — the auth-free preview harness
