# ClassLab — Execution Plan, Milestones & Release Gate (v2, hardened)

**Date:** 2026-06-16
**Reads with:** `docs/platform-state-2026-06-16.md` (audit), `docs/operating-model.md`
(ways of working), `docs/deploy-flow-migration.md` (branch/staging mechanics).
**Owners:** `CC` = Claude (code, CI, tests, migrations, docs, evals) · `YOU` =
Suneet (cloud dashboards, domain, approvals, real-device QA, budget calls).

> **v2 changelog (self-review):** added **Layer 0 — Foundations** (agent memory,
> ADRs, handoff, eval harness, device matrix) ahead of everything; hardened the
> **Release Gate** (schema-diff, visual regression, smoke suite, AI safety/quality
> evals, expand/contract migrations, backup-before-destructive, rollback-vs-DB
> rule); added **Part E — Cross-cutting tracks** (recurring audits & dep scanning,
> backups/PITR, child-data privacy, secrets rotation, feature flags/canary, a11y,
> perf budgets/load, incident runbook, cost alerting, content QA, support matrix);
> added **Part F — Minimum Viable Safety** and **Part G — What changes for you.**

---

## Layer 0 — Foundations (cheap, compounding, do FIRST)

These are near-free, make every later step better, and directly fix this week's
pain (re-deriving context, undocumented decisions, no regression safety net).

- [ ] **Agent/contributor memory — `CLAUDE.md`** at repo root · CC
  Encodes: the architecture map; **the Release Gate**; "agents work on branches,
  open PRs, **never push `main`**"; how to run locally; the **gotchas already paid
  for** (Noto removed → don't re-add a bundled emoji font or Safari blanks; no
  blanket `prefers-reduced-motion` reset; CSS `zoom` breaks Blockly hit-targets;
  service-role bypasses RLS so always filter by owner). A new session reads this
  instead of re-investigating.
- [ ] **Decision log / ADRs** — `docs/decisions/NNNN-title.md` · CC
  One short record per significant call (emoji strategy, reduced-motion, branch
  model, money-cap design). Stops re-litigation; gives handoff context.
