-- Migration 022 behaviour rehearsal. LOCAL THROWAWAY DATABASE ONLY: it
-- creates stub classes/students and writes test rows. Never staging or prod.
-- Run by scripts/buddy-sql/run-rehearsal.sh after applying 022.
\set ON_ERROR_STOP on
do $$ begin
  if current_database() <> 'buddy_rehearsal' then raise exception 'refusing: run only on the local buddy_rehearsal database'; end if;
end $$;

create or replace function pg_temp.ok(cond boolean, msg text) returns void language plpgsql as $$
begin
  if cond is not true then raise exception 'FAIL: %', msg; end if;
  raise notice 'PASS: %', msg;
end $$;

-- fixtures
insert into public.classes values ('c0000000-0000-4000-8000-000000000001', 'a0000000-0000-4000-8000-000000000001'),
                                  ('c0000000-0000-4000-8000-000000000002', 'a0000000-0000-4000-8000-000000000002');
insert into public.students values ('50000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001'),
                                   ('50000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001'),
                                   ('50000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002');

do $$
declare
  s1 uuid := '50000000-0000-4000-8000-000000000001'; s2 uuid := '50000000-0000-4000-8000-000000000002';
  c1 uuid := 'c0000000-0000-4000-8000-000000000001';
  cardA uuid := 'ca000000-0000-4000-8000-00000000000a'; cardB uuid := 'cb000000-0000-4000-8000-00000000000b';
  cardC uuid := 'cc000000-0000-4000-8000-00000000000c'; cardD uuid := 'cd000000-0000-4000-8000-00000000000d';
  conv uuid := 'f0000000-0000-4000-8000-000000000001'; a1 uuid := 'aa000000-0000-4000-8000-000000000001';
  a2 uuid := 'aa000000-0000-4000-8000-000000000002'; a3 uuid := 'aa000000-0000-4000-8000-000000000003';
  lt uuid := 'e0000000-0000-4000-8000-000000000001'; bt uuid := 'e0000000-0000-4000-8000-000000000002';
  t0 timestamptz := '2026-10-13T10:00:00Z'; day timestamptz := '2026-10-13T00:00:00Z';
  r jsonb; b boolean; n integer;
  fields jsonb := '{"name":"Pip","learnerLevel":4,"role":"new-to-topic","packetId":"plants","packetVersion":"p1","jobTemplate":"ask-first","criteria":[],"sentenceIds":["S1"],"rules":{}}';
