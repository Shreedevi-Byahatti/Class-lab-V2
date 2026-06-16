# ClassLab — Operating Model (How this should be developed & run)

**Date:** 2026-06-16
**Scope:** Not bugs (see `docs/platform-state-2026-06-16.md`) and not just the
branch plan (see `docs/deploy-flow-migration.md`). This is the **ways-of-working**:
environments, the local loop, branch/release, how AI agents fit, migrations-as-code,
config, CI, observability. It names the current model honestly and defines the target.

---

## 0. The core problem, stated plainly

**Production is served from an AI agent's working branch
(`claude/relaxed-galileo-vspgn`), edited directly, with no local development
discipline and no environment separation.** The de-facto loop today is:

> edit on the prod branch → push → look at the deployed result → repeat

That is slow, unsafe, and was the **root cause of this week's thrash.** We:
- couldn't reproduce Safari/Windows issues locally, so we theorized and shipped
  blind (the cq-font-size mis-diagnosis, multiple reverts);
- tested on Vercel previews that were either behind an auth wall or pointed at
  **production data**, so previews were neither safe nor convenient;
- pushed fixes to the branch that **deploys straight to children** before they
  were verified, then reverted live.

None of that was a tooling gap. **`pnpm dev` already works.** It was an
*operating-model* gap: nowhere safe to run, nothing gating prod, prod riding an
agent branch.

> **In AI times this matters MORE, not less.** AI agents (this one included)
> generate change fast. Without guardrails that speed lands directly in
> production. The bottleneck has shifted from *writing* code to *safely shipping*
> it — so the investment in environments, tests, and gates pays off harder, not
> softer, the more AI you use.

---

## 1. Target environment topology

Four tiers, each with its **own data and config** — never sharing a database:

| Tier | Runs where | Supabase | Purpose | Who |
|------|-----------|----------|---------|-----|
| **Local** | each dev's / agent's machine (`pnpm dev`) | local (Supabase CLI) **or** a shared **dev** project, seeded, disposable | Fast iteration, hot reload, your own browser + devtools | everyone, default workplace |
| **Preview** | Vercel, per-PR ephemeral URL | **staging** project (non-prod) | Review a change in a real deploy; shareable safely | reviewers, testers |
| **Staging** | Vercel, stable pre-prod | **staging** project | Final QA, migration dry-runs, cross-device/real-Safari checks | before release |
| **Production** | Vercel, from protected `main` | **prod** project | Live for students/teachers | merged + reviewed only |

The single rule that fixes most of today's pain: **non-prod tiers never touch
prod data.** That makes local safe to use, previews safe to share, and migrations
safe to test.

---

## 2. The local development loop (the practiced default)

This already works; it must become *where work happens*, not an afterthought.

```bash
pnpm install
cp .env.example .env.local        # point at LOCAL or DEV Supabase, not prod
pnpm dev                          # client :5173  +  api :3001 (hot reload)
pnpm -r typecheck                 # before every push
pnpm test                         # once tests exist (see §7)
```

What the loop buys that deployed-preview-testing can't:
- **Instant** iteration (hot reload) vs. a ~2-min build per change.
- **Your own devtools** — Network/Console/Elements on the actual change. (This
  session's real diagnoses came from console/network; locally that's immediate.)
- **Safe experimentation** — break things against seed data, not children's data.
- Reserve previews/staging for what they're *for*: cross-device and real-Safari
  checks you genuinely can't do on your one machine.

**Blocker to fix:** there's no local/dev Supabase and no seed data, so "local"
currently means "writes to prod." Adopt the **Supabase CLI** (§5) + a seed script
(§8) so `pnpm dev` runs against a disposable database.

---

## 3. Branch & release strategy (stop deploying from an agent branch)

