# Curriculum V2 (exported 2026-12-03)

The Codebr{AI}ns curriculum for Grades 1-8, final as of 2026-12-03. These CSV files are an exact export of the six
`v2` tabs in Suneet's Google Sheet "Codebr{AI}ns Modules & Projects" (read back from the live sheet and compared cell
by cell: 0 differences). The sheet stays the source of truth; if it changes, it is re-exported here.

The other tabs in that sheet (Sheet1, Curriculum V1, Goals) are earlier planning, kept for reference. They are not
part of Curriculum V2 and are not exported.

## The shape

| Band | Grades | Modules | Lessons | Skills | Bridge modules | Bridge lessons |
| --- | --- | --- | --- | --- | --- | --- |
| LC | Grades 1-2 | 16 | 150 | 117 | 0 | 0 |
| JC | Grades 3-5 | 16 | 150 | 168 | 4 | 28 |
| SC | Grades 6-8 | 16 | 150 | 187 | 6 | 48 |
| **All** | **Grades 1-8** | **48** | **450** | **472** | **10** | **76** |

- One lesson is one 60-minute live class. Every module ends in its own project, shown to a real person.
- Bridges re-teach earlier skills for children who join a band without the band before it. Each sits just before the
  module it prepares for and is not counted in the 150.

## The files

| File | One row is | Notes |
| --- | --- | --- |
| `notes.csv` | One rule or definition | Read first: the words and rules every other file uses. |
| `curriculum-master.csv` | One module | In the order children take them, bands separated by a blank row; a track allocation check and a key at the bottom. Columns: Band, Module # (B1..B6 for bridges), Module ID, Module, Bridge?, Primary Track, Lessons, AI Access, Coding / Environment, Flagship Build ("Shown to:" on its last line), Learning Outcomes, Why This Module Exists, Prerequisites / Entry Check, Independent Mastery / Exit Evidence. |
| `lesson-master.csv` | One lesson | Lesson ID, title, goal, skills taught for the first time, skills practiced, how practiced skills are used, all skills, project piece, AI access. Multi-value cells use line breaks. |
| `skill-master.csv` | One skill | Skill ID, module, name, observable definition, prerequisites, builds on (earlier band), mastery evidence, strand, best standard match, and the lessons where it is introduced, practiced and assessed. |
| `standards.csv` | One skill matched to one standard | Framework (CSTA 2026, CCSS Math, NGSS), code, official requirement word for word, source, match (DIRECT, PARTIAL, NONE), why. |
| `lesson-files.csv` | One curriculum lesson that already has a lesson file | Not a sheet tab: the link from a curriculum Lesson ID to its `client/src/data/projects/<id>.json` file and that file's status. Lesson titles in the sheet never carry file ids. Today: AI02 Lessons 1-6 (Teach the Machine) and AI04 Lessons 1-9 (Blip / My Hatch). |
| `coverage.csv` | One promised topic or standard | Every topic in the Notion topic plan and every CSTA 2026 standard per band, with the skills that cover it: COVERED, PARTIAL or NOT COVERED, and why. |

## IDs

- **Module ID**, for example `CT01`, `AI02`, `PY06`; bridges are `JC-BR01`..`JC-BR04` and `SC-BR01`..`SC-BR06`,
  numbered in the order children meet them.
- **Lesson ID** = module + lesson number: `CT01-N03` in Grades 1-2, `PY01-L03` in Grades 3-8, `JC-BR01-L02` for bridges.
- **Skill ID** = the module that first teaches the skill + a number, for example `CT02-S10`. Every skill is introduced
  once, practiced in later lessons and assessed.

## Checks that passed on this export

Every ID unique; every skill and lesson reference resolves; 150 lessons per band; lessons per module match the module
rows; every skill introduced once, practiced later, assessed at or after introduction, prerequisites earlier; AI access
rules hold; every CSTA code real and quoted word for word.
