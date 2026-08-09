-- ⛔️⛔️  QUARANTINED — DO NOT APPLY. DO NOT BULK-RUN THE MIGRATION SET.  ⛔️⛔️
-- (P1.6, 2026-08-08) This file is a FOOT-GUN and must NEVER be run as-is:
--   • Its project_id FK constraints reference a `projects` table that live
--     classroom-create + progress rows do NOT satisfy → running it BREAKS
--     classroom creation and progress writes (see 012_paid_classrooms.sql:77-84).
--   • Its student_progress composite-PK swap (Phase C) is ALREADY LIVE on prod,
--     applied out-of-band (see the 012 drift note + 00-db-ground-truth.md).
-- The pieces still wanted are re-planned as small, independently-rehearsed
--   migrations: the room_teacher_progress PK swap (P8, one-way door #2) and the
--   plaintext-token drop (P9, the A1 four-step sequence). Neither runs from here.
-- Retained only as a historical record. If you ever need one of its effects,
--   write a NEW scoped, staging-rehearsed migration — never run this file.
-- ════════════════════════════════════════════════════════════════════
-- ClassLab migration 006c — constraint tighten (run LAST, paired with
-- the server-side code that no longer reads the legacy user_profiles
-- BYO key columns and uses token_hash for fast lookups).
--
-- DESIGN NOTE — why we keep students.token plaintext:
--   The play URL https://classlab.app/play/<token> IS the credential.
--   The teacher needs to re-display the URL on RoomDetailPage so a kid
--   who lost their bookmark can copy it again. That requires the
--   plaintext to be retrievable. The bulletproof answer is "encrypted
--   at rest via KMS" which we do not have wired yet. So:
--     • plaintext stays (UX requirement)
--     • token_hash is the FAST PATH lookup (indexed, sha256)
--     • token_prefix is for support tooling (display "abcd12…" without
--       exposing the full token)
--   When KMS lands we revisit and drop the plaintext column.
--
-- WHAT BREAKS IF YOU RUN THIS BEFORE THE PAIRED SERVER DEPLOY:
--   • Existing single-project progress rows still work (PK swap is
--     transparent to writers that already include project_id).
--   • Server still writes both `token` and `token_hash` so playAuth
--     keeps working through the deploy window.
--
-- WHAT BREAKS IF YOU NEVER RUN THIS:
--   • student_progress can hold only one project per student
--     (the next project that ships overwrites Robo's progress).
--   • room_teacher_progress same issue.
--   • Slug renames silently orphan rows (no FK to projects).
--   • Plaintext BYO API key columns sit in the DB unused.
-- ════════════════════════════════════════════════════════════════════

-- ── (1) student_progress PK: (student_id) → (student_id, project_id).
-- Lets a student work on multiple projects without overwrite. Safe
-- because the existing PK guarantees at most one row per student,
-- which is also at most one row per (student, project).
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.student_progress'::regclass
      and contype  = 'p'
      and conname  = 'student_progress_pkey'
  ) then
    alter table public.student_progress drop constraint student_progress_pkey;
    alter table public.student_progress add primary key (student_id, project_id);
  end if;
end $$;

-- ── (2) room_teacher_progress PK: (room_id, teacher_id) → +project_id.
do $$
begin
  if exists (
    select 1 from pg_constraint
    where conrelid = 'public.room_teacher_progress'::regclass
      and contype  = 'p'
      and conname  = 'room_teacher_progress_pkey'
  ) then
    alter table public.room_teacher_progress drop constraint room_teacher_progress_pkey;
    alter table public.room_teacher_progress add primary key (room_id, teacher_id, project_id);
  end if;
end $$;

-- ── (3) FKs from every project_id reference into projects.
-- WILL FAIL if 006b didn't seed projects — re-run 006b in that case.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'classes_project_fk') then
    alter table public.classes
      add constraint classes_project_fk
      foreign key (project_id) references public.projects (id) on update cascade;
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'student_progress_project_fk') then
    alter table public.student_progress
      add constraint student_progress_project_fk
      foreign key (project_id) references public.projects (id) on update cascade;
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'room_teacher_progress_project_fk') then
    alter table public.room_teacher_progress
      add constraint room_teacher_progress_project_fk
      foreign key (project_id) references public.projects (id) on update cascade;
  end if;
end $$;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'project_states_project_fk') then
    alter table public.project_states
      add constraint project_states_project_fk
      foreign key (project_id) references public.projects (id) on update cascade;
  end if;
end $$;

-- ── (4) Enforce token_hash invariants. Plaintext column stays.
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'students_token_hash_key') then
    alter table public.students
      add constraint students_token_hash_key unique (token_hash);
  end if;
end $$;

-- token_hash is NOT NULL after 006b backfill — enforce going forward so
-- a future code path can't accidentally insert a hashless row.
alter table public.students alter column token_hash set not null;

-- ── (5) Drop the plaintext BYO API key columns.
-- The standalone product pays centrally via env vars (FAL_KEY,
-- OPENAI_API_KEY); plaintext-in-DB is a leak we don't need.
-- Server code (api/_utils/userKeys.ts) only reads env vars.
alter table public.user_profiles drop column if exists fal_key;
alter table public.user_profiles drop column if exists openai_key;

-- ── (6) Schema reload nudge for PostgREST.
notify pgrst, 'reload schema';
