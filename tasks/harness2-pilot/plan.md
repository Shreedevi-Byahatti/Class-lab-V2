# Harness²-inspired ClassLab authoring pilot

Prepared 2026-11-02. Status: offline controls executing; generation has not started. User approved saving this separate plan under `tasks/harness2-pilot/` and subsequently instructed execution. Execution checklist: [todo.md](todo.md). Capability evidence: [capability-map.md](capability-map.md).

## Question and scope

Does improving the authoring harness produce better unseen ClassLab lessons with less human correction, and does that gain justify the full cost?

Run an offline experiment using the existing maze stage for ages 6–8: sequencing, loops, and conditionals. No publishing, student participation, production credentials, new stages, generated art, backend changes, or curriculum expansion. Use approved existing assets and supported mechanics. This measures authoring quality and efficiency, not learning gains in children.

Every generated lesson contains a story introduction, concept explanation, one guided puzzle, two independent puzzles, one debugging task, two understanding checks, hints, teacher guidance, intended solutions, and concept-specific success criteria. Fix the time target and supported output fields in each brief before generation.

This is a Harness²-inspired comparison, not a reproduction of its published protocol. We test reusable instruction improvements separately from spending more on repair.

## Evidence and limits

- `scripts/eval-lesson.mjs:50` implements maze path checks; `:88` checks some naive movement solutions. Neither establishes comprehensive runtime or pedagogical correctness.
- `scripts/maze-playtest.mjs:3` describes a copied simulation of the variable mechanic, not a general execution of the actual stage.
- `client/src/components/workspace/AppLabPanel.tsx:722` checks the stage result and then mastery requirements; `:729` prevents completion when declared requirements are unmet. Tests must inspect completion, not merely target arrival.
- `client/src/lib/blockly/stages/registry.tsx:18` includes the maze stage in the current stage union.
- `package.json:12` defines the existing lesson-validation pipeline.
- `docs/platform-v2/README.md:3` labels that folder a proposal awaiting approval. Its generation pipeline and generator-evaluation ideas are context, not shipped capabilities or implementation authorization.
- Archive studied: `/Users/suneetjagdev/Downloads/harness2-main.zip`, archive revision `6868817518876de8fd170c6a8354daca273b6191`. Extracted inspection copy: `/private/tmp/classlab-harness2-kbubfs6q/harness2-main` (temporary; do not depend on its persistence).
- Harness² reference: https://arxiv.org/abs/2610.14224 . Archive `harness2/core/ledger.py:15` documents four task rollouts and three improvement stages per recursion unit, excluding selection/reflection from that ledger. We are not assuming those costs equal this pilot's costs.

Source locations describe the checkout inspected during planning; record and recheck the commit when execution starts. No test or production-health result is claimed here.

## Brief set and holdout discipline

Prepare 12 feasible briefs, with two development and two held-out briefs per concept. Different puzzle structures must distinguish held-out tasks; cosmetic reskins do not count as transfer.

Each brief freezes: age band, concept, prerequisites, teaching objective, story constraints, time target, available blocks, supported mechanics, expected difficulty, output schema, and public acceptance requirements. A reviewer confirms feasibility before freezing the set.

Only the six development briefs are visible during improvement. Keep held-out briefs, private solutions, negative fixtures, and reviewer labels outside authoring/improvement workspaces. Model-facing development diagnostics are allowed; private held-out cases and reviewer outcomes are not.

During final testing each run receives only its own brief and the frozen common materials. Do not carry memory or results between held-out runs. Holdout exposure to an improver invalidates that split: report it and create a replacement split before continuing; never quietly relabel exposed tasks.

## Experimental arms

| Arm | Harness | Generation effort |
| --- | --- | --- |
| A: baseline | Frozen applicable current authoring guidance | Initial draft plus at most one diagnostic repair |
| B: extra repair | Same harness as A | Initial draft plus at most three diagnostic repairs |
| C: improved harness | Development-refined instructions, frozen before holdout | Same limits as B |

