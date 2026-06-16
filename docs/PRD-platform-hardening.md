# Technical PRD — ClassLab Platform Hardening & Safe-Delivery

| | |
|---|---|
| **Status** | Draft for approval |
| **Version** | 1.0 · 2026-06-16 |
| **Owners** | `CC` = Claude (engineering) · `YOU` = Suneet (product/infra approvals) |
| **Supersedes/absorbs** | `execution-plan.md` (phasing), `operating-model.md` (ways of working), `deploy-flow-migration.md` (branch mechanics) |
| **References** | `platform-state-2026-06-16.md` (the deep audit — line-level findings) |

---

## 1. Executive summary

ClassLab is a **live, in-classroom coding product for children (K-2)** whose
*application* is in decent shape but whose **delivery, money-safety, and
resilience scaffolding is not**. Production is served from an AI agent's working
branch, edited directly, with no safe local environment, no CI gate, no tests, no
observability, and a real (audited) money leak. This PRD specifies the work to
make ClassLab **safe to change** — so that no change, human- or AI-authored,
reaches children unverified — and details current state, requirements, the target
operating model, the validation framework, and a phase-by-phase delivery plan with
matching checklists and a confirm-before/confirm-after protocol.

**Primary outcome:** *"A bad change is caught before kids see it; if one slips, we
know within minutes and roll back."*

---

## 2. Problem statement & motivation

This week's cross-device firefight exposed the operating model, not just bugs: we
diagnosed blind (no local repro), tested on prod-data previews, and shipped fixes
to the kids' branch before verifying — then reverted live. The root cause is
**there is nowhere safe to work but production.** Separately, a five-domain audit
found money and resilience exposures more serious than anything we chased.

---

## 3. Goals & non-goals

### Goals
- G1 — Safe, reproducible **local development** against disposable data.
- G2 — **Environment isolation**: non-prod never touches prod data.
- G3 — **Gated delivery**: prod only via reviewed, CI-passing PRs to a protected `main`; one-step rollback.
- G4 — **Regression safety**: tests + smoke suite + visual regression + AI evals.
- G5 — **Money correctness**: accurate AI accounting, idempotent charges, durable caps.
- G6 — **Resilience & observability**: error tracking, uptime, cost alerts, incident runbook.
- G7 — **AI-era hygiene**: agent memory, ADRs, handoff, the Release Gate enforced.
- G8 — **Governance**: child-data privacy, backups, security/a11y baselines.

### Non-goals (explicitly out of scope for this PRD)
- New product features (sharing, new lessons) beyond what's needed to de-risk.
- The full fluid-typography rewrite (tracked, deferred behind a flag).
- A multi-region/HA infra rebuild — current Vercel+Supabase scale is fine.

---

## 4. Current state (as-is)

### 4.1 Architecture
React+Vite SPA (Zustand persisted, Blockly bundled, Pyodide via CDN, self-hosted
fonts) · single Express function on Vercel serverless (`api/_routes/*`) · Supabase
(Postgres+Auth+Storage, server uses service-role + manual owner-scoping) · AI via
OpenAI/Anthropic/FAL behind spend caps · two auth models (teacher Supabase
invite-only via email-free `generateLink`; student `/play/<token>`).

### 4.2 Audit summary (full detail in `platform-state-2026-06-16.md`)
- **Sound:** no SQLi, no client-side secrets, RLS on every table, correct
  owner-scoping, server-side admin gate, gated invite re-mint, clean disabled
  `applab` route.
- **Money (P0/P1):** video accounting leak (flat 50¢ vs 70-80¢; unrecorded if no
  poll); `/video/poll` double-charge (no idempotency); spend/rate caps in
  per-instance memory on serverless.
- **Resilience (P0/P1):** no React error boundary (one throw white-screens the
  app); no error tracking/uptime; zero tests; Pyodide CDN is a silent SPOF.
- **Data (P1):** fresh-env migration apply **fails** (`user_profiles` only in the
  dead `migrations/` dir); `people` view PII one bad GRANT from leaking; destructive
  migration ordering unenforced; `002_` prefix collision; README path wrong.
- **Delivery (P1):** single branch dev+prod; CI = typecheck-breaks-build only; no
  staging; prod-data previews; no rollback; `main` 215 commits stale.
- **Content/UX (P2):** markdown `**bold**` leak in instructions/hints; CSS `zoom`
  breaks Blockly hit-targets (confirms the Windows auto-fit risk); Windows DPI
  cramping; teacher email blocked by Supabase built-in rate limit (mint-link workaround).

