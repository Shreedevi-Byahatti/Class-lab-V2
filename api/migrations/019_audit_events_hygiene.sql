-- 019_audit_events_hygiene.sql
-- P1.4 — reclaim ~146 MB and make audit_events usable as the P0.4 policy sink.
--
-- audit_events is 89% of the whole DB and effectively reader-less: the ONLY
-- reader is the policy sink (scripts/policy-log.mjs), and it reads only rows
-- with action LIKE 'policy.%'. Three autosave writers flooded the table on every
-- debounced save; the code emitting them is removed in this same PR
-- (state.upsert, play.progress.upsert, rooms.teacher_progress.upsert). This
-- migration indexes the sink's query and retention-deletes the accumulated noise.
--
-- APPLY BY HAND, AFTER CLASS (quiet window). Rehearsed on staging.
-- The DELETE removes ONLY the three reader-less autosave actions — every
-- rooms.* forensic row and every policy.* soak row is kept.
--
-- ⚠️ Disk reclaim is a SEPARATE manual step (VACUUM FULL cannot run inside a
-- migration transaction and takes a brief exclusive lock) — see step 3.

-- 1) The index the policy sink actually needs: action + recency.
create index if not exists audit_events_action_at_idx
  on public.audit_events (action, at desc);

-- 2) Retention: drop the three reader-less autosave floods (idempotent).
--    ~260k rows on prod; a single statement runs in a few seconds and does NOT
--    block new inserts (the policy sink keeps working — MVCC). Keeps rooms.*
--    forensics and every policy.* row.
delete from public.audit_events
 where action in ('state.upsert', 'play.progress.upsert', 'rooms.teacher_progress.upsert');

-- 3) THEN, as a SEPARATE statement (NOT part of a migration transaction),
--    reclaim the freed disk. Brief exclusive lock; run immediately after step 2:
--      vacuum (full, analyze) public.audit_events;
