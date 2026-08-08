-- ════════════════════════════════════════════════════════════════════
-- 018 — tag the canary fixtures type='test' (P0.5, amendment B3/C4)
--
-- WHAT: mark the 5 July-6 test students as type='test' so post-release
-- smoke.mjs can write to them AND so they are excluded from paid metrics
-- STRUCTURALLY (by type), not by name-matching "Test Kid" — the latter is
-- what let them pollute July's paid-conversion numbers.
--
-- WHY IT'S SAFE (verified against prod code):
--   * playAuth.ts:84 maps any non-'paid' type to 'demo' behavior, so these
--     rows simply behave as demo students in-app (correct for test rows).
--   * They are currently type='paid' test kids in type='classroom' test
--     rooms that no real class uses — flipping them removes 5 fake "paid"
--     students from every metric that counts by type.
--   * Idempotent; reversible (set back to 'paid' if ever needed).
--
-- APPLYING THIS IS SUNEET'S SIGN-OFF on the narrow canary-write policy:
-- smoke.mjs --write may thereafter touch ONLY rows where type='test'.
-- Recommend running AFTER class hours (5-row write; trivial, but no reason
-- to touch prod mid-class).
-- ════════════════════════════════════════════════════════════════════

update public.students
set    type = 'test'
where  id in (
  '233d9e5e-e934-4ea3-9295-3a9fcae2734a',  -- Test Kid (g1)
  'b4e71a01-0cb2-477f-b238-380bbd822363',  -- Test Kid 1 (g1)
  '28c5f14c-dc80-4c9b-83e7-4f6c432c045e',  -- Test Kid 2 (g2)
  '414a664e-69f9-40f2-9c02-bfe17d61077b',  -- Test Kid 1 (g1)
  'ab13638d-40c4-416c-8102-0b1b400ea169'   -- Test Kid 2 (g2)
);

-- Verify (paste after running) — should show 5 rows, all type='test':
--   select id, name, type from public.students where type = 'test' order by name;
