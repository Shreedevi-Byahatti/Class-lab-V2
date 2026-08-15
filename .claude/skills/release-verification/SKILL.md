---
name: release-verification
description: Load BEFORE shipping, merging, or calling "done"/"verified" on ANY change that touches api/, the serverless function, deploy config (vercel.json, .github/workflows), the server runtime, environment/secret wiring, or anything that could change what the DEPLOYED artifact does. Also load when a deploy has broken production or when asked to prevent a class of deploy failure. Encodes the mandatory release-readiness protocol for ClassLab — a live product used by children in real classrooms — where deploy = merge and there is no staging gate. Its one law: STATIC-GREEN IS NOT SHIPPED-WORKING. A change is not verified until the black-box eval (scripts/verify-release.mjs) passes against the ACTUALLY-DEPLOYED url — the Vercel preview before merge, prod after. Exists because of the 2026-08-08 outage (an ESM import missing .js passed typecheck/tests/build, then crashed the serverless function at load → every /api/* 500'd → every teacher locked out of prod). Contains the gate ladder, exact commands, and the rollback runbook.
---

# Release verification protocol

ClassLab is **live, used by children in real classrooms, and `deploy = merge`** —
merging to `claude/relaxed-galileo-vspgn` ships to prod in ~30–60s, and nothing
automatically gates that merge. A broken deploy is a live outage. This protocol is how
we make deploys boring.

A staging rig **does** exist (staging Supabase + the `class-lab-staging` Vercel project,
deployed from the `staging` branch; creds in `.env.staging`, and `smoke.mjs`/`flip.mjs`
take `--staging`). **Rehearse migrations, DB work and risky UX there first.** But staging
is not wired as an automatic gate on prod merges, so the ladder below still applies in
full to every deploy-affecting change.

## The one law

> **STATIC-GREEN IS NOT SHIPPED-WORKING.**
> `typecheck` + `build` + unit tests passing tells you the *source* is plausible.
> It does **not** tell you the *artifact you ship* runs on the *runtime it runs on*
> through the *interface users hit*. Only exercising the deployed thing tells you that.

The 2026-08-08 outage passed every static gate and still took prod down, because all
three axes below were violated at once. Never trust green without the black-box pass.

## The three axes (what "verify" must actually cover)

| Axis | The trap we fell into | What closes it |
|---|---|---|
| **Artifact** | tested the source, not the built/deployed function | run the deployed build, not the repo |
| **Runtime** | tested under `tsx` (lenient), shipped on **Node ESM** (strict — requires `.js` on relative imports) | exercise it on the real runtime |
| **Interface** | tested modules in isolation, never sent an HTTP request to `/api/*` | hit the real endpoints as a client |

## The gate ladder — run top-to-bottom; do NOT skip to "done"

**0. Classify.** Does the change touch `api/`, `vercel.json`, `.github/workflows`,
env/secrets, or server runtime behavior? If yes, this whole ladder is mandatory
(blast radius **C** — see CLAUDE.md §2). If it's client-only and cannot change the
served bytes' behavior, gates 1–2 + a preview eyeball suffice.

**1. Static + the ESM import guard** (cheap, deterministic):
```bash
pnpm typecheck && pnpm build
node scripts/check-api-esm-imports.mjs   # rejects extensionless relative imports in the ESM api
pnpm -F @class-lab/api test               # unit logic (runs under tsx — necessary, NOT sufficient)
```
Green here means "plausible." It is **not** permission to merge.

**2. Boot the artifact on the real runtime** (catches load-time crashes tsx hides).
The api is `"type":"module"`; Node ESM is strict where `tsx`/`tsc`(Bundler) are lenient.
Fastest signal: the compiler under the runtime's own resolution —
```bash
pnpm -F @class-lab/api exec tsc --noEmit --module nodenext --moduleResolution nodenext --skipLibCheck
```
A clean run means every relative import has its extension and the module graph is
ESM-valid. (Remediation in flight: make this the api's default resolution so plain
`pnpm typecheck` enforces it.)

**3. Black-box the DEPLOYED preview — THIS IS THE GATE THAT BLOCKS MERGE.**
Push the branch, open the PR, wait for the Vercel **preview** deployment, then:
```bash
node scripts/verify-release.mjs https://<the-preview>.vercel.app
```
It must print `✅ RELEASE OK`. It asserts the function **booted** (`/api/health` 200),
the **auth path runs** (`/api/rooms` unauth → 401, not 500), the **student route runs**
(`/api/play/hello` junk → 4xx), and the **client shell serves**. In CI the
`verify-preview` workflow runs this automatically on every **prod-project** deployment
(URLs from the `class-lab-staging` project are skipped by design — that project's own
flow is verified separately) — treat a red `verify-preview` as **merge-blocking**,
always. **If you cannot get a green
`verify-release` against the preview, you may not merge. No exceptions, no "it's a
one-liner."**

**4. Post-merge, verify PROD** (deploy = merge; confirm the real thing, don't assume):
```bash
node scripts/verify-release.mjs            # defaults to prod
node scripts/smoke.mjs                     # DB/REST/anon posture
```
Only after prod prints `✅ RELEASE OK` is the change "shipped + verified." Then ask a
human to confirm a real login where credentials are involved.

## If prod is already broken — rollback runbook (restore first, diagnose second)

1. **Restore now — Vercel Instant Rollback** (seconds): Vercel → the
   `classlab-brightchamps` project → **Deployments** → the last **Production**
   deployment from *before* the bad merge → **⋯ → Instant Rollback / Promote to
   Production**. This re-activates the last known-good immutable build (old env baked
   in), so it also cures env-changed-on-rebuild breakage. A code rollback does **not**
   undo a migration — check DB compatibility (usually old code tolerates additive DB
   changes; the retention/index migration is compatible).
2. **Diagnose from evidence** (Truth Contract): hit `/api/health` and an authed route —
   `500 FUNCTION_INVOCATION_FAILED` on *every* route = load-time crash (bad import /
   top-level throw / missing env at import). `git diff <prevprod>..<merge> -- api` and
   check for extensionless imports, default/named export mismatches, and new top-level
   side effects. Confirm Supabase/DB is up separately (`smoke.mjs`) before blaming code.
3. **Fix forward** on a hotfix branch off the *current* prod (⚠ `git fetch` first — a
   stale local `origin/prod` ref will branch you off the pre-merge tree). Run the whole
   ladder. Verify the hotfix's own preview is green **before** asking for the merge.

## Anti-patterns that caused or would recreate the incident
- "typecheck + build passed, so it's fine" → **no.** See the law.
- Testing api logic only under `tsx` and never hitting `/api/*`.
- Merging without a green `verify-release` against the preview.
- Branching a hotfix without `git fetch` (stale `origin/prod`).
- Trusting `deploy succeeded` (Vercel built) as `app works` (Vercel building ≠ the
  function booting — a crashed function still "deploys").

See the postmortem: `docs/incidents/2026-08-08-api-esm-import-crash.md`.
