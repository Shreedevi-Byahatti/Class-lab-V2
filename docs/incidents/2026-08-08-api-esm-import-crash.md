# Incident postmortem — API serverless function crash (ESM import missing `.js`)

**Date:** 2026-08-08 · **Severity:** SEV-1 (full prod API outage) · **Status:** Resolved · **Author:** Claude (platform-foundations cycle)

Blameless. The goal is to fix the *system* that let a one-character mistake reach and
take down production, not the mistake.

## Summary
A relative import missing its `.js` extension (`api/_utils/platformFlags.ts:29`,
`import supabaseAdmin from "./supabase"`) crashed the ESM serverless function **at load**.
Every `/api/*` request returned `500 FUNCTION_INVOCATION_FAILED`. Because the whole API
was down, **every teacher was logged out and unable to log back in**, mid-day near class
time. The database and Supabase Auth were never affected.

## Impact
- **Who:** all teachers (login + every authenticated action). Students' play sessions
  also rely on `/api/play/*`, so active sessions degraded.
- **Duration:** from the PR #73 production deploy until the hotfix (PR #74) deployed.
- **Data:** none lost. The crash was read-path and load-time; no writes were corrupted.

## Detection
Reported by the product owner ("every teacher is logged out and cannot log in"). **Not**
caught by any automated signal — CI was green, the Vercel deploy reported "success," and
`smoke.mjs` (which tests Supabase REST directly, not the API function) passed. This is the
core detection gap: **nothing exercised the deployed API function.**

## Root cause
`api` is an ESM package (`"type": "module"`). Node's ESM loader **requires** explicit file
extensions on relative import specifiers. `platformFlags.ts` imported `"./supabase"`
without `.js`, so the module threw `ERR_MODULE_NOT_FOUND` when Node loaded it. Since
`api/index.ts` imports the whole route tree at module top-level, one failing import means
the **entire function fails to initialize** → 500 on every route, including `/api/health`.

The bug was **dormant for the life of P0.3**: `platformFlags.ts` was only ever loaded by
scripts and its unit test (run under `tsx`, which resolves extensionless specifiers
leniently). **P1.2** wired `flag()` into `rooms.routes.ts`, so the deployed function
imported `platformFlags` for the first time on the PR #73 deploy — and crashed.

## The five whys
1. Why did prod go down? Every `/api/*` returned 500. → The serverless function crashed at load.
2. Why did it crash at load? A relative import (`./supabase`) lacked the `.js` extension Node ESM requires.
3. Why didn't the gates catch it? `tsc` uses `moduleResolution: "Bundler"` (extension-optional) and the api tests run under `tsx` (lenient). Both tolerate what the **runtime** rejects.
4. Why did no gate exercise the runtime? CI only typechecks + builds the **client** and runs api **unit** logic; it never boots the api on Node ESM, and never sends an HTTP request to a deployed `/api/*`.
5. Why wasn't the deploy verified before it served traffic? "Deploy = merge," the Vercel preview was available but **its `/api` was never hit**, and "Vercel build succeeded" was mistaken for "the app works." A built function that crashes at load still "deploys."

**Systemic cause:** we verified the *source* on a *lenient dev runtime* in *isolation*, and
shipped the *artifact* on the *strict prod runtime* behind a *real HTTP interface* — and
had no gate spanning that gap.

## What went well
- Fast, evidence-led diagnosis: ruled out auth (anon key matched, Supabase Auth accepted
  it), DB (`teachers` 121 rows intact, smoke 6/6), and env (deployed client pointed at the
  correct project) **before** touching code — then pinpointed the load-time crash via a
  direct `/api/rooms` probe (`500` not `401`).
- The one-line fix was low-risk and independently correct (matches every other import;
  `supabase.ts` has a default export).
- No data loss; the P1.4 retention migration was compatible with rollback.

## What went wrong / contributing factors
- **The Truth Contract was under-applied at the deploy boundary.** "CI green + Vercel
  deployed" was treated as "verified." It wasn't — the deployed function was never run.
