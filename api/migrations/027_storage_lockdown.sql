-- ════════════════════════════════════════════════════════════════════
-- 027 — close listing and cross-account writes on the class-lab bucket
--
-- WHY: 004_library_and_states.sql:62-81 gave storage.objects four policies
-- for the `class-lab` bucket:
--   "class-lab public read"  SELECT  using (bucket_id = 'class-lab')
--   "class-lab auth write"   INSERT  … and auth.role() = 'authenticated'
--   "class-lab auth update"  UPDATE  … and auth.role() = 'authenticated'
--   "class-lab auth delete"  DELETE  … and auth.role() = 'authenticated'
-- The SELECT policy has no role condition, so the anon key (shipped in every
-- client bundle as VITE_SUPABASE_ANON_KEY) can call the storage LIST API and
-- enumerate every object: children's lesson outputs (Grades 6-8 agent cards
-- name a real person), children's uploads, and teachers' files. The three
-- write policies let ANY signed-in teacher overwrite or delete ANY object,
-- including another class's children's work.
--
-- WHY IT IS SAFE TO DROP THEM:
--   - Every server read and write goes through api/_utils/storage.ts, which
--     uses the service-role client (api/_utils/supabase.ts default export).
--     Service role bypasses RLS, so uploads, lists and deletes keep working.
--   - The client never calls Supabase storage (no `.storage.from` in client/src).
--   - The bucket stays PUBLIC, so the public object URLs the app hands out
--     (play.routes.ts getPublicUrl) keep working without a SELECT policy.
--     Only listing (and authenticated API writes) close.
--   scripts/storage-probe.mjs proves all three on staging before prod.
--
-- NOT CHANGED: objects stay readable by anyone holding their exact URL.
-- Paths carry a random student or user uuid, so they are not guessable once
-- listing is closed. Making the bucket private is a larger change (signed
-- URLs everywhere) and is not part of this migration.
--
-- NUMBER: 022-024 are Buddy (applied on staging) and 025/026 are reserved for
-- live AI, so this takes 027 although it ships to prod first.
--
-- REVERSIBLE: the rollback at the bottom recreates 004's policies exactly.
-- Apply by hand: staging first, run the probe, then prod, run the probe.
-- ════════════════════════════════════════════════════════════════════

begin;

drop policy if exists "class-lab public read" on storage.objects;
drop policy if exists "class-lab auth write"  on storage.objects;
drop policy if exists "class-lab auth update" on storage.objects;
drop policy if exists "class-lab auth delete" on storage.objects;

commit;

-- ── VERIFY (read-only; run after applying) ──────────────────────────
-- Expect 0 rows:
--   select policyname, cmd, roles
--   from pg_policies
--   where schemaname = 'storage' and tablename = 'objects'
--     and policyname like 'class-lab%';
-- Expect public = true (the bucket stays public for URL reads):
--   select id, public from storage.buckets where id = 'class-lab';
-- Then: node scripts/storage-probe.mjs --staging   (or --prod)

-- ── ROLLBACK (recreates 004_library_and_states.sql:67-81 exactly) ───
-- begin;
-- create policy "class-lab public read"
--   on storage.objects for select
--   using (bucket_id = 'class-lab');
-- create policy "class-lab auth write"
--   on storage.objects for insert
--   with check (bucket_id = 'class-lab' and auth.role() = 'authenticated');
-- create policy "class-lab auth update"
--   on storage.objects for update
--   using (bucket_id = 'class-lab' and auth.role() = 'authenticated');
-- create policy "class-lab auth delete"
--   on storage.objects for delete
--   using (bucket_id = 'class-lab' and auth.role() = 'authenticated');
-- commit;
