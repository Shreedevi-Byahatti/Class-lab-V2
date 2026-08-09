-- ════════════════════════════════════════════════════════════════════
-- 017 — close the anon-key readable leaks (security hotfix)
--
-- FOUND 2026-08-07 by probing prod with the PUBLIC anon key (the one that
-- ships in the client bundle): three tables returned real rows to anyone.
-- Supabase's own advisor flagged the same as "RLS Disabled in Public".
--
--   student_progress_backup_20260706  (~215 rows) — child progress + student UUIDs
--   student_progress_bak_013          (~242 rows) — same
--   bug_reports                       (~79 rows)  — user-submitted content
--
-- Every LIVE table (students, student_progress, teachers, classes, …) was
-- already RLS-protected and returned [] to anon — verified in the same sweep.
-- Only these three (two dead backups + bug_reports) leaked.
--
-- WHY THIS IS SAFE, and verified so:
--   * The app's API uses the SERVICE-ROLE key, which BYPASSES RLS — so
--     enabling RLS changes nothing for the running product.
--   * bug_reports is written only by supabaseAdmin (service role) in
--     api/_utils/bugReport.ts:62 — no client path uses the anon key on it.
--   * the backup tables are referenced NOWHERE in client/api/scripts.
--   * RLS-on with NO policy = deny-all to the anon & authenticated roles;
--     service-role still reads/writes freely.
--   * Rehearsed on staging: before → anon reads; after enable → anon [],
--     service still reads; disable → anon reads again (reversible).
--
-- REVERSIBLE: `alter table <t> disable row level security;` restores the
-- prior (leaky) state. Non-destructive: no data is touched.
-- The backup tables themselves are slated for DROP in P9; this secures them
-- in the meantime.
-- ════════════════════════════════════════════════════════════════════

alter table public.student_progress_backup_20260706 enable row level security;
alter table public.student_progress_bak_013          enable row level security;
alter table public.bug_reports                        enable row level security;

-- Verify (paste after running) — all three should now return 0 to anon.
-- Easiest check is from the app side: re-run the anon sweep; these flip to [].
--   select relname, relrowsecurity
--   from pg_class
--   where relname in
--     ('student_progress_backup_20260706','student_progress_bak_013','bug_reports');
--   → relrowsecurity = true for all three.
