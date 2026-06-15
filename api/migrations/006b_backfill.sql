-- ════════════════════════════════════════════════════════════════════
-- ClassLab migration 006b — backfill (idempotent, restartable).
--
-- Populates the new tables/columns added in 006a from existing data.
-- Zero behaviour change. Safe to re-run. Run AFTER 006a.
--
-- After this finishes:
--   • every existing teacher has a 1-person personal organization
--   • every distinct project_id reference has a projects row
--   • every existing student token has a token_hash + token_prefix
--   • user_profiles.last_active_at is populated for active teachers
-- ════════════════════════════════════════════════════════════════════

-- ── (1) Personal organizations + owner memberships for every teacher ─
-- Skip rows where the teacher already has a personal org. The marker is
-- a single membership row with role='owner' — that's the invariant we
-- backfill toward.
insert into public.organizations (id, name, owner_user_id, created_at)
select gen_random_uuid(),
       coalesce(nullif(t.display_name, ''), split_part(t.email, '@', 1)) || ' (personal)',
       t.id,
       t.created_at
from public.teachers t
where not exists (
  select 1
  from public.org_memberships m
  join public.organizations  o on o.id = m.org_id
  where m.user_id = t.id
    and m.role    = 'owner'
    and o.owner_user_id = t.id
);

insert into public.org_memberships (org_id, user_id, role, created_at)
select o.id, o.owner_user_id, 'owner', o.created_at
from public.organizations o
where not exists (
  select 1 from public.org_memberships m
  where m.org_id  = o.id
    and m.user_id = o.owner_user_id
);

-- ── (2) Backfill classes.organization_id from the teacher's personal org.
update public.classes c
set    organization_id = o.id
from   public.organizations o
where  c.teacher_id = o.owner_user_id
  and  c.organization_id is null;

-- ── (3) Seed projects from every referenced project_id, anywhere.
-- We union from all four tables so nothing slips through.
insert into public.projects (id, name, status)
select distinct project_id,
       project_id,
       'published'
from (
  select project_id from public.classes               where project_id is not null
  union
  select project_id from public.student_progress      where project_id is not null
  union
  select project_id from public.room_teacher_progress where project_id is not null
  union
  select project_id from public.project_states        where project_id is not null
) as src
on conflict (id) do nothing;

-- ── (4) Backfill students.token_hash + token_prefix from plaintext.
-- We compute sha256(token) here so the server can switch to the
-- hash-only lookup path. We KEEP the plaintext column until 006c so
-- the dual-read server transition is safe.
update public.students
set    token_hash   = encode(digest(token, 'sha256'), 'hex'),
       token_prefix = left(token, 6)
where  token is not null
  and  (token_hash is null or token_prefix is null);

-- Sanity check: every active student should now have a hash.
-- (Reports rows missing a hash — should be 0.)
do $$
declare
  missing int;
begin
  select count(*) into missing
  from   public.students
  where  token is not null and token_hash is null;
  if missing > 0 then
    raise warning '006b: % students still missing token_hash — investigate before 006c', missing;
  end if;
end $$;

-- ── (5) Backfill user_profiles.last_active_at from the latest write
-- we can attribute to each teacher. Conservative: only sets if null.
update public.user_profiles up
set    last_active_at = coalesce(s.latest, up.last_active_at)
from (
  select coalesce(ps.user_id, t.id) as user_id,
         greatest(
           max(ps.started_at),
           max(rtp.updated_at)
         ) as latest
  from   public.teachers t
  left join public.project_states         ps  on ps.user_id    = t.id
  left join public.room_teacher_progress  rtp on rtp.teacher_id = t.id
  group by coalesce(ps.user_id, t.id)
) s
where  up.id = s.user_id
  and  up.last_active_at is null;

-- ── (6) Tell PostgREST to pick up the new columns.
notify pgrst, 'reload schema';
