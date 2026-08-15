# Deployment flow migration — staging + production

> # ⚠️ SUPERSEDED — DO NOT EXECUTE
>
> **Status: HISTORICAL, as of 2026-08-15. Written 2026-06-15; never executed.**
>
> Every goal in this document was met by a **different route** than the one below:
> CI exists (`.github/workflows/ci.yml`, `verify-preview.yml`), a staging Supabase +
> a `class-lab-staging` Vercel app went live on 2026-08-10 (deploying from the
> `staging` branch), and the `feat/* → develop → main` model was abandoned. There is
> no `develop` branch and prod still deploys from `claude/relaxed-galileo-vspgn`.
>
> **The specific danger:** Phase 8 instructed renaming `claude/relaxed-galileo-vspgn`.
> **That is the live production branch** (Vercel's Production Branch). The earlier
> phases that would have made the rename safe never ran, so following this document
> today takes the site down. Phase 8 has been removed.
>
> Current truth: `docs/platform-foundations/STATUS.md` and `PLAN.md`.
> Retained only as a record of the reasoning.

**Owner (historical):** Suneet (Vercel/Supabase UI work) + Claude (git/GitHub work).
**Last touched:** 2026-06-15.

---

## TL;DR — where we are

Today the live site (`classlab-brightchamps.vercel.app`) deploys directly
from `claude/relaxed-galileo-vspgn`. Every push hits teachers in ~30s with
no preview, no review, no rollback discipline. `main` is 195 commits stale
and doesn't even contain the Robo project.

This plan moves to: `feat/*` → `develop` (staging) → `main` (production),
with a separate Supabase project for staging and PR-gated merges. Built
for **zero teacher impact until Phase 6** (the production-branch swap).

---

## Decisions proposed by this plan — NONE of them were adopted as written

*(Section retitled 2026-08-15. It previously read "Decisions already made", which is false:
this plan was never executed. What actually shipped is in the right-hand column.)*

| Proposed | What actually happened |
|---|---|
| Branch model `feat/*` → `develop` → `main` | **Abandoned.** No `develop` branch exists. Model is `agent/*` → PR → `claude/relaxed-galileo-vspgn`. |
| B1: separate Supabase project for staging | **Adopted, later and differently** — staging Supabase live 2026-08-10, creds in `.env.staging`. |
| Reuse prod AI keys on staging with tighter caps | Not implemented as described; caps live in `api/_utils/limits.ts`. |
| CI: GitHub Actions typecheck + build on PR | **Superseded by something stronger** — `.github/workflows/ci.yml` also runs `validate:lessons`, the ESM import guard, the teacher-key eval and three headless playtests; `verify-preview.yml` black-boxes the deployed artifact. |
| ~~Archive `claude/relaxed-galileo-vspgn` → `archive/…`~~ | **NEVER DO THIS.** That is the live production branch. Instruction removed 2026-08-15 — see the Phase 8 note below. |

---

## Reality check (audit findings — don't forget these)

- **There IS a real backend** (`api/` = Express + Supabase). Staging needs its
  own database or test traffic pollutes prod.
- **Vite client env vars (`VITE_*`) are baked at build time.** Staging build
  must point at staging Supabase or it'll write to prod.
- **`pnpm dev` already works locally** — `.env.example` documents everything.
  The missing piece is just adopting the habit.
- **No `.github/workflows/`** exists. CI is from-scratch.
- **Vercel's "Preview" is one bucket.** All non-prod branches share Preview
  env vars (unless on a paid plan with branch-scoped vars). For our case,
  fine — `develop` and all `feat/*` previews share the staging Supabase.
- **`CLASSLAB_BYPASS_USER_ID` MUST be unset** on staging AND production.
- **11 hand-written SQL migrations** in `api/migrations/`, applied manually
  via the Supabase SQL Editor (no Supabase CLI config in the repo). Two
  files share the `002_` prefix — small smell, not blocking.

---

## Runbook

### Phase 1 — Inventory (YOU, ~10 min) ⬅️ START HERE TOMORROW

1. **Vercel** → Project `classlab-brightchamps` → Settings → **Environment
   Variables** → screenshot or list **all variable names** (not values).
   I just need names so I can confirm nothing's missing from the staging set.
2. **Vercel** → Settings → **Domains** → note any custom domain (e.g.
   `classlab.brightchamps.com`) and which one is "Primary."
3. **Vercel** → Settings → **Git** → confirm "Production Branch" (likely
   `claude/relaxed-galileo-vspgn`).
4. **Supabase** → which project is current production? Note its URL.
5. **Send Claude** the env var name list + custom domain info.

### Phase 2 — Stand up staging Supabase (YOU, ~30 min)

6. **Supabase Dashboard** → New Project → `classlab-staging`. Free tier OK.
   Same region as prod.
7. Once provisioned, grab from Project Settings → API:
   - `Project URL` → `SUPABASE_URL`
   - `anon public` → `SUPABASE_ANON_KEY` (and `VITE_SUPABASE_ANON_KEY`)
   - `service_role` → `SUPABASE_SERVICE_ROLE_KEY` ⚠️ treat as a password
8. **Apply migrations** in SQL Editor, in this exact order. After each,
   check Results tab for errors before moving on:
   1. `001_classroom.sql`
   2. `002_rooms.sql`
   3. `002_slug_rename_robo.sql`
   4. `003_blocks_by_task.sql`
   5. `004_library_and_states.sql`
   6. `005_completed_at_and_slug_fix.sql`
   7. `006a_org_projects_audit.sql`
   8. `006b_backfill.sql`
   9. `006c_tighten.sql`
   10. `006d_role_backfill.sql`

### Phase 3 — Vercel Preview env vars (YOU, ~15 min)

Vercel → Settings → Environment Variables. For each below, **Add Variable**
with the **Preview** environment checked (uncheck Production):

| Variable | Value |
|---|---|
| `SUPABASE_URL` | staging project URL |
| `SUPABASE_ANON_KEY` | staging anon |
| `SUPABASE_SERVICE_ROLE_KEY` | staging service role |
| `VITE_SUPABASE_URL` | staging URL (same) |
| `VITE_SUPABASE_ANON_KEY` | staging anon (same) |
| `APP_ORIGIN` | `https://classlab-staging.vercel.app` (will alias in Phase 5) |
| `FAL_KEY` | **reuse prod** |
| `OPENAI_API_KEY` | **reuse prod** |
| `OPENAI_MODEL` | `gpt-4o-mini` |
| `ANTHROPIC_API_KEY` | **reuse prod** |
| `ADMIN_EMAILS` | your email (staging owner) |
| `STUDENT_AI_CALLS_PER_HOUR` | `10` (tighter than prod's 30) |
| `STUDENT_SPEND_CAP_CENTS` | `20` (tighter than prod's 50) |
| `TEACHER_DAILY_SPEND_CAP_CENTS` | `200` (tighter than prod's 1000) |
| `PLAY_HELLO_PER_IP_PER_HOUR` | `120` |

**DO NOT set** `CLASSLAB_BYPASS_USER_ID` on staging or prod.

Production env vars: don't touch.

### Phase 4 — Git/branch setup (CLAUDE, ~5 min)

When you give the go-ahead:

11. Fast-forward `main` → `claude/relaxed-galileo-vspgn` tip. No Vercel
    impact — prod still tracks `claude/...`.
12. Create `develop` from `main`.
13. Push both. Vercel auto-builds a preview for `develop` using the new
    Preview env vars (staging Supabase).

### Phase 5 — Verify staging works (YOU, ~15 min)

14. **Vercel** → Deployments → find the new `develop` build → Visit.
15. **Add staging alias**: Vercel → Settings → Domains → add
    `classlab-staging.vercel.app` → assign to `develop` branch.
16. On the staging URL: sign up a fresh test teacher account.
17. **Verify in Supabase** the row landed in *staging* Supabase, NOT prod.
    If it landed in prod, env vars are wrong — STOP and fix before continuing.
18. Run a short lesson. Generate one small AI image (tiny FAL credit).
    Confirm it works end-to-end.

### Phase 6 — Production-branch swap — ⛔ DO NOT RUN

> **This step is unsafe today and its safety condition no longer holds.**
> Step 20 swaps Vercel's Production Branch to `main` on the assumption that step 11
> first fast-forwarded `main` to the prod tip. **Step 11 was never run.** `main` is now
> **hundreds of commits stale** and does not contain most of the live product, so
> performing the swap would deploy a months-old build to real classrooms.
> Left here as a record of the plan; do not execute any part of it.

19. ~~Pick a low-traffic window (early morning weekday, or weekend).~~
20. ~~**Vercel** → Settings → Git → change Production Branch from
    `claude/relaxed-galileo-vspgn` → `main`. Because steps 11+ made `main`
    identical to the `claude/...` tip, the rebuild is byte-identical for
    teachers.~~ — the premise is false; see the warning above.
21. ~~Watch the new prod deployment go Ready. Test the production URL.~~
22. ~~If custom domain exists, confirm it still routes to prod.~~

### Phase 7 — Lock the doors (CLAUDE, ~15 min)

23. Open a tiny PR (e.g. comment update) feat → develop, test the flow.
24. Add **GitHub branch protection** on `main` and `develop`: PR required,
    no force push, no direct push.
25. Add **GitHub Actions** workflow: on PR run `pnpm typecheck && pnpm build`.
    Make it a required status check on `main`.

### Phase 8 — REMOVED 2026-08-15

Step 26 instructed renaming `claude/relaxed-galileo-vspgn` to an `archive/*` name. That
branch is **production**. The rename was only ever safe as the last step of a migration
whose earlier phases were never run, so the instruction has been deleted rather than left
for someone to follow in good faith. Do not reinstate it.

---

## What Claude can / can't do

| Can | Can't |
|---|---|
| Git ops, file changes, commits, branches | Vercel Dashboard (env vars, prod-branch swap, domains) |
| GitHub MCP: PRs, branch protection, Actions YAML | Supabase Dashboard (create project, run migrations, rotate keys) |
| Read code, write runbooks | Anything requiring auth into a third-party console |

---

## Resume tomorrow

**First action:** Phase 1 (you). Once Phase 1 lands, Claude confirms the
env-var coverage. Then Phase 2 (you). Then ping Claude for Phase 4.
