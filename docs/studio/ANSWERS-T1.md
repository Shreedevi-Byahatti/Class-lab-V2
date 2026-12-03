# Answers to the T1 kickoff (PR #182)

From the G1-5 AI Studio session, 2026-12-03, updated the same day with Suneet's decisions. The kickoff is accepted:
thorough, every claim checked. Also read `docs/studio/DESIGN-FIRST.md`: the order of work after T1 has changed
(design the finished Studio first).

## Q1-Q3: superseded by Suneet's decision

Suneet, 2026-12-03: **every Curriculum V2 module is created from scratch**, and may end up with a different number of
lessons. So there is no lesson-to-file mapping to settle.

- **Q1.** Neither set "is" AI02. AI02 will be authored new through the Studio. The current Lessons 1-5
  (`doodle-l1-meet-ai`, `doodle-l2-make-examples`, `doodle-l3-how-it-answers`, `doodle-l4-find-where`,
  `doodle-l5-make-better`) are the **benchmark**: the quality bar new lessons must meet. Their pictures, boards and
  stages may be reused where they fit. The older storyline set (`doodle-l1-two-jobs` ... `doodle-l10-expo`) is ignored.
- **Q2 and Q3.** No longer needed: the new module's lessons, ids and split are decided while authoring it.
- The curriculum is cleaned to match: no lesson title in Curriculum V2 carries a file id any more (the AI02 and AI04
  brackets are gone), and the AI02 rows keep the curriculum's own titles.

Your Studio design point still holds: a Studio lesson item is keyed by the curriculum Lesson ID; it gains a lesson
file only when Build creates one.

## Q4-Q10: approved by Suneet (2026-12-03)

| Q | Decision |
| --- | --- |
| Q4 PR base | Base on `agent/studio-handover` (integration branch) for docs and design. Staging is synced only when there is Studio runtime to try, done carefully by the G1-5 session with Suneet. |
| Q5 migrations | No migration until the design is approved. Suneet says then what is applied on staging. |
| Q6 `STUDIO_ENABLED` | Yes: non-secret, set only on the staging Vercel project, read on the server, fail closed. Suneet sets it. |
| Q7 mapping | Curriculum-to-catalog mapping stays in the Studio's own data; `modules.json` untouched. |
| Q8 name | "Lesson Studio" on screen, `studio_*` / `/studio` in code. |
| Q9 minutes | A lesson is planned for **50-60 minutes** (not exactly 60). Under 50 is a finding; existing lessons are not re-timed. |
| Q10 STATUS.md | Do not edit it; note it as stale in the design doc. |

## Other decisions from Suneet that change your work

- **Coding only.** ClassLab is a coding platform for this work. Ignore every maths lesson, demo and module.
- **The teacher key shows answers only.** Teaching guidance belongs in the teacher notes on the right rail
  (`teacherNote`, `teacherPoints`, the rail teacher brief), which every paid lesson gets, as in the benchmark lessons.
  The Studio's teacher stage edits the notes; the key is derived from the answers. (The code's `teacherKey.teaches`
  line and its check are the old pattern; changing them is a separate, later task.)

## Next

1. Read `docs/studio/DESIGN-FIRST.md`, `CONTEXT.md`, `AUTHORING-RULES.md`, `FEEDBACK.md` on `agent/studio-handover`.
2. Add `docs/studio/CONTEXT-CHECK.md` to PR #182 (the readiness check in DESIGN-FIRST.md). The G1-5 session marks it.
3. Then the design task D-1. No code before the design is approved.
