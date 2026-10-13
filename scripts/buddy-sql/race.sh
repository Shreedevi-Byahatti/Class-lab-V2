#!/bin/bash
# Migration 022 concurrency rehearsal: two REAL overlapping sessions. Session 1
# reserves inside an open transaction and sleeps; session 2 arrives meanwhile.
# The advisory locks must make session 2 wait and then see the committed
# reservation (duplicate / in_flight / limit), never a second reservation.
# LOCAL THROWAWAY DATABASE ONLY (refuses any other database name).
#   PSQL="psql -h /tmp -p 55432 -U postgres -d buddy_rehearsal" bash scripts/buddy-sql/race.sh
set -euo pipefail
: "${PSQL:?set PSQL to the local rehearsal psql command}"
q() { $PSQL -v ON_ERROR_STOP=1 -qtA -c "$1"; }
[ "$(q 'select current_database()')" = "buddy_rehearsal" ] || { echo "refusing: not the local rehearsal database"; exit 1; }

S=51000000-0000-4000-8000-000000000001; S2=51000000-0000-4000-8000-000000000002; C=c1000000-0000-4000-8000-000000000001
CARD=ca100000-0000-4000-8000-000000000001; CONV=f1000000-0000-4000-8000-000000000001
FIELDS='{"name":"Pip","learnerLevel":4,"role":"new-to-topic","packetId":"plants","packetVersion":"p1","jobTemplate":"ask-first","criteria":[],"sentenceIds":["S1"],"rules":{}}'
T0="2026-10-13T10:00:00Z"; DAY="2026-10-13T00:00:00Z"; AB="2026-10-13T09:58:00Z"
q "insert into public.classes values ('$C','a1000000-0000-4000-8000-000000000001') on conflict do nothing;
   insert into public.students values ('$S','$C'),('$S2','$C') on conflict do nothing;"
q "select public.buddy_save_card('$S','$CARD',null,0,'fp','$FIELDS','{\"job\":null,\"rules\":{}}','$T0');" >/dev/null
# buddy_reserve_action(student, class, key, conversation, card, packet, version, template, purpose, mode,
#   expected_head, message, digest, est, capST, capCT, capSC, capCC, day, abandon_before, new_action, new_conv, now)
reserve() { # student key conversation(sql) action_uuid conv_uuid cap_class_turns
  echo "select public.buddy_reserve_action('$1','$C','$2',$3,'$CARD','plants','p1','buddy-tutor-v1','project','simulation',null,'q','dg',0,40,$6,20,400,'$DAY','$AB','$4','$5','$T0')->>'status';"
}
pass=0; fail=0
check() { if [ "$2" = "$3" ]; then echo "PASS: $1 ($2)"; pass=$((pass+1)); else echo "FAIL: $1 (got '$2', want '$3')"; fail=$((fail+1)); fi; }

# 1. the SAME key, two sessions at once → exactly one reservation
( $PSQL -qtA -c "begin; $(reserve $S race-same null aa100000-0000-4000-8000-000000000001 $CONV 800) select pg_sleep(1.5); commit;" > /tmp/buddy-race-1a ) &
sleep 0.4
second=$($PSQL -qtA -c "$(reserve $S race-same null aa100000-0000-4000-8000-000000000002 f1000000-0000-4000-8000-000000000002 800)")
wait
check "same key raced: session 1 reserved" "$(head -1 /tmp/buddy-race-1a)" "reserved"
check "same key raced: session 2 waited, then saw the reservation" "$second" "duplicate"
check "same key raced: one action row" "$(q "select count(*) from public.buddy_actions where idempotency_key='race-same'")" "1"

# 2. DIFFERENT keys on one conversation at once → one runs, the other is in_flight.
# First finish the race-same action (it is in flight on $CONV), as a completion would.
q "update public.buddy_actions set state='done', outcome='{}' where idempotency_key='race-same';" >/dev/null
( $PSQL -qtA -c "begin; $(reserve $S race-k3 "'$CONV'" aa100000-0000-4000-8000-000000000005 $CONV 800) select pg_sleep(1.5); commit;" > /tmp/buddy-race-2b ) &
sleep 0.4
second=$($PSQL -qtA -c "$(reserve $S race-k4 "'$CONV'" aa100000-0000-4000-8000-000000000006 $CONV 800)")
wait
check "different keys raced: session 1 reserved" "$(head -1 /tmp/buddy-race-2b)" "reserved"
check "different keys raced: session 2 is in_flight" "$second" "in_flight"

# 3. two CLASSMATES at the class cap at once → one reserved, one limit
n=$(q "select count(*) from public.buddy_actions where class_id='$C' and created_at >= '$DAY'")
cap=$((n + 1))
( $PSQL -qtA -c "begin; $(reserve $S race-c1 null aa100000-0000-4000-8000-000000000007 f1000000-0000-4000-8000-000000000007 $cap) select pg_sleep(1.5); commit;" > /tmp/buddy-race-3a ) &
sleep 0.4
second=$($PSQL -qtA -c "$(reserve $S2 race-c2 null aa100000-0000-4000-8000-000000000008 f1000000-0000-4000-8000-000000000008 $cap)")
wait
check "class cap raced: session 1 reserved" "$(head -1 /tmp/buddy-race-3a)" "reserved"
check "class cap raced: session 2 hit the class limit" "$second" "limit"

echo "race: $pass passed, $fail failed"
[ "$fail" -eq 0 ]
