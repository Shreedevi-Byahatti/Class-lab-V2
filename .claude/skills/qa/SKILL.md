---
name: qa
description: Run a grounded, adversarial QA pass on a change or feature — cite file:line for every finding, verify each against real code, cover multiple lenses, and return a yes/no ship decision. Use for Class B/C changes, pre-merge review, or when asked to "check everything / do QA / find where it breaks."
---

# qa

The review IS the gate (no staging). A QA pass that asserts without grounding is worse than
none — it manufactures false confidence. This skill is how we review here.

## Non-negotiables
- **Every finding cites `file:line` you actually read.** No claim survives without a primary
  source. "It probably…" is not a finding.
- **Run before describe.** If you say typecheck passes, show the exit code — not `| tail`
  output (that masked a real failure once). `pnpm typecheck; echo $?`.
- **Adversarial stance:** try to BREAK it. For each finding, give the concrete failure:
  specific inputs/state → wrong output/crash.
- **Severity:** P0 (ship-blocker) · P1 · P2 · P3. Rank most-severe first.

## Lenses (pick the ones the change touches)
tech-correctness · data-integrity · access/security (service-role bypasses RLS → every query
filters by owner) · child-safety + AI-cost (any prompt/model change) · regression (does the
deploy track / demo flow still work?) · rollout-ordering (code vs hand-applied migration
window) · UX/engagement · content/learning (concept forced? arc intact?).

## Method
1. **Scope + ground:** read the diff and EVERY touchpoint it changes (grep the symbol across
   the repo — a schema/PK change has a blast radius). Verify load-bearing facts yourself
   (e.g., is a column NOT NULL? read the migration).
2. **Fan out** (optional, for big/critical changes): parallel reviewers, one lens each, each
   required to cite file:line and try to break it. Then adversarially verify each finding
   (independent skeptic) before trusting it. Reject findings that don't reproduce in code.
3. **Rollout check** for anything touching migrations: is the code safe on the CURRENT prod
   schema (before the hand-applied SQL)? Is there a broken window? State the exact apply order.
4. **Verdict:** a clear **yes/no on commit/PR**, the confirmed blockers (fixed or listed), the
   non-blockers documented, and the honest **blind spot** (what's build-verified vs
   runtime-proven — local `.env` = prod, so most things are the former).

## Output
Findings list (severity · file:line · concrete failure · confirmed/suspected), then the yes/no
+ blind spot. Fix confirmed blockers before declaring ready; never summarize success on a
failing tree.