- **Staging was DB-only.** There was no place the *application* ran on a prod-like runtime,
  so the runtime mismatch had nowhere to surface pre-prod.
- **A stale `origin/prod` ref** briefly sent the first hotfix attempt to the wrong base
  (pre-merge tree); caught immediately via `git fetch`, but it added minutes.

## Resolution
`api/_utils/platformFlags.ts` → `import supabaseAdmin from "./supabase.js"` (PR #74),
merged + deployed. Verified on live prod: `/api/health` 200, `/api/rooms` unauth → 401
(was 500), `/api/play/hello` junk → 4xx, `smoke.mjs` 6/6.

## Remediations (the system, so this class cannot recur)
| # | Action | Type | Status |
|---|---|---|---|
| R1 | **Release-readiness eval** `scripts/verify-release.mjs` — black-box asserts the deployed artifact serves correct responses (health boots, auth 401-not-500, student 4xx, client shell). Runnable against any preview or prod. | detect | ✅ built + proven (5/5 vs prod; fails on a 500) |
| R2 | **ESM import guard** `scripts/check-api-esm-imports.mjs` — rejects extensionless relative imports in the ESM api; wired into the CI `gates` job. | prevent | ✅ built + proven (catches the exact incident line) |
| R3 | **`verify-preview` CI workflow** — runs R1 against every Vercel deployment (`deployment_status`), preview + prod. | prevent (gate) | ✅ built |
| R4 | **`release-verification` skill** — mandatory protocol for any api/deploy change; "static-green ≠ shipped-working"; gate ladder + rollback runbook. | prevent (process) | ✅ written (`.claude/skills/release-verification`) |
| R5 | Fix the two extensionless imports in `platformFlags.test.ts`. | prevent | ✅ done |
| R6 | **Make the compiler match the runtime** — adopt `moduleResolution: "NodeNext"` for the api so plain `pnpm typecheck` errors (`TS2835`) on a missing extension. Verified clean except the two test imports (R5); adopt deliberately, gated by R3. | prevent (deepest) | ☐ follow-up |
| R7 | **Require `verify-preview` in branch protection** so a red preview eval blocks merge. | prevent (enforce) | ⊘ deferred — blocked by private-fork network (see below) |
| R8 | **Stand up a staging *app* deploy** so the application runs on a prod-like runtime before prod (currently staging is DB-only). | prevent (defense-in-depth) | ☐ planned (P5) |
| R9 | **Enable Vercel "Protection Bypass for Automation"** + add the secret as GitHub `VERCEL_AUTOMATION_BYPASS_SECRET`, so `verify-preview` can reach protected (SSO-gated) preview URLs. Surfaced by dogfooding R3 on the reliability PR itself — the eval hit Vercel's auth page instead of the app. `verify-release.mjs` now sends the bypass header and fails loudly + actionably without it. | prevent (enable) | ✅ done (2026-08-09; verify-preview green on preview #75) |

## Owner actions / decisions
- **R9 — done (2026-08-09):** Vercel "Protection Bypass for Automation" enabled and
  `VERCEL_AUTOMATION_BYPASS_SECRET` added to GitHub Actions; `verify-preview` proven green on
  the preview for PR #75.
- **R7 — deferred, blocked by the fork relationship (decided 2026-08-09):**
  `loadingpeacefully/class-lab` is a **private fork** of `paul2lol/class-lab`. GitHub gates
  protected-branches (and fork detachment) on the **upstream network**, not the fork owner's
  plan — so branch protection cannot be enabled here even on GitHub Pro (both the classic
  branch-protection and the rulesets REST endpoints return `403 "Upgrade to GitHub Pro or make
  this repository public"`; GitHub Support's assistant confirms detaching a *private* fork
  requires the **upstream owner's** permission, which we don't have). **Decision: keep it as a
  fork** and rely on the compensating controls — **R9 `verify-preview`** (green/red status on
  every deployment), the **release-verification skill**, and the **solo-merger** discipline.
  Revisit R7 only if the repo is ever detached into a standalone repository.
