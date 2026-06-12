-- ════════════════════════════════════════════════════════════════════
-- ClassLab — per-step block snapshots for the teacher peek panel.
--
-- student_progress.blocks_json is the LIVE workspace (latest save).
-- blocks_by_task additionally keeps the last snapshot taken while each
-- task was the student's current task:  { "<taskId>": <blocks>, ... }
-- The teacher can click any completed step and see how the student
-- left it, while the active step mirrors live.
--
-- Run: SQL Editor → New query → paste this whole file → Run.
-- ════════════════════════════════════════════════════════════════════

alter table public.student_progress
  add column if not exists blocks_by_task jsonb not null default '{}'::jsonb;

notify pgrst, 'reload schema';