### 4.3 Operating-model gaps
`pnpm dev` works but isn't used (no safe data); no Supabase CLI/migrations-as-code;
no agent memory/ADRs/handoff; README describes a *different product* (Grade 9-12
Superhero Comic).

---

## 5. Requirements (traceable)

| ID | Requirement | Goal |
|----|-------------|------|
| R1 | Reproducible local env: disposable DB, seed, hot reload | G1 |
| R2 | Staging Supabase; non-prod never touches prod data | G2 |
| R3 | Migrations-as-code: apply clean from zero, schema-diff verified, backward-compatible (expand/contract), backup before destructive | G2,G8 |
| R4 | Prod deploys only from protected `main` via reviewed CI-passing PR; tagged releases; one-step rollback | G3 |
| R5 | CI gate required on `main`: typecheck+lint+test+build+preview | G3 |
| R6 | Regression safety: risk-first unit/integration tests + smoke suite + visual regression | G4 |
| R7 | Release Gate enforced on every change by risk tier, rollback documented | G3,G7 |
| R8 | AI eval flows: quality + **safety (kids)** + cost regression for any AI change | G4 |
| R9 | Observability: error tracking, uptime, cost alerts; incident runbook + rehearsed rollback | G6 |
| R10 | Agent memory (`CLAUDE.md`), ADRs, `STATUS.md` handoff, PR template | G7 |
| R11 | Money correctness: accurate accounting, idempotent charges, durable caps, load-tested | G5 |
| R12 | Security/data fixes: `people` view, `deleted_at` guard, CORS pin, secrets hygiene+rotation | G8 |
| R13 | Child-data privacy (COPPA/FERPA): inventory, retention, deletion, PII minimization | G8 |
| R14 | Backups/PITR with a **tested** restore | G8 |
| R15 | Accessibility baseline (WCAG/508) on core flows | G8 |
| R16 | Performance budget + full-class load test | G6 |
| R17 | Runtime resilience: error boundary, Pyodide fallback | G6 |
| R18 | Accurate README + supported device/browser matrix | G7 |
| R19 | Recurring audits + dependency/supply-chain scanning | G8 |
| R20 | Feature flags / canary for risky rollouts | G3 |
| R21 | Agent grounding: Truth-Contract `CLAUDE.md` (view-before-claim, run-before-describe, confidence blocks, stop-and-push-back, end-of-task gates) + an adversarial critic pass before Tier-C/structural changes | G7 |

> **Scope note on agent-ops (deliberate trim, 2026-06-16):** R10/R21 install the
> *grounding* layer that fits our cadence now — a Truth-Contract `CLAUDE.md`, ADRs,
> a lightweight `STATUS.md`, a PR template, and the critic-pass ritual. We
> **defer** the heavier agent-OS machinery (a typed memory directory, `SessionStart`/
> `PreCompact`/`post-commit` **hooks**, a skills directory, and a fixture-validated
> eval *scaffold*) to **Phase 2**. Rationale: hooks run on a *local* Claude install,
> not in our ephemeral cloud sessions, and memory/skills/eval-scaffold have no
> substrate or recurring use until local dev exists. Building them now would be
> machinery without a workflow to run on. (See ADR-0004.)

---

## 6. Target operating model (summary; full in `operating-model.md`)

Four isolated tiers (**local → preview → staging → prod**), prod from protected
`main` only. Local is the default workplace; deployed tiers are for what local
can't do (cross-device, real Safari, shareable review). AI agents are developers:
branch → verify locally → PR → CI → human review → merge; never push `main`.

---

## 7. Validation framework (how everything is checked)

### 7.1 The Release Gate (every change; full table in `execution-plan.md` Part A)
Classify by blast radius — **A** cosmetic / **B** logic-UX / **C** critical
(data/auth/money/migration) / **AI** — *when in doubt, classify up*. Run the
matching checks: typecheck+build → tests → local → visual regression (UI) → preview
on staging → device matrix (visual) → schema-diff+backward-compat+backup
(migrations) → AI eval (AI) → **adversarial critic pass (Tier-C/structural: a
separate skeptical review against the actual filesystem, ideally a fresh agent
instance, before merge)** → human review → **rollback identified** → post-deploy
smoke + observability watch. Every PR answers: blast radius, reversibility (note: a
code rollback does **not** undo a migration), verification, blind spots — and any
change >10 lines / new file carries a **confidence block** (Verified `file:line` /
Inferred / Guessing).

