-- Migration 005 — first-class completion timestamps + finish the slug rename.
--
-- Run on the production Supabase project once via the SQL editor.
-- All three statements are idempotent / safe to run multiple times.
--
-- WHY:
--   (1) project completion was buried in the `extra` jsonb blob — can't query
--       "how many students/teachers shipped Robo" without scanning blobs.
--       Promote it to a first-class column on both progress tables.
--   (2) migration 002 (slug rename robo-big-day-out-v2 → robo-big-day-out)
--       updated `classes` and `student_progress` but MISSED
--       `room_teacher_progress`. Confirmed in prod via the table editor.
--
-- The server code that writes to these tables stamps `completed_at` only on
-- the first completion (preserves the original ship date on subsequent
-- saves) — see /api/play/progress and /api/rooms/:id/me/progress.

-- ──────────────────────────────────────────────────────────────────────
-- (1) Promote completion to a first-class column on both progress tables.
-- ──────────────────────────────────────────────────────────────────────
alter table public.student_progress
  add column if not exists completed_at timestamptz null;

alter table public.room_teacher_progress
  add column if not exists completed_at timestamptz null;

-- (Optional but useful for the "shipped this week" type queries.)
create index if not exists student_progress_completed_at_idx
  on public.student_progress (completed_at)
  where completed_at is not null;

create index if not exists room_teacher_progress_completed_at_idx
  on public.room_teacher_progress (completed_at)
  where completed_at is not null;

-- ──────────────────────────────────────────────────────────────────────
-- (2) Finish the v2 → v1 slug rename for room_teacher_progress.
-- ──────────────────────────────────────────────────────────────────────
update public.room_teacher_progress
set    project_id = 'robo-big-day-out'
where  project_id = 'robo-big-day-out-v2';

-- Verify (paste into a SQL window after running the above):
--   select project_id, count(*) from public.room_teacher_progress group by project_id;
--   → should return ONLY robo-big-day-out, never v2.
