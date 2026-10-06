-- ════════════════════════════════════════════════════════════════════
-- 021 — student credits, kept on the server
--
-- WHY: a student's credits lived only in their browser (the zustand store,
-- persisted to localStorage). The server never read them, so credits added
-- "from the backend" had nowhere to land, a second device or a cleared
-- browser showed a different balance, and nothing recorded what was spent.
-- Parents buy credits (added by scripts/credits.mjs for now, a recharge
-- screen later), so the balance has to be the server's number.
--
-- SHAPE: one append-only ledger. A student's balance is SUM(delta).
--   + delta = credits added (the starting grant, an admin grant, a refund)
--   - delta = credits spent (a lesson unlock, a picture, a chat reply, ...)
-- Nothing is ever updated or deleted; a mistake is corrected with a new row.
--
-- CONCURRENCY + RETRIES: every write goes through student_credit_apply(),
-- which takes a per-student transaction lock, so two spends at the same
-- moment cannot both pass the balance check. A row may carry an idempotency
-- `key` (unique per student): applying the same key twice is a no-op that
-- reports 'duplicate', so a retried request is never charged twice and a
-- lesson is never charged twice for its unlock, on any device.
--
-- SECURITY: service-role only. RLS on with no policies (the 020 pattern);
-- the function is not executable by anon/authenticated.
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • One new table, one new function. Nothing existing changes.
--   • Safe to apply BEFORE the code deploys (nothing reads it yet), and the
--     code falls back to today's browser wallet if the table is absent.
--
-- ROLLBACK:
--   drop function if exists public.student_credit_apply(uuid, integer, text, text, text, text);
--   drop table if exists public.student_credit_ledger;
--   (Loses the server balances and their history; the app falls back to
--   the browser wallet. Export the table first if any credits were granted.)
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- STAGING FIRST.
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.student_credit_ledger (
  id          bigint generated always as identity primary key,
  -- NO foreign key, on purpose: students are hard-deleted by cascade when a
  -- teacher or room goes (001_classroom.sql), and parent-paid credit history
  -- must survive that. `on delete restrict` would instead break room deletion.
  student_id  uuid not null,
  delta       integer not null check (delta <> 0),
  -- what it was for: 'starter', 'grant', 'refund', or a credit op such as
  -- 'project-unlock' / 'image-basic' / 'ai-chat'
  op          text not null,
  reason      text null,
  -- idempotency key, unique per student (null = no dedupe)
  key         text null,
  -- 'student' for app spends, 'system' for the starting grant, or the name
  -- given to scripts/credits.mjs for a grant
  created_by  text not null,
  created_at  timestamptz not null default now()
);

create unique index if not exists uq_student_credit_ledger_key
  on public.student_credit_ledger (student_id, key)
  where key is not null;

create index if not exists idx_student_credit_ledger_student
  on public.student_credit_ledger (student_id);

alter table public.student_credit_ledger enable row level security;

-- The ONLY write path. Returns the outcome and the balance after it:
--   'applied'      the row was written
--   'duplicate'    a row with this key already exists; nothing written
--   'insufficient' a spend larger than the balance; nothing written
create or replace function public.student_credit_apply(
  p_student uuid,
  p_delta   integer,
  p_op      text,
  p_reason  text,
  p_key     text,
  p_by      text
)
returns table (status text, balance integer)
language plpgsql
security definer
-- empty: every name below is schema-qualified (pg_catalog is always searched)
set search_path = ''
as $$
declare
  v_balance integer;
begin
  -- one writer per student at a time, released when this transaction ends
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('student_credits:' || p_student::text, 0));

  select coalesce(sum(l.delta), 0)::integer into v_balance
    from public.student_credit_ledger l
   where l.student_id = p_student;

  if p_key is not null and exists (
    select 1 from public.student_credit_ledger l
     where l.student_id = p_student and l.key = p_key
  ) then
    return query select 'duplicate'::text, v_balance;
    return;
  end if;

  if p_delta < 0 and v_balance + p_delta < 0 then
    return query select 'insufficient'::text, v_balance;
    return;
  end if;

  insert into public.student_credit_ledger (student_id, delta, op, reason, key, created_by)
  values (p_student, p_delta, p_op, p_reason, p_key, p_by);

  return query select 'applied'::text, v_balance + p_delta;
end;
$$;

revoke all on function public.student_credit_apply(uuid, integer, text, text, text, text) from public, anon, authenticated;
grant execute on function public.student_credit_apply(uuid, integer, text, text, text, text) to service_role;