### 7.2 Automated nets
- **CI** (required on `main`): typecheck, lint, test, build, preview.
- **Smoke suite:** load project → drag block → run → complete level; teacher sign-in; student play.
- **Visual-regression** snapshots on key screens (catches cross-device breakage).
- **AI evals:** golden prompts scored for quality, **child-safety**, and cost.
- **Schema-diff** of consolidated migrations vs a prod schema dump = empty.
- **Dependency/security scanning** in CI; recurring quarterly re-audit.

### 7.3 Per-phase validation
Each phase has **Entry criteria**, a **task checklist**, and **Exit/Acceptance
criteria that map 1:1 to the requirements it claims to satisfy.** A phase is *Done*
only when every acceptance item is checked **with evidence** and its rollback is
written down.

---

## 8. Delivery plan — phases

> **Confirm protocol (per your instruction):** Before each phase I post a brief
> **"About to do"** (objective, my tasks, what I need from YOU, expected outcome,
> risk tier) and **wait for your go**. After each phase I post a brief **"Did"**
> (what shipped, evidence each acceptance item passed, rollback in place, what's
> next) and **wait for your sign-off** before the next phase.

### Phase 0 — Foundations (grounding) *(R10, R21, R18-partial)* · Risk: A
**Objective:** the agent-grounding layer that fits our cadence — so work is
resumable, claims are evidence-backed, and the gate is documented. (Heavier
agent-OS machinery — memory dir, hooks, skills, eval scaffold — deferred to
Phase 2; see the scope note in §5 and ADR-0004.)
- Tasks (CC): **`CLAUDE.md` Truth Contract** (the 5 discipline rules + confidence
  blocks + meta-principles "constructed artifacts aren't ground truth" /
  "enable-don't-script" / "honestly-broken beats fabricated-fine"; the Release
  Gate incl. the adversarial critic pass; "agents work on branches, open PRs,
  never push the prod branch"; how to run locally + the "not-yet-safe-until-Phase-2"
  caveat; architecture map; the gotchas already paid for — Noto/Safari,
  no-blanket-reduced-motion, CSS-zoom↔Blockly, service-role owner-scoping,
  two-migration-dir hazard, README-describes-wrong-product); `docs/decisions/`
  ADR template + ADR-0001..0004 for calls already made; `docs/STATUS.md`
  (lightweight handoff); `.github/PULL_REQUEST_TEMPLATE.md` (risk questions +
  confidence block + tier); `docs/support-matrix.md`.
- **Acceptance:** ✅ `CLAUDE.md` present, accurate, encodes the Truth Contract +
  gate + gotchas · ✅ ≥4 ADRs (emoji, reduced-motion, branch model, agent-ops
  deferral) · ✅ PR template enforces the 4 risk questions + confidence block ·
  ✅ `STATUS.md` reflects reality · ✅ support matrix defined · ✅ delivered as a PR
  (models the gate).
- Rollback: docs-only; revert / close PR.

### Phase 1 — Stop-the-bleeding *(R17, R6-partial, R12-partial)* · Risk: A/B (+1 C-small)
**Objective:** kill cheapest high-impact issues now, manual gate.
- Tasks (CC): error boundary (FE-1); markdown leak 6 sites (FE-6); prod sourcemaps→hidden (OPS-2). (CC writes / YOU apply): `people` view `security_invoker` (DAT-2).
- **Acceptance:** ✅ forced throw shows fallback, not white screen · ✅ instructions/hints render bold · ✅ no public `.map` in prod build · ✅ anon `select` on `people` denied (verified on scratch DB).
- Rollback: `git revert` each; `people` revert SQL kept.

### Phase 2 — Make local safe (KEYSTONE) *(R1, R2, R3)* · Risk: C
**Objective:** disposable, reproducible non-prod DB; usable local loop.
- Tasks: YOU create **staging Supabase**; CC adopt **Supabase CLI**, consolidate migrations (fix DAT-1/3/4/5), write **seed script**.
- **Acceptance:** ✅ consolidated migrations apply clean to an empty DB · ✅ **schema-diff vs prod dump = empty** · ✅ `supabase db reset && pnpm dev` runs · ✅ seed yields a working signup + lesson · ✅ a preview points at staging (not prod).
- Rollback: staging disposable; consolidation repo-only (never run new set on prod).

### Phase 3 — Prod off the agent branch *(R4)* · Risk: C (one live moment)
- Tasks: CC fast-forward `main`, tag `v2026.06.16`; YOU set Vercel Production Branch=`main`, Preview→staging; branch protection on `main`.
- **Acceptance:** ✅ `main` == prod tip (identical rebuild) · ✅ prod URL + teacher sign-in + student play green post-swap (low-traffic window) · ✅ direct push to `main` blocked · ✅ rollback (branch swap back / tag redeploy) rehearsed.
- Rollback: Production Branch back to `claude/...`; or redeploy tag.

