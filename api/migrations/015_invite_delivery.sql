-- ════════════════════════════════════════════════════════════════════
-- 015 — teacher_invites delivery tracking (bulk-invite rollout)
--
-- WHY: scaling teacher onboarding from hand-copied links to 5-10k
-- emailed invites needs a per-invite delivery record: when the invite
-- email was last sent and whether the send failed. The admin roster and
-- the bulk-invite tool read these to drive "who still needs a resend".
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • Two nullable columns on an existing table; nothing else changes.
--   • Code deployed BEFORE this runs keeps working (it never selects
--     these columns until the bulk endpoint ships, and that endpoint
--     writes them fire-and-forget, logging + continuing on failure).
--   • Apply BEFORE or WITH the bulk-invite deploy; either order is safe.
--
-- ROLLBACK:
--   alter table public.teacher_invites drop column if exists sent_at;
--   alter table public.teacher_invites drop column if exists send_error;
--   Loses only delivery bookkeeping; invites and activation unaffected.
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- ════════════════════════════════════════════════════════════════════

alter table public.teacher_invites
  add column if not exists sent_at    timestamptz,  -- last successful invite-email send
  add column if not exists send_error text;         -- last send failure (null after a success)