| Branch | Role | Protected | Deploys to |
|--------|------|-----------|-----------|
| `main` | production source of truth | ✅ PR-only, CI-required, no force-push | **Production** |
| `develop` (optional) | integration | ✅ | Staging |
| `feat/*` (humans), `agent/*` or `claude/*` (AI) | short-lived work | — | per-PR Preview |

- **Production deploys from `main` only**, via a merged PR with CI green and human
  review. Today's `claude/...`-as-prod is the thing to unwind (fast-forward `main`
  to the current tip, switch Vercel's Production Branch to `main`, then treat
  `claude/*` as ordinary feature branches). This is **Phase 4–6 of
  `docs/deploy-flow-migration.md`** — already drafted, not yet executed.
- **`main` is currently 215 commits stale** → it is not a usable rollback point.
  Reconciling it is step one.
- **Tag releases** (`v2026.06.16`) so rollback = redeploy a previous tag, not
  "push a revert and hope."

---

## 4. AI agents in the workflow ("AI times")

AI agents are **developers, not a deploy mechanism.** The model:

- Agents work on **branches / git worktrees**, never directly on `main`/prod.
- Agents run the **local loop** (`typecheck`, `build`, `test`) and self-verify
  **before** pushing — catch errors locally, not in production.
- Agent changes go through the **same gates as humans**: CI + preview + **human
  review**. For a product used by children, a human approves anything reaching prod.
- Use agents to **accelerate within the guardrails** — write tests, fix bugs on
  branches, run audits (like the five-domain audit), draft migrations — not to
  **bypass** them.
- **Guardrails make agents safe AND fast.** The thrash this week happened because
  the agent was forced to patch prod directly; with a local loop + staging + CI,
  the same agent moves faster *and* can't expose kids to a half-fixed state.

Practical guardrails to encode: branch protection on `main`; required CI checks;
PR review required; agents restricted to non-`main` branches; a `CLAUDE.md` /
contributor guide stating "run `pnpm dev` + `typecheck` + tests before pushing;
open a PR; never push to `main`."

---

## 5. Database & migrations as code

Today: **no `supabase/` config, no CLI** — migrations are hand-pasted into the
SQL editor, there are **two divergent migration folders**, and a fresh apply of
the "authoritative" set **fails** (see audit DAT-1). That is why no one can
stand up a clean dev/staging DB.

Target:
- Adopt the **Supabase CLI**: `supabase init`, migrations in `supabase/migrations/`,
  `supabase db reset` to rebuild local from scratch, `supabase db push` to apply.
- **Consolidate** the two folders into one ordered, reproducible set; fix the
  `002_` collision and the missing `user_profiles` prerequisite; make the `people`
  view `security_invoker`.
- Migrations apply via **CI/automation**, not by hand — same SQL on every tier, so
  "works on staging" means "works on prod."
- A new dev runs `supabase start && supabase db reset && pnpm dev` and has a full,
  correct environment in minutes.

---

## 6. Config & secrets per environment

- One `.env` set **per tier** (local/dev, staging, prod) — separate Supabase
  projects and, ideally, separate AI keys with **tighter caps on non-prod**
  (already specced in `deploy-flow-migration.md`).
- `CLASSLAB_BYPASS_USER_ID` unset on staging **and** prod; confirm
  `NODE_ENV=production` on the prod deploy (the bypass fence depends on it).
- Untrack the root `.env` (placeholders today, but it invites a future leak —
  audit OPS-7). Keep `.env.example` accurate and complete (it is).
