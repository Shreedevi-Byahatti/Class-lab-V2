-- Report-a-problem: in-app bug / feedback reports from the workspace.
-- Inserted by the server (service role) via POST /api/report. Global feedback,
-- not user-owned data, so no per-user RLS scoping is needed.
--
-- Apply by hand to Supabase (this repo applies migrations manually — see
-- CLAUDE.md §3). Until applied, the /api/report route logs reports server-side
-- instead of losing them, and the UI still thanks the reporter.

create table if not exists public.bug_reports (
  id          uuid primary key default gen_random_uuid(),
  created_at  timestamptz not null default now(),
  category    text not null default 'other',   -- content | visual | blocks | tech | other  (problem area)
  reason      text,                             -- optional finer reason (reserved; null today)
  message     text,
  project_id  text,                             -- lesson
  task_id     text,                             -- step
  step_label  text,
  url         text,
  user_agent  text,
  student_id     uuid,                          -- reporter, when filed from a student play session
  teacher_id     uuid,                          -- reporter (teacher) OR the student's teacher; null if unauthenticated
  reporter_email text,                          -- reporter email, for follow-up (teacher reports)
  -- Reproducibility snapshot: { beat_index, beat_id, program (Blockly JSON),
  -- run_result, console_errors[], active_tab, viewport, zoom, build_sha,
  -- device { os, browser, form, touch, screen, language, online } }.
  context     jsonb,
  status      text not null default 'open'      -- open | triaged | fixed | wontfix
);

create index if not exists bug_reports_created_idx  on public.bug_reports (created_at desc);
create index if not exists bug_reports_category_idx on public.bug_reports (category);
create index if not exists bug_reports_teacher_idx  on public.bug_reports (teacher_id);
