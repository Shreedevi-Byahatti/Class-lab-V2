# PR-6: the real portfolio server (draft, not applied)

Status: **built and tested locally, 2026-11-02. Nothing applied, deployed or pushed to staging.**
Decisions: P-26 (normalized tables, the TypeScript engine decides, one atomic save per
child) and P-27 (a generated API-local copy of the engine, with a drift check).

## What is here

| Piece | Where | What it does |
|---|---|---|
| Migration draft | `NNN_portfolio.sql` | Five tables: walls, retired links, pieces, versions and reports. RLS is on with no policy. `portfolio_commit` is executable by `service_role` only. A private `portfolio-frozen` bucket. |
| Rollback | `NNN_portfolio.down.sql` | Drops only what the draft adds. Destructive: back up first. |
| SQL tests | `NNN_portfolio.test.sql` | 8 assertions, run by the dry-run script. |
| Dry-run | `scripts/portfolio-migration-dryrun.sh` | A throwaway local Postgres 16. Applies the draft twice, runs the tests, rolls back, re-applies. |
| Engine copy | `api/_portfolio/core/`, `lessons.generated.ts` | Written by `scripts/gen-api-portfolio.mjs`. `--check` runs inside `validate:lessons` (via `portfolio-piece-check.mjs`). |
| Routes | `api/_portfolio/routes.ts` | The demo server's paths and shapes, over `PortfolioDb`. |
| Storage | `api/_portfolio/supabaseDb.ts` | `PortfolioDb` on Supabase (the service role; every query filters by child, class or teacher). |
| Route tests | `api/_portfolio/routes.test.ts` | Run over HTTP against `memoryDb.ts`, which keeps `portfolio_commit`'s promises. In `pnpm -F @class-lab/api test`. |
| Mount | `api/index.ts` | `if (process.env.PORTFOLIO_API === "1")`, before `/api/play` and `/api/rooms`. |

## How a request works

1. Load the rows the request needs: one child's, plus the class's walls for taken
   names, or a room's.
2. Let the engine apply its rule.
3. `rows.ts` `changes()` turns the difference into **one child's** save. A request
   that changed two children's rows throws: every portfolio write is one child's.
4. `portfolio_commit` saves it in one transaction, checking the wall's `rev`. On a
   conflict (another save landed first), the route reloads and runs once more. A
   second conflict answers 409 `busy`.

## Verified (local only)

- `bash scripts/portfolio-migration-dryrun.sh`: the draft applies twice; 8/8 SQL
  assertions pass; the rollback removes every table; the draft re-applies. The
  assertions cover: a stale save refused (40001); one pending and one live version
  per piece; the old live version replaced in one save; wall names unique per
  class; foreign rows refused; bad link ids refused; anon reads nothing and cannot
  execute the save.
- `api/_portfolio/routes.test.ts`, 5/5 over HTTP:
  - the full child → teacher → parent → public story, then favourite, hide and show;
  - a solve-time program wins over a later canvas;
  - the child's own name is refused in a caption, the teacher's in a wall note;
  - room ownership; a bad parent code; a stale preview;
  - uniform public misses, with headers;
  - reports: a bad reason dropped, a good one counted;
  - a conflict retried once, then `busy`; wall names unique per class;
  - frozen images filed per child and readable only by who may see them;
  - link rotation, and the parent's stop.
- **Boot:** the API compiled with `module nodenext` and run under plain Node ESM.
  With the flag **off**, every portfolio path answers Express's plain 404, as
  before. With it **on**, the routes answer: 401 without a token, the uniform
  `{"status":"unavailable"}` miss for a bad link.
- **Gates:** `check-api-esm-imports`, `tsc --module nodenext`, API tests 116/116,
  `test:client` 470/470, `validate:lessons`, build.

## Not verified, and needed before any switch-on

1. **Staging:**
   - apply the draft to staging Supabase;
   - run the SQL tests there;
   - schema-diff staging against prod;
   - set `PORTFOLIO_API=1` on the staging project only;
   - run `portfolio-demo-flow.mjs` adapted to staging.

   The local stubs are not Supabase: the real roles, `students` and `classes`, and
   `storage.buckets`. Inserting into `storage.buckets` from SQL may need the
   Storage UI or API on hosted Supabase; check on staging.
2. **The release ladder** (`.claude/skills/release-verification`): a green
   `verify-release.mjs` against the Vercel preview before merge, and against prod
   after. The flag stays off in prod until Suneet decides.
3. **Migration number:** assigned when applied. 025-026 belong to live-AI and 027
   to PR-S; ask their owners.

## Still to build (not in this draft)

- **The client switch:** today the client shows the portfolio only when
  `VITE_CLASSLAB_DEMO=1` (`lib/portfolio/enabled.ts`). Before any switch-on,
  `/hello` and `GET /api/rooms` return `portfolio: {enabled}` from
  `PORTFOLIO_API`, and `portfolioEnabled()` reads that (PROD-DELTA §2.2).
- **D24 purge:** superseded and hidden versions purged after 90 days (a scheduled
  job, plus deleting their frozen images).
- **PR-7:** the public shell's deploy (`/p/*` and `/f` rewrites) and edge rate
  limits. The report route has only a basic per-address and per-link brake.
