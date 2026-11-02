-- Assertions for NNN_portfolio.sql, run by scripts/portfolio-migration-dryrun.sh
-- against a throwaway local Postgres (never staging or production). Each block
-- raises on failure; the script stops at the first error (ON_ERROR_STOP).

\set ON_ERROR_STOP on
set role service_role;

-- Fixtures: one class, two children (the stub tables from the dry-run preamble).
insert into public.classes (id) values ('00000000-0000-4000-8000-0000000000c1');
insert into public.students (id, class_id) values
  ('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1'),
  ('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000c1');

create or replace function pg_temp.wall(sid text, name text, link text) returns jsonb language sql as $$
  select jsonb_build_object('student_id', sid, 'wall_name', name, 'look', null, 'link_id', link,
    'parent_token_hash', null, 'favourite_project_id', null)
$$;
create or replace function pg_temp.ver(id text, sid text, n int, status text, sha text) returns jsonb language sql as $$
  select jsonb_build_object('id', id, 'student_id', sid, 'class_id', '00000000-0000-4000-8000-0000000000c1',
    'project_id', 'robo-junior', 'n', n, 'caption', 'I fixed the rocket', 'frozen', '{"kind":"maze-run"}'::jsonb,
    'frozen_sha', sha, 'status', status, 'return_note', null, 'wall_note', null, 'take_down', null, 'hidden_fields', '{}'::text[],
    'sent_at', now(),
    'teacher_approved_at', case when status in ('teacher_approved', 'published') then now() end,
    'published_at', case when status = 'published' then now() end, 'parent_not_now_at', null)
$$;
create or replace function pg_temp.piece(sid text, live text, pending text) returns jsonb language sql as $$
  select jsonb_build_object('student_id', sid, 'project_id', 'robo-junior', 'role', 'demo', 'module_id', 'coding-taster',
    'title', 'Robo''s Rocket', 'hidden', false, 'live_version_id', live, 'pending_version_id', pending)
$$;

-- 1. A child's first save creates the wall at rev 1; a second save that read
--    "no wall" is refused (another save landed first).
do $$
declare r int;
begin
  r := public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 0,
        pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'), '[]', '[]', '[]', '[]');
  assert r = 1, 'first save: rev 1';
  begin
    perform public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 0,
      pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'), '[]', '[]', '[]', '[]');
    raise exception 'TEST FAILED: a stale save was accepted';
  exception when serialization_failure then null; -- 40001, as the API expects
  end;
  raise notice 'ok 1: first save at rev 1; a stale save is refused (40001)';
end $$;

-- 2. Send: a pending version and the piece pointing at it, in one save (the
--    deferred foreign key allows either order). rev moves 1 -> 2.
do $$
declare r int;
begin
  r := public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 1,
        pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'),
        jsonb_build_array(pg_temp.piece('00000000-0000-4000-8000-0000000000a1', null, '00000000-0000-4000-8000-000000000101')),
        jsonb_build_array(pg_temp.ver('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000000a1', 1, 'with_teacher', repeat('a', 64))),
        '[]', '[]');
  assert r = 2, 'send: rev 2';
  assert (select pending_version_id from public.portfolio_pieces where student_id = '00000000-0000-4000-8000-0000000000a1') = '00000000-0000-4000-8000-000000000101';
  raise notice 'ok 2: send saves the version and the piece together';
end $$;

-- 3. Backstop: a second pending version for the same piece is refused even if
--    the engine ever tried it.
do $$
begin
  perform public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 2,
    pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'), '[]',
    jsonb_build_array(pg_temp.ver('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000000a1', 2, 'with_teacher', repeat('b', 64))),
    '[]', '[]');
  raise exception 'TEST FAILED: two pending versions were accepted';
exception when unique_violation then
  raise notice 'ok 3: one pending version per piece (23505)';
end $$;

