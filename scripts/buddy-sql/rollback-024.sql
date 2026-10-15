-- ROLLBACK of migration 024 (by hand; a code rollback does NOT undo it).
-- One transaction: either all of it happens or none of it, so buddy_facts is
-- never left without a kind check. Refuses while any judgment/marking row
-- exists (narrowing the check would fail on them). Keeps a copy of every
-- teacher mark first (buddy_reviews_bak_024), because dropping the table
-- removes the status children see. Deploy code that does not read
-- buddy_reviews first, or children simply see no marks (the code treats a
-- missing table as "no marks yet").
\set ON_ERROR_STOP 1
begin;
set local lock_timeout = '5s';
do $$
declare n integer;
begin
  select count(*) into n from public.buddy_facts where kind in ('judgment', 'marking');
  if n > 0 then
    raise exception 'refusing: % judgment/marking rows exist; they would fail the narrowed check', n;
  end if;
end;
$$;
-- plain create: an older backup must never be silently kept in place of this one
create table public.buddy_reviews_bak_024 as table public.buddy_reviews;
alter table public.buddy_reviews_bak_024 enable row level security;
drop table if exists public.buddy_reviews;
alter table public.buddy_facts drop constraint if exists buddy_facts_kind_check;
alter table public.buddy_facts add constraint buddy_facts_kind_check
  check (kind in ('note', 'check', 'test-run', 'case', 'observation'));
commit;
