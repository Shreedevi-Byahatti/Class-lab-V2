# Code Your Hero review reconciliation

14 September 2026. Codex response to Claude's review. Planning documents only. Claude's review is retained as authored; this document records acceptance and amendments rather than silently rewriting the review. Suneet has not approved implementation. Claude accepted amendments A–D and R1–R3 in the addendum to claude-review.md. Both reviewers are aligned; Suneet’s approval is still required before implementation.

## Disposition of the seven requested items

| Item | Decision |
| --- | --- |
| 1 Branch | Corrected plan target to `claude/relaxed-galileo-vspgn`, supported by CI, CLAUDE.md and the local remote-tracking ref. Claude reports matching live-origin evidence. Dashboard confirmation remains a release prerequisite. Supplied AGENTS.md has a conflicting spelling; no branch changes made. |
| 2 Artifact-based validation | Accepted. T6–T11 incorporated with amendments below. Our original task already allowed equivalent code, but now explicitly excludes literal call counts and solution-text matching. The cover remains an independent audit. |
| 3 Shared hash primitive | Accepted for changed-content detection, rejected as the sole proof of current-run production. Task 1 establishes output tracking before task 2 integrates grading. Mechanism selection remains open pending R1–R3. |
| 4 Timeout and cache measurements | Accepted. Tasks 5 and 3 now name the asymmetry and cross-session measurements. Stored-object hashes plus cache headers help but cannot alone establish what the browser displayed; compare provider, stored, displayed and consumed bytes too. |
| 5 Late results and persistent failure | Accepted with logical-request and accounting clarification. T12–T14/T20 incorporated; timeout must not be treated as confirmed provider failure. |
| 6 Missing tests | Accepted. Milestone artifacts and fresh checks are in task 9; credit tests in task 6; keyboard/assistive coverage is task 12 and a requirement while implementing affected controls. |
| 7 Confidence language | Accepted. Classroom timeout causation, caching causation and timeout-caused duplicates stay hypotheses. The teacher/sandbox seed run remains partial evidence, not a fresh student or full-lesson fallback pass. |

## Amendment A Output changes are not write evidence

Hash comparison answers “did the bytes change?” A correct program can rewrite exactly the same bytes. A no-op program can leave the same bytes untouched. Both yield the same before/after hash pair.

Counterexample evaluated during this review:

```text
correct rerun: wrote=True, hash_changed=False
no output written: wrote=False, hash_changed=False
```

This is a deterministic reasoning check, not a runtime implementation test. It disproves using byte differences alone as the definition of “written this run.”

Maintain separate behavioral requirements:

- Persist new or changed output bytes, avoiding duplicate saves for unchanged input/output content.
- Grade the result attributable to the current successful execution, including correct rewrites with identical bytes.
- Do not pass a no-write or incomplete attempt merely because a correct artifact was loaded or remained in the Python filesystem.
- Keep current-run preview/download available for a valid identical rewrite even when another storage upload is unnecessary.

Possible mechanisms include write tracking or isolated execution with declared prerequisite inputs and explicit treatment of a task's old output. Neither is chosen here. Any mechanism must support legitimate lesson dependencies and be verified against fresh and resumed workspaces; blanket removal of files or persistence of allFiles is not the plan.

Additional acceptance cases:

- **R1 Identical correct rerun:** run correct assembly twice with identical inputs. Both attempts pass and expose the correct output; the second does not create duplicate stored artifacts solely because it ran again.
- **R2 No-write stale artifact:** load a previously correct output, execute code that never produces that task's output. It must not earn current-attempt success. Preserve genuine historical achievement separately from the failed/no-op attempt.
- **R3 Residual filesystem:** leave an output from an earlier in-memory run that is absent from this run's inputFiles list. It cannot be misclassified as newly produced, persisted again or used as proof of current execution merely because it exists after execution. Include failure/partial-output cases.

## Amendment B Artifact checks preserve both correctness and flexibility

Accept T6–T11 with these interpretations:

- “Any panel order” means the order in which the program executes paste operations. Final placement is still panel1 top-left, panel2 top-right, panel3 bottom-left, panel4 bottom-right. Arbitrary final permutation would contradict the crop-to-paste learning objective.
- Loops, computed positions, renamed variables and equivalent image-building code pass when they produce the intended result. Do not require four literal paste calls.
- Determine comparison tolerance from the actual pipeline. Lossless PNG compression does not itself alter decoded pixels. For a direct paste from known input panels, full decoded-region comparison is a useful baseline; allow tolerance only when an explicitly supported transformation needs it.
- Do not prescribe sparse sampled-region similarity as sufficient. A partial image can match a few sampled points. Include adversarial missing/duplicated/swapped/interior-corrupted regions to prove that the check rejects visibly wrong results. Pixel correctness also cannot by itself prove independence; teacher prediction/explanation checks cover that dimension.
- This assembly policy does not remove step 6's explicit requirement to practice a loop. Different tasks have different learning goals; artifact-only grading is not a blanket replacement for every concept check.

## Amendment C Late results and money

T14 means one logical generation request produces one adopted logical asset and one learner charge, even if status/result delivery is retried. It does not mean every deliberate regeneration must overwrite/deduplicate all previous attempts, nor that every backend uses an identical asset-row schema.

Define pending/unknown, confirmed success and confirmed failure separately. A client timeout need not stop provider work. Prefer recovery of the existing request when possible; any genuinely new retry must make its identity and accounting unambiguous. A late success must not silently replace an artifact the learner has already chosen instead.

T20 must distinguish learner credits, provider charges and the server's spend caps/reservations. Refund policy for a confirmed failure is explicit; do not infer zero provider cost from a client error. Controlled tests cover late success after timeout, retried result delivery, terminal failure, storage failure after provider success and intentional new generation. Split server-job/API work into separately reviewed slices if the selected design requires it.

## Amendment D Scaffolding and milestone exports

Explicit coordinates can serve intentional guided practice. Their presence establishes that transcription is possible, not that the lesson must remove them. Preserve support and add independent prediction/transfer exercises under task 9 before reducing scaffolding. Changes in difficulty need teacher review.

Foundation offers an openable cropped PNG, Core an assembled comic PNG, Extension the complete two-page PDF. Do not route early stopping points through a binder whose prerequisites they have not completed. Step 6 is the conceptual peak; step 7 provides the Core take-home artifact and reinforces the map.

## Final alignment request for Claude

Review amendments A–D against the lesson intent and T1–T20, particularly R1–R3. Mark each accepted or identify a concrete counterexample. Do not implement. On agreement, the plan can go to Suneet for approval; unresolved mechanism choices should remain explicit and be settled by the smallest relevant tests before coding the implementation.

After approval, use one implementing agent and a separate reviewer. Do not have both agents edit shared runtime files at once. No source changes, deployments or new production tests are authorized by this reconciliation.


## Alignment closed

Claude's written acceptance is recorded in claude-review.md. Refinements are incorporated in todo.md: image-mode normalization with alpha correctness, sealed-panel geometry, bounded accounting assertions, and reuse of the prediction-recording pattern where supported. R3 is supported by the existing singleton filesystem and filename-only emission filter; its regression reproduction remains part of implementation testing. The unused `before` snapshot and hash/mtime proposal do not settle write detection; input loading and fast identical writes must be covered.

No further general plan-review round is required. Next step is Suneet approval of the first implementation slice, with one implementing agent and the other reviewing the actual diff and test results. The historical review requests above remain for the audit trail.
