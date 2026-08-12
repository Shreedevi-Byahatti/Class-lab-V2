-- ════════════════════════════════════════════════════════════════════
-- 020 — invite_managers (per-user access to the Invites page)
--
-- WHY: teacher-invite management used to be gated to full admins only
-- (the ADMIN_EMAILS env var). This table lets an admin grant SPECIFIC
-- people permission to send/manage invites WITHOUT making them admins,
-- and to do it live from the Invites page (no redeploy, unlike an env
-- var). The server helper canManageInvites(email) = isAdminEmail(email)
-- OR email is in this table (api/_utils/inviteManagers.ts, short TTL
-- cache like platform_flags in 016).
--
-- SECURITY: only admins may edit this list (the manage-access routes are
-- gated by isAdminEmail, NOT canManageInvites) — an invite-manager can
-- send invites but must not be able to grant others access. The reader
-- FAILS CLOSED: if this table can't be read, canManageInvites falls back
-- to admins-only, never granting extra access on error.
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • New table only + one index on an existing table. Nothing existing
--     changes. The code reads it through a cache that degrades to
--     "admins only" until this is applied (safe before deploy).
--   • Apply BEFORE (or with) deploying the code. If code ships first,
--     canManageInvites just returns admins-only until this runs.
--
-- ROLLBACK:
--   drop index if exists idx_teacher_invites_claimed_by;
--   drop table if exists public.invite_managers;
--   (Only loses the extra grants; ADMIN_EMAILS admins keep full access.)
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.invite_managers (
  email       text primary key,
  granted_by  uuid references auth.users(id) on delete set null,
  granted_at  timestamptz not null default now()
);

-- Service-role only (the API uses the service key and filters in code);
-- no anon/authenticated policy, mirroring teacher_invites in 001.
alter table public.invite_managers enable row level security;

-- The Invites roster filters by activation status (claimed_by null =
-- pending). Index it so status/pagination stays fast as the list grows.
create index if not exists idx_teacher_invites_claimed_by
  on public.teacher_invites (claimed_by);