These are experiment settings, not claims about a universal current workflow. Snapshot the actual included skills, examples, prompts, and tools. Keep model/version/settings, common source materials, evaluator, timeout policy, and asset access fixed. B and C have identical per-run spending ceilings. Record actual usage; equal ceilings do not imply equal spending.

Retain initial and final drafts separately. Report A versus C and B versus C, plus first-draft comparisons. An improvement over A alone does not establish that harness learning beats extra effort.

## Development procedure

1. Run the development briefs to expose baseline failures.
2. Propose bounded edits to planning/drafting instructions, approved-example selection, or diagnostic interpretation.
3. Compare candidates on the same development briefs under recorded limits.
4. Adopt only edits supported by execution evidence and document limitations.
5. Permit at most two revision rounds; freeze the final C harness and experience materials.

Every adopted edit records: observed failure, proposed change, comparison evidence, expected benefit, and limitations. All development runs and rejected candidates count toward development costs.

Keep schemas, validators, private fixtures, scoring criteria, safety rules, release permissions, runtime code, and model choice immutable during improvement. Exclude generated executable scripts/plugins from the editable surface. If the evaluator must change, version it and restart affected comparisons consistently rather than adjusting it for one arm.

## Evaluation before generation

Establish supported mechanics and construct positive/negative controls:

| Fixture | Required observation |
| --- | --- |
| Intended correct solution | Completes through the actual workspace |
| Valid equivalent solution | Completes without matching example syntax |
| Unreachable target | Fails solvability/completion check |
| Loop puzzle solved with unrolled movement | Does not satisfy declared concept completion requirements |
| Required block present but unused | Does not provide false evidence of concept use |
| Conditional with no meaningful decision | Flagged by behavioral/teaching review under the frozen brief criteria |
| Incorrect checkpoint key | Rejected by the applicable correctness check |
| Missing asset/reference | Detected before acceptance |

Use schema/static checks for structure, real browser execution for behavior, and human judgment for pedagogical properties not mechanically demonstrated. Do not implement another copied maze-rule oracle as ground truth. Label unsupported checks unverified. A block's presence alone does not establish understanding or meaningful use.

The evaluator gate passes only when broken controls trigger expected findings and positive alternatives pass. If actual runtime behavior cannot support a planned requirement, document the capability gap and revise scope before freezing briefs; do not silently weaken the success rule.

Browser tests must cover Blockly execution, target result, completion state, feedback, and applicable concept requirements. Record clipping, readability, missing assets, and interaction failures. Use clean run state and no production-backed app configuration. Prove isolation before interacting with the app.

## Held-out execution

Run six briefs × three arms × two independent generations = 36 outputs. Freeze and hash the briefs, harnesses, evaluator, common materials, and runtime revision first. Randomize arm execution order and reviewer labels with a recorded scheduling seed. Do not claim that seed controls model sampling.

Start every generation and browser run with clean state. Log malformed outputs, timeouts, exhausted budgets, and infrastructure failures. Never silently regenerate or exclude unsuccessful outputs. Define an infrastructure-retry policy before the batch; retain all attempts and their costs, and distinguish infrastructure failures from authoring failures.

Record per run:

- Brief ID, arm, repetition, source commit, model/settings, harness/evaluator hashes.
- Tokens, actual monetary cost, wall time, retries, and repair count.
- First draft, every repair, final output, diagnostics, and browser evidence.
- Blind reviewer ID, judgment, corrections, elapsed review/correction time, and rejection reason.

An output's generated teacher key is task content, never independent truth for the evaluator. Do not use real student records or classroom transcripts.

## Human review and metrics

One educator reviews all outputs blind. A second reviewer independently reviews a balanced subset spanning all concepts and arms, plus disputed critical findings. Fix the subset selection rule and rubric before reviewing. An AI-only review is exploratory evidence and cannot satisfy the human-quality gate.

