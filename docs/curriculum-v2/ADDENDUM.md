# Curriculum V2 addendum: changes made while authoring

**Why this file exists.** The CSV files in this folder are an exact export of the six v2 tabs of Suneet's sheet, and
they stay exact. When authoring shows that a module's skills are wrong, missing or not needed, the change is written
here first, with the reason. Each entry says whether it has been copied into the sheet yet.

**Two copies, kept in step.** This file is the log people read. `addendum.json` beside it is the same change in a form the
Lesson Studio tools apply when they serve a lesson's contract (`tools/studio-mcp`). A test fails if an entry in the JSON
is missing here.

## The rules (Suneet, 2026-12-04)

- **Who may change what:** the Studio builder may add, change or remove a module's skills, and rethink what a lesson
  teaches.
- **The number of lessons does not change:** AI02 stays at 11.
- **The current lessons can win:** if the live Teach the Machine lessons do something better than V2, V2 may be changed
  to match them.
- **New skill ids** take the next free number, for example `AI02-S14`.
- **A skill names a competence, not an example** (Suneet, 2026-12-05): no specific drawing, turn or engine fact in a
  skill's name, definition or mastery evidence; mastery must be showable whatever the AI answers. See
  `docs/curriculum-v2/MODULE-BRIEF.md`, "Skills are not examples".
- **A changed skill** keeps its id with a version suffix, for example `AI02-S05.v2`. The original stays in the CSV, so
  both can be traced.
- **Every entry gives:**
  - the date;
  - the module and lesson;
  - what changed;
  - why, with evidence (a test, a code line, a review finding);
  - who approved it;
  - whether it is in the sheet.
- **Suneet reviews** every entry when he reviews the lesson's learning pass.

## Entries

| # | Date | Module, lesson | Change | Why (evidence) | Approved | In the sheet |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | 2026-12-04 | `AI02-S05` Tricky examples that fool an AI. Applies wherever S05 is used: N04 (taught), N05, N08 and N11 (practised). N08's individual check still reads "(turned, squashed, wobbly)" in `lesson-master.csv:112` and becomes "(turned)" | **`AI02-S05.v2`.** Definition: "make a turned drawing (upside down or on its side) that fools the AI, and say what is different about it". Mastery: "makes one new turned drawing that fools the AI and says it is turned". "Squashed" and "wobbly" are removed. | The picture AI stretches every drawing to fill its box (`client/src/lib/trainer/engine.ts:98-101`), so squashing is undone. Probe (`evidence/AI02-S05-squash-wobble.mts`): squashed flat, squashed thin, small wobble and big wobble were each named right on all 20 drawings that the AI tested was not taught with (8 + 6 + 3 + 3 across both prepared AIs). Turned drawings do fool it, pinned in `client/src/lib/doodle/trickCards.test.ts:14-16`. Teaching "squashed fools it" would be disproved on screen. | Studio builder, under Suneet's 2026-12-04 authority. Suneet reviews it at N04's learning pass. | No |

## Proposed, waiting on evidence (from `docs/studio/AI02-FACT-CHECK.md`)

| # | Module | Proposal | Evidence still needed |
| --- | --- | --- | --- |
| (P1) | | Done: entry 1 | |
| P2 | New `AI02-S14` How a picture AI answers: taught N03, practiced N04 and N05, assessed N06 | Definition: "say that the picture AI answers with the name of the one example that is most alike to it". Mastery: "After a test, the app shows the one example that won; the child points to it and says the AI gave that example's name." The child never guesses which example it used (`docs/curriculum-v2/modules/AI02/DECK-BRIEF.md:83`). Recommended in the AI02 module plan (G1, sections 7-8). Evidence: the AI02 stages run k = 1 (`client/src/lib/blockly/stages/WorldStage.tsx:401`, `client/src/lib/blockly/stages/DoodleBench.tsx:399`; the engine default is k = 5, `client/src/lib/trainer/engine.ts:167`); the bench shows the one example that won (`client/src/lib/blockly/stages/DoodleBench.tsx:22`); fact check F3 | Suneet's answer at G1 (question 3). On yes, written to the entries and `addendum.json` together |
| P3 | `AI02-S12.v2` (N01), mastery wording | From "...says the learned one decides from patterns in its examples" to "...says the learned one decides from its examples". Ripple: the same words in the `SCI01-N08` individual check (`lesson-master.csv`, where S12 is assessed) change the same way; `SAFE02-N04` ("AI pictures come from patterns in examples") is flagged for SAFE02's plan. Why: the picture AI answers from the one most alike example (k = 1), not a pattern; at this age "pattern" means a repeating pattern. CSTA E1-ALG-ML-02 stays cited (alignment already PARTIAL) | Suneet's answer at G1 (question 1). On yes, written to the entries and `addendum.json` (with `lessonText` for SCI01-N08) together |
| P4 | `AI02-S10.v2` (N09), only if the N09 probe fails | Mastery from "says why it does worse (the examples came from one person only)" to "says one reason it may do worse (the examples came from one person, or the friend drew a kind it never saw)". Why: `client/src/lib/doodle/friendCards.test.ts:1-3` shows the benchmark friend's only fooling drawing is a turned triangle | The N09 examples-pass probe; Suneet's answer at G1 (question 5) |
