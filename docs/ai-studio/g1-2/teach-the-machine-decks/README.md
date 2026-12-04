# Teach the Machine teaching decks (the learning pass behind the benchmark)

**Status: reference.** Brought into the repo on 2026-12-04, unchanged from the backup tag
`backup/2026-11-25/branch/agent/teach-the-machine-decks` (commit `16736124`, 10 Nov 2026). Before that, they existed
only on that tag. The three module docs next to this folder came from the same tag: `TEACH-THE-MACHINE-MODULE-OUTLINE.md`,
`TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` and `TEACH-THE-MACHINE-LEARNING-CONTENT.md`.

## What these are

They are the teaching decks for the **old** Teach the Machine module: Module 8, classes 61-70, ten lessons.
- **How they were made:** pass 1, learning only; then pass 2, real examples. Each pass was critiqued before the next
  began.
- **Lessons 1-5 became the benchmark lessons**: `doodle-l1-meet-ai` to `doodle-l5-make-better`.
  - Their builders (`scripts/m8l1-build.py` to `m8l5-build.py`) name this folder as "Source of truth for the teaching".
- **Lessons 6-10 were never built into lessons.**

## What they are not

**They are not AI02.** Curriculum V2's Teach the Machine is `AI02` in `docs/curriculum-v2/`:
- 11 lessons, `AI02-N01` to `AI02-N11`;
- module 3 of the Grades 1-2 band, right after `SAFE01` and `CT01`;
- its own skill list.

It is authored from scratch (`docs/curriculum-v2/README.md`, `docs/studio/ANSWERS-T1.md` Q1). Where AI02 and these
decks differ, see `docs/studio/AI02-FACT-CHECK.md`.

## Why they are here (Suneet, 2026-12-04)

- **Decks are a requirement.** The learning is planned first: what the child learns for each skill, and how it is
  taught. These are the model of what that pass produces.
- **Some examples can be reused.** The decks hold engine-checked examples (real pack drawings, and the picture AI's
  real answers) that an AI02 lesson may reuse, after its own fact check.

## The files

| Path | What it is |
| --- | --- |
| `BRIEF.md` | The rules for building a deck (pass 1) |
| `EXAMPLES-BRIEF.md` | The rules for the examples pass (pass 2) |
| `STORY-OUTLINE.md` | Pass 3, the story (draft 2) |
| `IMAGE-PLAN.md` | The image plan, marked "needs rework" |
| `critiques/` | Every critique of every pass, and the final re-check |
| `lesson-NN/project/` | `deck.json` and one `slides/<id>.html` per slide, with the teacher's speaker notes |
| `lesson-NN/shots/` | A screenshot of every slide |
| `lesson-NN/index.html` | The built viewer |
| `build-viewer.mjs`, `shoot.mjs` | Build the viewer and take the screenshots. Some paths point at the laptop checkout they were written in |

## Not brought in

The `deckExamplesL3-L9` tests pin every AI answer printed on these slides. They are client test files, and they need the
root `test:client` line, so they stay on the tag until an AI02 lesson reuses one of those examples. Then they come in
with that lesson.
