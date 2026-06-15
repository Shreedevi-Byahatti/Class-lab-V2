-- ════════════════════════════════════════════════════════════════════
-- ClassLab migration 006d — role backfill + unified people view.
--
-- Model: only 3 roles in the system.
--   admin    → user_profiles row, no row in teachers
--   teacher  → user_profiles row + teachers row + personal organization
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

-- ── (1) Admin email allowlist (EDIT THIS) ───────────────────────────
-- The list is created as a temp table for use across the migration; it
-- disappears at the end of the session.
create temp table _admin_emails (email text primary key) on commit drop;
insert into _admin_emails (email) values
  ('suneetmansi.studio@gmail.com')
  -- , ('ravi@brightchamps.com')
  -- , ('s.paul@brightchamps.com')
;

-- ── (2) Backfill TEACHERS (must run before constraint tighten) ──────
-- Anyone with a row in public.teachers is a teacher.
update public.user_profiles up
set    role = 'teacher'
from   public.teachers t
where  up.id = t.id;

-- ── (3) Backfill ADMINS (overrides 'teacher' if both apply) ─────────
update public.user_profiles up
set    role = 'admin'
from   _admin_emails a
where  lower(up.email) = a.email;

-- ── (4) Tighten the role CHECK constraint to the canonical 3 ────────
-- Note: 'student' is included for forward-compatibility but the
-- INVARIANT is that no user_profiles row ever has role='student'
-- (students don't have auth.users entries). The view in section 5
-- enforces this contract for read paths.
--
-- Any row still tagged 'user' at this point is a Supabase signup that
-- never claimed an invite — we soft-delete those before tightening so
-- the constraint can be enforced cleanly.
update public.user_profiles
set    status = 'suspended',
       deleted_at = coalesce(deleted_at, now())
where  role = 'user';

-- Convert the orphans to a valid role so the new constraint holds.
update public.user_profiles
set    role = 'teacher'
where  role = 'user';

alter table public.user_profiles drop constraint if exists user_profiles_role_check;
alter table public.user_profiles
  add constraint user_profiles_role_check
  check (role in ('admin', 'teacher', 'student'));

-- ── (5) Unified people view (admin dashboards) ──────────────────────
-- One row per person, with role + the relevant linkage columns. NULL
-- where a column doesn't apply (e.g., admins have no teacher_id).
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
    up.last_active_at  as last_active_at,
    up.created_at      as created_at
  from   public.user_profiles up
  where  up.role = 'admin'

  union all

  -- Teachers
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
  join   public.classes  c on c.id = s.class_id;

-- ── (6) Schema reload nudge for PostgREST. ──────────────────────────
notify pgrst, 'reload schema';
