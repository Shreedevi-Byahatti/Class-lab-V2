# Migration 024 and the D9 teacher review (design, before L4)

Status: **DRAFT for review.** Release Gate **C** (a DB migration plus a teacher
route). Nothing here is applied anywhere yet. Production is untouched: 022 and
023 are on staging only, and applying them to production is Suneet's hand step.

## What D9 decided (Suneet, 2026-10-15)

> The class teacher reviews submitted checks on the existing teacher room page,
> with a non-scoring "looks right / let's talk" mark, no AI grading, and the
> agreed retention/deletion behaviour.

D4 (2026-10-13) still holds: child text is kept 30 days, then tombstoned;
teachers see only what assessing a submitted task needs; a teacher can delete
it at any time; verdicts and ids are kept.

## Confidence block

**Verified (read in the code):**
- `buddy_facts.kind` is constrained to `note | check | test-run | case |
  observation` (`api/migrations/022_buddy.sql:133`); the child text sits in
  `text` (deletable) and everything else in `data` (durable).
- `buddy_insert_fact` does not check the kind itself; the table constraint is
  the only gate (`022_buddy.sql:238-259`).
- Every buddy table has RLS on and no policies, so only the service role reads
  it (`022_buddy.sql:165-172`); the API filters by owner.
- A teacher buddy router already exists at `/api/buddy-teacher`, behind
  `requireAuth`, with text deletion (`api/_routes/buddy.routes.ts:39-43`);
  `teacherOwnsStudent` checks the student is in one of the teacher's classes
  (`api/_buddy/supabaseStore.ts:179-184`).
- L2's per-criterion judgments and L3's per-sentence markings have no fact
  kind today, so the previews keep them on the device (`batch-8.3-design.md`,
  decision 4).

**Inferred (not yet checked):**
- That the constraint is named `buddy_facts_kind_check` (Postgres's default
  for an inline check). The migration looks the name up instead of assuming it.
- That the room page (`client/src/pages/RoomDetailPage.tsx`) has room for one
  more panel without a layout change. To be checked on staging before building.

**Guessing (needs a decision):**
- **Q1. Does the child see the mark?** This design shows it to the child as a
  plain status ("Your teacher looked: looks right" / "Your teacher wants to
  talk about this"), never as points. D9 does not say.
- **Q2. Can a teacher change a mark?** This design keeps one mark per check,
  and a later mark replaces it (the time is kept).

## The migration (expand only)

`api/migrations/024_buddy_reviews.sql`:

1. **Two new fact kinds**, added to the existing check constraint (a superset,
   so every row and every running version of the code stays valid):
   - `judgment`: L2, one criterion on one reply. `data` = `{criterion,
     verdict: met | not-met | not-observable, quoteIndex | null, cardRevision}`.
     `text` = the quoted sentence (child-chosen text from the reply, so it is
     deletable).
   - `marking`: L3, one reply's per-sentence marks. `data` = `{kind: covered |
     missing, marks: {index: notes | added | nudge}, cardRevision}`. `text` =
     null (the reply text already lives on the turn).
2. **A new table `buddy_reviews`**, holding no child text:
   ```sql
   create table if not exists public.buddy_reviews (
     fact_id     uuid primary key references public.buddy_facts(id) on delete cascade,
     student_id  uuid not null references public.students(id) on delete cascade,
     teacher_id  uuid not null references auth.users(id) on delete cascade,
     mark        text not null check (mark in ('looks-right', 'lets-talk')),
     created_at  timestamptz not null default now(),
     updated_at  timestamptz not null default now()
   );
   alter table public.buddy_reviews enable row level security;  -- no policies
   ```
   One row per reviewed check; a new mark replaces the old one.
3. **No change to any existing function.**

**Rollback (code rollback does NOT undo this; run by hand):**
```sql
drop table if exists public.buddy_reviews;
-- only if no judgment/marking rows exist yet:
alter table public.buddy_facts drop constraint <looked-up name>;
alter table public.buddy_facts add constraint buddy_facts_kind_check
  check (kind in ('note', 'check', 'test-run', 'case', 'observation'));
```

## Retention and deletion

| Event | Fact | Its text | The teacher's mark |
|---|---|---|---|
| 30 days pass (023's job) | kept | tombstoned ("removed (retention)") | kept |
| Teacher deletes the child's text | kept | tombstoned | kept |
| Student deleted | deleted (cascade) | deleted | deleted (cascade) |
| Teacher account deleted | kept | kept | deleted (cascade) |

A mark is about the check, not the words, so it survives text removal. After
removal the teacher still sees the verdict, the sentence ids and the packet
sentence (packet text is ours), as D4 says.

## Routes (teacher session, owner-filtered)

- `GET /api/buddy-teacher/rooms/:roomId/checks`: the submitted checks of every
  student in that room, newest first. Each item: student name, lesson, the
  claim (or "removed"), the verdict, the cited sentence id and the packet
  sentence, the child's reason, and the current mark. Refused unless the room
  is the teacher's.
- `PUT /api/buddy-teacher/checks/:factId/review` `{mark}`: sets the mark.
  Refused unless `teacherOwnsStudent(teacher, fact.student_id)` and the fact is
  a submitted check.
- No AI anywhere on these routes.

## The room page

One panel on `RoomDetailPage`, "Buddy checks to look at", hidden when there are
none. Each row: the child's check as above, and two buttons, **Looks right** and
**Let's talk**. No score, no grade, nothing summed. An unreviewed check says
"not looked at yet".

## Rehearsal plan (staging only)

1. Dry run: apply 024 inside `begin; … rollback;` on staging; it must parse and
   apply cleanly.
2. Apply for real on staging, twice (it must be idempotent).
3. `rehearse-024.sql`, on fixture students only:
   - insert a `judgment` and a `marking` fact; an unknown kind is still refused;
   - add a review, replace it, read it back;
   - run 023's expiry body with a cutoff in the future: the text goes, the
     fact and the mark stay;
   - delete the fixture student: the facts and the review cascade away.
4. Schema diff, staging vs production. **It will not be empty**, because 022
   and 023 are not on production yet; the diff must equal exactly 022 + 023 +
   024.
5. Then an adversarial critic pass against the real files, then human review.
   Applying 024 to production is Suneet's hand step, after 022 and 023.

## Not in this design

- No change to L1-L3 previews yet: they keep judgments on the device until 024
  is on staging and the routes exist.
- The L4 board itself (Check My Buddy) is batch 8.4.
