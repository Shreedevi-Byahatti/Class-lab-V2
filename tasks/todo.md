# Code Your Hero proposed tasks

Status: aligned proposal accepted by both reviewers, pending Suneet approval; not authorized implementation. Test IDs refer to claude-review.md, with binding amendments in reconciliation.md. Evidence and scope decisions: [plan.md](plan.md).

## 1 Preserve changed Python outputs on rerun

- [ ] Emit and persist an output when the learner changes it, even when it was loaded from a prior run. Do not resave every unchanged input.
- [ ] Verify correct image/PDF bytes survive refresh and feed the next step.

Why: the walkthrough's corrected four-panel assembly left a saved two-panel image. This undermines debugging and the final artifact.

Acceptance: run two-panel assembly, correct it, rerun, refresh; file preview, next-step input and saved bytes all contain four panels. Repeat with cover and PDF edits. Unchanged source assets are not duplicated.

Acceptance tests: T1–T5 plus R1–R3 in reconciliation.md. Compare the full pre-run filesystem with post-run bytes for persistence; do not confuse unchanged bytes with no write. Preserve current-run production evidence for task 2.

Verification: focused runtime/output tests plus browser replay with pre-existing outputs. Dependencies: none. Likely scope: pyodide.ts, ProjectWorkspacePage.tsx and focused tests (M; B).

## 2 Make comic completion checks test the intended work

- [ ] Reject an incorrect current-run artifact regardless of source structure. Never count literal paste calls or match the intended solution text. Audit the cover independently.
- [ ] Verify current-run semantic output, including panel placement and page order, while allowing equivalent valid solutions.

Why: unchanged assembly passed and awarded XP in production. Checks must support learning evidence, not merely file existence or one function name.

Acceptance: missing/duplicated/misplaced panels fail with useful feedback; complete equivalent code passes; old saved artifacts cannot supply success for an incomplete current attempt. Audit other comic checks and split additional fixes into focused tasks if needed.

Acceptance tests: T6–T11 with reconciliation amendments. Check full page geometry and required quadrant contents, allow explicit pastes/loops/computed coordinates/renamed variables/arbitrary invocation order. Correct identical reruns pass; no-write or incomplete current attempts cannot borrow an old passing artifact. Tolerance must be justified by actual image transformations; sparse samples alone are insufficient.

Verification: negative and positive grading cases, followed by fresh and resumed browser attempts. Dependencies: 1 for artifact integration. Likely scope: lesson JSON, grader and tests (M; B).

## 3 Trace regeneration identity before choosing a caching fix

- [ ] Compare requested prompt/source, provider result, stored object and displayed/consumed file for same and changed prompts.
- [ ] Reproduce duplicate-filename selection on staging and record the actual failure layer.

Why: the teacher reported repeated output; production replay also produced duplicate filename entries. Neither proves caching is the root cause.

Acceptance: a bounded evidence report identifies whether new bytes were generated/stored/displayed and which source Python/remix selects. If stale identities are confirmed, propose versioned storage or cache invalidation with one consistent current-asset rule; choose after evidence, not by assumption.

Measurements in BOTH teacher and student sessions: hash the provider result, stored object before/after regeneration, displayed response and Python-consumed bytes; record URL/asset/request identity and cache-control/age headers where present. Missing headers are not proof of no caching.

Verification: compare content hashes and asset/request identifiers in staging; avoid logging unnecessary learner text. Dependencies: none. Scope: diagnostic review of storage, image route, asset selection; follow-on implementation separately sized (S investigation; API changes classified up).

## Checkpoint A

- [ ] Incomplete work fails; corrected work visibly updates and survives reload.
- [ ] Regeneration evidence distinguishes provider behavior from storage/display behavior.
- [ ] Focused tests, typecheck, build and lesson validation pass on implementation; review the preview before continuing.

## 4 Make the artifact available at the finish

- [ ] Show a durable link to the current PDF after binding, after reload and on the final step.
- [ ] Confirm downloaded bytes contain the current cover first and the complete comic page second.

Why: this replay passed binding but offered no fresh console PDF; the existing asset link opened a blank in-app viewer. Separate runtime freshness from browser download compatibility.

Acceptance: fresh and resumed lessons can obtain and open the current two-page PDF in supported browsers. Portfolio completion does not substitute for artifact verification. Browser limitations have a clear alternative download path.

Verification: open/download PDF in normal Chrome and another supported browser; inspect both pages. Dependencies: 1–2. Likely scope: console/download UI, workspace and tests (M; B).

## 5 Identify the reported async failure stage

- [ ] Collect exact message, device/browser, teacher versus student context, and whether failure occurred in prompt expansion, image generation, saving or Python startup.
- [ ] Add minimal request correlation/status where missing, with no sensitive raw prompt logging by default.

