-- ════════════════════════════════════════════════════════════════════
-- 022 — Module 8 study buddy: storage, retry actions, deletion lineage
--
-- WHY: Module 8 (Grades 3-5, "Hatch's Voice") lets a child build a study
-- buddy that a language model runs. The server must hold the conversation
-- (a client can never send history), bind every retry to one child action
-- (⟲R4), and delete a child's text on a teacher's request or after 30 days
-- (D4), including copies an offline device made before it heard about the
-- deletion (⟲R3). Design: docs/ai-studio/hatch-m8/batch-8.0-design.md.
--
-- FIELD CLASSES (A2):
--   durable provenance: ids, revisions, versions, states, verdicts, option
--     ids, timestamps, cost. A card fingerprint is a hash of its wording, so
--     it is replaced by 'removed:<id>' when the wording is removed.
--   deletable child text: buddy_cards.wording, buddy_turns.text,
--     buddy_actions.message (+ message_digest), buddy_facts.text. Set to NULL
--     with text_removed_at when deleted or expired; never compared against
--     after that.
--
-- CONCURRENCY: every write is a security-definer function holding
-- pg_advisory_xact_lock. Lock ORDER is always class, then student; the only
-- function that takes several student locks (buddy_expire_text) takes them in
-- student_id order and never a class lock, so no two of them wait in a cycle.
-- buddy_reserve_action is the retry guard: one reservation per (student, idempotency_key), at most one in-flight action
-- per conversation, head check and persistent per-day caps, all in one
-- transaction (they hold across serverless instances, unlike limits.ts).
--
-- SECURITY: service-role only. RLS on with no policies (the 020/021
-- pattern); no function is executable by anon/authenticated. Every row has
-- student_id; the API filters by it (service role bypasses RLS).
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • New tables and functions only. Nothing existing changes.
--   • Safe to apply BEFORE the code deploys. The route is dark unless
--     BUDDY_MODE=simulation, and it answers 503 if these tables are absent.
--
-- CASCADE: deleting a student deletes their buddy data (D4); no buddy row
-- outlives its student.
--
-- ROLLBACK (loses all Module 8 buddy data; nothing else reads it):
--   drop function if exists public.buddy_expire_text(timestamptz, timestamptz);
--   drop function if exists public.buddy_delete_text(uuid, text, uuid, text, timestamptz);
--   drop function if exists public.buddy_abandon_action(uuid, uuid, timestamptz, jsonb, timestamptz);
--   drop function if exists public.buddy_complete_action(uuid, uuid, text[], text, jsonb, integer, text, text, uuid, uuid, timestamptz);
--   drop function if exists public.buddy_reserve_action(uuid, uuid, text, uuid, uuid, text, text, text, text, text, uuid, text, text, integer, integer, integer, integer, integer, timestamptz, timestamptz, uuid, uuid, timestamptz);
--   drop function if exists public.buddy_insert_fact(uuid, uuid, text, uuid, uuid, jsonb, jsonb, integer, boolean, timestamptz);
--   drop function if exists public.buddy_save_card(uuid, uuid, uuid, integer, text, jsonb, jsonb, timestamptz);
--   drop function if exists public.buddy_lineage_touched(uuid, integer, uuid, uuid);
--   drop table if exists public.buddy_safety_events, public.buddy_tombstones, public.buddy_facts,
--     public.buddy_actions, public.buddy_turns, public.buddy_conversations, public.buddy_cards,
--     public.buddy_owners;
--
-- SAFE TO RE-RUN (idempotent). STAGING FIRST. Run: Supabase → SQL Editor.
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.buddy_owners (
  student_id  uuid primary key references public.students(id) on delete cascade,
  -- bumped by every deletion or expiry; stale offline writes are judged by it
  generation  integer not null default 0
);

create table if not exists public.buddy_cards (
  id               uuid primary key,
  student_id       uuid not null references public.students(id) on delete cascade,
  revision         integer not null check (revision > 0),
  fingerprint      text not null,
  based_on         uuid null references public.buddy_cards(id) on delete set null,
  fields           jsonb not null,           -- picks only (D6): durable
  wording          jsonb null,               -- child text: deletable
  text_removed_at  timestamptz null,
  base_generation  integer not null,
  created_at       timestamptz not null default now(),
  unique (student_id, revision)
);

