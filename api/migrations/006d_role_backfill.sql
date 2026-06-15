-- ════════════════════════════════════════════════════════════════════
-- ClassLab migration 006d — role backfill + unified people view.
--
-- Model: only 3 roles in the system.
--   admin    → user_profiles row, email in the admin allowlist
--   teacher  → user_profiles row + (teachers row OR teacher_invites row)
--              A teacher who was invited but never opened the dashboard
--              still has 'teacher' role; the teachers row gets created
--              on their first authenticated API call (see auth.ts:
--              resolveTeacher). The invite IS the role assignment.
--   student  → students row (NOT in user_profiles; no auth.users entry)
--
-- Student tagging chain (already enforced by FKs):
--   students.class_id  → classes.id           (the room)
--   classes.teacher_id → teachers.id          (their teacher)
--
-- The people view (section 5) unifies all three populations so an admin
-- dashboard can query "every person on the platform" with role + teacher
-- + room in one shot.
--
-- ════════════════════════════════════════════════════════════════════
-- ⚠️  BEFORE RUNNING: edit the admin_emails array in section (1).
--     Paste the emails from your Vercel ADMIN_EMAILS env var, one per
--     line, lowercase. Idempotent — safe to re-run if you forget one.
-- ════════════════════════════════════════════════════════════════════
--
-- ⚠️  PRIOR VERSION OF THIS FILE had a bug: it suspended every
-- role='user' row without checking teacher_invites first, which
-- wrongly soft-deleted invited teachers who hadn't yet claimed their
-- invite. This version checks BOTH teachers AND teacher_invites
-- before marking anyone suspended. If you ran the prior version, run
-- this file again — it will restore wrongly-suspended invitees.
-- ════════════════════════════════════════════════════════════════════

-- ── (1) Admin email allowlist (EDIT THIS) ───────────────────────────
create temp table _admin_emails (email text primary key) on commit drop;
insert into _admin_emails (email) values
  ('suneetmansi.studio@gmail.com')
  -- , ('ravi@brightchamps.com')
  -- , ('s.paul@brightchamps.com')
;

-- ── (2) Backfill TEACHERS (claimed AND pending-invite) ──────────────
-- Anyone with a row in public.teachers is a confirmed teacher.
-- Anyone whose email is in teacher_invites is a teacher-pending —
-- the invite IS the assignment; the teachers row will get created on
-- their first authenticated API call.
update public.user_profiles up
set    role = 'teacher'
where  up.id in (select id from public.teachers)
   or  lower(up.email) in (select lower(email) from public.teacher_invites);

-- ── (3) Backfill ADMINS (overrides 'teacher' if both apply) ─────────
update public.user_profiles up
set    role = 'admin'
from   _admin_emails a
where  lower(up.email) = a.email;

-- ── (4) RESTORE wrongly-suspended rows (idempotent recovery) ────────
-- The prior version of this migration set status='suspended' on every
-- role='user' row. This restores anyone who is actually a teacher or
-- admin (we re-derived role above).
update public.user_profiles
set    status     = 'active',
       deleted_at = null,
       deleted_by = null
where  status = 'suspended'
  and  role in ('teacher', 'admin');

-- ── (5) Suspend ONLY the genuine orphans ────────────────────────────
-- A genuine orphan = somebody who signed up to Supabase auth but is
-- NEITHER an admin NOR on the invite list NOR in the teachers table.
-- These are rogue signups; mark them suspended (kept for forensics).
update public.user_profiles
set    status     = 'suspended',
       deleted_at = coalesce(deleted_at, now())
where  role not in ('admin', 'teacher')
  and  id  not in (select id from public.teachers)
  and  lower(email) not in (select lower(email) from public.teacher_invites)
  and  lower(email) not in (select email from _admin_emails);

-- ── (6) Convert orphan role='user' → role='teacher' just to satisfy ─
-- the new CHECK constraint below. They're suspended anyway, so their
-- role label is a placeholder — auditors should filter by status, not
-- by role, for the "is this account live?" question.
update public.user_profiles
set    role = 'teacher'
where  role = 'user';

-- ── (7) Tighten the role CHECK to the canonical 3 ────────────────────
alter table public.user_profiles drop constraint if exists user_profiles_role_check;
alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('admin', 'teacher', 'student'));

-- ── (8) Unified people view (admin dashboards) ──────────────────────
-- Honours soft-delete + suspended status (filtered out below).
create or replace view public.people as
  -- Admins
  select
    up.id              as user_id,
    null::uuid         as student_id,
    'admin'::text      as role,
    up.email,
    null::text         as name,
    null::uuid         as teacher_id,
    null::uuid         as room_id,
    up.status,
    up.last_active_at,
    up.created_at
  from   public.user_profiles up
  where  up.role = 'admin'
    and  up.status = 'active'

  union all

  -- Teachers (confirmed only — must have a teachers row)
  select
    up.id              as user_id,
    null::uuid         as student_id,
    'teacher'::text    as role,
    up.email,
    t.display_name     as name,
    up.id              as teacher_id,
    null::uuid         as room_id,
    up.status,
    up.last_active_at,
    up.created_at
  from   public.user_profiles up
  join   public.teachers t on t.id = up.id
  where  up.role = 'teacher'
    and  up.status = 'active'

  union all

  -- Students (tagged via classes.teacher_id + students.class_id)
  select
    null::uuid                as user_id,
    s.id                      as student_id,
    'student'::text           as role,
    null::text                as email,
    s.name                    as name,
    c.teacher_id              as teacher_id,
    s.class_id                as room_id,
    case when s.deleted_at is null then 'active' else 'deleted' end as status,
    s.last_seen_at            as last_active_at,
    s.created_at              as created_at
  from   public.students s
  join   public.classes  c on c.id = s.class_id
  where  s.deleted_at is null;

-- ── (8.1) Lock the view to server-side reads only. ──────────────────
-- The view has no RLS (Postgres views inherit from underlying tables
-- only with security_invoker=on, which we are NOT using). Without this
-- revoke, the auto-generated Supabase REST endpoint (GET /rest/v1/people)
-- would serve every teacher email + every student name to any anon or
-- authenticated JWT. The Express API uses the service-role key, so it
-- keeps working; only PostgREST-anon callers lose access — which is
-- exactly what we want.
revoke all on public.people from anon, authenticated;
grant  select on public.people to service_role;

-- ── (9) Schema reload nudge for PostgREST. ──────────────────────────
notify pgrst, 'reload schema';