Why: “async error” does not identify a root cause; a teacher success does not verify the student endpoint. Source verifies that student image calls inherit a 30-second abort while teacher calls have no client timeout. First test controlled completions before/after 30 seconds in both paths, correlate the real incident if available, and explicitly distinguish this mechanism from proven classroom causation.

Acceptance: a failed attempt is attributable to its stage and request; expired session, network failure, provider failure and storage failure are distinguishable. Establish a reproducible failing case before claiming a fix.

Verification: controlled staging failures and one actual reported case if available. Dependencies: none. Likely scope: API helper, generation UI, relevant route and tests; split instrumentation from behavior fixes (M; B/C).

## 6 Recover without losing the request

- [ ] Keep prompt, source image and settings available with a persistent failure explanation and Retry/Continue with sample art.
- [ ] Bound waits appropriately and prevent duplicate submissions or incorrect credit accounting on retry.

Why: the wizard closes before completion and its failed generation entry is cleared after six seconds in source. Classroom recovery must be usable after the teacher notices the problem.

Acceptance: T12–T14/T20 with reconciliation amendments. Failure and recovery remain visible after 60 seconds and a tab switch, until deliberate dismissal/retry/resolution. Retry preserves prompt/source/settings and avoids repeating the wizard. Define an explicit pending/unknown state after client timeout; recover/adopt a late successful result by logical request identity rather than issuing another paid call blindly. A recovered successful request yields one logical asset and one charge. A new user-requested regeneration is a separate request, not globally deduplicated. Separate learner credits from provider spend: client abort is not proof of provider cancellation or refundable spend. Define terminal-failure refund policy and reconcile confirmed server outcomes. Test Python startup separately from execution timeouts.

Verification: staging tests for network/provider/storage failures and late results, plus teacher/student browser attempts. Dependencies: 3 and 5. Likely scope: generation UI/state, API helper and tests; separate server job changes if needed (M per slice; classify API/AI changes up).

## 7 Expose an explicit coding path with sample art

- [ ] Let the learner choose sample art at the start or after a failed/unsuitable generation.
- [ ] Clearly label sample art and keep AI optional; preserve personal work and distinguish skipped generation from demonstrated prompting skill.

Why: usable input images already ship, but teachers need a visible continuation path rather than an undocumented workaround.

Acceptance: a fresh student can reach the agreed coding milestone with provider calls disabled; later personalization does not destroy code or silently mix old/new artifacts. No AI achievement is awarded merely for choosing sample art.

Acceptance tests: T15–T16. Full student fallback remains unproven; Claude only exercised step 4 locally in a teacher/sandbox session. Step dots already permit navigation, so this is an explicit continuation/signposting change, not removal of a proven lock.

Verification: complete a clean staging student run with generation unavailable, then personalize and rerun. Dependencies: 1, 2, 6. Likely scope: lesson data, workspace, progress handling and tests (M; B).

## 8 Correct the AI teaching contract and validate usable strips

- [ ] Replace exact-output guarantees with accurate guidance and a visual four-panel acceptance check.
- [ ] Preserve the 2×2 crop contract through prompt expansion/review; offer bounded retry or sample art for malformed strips.

Why: stronger wording alone cannot guarantee panel layout. Learners should not be blamed for model errors, and five-panel art must not flow unnoticed into quarter cropping.

Acceptance: present a 2×2 overlay with accept/regenerate/use-sample actions as “check the AI’s work,” a learning activity. Copy does not guarantee identity/layout; a teacher/learner can reject unsuitable art and continue; evaluate panel count, equal quadrants, likeness and cost across representative attempts. Do not add an expensive automated vision validator until an eval justifies it. Compare deterministic composition only if simpler safeguards are inadequate.

Verification: content review plus bounded staging AI evaluation including deliberately malformed examples; safety/cost gates for prompt/model changes. Dependencies: copy can proceed alone; acceptance/recovery depends on 6–7. Scope: lesson content first (S), then bounded UI slice (M; B/AI).

## Checkpoint B

- [ ] Teacher and student can recover or complete coding without AI.
- [ ] Correct/current artifacts are downloadable; failures preserve context.
- [ ] Preview/runtime verification and AI quality/safety/cost gates pass where applicable.

## 9 Add Python-specific session milestones

- [ ] Define Foundation (open/crop), Core (loop/assemble), Extension (cover/PDF) with teacher guidance and an artifact at each stopping point.
- [ ] Check understanding through a small prediction/change/explanation, separate from technical delay and copying.

Why: teachers need useful stopping points, but CSS/JavaScript milestones do not fit this lesson.

Acceptance: each milestone names observable understanding, deliverable and support level; only full completion is labelled full completion; teachers rehearse timings and can stop with a meaningful artifact.

