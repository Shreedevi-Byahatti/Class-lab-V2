# Migration 024 and the D9 teacher review

Status: **applied and rehearsed on STAGING (2026-10-15); not on production.**
Release Gate **C** (a DB migration plus teacher routes). 022 and 023 are on
staging only as well; applying 022 → 023 → 024 to production is Suneet's hand
step, in that order, before any buddy feature goes live.

## Decisions

- **D9 (Suneet, 2026-10-15):** the class teacher reviews submitted checks on
  the existing room page, with a non-scoring "looks right / let's talk" mark, no
  AI grading, and the agreed retention and deletion rules.
- **Q1 (Suneet, same day): yes,** the child sees the mark, as a plain status
  ("Your teacher looked: looks right" / "Your teacher wants to talk about
  this"), never as points.
- **Q2 (Suneet, same day): yes,** a teacher can change a mark: one mark per
  check, the newest wins, the first time is kept.
- **D4 still holds:** child text kept 30 days, then tombstoned; teachers see
  only what assessing a submitted task needs; a teacher can delete it at any
  time; ids and verdicts are kept.

## What was built

**Migration** `api/migrations/024_buddy_reviews.sql`, pure expand, one
transaction, `lock_timeout 5s`:
1. `buddy_facts.kind` gains `judgment` (L2) and `marking` (L3), a strict
   superset of the 022 list.
2. `public.buddy_reviews (fact_id pk → buddy_facts on delete cascade,
   teacher_id → teachers on delete cascade, mark looks-right | lets-talk,
   created_at, updated_at)`. No child text. RLS on, and anon/authenticated
   revoked.
   - **Changed from the draft:** no `student_id` column. The student is reached
     through the fact, so a mark can never name a different student.
   - The teacher reference is `public.teachers`, like `classes.teacher_id`.

**Rollback** `scripts/buddy-sql/rollback-024.sql`:
- runs in one transaction;
- refuses while any judgment or marking row exists;
- copies every mark to `buddy_reviews_bak_024` first, and refuses if an older
  backup is already there.

**API** (teacher session, owner-filtered, no AI, not behind `BUDDY_MODE`):
- `GET /api/buddy-teacher/rooms/:roomId/checks`
  - Lists the submitted checks of the room's live students, newest first.
  - Each check shows: student name; the claim and reason while they last; the
    verdict; the cited packet sentences (our text, kept after expiry); the mark.
  - Answers 404 unless the class is the teacher's (`classChecks` filters
    `classes.teacher_id`).
- `PUT /api/buddy-teacher/checks/:factId/review {mark}`
  - Answers 404 unless the fact is a submitted check of a LIVE student in one
    of the teacher's classes (`teacherOwnsStudent(..., {liveOnly: true})`).
  - Only the two marks, and no other field.
