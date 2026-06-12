-- ════════════════════════════════════════════════════════════════════
-- ClassLab standalone — classroom schema (Chunk B)
-- Run once in: Supabase Dashboard → SQL Editor → New query → paste → Run
-- Idempotent-ish: uses IF NOT EXISTS where possible; safe to re-run.
-- ════════════════════════════════════════════════════════════════════

-- ── Teachers & invites ────────────────────────────────────────────────
-- A teacher is a real Supabase Auth user. Access is invite-only: a row in
-- teacher_invites (keyed by lowercased email) must exist before the API
-- will recognise the account; the row is claimed on first authenticated
-- request (api/utils/auth.ts).

create table if not exists public.teacher_invites (
  email       text primary key,           -- stored lowercase
  invited_at  timestamptz not null default now(),
  claimed_by  uuid null references auth.users (id) on delete set null
);

create table if not exists public.teachers (
  id           uuid primary key references auth.users (id) on delete cascade,
  email        text not null unique,
  display_name text not null default '',
  created_at   timestamptz not null default now()
);

-- ── Classes & students ────────────────────────────────────────────────
create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null references public.teachers (id) on delete cascade,
  name        text not null,
  kind        text not null default 'group' check (kind in ('group', 'one_on_one')),
  project_id  text not null default 'robo-big-day-out-v2',
  created_at  timestamptz not null default now(),
  archived_at timestamptz null
);
create index if not exists classes_teacher_idx on public.classes (teacher_id);

-- Students have NO auth account. The `token` in their play link is their
-- permanent identity; only the API (service role) reads/writes these rows.
create table if not exists public.students (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes (id) on delete cascade,
  name         text not null,
  token        text not null unique,      -- 128-bit base58, minted server-side
  created_at   timestamptz not null default now(),
  last_seen_at timestamptz null
);
create index if not exists students_class_idx on public.students (class_id);

-- ── Progress (current state, one row per student) ─────────────────────
create table if not exists public.student_progress (
  student_id         uuid primary key references public.students (id) on delete cascade,
  project_id         text not null default 'robo-big-day-out-v2',
  current_task_id    text null,
  completed_task_ids text[] not null default '{}',
  total_elapsed_ms   bigint not null default 0,
  blocks_json        jsonb null,          -- serialized Blockly workspace → live mirror
  rescued_friends    text[] not null default '{}',
  extra              jsonb not null default '{}'::jsonb,  -- xp, credits, collected parts…
  updated_at         timestamptz not null default now()
);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists student_progress_touch on public.student_progress;
create trigger student_progress_touch
  before update on public.student_progress
  for each row execute function public.touch_updated_at();

-- ── Events (append-only history → activity ticker + analytics) ────────
create table if not exists public.student_events (
  id         bigint generated always as identity primary key,
  student_id uuid not null references public.students (id) on delete cascade,
  type       text not null,   -- session_open | task_start | task_complete |
                              -- run | win | crash | ai_call | story_replay | …
  payload    jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists student_events_student_idx
  on public.student_events (student_id, created_at desc);

-- ════════════════════════════════════════════════════════════════════
-- Row Level Security
--
-- Model: students never talk to Supabase directly (the Express API uses
-- the service-role key, which bypasses RLS, and authenticates them by
-- token). RLS exists to isolate TEACHERS from each other for the
-- dashboard's direct reads + realtime subscriptions.
-- ════════════════════════════════════════════════════════════════════

alter table public.teacher_invites  enable row level security;  -- no policies: service-role only
alter table public.teachers         enable row level security;
alter table public.classes          enable row level security;
alter table public.students         enable row level security;
alter table public.student_progress enable row level security;
alter table public.student_events   enable row level security;

drop policy if exists teachers_own_row on public.teachers;
create policy teachers_own_row on public.teachers
  for select using (id = auth.uid());

drop policy if exists classes_own on public.classes;
create policy classes_own on public.classes
  for select using (teacher_id = auth.uid());

drop policy if exists students_of_own_classes on public.students;
create policy students_of_own_classes on public.students
  for select using (
    class_id in (select id from public.classes where teacher_id = auth.uid())
  );

drop policy if exists progress_of_own_students on public.student_progress;
create policy progress_of_own_students on public.student_progress
  for select using (
    student_id in (
      select s.id from public.students s
      join public.classes c on c.id = s.class_id
      where c.teacher_id = auth.uid()
    )
  );

drop policy if exists events_of_own_students on public.student_events;
create policy events_of_own_students on public.student_events
  for select using (
    student_id in (
      select s.id from public.students s
      join public.classes c on c.id = s.class_id
      where c.teacher_id = auth.uid()
    )
  );

-- ── Realtime: broadcast progress + events to teacher dashboards ───────
do $$ begin
  alter publication supabase_realtime add table public.student_progress;
exception when duplicate_object then null; end $$;

do $$ begin
  alter publication supabase_realtime add table public.student_events;
exception when duplicate_object then null; end $$;