- **Fix the README** — it currently documents a *different product* (Grade 9–12
  "Superhero Comic," `server/migrations/` path that doesn't exist) rather than the
  live K-2 Robo app. Onboarding docs that lie are worse than none.

---

## 7. CI/CD gates

Today: the **only** gate is that a typecheck failure breaks the Vercel build.
No lint, no tests, no review requirement.

Target — a GitHub Action on every PR:
1. `pnpm -r typecheck`
2. `pnpm lint` (currently a stub `echo` — wire a real linter)
3. `pnpm test` (see below)
4. `pnpm build`
5. Vercel preview deploy (against **staging** Supabase) for human review.

Make these **required status checks** on `main`. No green, no merge, no deploy.

---

## 8. Testing & seed data

Today: **zero automated tests** (audit OPS-5). The money cap, auth gate, and block
execution — the highest-stakes paths — are untested.

Target (start small, highest-risk first):
- **Unit:** spend caps (`limits.ts`) actually block; auth gate (`requireAuth`,
  `playAuth`) accepts/denies correctly; markdown render; cost math.
- **Integration:** invite mint → activate → whoami; student token → progress.
- **E2E (later):** Playwright — load a project, drag a block, run, complete a level.
- **Seed script:** deterministic fixtures (a teacher, a class, students, a project
  in progress) so local/dev/CI all start from the same known state — this is also
  what unblocks a *usable* local loop.

---

## 9. Observability & rollback

Today: `console.*` only; no error tracking, no uptime check, no alerting (audit
OPS-4). A prod break mid-class is invisible until a student complains.

Target:
- **Error tracking** (Sentry) in client + API.
- **Uptime monitor** hitting the existing `/api/health`, with alerting.
- **Rollback** = redeploy the previous tagged release (Vercel keeps deploys;
  promote a known-good one) — define and rehearse it.

---

## 10. Current vs. target (gap table)

| Dimension | Today | Target |
|-----------|-------|--------|
| Where work happens | edit on prod branch → push → look | local `pnpm dev` against seeded dev DB |
| Prod deploy source | `claude/...` agent branch | protected `main`, PR-only |
| Environments | one (prod) | local · preview · staging · prod, isolated data |
| Local data | prod Supabase | local/dev Supabase + seed |
| Migrations | hand-pasted, 2 divergent folders, fresh apply fails | Supabase CLI, one reproducible set, applied by CI |
| CI gate | typecheck-breaks-build only | typecheck + lint + test + build + preview, required |
| Tests | none | risk-first unit/integration, then E2E |
| Observability | console logs | Sentry + uptime + alerting |
| Rollback | "push a revert" | redeploy previous tagged release |
| AI agents | patch prod directly | branch + PR + CI + human review, like any dev |
| Docs | README describes the wrong product | accurate onboarding + this operating model |

---

## 11. Migration path (phased, realistic)

This extends `docs/deploy-flow-migration.md` (which covers the branch/staging
mechanics) with the local-loop, migrations-as-code, and agent-workflow pieces.

1. **Make local safe** — stand up a **staging/dev Supabase**, adopt the Supabase
   CLI, consolidate migrations, add a seed script. *Now `pnpm dev` is usable and
   previews are shareable.* (Unblocks everything else.)
2. **Move prod off the agent branch** — fast-forward `main`, switch Vercel
   Production Branch to `main`, add branch protection. (deploy-flow Phases 4–6.)
3. **Add the CI gate** — typecheck + lint + minimal tests + build, required on `main`.
4. **Add observability + a rehearsed rollback.**
5. **Codify the agent/contributor workflow** (`CLAUDE.md`: local-verify → PR →
   review → merge; never push `main`).
6. **Fix the README** to describe the actual product and the real setup.

Do **1 first** — it is the keystone. Everything painful this week traces back to
"there was nowhere safe to run but production."

---

## 12. Principles for AI-era production
- **Production is sacred; everything else is disposable.** Children depend on it.
- **The default workplace is local, against fake data.** Deployed environments are
  for what local can't do (cross-device, real Safari, shareable review).
- **Every path to prod goes through the same gate** — human or AI author, no
  exceptions.
- **Speed comes from guardrails, not from skipping them.** Fast *and* safe is the
  whole point of the setup; pick neither and you get this week.
- **If you can't reproduce it, you can't fix it** — invest in local repro + seed
  data so diagnosis is observation, not guesswork.