-- 4. Teacher approves, parent approves: v1 published. Then v2 is approved and
--    published while v1 is superseded IN THE SAME SAVE (the row order the
--    function enforces keeps one-live intact).
do $$
declare r int;
begin
  r := public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 2,
        pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'),
        jsonb_build_array(pg_temp.piece('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000101', null)),
        jsonb_build_array(pg_temp.ver('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000000a1', 1, 'published', repeat('a', 64))),
        '[]', '[]');
  r := public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', r,
        pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'),
        jsonb_build_array(pg_temp.piece('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-000000000102')),
        jsonb_build_array(pg_temp.ver('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000000a1', 2, 'teacher_approved', repeat('b', 64))),
        '[]', '[]');
  r := public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', r,
        pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'),
        jsonb_build_array(pg_temp.piece('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-000000000102', null)),
        jsonb_build_array(
          pg_temp.ver('00000000-0000-4000-8000-000000000102', '00000000-0000-4000-8000-0000000000a1', 2, 'published', repeat('b', 64)),
          pg_temp.ver('00000000-0000-4000-8000-000000000101', '00000000-0000-4000-8000-0000000000a1', 1, 'superseded', repeat('a', 64))),
        '[]', '[]');
  assert (select count(*) from public.portfolio_versions where status = 'published') = 1, 'exactly one live version';
  assert (select status from public.portfolio_versions where id = '00000000-0000-4000-8000-000000000101') = 'superseded';
  raise notice 'ok 4: the new version goes live and the old one is superseded in one save';
end $$;

-- 5. Wall names are unique per class.
do $$
begin
  perform public.portfolio_commit('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000c1', 0,
    pg_temp.wall('00000000-0000-4000-8000-0000000000b2', 'Brave Otter', 'ZyXwVuTsRq98'), '[]', '[]', '[]', '[]');
  raise exception 'TEST FAILED: a duplicate wall name in the class was accepted';
exception when unique_violation then
  raise notice 'ok 5: a wall name is unique in its class (23505)';
end $$;

-- 6. A save never reaches another child's rows.
do $$
begin
  perform public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 99,
    pg_temp.wall('00000000-0000-4000-8000-0000000000a1', 'Brave Otter', 'AbCdEfGh1234'),
    jsonb_build_array(pg_temp.piece('00000000-0000-4000-8000-0000000000b2', null, null)), '[]', '[]', '[]');
  raise exception 'TEST FAILED: a row of another child was accepted';
exception when insufficient_privilege then
  raise notice 'ok 6: rows of another child are refused (42501)';
end $$;

-- 7. Bad data is refused by the backstop checks (a link id that isn't base58).
do $$
begin
  perform public.portfolio_commit('00000000-0000-4000-8000-0000000000b2', '00000000-0000-4000-8000-0000000000c1', 0,
    pg_temp.wall('00000000-0000-4000-8000-0000000000b2', 'Calm Walrus', 'not-a-link!!'), '[]', '[]', '[]', '[]');
  raise exception 'TEST FAILED: a malformed link id was accepted';
exception when check_violation then
  raise notice 'ok 7: a malformed link id is refused';
end $$;

reset role;

-- 8. anon cannot call the save (PostgREST /rpc would otherwise expose it) and
--    reads nothing (RLS on, no policy), even with Supabase's default grants.
grant usage on schema public to anon;
grant select on all tables in schema public to anon;
set role anon;
do $$
begin
  assert (select count(*) from public.portfolio_walls) = 0, 'anon sees no walls';
  assert (select count(*) from public.portfolio_versions) = 0, 'anon sees no versions';
  begin
    perform public.portfolio_commit('00000000-0000-4000-8000-0000000000a1', '00000000-0000-4000-8000-0000000000c1', 0,
      '{}'::jsonb, '[]', '[]', '[]', '[]');
    raise exception 'TEST FAILED: anon could execute portfolio_commit';
  exception when insufficient_privilege then null;
  end;
  raise notice 'ok 8: anon reads nothing and cannot execute the save';
end $$;
reset role;

select 'ALL PORTFOLIO MIGRATION TESTS PASSED' as result;