- [ ] **Session handoff protocol** — a living `docs/STATUS.md` (what's in flight,
  what's blocked, next action) updated at the end of each working session · CC/YOU
- [ ] **Eval harness scaffold** — `evals/` with a runner + fixtures, ready to grow
  (quality/safety/cost). Even a stub now means M4 and AI changes have a home · CC
- [ ] **PR template** — embeds the four risk questions + a gate checklist, so every
  change (human or AI) self-documents its blast radius/verification/rollback · CC
- [ ] **Supported device/browser matrix** — `docs/support-matrix.md`: the exact
  browsers/OS/min-versions we commit to (Chrome/Edge/Safari/iPad; Windows DPI
  note). Bounds testing; sets expectations · CC/YOU

---

## Part A — The Release Gate (apply to EVERY change)

Classify by blast radius, then run the matching gate. **When in doubt, classify
UP.** No change skips its gate — human- or AI-authored.

### A1. Tiers
| Tier | Touches | Examples |
|------|---------|----------|
| **A — Cosmetic/content** | copy, CSS, one presentational component; fully reversible | markdown fix, a label |
| **B — Logic/UX** | component logic, client state, routing; no data/money/auth | error boundary, a banner, Windows auto-fit |
| **C — Critical** | DB/migrations, auth, spend/AI, API contracts, prod-data writes | video accounting, spend caps, schema changes |
| **AI** | any change to an AI prompt/model/tool (overlaps B/C) | Concy prompt, image model, code-gen |

### A2. Gate per tier
| Step | A | B | C | AI |
|------|---|---|---|----|
| `typecheck` + `build` green | ✅ | ✅ | ✅ | ✅ |
| Unit/integration tests pass (+ **a new test covering the change** for C) | — | ✅ | ✅ | ✅ |
| Local manual check (`pnpm dev`, own devtools) | ✅ | ✅ | ✅ | ✅ |
| **Visual-regression snapshots** (for any UI) | if visual | if visual | if visual | — |
| Preview deploy reviewed on **staging** data | opt | ✅ | ✅ | ✅ |
| Cross-device / real-Safari / real-Windows (per support matrix) | if visual | if visual | if visual | — |
| **Schema-diff vs prod = empty** (migrations only) | — | — | ✅ | — |
| **Migration is backward-compatible (expand/contract)** | — | — | ✅ | — |
| **Backup taken before any destructive migration** | — | — | ✅ | — |
| **AI eval suite: quality + safety + cost regression** | — | — | — | ✅ **required** |
| Human review + approval before prod | self | ✅ | ✅ | ✅ |
| **Rollback identified before shipping** (tag + DB note) | ✅ | ✅ | ✅ | ✅ |
| **Smoke suite** green post-deploy + watch observability ~15 min | ✅ | ✅ | ✅ + $/error dash | ✅ + safety dash |

### A3. Risk questions every PR answers
1. **Blast radius** if wrong — one student / all students / data / money / safety?
2. **Reversibility** — one-command rollback? Does it leave state behind (migration)?
   *(A code rollback does NOT undo a migration — that's why C requires
   backward-compatible migrations + a separate restore note.)*
3. **Verification** — exactly how proven, on what data/devices?
4. **Blind spots** — what couldn't be tested here (real load, real Safari)?

> Until the safe pipeline (M1–M3) exists, ship only **Tier A / low-risk B** to
> prod, gate run **manually**. **No Tier-C / AI change to prod before M1–M4.**

---

## Part B — Milestones (dependency order)

### M0 — Stop-the-bleeding quick wins (now, current pipeline, A/B only)
- [ ] FE-1 Error boundary (white-screen class) · CC · B
- [ ] FE-6 Markdown `**bold**` leak — 6 sites via `renderInline` · CC · A
- [ ] DAT-2 `public.people` `security_invoker=on` · CC writes, YOU apply · C-small (dry-run first)
- [ ] OPS-2 Prod sourcemaps → `hidden` · CC · A

**Risk** low/reversible. **QA** local typecheck+build; forced-throw shows fallback;
bold renders; `people` anon-select denied on a scratch DB. **Rollback** `git revert`; `people` revert SQL kept.

### M1 — Make local safe (KEYSTONE)
- [ ] Staging Supabase project (same region, free) · YOU
- [ ] Supabase CLI; migrations → `supabase/migrations/` · CC
- [ ] Consolidate migrations (fix DAT-1/3/4/5); applies clean from zero · CC
- [ ] **Seed script** (teacher + class + students + in-progress project) · CC
- [ ] `supabase db reset && pnpm dev` round-trips signup + a lesson · CC/YOU

**Risk** medium — consolidated set must equal current **prod schema** (never run the
new set on prod). **QA** clean apply to empty DB + **schema-diff vs prod dump =
empty**; seed yields a usable app. **Rollback** staging disposable; repo-only.

### M2 — Prod off the agent branch
- [ ] Fast-forward `main` to prod tip; tag `v2026.06.16` · CC
- [ ] Vercel: Production Branch → `main`; Preview env → **staging** Supabase · YOU
- [ ] GitHub branch protection on `main` (PR-only, no force-push) · CC/YOU

**Risk** the swap is the one live moment — mitigate by making `main` byte-identical
first (identical rebuild). **QA** post-swap smoke suite in a low-traffic window.
**Rollback** Production Branch back to `claude/...`, or redeploy `v2026.06.16`.

### M3 — CI gate + first tests + smoke suite
- [ ] GitHub Action on PR: `typecheck` + `lint` (real linter) + `test` + `build` + preview · CC
- [ ] **Risk-first tests:** spend caps block; auth accept/deny; markdown render; cost math · CC
- [ ] **Smoke suite** (scripted critical-path: load project → drag block → run → complete level; teacher sign-in; student play) · CC
- [ ] **Visual-regression** snapshots on key screens (catches cross-device breakage) · CC
- [ ] Required status checks on `main` · YOU

**Risk** low/additive. **QA** a deliberately-broken PR is blocked. **Rollback** non-prod.

### M4 — Money safety (needs M1 + M3)
- [ ] API-1 reserve real model cost; book idempotently at submit · CC
- [ ] API-2 dedupe `/video/poll` on `requestId` · CC
- [ ] API-3 durable spend/rate counters (Supabase/Upstash) · CC
- [ ] Tests: over-cap blocks; retried poll charges once · CC
- [ ] **Load/concurrency test** (30 simultaneous gens stay under cap) · CC

**Risk** high (money+concurrency). **QA** staging concurrency test + 24h spend-dash
watch post-deploy. **Rollback** revert (counter change additive).

### M5 — Resilience, observability, cost alerting
- [ ] Sentry (client + API) · CC + YOU (DSN)
- [ ] Uptime monitor on `/api/health` + alerting · YOU
- [ ] **Cost alert** when daily AI spend crosses a threshold · CC/YOU
- [ ] Pyodide: timeout + retry + visible "Python unavailable" state; self-host/mirror · CC
- [ ] **Incident runbook** (`docs/runbook.md`: who responds, triage, teacher comms, rollback steps) · CC/YOU
- [ ] Rehearse a rollback end-to-end · CC/YOU

**Risk** low. **QA** test error surfaces in Sentry; blocked Pyodide shows banner; a
drill rollback succeeds. **Rollback** additive.

### M6 — Cleanup & deferred
- [ ] OPS-3 `manualChunks` bundle split + **perf budget** · CC · B
- [ ] SEC-1 `deleted_at` guard; SEC-3 pin CORS to `APP_ORIGIN` · CC · C
- [ ] FE-4/5 persistence hardening (cap chat, version+migrate, reload guard) · CC · B
- [ ] **README rewrite** to the real K-2 Robo product + setup · CC
- [ ] EMAIL: custom SMTP + domain, or stay email-free mint-links · YOU
- [ ] WIN→K fluid typography (behind a **feature flag**, roll to a few teachers first) · CC
- [ ] EMOJI SVG icons; PROD sharing · CC

---

## Part E — Cross-cutting tracks (continuous, not one milestone)

- **Recurring audits & supply chain** — Dependabot/Renovate + `npm audit`/lockfile
  check in CI; a quarterly security/cost/a11y re-audit (this audit becomes a cadence).
- **Backups & recovery** — confirm Supabase PITR/backups on prod; **test a restore**
  on staging; document RPO/RTO. No destructive migration without a fresh backup.
- **Child-data privacy (COPPA/FERPA)** — data inventory, retention + deletion policy,
  the `people` view PII, "delete a student/teacher" path; minimize PII in logs/Sentry.
- **Secrets** — per-env keys; **rotation** schedule; a leak-response step; never in
  repo (untrack root `.env`); treat the service-role key as crown jewels.
- **Feature flags / canary** — a simple flag system so risky UI (auto-fit, fluid
  typography) and AI/model changes roll to a subset (a few teachers) before all.
- **Accessibility** — WCAG/508 pass on core flows (keyboard, contrast, motion,
  screen-reader labels); a per-PR a11y check for UI changes. (Schools may require it.)
- **Performance** — a budget (bundle KB, TTI) enforced in CI; periodic load test of
  the API for a full class.
- **Cost** — dashboard + alerting + the AI eval cost-regression check.
- **Content/curriculum QA** — a lane to preview a lesson on staging + a pedagogy
  review before lesson/copy changes ship (this week's content edits were ad-hoc).

---

## Part F — Minimum Viable Safety (the smallest cut that stops accidental prod breakage)

If capacity is tight, do **just this** before anything else, in order:
1. **Layer 0:** `CLAUDE.md` + PR template + `STATUS.md` (an afternoon).
2. **M1:** staging Supabase + CLI + consolidated migrations + seed (the keystone).
3. **M2:** prod off the agent branch + branch protection + a release tag.
4. **M3-lite:** CI running typecheck+build, + the **smoke suite**, required on `main`.
5. **M5-lite:** Sentry + a cost alert.

That alone converts "every push is a live gamble" into "a bad change is caught
before kids see it, and we'd know within minutes if one slipped." Everything else
(full tests, evals, a11y, flags, perf) layers on after.

---

## Part G — What changes for YOU (before → after)

### Working locally
- **Before:** no safe way to run — local points at prod, so you validate by pushing
  to a deployed preview and squinting at the result. Slow; unsafe.
- **After (M1):** `git clone` → `supabase start && supabase db reset` (seeded, fake
  data) → `pnpm dev`. The full app on `localhost:5173` with **hot reload** and your
  **own browser devtools**. Break anything — it's fake data. Iterate in seconds, not
  per-deploy. (In a **local** Claude Code session you also get the Preview/Diff/Files
  features that are greyed out in the cloud session.)

### How deployment works
- **Before:** push to `claude/relaxed-galileo-vspgn` = **instantly live to children**,
  no gate, no rollback point (`main` is 215 commits stale).
- **After (M2–M3):** open a **PR** → CI runs (typecheck/lint/test/build) → a **preview
  deploy** on **staging** data you can click through and share → human approval →
  **merge to `main`** → auto-deploy to prod → **tagged release**. A broken change is
  stopped at CI or preview; it **cannot reach kids** by accident. Rollback = redeploy
  the previous tag.

### How QA works so prod doesn't break
- **Before:** "looks fine on my Mac" → ship → discover Safari/Windows/$ issues live.
- **After:** every change runs **the Release Gate** matched to its risk tier —
  local + tests + preview + (for visual) the device matrix + (for data) a staging
  migration dry-run + schema-diff + a rollback written down. Automated nets catch the
  rest: the **smoke suite** and **visual-regression** snapshots flag regressions
  before merge; **Sentry + uptime + cost alerts** mean if something *does* slip, you
  see it in minutes and roll back — you don't wait for a teacher to complain.

### Working with AI agents (me)
- **Before:** the agent patched prod directly (this week) → blind fixes, reverts,
  kids briefly on half-fixed states.
- **After:** the agent reads `CLAUDE.md` (no re-deriving context), works on a branch,
  runs the gate **locally**, opens a **PR with the risk questions filled in**, and
  **never touches `main`** — the same CI + preview + your approval gate every change.
  Big decisions are recorded as **ADRs** so they aren't re-litigated; **`STATUS.md`**
  means the next session resumes cleanly. Agents get *faster* because the guardrails
  make speed safe.

---

## Definition of Done (every milestone)
1. Checklist complete. 2. QA gate passed **with evidence** (what/where tested).
3. Rollback documented + confirmed. 4. Docs/ADRs/STATUS updated. 5. Tier C/AI: a
regression test/eval exists.

## Immediate next step
Parallel: **CC** does Layer 0 (`CLAUDE.md` + PR template + `STATUS.md`) and the two
safest **M0** wins (error boundary + markdown) on a feature branch under the manual
gate; **YOU** create the **staging Supabase** project that unblocks M1 (the keystone).
Value live safely *today*, keystone started the same day.
