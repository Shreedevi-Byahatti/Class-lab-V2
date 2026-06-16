# ClassLab — Execution Plan, Milestones & Release Gate

**Date:** 2026-06-16
**Reads with:** `docs/platform-state-2026-06-16.md` (the audit / what's broken),
`docs/operating-model.md` (how it should be run), `docs/deploy-flow-migration.md`
(branch/staging mechanics).
**Owners:** `CC` = Claude (code, CI, tests, migrations, docs) · `YOU` = Suneet
(Supabase/Vercel dashboards, domain, approvals, real-device QA).

---

## Part A — The Release Gate (apply to EVERY change, starting now)

This is the answer to "how do we do risk analysis/QA after each so nothing breaks
in production." Before any change ships, **classify it, then run the matching
gate.** No change skips its gate — human- or AI-authored.

### A1. Classify the change by blast radius
| Tier | What it touches | Examples |
|------|-----------------|----------|
| **A — Cosmetic/content** | copy, CSS, a single presentational component; fully reversible | markdown fix, a label, a color, an error message |
| **B — Logic/UX** | component logic, client state, routing; no data/money/auth | error boundary, a new banner, the Windows auto-fit |
| **C — Critical** | DB schema/migrations, auth, spend/AI, API contracts, anything writing prod data | video accounting, spend caps, migrations, auth changes |

### A2. The gate per tier
| Step | A | B | C |
|------|---|---|---|
| `pnpm typecheck` + `pnpm build` green | ✅ | ✅ | ✅ |
| Tests pass (once they exist; for C, **a test that covers the change**) | — | ✅ | ✅ **required** |
| Manual local check in `pnpm dev` (own browser + devtools) | ✅ | ✅ | ✅ |
| Preview deploy reviewed (on **staging** data) | optional | ✅ | ✅ |
| Cross-device / real-Safari / real-Windows check | if visual | if visual | if visual |
| Staging migration dry-run (apply to a clean staging DB) | — | — | ✅ **required** |
| Human review + approval before prod | self | ✅ | ✅ |
| Rollback identified **before** shipping (tag / previous deploy / revert) | ✅ | ✅ | ✅ |
| Post-deploy smoke check + watch observability ~15 min | ✅ | ✅ | ✅ + verify $/error dashboards |

### A3. Risk-analysis questions to answer in every PR description
1. **Blast radius** if it's wrong — who/what breaks? (one student / all students / data / money)
2. **Reversibility** — one-command rollback? Or does it leave state behind (e.g. a migration)?
3. **Verification** — exactly how was this proven, and on what data/devices?
4. **Blind spots** — what couldn't be tested here (e.g. real Safari, real load)?

> Until the safe pipeline (M1–M3) exists, we ship only **Tier A/low-risk B** to
> prod via the current branch, and we run the gate **manually** — local verify →
> careful self-review → ship with a revert ready → watch. **No Tier C to prod
> until M1–M4 are in place.** That is the discipline that stops this week repeating.

---

## Part B — Milestones (dependency order)

Each milestone lists Goal · Checklist · Risk · QA gate · Rollback. `[ ]` = todo.

### M0 — Stop-the-bleeding quick wins (this week)
**Goal:** kill the cheapest high-impact issues now, via the current pipeline, all
low-risk + reversible. **Tier A/B only.**
- [ ] FE-1 Error boundary around `<Routes>` (+ workspace) — kills white-screen class · CC · **B**
- [ ] FE-6 Markdown `**bold**` leak — wrap 6 raw sites in `renderInline` · CC · **A**
- [ ] DAT-2 `public.people` view `security_invoker=on` (one line) · CC writes SQL, YOU apply · **C-small** (schema, but additive/non-destructive — dry-run first)
- [ ] OPS-2 Disable prod sourcemaps (`sourcemap: 'hidden'`) · CC · **A**

**Risk:** low — additive/reversible. The `people` line is schema, so it gets a
staging-or-careful dry-run even though it's tiny.
**QA gate:** local typecheck+build; manual check that instructions render bold and
a forced throw shows the fallback; for `people`, run the `revoke`+`security_invoker`
on a scratch DB and confirm anon can't `select` it.
**Rollback:** `git revert` per item; `people` view revert SQL kept alongside.

### M1 — Make local safe (THE KEYSTONE)
**Goal:** a disposable, reproducible non-prod database so local + previews stop
touching prod. Unblocks everything else.
- [ ] Create **staging Supabase** project (free tier, same region) · YOU
- [ ] `supabase init` + adopt the **Supabase CLI**; move migrations into `supabase/migrations/` · CC
- [ ] **Consolidate migrations** — fix DAT-1 (`user_profiles` prerequisite), DAT-3 (006b→006c ordering), DAT-4 (`002_` collision), DAT-5 (README path); one ordered set that applies clean from zero · CC
- [ ] **Seed script** — teacher + class + students + a project mid-progress · CC
- [ ] `supabase db reset && pnpm dev` works against local/staging; round-trip a signup/lesson · CC + YOU
**Risk:** medium — migration consolidation must not diverge from the *current prod
schema*. Mitigation: diff the consolidated set's result against a dump of prod
schema; **never run the new set against prod** — prod already has its schema.
**QA gate:** consolidated migrations apply clean to an empty DB; resulting schema
matches prod (schema diff = empty); seed produces a usable app.
**Rollback:** staging is disposable; consolidation is repo-only (no prod impact).

### M2 — Move prod off the agent branch
**Goal:** prod deploys from a protected `main`, not `claude/...`.
- [ ] Fast-forward `main` to current prod tip · CC
- [ ] Create `develop` (optional) · CC
- [ ] Vercel: switch **Production Branch** to `main`; point Preview env at **staging** Supabase · YOU
- [ ] GitHub: branch protection on `main` (PR-only, no force-push) · CC/YOU
- [ ] Tag the current prod state `v2026.06.16` as a rollback point · CC
**Risk:** the prod-branch swap is the one moment that can affect live users —
mitigate by making `main` byte-identical to the current prod tip first (rebuild is
identical). (deploy-flow Phases 4–6.)
**QA gate:** after swap, prod URL loads, a teacher signs in, a student plays a
level — all green — in a low-traffic window.
**Rollback:** switch Vercel Production Branch back to `claude/...`; or redeploy the
`v2026.06.16` tag.

### M3 — CI gate + first tests
**Goal:** no green, no merge, no deploy.
- [ ] GitHub Action on PR: `pnpm -r typecheck` + `lint` + `test` + `build` + Vercel preview · CC
- [ ] Wire a real linter (replace the `echo` stub) · CC
- [ ] **Risk-first tests:** spend caps actually block; auth gate accept/deny; markdown render; cost math · CC
- [ ] Make these **required status checks** on `main` · YOU
**Risk:** low (additive). **QA gate:** a deliberately-broken PR is blocked by CI.
**Rollback:** CI is non-prod; disable a flaky check if needed.

### M4 — Money safety
**Goal:** close the real $ leak; make caps hold on serverless. **Tier C — needs M1
+ M3 (staging + tests) first.**
- [ ] API-1 Reserve the model's real cost; book the charge idempotently at submit · CC
- [ ] API-2 Dedupe `/video/poll` on `requestId` (no double-charge) · CC
- [ ] API-3 Move spend/rate counters to a durable store (Supabase row / Upstash) · CC
- [ ] Tests asserting: over-cap blocks; retried poll charges once · CC
**Risk:** high (money + concurrency). Mitigation: tests + staging load check before prod.
**QA gate:** on staging, simulate concurrent gens → spend never exceeds cap;
retried poll → single charge. Post-deploy: watch the spend dashboard for 24h.
**Rollback:** revert; the reservation logic is code-only (no schema lock-in if the
durable counter is additive).

### M5 — Resilience & observability
**Goal:** see and survive prod incidents.
- [ ] Sentry in client + API · CC + YOU (DSN)
- [ ] Uptime monitor on `/api/health` + alerting · YOU
- [ ] Pyodide: load timeout + retry + visible "Python unavailable" state; self-host/mirror for firewalled schools · CC
- [ ] Define + rehearse rollback (redeploy previous tag) · CC + YOU
**Risk:** low. **QA gate:** trigger a test error → it appears in Sentry; block
Pyodide CDN locally → user sees the banner, not a dead button.
**Rollback:** observability is additive; Pyodide change reverts cleanly.

### M6 — Cleanup & deferred
- [ ] OPS-3 `manualChunks` to split the 2.4 MB bundle · CC · **B**
- [ ] SEC-3 Pin CORS to `APP_ORIGIN`; SEC-1 `deleted_at` guard on rooms writes · CC · **C**
- [ ] FE-4/5 persistence hardening (cap chat, version+migrate, reload guard) · CC · **B**
- [ ] Rewrite the **README** to the actual K-2 Robo product + real setup · CC
- [ ] EMAIL: custom SMTP + domain (or stay email-free mint-links) · YOU
- [ ] WIN→K: fluid typography (the real Windows fix); EMOJI: SVG icons; PROD: sharing · CC, post-staging
- [ ] Codify `CLAUDE.md` contributor/agent workflow (branch→verify→PR→review; never push `main`) · CC

---

## Part C — Sequencing & milestone QA flow

```
M0 (quick wins, now) ─┐
                      ├─► M1 (make local safe, KEYSTONE) ─► M2 (prod off agent branch)
                      │                                       │
                      │                                       ▼
                      └───────────────────────────────────► M3 (CI + tests)
                                                              │
                                              ┌───────────────┼───────────────┐
                                              ▼                               ▼
                                            M4 (money safety)              M5 (resilience)
                                                              │
                                                              ▼
                                                            M6 (cleanup / deferred)
```

- **M0** runs immediately, in parallel, under the *manual* gate (Part A, Tier A/B).
- **M1 is the keystone** — do it first of the structural work; nothing safe is
  possible without it.
- **No Tier-C change ships to prod before M1–M4 exist.**
- Each milestone is "done" only when its **QA gate passes** and its **rollback is
  written down** — not when the code is merged.

---

## Part D — Definition of Done (every milestone)
1. Checklist complete.
2. QA gate passed (with evidence — what was tested, on what data/devices).
3. Rollback documented and confirmed to work.
4. Docs updated (this plan's checkboxes + any affected doc).
5. For Tier C: a test exists that would catch a regression.

---

## Immediate next step
**M0 in parallel with starting M1.** Concretely: I (CC) can ship the two safest M0
wins now (error boundary + markdown leak) on a feature branch under the manual
gate, while you (YOU) create the staging Supabase project that unblocks M1. That
gets value live safely *and* starts the keystone the same day.