create table if not exists public.buddy_conversations (
  id                uuid primary key,
  student_id        uuid not null references public.students(id) on delete cascade,
  card_id           uuid not null references public.buddy_cards(id) on delete cascade,
  packet_id         text not null,
  packet_version    text not null,
  template_version  text not null,
  purpose           text not null,
  mode              text not null check (mode in ('simulation', 'recording', 'live')),
  head_turn_id      uuid null,
  created_at        timestamptz not null default now()
);
create index if not exists idx_buddy_conversations_student on public.buddy_conversations (student_id);

create table if not exists public.buddy_turns (
  id               uuid primary key,
  conversation_id  uuid not null references public.buddy_conversations(id) on delete cascade,
  student_id       uuid not null references public.students(id) on delete cascade,
  action_id        uuid not null,
  seq              integer not null,
  role             text not null check (role in ('learner', 'buddy')),
  text             text null,                -- child text / reply: deletable
  text_removed_at  timestamptz null,
  created_at       timestamptz not null default now(),
  unique (conversation_id, seq)
);
create index if not exists idx_buddy_turns_student on public.buddy_turns (student_id);

create table if not exists public.buddy_actions (
  id                uuid primary key,
  student_id        uuid not null references public.students(id) on delete cascade,
  class_id          uuid not null,
  idempotency_key   text not null,
  conversation_id   uuid not null references public.buddy_conversations(id) on delete cascade,
  requested_new     boolean not null,
  card_id           uuid not null,
  packet_version    text not null,
  template_version  text not null,
  expected_head     uuid null,               -- the PRE-call head (⟲R4)
  message           text null,               -- cached request text: deletable
  message_digest    text null,               -- removed with the message
  state             text not null check (state in ('pending', 'unknown', 'done', 'failed', 'refused', 'abandoned')),
  outcome           jsonb null,              -- non-content: status, reason, turn ids
  est_cents         integer not null default 0,
  cost_cents        integer null,
  text_removed_at   timestamptz null,
  created_at        timestamptz not null default now(),
  completed_at      timestamptz null,
  unique (student_id, idempotency_key)
);
create index if not exists idx_buddy_actions_class_day on public.buddy_actions (class_id, created_at);
create index if not exists idx_buddy_actions_student_day on public.buddy_actions (student_id, created_at);
create index if not exists idx_buddy_actions_conversation on public.buddy_actions (conversation_id, state);

create table if not exists public.buddy_facts (
  id               uuid primary key,
  student_id       uuid not null references public.students(id) on delete cascade,
  kind             text not null check (kind in ('note', 'check', 'test-run', 'case', 'observation')),
  card_id          uuid null references public.buddy_cards(id) on delete cascade,
  conversation_id  uuid null references public.buddy_conversations(id) on delete cascade,
  data             jsonb not null,           -- durable
  text             jsonb null,               -- child text / quotes: deletable
  text_removed_at  timestamptz null,
  base_generation  integer not null,
  created_at       timestamptz not null default now()
);
create index if not exists idx_buddy_facts_student on public.buddy_facts (student_id);

create table if not exists public.buddy_tombstones (
  id           bigint generated always as identity primary key,
  student_id   uuid not null references public.students(id) on delete cascade,
  generation   integer not null,
  target_kind  text not null check (target_kind in ('all', 'card', 'conversation', 'action', 'fact')),
  target_id    uuid null,
  reason       text not null check (reason in ('teacher', 'retention')),
  created_at   timestamptz not null default now()
);
create index if not exists idx_buddy_tombstones_student on public.buddy_tombstones (student_id, generation);

-- non-content only: which D3 category was blocked, never the text
create table if not exists public.buddy_safety_events (
  id          bigint generated always as identity primary key,
  student_id  uuid not null references public.students(id) on delete cascade,
  category    text not null check (category in ('personal', 'harm', 'distress', 'offtopic')),
  created_at  timestamptz not null default now()
);

alter table public.buddy_owners enable row level security;
alter table public.buddy_cards enable row level security;
alter table public.buddy_conversations enable row level security;
alter table public.buddy_turns enable row level security;
alter table public.buddy_actions enable row level security;
alter table public.buddy_facts enable row level security;
alter table public.buddy_tombstones enable row level security;
alter table public.buddy_safety_events enable row level security;