Acceptance tests: T17–T18. Foundation offers an openable cropped PNG; Core an assembled PNG; only Extension requires the two-page PDF. Test every concept check from fresh state. Review explicit-coordinate starter comments as guided scaffolding; do not remove support by default. Add an independent prediction/change exercise where understanding must be demonstrated.

Verification: curriculum review and timed teacher rehearsal on repaired flow. Dependencies: 1–2, 4, 7. Likely scope: lesson content, teacher guidance, milestone presentation (M; B). Load teacher-key skill if editing teacher keys.

## 10 Improve the explanations that still need teacher rescue

- [ ] Reuse crop/loop interactives; connect the highlighted code to the learner's actual before/after output.
- [ ] Improve theory readability at narrow widths and test edit → run → inspect transitions.

Why: existing visuals should earn their place through clearer understanding. Narrow-panel theory was visibly cramped in this walkthrough; the wider editor was usable.

Acceptance: a learner can predict and observe one coordinate/loop change; theory remains readable in the supported split-screen layout; teachers retain room for discussion.

Verification: supported viewport/browser checks plus observed teacher walkthrough. Dependencies: 1, 9. Likely scope: existing concept visuals and workspace layout; split independent changes (S/M; B).

## 11 Guide project choice by readiness and interest

- [ ] Establish actual Grade 8 assignment policy and a short teacher readiness/interest guide.
- [ ] Pilot foundational versus standard/extension choices with teachers before changing defaults.

Why: grade does not prove coding experience. The report supports a placement review, not automatic reassignment or an immediate new app build.

Acceptance: teachers can identify a suitable path using prior coding exposure and preference for AI; Tech Facts App is evaluated separately; the report's Planner/CSS/JS feedback is assigned to its correct lesson before implementation.

Verification: curriculum-owner review and a small teacher pilot, with learning evidence and technical delays considered separately. Dependencies: 9. Scope: guidance first (S); catalog/assignment behavior is a separate reviewed change.

## 12 Verify keyboard and assistive use

- [ ] Make generation, retry, sample-art selection, strip inspection and step navigation operable by keyboard with clear accessible names and focus.
- [ ] Announce generation status/errors and provide textual alternatives for the visual strip check.

Why: the recovery path must work without a mouse and must remain understandable when a visual overlay is not available.

Acceptance: T19 expanded to focus order/return, screen-reader status and keyboard operation of all new decisions; no visual-only success gate.

Verification: keyboard and screen-reader walkthrough of fresh and failed attempts. Dependencies: 6–8; requirements apply during those tasks, with this task completing the integrated audit. Likely scope: wizard, step tracker/recovery and focused checks, split fixes by component (S/M; B).

## Final review gate

- [ ] Fresh student and resumed teacher walkthroughs cover all ten steps, failure recovery, output freshness and actual PDF pages.
- [ ] Each implementation slice passes its AGENTS.md gates and has rollback/blind spots recorded.
- [x] Claude accepted reconciliation amendments A–D and R1–R3; no unresolved learning-contract disagreement remains.
- [ ] Suneet approves the reconciled plan before implementation and reviews PRs before production merge. Verify the actual Vercel production branch before release.


## Approved review refinements and first implementation scope

Review agreement is recorded; implementation is not yet approved.

- Before PR work, correct the three production-branch references at AGENTS.md:85/88/90 to match `claude/relaxed-galileo-vspgn`. This is a documentation correction, not a branch creation/rename or a change to the hook. The Vercel dashboard check remains a release prerequisite.
- First slice: task 1, including T1–T5 and R1–R3 regression cases and the run-output evidence needed by task 2. Demonstrate current failures before choosing the smallest adequate mechanism. Task 2 follows in a separate slice; do not include AI, layout, milestones or curriculum changes in the first runtime fix.
- A hash/mtime snapshot is only a candidate. Validate fast identical rewrites and ensure input hydration is not mistaken for learner writes; take the execution baseline after input loading. Include residual files. Prefer stronger write evidence if timestamps cannot reliably distinguish writes.
- Assembly checks use actual sealed-panel geometry and compare complete decoded regions in a common image mode. Preserve meaningful alpha: opaque RGB/RGBA equivalents pass, but conversion must not conceal missing/transparent regions. Swapped or unsealed panels fail.
- Credit/retry tests assert logical-request accounting and defined refunds using controlled conditions. They must not promise exact global cap arithmetic across serverless instances; distributed cap hardening is separate scope.
- Reuse the `type: question, commit: true` prediction pattern where compatible with this lesson's renderer; verify integration before assuming it is available. A recorded prediction supports teacher interpretation and is not itself proof of mastery. Do not score it or remove scaffolding as part of the runtime fixes.
