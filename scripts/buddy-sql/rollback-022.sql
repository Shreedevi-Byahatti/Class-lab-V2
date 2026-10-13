drop function if exists public.buddy_expire_text(timestamptz, timestamptz);
drop function if exists public.buddy_delete_text(uuid, text, uuid, text, timestamptz);
drop function if exists public.buddy_abandon_action(uuid, uuid, timestamptz, jsonb, timestamptz);
drop function if exists public.buddy_complete_action(uuid, uuid, text[], text, jsonb, integer, text, text, uuid, uuid, timestamptz);
drop function if exists public.buddy_reserve_action(uuid, uuid, text, uuid, uuid, text, text, text, text, text, uuid, text, text, integer, integer, integer, integer, integer, timestamptz, timestamptz, uuid, uuid, timestamptz);
drop function if exists public.buddy_insert_fact(uuid, uuid, text, uuid, uuid, jsonb, jsonb, integer, boolean, timestamptz);
drop function if exists public.buddy_save_card(uuid, uuid, uuid, integer, text, jsonb, jsonb, timestamptz);
drop function if exists public.buddy_lineage_touched(uuid, integer, uuid, uuid);
drop table if exists public.buddy_safety_events, public.buddy_tombstones, public.buddy_facts,
  public.buddy_actions, public.buddy_turns, public.buddy_conversations, public.buddy_cards,
  public.buddy_owners;
