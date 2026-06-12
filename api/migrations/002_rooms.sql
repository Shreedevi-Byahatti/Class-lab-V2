-- ════════════════════════════════════════════════════════════════════
-- ClassLab standalone — rooms model (Chunk D commit 1)
--
-- Conceptually we now call a "class" a "room", and each room is
-- scoped to a single project (chosen at room creation). The data
-- layer reuses the existing `classes` and `students` tables (renaming
-- them would orphan progress + tokens minted in Chunk C) and adds:
--
--   - students.grade            (which grade the kid is in, 1..12)
--   - room_teacher_progress     (the teacher gets her own progress
--                               inside each room — separate from her
--                               sandbox state in project_states)
--
-- Run: SQL Editor → New query → paste this whole file → Run.
-- ════════════════════════════════════════════════════════════════════

-- ── students.grade ─────────────────────────────────────────────────
alter table public.students
  add column if not exists grade smallint check (grade between 1 and 12);

-- ── room_teacher_progress ──────────────────────────────────────────
-- Mirrors student_progress shape; primary key is the (room, teacher)
-- pair so a teacher running multiple rooms keeps each one isolated.
create table if not exists public.room_teacher_progress (
  room_id            uuid not null references public.classes  (id) on delete cascade,
  teacher_id         uuid not null references public.teachers (id) on delete cascade,
  project_id         text not null,
  current_task_id    text null,
  completed_task_ids text[] not null default '{}',
  total_elapsed_ms   bigint not null default 0,
  blocks_json        jsonb null,
  rescued_friends    text[] not null default '{}',
  extra              jsonb not null default '{}'::jsonb,
  updated_at         timestamptz not null default now(),
  primary key (room_id, teacher_id)
);

drop trigger if exists room_teacher_progress_touch on public.room_teacher_progress;
create trigger room_teacher_progress_touch
  before update on public.room_teacher_progress
  for each row execute function public.touch_updated_at();

alter table public.room_teacher_progress enable row level security;

drop policy if exists rtp_own on public.room_teacher_progress;
create policy rtp_own on public.room_teacher_progress
  for select using (teacher_id = auth.uid());

do $$ begin
  alter publication supabase_realtime add table public.room_teacher_progress;
exception when duplicate_object then null; end $$;
