-- STAGING ONLY. Rehearses migration 024 on real Supabase Postgres, inside
-- ONE transaction that is ROLLED BACK at the end, so staging is left exactly
-- as it was: the throwaway student, its facts and marks, and the 30-day sweep's
-- effect on every other staging student are all undone.
-- Proves, through the real 022 functions:
--   * the new kinds (judgment, marking) insert; an unknown kind is refused;
--   * a mark is set, replaced (newest wins, first time kept) and is unique per
--     fact; an invalid mark and a mark on a missing fact are refused;
--   * the 30-day sweep (023's exact body) removes a BACK-DATED MARKED check's
--     text and keeps the fact and its mark; a teacher's deletion does the same;
--   * a hard student delete cascades facts AND marks away.
-- Raises (non-zero exit, and the rollback happens anyway) on any failure.
--   PGBIN=/opt/homebrew/opt/libpq/bin node scripts/buddy-sql/staging-gate.mjs file scripts/buddy-sql/rehearse-024.sql
\set ON_ERROR_STOP 1
begin;
do $$
declare
  v_class uuid;
  v_teacher uuid;
  v_student uuid := gen_random_uuid();
  v_judgment uuid := gen_random_uuid();
  v_marking uuid := gen_random_uuid();
  v_old_check uuid := gen_random_uuid();
  v_check uuid := gen_random_uuid();
  v_res jsonb;
  r record;
  v_first timestamptz;
  -- the shape the API stores for a check (schema.ts + service.ts adds review/status)
  v_check_data jsonb := '{"turnId":"00000000-0000-4000-8000-000000000000","verdict":"supported","sentenceIds":["S2"],"reasonId":"says-same","review":"teacher","status":"submitted"}';
begin
  -- the Gate C fixture class, found by name: staging-routes.mjs re-creates it each run
  select c.id, c.teacher_id into v_class, v_teacher
    from public.classes c where c.name = 'M8 Gate C buddy test (delete me)' order by c.created_at desc limit 1;
  if v_class is null then raise exception 'fixture class missing: refusing to touch any other class'; end if;
  insert into public.students (id, class_id, name, token)
    values (v_student, v_class, 'rehearse-024 throwaway (delete me)', 'rehearse-024-' || v_student);

  -- 1. the new kinds through the real write function, plus two checks
  v_res := public.buddy_insert_fact(v_student, v_judgment, 'judgment', null, null,
    '{"criterion":"one-question","verdict":"met","quoteIndex":1,"cardRevision":2}'::jsonb,
    '{"quote":"What do you think root hairs do?"}'::jsonb, 0, false, now());
  if v_res->>'status' <> 'inserted' then raise exception 'judgment not inserted: %', v_res; end if;
  v_res := public.buddy_insert_fact(v_student, v_marking, 'marking', null, null,
    '{"kind":"covered","marks":{"0":"nudge","1":"notes"},"cardRevision":2}'::jsonb, null, 0, false, now());
  if v_res->>'status' <> 'inserted' then raise exception 'marking not inserted: %', v_res; end if;
  v_res := public.buddy_insert_fact(v_student, v_old_check, 'check', null, null, v_check_data,
    '{"claim":"Roots take in water."}'::jsonb, 0, false, now() - interval '31 days');
  if v_res->>'status' <> 'inserted' then raise exception 'old check not inserted: %', v_res; end if;
  v_res := public.buddy_insert_fact(v_student, v_check, 'check', null, null, v_check_data,
    '{"claim":"Root hairs help.","reason":"It says the same."}'::jsonb, 0, false, now());
  if v_res->>'status' <> 'inserted' then raise exception 'check not inserted: %', v_res; end if;

  -- 2. an unknown kind is still refused
  begin
    perform public.buddy_insert_fact(v_student, gen_random_uuid(), 'grade', null, null, '{}'::jsonb, null, 0, false, now());
    raise exception 'an unknown kind was ACCEPTED';
  exception when check_violation then raise notice 'ok: unknown kind refused';
  end;

  -- 3. marks: the API's upsert shape (created_at left out, so it is kept)
  insert into public.buddy_reviews (fact_id, teacher_id, mark) values (v_old_check, v_teacher, 'looks-right');
  insert into public.buddy_reviews (fact_id, teacher_id, mark) values (v_check, v_teacher, 'lets-talk');
  select created_at into v_first from public.buddy_reviews where fact_id = v_check;
  -- clock_timestamp(): this rehearsal is one transaction, where now() never moves
  insert into public.buddy_reviews (fact_id, teacher_id, mark, updated_at) values (v_check, v_teacher, 'looks-right', clock_timestamp())
    on conflict (fact_id) do update set mark = excluded.mark, teacher_id = excluded.teacher_id, updated_at = excluded.updated_at;
  select * into r from public.buddy_reviews where fact_id = v_check;
  if r.mark <> 'looks-right' or r.created_at <> v_first or r.updated_at <= r.created_at then
    raise exception 'mark not replaced as designed: %', row_to_json(r);
  end if;
  if (select count(*) from public.buddy_reviews where fact_id = v_check) <> 1 then raise exception 'more than one mark per fact'; end if;
  begin
    insert into public.buddy_reviews (fact_id, teacher_id, mark) values (v_judgment, v_teacher, 'A+');
    raise exception 'an invalid mark was ACCEPTED';
  exception when check_violation then raise notice 'ok: invalid mark refused';
  end;
  begin
    insert into public.buddy_reviews (fact_id, teacher_id, mark) values (gen_random_uuid(), v_teacher, 'looks-right');
    raise exception 'a mark on a missing fact was ACCEPTED';
  exception when foreign_key_violation then raise notice 'ok: mark on a missing fact refused';
  end;

  -- 4. the 30-day sweep: the back-dated MARKED check loses its text, keeps the fact and the mark
  perform public.buddy_expire_text(now() - interval '30 days', now());
  select text, text_removed_at, data into r from public.buddy_facts where id = v_old_check;
  if r.text is not null or r.text_removed_at is null then raise exception 'old check text NOT expired: %', row_to_json(r); end if;
  if r.data->>'verdict' <> 'supported' or r.data->'sentenceIds' <> '["S2"]'::jsonb then raise exception 'the verdict/evidence were not kept: %', r.data; end if;
  if not exists (select 1 from public.buddy_reviews where fact_id = v_old_check and mark = 'looks-right') then
    raise exception 'the mark did NOT survive the 30-day sweep';
  end if;
  select text into r from public.buddy_facts where id = v_check;
  if r.text is null then raise exception 'the fresh check was wrongly swept'; end if;
  --    a teacher's deletion: same
  perform public.buddy_delete_text(v_student, 'fact', v_check, 'teacher', now());
  select text, text_removed_at into r from public.buddy_facts where id = v_check;
  if r.text is not null or r.text_removed_at is null then raise exception 'teacher deletion did not remove the check text: %', row_to_json(r); end if;
  if not exists (select 1 from public.buddy_reviews where fact_id = v_check and mark = 'looks-right') then
    raise exception 'the mark did NOT survive the teacher deletion';
  end if;
  if (select count(*) from public.buddy_facts where student_id = v_student) <> 4 then raise exception 'a fact row was deleted by text removal'; end if;
  raise notice 'ok: sweep and teacher deletion removed text, kept facts, verdicts and marks';

  -- 5. a hard student delete cascades facts and marks away
  delete from public.students where id = v_student;
  if exists (select 1 from public.buddy_facts where student_id = v_student) then raise exception 'facts survived the student delete'; end if;
  if exists (select 1 from public.buddy_reviews where fact_id in (v_old_check, v_check)) then raise exception 'marks survived the student delete'; end if;
  raise notice 'PASS: 024 rehearsed (kinds, refusals, mark replace, sweep, teacher deletion, cascade)';
end;
$$;
rollback;
select 'after rollback, throwaway students left: ' || count(*) from public.students where name like 'rehearse-024%';
