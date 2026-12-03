# Studio kickoff (task T1)

Written 2026-12-03 by the Studio builder session (Claude Code on the web) after reading `HANDOVER.md` and every file
it lists. No code in this PR. Every claim below is tagged **Verified** (checked, with the command or file named),
**Inferred** (believed, not checked) or **Guessing**.

## 1. My understanding, in under 20 lines

1. The Studio is an internal, login-protected tool where a module moves from a curriculum row to a lesson live for
   children, one human-approved stage at a time (PLAN.md section 5: 14 stages, module level then lesson level).
2. Its database holds working state only: briefs, drafts, versions, approvals, comments, pictures under review,
   findings, history. The lesson JSON files in the repo stay the published truth (D1).
3. Its only output to the product is a pull request. The PR and the existing checks stay the safety gate.
4. It runs on the staging app with the staging database and is inert on production, gated on the server (D2).
5. Sign-in is the existing teacher sign-in; access is a server-checked `studio_members` table with Admin, Editor,
   Reviewer (D3). Editors cannot approve their own stage or publish.
6. AI drafts, people approve (D4). In P1 the drafts come from this session; an in-Studio "Generate draft" button is
   P4 and goes through the AI gate in `CLAUDE.md`.
7. Curriculum input is the committed Curriculum V2 CSVs, not the Google Sheet. Skills are first-class.
8. The pilot is AI02 Teach the Machine. The Studio imports and tracks its lessons and never edits a `doodle-*` file.
9. Order: P0 (lesson-shape check T2, curriculum import T3), then the P1 design doc (T4) approved before any P1 code.
10. I build in small `agent/studio-*` PRs; only Suneet merges; the G1-5 session reviews against the rules.

## 2. What I found in the repo that changes the plan

**F1. There are two Lesson 1-5 sets, and the curriculum points at the older one.** (Verified)
- `client/src/data/projects/index.json:34-48` registers 15 `doodle-*` lessons; the catalog module `teach-the-machine`
  in `client/src/data/catalog/modules.json` lists all 15 in one module. The curriculum says AI02 has 11.
- Set A, newer: `doodle-l1-meet-ai`, `doodle-l2-make-examples`, `doodle-l3-how-it-answers`, `doodle-l4-find-where`,
  `doodle-l5-make-better`. All `published`, `railTeacherBrief: true`, 50-51 minutes. `LESSON-RULES.md` section 8 names
  these as the model for the rail teacher brief, and `client/src/components/workspace/railTeacher.test.ts:46` pins them.
- Set B, older: `doodle-l1-two-jobs`, `doodle-l2-teach-it`, `doodle-l3-tester`, `doodle-l4-which-way-up`,
  `doodle-l5-mixed-up-tray`. All `published`, no rail brief, 45 minutes.
  `client/src/components/rooms/peekNeverBlank.test.ts:198` calls `doodle-l1-two-jobs` "the legacy Lesson 1".
- The bracketed ids in `lesson-master.csv` for AI02-N01..N05 name **set B**, and the curriculum titles match set B's
  titles word for word ("Meet the Guessing Machine", "Teach Your Own AI", ...). Set A's titles are different
  ("What Is AI?", "What Do Examples Teach It?", ...).
- So "Lessons 1-5 are live" in the handover is true of both sets, and the curriculum tracks the one the code calls
  legacy. This is the first thing the G1-5 session must settle (question Q1).

