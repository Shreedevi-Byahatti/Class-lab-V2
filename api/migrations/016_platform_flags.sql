-- ════════════════════════════════════════════════════════════════════
-- 016 — platform_flags: the REAL runtime rollback lever
--
-- WHY THIS TABLE EXISTS (and why env vars could not be it): the platform
-- plan's enforcement flips (wipe-guard, projectId checks, entitlements)
-- need a rollback measured in seconds. Vercel env-var changes apply ONLY
-- to new deployments (their docs, verbatim: "Any change you make to
-- environment variables are not applied to previous deployments"), so an
-- env flip is really flip + redeploy = minutes, same as a git revert.
-- A tiny table the API already talks to on every request, read through a
-- ~30s in-instance TTL cache, gives true seconds-grade flips and — unlike
-- Vercel Edge Config — rehearses identically on the staging rig.
-- (Platform plan P0.3; expert-review amendment A2 in
-- docs/platform-foundations/03-expert-review.md.)
--
-- DISCIPLINE: flips happen ONLY via scripts/flip.mjs, which records a
-- policy.flag.flip row in the audit sink and runs the smoke suite. A raw
-- UPDATE in the SQL editor works in an emergency but leaves no trail —
-- use the script.
--
-- Additive and inert: nothing reads this table until the P0 code PR
-- lands, and that code treats "table absent" the same as "all defaults"
-- (the 012 pattern), so this SQL and that PR can land in either order.
-- ════════════════════════════════════════════════════════════════════

create table if not exists public.platform_flags (
  key         text primary key,
  enabled     boolean not null default false,
  -- who/why, for the audit trail the env-var approach never had
  updated_by  text,
  note        text,
  updated_at  timestamptz not null default now()
);

-- The four flags this cycle defines. Inserting them disabled makes the
-- flag inventory visible in the table itself (no hidden defaults), and
-- ON CONFLICT keeps re-runs harmless.
insert into public.platform_flags (key, enabled, note) values
  ('CLASSROOM_CREATE_ADMIN_ONLY', false, 'P1: classroom creation restricted to admins (policy: permanent once on)'),
  ('WIPE_GUARD_ENFORCE',          false, 'P1: reject un-hydrated clearing writes (warn-mode until soak passes)'),
  ('PROJECTID_ENFORCE',           false, 'P4->P6: unknown project ids rejected at room/lesson/unlock routes'),
  ('ENTITLEMENT_ENFORCE',         false, 'P6: course entitlement checks return 403 instead of logging')
on conflict (key) do nothing;

-- RLS: the flags are not secret, but there is no reason to expose them to the
-- public anon key (same class of leak 017 closes). Service-role bypasses RLS,
-- so the API reader is unaffected; anon simply gets []. Rehearsed on staging.
alter table public.platform_flags enable row level security;

-- Verify (paste after running):
--   select key, enabled, updated_at from public.platform_flags order by key;
--   → 4 rows, all enabled=false.
