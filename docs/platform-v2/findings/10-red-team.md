# 10 — Red team on the unified approach: NOT SIGNABLE

**Date:** 2026-08-21. **Method:** an independent agent tested every one of the 21 non-negotiables from
[09-role-debate.md](09-role-debate.md) against [../plan/UNIFIED-APPROACH.md](../plan/UNIFIED-APPROACH.md),
counting a non-negotiable as *met* only where the document contains a mechanism that can fail — a gate, a
schema rule, a CI check, a named owner, a numeric threshold.

## Verdict

**Not signable. 5 of 21 non-negotiables are MET** (architect #2 projection · PM #5 mastery-blocked ·
content #7 `id@rev` · narrative #10 world lint · narrative #12 sign-off). **12 partial, 4 unmet.**

Four of the red team's findings are errors in my own writing, and all four are confirmed against the code:

| Error in `UNIFIED-APPROACH.md` | Verified reality |
|---|---|
| Title claimed "**what all seven roles sign**" | **Nobody signed.** The adjudication agent stalled twice; the verdicts were written in-session from the debate material and were never returned to the seven positions they resolve. |
| "The staffing rows in ROLLOUT Part 5 **are amended**" | They were not. `plan/ROLLOUT.md:273` still read `\| P1 \| 1–2 \| 0.25 (fixture review) \| — \|`, with no art FTE in any row — and P1b was made a P1 exit item that depends on staffing the plan of record does not contain. |
| "the migration that re-keys the **`quiz_answer` rows**" | There is no `quiz_answer` table. It is a `type` value inside `student_events` (`play.routes.ts:300`, `rooms.routes.ts:452`), whose rows are keyed `student_id uuid not null references students(id)`. |
| "**134 of 196 steps, 81% of staged steps**" | Denominators swapped mid-sentence, and the figure is wrong: 134/196 = **68.4%** of all steps; 134/163 = **82.2%** of steps that declare a `stageType`. |

## The structural flaw

**C7 and shared-contract line 6 rest on a false premise about production.** `students.token` (128-bit,
permanent, unique), `student_events.student_id` and `student_progress.student_id` all ship today. So:

- "Track A … containing **no persistent learner identifier**" and "re-key the rows already accruing in prod"
  are mutually exclusive on the real schema — the rows being re-keyed *are* keyed to a persistent learner.
- "No persistent learner identifier ships before the DPDP position exists, and CI enforces it" would
  **red-line migration 001**, i.e. the existing product.
- The document never addresses that prod is *already* doing per-child behavioural logging under the same
  s.9(3) reading the debate raised.

This is the concession most likely to be silently reinterpreted later, and it needs scoping to *new* surfaces
plus a named remediation item for the collection that already exists.

## The other S1 weaknesses

1. **Every gate in the document is unfunded.** `client/package.json` has no vitest, no playwright, no
   @testing-library, and `.github/workflows/ci.yml` has no unit-test step. Nine mechanisms (CI grep, size
   budget, reorder fixture, 9-response fixture, `on_model`, pacing oracle, lexicon lint, WebKit+Chromium, the
   re-implementation detector) need a runner and a browser harness that no phase schedules and no staffing row
   funds. → a **P0.5 test-harness phase** must exist before P1a's gate depends on it.
2. **The re-implementation guardrail would break today's green CI.** `ci.yml:45-49` already runs
   `maze-playtest.mjs`, `shootout-playtest.mjs` and `archery-playtest.mjs` as required gates, and each carries
   its own rules — so "CI fails any oracle defining its own move or scoring table" either breaks `main` on day
   one or ships with an exemption list that never bites. Six simulators exist, not two (`nest-check`,
   `maze-check`, `maze-playtest`, `shootout-playtest`, `archery-playtest`, `archery-duel-proof`).
3. **The document that P1a implementers will actually build from was outside the supersession scope.**
   `plan/phase-1-template-standardization.md` has zero mentions of `publicProjection`, `beat.role`, chance
   floor, `on_model` or `skeleton_uid`.
4. **The 33 unstaged steps have no home.** 196 steps, 163 with a `stageType`; the remaining 33 are the
   editor/page steps carrying `planner-blocks` and `hero-comic-studio`. They are outside the 13-surface
   enumeration entirely — no `simulate()`, no oracle, no `unsupported` registration. The word "surface" is
   also used with two different taxonomies inside one document.

## The S2 weaknesses

5. **Three guardrails need a scheduler the architecture does not have** — the 72-hour mask TTL, the expiry
   escalation, the auto-created ticket and the max-staleness alarm all require a timed job, on a single Vercel
   serverless function whose existing spend caps already live in per-instance memory. Fix: evaluate the TTL at
   bundle-resolution time (no scheduler needed), or name the cron.
6. **"On-call content ops" is a role that does not exist.** It owns two of C1's three operations at a ≤10-minute
   target; ROLLOUT Part 5 has no ops row and merge authority is one person.
7. **Two standing exit criteria have no data source.** The oracle-catch-rate denominator needs classroom-defect
   counts, but `bug_reports` carries no `bundle_hash`/`step_uid`/`template@version` — the same gap left open in
   QA #18. And "`too-hard` demonstrably fireable" needs ~200 responses per skeleton with no traffic figure
   anywhere in the folder.

## Non-negotiables still missing a mechanism

Condensed punch list; the full table is in the red team's report:

- **architect #3** — `variant_id` appears nowhere; no written executed down-migration.
- **PM #6** — the author-hours gate was traded away, and P1.5/P4/P5/P6 have internal-only exit criteria.
- **content #8** — pilot under-specified (the debate said 2 authors + 1 hand-authored control; P1b staffs 1.0
  and names no control), and the unsigned 1,000 figure survives in `ROLLOUT.md`.
- **content #9** — the "point at the gate" rule is stated but never executed: no required field names its check.
- **narrative #11** — `beat.role` is in no schema doc; no phase ships archetypes or their pacing oracles; the
  "6 archetypes" trace to an unenumerated estimate.
- **art #13/#14/#15** — canvas dims and perceptual distance unnamed; **art slots absent from the template
  tier**; the per-lesson asset budget appears nowhere; `check-assets.mjs` is not in `ci.yml` at all.
- **QA #16/#17/#18** — the two demanded deletions unnamed; the three browser checks never enumerated in the
  document; time-to-detect never recorded.
- **LS #19/#20/#21** — re-key target misdescribed; the seeded 9-response "insufficient evidence" fixture
  absent; "no per-learner code path in the repo" is already false (`student_progress`, `roomPresence.ts`,
  `rooms.routes.ts:452`).

## What the red team confirmed as sound

The C5 measurement table reports 442 / 182 / 172 / 8–14 KB gz exactly, **correcting the debate's own
agent-measured "~451 KB"**; "11 of 228 concepts" and the 17-live-lessons figures match the repo. The
tier-reassignment in C2, the two-id scheme in C4 and the three-operation split in C1 were not challenged on
substance — only on missing mechanisms.