**F2. Lessons 6-11 have no settled files yet.** (Verified for files, Inferred for intent)
- `doodle-l6-mystery` to `doodle-l9-ready-for-guests` are `published`, 45 minutes, and continue set B (no rail brief).
- `doodle-l10-expo` is `teacher-preview` and is mapped to **two** curriculum lessons (N10 "first half plus new
  practice", N11 "second half"). One file, two lessons.
- `origin/agent/ttm-l6` adds `scripts/m8l6-reach-*.mts` (the "m8" prefix is set A's internal name, see
  `client/src/data/projects/onboarding.ts:19`). Inferred: set A's Lessons 6-10 are coming as new files with new ids.

**F3. Staging has drifted far from production, so "PRs against `staging`" is not small today.** (Verified)
- `git rev-list --count origin/staging..origin/claude/relaxed-galileo-vspgn` = **97** commits on prod missing from
  staging; the reverse count is 1835. Last staging commit: `3b289a87`, 2026-11-18.
- A PR from a branch cut from this handover branch into `staging` shows
  `393 files changed, 37480 insertions(+), 700 deletions(-)`, including `docs/curriculum-v2/` and `docs/studio/`,
  which staging does not have.
- So this kickoff PR is opened against `agent/studio-handover` (the diff is exactly one file). See Q4.

**F4. The next migration number is contested.** (Verified)
- Prod's newest is `api/migrations/021_student_credits.sql`. Staging has `022_buddy.sql`, `023_...`, `024_...`.
- Branch `agent/qm-p2-migration` also has a `022_lesson_ai_live.sql` (a second 022). Open PR #169 adds
  `027_storage_lockdown.sql`. No branch on GitHub has a 025 or 026.
- The Studio migration (T4) cannot pick a number until Suneet says what is applied on the staging database (Q5).

**F5. There is no server-side "this is staging" signal to gate on.** (Verified that none exists; Inferred about Vercel)
- `api/` reads `SUPABASE_URL` and the service key (`api/_utils/supabase.ts:4`) and nothing that names the environment.
- Inferred: `VERCEL_ENV` cannot tell the two apps apart, because the staging app's own production deploy also reports
  `production`. My proposal for D2: a `STUDIO_ENABLED` variable (not a secret) set only on the `class-lab-staging`
  Vercel project, read on the server, fail closed (unset means every `/api/studio/*` route returns 404). See Q6.

**F6. The minutes rule and the checks disagree, and every pilot lesson is under 60.** (Verified)
- `LESSON-RULES.md` and Curriculum V2: one lesson = one 60-minute class. Every `doodle-*` lesson has
  `estimatedMinutes` 45 or 50-51; `scripts/hands-on-pacing-check.mjs:3` describes "a 45-minute class".
- T2 will therefore report all 15 pilot lessons against a 60-minute rule. I propose a listed exemption per lesson
  with the reason "timed for 45, re-time when touched" (the rule book already says this), not a failing gate.

**F7. The curriculum ids and the catalog ids are different namespaces.** (Verified)
- The catalog module is `teach-the-machine` in curriculum `coding-g1-2-paid`; the curriculum calls it `AI02` in band
  `LC`. Nothing in the repo links them. The Studio needs a mapping; the catalog id grammar is frozen (ADR-001), so I
  would keep the mapping in the Studio's import data, not add a field to `modules.json` without asking (Q7).

**F8. Smaller things.** (Verified)
- `docs/platform-foundations/STATUS.md` says "Last updated: 2026-08-09" and calls P2 (catalog) "in review"; the
  catalog is on production with 20 modules. Its "current truth" label is stale.
- The access pattern D3 asks for exists: `api/_utils/inviteManagers.ts` (migration 020) is a fail-closed, cached,
  bustable grant list. `studio_members` will copy it, with a role column.
- "Studio" already means two other things: the AI Studio modules, and the puzzle-only "Studio" area inside a lesson
  (`LESSON-RULES.md` section 2). No `/studio` route exists in `client/src`. I will name tables, routes and code
  `studio_*` / `/studio` and label the screen "Lesson Studio" unless Suneet prefers another name (Q8).
- `validate:lessons` runs 15 sub-checks plus a self-test (root `package.json`); the handover's "about fifteen" holds.

## 3. AI02 lesson-to-file mapping (for the G1-5 session to confirm)

"Bracketed" is the id written in the Title column of `docs/curriculum-v2/lesson-master.csv`. "Set A candidate" is the
newer file for the same slot, if one exists. I have not chosen between them.

| Lesson ID | Curriculum title | Bracketed id (set B) | Its status, minutes | Set A candidate | Its status, minutes |
| --- | --- | --- | --- | --- | --- |
| AI02-N01 | Meet the guessing machine | `doodle-l1-two-jobs` | published, 45 | `doodle-l1-meet-ai` | published, 50 |
| AI02-N02 | Teach your own AI | `doodle-l2-teach-it` | published, 45 | `doodle-l2-make-examples` | published, 45 |
| AI02-N03 | Test with new drawings | `doodle-l3-tester` | published, 45 | `doodle-l3-how-it-answers` | published, 51 |
| AI02-N04 | Trick it | `doodle-l4-which-way-up` | published, 45 | `doodle-l4-find-where` | published, 51 |
| AI02-N05 | Fix it | `doodle-l5-mixed-up-tray` | published, 45 | `doodle-l5-make-better` | published, 50 |
| AI02-N06 | The sneaky wrong card | `doodle-l6-mystery` | published, 45 | none yet (`agent/ttm-l6` in progress) | |
| AI02-N07 | Things it never learned | `doodle-l7-make-it-do` | published, 45 | none yet | |
| AI02-N08 | Make it do something | `doodle-l8-studio-swap` | published, 45 | none yet | |
| AI02-N09 | A friend's turn | `doodle-l9-ready-for-guests` | published, 45 | none yet | |
| AI02-N10 | Expo build | `doodle-l10-expo` (first half plus new practice) | teacher-preview, 45 | none yet | |
| AI02-N11 | Expo day | `doodle-l10-expo` (second half) | teacher-preview, 45 | none yet | |

Status and minutes: read from each file's `status` and `estimatedMinutes` with `node -e`. Note
`doodle-l2-make-examples` is 45 although its set-mates are 50-51.

**What the Studio does with this, whatever the answer:** a Studio lesson item is keyed by the curriculum Lesson ID and
holds zero or more file references (zero while a lesson is unbuilt, two candidates while a set is being replaced, one
file shared by N10 and N11). That keeps the import correct now and lets the mapping change without a migration.

## 4. Questions

For the **G1-5 session**:
- **Q1.** Which set is AI02 Lessons 1-5: set A (`meet-ai` ...) or set B (the bracketed ids)? If set A, should the
  CSV's bracketed ids be corrected in the Sheet and re-exported, and what happens to set B (stays published,
  unpublished, or kept for existing rooms)?