- The child's `GET /api/play/buddy/state` now carries `review: {mark, at} |
  null` on each fact.
- Reading marks treats a missing `buddy_reviews` table as "no marks yet", so
  this code is safe to deploy before 024 (a child's state never fails over it).

**Room page:** `client/src/components/rooms/BuddyChecksPanel.tsx`, below the
workspace on `RoomDetailPage`, titled "Buddy checks to look at".
- Hidden when there are none, and hidden quietly on any failed read
  (production today, which has no buddy tables).
- Two buttons per check; "Not looked at yet" until marked.
- No score, nothing summed.
- A removed claim reads "the words were removed": the panel cannot tell the
  30-day rule from a teacher's deletion, so it names neither.

**Not built here (on purpose):**
- the child's side of the mark in a lesson: the L4 board shows it in 8.4;
- L2/L3 sending judgments and markings to the server: the database accepts
  them now, but wiring them is part of taking those lessons live.

## Retention and deletion

| Event | Fact | Its text | The mark |
|---|---|---|---|
| 30 days pass (023's job) | kept | removed | kept |
| Teacher deletes the child's text | kept | removed | kept |
| Student soft-deleted (the app's only delete) | kept | per the rows above | kept, off the room page, not markable |
| Student hard-deleted (manual SQL) | deleted | deleted | deleted (cascade) |
| Teacher account deleted | kept | kept | deleted (cascade) |

## Staging evidence (`~/Downloads/hatch-m8-gate-c/024/`)

1. **Dry run:** 024 inside `begin … rollback`. Inside, the widened check and
   the table exist; afterwards both are back as they were.
2. **Applied three times** (`reapply-024.log`): exit 0, with only "already
   exists, skipping" notices.
3. **Schema diff**, staging before vs after (`schema-diff.txt`): exactly the
   widened check, the new table, its key, index, two foreign keys and RLS.
4. **Behaviour** (`rehearse-024.sql`, `rehearse-024.log`): one transaction,
   ROLLED BACK. Staging is provably unchanged: owner generations and the
   tombstone count are the same before and after. Through the real 022
   functions:
   - the new kinds insert, and an unknown kind is refused;
   - a mark is set and replaced (unique, first time kept);
   - an invalid mark, and a mark on a missing fact, are refused;
   - the 30-day sweep removes a BACK-DATED MARKED check's text but keeps its
     verdict, evidence and mark;
   - a teacher's deletion does the same;
   - a hard student delete cascades the facts and marks.
5. **Rollback** (`rehearse-rollback.log`), both runs rolled back:
   - it narrows the kinds, drops the table and backs up the marks;
   - with a judgment row present it refuses, and nothing changes.
6. **Real routes through staging Supabase** (`staging-routes.mjs`): **46/46**,
   including 8 D9 checks:
   - a check is submitted;
   - the room lists it with the packet sentence;
   - another class answers 404;
   - two marks: the newest wins, one row, `created_at` kept;
   - an invalid mark answers 400;
   - the child's state shows the mark;
   - the anon key is refused on `buddy_reviews` while rows exist.
7. **The room page, played** (local client → local API → staging DB, as the
   fixture's teacher):
   - the panel shows both states;
   - "Let's talk" saves, staging reads `lets-talk`, and it survives a reload.
8. **Staging vs production** (read-only REST listings): staging has the 9
   buddy tables and the 8 buddy functions; production has `invite_managers`,
   two old backup tables and `post_reads.answers`, all known drift. So the
   expected production diff is exactly 022 + 023 + 024.

**Tests:** API 165/165, including 4 D9 tests over HTTP. A negative control
removed the owner check, and a D9 test failed. Client 272/272. Typecheck, the
ESM import check, the strict `nodenext` compile, `validate:lessons` and the
build all pass.

## Adversarial review (separate skeptical pass, read-only)

**Verdict:** "could not refute that 024 is safe, correct and backward
compatible"; no High findings. What was done:

| # | Finding | Done |
|---|---|---|
| 1 | Rollback not atomic; drops marks with no backup | **Fixed:** `rollback-024.sql` (one transaction, guard, backup, refuses a stale backup); rehearsed |
| 2 | New code fails the child's state if 024 is missing | **Fixed:** a missing table reads as no marks |
| 3 | A soft-deleted student's check could still be marked | **Fixed:** live-only check for marking (deletion still works, D4); tested |
| 4 | Header overstated the cascade (the app only soft-deletes) | **Fixed:** header and table above say so |
| 5 | No lock timeout | **Fixed:** `lock_timeout 5s`; do not apply near 03:17 UTC |
| 6 | `begin/commit` in the SQL editor | **Noted** in the header: on error, run `rollback;` |
| 7 | The rehearsal's sweep committed changes to other staging students | **Fixed:** the rehearsal now rolls back (the earlier run's sweep did commit on staging, as 023's daily job does anyway) |
| 8 | The rehearsal proved less than it said | **Fixed:** the swept fact is a marked, back-dated check in the real API shape |
| 9 | Evidence gaps | **Fixed:** re-apply log and the expected production diff; **open:** no probe with an `authenticated` JWT |
| 10 | Design doc out of date | **Fixed** (this file) |
| 11 | 022 tables rely on RLS only, no revoke | **Open:** a follow-up to revoke anon/authenticated on the 022 tables too |

## Production steps (Suneet, by hand, later)

1. Apply 022, then 023, then 024 in the Supabase SQL editor, not near 03:17
   UTC. If one errors, run `rollback;` in that session.
2. Re-run the schema check: production must then match staging's buddy objects.
3. Rollback, if ever: `scripts/buddy-sql/rollback-024.sql`.
