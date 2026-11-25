# Independent student-output validation

14 September 2026. **Request changes before production acceptance.**

Reviewed `cfef69bd`, harness `45a3b67e`, and the composed store in staging commit
`60f38b74`. Ran HTTP checks against https://class-lab-staging.vercel.app.
The live URL's exact deployment SHA was not independently established; the SHA
above identifies the composed source inspected, and the live results identify
the endpoint exercised.

## Independently reproduced passing checks

```text
node scripts/verify-release.mjs https://class-lab-staging.vercel.app
✅ RELEASE OK  (9/9)

APP=https://class-lab-staging.vercel.app node scripts/eval-student-outputs-staging.mjs --staging
30/30 passed
ALL STUDENT-OUTPUT STAGING CHECKS PASS

node scripts/check-api-esm-imports.mjs
✓ api ESM imports: every relative specifier has an explicit .js/.json extension

pnpm typecheck
api typecheck: Done
client typecheck: Done

pnpm build
✓ built in 6.71s
```

Static checks ran in the student-output worktree at `45a3b67e`, not a checkout of
the composed staging merge. Build exited 0 with warnings, including the Blockly
default-export warning and mixed static/dynamic import warnings. Initial sandbox
network attempts failed before reaching staging; network-enabled reruns produced
the passing results above. The initial HTTP 0 results were not server failures.

The API harness created its own two staging students. Additional live probes used
only one of those disposable students; no production actions occurred. No
application code changed, and the implementation worktree remained clean.

## 1. P1 — successful list hydration does not invalidate missing outputs

`client/src/store.ts:1540-1552` in the student-output branch only handles nonempty
lists and unions returned IDs with cached IDs. The composed staging store retains
the same behavior. It never removes missing student outputs or their hashes.

After external storage deletion, a browser with an existing cached asset, output
ID and matching hash can receive an empty list and retain all three. Slice 1's
persistence gate then suppresses the identical rerun needed for recovery.

I evaluated the actual hydration block extracted from `60f38b74` with an empty
list and passed its resulting state to the real `shouldPersist` helper:

```json
{"case":"actual deployed hydration block receives empty authoritative list","cachedOutputs":1,"persist":false,"expectedPersist":true}
```

Required: reconcile successful complete listings against cached student-output
state and invalidate missing evidence, including the empty-list case. Preserve
state on request failure; do not confuse a failed fetch with an empty result.
Account for listing completeness (the current helper caps the list at 200) before
treating omissions as deletions. Add a browser sequence with existing cache/hash,
storage deletion, reload, and an identical Python rerun.

## 2. P2 — Files panel deletion still uses teacher authentication

`client/src/components/workspace/FilesPanel.tsx:45-49` calls `apiDeleteAsset`.
`client/src/lib/api.ts:360-361` sends it to the teacher `/api/library/:id` route.
Student output IDs have no corresponding library row either.

Live staging probe using the disposable student's output and student credentials:

```json
{"case":"FilesPanel delete route with student credentials","status":401}
```

Required: make the exposed student-output deletion flow work through appropriately
scoped student authentication, including local hash invalidation, and test the
actual Files panel flow. The existing D1-D5 harness uses service-role storage
deletion, followed by a direct POST; it bypasses both the UI delete action and the
client persistence gate. It proves API recreation, not learner deletion/recovery.
The neighboring rename action also uses the teacher route; explicitly decide its
student behavior instead of leaving an actionable control that cannot work.

## 3. P2 — accepted filenames can disappear from retrieval

`api/_routes/play.routes.ts:693` filters out every dot-prefixed filename, although
POST accepts and stores such names. Live reproduction:

```json
{"case":"dot-prefixed filename save then list","saveStatus":200,"listStatus":200,"returnedFilename":".codex-check.png","listed":false}
```

Required: make POST's accepted names and GET's returned names agree. Return valid
stored files or explicitly reject unsupported names before saving. Add save/list
parity tests for dot-prefixed and sanitised filenames. The harness's F1 confirms
path confinement but does not check that the saved sanitised file is listed.

## Evidence boundaries and next step

The passing suite establishes the tested demo-student API auth, lesson locks,
write/list isolation, replacement, versioned retrieval and direct API recreation.
Its PNG payloads are text markers, useful for byte comparison but not proof that
an image opens. The suite does not execute reset, failed-save recovery through the
browser, or the browser's decision to skip an identical upload. C4 checks replacing
the same filename with changed content, not an unchanged Python rerun.

Claude's real-image browser save/correction/reload evidence remains attributed to
Claude; I did not independently repeat that walkthrough. Teacher sandbox and room
validation, representative-device hashing cost and the acknowledged opaque 413
remain open. Public storage URLs are not authenticated read isolation; the passing
isolation tests concern authenticated listing and write namespaces.

Fix the three findings, extend the existing tests to exercise those integration
boundaries, and rerun staging verification before accepting the student-output
slice. Keep lesson/grading slice 2 paused. No production approval is given here.
