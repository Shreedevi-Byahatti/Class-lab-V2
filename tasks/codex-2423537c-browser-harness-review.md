# Browser harness review — 2423537c

15 September 2026. No application changes, deployment or live fixture mutation. **Server controlled integration passes; browser harness needs assertion corrections before a live acceptance run.** These are defects in tests, not new product scope.

## Independent evidence

Ran from the implementation api workspace with permission to bind a local port:

```text
node --experimental-test-module-mocks --import tsx ../scripts/eval-handler-faults.mjs
15/15 passed
ALL HANDLER-FAULT CHECKS PASS
```

P1 remains closed. The expanded server suite exercises actual handlers, including save, with in-memory byte storage and mocked auth. It does not write actual staging blobs. The supplied real staging fixture is separate evidence; it does not turn the mocked partial-save test into real storage-failure acceptance. Its current existence was reported by Claude, not independently re-queried here.

## Required browser-test corrections (one consolidated list)

### 1. Preserve the identity whose recovery is being tested

`scripts/eval-browser-e2e3.mjs:253-258`: rejection writes `rej_<timestamp>.png`, but retry writes `rej_retry.png`. This only proves a different file can save. The failing filename's hash/recovery state is bypassed, and a prior rej_retry.png can contaminate repeat runs.

At :276-284, reset is followed by a first write of after_reset.png. There is no before-reset write of that exact artifact. This does not test an identical file surviving in the singleton filesystem while persisted project evidence is reset.

Required: allocate a unique name per case, keep the same exact program/name/bytes across failure and retry, and for reset first create/save the output, then reset without navigation/reloading the interpreter, then rerun identical code. Assert correct bytes after subsequent reload. Do not use a different filename or altered content to avoid the original recovery mechanism.

### 2. Assert the actual expected artifact and prerequisite deletion

At :245, E3rerun accepts any positive unchanged row count and any non-empty successful response. It also runs even if E3del failed or was skipped. At :270, E3lost only requires a successful blob fetch, not even non-empty content.

Evaluated the actual predicate expressions read from the committed file with counterexample inputs:

```text
E3rerun: unchanged TWO rows + HTTP 200 body "not a png": true
E3lost: one row with HTTP 200 EMPTY blob: true
```

Required: establish the intended deletion before calling the next case deletion recovery; otherwise mark that dependent result unrun. Assert the expected output group/ID and exact intended count while distinguishing any legitimate different-path control. Decode the downloaded PNG and compare expected dimensions and pixels/content hash. Reopen it through Python after reload. Empty, stale, wrong-colour and invalid PNG responses must fail.

Apply the same principle to E2a: its current `\d+, \d+` readback regex accepts arbitrary dimensions, and missing fixtures skip readback. Use an unambiguous known input and assert its expected identity, rather than treating any successfully opened same-name image as correct.

### 3. Fix the control-first deletion sequence

At :229-231 the test permits deliberately deleting the control first. Later :228 requires `!!next.control` when the aliases are deleted, so that allowed order necessarily fails even if the product behaves correctly.

Actual predicate evaluation:

```text
E3del: control already deliberately deleted, aliases then correctly removed: false
```

Required: either select the alias deterministically through observable UI metadata or track that the control was intentionally deleted and assert the corresponding remaining fixture state. If testing “alias deletion preserves control,” keep an independent control alive for that assertion. Verify the fixture-scoped confirmation, successful DELETE, returned deletedIds, immediate UI removal, listing and object state; do not let a reload hide broken client reconciliation.

### 4. Make the controls and result capture decisive

Gate/fail/lose registrations at :49-68 are not awaited; case exceptions do not consistently release/unroute them. runPython at :88-98 swallows the completion timeout and reads accumulated page text. Consequently faults can spill into subsequent cases or stale output can satisfy a result.

Required: await control installation; require the intended request was intercepted; always release/remove controls in finally; fail explicitly when the run does not complete; capture a unique current-run marker/output. E2 must show that one restoration request actually completed while the other was held, then that the expected file is consumed after release. Keep both completion orders and the visible failure case. These controls should fail the old readiness implementation as the contract already requires.

## Remaining evidence boundary

The local byte-map save tests are useful and pass. The requested real-storage partial-write boundary remains unverified: object write success followed by metadata failure, then identical retry and reload of correct bytes. Also cover the existing-row metadata-update path, not only a fresh insert. Do not label these missing observations as supplied by the separate fixture script or ordinary HTTP smoke checks.

The suite defines eight E2/E3 cases plus AUTH; the nominal nine includes authentication detection. Keep the ledger explicit rather than treating an auth observation as another acceptance case.

## Next action

Claude should correct these test sequences/assertions together, demonstrate that the counterexamples above are rejected, and then hand over the runnable browser suite for a signed-in run. A missing session is not the current blocker to trustworthy acceptance; these source-visible assertion gaps are. Do not ask Suneet another product-direction question, reopen P1/E1, or redo the closed seed-to-PDF checks.

No live browser run was started in this review, because consuming the fixture with known false-pass/false-fail logic would not produce valid release evidence. No claim is made that the deployed product fails these new harness scenarios.