| Metric | Definition |
| --- | --- |
| First-pass acceptance | First drafts pass required checks and human review without correction |
| Final acceptance | Final outputs accepted after permitted repairs |
| Correction burden | Human minutes needed to make an output acceptable |
| Critical defects | Incorrect teaching, false completion, unsafe content, or unusable required activity |
| Teaching quality | Clarity, progression, age fit, story coherence, teacher usability |
| Cost per accepted lesson | All relevant generation/evaluation/review costs divided by accepted outputs |

Cap correction work at 20 minutes per output. Unfinished outputs remain rejected and their correction time is recorded as at least 20 minutes (right-censored), not as a quick success. Report acceptance and time together; do not calculate an apparently improved median from accepted outputs alone. If censoring prevents estimating a median or the 25% reduction, mark that criterion inconclusive.

Compare arms within each brief, aggregate the two generations per brief, and show all six brief-level comparisons. Repeats are not independent curriculum cases. Report reviewer disagreement and resolution. Separate raw model output quality from quality after human fixes.

## Decision rules

These are proposed pilot thresholds, to be frozen before paid execution. Expand only if C:

1. Reduces median correction burden by at least 25% versus A without lowering acceptance (if baseline median is zero, this threshold is not estimable; report no demonstrated time advantage).
2. Beats B on correction burden or acceptance under identical spending ceilings.
3. Shows benefit on at least four of six held-out briefs, using acceptance first and correction burden second to determine brief-level improvement.
4. Does not increase observed critical-defect rate; no accepted output retains an unresolved critical defect.
5. Has a plausible full-cost advantage after accounting for harness-development effort.

Report development cost separately from recurring operating cost. Compute a break-even accepted-lesson count only if recurring savings are positive, with the assumed human hourly rate explicitly stated. Include uncertainty and sensitivity to review cost. Six briefs are a screening pilot, not a statistically definitive claim of general superiority.

If B matches C, prefer the simpler repair workflow. If improvements vanish on holdout, report overfitting. If evaluation cannot distinguish good and broken content, stop generation and improve evaluation. A positive result earns a second-stage experiment; it does not authorize publishing or autonomous harness promotion.

## Budget and prerequisites

Before paid execution, select a fixed model/version, name the educator/reviewer, freeze the rubric, and calibrate one development run. Include calibration spend in the development total. Estimate total model/evaluation spend from measured usage, then record a numerical total cap and per-run caps in the run manifest. No numerical spending authorization is implied by this planning document.

Stop on the total cap, invalid holdout isolation, unsafe environment configuration, or invalid evaluator. Preserve partial results and label the experiment incomplete. Never silently reduce holdout coverage or switch models to fit the remaining budget.

Review capacity: 36 outputs × a maximum of 20 correction minutes = up to 12 primary correction hours, plus initial assessment, second review, development, and setup. Reserve reviewer time before generating the full batch.

Execution update: the user supplied `5`, interpreted as a US$5 total model-spending cap; US$0 spent. The trusted synthetic browser fixture is implemented. Exact model, metering/per-run limits, full evaluator coverage, holdout isolation, and educator availability remain unresolved. See `run-manifest.json`. A $0.25 calibration allocation is reserved within the cap, not additional budget. Do not reduce the agreed sample silently if calibration shows the full comparison is unaffordable.

## Deliverables and implementation boundaries

Planned artifact root: `tasks/harness2-pilot/`. Keep the checked-in plan/checklist separate from large generated artifacts and any private holdout material. Define an access-separated run location in the manifest; directory naming alone is not access control.

Deliver: capability map, frozen manifest, 12 briefs, evaluator controls, baseline/improved harness snapshots, development change log, complete run ledger, blind review sheet, and comparison report with an expand/simplify/stop decision.

Implementation must use an `agent/*` branch and preserve unrelated work. No application code or production state changes are part of saving this plan. Future harness or prompt changes require the repository's AI quality, child-safety, and cost evaluation plus independent skeptical review. Run `pnpm typecheck`, `pnpm build`, applicable lesson validation, and focused tests for implementation; browser proofs remain necessary. Load release-verification if implementation touches deployment/server behavior. Only Suneet merges.
