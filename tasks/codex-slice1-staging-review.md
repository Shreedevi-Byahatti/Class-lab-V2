# Slice 1 — staging recommendation

Reviewed `ca987bcc` and `0d7ebf07` on 14 September 2026.

**Recommendation: proceed to a bounded staging validation of slice 1 before
slice 2. This is not production approval or a claim that slice 1 is complete.**

Verified independently:

- The supplied A/B/D/E script passes: superseded rules fail 12 cases; current
  rules fail 0 cases; `ALL OUTPUT-FRESHNESS CASES PASS`.
- Actual `runPython` with locally available Pyodide 0.26.4, hosted in Node,
  now handles the five runtime cases correctly in one interpreter:

```text
identical:    produced [tiny.txt], bytes SAME
read:         produced [], bytes SAME
truncate:     produced [tiny.txt], bytes empty
replace:      produced [tiny.txt], bytes NEW
failed write: produced [], bytes NEW (unchanged)
```

These independently close the previously reproduced runtime counterexamples.
I read the committed browser harness but did not independently rerun it; Claude's
browser result and mutation-test evidence remain attributed to Claude.

## Remaining correction: invalidation followed by hydration

The individual deletion and hydration cases pass, but their composition does not.
Teacher sandbox hydration in `client/src/store.ts` merges hashes as
`{ ...serverState.outputHashes, ...local.outputHashes }`. Clearing a local key is
not a tombstone, so older server evidence reappears. `reconcileOutputHashes` then
retains it whenever any same-name row survives.

Reproduction with the actual helpers and the component's merge expression:

```js
const local = { outputIds: ['old'], outputHashes: {} }; // deletion invalidated B
const server = { outputIds: ['old', 'deleted'], outputHashes: {'hero.png': 'B'} };
const hashes = reconcileOutputHashes(
  {...server.outputHashes, ...local.outputHashes},
  [...new Set([...local.outputIds, ...server.outputIds])],
  {old: {filename: 'hero.png'}},
);
shouldPersist({producedHash: 'B', storedHash: hashes?.['hero.png'], storedPresent: true});
// actual false; required true
```

Actual output:

```json
{"case":"local deletion invalidation followed by older server hydration","hashes":{"hero.png":"B"},"persist":false,"expectedPersist":true}
```

Verified: the merge/helper decision. Inferred from the existing asynchronous
state/storage paths: a deletion or uncertain-save invalidation can be newer than
the fetched server blob. This was not exercised against real storage.

Required: preserve invalidation across hydration, or discard conflicting evidence
conservatively. Do not treat absence of a local key as evidence that an older
server hash remains valid. Cover deletion AND uncertain-save invalidation followed
by hydration. Review teacher-room and student merges as well.

## Staging exit checks

Run against the exact candidate commit and verify that app/API/storage target
staging before generating test data:

1. Save A, correct to B, reload: open/download the saved artifact and check its
   actual bytes. Repeat an identical run and compare row counts.
2. Exercise failed save, deletion of one duplicate, and reset, then rerun and
   reload. Include hydration after local invalidation and a partially completed
   save (object updated but row insertion failed), using controlled failure
   injection if needed.
3. Cover teacher sandbox, teacher room and student sessions; confirm output hash
   state round-trips without resurrecting invalidated evidence.
4. Run the lesson's sequence in one browser session. Isolated provenance cases
   are useful, but do not settle the handoff's unexplained cross-case filesystem
   observation. My Node sequence passed; browser behavior still needs checking.
5. Measure hashing time in later image-heavy steps on a representative browser
   and device, recording payload sizes and before/after timings.

Record commit, session type, expected/actual result and evidence. Resolve failures
within slice 1 before building slice 2 on its output contract. No production
merge or deployment is approved by this review.
