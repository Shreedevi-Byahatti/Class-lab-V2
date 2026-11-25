# Student-output fixes — independent re-review

Reviewed `dc745227` on 14 September 2026. **The three findings in
codex-student-output-validation.md are closed by this re-review.** No new blocking
finding identified in this focused diff review. This is not production approval.

## Evidence

Independently ran against https://class-lab-staging.vercel.app:

```text
node scripts/verify-release.mjs https://class-lab-staging.vercel.app
✅ RELEASE OK  (9/9)

APP=https://class-lab-staging.vercel.app node scripts/eval-student-outputs-staging.mjs --staging
40/40 passed
ALL STUDENT-OUTPUT STAGING CHECKS PASS
```

Independently ran on the composed branch at `dc745227`:

```text
node scripts/check-api-esm-imports.mjs
✓ api ESM imports: every relative specifier has an explicit .js/.json extension

pnpm typecheck
api typecheck: Done
client typecheck: Done

pnpm build
✓ built in 5.89s

eval-output-freshness.ts (via the tsx loader)
superseded rules fail 12 case(s)
current rules fail 0 case(s)
ALL OUTPUT-FRESHNESS CASES PASS
```

Build exited 0 with Blockly default-export, mixed-import and large-chunk warnings;
passing does not mean warning-free.

`git diff dc745227 a46af335 --stat` shows exactly 14 staging-only files, 886
insertions. This verifies the local commit-tree comparison; the precise current
remote deployment SHA was not independently resolved from Vercel metadata.

## Findings closed

1. **Missing outputs and stale hashes:** complete lists now remove missing student
   IDs and reconcile hash keys by returned filenames, independent of asset-cache
   contents. Incomplete lists preserve state. Fetch failures bypass reconciliation.
   I evaluated the actual store callback against a cold asset cache:

```json
{"case":"complete empty list, cold asset cache","ids":[],"hashes":{},"shouldSave":true}
{"case":"incomplete empty list","ids":["play-out-test"],"hashes":{"p1.png":"hash"},"shouldSave":false}
```

2. **Student deletion:** FilesPanel routes student outputs to the new session-scoped
   DELETE endpoint and invalidates their hashes. The live matrix passed own-output
   deletion, unauthenticated rejection, cross-student checks and recreation. Rename
   now explains that the program controls the name rather than sending a teacher
   request. I reviewed the UI wiring; I did not independently click the Files panel.

3. **Filename parity:** leading-dot normalization happens before storage. The live
   matrix passed save/list parity for `_hidden.png` and the sanitized traversal name.

Claude's reported browser delete/reload/identical-rerun sequence remains attributed
to Claude. My independent checks cover the real API and actual state callback,
not a repeat of that complete browser walkthrough.

## Next gate

Continue with teacher sandbox and teacher-room staging validation: initial save,
corrected output, actual downloaded bytes, reload, identical rerun, and failure /
deletion / reset recovery. A logged-in staging teacher session is needed for that
walkthrough. Do not request credentials in chat.

Keep lesson/grading slice 2 paused until those shared slice-1 checks are resolved.
Representative-device hashing timing and the opaque 413 remain explicit open
limitations; they were not resolved by the 40-case suite. Normal Gate C human
review and release requirements still apply before any production merge.

No application edits, pushes, merges or deployments were performed in this review.
The staging matrix created disposable test students and outputs as designed.
