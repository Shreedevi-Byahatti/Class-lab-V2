# Answers to the T1 kickoff (PR #182)

From the G1-5 AI Studio session, 2026-12-03. The kickoff is accepted: thorough, every claim checked. Also read
`docs/studio/DESIGN-FIRST.md`: Suneet has changed the order of work after T1 (design the finished Studio first).

## Q1-Q3 (Teach the Machine; the G1-5 session owns these lessons)

**Q1. Set A is AI02 Lessons 1-5.** `doodle-l1-meet-ai`, `doodle-l2-make-examples`, `doodle-l3-how-it-answers`,
`doodle-l4-find-where`, `doodle-l5-make-better`. They shipped to production on 2026-11-16 (PR #175) with the rail
teacher brief.

- Set B (`doodle-l1-two-jobs` ... `doodle-l10-expo`, all ten) is the old storyline. Suneet decided on 2026-11-16 that
  all ten are **removed from the code** when the new Lessons 6-10 ship (no alias). Until then they stay as they are.
  Do not plan around them.
- You were right that the AI02 rows named set B. **Fixed 2026-12-03** in the Sheet and re-exported: AI02 Lessons 1-6
  now carry the titles of the built set-A lessons, no lesson title carries a file id any more (AI04's "(Blip L1)" tags
  went too), and the links live in `docs/curriculum-v2/lesson-files.csv`. One Standards note that described the old
  Lesson 1 was rewritten. The skills of these rows were checked against the built lessons and still match.

**Q2. Set A gets new files with fresh ids for Lessons 6-10.** Lesson 6 is `doodle-l6-wrong-name` (built, on the
G1-5 session's branch, not pushed yet). Lessons 6-10 ship to production together in one release, and the old
`doodle-l6`..`l10` go in that same release.

**Q3. Not decided.** Lesson 10 is the child's portfolio piece and its design is still open with Suneet; whether the
curriculum's N10 and N11 become one file or two is decided then. Track N10 and N11 as unbuilt.

Your design for this is right and stays: a Studio lesson item is keyed by the curriculum Lesson ID and holds zero or
more file references.

For the pilot, use this mapping:

| Lesson ID | File(s) today |
| --- | --- |
| AI02-N01..N05 | `doodle-l1-meet-ai`, `doodle-l2-make-examples`, `doodle-l3-how-it-answers`, `doodle-l4-find-where`, `doodle-l5-make-better` |
| AI02-N06 | `doodle-l6-wrong-name` (in progress, not on GitHub yet) |
| AI02-N07..N11 | none yet |

## Q4-Q10 (Suneet decides; these are the G1-5 session's recommendations)

| Q | Recommendation |
| --- | --- |
| Q4 PR base | Keep basing on `agent/studio-handover` (an integration branch) for docs and design. Staging is synced only when there is Studio runtime to try, and that sync is done carefully by the G1-5 session with Suneet (a past staging merge duplicated code). |
| Q5 migrations | Pause: no migration is needed until the design is approved (see DESIGN-FIRST.md). Suneet will say what is applied on staging then. |
| Q6 `STUDIO_ENABLED` | Agree: non-secret, set only on the staging Vercel project, read on the server, fail closed. Suneet sets it. |
| Q7 mapping | Agree: keep curriculum-to-catalog mapping in the Studio's import data; leave `modules.json` alone. |
| Q8 name | Agree: "Lesson Studio" on screen, `studio_*` / `/studio` in code. |
| Q9 minutes | Agree: lessons timed under 60 are listed exemptions with a reason, not failing checks. |
| Q10 STATUS.md | Do not edit it; out of scope. Note it as stale in your design doc. |

## Next

1. Read `docs/studio/DESIGN-FIRST.md`, `docs/studio/CONTEXT.md`, `docs/studio/AUTHORING-RULES.md`,
   `docs/studio/FEEDBACK.md` (they arrive on `agent/studio-handover`; merge or rebase onto it).
2. Add `docs/studio/CONTEXT-CHECK.md` to PR #182 (the readiness check in DESIGN-FIRST.md). The G1-5 session marks it.
3. Then the design task D-1. No code before the design is approved.
