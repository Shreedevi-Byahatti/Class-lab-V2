-- ════════════════════════════════════════════════════════════════════
-- ClassLab migration 006a — bulletproof bones (ADDITIVE ONLY).
--
-- This file adds the new tables + columns we need for: multi-tenancy
-- (orgs), first-class projects, audit log, idempotent writes,
-- optimistic concurrency, hashed student tokens, soft delete, and the
-- K-grade bug fix. It does NOT change behaviour, drop columns, or
-- tighten constraints — that all happens in 006c after the 006b
-- backfill has soaked.
--
-- Idempotent (safe to re-run). Run BEFORE 006b.
-- ════════════════════════════════════════════════════════════════════

-- pgcrypto: needed for digest() (sha256 of student tokens in 006b).
-- Supabase has this enabled by default but the create is a no-op on
-- existing extensions, so it's safe to include for self-hosted setups.
create extension if not exists pgcrypto;

-- ── (1) Organizations + memberships ─────────────────────────────────
-- Every teacher gets a 1-person personal org at first sight. Multi-org
-- shapes (one teacher in multiple districts) are a future column add,
-- not a rewrite. owner_user_id is denormalised for fast lookup; the
-- canonical source is org_memberships.
create table if not exists public.organizations (
  id             uuid primary key default gen_random_uuid(),
  name           text not null,
  owner_user_id  uuid not null references auth.users (id) on delete cascade,
  created_at     timestamptz not null default now(),
  deleted_at     timestamptz null,
  deleted_by     uuid null references auth.users (id) on delete set null
);
create index if not exists organizations_owner_idx on public.organizations (owner_user_id);

create table if not exists public.org_memberships (
  org_id      uuid not null references public.organizations (id) on delete cascade,
  user_id     uuid not null references auth.users (id) on delete cascade,
  role        text not null check (role in ('owner', 'admin', 'teacher')),
  created_at  timestamptz not null default now(),
  deleted_at  timestamptz null,
  primary key (org_id, user_id)
);
create index if not exists org_memberships_user_idx on public.org_memberships (user_id);

alter table public.organizations  enable row level security;
alter table public.org_memberships enable row level security;

drop policy if exists org_owner_read on public.organizations;
create policy org_owner_read on public.organizations
  for select using (owner_user_id = auth.uid());

drop policy if exists membership_self_read on public.org_memberships;
create policy membership_self_read on public.org_memberships
  for select using (user_id = auth.uid());

-- ── (2) Projects as first-class rows ────────────────────────────────
-- Catches the next slug rename automatically; the magic-string today
-- means every cross-table reference can silently drift.
create table if not exists public.projects (
  id          text primary key,
  name        text not null,
  status      text not null default 'published'
              check (status in ('draft', 'published', 'archived')),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

alter table public.projects enable row level security;
drop policy if exists projects_read_all on public.projects;
create policy projects_read_all on public.projects for select using (true);

-- ── (3) Audit log (PII-touching writes only — not reads) ────────────
create table if not exists public.audit_events (
  id            bigint generated always as identity primary key,
  actor_user_id uuid null,                    -- null for student/system actors
  action        text not null,                 -- 'progress.upsert', 'state.upsert', etc.
  resource_type text not null,                 -- 'student_progress', 'project_states', ...
  resource_id   text not null,
  before        jsonb null,                    -- previous row (or summary)
  after         jsonb null,                    -- new row (or summary)
  request_id    text null,                     -- correlate with server logs
  at            timestamptz not null default now()
);
create index if not exists audit_events_resource_idx
  on public.audit_events (resource_type, resource_id, at desc);
create index if not exists audit_events_actor_idx
  on public.audit_events (actor_user_id, at desc);

alter table public.audit_events enable row level security;
-- Service-role only — no client read policy intentionally.

-- ── (4) Idempotency keys (autosave dedupe) ──────────────────────────
-- Used by the two routes that autosave every 500ms: PUT /api/state/:projectId
-- and PUT /api/rooms/:id/me/progress. Body is the captured JSON response.
create table if not exists public.idempotency_keys (
  key         text primary key,
  user_id     uuid null,
  response    jsonb not null,
  status_code int not null default 200,
  expires_at  timestamptz not null default (now() + interval '24 hours')
);
create index if not exists idempotency_keys_expires_idx on public.idempotency_keys (expires_at);

alter table public.idempotency_keys enable row level security;

-- ── (5) Optimistic concurrency columns ──────────────────────────────
-- Added now; enforcement is opt-in via If-Match header in a future client
-- release. Existing clients that don't send the header keep working.
alter table public.project_states         add column if not exists version int not null default 0;
alter table public.student_progress       add column if not exists version int not null default 0;
alter table public.room_teacher_progress  add column if not exists version int not null default 0;

-- ── (6) Hashed student tokens (replaces plaintext in 006c) ──────────
-- We store sha256(token) so a DB leak doesn't leak every student's
-- permanent login. token_prefix is the first 6 chars of the plaintext
-- for support tooling ("is this the right token?") without exposing it.
alter table public.students
  add column if not exists token_hash   text,
  add column if not exists token_prefix text,
  add column if not exists token_expires_at timestamptz null;

create index if not exists students_token_hash_idx on public.students (token_hash);

-- ── (7) Soft delete + status + last_active_at ───────────────────────
alter table public.classes
  add column if not exists deleted_at  timestamptz null,
  add column if not exists deleted_by  uuid null references auth.users (id) on delete set null;

alter table public.students
  add column if not exists deleted_at  timestamptz null,
  add column if not exists deleted_by  uuid null references auth.users (id) on delete set null;

alter table public.user_profiles
  add column if not exists status          text not null default 'active'
                          check (status in ('active','suspended','deleted')),
  add column if not exists last_active_at  timestamptz null,
  add column if not exists deleted_at      timestamptz null,
  add column if not exists deleted_by      uuid null references auth.users (id) on delete set null;

-- Add an organization_id pointer on classes for the future scoped queries.
-- Backfilled in 006b; not yet FK-enforced.
alter table public.classes
  add column if not exists organization_id uuid null references public.organizations (id) on delete set null;
create index if not exists classes_org_idx on public.classes (organization_id);

-- ── (8) Grade CHECK: 1..12 → 0..12 (lets Kindergarten through) ──────
-- The inline constraint from 002_rooms.sql is named students_grade_check.
-- Drop-and-recreate. Idempotent because of IF EXISTS.
alter table public.students drop constraint if exists students_grade_check;
alter table public.students add  constraint students_grade_check
  check (grade is null or (grade between 0 and 12));

-- ── (9) Schema reload nudge for PostgREST ───────────────────────────
notify pgrst, 'reload schema';
