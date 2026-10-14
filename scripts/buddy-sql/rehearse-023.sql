-- STAGING ONLY. Rehearses migration 023's job body end to end on real
-- Supabase Postgres: seeds one card older than 30 days and one fresh card on
-- the Gate C fixture student, runs EXACTLY the scheduled command, and asserts
-- the old wording is tombstoned for retention while the fresh one is kept.
-- Raises (non-zero exit) on any failed assertion.
--   PGBIN=/opt/homebrew/opt/libpq/bin node scripts/buddy-sql/staging-gate.mjs file scripts/buddy-sql/rehearse-023.sql
\set ON_ERROR_STOP 1
do $$
declare
  v_student uuid := '5358372f-9992-4d40-8bde-9f2771dd7d93'; -- "M8 Gate C buddy test (delete me)"
  v_old uuid := gen_random_uuid();
  v_new uuid := gen_random_uuid();
  v_gen integer;
  v_swept integer;
  r record;
begin
  if not exists (select 1 from public.students s join public.classes c on c.id = s.class_id
                  where s.id = v_student and c.name like 'M8 Gate C buddy test%') then
    raise exception 'fixture student missing: refusing to touch any other student';
  end if;
  select coalesce((select generation from public.buddy_owners where student_id = v_student), 0) into v_gen;
  perform public.buddy_save_card(v_student, v_old, null, v_gen, 'rehearse-023-old-' || v_old,
    '{"name":"Pip"}'::jsonb, '{"job":"retention rehearsal OLD","rules":{}}'::jsonb, now() - interval '31 days');
  select generation into v_gen from public.buddy_owners where student_id = v_student;
  perform public.buddy_save_card(v_student, v_new, null, v_gen, 'rehearse-023-new-' || v_new,
    '{"name":"Pip"}'::jsonb, '{"job":"retention rehearsal NEW","rules":{}}'::jsonb, now());

  -- the scheduled job's exact body
  select public.buddy_expire_text(now() - interval '30 days', now()) into v_swept;
  raise notice 'swept owners: %', v_swept;

  select wording, fingerprint, text_removed_at into r from public.buddy_cards where id = v_old;
  if r.wording is not null or r.fingerprint <> 'removed:' || v_old::text or r.text_removed_at is null then
    raise exception 'old card NOT expired: %', row_to_json(r);
  end if;
  if not exists (select 1 from public.buddy_tombstones where student_id = v_student and target_kind = 'card'
                   and target_id = v_old and reason = 'retention') then
    raise exception 'no retention tombstone for the old card';
  end if;
  select wording, text_removed_at into r from public.buddy_cards where id = v_new;
  if r.wording is null or r.text_removed_at is not null then
    raise exception 'fresh card was wrongly expired';
  end if;
  raise notice 'PASS: old card tombstoned for retention, fresh card kept (old %, new %)', v_old, v_new;
end;
$$;