-- ── ⟲R3 lineage: does a write made under p_base_gen have a tombstone newer
--    than that generation on its card ancestry or its conversation? Never
--    looks at deleted words.
create or replace function public.buddy_lineage_touched(p_student uuid, p_base_gen integer, p_card uuid, p_conversation uuid)
returns boolean language sql stable security definer set search_path = '' as $$
  with recursive anc(id, based_on, depth) as (
    select c.id, c.based_on, 0 from public.buddy_cards c where c.id = p_card and c.student_id = p_student
    union all
    select c.id, c.based_on, a.depth + 1 from public.buddy_cards c join anc a on c.id = a.based_on
     where c.student_id = p_student and a.depth < 1000
  )
  select exists (
    select 1 from public.buddy_tombstones t
     where t.student_id = p_student and t.generation > p_base_gen and (
       -- stricter than lineage: after ANY newer teacher deletion a stale write
       -- keeps no child text; retention tombstones use the precise lineage
       t.reason = 'teacher'
       or t.target_kind = 'all'
       or (t.target_kind = 'card' and t.target_id in (select id from anc))
       or (t.target_kind = 'conversation' and t.target_id = p_conversation)
       or (t.target_kind = 'action' and p_conversation is not null and exists (
             select 1 from public.buddy_actions x where x.id = t.target_id and x.conversation_id = p_conversation))
       or (t.target_kind = 'fact' and exists (
             select 1 from public.buddy_facts f where f.id = t.target_id and (
               (f.card_id is not null and f.card_id in (select id from anc))
               or (p_conversation is not null and f.conversation_id = p_conversation))))
     )
  );
$$;

create or replace function public.buddy_save_card(
  p_student uuid, p_id uuid, p_based_on uuid, p_base_generation integer, p_fingerprint text,
  p_fields jsonb, p_wording jsonb, p_now timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_gen integer; v_existing public.buddy_cards; v_latest public.buddy_cards; v_strip boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));
  insert into public.buddy_owners (student_id) values (p_student) on conflict do nothing;
  select generation into v_gen from public.buddy_owners where student_id = p_student;

  select * into v_existing from public.buddy_cards where id = p_id;
  if found then
    if v_existing.student_id <> p_student then return jsonb_build_object('status', 'id_in_use'); end if;
    return jsonb_build_object('status', 'existing', 'id', v_existing.id, 'text_removed', v_existing.text_removed_at is not null, 'generation', v_gen);
  end if;
  -- a generation the server never issued cannot be judged stale
  if p_base_generation > v_gen then return jsonb_build_object('status', 'bad_generation'); end if;
  if p_based_on is not null and not exists (
    select 1 from public.buddy_cards where id = p_based_on and student_id = p_student) then
    return jsonb_build_object('status', 'based_on_missing');
  end if;
  select * into v_latest from public.buddy_cards where student_id = p_student order by revision desc limit 1;
  if found and v_latest.fingerprint = p_fingerprint and v_latest.text_removed_at is null then
    return jsonb_build_object('status', 'unchanged', 'id', v_latest.id, 'text_removed', false, 'generation', v_gen);
  end if;
  v_strip := p_base_generation < v_gen and public.buddy_lineage_touched(p_student, p_base_generation, p_based_on, null);
  insert into public.buddy_cards (id, student_id, revision, fingerprint, based_on, fields, wording, text_removed_at, base_generation, created_at)
  -- a stripped card never keeps a hash of the words it dropped
  values (p_id, p_student, coalesce(v_latest.revision, 0) + 1,
          case when v_strip then 'removed:' || p_id::text else p_fingerprint end, p_based_on, p_fields,
          case when v_strip then null else p_wording end, case when v_strip then p_now else null end, p_base_generation, p_now);
  return jsonb_build_object('status', 'saved', 'id', p_id, 'text_removed', v_strip, 'generation', v_gen);
end;
$$;

