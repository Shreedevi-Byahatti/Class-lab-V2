# Staging App (P5-app) — setup, env manifest, isolation

*Finishes P5: stands up a running **staging app** (today staging is DB-only — `class-lab-staging`
Supabase from P5.0, no app). Everything in the active slice (P2.1 content-safety, P3.1, P3.2) is built
here and clicked on staging **before** prod, per the deploy=merge / no-prod-staging-gate rule that the
2026-08-08 outage taught us.*

## ⚠️ The one isolation risk — read first
The client reads Supabase via `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`
(`client/src/lib/supabase.ts:4-5`), and **Vite bakes those into the JS bundle at build time.** So the
staging **build** must be produced with **staging** `VITE_*` values — you cannot re-point a prod bundle
at staging. If the staging Vercel project inherits prod env, **the staging app silently reads/writes
prod.** Scope every env var to the staging project. (This is the exact landmine flagged in the plan.)

## Env manifest — set on the Vercel **staging** project
The 4 staging creds already exist locally in `.env.staging` (from P5.0):
`STAGING_SUPABASE_URL`, `STAGING_SUPABASE_ANON_KEY`, `STAGING_SUPABASE_SERVICE_ROLE_KEY`, `STAGING_DB_URL`.
Map them into the Vercel project as:

| Vercel env var | Value | Notes |
|---|---|---|
| `VITE_SUPABASE_URL` | = `STAGING_SUPABASE_URL` | **build-baked — must be staging** |
| `VITE_SUPABASE_ANON_KEY` | = `STAGING_SUPABASE_ANON_KEY` | **build-baked — must be staging** |
| `SUPABASE_URL` | = `STAGING_SUPABASE_URL` | server |
| `SUPABASE_ANON_KEY` | = `STAGING_SUPABASE_ANON_KEY` | server |
| `SUPABASE_SERVICE_ROLE_KEY` | = `STAGING_SUPABASE_SERVICE_ROLE_KEY` | server (service role — bypasses RLS) |
| `APP_ORIGIN` | the staging URL (e.g. `https://class-lab-staging.vercel.app`) | invite links + CORS; tell me once known |
| `ADMIN_EMAILS` | your admin email(s) | admin gate + who can log in |
| `FAL_KEY`, `OPENAI_API_KEY`, `ANTHROPIC_API_KEY` | **throwaway or hard-capped keys** | AI spends real money regardless of DB |
| `OPENAI_MODEL` | same as prod | |
| `RESEND_API_KEY`, `INVITE_EMAIL_FROM` | staging sender (or omit → invites just won't email) | teacher-invite emails |
| `STUDENT_SPEND_CAP_CENTS`, `TEACHER_DAILY_SPEND_CAP_CENTS`, `STUDENT_AI_CALLS_PER_HOUR`, `PLAY_HELLO_PER_IP_PER_HOUR` | **set LOW** on staging | bounds any AI spend |

*(Vercel sets `NODE_ENV` / `VERCEL` automatically. `SERVER_PORT` / `FAL_LOG_DIR` / `CLASSLAB_BYPASS_USER_ID` are local-only — skip.)*

## Vercel steps (Suneet — ~10 min · the one hand-off)
1. Vercel → **New Project** → import `loadingpeacefully/class-lab` (or **Duplicate** the prod project to inherit build settings).
2. **Production Branch = a dedicated `staging` branch** — NOT `claude/relaxed-galileo-vspgn`. So prod merges never deploy to staging and vice-versa. (I'll push a `staging` branch to build from.)
3. Add the env vars above, **scoped to this project** (all environments). **Double-check `VITE_*` = staging.**
4. Deploy → send me the staging URL. I set `APP_ORIGIN` to it and run the isolation checks below.

## Bootstrap + seed (so it's actually clickable) — I prepare, we run against staging
Staging DB has only partial schema (platform_flags + audit_events). To click the app it needs the full
schema + a login-able teacher + a demo room/student:
1. **Schema** — apply the migrations to the staging DB in order (the "full bootstrap chain from zero";
   known gap: `user_profiles` lives only in the legacy `migrations/` dir — the bootstrap includes it). I'll
   prepare the ordered bootstrap.
2. **Teacher** — Supabase invite (`generateLink`) for an `ADMIN_EMAILS` address on staging → activate → log in.
3. **Demo room + student** — one demo room (e.g. robo) + a student play-token → walk the `/play` flow.

   → I'll write `scripts/seed-staging.mjs` that runs **only against the `STAGING_*` creds** (never prod)
   for steps 2–3, plus the ordered schema bootstrap for step 1.

## Verify isolation before trusting it
- `node scripts/verify-release.mjs <staging-url>` → **5/5** (health · auth 401 · student 4xx · client shell).
- Open the staging app → confirm the network calls hit the **staging** Supabase host, not prod.
- Create a throwaway room on staging → confirm it lands in the **staging** DB, and prod row counts are unchanged.

## Then — what staging unblocks
- **PR #79 (P2.1)**: click a demo student → `/projects/comic-origin` (grid + deep-link) → confirm redirect. Then merge.
- **P3.1 / P3.2**: build → click on staging → merge. Every future SQL rehearses here first (the P6+ gate).
