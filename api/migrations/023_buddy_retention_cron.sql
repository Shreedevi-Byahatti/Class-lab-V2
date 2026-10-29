-- ════════════════════════════════════════════════════════════════════
-- 023 — Module 8 study buddy: schedule the D4 30-day retention sweep
--
-- WHY: D4 (Suneet, 2026-10-13) keeps a child's buddy text 30 days, then
-- tombstones it. Migration 022 shipped the sweep as a function,
-- public.buddy_expire_text(cutoff, now), but nothing ran it (8.0 left this as
-- an 8.2 blocker). This schedules it once a day INSIDE the database with
-- pg_cron, so it needs no HTTP endpoint, no secret and no deploy, and it runs
-- whether or not the app is up. Design: docs/ai-studio/hatch-m8/batch-8.2-plan.md.
--
-- REQUIRES: migration 022 (the function) and the pg_cron extension. On
-- Supabase pg_cron is available on every project (Dashboard → Database →
-- Extensions); `create extension` below enables it.
--
-- WHAT IT DOES at 03:17 UTC daily (08:47 IST, before school):
--   select public.buddy_expire_text(now() - interval '30 days', now());
-- The function tombstones card wording, turn text, cached request text and
-- fact text older than the cutoff; ids, verdicts and costs are kept.
--
-- KNOWN LIMIT: one sweep is one transaction and holds each swept student's
-- advisory lock until it commits, so a very large backlog delays those
-- students' buddy writes until it finishes. A daily run only meets one day's
-- slice; batching is a follow-up if the first backlog is ever large.
--
-- EXPAND/CONTRACT: pure expand. No table or function changes; the route is
-- unaffected; safe before or after any code deploy.
--
-- ROLLBACK (stops the schedule; no data change; leaves the extension):
--   select cron.unschedule('buddy-expire-text');
--
-- SAFE TO RE-RUN: pg_cron >= 1.3 updates a job scheduled under an existing
-- name instead of adding a second one. STAGING FIRST. Run: Supabase → SQL Editor.
-- ════════════════════════════════════════════════════════════════════

create extension if not exists pg_cron;

select cron.schedule(
  'buddy-expire-text',
  '17 3 * * *',
  $job$select public.buddy_expire_text(now() - interval '30 days', now())$job$
);
