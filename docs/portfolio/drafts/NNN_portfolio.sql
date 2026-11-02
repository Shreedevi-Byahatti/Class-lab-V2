-- ════════════════════════════════════════════════════════════════════
-- NNN — portfolio (PR-6). DRAFT: NOT APPLIED ANYWHERE.
--
-- Number: assigned when applied. 022-024 are Buddy, 025-026 are reserved for
-- the live-AI layer, 027 is PR-S (storage lock-down). Do not take a number
-- without asking those owners (live-AI PLAN.md).
--
-- Shape (DECISIONS P-26): normalized tables; the TypeScript engine
-- (api/_portfolio/core/engine.ts, generated from client/src/lib/portfolio,
-- P-27) decides every rule; ONE function, portfolio_commit, saves one child's
-- changed rows in a single transaction and refuses if they changed since they
-- were read (an optimistic `rev` on the child's wall row). Every portfolio
-- write touches one child only, so one child's rows are the unit of saving.
-- The constraints below are a backstop, never the place a rule lives:
--   one live and one pending version per piece; a unique wall name per class;
--   unique public link ids and parent-link hashes.
--
-- Access: RLS on with NO policy (deny-all to anon and authenticated, as 017);
-- the API uses the service role. portfolio_commit is executable by
-- service_role ONLY: a function in `public` is otherwise callable by anyone
-- through PostgREST's /rpc.
--
-- Additive: new tables, one function, one private bucket. Nothing existing is
-- altered. Rollback: NNN_portfolio.down.sql (drops only what this adds; a
-- code rollback alone does NOT remove it). Rehearse on staging first; prod
-- needs a schema diff and a backup per CLAUDE.md §2 (C).
--
-- Dry-run: scripts/portfolio-migration-dryrun.sh applies this to a throwaway
-- local Postgres 16 with the Supabase roles and storage schema stubbed, and
-- runs docs/portfolio/drafts/NNN_portfolio.test.sql against it.
-- ════════════════════════════════════════════════════════════════════

begin;

-- ── Walls: one per child; the per-child save lock lives here (rev) ─────
create table if not exists public.portfolio_walls (
  student_id            uuid primary key references public.students (id) on delete cascade,
  class_id              uuid not null references public.classes (id) on delete cascade,
  wall_name             text null check (wall_name ~ '^[A-Z][a-z]+ [A-Z][a-z]+$' and char_length(wall_name) <= 32),
  look                  jsonb null check (look is null or (look->>'theme' in ('light', 'dark', 'vibe'))),
  link_id               text not null unique check (link_id ~ '^[1-9A-HJ-NP-Za-km-z]{12}$'),
  parent_token_hash     text null unique check (parent_token_hash ~ '^[0-9a-f]{64}$'),
  favourite_project_id  text null,
  rev                   integer not null default 1,
  created_at            timestamptz not null default now(),
  updated_at            timestamptz not null default now()
);
create unique index if not exists portfolio_walls_name_per_class
  on public.portfolio_walls (class_id, wall_name) where wall_name is not null;
create index if not exists portfolio_walls_class_idx on public.portfolio_walls (class_id);

-- Retired public link ids (rotated or stopped): never resolve, never reused.
create table if not exists public.portfolio_retired_links (
  link_id     text primary key check (link_id ~ '^[1-9A-HJ-NP-Za-km-z]{12}$'),
  student_id  uuid not null references public.students (id) on delete cascade,
  retired_at  timestamptz not null default now()
);

-- ── Versions: every send is a new version of a piece ─────────────────
create table if not exists public.portfolio_versions (
  id                   uuid primary key,
  student_id           uuid not null references public.students (id) on delete cascade,
  class_id             uuid not null references public.classes (id) on delete cascade,
  project_id           text not null,
  n                    integer not null check (n >= 1),
  caption              text not null check (char_length(caption) between 1 and 140),
  frozen               jsonb not null,
  frozen_sha           text not null check (frozen_sha ~ '^[0-9a-f]{64}$'),
  status               text not null check (status in ('with_teacher', 'sent_back', 'teacher_approved', 'published', 'superseded', 'taken_down')),
  return_note          text null check (char_length(return_note) <= 500),
  wall_note            text null check (char_length(wall_note) <= 140),
  take_down            jsonb null check (take_down is null or (take_down->>'reason' in ('personal_detail', 'not_finished', 'grown_up_asked', 'other'))),
  hidden_fields        text[] not null default '{}',
  sent_at              timestamptz not null,
  teacher_approved_at  timestamptz null,
  published_at         timestamptz null,
  parent_not_now_at    timestamptz null,
  unique (student_id, project_id, n),
  check (status <> 'sent_back' or return_note is not null),
  check (status not in ('teacher_approved', 'published') or teacher_approved_at is not null),
  check (status <> 'published' or published_at is not null)
);
-- Backstops for the engine's rules: at most one pending and one live per piece.
create unique index if not exists portfolio_versions_one_pending
  on public.portfolio_versions (student_id, project_id) where status in ('with_teacher', 'sent_back', 'teacher_approved');
create unique index if not exists portfolio_versions_one_live
  on public.portfolio_versions (student_id, project_id) where status = 'published';
-- The teacher's queue and the room summary.
create index if not exists portfolio_versions_class_status_idx
  on public.portfolio_versions (class_id, status, sent_at);

-- ── Pieces: one per child and offered lesson ─────────────────────────
create table if not exists public.portfolio_pieces (
  student_id          uuid not null references public.students (id) on delete cascade,
  project_id          text not null,
  role                text not null check (role in ('capstone', 'demo')),
  module_id           text not null,
  title               text not null check (char_length(title) between 1 and 32),
  hidden              boolean not null default false,
  -- Deferred: the commit writes a version and the piece that points at it in
  -- one transaction, in either order.
  live_version_id     uuid null references public.portfolio_versions (id) deferrable initially deferred,
  pending_version_id  uuid null references public.portfolio_versions (id) deferrable initially deferred,
  primary key (student_id, project_id)
);

-- ── Reports from the public page (PR-7 adds its rate limit) ──────────
create table if not exists public.portfolio_reports (
  id          uuid primary key,
  student_id  uuid not null references public.students (id) on delete cascade,
  project_id  text null,
  reason      text not null check (reason in ('personal_info', 'unkind', 'not_theirs', 'grown_up_stop', 'other')),
  note        text null check (char_length(note) <= 300),
  status      text not null check (status in ('open', 'restored', 'taken_down')),
  created_at  timestamptz not null default now()
);
create index if not exists portfolio_reports_open_idx on public.portfolio_reports (student_id) where status = 'open';

-- ── Deny-all to anon and authenticated (the API is service-role) ─────
alter table public.portfolio_walls          enable row level security;
alter table public.portfolio_retired_links  enable row level security;
alter table public.portfolio_versions       enable row level security;
alter table public.portfolio_pieces         enable row level security;
alter table public.portfolio_reports        enable row level security;

-- ── The one save: a child's changed rows, all or nothing ─────────────
-- p_expected_rev: the wall's rev when the API read the child's rows; 0 when the
-- child had no wall row yet. Refuses with SQLSTATE 40001 ('portfolio_conflict')
-- when another save landed in between; the API reloads and retries once.
-- A duplicate wall name in the class surfaces as 23505 on
-- portfolio_walls_name_per_class (the API maps it to name_taken_in_class).
create or replace function public.portfolio_commit(
  p_student_id    uuid,
  p_class_id      uuid,
  p_expected_rev  integer,
  p_wall          jsonb,
  p_pieces        jsonb,
  p_versions      jsonb,
  p_reports       jsonb,
  p_retired       jsonb
) returns integer
language plpgsql
set search_path = public
as $$
declare
  cur_rev  integer;
  new_rev  integer;
begin
  -- Every row must be this child's: a save never reaches another child.
  if exists (select 1 from jsonb_array_elements(coalesce(p_pieces, '[]')) e where (e->>'student_id')::uuid <> p_student_id)
     or exists (select 1 from jsonb_array_elements(coalesce(p_versions, '[]')) e where (e->>'student_id')::uuid <> p_student_id)
     or exists (select 1 from jsonb_array_elements(coalesce(p_reports, '[]')) e where (e->>'student_id')::uuid <> p_student_id)
     or (p_wall->>'student_id')::uuid <> p_student_id then
    raise exception 'portfolio_foreign_row' using errcode = '42501';
  end if;

  select rev into cur_rev from portfolio_walls where student_id = p_student_id for update;
  if not found then
    if p_expected_rev <> 0 then
      raise exception 'portfolio_conflict' using errcode = '40001';
    end if;
    insert into portfolio_walls (student_id, class_id, wall_name, look, link_id, parent_token_hash, favourite_project_id, rev)
    values (p_student_id, p_class_id, p_wall->>'wall_name', p_wall->'look', p_wall->>'link_id',
            p_wall->>'parent_token_hash', p_wall->>'favourite_project_id', 1);
    new_rev := 1;
  else
    if cur_rev <> p_expected_rev then
      raise exception 'portfolio_conflict' using errcode = '40001';
    end if;
    new_rev := cur_rev + 1;
    update portfolio_walls set
      wall_name = p_wall->>'wall_name', look = p_wall->'look', link_id = p_wall->>'link_id',
      parent_token_hash = p_wall->>'parent_token_hash', favourite_project_id = p_wall->>'favourite_project_id',
      rev = new_rev, updated_at = now()
    where student_id = p_student_id;
  end if;

  insert into portfolio_retired_links (link_id, student_id)
  select x, p_student_id from jsonb_array_elements_text(coalesce(p_retired, '[]')) x
  on conflict (link_id) do nothing;

  -- Versions. Unique indexes are checked row by row, so rows LEAVING the
  -- one-pending / one-live sets are written first, then the other changes,
  -- then the new versions.
  drop table if exists _v;
  create temp table _v on commit drop as
  select * from jsonb_to_recordset(coalesce(p_versions, '[]')) as x(
    id uuid, student_id uuid, class_id uuid, project_id text, n integer, caption text, frozen jsonb,
    frozen_sha text, status text, return_note text, wall_note text, take_down jsonb, hidden_fields text[],
    sent_at timestamptz, teacher_approved_at timestamptz, published_at timestamptz, parent_not_now_at timestamptz);

  update portfolio_versions v set
    status = x.status, return_note = x.return_note, wall_note = x.wall_note, take_down = x.take_down,
    hidden_fields = coalesce(x.hidden_fields, '{}'), teacher_approved_at = x.teacher_approved_at,
    published_at = x.published_at, parent_not_now_at = x.parent_not_now_at
  from _v x where v.id = x.id and v.student_id = p_student_id and x.status in ('superseded', 'taken_down');

  update portfolio_versions v set
    status = x.status, return_note = x.return_note, wall_note = x.wall_note, take_down = x.take_down,
    hidden_fields = coalesce(x.hidden_fields, '{}'), teacher_approved_at = x.teacher_approved_at,
    published_at = x.published_at, parent_not_now_at = x.parent_not_now_at
  from _v x where v.id = x.id and v.student_id = p_student_id and x.status not in ('superseded', 'taken_down');

  -- A version's identity (who, which piece, which bytes) never changes once
  -- written: only new ids are inserted here.
  insert into portfolio_versions (id, student_id, class_id, project_id, n, caption, frozen, frozen_sha, status,
    return_note, wall_note, take_down, hidden_fields, sent_at, teacher_approved_at, published_at, parent_not_now_at)
  select x.id, x.student_id, x.class_id, x.project_id, x.n, x.caption, x.frozen, x.frozen_sha, x.status,
    x.return_note, x.wall_note, x.take_down, coalesce(x.hidden_fields, '{}'), x.sent_at, x.teacher_approved_at,
    x.published_at, x.parent_not_now_at
  from _v x where not exists (select 1 from portfolio_versions v where v.id = x.id);

  insert into portfolio_pieces (student_id, project_id, role, module_id, title, hidden, live_version_id, pending_version_id)
  select x.student_id, x.project_id, x.role, x.module_id, x.title, x.hidden, x.live_version_id, x.pending_version_id
  from jsonb_to_recordset(coalesce(p_pieces, '[]')) as x(
    student_id uuid, project_id text, role text, module_id text, title text, hidden boolean,
    live_version_id uuid, pending_version_id uuid)
  on conflict (student_id, project_id) do update set
    hidden = excluded.hidden, live_version_id = excluded.live_version_id, pending_version_id = excluded.pending_version_id,
    title = excluded.title, module_id = excluded.module_id, role = excluded.role;

  insert into portfolio_reports (id, student_id, project_id, reason, note, status, created_at)
  select x.id, x.student_id, x.project_id, x.reason, x.note, x.status, x.created_at
  from jsonb_to_recordset(coalesce(p_reports, '[]')) as x(
    id uuid, student_id uuid, project_id text, reason text, note text, status text, created_at timestamptz)
  on conflict (id) do update set status = excluded.status;

  return new_rev;
end;
$$;

revoke all on function public.portfolio_commit(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb) from public;
revoke all on function public.portfolio_commit(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb) from anon, authenticated;
grant execute on function public.portfolio_commit(uuid, uuid, integer, jsonb, jsonb, jsonb, jsonb, jsonb) to service_role;

-- ── Frozen images (comic pages): a PRIVATE bucket, read only through the
--    API's permission-checked routes. Never public, never listed.
insert into storage.buckets (id, name, public)
values ('portfolio-frozen', 'portfolio-frozen', false)
on conflict (id) do nothing;

commit;
