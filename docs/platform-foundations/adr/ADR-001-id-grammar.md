# ADR-001 — Id grammar: freeze the live id space before anything writes tags

**Status:** accepted 2026-08-07 · **Owner:** platform-foundations cycle
**This is one-way door #1** — these strings freeze into `classes.module_id`,
`unlocked_projects[]`, `student_progress.project_id`, and (new) entitlement rows. A rename
after that is a data migration across live tables.

## Decision

- **Adopt the id space already live in production**, verbatim: course ids like
  `coding-fundamentals`, `coding-g1-2` (already present in `classes.module_id` rows), lesson
  ids = the 15 shipped filenames (`tiny-l3-loops`, `pizza-fractions`, …).
- **Explicitly reject** the phase2 branch's parallel `module-1` id space — it never reached
  production and conflicts with the live rows.
- Grammar going forward: `kebab-case`, `[a-z0-9-]`, stable forever; **lesson id == filename**
  (enforced by the Phase-2 validator); course and module ids carry no encoded semantics
  (audience/grade live as *fields*, never in the id — CF-3 is the cautionary tale: `tiny-`
  prefix as a de-facto audience flag).
- Legacy aliases (`robo-big-day-out-v2`, the DEFAULT on 797 `classes.project_id` rows) are
  handled by `canonicalProjectId` at every write path; the alias table is part of the catalog
  accessor, not scattered.

## Consequence

Renames are display-layer only (`title`, labels) and always free. If an id must truly die,
the path is: new id + alias entry + background data migration — never an in-place rename.

## Exceptions

The freeze protects ids that live tables depend on. An id that no room, unlock or student
progress row ever held can be removed outright: delete it from the lock and write it here.
An alias is wrong for such an id. Aliases are for renames, and they would move the old
lesson's saved work into a different lesson.

- **`comic-origin`** (removed 2026-10-06). It was the first Grade 7-8 comic lesson, replaced by
  `hero-comic-studio`, a different lesson rather than a rename. It was never published:
  it was untagged from 07-27, then `teacher-preview` from 08-09 and `draft` from 08-10.
  Prod rows were checked read-only on 2026-10-06:
  - `classes.project_id`: 0
  - `unlocked_projects`: 0
  - `student_progress`: 0

  These rows still hold the id, and they are left as history:
  - 9 teacher `project_states` rows (the Portfolio skips lessons that no longer exist);
  - 31 `library_assets.source_project_id` rows (the teachers' own images, still in their Library);
  - 11 `bug_reports`.
