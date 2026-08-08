# Architect's critique of PLAN v1 — before a single line of code

**Date:** 2026-08-07 · **Reviewer stance:** hostile second read of my own plan, each claim
re-verified against the repo. Verdicts: **HOLDS** (keep) / **WEAK** (fix in v2) / **HOLE**
(would have hurt us in production).

---

## A. What holds up

1. **Topological order — catalog first.** Re-checked: nothing downstream (entitlements,
   audience filters, board) can be built without project→course existing machine-readably.
   The dependency spine survives attack. **HOLDS.**
2. **The accessor seam (ADR-002).** The one genuinely load-bearing architectural idea:
   freeze the interface, let storage evolve. Nothing in the critique below touches it. **HOLDS.**
3. **Expand/contract + warn-before-enforce as house law.** Proven in this repo (012 Phase C
   shipped exactly this way, confirmed applied). **HOLDS.**
4. **One-way-door inventory.** Complete as far as re-derivation goes; no fifth door found. **HOLDS.**
5. **Id grammar frozen to the live id space (ADR-001).** Re-confirmed the live rows carry
   `coding-fundamentals` / `coding-g1-2`; the phase2 `module-1` space is unshipped fiction. **HOLDS.**

## B. Holes — things v1 assumed that are factually not there

### B1. The soak gates are UNOBSERVABLE as written ⚠️ the big one
Phases 3-4 hinge on "warn-log soak shows zero legitimate rejections." Verified today: the API
logs via bare `console.warn/error` (25 call sites) and **no log drain is configured** —
Vercel function logs are ephemeral (minutes-to-hours of retention in the dashboard). A
multi-day soak reviewed from those logs is **theater**. A gate you cannot read is not a gate.

**Fix (v2):** warn events get a durable sink. No new table needed — `audit_events` already
exists, is written fire-and-forget from these exact routes, and has zero readers. We become
its first reader: warn-mode writes `type='policy.projectid.warn'` / `'policy.entitlement.deny_log'`
rows; the soak review is a read-only query. This *dovetails* with silencing its 3 noisy
autosave writers (P1) — the table stops being a landfill and starts being the policy log.
Retention decision rides along.

### B2. The wipe-guard as specified would break a real teacher flow
v1: "server refuses zeroing a non-empty progress row." Verified: `resetProject()`
(store.ts:292) is a **deliberate, teacher-facing flow** — the demo's own "unlock more"
mechanic resets project state. A naive non-empty→empty refusal breaks it silently.

**Fix (v2):** the guard distinguishes *intent* from *accident*: (a) client sends
`resetIntent: true` on deliberate resets (the resetProject path); (b) a clearing write
without the flag is refused unless the client proves it hydrated (echoes the row's
`updated_at`/`version` it loaded). Never-hydrated clients can prove nothing — exactly the
CF-7 crash case — and get a 409 instead of destroying a child's week. This pulls a *minimal*
version-echo forward from Phase 5 into the guard; the full If-Match machinery stays in P8.

### B3. No post-release verification exists — and v1 didn't add any
Suneet's ask (develop → QA → release → **post-release testing**) exposes v1's real gap:
every phase gate is *pre-merge*; after merge we'd be flying blind (no staging, no smoke, no
canary). And local UI-clicking against prod is rightly forbidden.

**Fix (v2):** a standing **canary rig**, built in P0: one designated test teacher + test
classroom + test student (rows already exist from July — formalize them, excluded from all
metrics by known id), plus `scripts/smoke.mjs` — hits the live API post-merge: read-only
asserts on real endpoints + writes **scoped exclusively to the canary fixtures**. Every
phase's "post-release" column runs this + phase-specific asserts. *(Policy note: this
deliberately amends the blanket "never write prod" norm with a narrow, named exception —
needs Suneet's explicit sign-off, asked below.)*

### B4. The three heaviest steps rehearse nowhere
The entitlement SQL, the RTP PK swap, and the Phase-6 drops are all hand-applied to prod
having never run anywhere else. v1 said "if a phase needs staging, that's the signal" — an
architect should read the plan and see that Phases 6-9 ARE the signal, and standing up
staging *reactively mid-phase* is the worst timing.

**Fix (v2):** **P5 = staging Supabase + rehearsal rig**, deliberately placed before all
remaining SQL. Free-tier project, the full migration chain applied from zero (which also
retires the known "fresh apply fails — user_profiles lives only in the legacy dir" debt by
producing a corrected bootstrap chain), a seed script, and a written rehearsal playbook every
later hand-apply must pass through. Bonus: staging is where Phase-9 board UX can finally be
*clicked* legally.

## C. Weaknesses — right idea, wrong shape

- **C1. Phase-size asymmetry.** v1's Phase 1 bundles 7 unrelated items; Phase 5 hides ~4
  phases of work (completion truth, rollups, profile, reliability, PK swap) in one. Suneet's
  5-10 split is not just process taste — it matches the natural work units. v2 = **10 phases**.
- **C2. No kill switches.** Deploy=merge means every enforcement lands live. Env-flag
  precedent exists (`ADMIN_EMAILS`, `CLASSLAB_BYPASS_USER_ID`); v1 never used it. v2: every
  behavioral flip ships **behind an env flag, default off** — rollback becomes a Vercel env
  flip (~seconds, no git revert, no re-review).
- **C3. Accessor enforcement said "lint grep" — there is no linter.** Verified: no ESLint
  config anywhere (`lint: echo 'no lint configured'`). v2: the import rule is enforced by the
  **validator script** (`validate:lessons` already runs in every gate), not a hypothetical linter.
- **C4. Student typing left implicit.** Verified: the students insert path sets no `type`
  (43 nulls in prod already). v2: P6's provisioning flow sets `students.type` explicitly on
  every insert path, and the canary fixtures get `type='test'` so metrics exclude them
  structurally instead of by name-matching ("Test Kid" burned us once already).
- **C5. Pending invites at flip time.** ~100 claimed-less invites predate `courses[]`. v2 P6:
  claim-time rule — `courses[]` if set, else grant-all-live-courses; revocation stays
  script-only this cycle (admin UI is out of scope, stated).
- **C6. Value lands late.** First user-visible improvement in v1 was Phase 4. v2 keeps infra
  order but *names* the early visible win: P3's first swap puts **all 15 lessons, grouped by
  course,** in a picker that today shows 5 — teachers see the platform grow in week ~2.

## D. What I checked and did NOT change

- **Six phases → ten** is re-bucketing, not re-ordering; the dependency spine §1.1 is intact.
- **Admin-only classrooms (D4), entitlement table (D1), accessor seam (D2), profile-now (D5)**
  — decisions stand; nothing found that undermines them.
- **Org layer stays ignored**; no new evidence for reviving it.

## E. The format question

Suneet proposed develop → QA → release → post-release per phase. Adopted, with two columns
added that his format lacks and this repo's reality demands: **Entry gate** (what must be
true before the phase may start — phases have cross-dependencies) and **Rollback lever**
(deploy=merge means the *exit* path matters as much as the entry). Six columns per phase,
in PLAN.md v2.
