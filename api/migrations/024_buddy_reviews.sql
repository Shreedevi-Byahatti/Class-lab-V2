-- ════════════════════════════════════════════════════════════════════
-- 024 — Module 8 study buddy: owned-board fact kinds + the D9 teacher review
--
-- WHY:
--   * L2's per-criterion judgments and L3's per-sentence supplied/added
--     markings have no fact kind, so the 8.3 previews keep them on the device.
--     A live lesson needs them on the server (D4 retention applies to them).
--   * D9 (Suneet, 2026-10-15): the class teacher reviews a child's submitted
--     check on the room page with a non-scoring "looks right / let's talk"
--     mark; no AI grading. Follow-ups (Suneet, same day): the child sees the
--     mark as a plain status, and a teacher can change it (newest wins).
--   Design: docs/ai-studio/hatch-m8/migration-024-design.md.
--
-- WHAT:
--   1. buddy_facts.kind gains 'judgment' and 'marking' (a strict superset of
--      the 022 list, so every existing row and running build stays valid).
--   2. public.buddy_reviews: one teacher mark per fact. It holds NO child
--      text, so the 30-day sweep and a teacher's text deletion leave it alone
--      (both only null buddy_facts.text, they never delete a fact row).
--      A fact's student is reached through the fact, so a review can never
--      name a different student. A HARD student delete cascades fact → review;
--      the app only soft-deletes (students.deleted_at), so a soft-deleted
--      student's facts and marks stay, text-free, as D4 keeps ids and verdicts.
--      Which teacher may mark which check is enforced by the API (the class
--      teacher of a live student), not by this table.
--
-- REQUIRES: 022 (buddy_facts) and 001 (teachers).
--
-- EXPAND/CONTRACT: pure expand. No existing column, function or row changes.
-- Old code never writes the new kinds or reads the new table; the new code
-- reads buddy_reviews but treats a missing table as "no marks yet".
--
-- ROLLBACK (by hand; a code rollback does NOT undo this):
--   scripts/buddy-sql/rollback-024.sql: one transaction, refuses if any
--   judgment/marking row exists, keeps a copy of the marks first.
--
-- SAFE TO RE-RUN. STAGING FIRST. Run: Supabase → SQL Editor. Not near
-- 03:17 UTC (the 023 sweep). If it errors, run `rollback;` in that session.
-- ════════════════════════════════════════════════════════════════════

begin;
-- never queue children's buddy reads behind a long lock wait
set local lock_timeout = '5s';

alter table public.buddy_facts drop constraint if exists buddy_facts_kind_check;
alter table public.buddy_facts add constraint buddy_facts_kind_check
  check (kind in ('note', 'check', 'test-run', 'case', 'observation', 'judgment', 'marking'));

create table if not exists public.buddy_reviews (
  fact_id     uuid primary key references public.buddy_facts(id) on delete cascade,
  teacher_id  uuid not null references public.teachers(id) on delete cascade,
  mark        text not null check (mark in ('looks-right', 'lets-talk')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists idx_buddy_reviews_teacher on public.buddy_reviews (teacher_id);

-- service role only, like every buddy table (the API filters by owner)
alter table public.buddy_reviews enable row level security;
revoke all on public.buddy_reviews from anon, authenticated;

commit;
