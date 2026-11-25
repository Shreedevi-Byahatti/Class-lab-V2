# Harness² pilot execution checklist

Status: offline setup and controls executing; model generation not started. Protocol and decision rules: [plan.md](plan.md). See [capability-map.md](capability-map.md) for source evidence and the reproduced zero-loop bypass. User supplied a budget of `5`, recorded as US$5 maximum in [run-manifest.json](run-manifest.json); spent US$0.

## 1. Establish supported scope and isolation

Description: identify maze capabilities and a browser execution path that uses the real completion pipeline without production access.

- [x] Record checkout revision, supported blocks/mechanics, and capability gaps in `capability-map.md`.
- [x] Document and prove dummy connection settings, fresh browser contexts, and API/external request blocking for the trusted synthetic probe. This is not an arbitrary-agent or holdout sandbox.
- [ ] Select model/version, nominate educator/reviewer, and define calibration spending limit before paid calls.

Verification: source citations plus isolation evidence; no production requests/writes. Dependencies: none. Likely files: capability map and manifest draft. Scope: S.

## 2. Freeze briefs and review criteria

Description: create the 12 feasible briefs and protect the held-out set from improvement agents.

- [ ] Produce six development and six held-out briefs, two per concept in each split, with reviewer feasibility checks.
- [ ] Freeze public requirements, private checks, teaching rubric, review subset selection, and critical-defect definitions.
- [ ] Record hashes and enforce holdout access separation; confirm structural differences across splits.

Verification: review all brief requirements against task 1 capability map; audit authoring workspace visibility. Dependencies: 1. Likely files: brief bundles, rubric, split manifest. Scope: M (group briefs into bundles if needed).

## 3. Validate one end-to-end evaluation path

Description: make correctness evidence trustworthy before spending on bulk generation.

- [ ] Build positive and negative controls listed in the plan, including valid alternatives and unused-block bypasses.
- [x] Exercise real Blockly/workspace completion and save browser evidence; label uncovered properties unverified. Seventeen synthetic cases: sixteen pass, loose-budget zero-loop still fails. See `evidence/2026-11-02-controls-v2/report.json`. The first unreachable fixture was corrected after review and the suite rerun.
- [ ] Confirm every broken control is detected and all intended positives pass without modifying product rules to fit the test.

Verification: focused checks, browser evidence, `pnpm typecheck`, `pnpm build`, and applicable `pnpm validate:lessons` for implementation. Dependencies: 1–2. Likely files: control fixtures, evaluation adapter, browser runner, focused tests. Scope: M; split if more than five files or multiple sessions are needed.

## Checkpoint A — evaluation readiness

- [ ] Scope supported, environment isolated, holdout sealed, controls proven.
- [ ] Any changes to briefs/evaluator versioned and frozen before comparison.
- [x] Independent skeptical review of the synthetic probe completed; runtime-error discrimination and source provenance findings corrected. This does not approve the future generation executor or holdout isolation.

## 4. Calibrate and freeze the run configuration

Description: demonstrate a traceable run and convert measured usage into explicit spending limits.

- [ ] Snapshot baseline guidance and record first draft, repair, diagnostics, time, and actual cost for one development calibration run.
- [ ] Freeze model/settings, per-arm limits, numerical total budget, timeout/retry policy, run-order seed, and reviewer labels.
- [ ] Confirm B/C have equal spending ceilings; reserve review time and record human-cost assumptions.

Verification: ledger reconciles with provider usage; cap handling and failure recording checked without an expensive batch. Dependencies: checkpoint A. Likely files: run manifest, recorder, baseline snapshot. Scope: M.

## 5. Develop and freeze harness C

Description: improve only the approved instruction/example surface using development evidence.

- [ ] Run development comparisons; retain all attempts and costs, including rejected candidates.
- [ ] Complete at most two revision rounds with failure/change/evidence/limitation entries.
- [ ] Freeze and hash C; verify unchanged evaluator, runtime, permissions, and holdout isolation.

Verification: inspect harness diff and evidence log; quality, child-safety, cost, and independent skeptical review of proposed harness changes. Dependencies: 4. Likely files: improved snapshot, change log, development report. Scope: M, with run artifacts outside tracked docs.

## Checkpoint B — final experiment readiness

- [ ] A/B/C and all evaluation materials frozen; no outstanding capability or leakage issue.
- [ ] Remaining numerical budget covers the planned batch or execution stops before holdout exposure.
- [ ] Educator review schedule confirmed; run manifest complete.

## 6. Execute held-out comparisons

Description: collect all 36 outputs with clean state and no cross-run learning.

- [ ] Run six briefs × three arms × two repetitions in recorded randomized order.
- [ ] Preserve first drafts, final outputs, diagnostics, screenshots/traces, and costs for every attempt.
- [ ] Account for all failures, timeouts, retries, and cap exhaustion without silent replacement/exclusion.

Verification: expected run matrix reconciles with ledger; harness hashes remain unchanged; browser evidence exists or is explicitly missing. Dependencies: checkpoint B. Likely files: run ledger and batch report; external artifact directories. Scope: M.

## 7. Conduct blind human review

Description: measure teaching quality and correction burden without exposing arm identity.

- [ ] Primary educator reviews all outputs using the frozen rubric and 20-minute correction cap.
- [ ] Secondary reviewer checks the prespecified balanced subset and disputed critical findings.
- [ ] Record acceptance, defect severity, correction time/censoring, teaching judgments, and disagreements separately from corrected outputs.

Verification: labels remain blind until reviews freeze; reject unresolved critical defects; no missing-output exclusion. Dependencies: 6. Likely files: review sheet, adjudication log. Scope: M; human scheduling required.

## 8. Analyze and decide

Description: determine whether reusable harness improvement beats both baseline and additional repair effort.

- [ ] Report A/C and B/C comparisons for first drafts and final outputs, paired by brief, including acceptance and censored correction times.
- [ ] Report critical defects, full costs, development amortization/break-even where defined, and sensitivity to human-review rate.
- [ ] Apply all five decision rules and issue an expand/simplify/stop or incomplete/inconclusive verdict with limitations.

Verification: report values reconcile with raw ledger/reviews; two generations are not counted as independent briefs; no claim of student learning gains. Dependencies: 7. Likely files: analysis script, comparison report. Scope: S.

## Final checkpoint

- [ ] All runs and failures accounted for; evidence links usable.
- [ ] Required implementation checks passed with actual output retained; no fabricated green status.
- [ ] No experimental lesson published or production configuration modified.
- [ ] Recommendation presented for review; any larger pilot is a separate decision.