### Phase 4 — CI + tests + smoke + visual regression *(R5, R6)* · Risk: B
- Tasks (CC): GitHub Action (typecheck+lint+test+build+preview); real linter; risk-first tests (spend caps, auth, markdown, cost math); smoke suite; visual-regression snapshots. YOU: required checks on `main`.
- **Acceptance:** ✅ a deliberately-broken PR is blocked · ✅ smoke suite runs green on preview · ✅ visual snapshots baselined · ✅ tests cover the named critical paths.
- Rollback: CI is non-prod.

### Phase 5 — Money safety *(R11)* · Risk: C (needs Ph2+Ph4)
- Tasks (CC): reserve real model cost + idempotent charge at submit (API-1); dedupe poll on `requestId` (API-2); durable spend/rate counters (API-3); tests; load/concurrency test.
- **Acceptance:** ✅ over-cap blocks (test) · ✅ retried poll charges once (test) · ✅ 30 concurrent gens stay under cap (staging load test) · ✅ 24h prod spend-dash watch clean.
- Rollback: revert (counter additive).

### Phase 6 — Resilience, observability, incident *(R9, R16, R17, R19)* · Risk: B
- Tasks: Sentry (client+API); uptime on `/api/health`; cost alert; Pyodide timeout+retry+visible-fallback (self-host/mirror); incident runbook; rehearsed rollback; Dependabot + `npm audit` in CI.
- **Acceptance:** ✅ test error appears in Sentry · ✅ blocked Pyodide shows banner, not dead button · ✅ cost alert fires on threshold · ✅ a rollback drill succeeds · ✅ dep scan runs in CI.
- Rollback: additive.

### Phase 7 — Cleanup, governance & deferred *(R12, R13, R14, R15, R20, R18)* · Risk: mixed
- Tasks: SEC-1 `deleted_at` guard, SEC-3 CORS pin; secrets rotation + untrack `.env`; backups/PITR + **tested restore**; child-data privacy (inventory/retention/deletion/PII-min); a11y baseline; bundle split + perf budget; persistence hardening (FE-4/5); README rewrite; feature-flag system; then Windows fluid typography behind a flag; EMOJI SVG; sharing.
- **Acceptance:** per-item, matched to R12-R20 (each verified on staging before prod).
- Rollback: per item.

### Cross-cutting (continuous from Phase 0)
Recurring audits/dep scanning (R19), backups/restore drills (R14), privacy reviews
(R13), a11y checks on UI PRs (R15), cost/perf dashboards (R16) — run on a cadence,
not a single phase.

---

## 9. Minimum Viable Safety (if capacity-constrained)
Phase 0 → Phase 2 → Phase 3 → Phase 4-lite (CI typecheck+build+smoke, required) →
Phase 6-lite (Sentry + cost alert). This alone makes accidental prod breakage
preventable and detectable. Everything else layers on.

---

## 10. Success metrics / acceptance (program-level)
- 100% of prod changes go through a PR + CI + review (0 direct pushes to `main`).
- 0 prod incidents caused by an un-previewed change.
- Mean-time-to-detect a prod issue < 15 min (observability).
- Rollback rehearsed and < 10 min.
- Local env reproducible from zero in < 15 min by a new dev/agent.
- AI changes blocked without a passing safety+cost eval.

---

## 11. Risk register (top)
| Risk | Mitigation |
|---|---|
| Migration consolidation diverges from prod schema | schema-diff vs prod dump must be empty; never run new set on prod |
| Prod-branch swap disrupts live users | make `main` byte-identical first; low-traffic window; instant branch-swap rollback |
| Money fix introduces a worse accounting bug | tests + staging load test + 24h dashboard watch before trusting |
| Adding CI/flags slows iteration | MVS cut; keep gate proportional to tier |
| AI eval gaps let unsafe kid content through | safety eval is **required** on AI changes; human review |

---

## 12. Open decisions needed from YOU
1. Approve this PRD & phase order? (or adjust)
2. Who/when creates the **staging Supabase** (Phase 2 dependency, the keystone)?
3. SMTP+domain now, or stay email-free mint-links (affects R-email)?
4. Sentry + uptime + cost-alert tooling preference (defaults: Sentry, an uptime
   monitor, Slack/email alert)?

---

## 13. Appendix — document map
- Deep audit (line-level): `platform-state-2026-06-16.md`
- Ways of working: `operating-model.md`
- Branch/staging mechanics: `deploy-flow-migration.md`
- Phasing/gate detail: `execution-plan.md`
- Deferred product work: `BACKLOG.md`
