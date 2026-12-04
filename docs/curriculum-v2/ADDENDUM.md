# Curriculum V2 addendum: changes made while authoring

**Why this file exists.** The CSV files in this folder are an exact export of the six v2 tabs of Suneet's sheet, and
they stay exact. When authoring shows that a module's skills are wrong, missing or not needed, the change is written
here first, with the reason. Each entry says whether it has been copied into the sheet yet.

## The rules (Suneet, 2026-12-04)

- **Who may change what:** the Studio builder may add, change or remove a module's skills, and rethink what a lesson
  teaches.
- **The number of lessons does not change:** AI02 stays at 11.
- **The current lessons can win:** if the live Teach the Machine lessons do something better than V2, V2 may be changed
  to match them.
- **New skill ids** take the next free number, for example `AI02-S14`.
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

None yet.

## Proposed, waiting on evidence (from `docs/studio/AI02-FACT-CHECK.md`)

| # | Module | Proposal | Evidence still needed |
| --- | --- | --- | --- |
| P1 | AI02-S05 (N04 Trick it) | Drop "squashed" from the tricks that fool the picture AI, if the engine is not fooled by it | Run squashed and wobbly drawings on both prepared picture AIs, and pin the results in a test. A tall, thin triangle is already pinned as not fooling it (`client/src/lib/doodle/trickCards.test.ts:18-19`) |
| P2 | AI02-S04 or a new AI02-S14 (N03) | Teach "how it answers": it compares a new drawing with its examples and says the name of the most alike one | Decided in N03's learning pass; Suneet reviews it there |