create or replace function public.buddy_insert_fact(
  p_student uuid, p_id uuid, p_kind text, p_card uuid, p_conversation uuid, p_data jsonb, p_text jsonb,
  p_base_generation integer, p_text_dropped boolean, p_now timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_gen integer; v_existing public.buddy_facts; v_strip boolean;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));
  insert into public.buddy_owners (student_id) values (p_student) on conflict do nothing;
  select generation into v_gen from public.buddy_owners where student_id = p_student;
  select * into v_existing from public.buddy_facts where id = p_id;
  if found then
    if v_existing.student_id <> p_student then return jsonb_build_object('status', 'id_in_use'); end if;
    return jsonb_build_object('status', 'existing', 'id', p_id, 'text_removed', v_existing.text_removed_at is not null, 'generation', v_gen);
  end if;
  if p_base_generation > v_gen then return jsonb_build_object('status', 'bad_generation'); end if;
  v_strip := p_text_dropped or (p_text is not null and p_base_generation < v_gen
             and public.buddy_lineage_touched(p_student, p_base_generation, p_card, p_conversation));
  insert into public.buddy_facts (id, student_id, kind, card_id, conversation_id, data, text, text_removed_at, base_generation, created_at)
  values (p_id, p_student, p_kind, p_card, p_conversation, p_data,
          case when v_strip then null else p_text end, case when v_strip then p_now else null end, p_base_generation, p_now);
  return jsonb_build_object('status', 'inserted', 'id', p_id, 'text_removed', v_strip, 'generation', v_gen);
end;
$$;

-- ⟲R4: the atomic reservation. Returns {status: reserved|duplicate|stale|
-- in_flight|limit|no_conversation|card_mismatch, ...}.
create or replace function public.buddy_reserve_action(
  p_student uuid, p_class uuid, p_key text, p_conversation uuid, p_card uuid,
  p_packet_id text, p_packet_version text, p_template_version text, p_purpose text, p_mode text,
  p_expected_head uuid, p_message text, p_digest text, p_est_cents integer,
  p_cap_student_turns integer, p_cap_class_turns integer, p_cap_student_cents integer, p_cap_class_cents integer,
  p_day_start timestamptz, p_abandon_before timestamptz, p_new_action uuid, p_new_conversation uuid, p_now timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_conv public.buddy_conversations; v_conv_id uuid; v_flight integer;
  v_s_turns integer; v_s_cents integer; v_c_turns integer; v_c_cents integer;
begin
  -- class first (caps), then student (key, conversation): the global lock order
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_class:' || p_class::text, 0));
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));

  if exists (select 1 from public.buddy_actions where student_id = p_student and idempotency_key = p_key) then
    return jsonb_build_object('status', 'duplicate');
  end if;

  if p_conversation is not null then
    select * into v_conv from public.buddy_conversations where id = p_conversation and student_id = p_student for update;
    if not found then return jsonb_build_object('status', 'no_conversation'); end if;
    if v_conv.card_id <> p_card then return jsonb_build_object('status', 'card_mismatch'); end if;
    -- a lost reply cannot block the conversation forever
    update public.buddy_actions
       set state = 'abandoned', completed_at = p_now,
           outcome = jsonb_build_object('httpStatus', 503, 'state', 'abandoned', 'reason', 'abandoned')
     where conversation_id = v_conv.id and state in ('pending', 'unknown') and created_at < p_abandon_before;
    select count(*) into v_flight from public.buddy_actions
     where conversation_id = v_conv.id and state in ('pending', 'unknown');
    if v_flight > 0 then return jsonb_build_object('status', 'in_flight'); end if;
    if v_conv.head_turn_id is distinct from p_expected_head then
      return jsonb_build_object('status', 'stale', 'head_turn_id', v_conv.head_turn_id);
    end if;
  elsif p_expected_head is not null then
    return jsonb_build_object('status', 'stale', 'head_turn_id', null);
  end if;

  select count(*), coalesce(sum(coalesce(cost_cents, est_cents)), 0) into v_s_turns, v_s_cents
    from public.buddy_actions where student_id = p_student and created_at >= p_day_start;
  select count(*), coalesce(sum(coalesce(cost_cents, est_cents)), 0) into v_c_turns, v_c_cents
    from public.buddy_actions where class_id = p_class and created_at >= p_day_start;
  if v_s_turns + 1 > p_cap_student_turns then return jsonb_build_object('status', 'limit', 'which', 'studentTurns'); end if;
  if v_s_cents + p_est_cents > p_cap_student_cents then return jsonb_build_object('status', 'limit', 'which', 'studentCents'); end if;
  if v_c_turns + 1 > p_cap_class_turns then return jsonb_build_object('status', 'limit', 'which', 'classTurns'); end if;
  if v_c_cents + p_est_cents > p_cap_class_cents then return jsonb_build_object('status', 'limit', 'which', 'classCents'); end if;

  insert into public.buddy_owners (student_id) values (p_student) on conflict do nothing;
  if p_conversation is null then
    insert into public.buddy_conversations (id, student_id, card_id, packet_id, packet_version, template_version, purpose, mode, head_turn_id, created_at)
    values (p_new_conversation, p_student, p_card, p_packet_id, p_packet_version, p_template_version, p_purpose, p_mode, null, p_now);
    v_conv_id := p_new_conversation;
  else
    v_conv_id := v_conv.id;
  end if;
  insert into public.buddy_actions (id, student_id, class_id, idempotency_key, conversation_id, requested_new, card_id,
    packet_version, template_version, expected_head, message, message_digest, state, est_cents, created_at)
  values (p_new_action, p_student, p_class, p_key, v_conv_id, p_conversation is null, p_card,
    p_packet_version, p_template_version, p_expected_head, p_message, p_digest, 'pending', p_est_cents, p_now);
  return jsonb_build_object('status', 'reserved', 'action_id', p_new_action, 'conversation_id', v_conv_id);
