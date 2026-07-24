-- ════════════════════════════════════════════════════════════════════
-- 014 — post_reads (What's New bulletin: read + acknowledgement tracking)
--
-- WHY: the teacher-facing "What's New" bulletin needs a server-side record
-- of who OPENED each release, who ACKNOWLEDGED it ("I've read this"), and
-- who clicked through to OPEN THE LESSON. Until now that lived only in each
-- teacher's browser localStorage, so admins had zero visibility across the
-- 1-2K teachers. This table is the source of truth behind that funnel.
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • Brand-new table; nothing else reads or writes it yet.
--   • The API write path (POST /api/whats-new/track) starts populating it
--     AFTER this is applied + deployed (api/_routes/whatsnew.routes.ts).
--   • Apply this migration BEFORE (or with) deploying that code. If the code
--     ships first, the endpoint's writes fail and the client swallows them
--     (fire-and-forget) — the bulletin still works, tracking is just a no-op
--     until the table exists. No user-facing breakage either ordering.
--
-- ROLLBACK:  drop table if exists public.post_reads;
--   Loses only tracking rows; nothing else references this table.
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- ════════════════════════════════════════════════════════════════════

-- One row per (teacher, bulletin post). first_opened_at is stamped once by
-- the column default and never overwritten; the two milestone columns are
-- stamped when the teacher acknowledges / opens the lesson.
create table if not exists public.post_reads (
  teacher_id       uuid not null references public.teachers (id) on delete cascade,
  post_slug        text not null,
  first_opened_at  timestamptz not null default now(),
  acked_at         timestamptz,
  opened_lesson_at timestamptz,
  primary key (teacher_id, post_slug)
);

-- The admin rollup ("per post: opened / acknowledged / opened-lesson counts")
-- groups by post_slug across all teachers, so index it.
create index if not exists post_reads_slug_idx on public.post_reads (post_slug);

-- RLS: mirror the teacher-isolation pattern (001_classroom.sql). The API uses
-- the service-role key (which bypasses RLS) and filters by teacher_id on every
-- query, so this policy is defense-in-depth for any future anon/authed-key
-- access — a teacher can only ever see or write her own rows.
alter table public.post_reads enable row level security;

drop policy if exists post_reads_own on public.post_reads;
create policy post_reads_own on public.post_reads
  for all
  using (teacher_id = auth.uid())
  with check (teacher_id = auth.uid());

-- ── Admin rollup (run in the SQL editor; no dashboard UI yet) ──────────
--   select post_slug,
--          count(*)                       as opened,
--          count(acked_at)                as acknowledged,
--          count(opened_lesson_at)        as opened_lesson
--   from public.post_reads
--   group by post_slug
--   order by opened desc;
--
--   -- Who on a given post hasn't acknowledged yet:
--   select t.email, pr.first_opened_at
--   from public.post_reads pr
--   join public.teachers t on t.id = pr.teacher_id
--   where pr.post_slug = 'world-cup-shootout' and pr.acked_at is null;