- **Q2.** For N06-N11: will set A get new files (ids?), or do the existing `doodle-l6`..`l9` stay as AI02 Lessons 6-9?
- **Q3.** Will `doodle-l10-expo` be split into two files for N10 and N11, or stay one file tracked as two lessons?

For **Suneet**:
- **Q4.** PR base. Staging is 97 commits behind prod (F3). Options: (a) you merge prod into `staging` once, then every
  Studio PR targets `staging` with a clean diff; (b) zero-runtime work (T2, T3, docs) targets prod like other tooling,
  and only P1 runtime work targets `staging` after a sync. **I recommend (a)**, because P1 needs the curriculum CSVs
  and these docs on staging anyway. Until then I base PRs on `agent/studio-handover`.
- **Q5.** Which migrations are applied on the staging database today (022 buddy or 022 lesson_ai_live, and anything
  numbered 025 or 026)? The Studio migration will take the next free number after your answer.
- **Q6.** OK to gate the Studio on a new non-secret `STUDIO_ENABLED=true` set only on the `class-lab-staging` Vercel
  project, failing closed? (You would set it; I have no Vercel access.)
- **Q7.** Keep the curriculum-to-catalog mapping (`AI02` to `teach-the-machine`) inside the Studio's import data, or
  add a field to the catalog? I recommend the Studio side, to leave the frozen catalog grammar alone.
- **Q8.** The name. "Studio" already names the AI Studio modules and the in-lesson puzzle area. Fine to call the tool
  "Lesson Studio" on screen, with `studio_*` in code?
- **Q9.** For T2, may lessons timed under 60 minutes be listed as exemptions (F6) rather than failing the check?
- **Q10.** `STATUS.md` is stale (F8). Should I refresh it as part of P0, or does someone else own it?

## 5. Not covered by this note

- I did not run `pnpm validate:lessons`, `typecheck` or `build`: this PR adds one Markdown file and dependencies are
  not installed in this session. They come first in T2.
- I did not open any lesson in a browser or read the lesson step content; the mapping is from ids, titles, status and
  minutes only.
- I did not check the staging database or Vercel settings (no access); F4 and F5 are from the repo only.