end;
$$;

-- Compare-and-set completion: only from the states the caller expects, so a
-- late reply can never overwrite an abandoned or finished action.
create or replace function public.buddy_complete_action(
  p_student uuid, p_action uuid, p_from text[], p_to text, p_outcome jsonb, p_cost integer,
  p_learner_text text, p_buddy_text text, p_learner_turn uuid, p_buddy_turn uuid, p_now timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_a public.buddy_actions; v_conv public.buddy_conversations; v_seq integer; v_outcome jsonb := p_outcome;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));
  select * into v_a from public.buddy_actions where id = p_action and student_id = p_student for update;
  -- removed text is never written back by a finishing reply
  if not found or not (v_a.state = any (p_from)) or v_a.text_removed_at is not null then
    return jsonb_build_object('ok', false);
  end if;
  if p_to = 'done' then
    select * into v_conv from public.buddy_conversations where id = v_a.conversation_id for update;
    if v_conv.head_turn_id is distinct from v_a.expected_head then return jsonb_build_object('ok', false); end if;
    select count(*) into v_seq from public.buddy_turns where conversation_id = v_conv.id;
    insert into public.buddy_turns (id, conversation_id, student_id, action_id, seq, role, text, created_at)
    values (p_learner_turn, v_conv.id, p_student, v_a.id, v_seq, 'learner', p_learner_text, p_now),
           (p_buddy_turn, v_conv.id, p_student, v_a.id, v_seq + 1, 'buddy', p_buddy_text, p_now);
    update public.buddy_conversations set head_turn_id = p_buddy_turn where id = v_conv.id;
    v_outcome := v_outcome || jsonb_build_object('learnerTurnId', p_learner_turn, 'buddyTurnId', p_buddy_turn, 'headTurnId', p_buddy_turn);
  end if;
  update public.buddy_actions set state = p_to, outcome = v_outcome, cost_cents = p_cost, completed_at = p_now where id = v_a.id;
  return jsonb_build_object('ok', true,
    'learner_turn_id', case when p_to = 'done' then p_learner_turn end,
    'buddy_turn_id', case when p_to = 'done' then p_buddy_turn end,
    'head_turn_id', case when p_to = 'done' then p_buddy_turn end);
end;
$$;

create or replace function public.buddy_abandon_action(
  p_student uuid, p_action uuid, p_abandon_before timestamptz, p_outcome jsonb, p_now timestamptz
) returns boolean language plpgsql security definer set search_path = '' as $$
declare v_n integer;
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));
  update public.buddy_actions set state = 'abandoned', outcome = p_outcome, completed_at = p_now
   where id = p_action and student_id = p_student and state in ('pending', 'unknown') and created_at < p_abandon_before;
  get diagnostics v_n = row_count;
  return v_n > 0;