begin
  -- ── content-based revisions ──
  r := public.buddy_save_card(s1, cardA, null, 0, 'fp-1', fields, '{"job":"Ask me about roots first.","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'saved', 'card A saved as revision 1');
  r := public.buddy_save_card(s1, 'c9000000-0000-4000-8000-000000000009', null, 0, 'fp-1', fields, '{"job":"Ask me about roots first.","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'unchanged' and (r->>'id')::uuid = cardA, 'same fingerprint mints nothing');
  r := public.buddy_save_card(s1, cardA, null, 0, 'fp-1', fields, '{"job":"x","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'existing', 'a retried save is idempotent by id');
  r := public.buddy_save_card(s1, cardB, 'b0000000-0000-4000-8000-00000000dead', 0, 'fp-x', fields, '{"job":"x","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'based_on_missing', 'basedOn must be the owner''s card');

  -- ── ⟲R4 reservation ──
  r := public.buddy_reserve_action(s1, c1, 'key-1', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'How do plants drink water?', 'dg-1', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a1, conv, t0);
  perform pg_temp.ok(r->>'status' = 'reserved' and (r->>'conversation_id')::uuid = conv, 'first use reserves and opens the conversation');
  r := public.buddy_reserve_action(s1, c1, 'key-1', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'How do plants drink water?', 'dg-1', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a2, conv, t0);
  perform pg_temp.ok(r->>'status' = 'duplicate', 'the same key cannot reserve twice');
  r := public.buddy_reserve_action(s1, c1, 'key-2', conv, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'What do roots do?', 'dg-2', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a2, conv, t0);
  perform pg_temp.ok(r->>'status' = 'in_flight', 'a different action cannot start while one is in flight');

  r := public.buddy_complete_action(s1, a1, array['pending'], 'done', '{"httpStatus":200,"state":"done","mode":"simulation"}', 1,
        'How do plants drink water?', 'Let''s think together.', lt, bt, t0);
  perform pg_temp.ok((r->>'ok')::boolean and (r->>'head_turn_id')::uuid = bt, 'completion writes two turns and moves the head');
  perform pg_temp.ok((select count(*) from public.buddy_turns where conversation_id = conv) = 2, 'exactly two turns');
  r := public.buddy_complete_action(s1, a1, array['pending'], 'done', '{}', 1, 'x', 'y',
        'e0000000-0000-4000-8000-000000000003', 'e0000000-0000-4000-8000-000000000004', t0);
  perform pg_temp.ok(not (r->>'ok')::boolean, 'compare-and-set: a finished action cannot complete again');

  r := public.buddy_reserve_action(s1, c1, 'key-2', conv, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'What do roots do?', 'dg-2', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a2, conv, t0);
  perform pg_temp.ok(r->>'status' = 'stale' and (r->>'head_turn_id')::uuid = bt, 'a stale expected head is refused');
  r := public.buddy_reserve_action(s1, c1, 'key-2', conv, cardB, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        bt, 'What do roots do?', 'dg-2', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a2, conv, t0);
  perform pg_temp.ok(r->>'status' = 'card_mismatch', 'a conversation stays bound to its card');
  r := public.buddy_reserve_action(s1, c1, 'key-2', conv, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        bt, 'What do roots do?', 'dg-2', 1, 40, 800, 20, 400, day, t0 - interval '120 seconds', a2, conv, t0);
  perform pg_temp.ok(r->>'status' = 'reserved', 'the current head reserves');

  -- unknown outcome: pending -> unknown, late completion from unknown only
  r := public.buddy_complete_action(s1, a2, array['pending'], 'unknown', '{"httpStatus":202,"state":"unavailable","reason":"unknown"}', null, null, null, null, null, t0);
  perform pg_temp.ok((r->>'ok')::boolean, 'pending -> unknown');
  r := public.buddy_complete_action(s1, a2, array['pending'], 'done', '{}', 0, 'x', 'y',
        'e0000000-0000-4000-8000-000000000005', 'e0000000-0000-4000-8000-000000000006', t0);
  perform pg_temp.ok(not (r->>'ok')::boolean, 'a pending-only completion cannot finish an unknown action');
  b := public.buddy_abandon_action(s1, a2, t0, '{"httpStatus":503,"state":"abandoned","reason":"abandoned"}', t0);
  perform pg_temp.ok(not b, 'not abandoned before its window');
  -- the next action after the window abandons it and proceeds
  r := public.buddy_reserve_action(s1, c1, 'key-3', conv, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        bt, 'What holds a plant up?', 'dg-3', 1, 40, 800, 20, 400, day, t0 + interval '1 second', a3, conv, t0 + interval '121 seconds');
  perform pg_temp.ok(r->>'status' = 'reserved', 'an unknown action past its window is abandoned, not waited for');
  perform pg_temp.ok((select state from public.buddy_actions where id = a2) = 'abandoned', 'it is marked abandoned');
  r := public.buddy_complete_action(s1, a2, array['unknown'], 'done', '{}', 0, 'late', 'late',
        'e0000000-0000-4000-8000-000000000007', 'e0000000-0000-4000-8000-000000000008', t0);
  perform pg_temp.ok(not (r->>'ok')::boolean, 'a late reply cannot attach to an abandoned action');

  -- persistent caps (3 actions today for s1; class c1 has s1 + s2)
  r := public.buddy_reserve_action(s1, c1, 'key-4', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'q', 'dg-4', 1, 3, 800, 20, 400, day, t0, 'aa000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000004', t0);
  perform pg_temp.ok(r->>'status' = 'limit' and r->>'which' = 'studentTurns', 'the per-student daily turn cap holds');
  r := public.buddy_reserve_action(s2, c1, 'key-1', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'q', 'dg-5', 1, 40, 3, 20, 400, day, t0, 'aa000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000005', t0);
  perform pg_temp.ok(r->>'status' = 'limit' and r->>'which' = 'classTurns', 'the per-class cap counts classmates');
  r := public.buddy_reserve_action(s1, c1, 'key-4', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'q', 'dg-4', 1, 40, 800, 3, 400, day, t0, 'aa000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000004', t0);
  perform pg_temp.ok(r->>'status' = 'limit' and r->>'which' = 'studentCents', 'the per-student cents cap holds');
  r := public.buddy_reserve_action(s1, c1, 'key-4', null, cardA, 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'q', 'dg-4', 1, 3, 800, 20, 400, day + interval '1 day', t0, 'aa000000-0000-4000-8000-000000000004', 'f0000000-0000-4000-8000-000000000004', t0 + interval '1 day');
  perform pg_temp.ok(r->>'status' = 'reserved', 'caps reset on a new day');

  -- ── ⟲R3 lineage and D4 deletion ──
  r := public.buddy_insert_fact(s1, 'fa000000-0000-4000-8000-000000000001', 'note', cardA, null, '{"noteKind":"checklist"}', '{"text":"Check first."}', 0, false, t0);
  perform pg_temp.ok(not (r->>'text_removed')::boolean, 'a current note keeps its text');
  r := public.buddy_insert_fact(s1, 'fa000000-0000-4000-8000-000000000002', 'test-run', cardA, conv, '{"caseId":"x"}', '{"spans":{"wait":"Let''s think together."}}', 0, false, t0);
  r := public.buddy_delete_text(s1, 'card', cardA, 'teacher', t0);
  perform pg_temp.ok((r->>'found')::boolean and (r->>'generation')::int = 1, 'teacher deletion bumps the generation');
  perform pg_temp.ok((select wording is null and text_removed_at is not null from public.buddy_cards where id = cardA), 'card A wording removed');
  perform pg_temp.ok((select text is null from public.buddy_facts where id = 'fa000000-0000-4000-8000-000000000001'), 'notes on A removed');
  r := public.buddy_save_card(s1, cardB, cardA, 0, 'fp-2', fields, '{"job":"Ask me about roots first!","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'saved' and (r->>'text_removed')::boolean, 'stale offline B derived from A arrives without words');
  perform pg_temp.ok((select wording is null from public.buddy_cards where id = cardB), 'B stored without wording');
  r := public.buddy_insert_fact(s1, 'fa000000-0000-4000-8000-000000000003', 'note', cardB, null, '{"noteKind":"checklist"}', '{"text":"copied words"}', 0, false, t0);
  perform pg_temp.ok((r->>'text_removed')::boolean, 'a stale note on a descendant of A loses its text');
  r := public.buddy_save_card(s1, cardC, cardA, 1, 'fp-3', fields, '{"job":"Ask one question, then wait.","rules":{}}', t0);
  perform pg_temp.ok(not (r->>'text_removed')::boolean, 'a write made after syncing the deletion is accepted');
  r := public.buddy_save_card(s1, cardD, cardC, 1, 'fp-4', fields, '{"job":"Give me one hint.","rules":{}}', t0);
  r := public.buddy_delete_text(s1, 'card', cardC, 'teacher', t0);
  perform pg_temp.ok((select wording is null from public.buddy_cards where id = cardD), 'deleting a card removes its descendants'' wording');

  r := public.buddy_delete_text(s1, 'conversation', conv, 'teacher', t0);
  perform pg_temp.ok((select bool_and(text is null) from public.buddy_turns where conversation_id = conv), 'conversation turns removed');
  perform pg_temp.ok((select bool_and(message is null and message_digest is null) from public.buddy_actions where conversation_id = conv), 'cached request text removed');
  perform pg_temp.ok((select text is null from public.buddy_facts where id = 'fa000000-0000-4000-8000-000000000002'), 'a span quoting the conversation removed');
  r := public.buddy_insert_fact(s1, 'fa000000-0000-4000-8000-000000000004', 'test-run', cardC, conv, '{"caseId":"y"}', '{"spans":{"wait":"Let''s think together."}}', 2, false, t0);
  perform pg_temp.ok((r->>'text_removed')::boolean, 'a stale span quoting a deleted reply loses its text');
  r := public.buddy_delete_text(s1, 'card', 'cf000000-0000-4000-8000-0000000000ff', 'teacher', t0);
  perform pg_temp.ok(not (r->>'found')::boolean, 'an unknown target bumps nothing');
  r := public.buddy_delete_text(s2, 'card', cardA, 'teacher', t0);
  perform pg_temp.ok(not (r->>'found')::boolean, 'another student''s card is not found (ownership)');

  -- ── D4 retention ──
  r := public.buddy_save_card(s2, 'c2000000-0000-4000-8000-000000000001', null, 0, 'fp-old', fields, '{"job":"old words","rules":{}}', t0 - interval '40 days');
  n := public.buddy_expire_text(t0 - interval '30 days', t0);
  perform pg_temp.ok(n >= 1, 'expiry touches owners with old text');
  perform pg_temp.ok((select wording is null from public.buddy_cards where id = 'c2000000-0000-4000-8000-000000000001'), 'old text tombstoned');
  perform pg_temp.ok(exists (select 1 from public.buddy_tombstones where student_id = s2 and reason = 'retention'), 'a retention tombstone is recorded');
  perform pg_temp.ok((select generation from public.buddy_owners where student_id = s2) = 1, 'expiry bumps the owner generation');

  -- ── adversarial-review regressions (2026-10-13) ──
  -- #1: a deletion while an action is in flight abandons it; its reply cannot write text back
  r := public.buddy_save_card(s2, 'c2000000-0000-4000-8000-000000000002', null, 1, 'fp-s2', fields, '{"job":"mine","rules":{}}', t0);
  r := public.buddy_reserve_action(s2, c1, 'inflight-1', null, 'c2000000-0000-4000-8000-000000000002', 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation',
        null, 'How do roots drink water DELETEME?', 'dg-x', 0, 40, 800, 20, 400, day, t0, 'ab000000-0000-4000-8000-000000000001', 'fb000000-0000-4000-8000-000000000001', t0);
  perform pg_temp.ok(r->>'status' = 'reserved', '#1 setup: an action is in flight');
  r := public.buddy_delete_text(s2, 'all', null, 'teacher', t0);
  perform pg_temp.ok((select state from public.buddy_actions where id = 'ab000000-0000-4000-8000-000000000001') = 'abandoned', '#1 deletion abandons the in-flight action');
  r := public.buddy_complete_action(s2, 'ab000000-0000-4000-8000-000000000001', array['pending', 'unknown'], 'done', '{}', 0,
        'How do roots drink water DELETEME?', 'reply', 'eb000000-0000-4000-8000-000000000001', 'eb000000-0000-4000-8000-000000000002', t0);
  perform pg_temp.ok(not (r->>'ok')::boolean and not exists (select 1 from public.buddy_turns where text like '%DELETEME%'), '#1 the finishing reply writes nothing back');
  -- #4: a generation the server never issued is refused
  r := public.buddy_save_card(s2, 'c2000000-0000-4000-8000-000000000003', null, 99, 'fp-forged', fields, '{"job":"x","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'bad_generation', '#4 a forged future generation is refused (card)');
  r := public.buddy_insert_fact(s2, 'fb000000-0000-4000-8000-000000000009', 'note', null, null, '{}', '{"text":"x"}', 99, false, t0);
  perform pg_temp.ok(r->>'status' = 'bad_generation', '#4 a forged future generation is refused (fact)');
  -- #14: another owner's id is a status, not an exception
  r := public.buddy_save_card(s2, cardB, null, 0, 'fp-x', fields, '{"job":"x","rules":{}}', t0);
  perform pg_temp.ok(r->>'status' = 'id_in_use', '#14 another owner''s card id is id_in_use');
  -- #7: removed wording takes its fingerprint with it
  perform pg_temp.ok((select fingerprint from public.buddy_cards where id = 'c2000000-0000-4000-8000-000000000002') like 'removed:%', '#7 the fingerprint is removed with the wording');
  perform pg_temp.ok((select fingerprint from public.buddy_cards where id = cardB) like 'removed:%', '#7 a card stripped at save keeps no hash of the dropped words');
  -- #12: after ANY newer teacher deletion a stale write keeps no text, even unlinked
  r := public.buddy_insert_fact(s2, 'fb000000-0000-4000-8000-00000000000a', 'note', null, null, '{"noteKind":"checklist"}', '{"text":"unlinked"}', 1, false, t0);
  perform pg_temp.ok((r->>'text_removed')::boolean, '#12 an unlinked stale note is stripped after a newer teacher deletion');

  -- ── Codex review of 9b3660ca: card deletion covers conversations run on it ──
  r := public.buddy_save_card('50000000-0000-4000-8000-000000000003', 'c3000000-0000-4000-8000-000000000001', null, 0, 'fp-s3', fields, '{"job":"Ask about roots CARDPHRASE.","rules":{}}', t0);
  r := public.buddy_reserve_action('50000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'h1-done', null,
        'c3000000-0000-4000-8000-000000000001', 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation', null, 'q', 'dg', 0,
        40, 800, 20, 400, day, t0, 'ac000000-0000-4000-8000-000000000001', 'fc000000-0000-4000-8000-000000000001', t0);
  r := public.buddy_complete_action('50000000-0000-4000-8000-000000000003', 'ac000000-0000-4000-8000-000000000001', array['pending'], 'done',
        '{"httpStatus":200,"state":"done"}', 0, 'q', 'Remember: Ask about roots CARDPHRASE.',
        'ec000000-0000-4000-8000-000000000001', 'ec000000-0000-4000-8000-000000000002', t0);
  r := public.buddy_reserve_action('50000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000002', 'h1-flight', 'fc000000-0000-4000-8000-000000000001',
        'c3000000-0000-4000-8000-000000000001', 'plants', 'p1', 'buddy-tutor-v1', 'project', 'simulation', 'ec000000-0000-4000-8000-000000000002', 'q2', 'dg2', 0,
        40, 800, 20, 400, day, t0, 'ac000000-0000-4000-8000-000000000002', 'fc000000-0000-4000-8000-000000000002', t0);
  perform pg_temp.ok(r->>'status' = 'reserved', 'H1 setup: a reply is in flight on the card''s conversation');
  r := public.buddy_delete_text('50000000-0000-4000-8000-000000000003', 'card', 'c3000000-0000-4000-8000-000000000001', 'teacher', t0);
  perform pg_temp.ok((select state from public.buddy_actions where id = 'ac000000-0000-4000-8000-000000000002') = 'abandoned', 'H1 card deletion abandons the in-flight reply on its conversation');
  r := public.buddy_complete_action('50000000-0000-4000-8000-000000000003', 'ac000000-0000-4000-8000-000000000002', array['pending', 'unknown'], 'done',
        '{}', 0, 'q2', 'You said: Ask about roots CARDPHRASE.', 'ec000000-0000-4000-8000-000000000003', 'ec000000-0000-4000-8000-000000000004', t0);
  perform pg_temp.ok(not (r->>'ok')::boolean, 'H1 the in-flight reply cannot be stored');
  perform pg_temp.ok(not exists (select 1 from public.buddy_turns where text like '%CARDPHRASE%')
    and not exists (select 1 from public.buddy_cards where wording::text like '%CARDPHRASE%'), 'H1 no copy of the deleted card phrase remains');

  -- ── security ──
  perform pg_temp.ok(not has_function_privilege('anon', 'public.buddy_reserve_action(uuid, uuid, text, uuid, uuid, text, text, text, text, text, uuid, text, text, integer, integer, integer, integer, integer, timestamptz, timestamptz, uuid, uuid, timestamptz)', 'execute'), 'anon cannot call the reservation');
  perform pg_temp.ok(not has_function_privilege('authenticated', 'public.buddy_delete_text(uuid, text, uuid, text, timestamptz)', 'execute'), 'authenticated cannot delete');
  perform pg_temp.ok(has_function_privilege('service_role', 'public.buddy_save_card(uuid, uuid, uuid, integer, text, jsonb, jsonb, timestamptz)', 'execute'), 'service_role can save');
  perform pg_temp.ok((select bool_and(relrowsecurity) from pg_class where relname like 'buddy\_%' and relkind = 'r'), 'RLS is on for every buddy table');

  -- ── cascade (D4): deleting a student deletes their buddy data ──
  delete from public.students where id = s1;
  perform pg_temp.ok(not exists (select 1 from public.buddy_cards where student_id = s1)
    and not exists (select 1 from public.buddy_actions where student_id = s1)
    and not exists (select 1 from public.buddy_tombstones where student_id = s1), 'no buddy row outlives its student');
end $$;
