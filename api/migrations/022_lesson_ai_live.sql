-- ════════════════════════════════════════════════════════════════════
-- 022 — live AI in Quiz Master lessons: a per-room switch + a global flag
--
-- WHY: Grades 6-8 Modules 7-8 (Quiz Master) make LIVE model calls from the
-- child's code (docs/ai-studio/g6-8/phase1-live-ai-design.md, ADR-003 D5.4).
-- Two levers decide whether a student's call goes out:
--   • platform_flags.LESSON_AI_LIVE — the global switch for STUDENT live calls
--     (seconds-grade flip via scripts/flip.mjs, like the other P0.3 levers).
--     Teachers' preview calls are not gated by it.
--   • classes.live_ai_off — a teacher's per-room "Live AI off" switch.
-- When either says off, the lesson runs on its recorded reply, under a visible
-- label (never silently).
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • One new nullable-safe column with a default; one flag row (OFF).
--   • Safe to apply BEFORE or AFTER the code deploys:
--       - the code reads the column in its own query and treats a missing
--         column as "not off" (api/_utils/lessonAiDeps.ts roomLiveOff);
--       - a missing flag row reads as OFF (api/_utils/platformFlags.ts).
--   • Nothing existing reads or writes the new column; no existing query
--     selects it, so no existing route changes.
--
-- ROLLBACK (no data of value is lost; a teacher's switch is re-settable):
--   alter table public.classes drop column if exists live_ai_off;
--   delete from public.platform_flags where key = 'LESSON_AI_LIVE';
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- STAGING FIRST. Then schema-diff staging vs prod for this column + row.
-- ════════════════════════════════════════════════════════════════════

alter table public.classes
  add column if not exists live_ai_off boolean not null default false;

comment on column public.classes.live_ai_off is
  'Quiz Master: teacher switched live AI off for this room (lessons run on recorded replies, labelled). Migration 022.';

insert into public.platform_flags (key, enabled, note)
values ('LESSON_AI_LIVE', false, 'Quiz Master: students'' live AI calls in lessons (off = recorded check run only, labelled). Teachers'' preview is not gated.')
on conflict (key) do nothing;

-- Verify (read-only):
--   select column_name, data_type, column_default, is_nullable
--     from information_schema.columns
--    where table_schema = 'public' and table_name = 'classes' and column_name = 'live_ai_off';
--   select key, enabled from public.platform_flags where key = 'LESSON_AI_LIVE';