end;
$$;

-- D4 teacher deletion. Bumps the generation, records a tombstone and removes
-- the text of the target and everything derived from it.
create or replace function public.buddy_delete_text(
  p_student uuid, p_kind text, p_target uuid, p_reason text, p_now timestamptz
) returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_gen integer; v_conv uuid; v_cards uuid[]; v_convs uuid[];
begin
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || p_student::text, 0));
  if p_kind = 'card' and not exists (select 1 from public.buddy_cards where id = p_target and student_id = p_student)
     or p_kind = 'conversation' and not exists (select 1 from public.buddy_conversations where id = p_target and student_id = p_student)
     or p_kind = 'action' and not exists (select 1 from public.buddy_actions where id = p_target and student_id = p_student)
     or p_kind = 'fact' and not exists (select 1 from public.buddy_facts where id = p_target and student_id = p_student) then
    select coalesce((select generation from public.buddy_owners where student_id = p_student), 0) into v_gen;
    return jsonb_build_object('found', false, 'generation', v_gen);
  end if;
  insert into public.buddy_owners (student_id) values (p_student) on conflict do nothing;
  update public.buddy_owners set generation = generation + 1 where student_id = p_student returning generation into v_gen;
  insert into public.buddy_tombstones (student_id, generation, target_kind, target_id, reason, created_at)
  values (p_student, v_gen, p_kind, case when p_kind = 'all' then null else p_target end, p_reason, p_now);

  if p_kind = 'all' then
    update public.buddy_cards set wording = null, fingerprint = 'removed:' || id::text, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student;
    update public.buddy_turns set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student;
    update public.buddy_actions set state = 'abandoned', outcome = jsonb_build_object('httpStatus', 503, 'state', 'abandoned', 'reason', 'text_removed'), completed_at = p_now
     where student_id = p_student and state in ('pending', 'unknown');
    update public.buddy_actions set message = null, message_digest = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student;
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student;
  elsif p_kind = 'card' then
    -- the card and every revision derived from it ...
    with recursive des(id, depth) as (
      select p_target, 0
      union all
      select c.id, d.depth + 1 from public.buddy_cards c join des d on c.based_on = d.id
       where c.student_id = p_student and d.depth < 1000
    )
    select coalesce(array_agg(id), '{}') into v_cards from des;
    -- ... and every conversation run on them: their prompts carried the
    -- deleted wording, so replies may repeat it. An in-flight reply is
    -- abandoned before it can be stored (Codex H1).
    select coalesce(array_agg(id), '{}') into v_convs from public.buddy_conversations
     where student_id = p_student and card_id = any (v_cards);
    update public.buddy_cards set wording = null, fingerprint = 'removed:' || id::text, text_removed_at = coalesce(text_removed_at, p_now)
     where student_id = p_student and id = any (v_cards);
    update public.buddy_turns set text = null, text_removed_at = coalesce(text_removed_at, p_now)
     where student_id = p_student and conversation_id = any (v_convs);
    update public.buddy_actions set state = 'abandoned', outcome = jsonb_build_object('httpStatus', 503, 'state', 'abandoned', 'reason', 'text_removed'), completed_at = p_now
     where student_id = p_student and conversation_id = any (v_convs) and state in ('pending', 'unknown');
    update public.buddy_actions set message = null, message_digest = null, text_removed_at = coalesce(text_removed_at, p_now)
     where student_id = p_student and conversation_id = any (v_convs);
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now)
     where student_id = p_student and (card_id = any (v_cards) or conversation_id = any (v_convs));
  elsif p_kind = 'conversation' then
    update public.buddy_turns set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student and conversation_id = p_target;
    update public.buddy_actions set state = 'abandoned', outcome = jsonb_build_object('httpStatus', 503, 'state', 'abandoned', 'reason', 'text_removed'), completed_at = p_now
     where student_id = p_student and conversation_id = p_target and state in ('pending', 'unknown');
    update public.buddy_actions set message = null, message_digest = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student and conversation_id = p_target;
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student and conversation_id = p_target;
  elsif p_kind = 'action' then
    select conversation_id into v_conv from public.buddy_actions where id = p_target;
    update public.buddy_actions set state = 'abandoned', outcome = jsonb_build_object('httpStatus', 503, 'state', 'abandoned', 'reason', 'text_removed'), completed_at = p_now
     where id = p_target and state in ('pending', 'unknown');
    update public.buddy_actions set message = null, message_digest = null, text_removed_at = coalesce(text_removed_at, p_now) where id = p_target;
    update public.buddy_turns set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student and action_id = p_target;
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = p_student and conversation_id = v_conv;
  elsif p_kind = 'fact' then
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now) where id = p_target;
  end if;
  return jsonb_build_object('found', true, 'generation', v_gen);
end;
$$;

-- D4 retention: tombstone every piece of child text created before p_cutoff.
create or replace function public.buddy_expire_text(p_cutoff timestamptz, p_now timestamptz)
returns integer language plpgsql security definer set search_path = '' as $$
declare v_student uuid; v_gen integer; v_owners integer := 0;
begin
  -- students in a FIXED order, so two sweeps lock them in the same order
  for v_student in
    select u.student_id from (
      select student_id from public.buddy_cards where wording is not null and created_at < p_cutoff
      union select student_id from public.buddy_turns where text is not null and created_at < p_cutoff
      union select student_id from public.buddy_actions where message is not null and created_at < p_cutoff
      union select student_id from public.buddy_facts where text is not null and created_at < p_cutoff
    ) u order by u.student_id
  loop
    perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('buddy_student:' || v_student::text, 0));
    insert into public.buddy_owners (student_id) values (v_student) on conflict do nothing;
    update public.buddy_owners set generation = generation + 1 where student_id = v_student returning generation into v_gen;
    insert into public.buddy_tombstones (student_id, generation, target_kind, target_id, reason, created_at)
      select v_student, v_gen, 'card', id, 'retention', p_now from public.buddy_cards
       where student_id = v_student and wording is not null and created_at < p_cutoff
      union all
      select distinct v_student, v_gen, 'action', action_id, 'retention', p_now from public.buddy_turns
       where student_id = v_student and text is not null and created_at < p_cutoff
      union
      select v_student, v_gen, 'action', id, 'retention', p_now from public.buddy_actions
       where student_id = v_student and message is not null and created_at < p_cutoff
      union all
      select v_student, v_gen, 'fact', id, 'retention', p_now from public.buddy_facts
       where student_id = v_student and text is not null and created_at < p_cutoff;
    update public.buddy_cards set wording = null, fingerprint = 'removed:' || id::text, text_removed_at = coalesce(text_removed_at, p_now) where student_id = v_student and wording is not null and created_at < p_cutoff;
    update public.buddy_turns set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = v_student and text is not null and created_at < p_cutoff;
    update public.buddy_actions set message = null, message_digest = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = v_student and message is not null and created_at < p_cutoff;
    update public.buddy_facts set text = null, text_removed_at = coalesce(text_removed_at, p_now) where student_id = v_student and text is not null and created_at < p_cutoff;
    v_owners := v_owners + 1;
  end loop;
  return v_owners;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array[
    'public.buddy_lineage_touched(uuid, integer, uuid, uuid)',
    'public.buddy_save_card(uuid, uuid, uuid, integer, text, jsonb, jsonb, timestamptz)',
    'public.buddy_insert_fact(uuid, uuid, text, uuid, uuid, jsonb, jsonb, integer, boolean, timestamptz)',
    'public.buddy_reserve_action(uuid, uuid, text, uuid, uuid, text, text, text, text, text, uuid, text, text, integer, integer, integer, integer, integer, timestamptz, timestamptz, uuid, uuid, timestamptz)',
    'public.buddy_complete_action(uuid, uuid, text[], text, jsonb, integer, text, text, uuid, uuid, timestamptz)',
    'public.buddy_abandon_action(uuid, uuid, timestamptz, jsonb, timestamptz)',
    'public.buddy_delete_text(uuid, text, uuid, text, timestamptz)',
    'public.buddy_expire_text(timestamptz, timestamptz)'
  ] loop
    execute format('revoke all on function %s from public, anon, authenticated', f);
    execute format('grant execute on function %s to service_role', f);
  end loop;
end;
$$;
