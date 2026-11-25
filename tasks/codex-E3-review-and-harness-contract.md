# E3 review and finite E2/E3 harness contract

14 September 2026. Reviewed candidate `20a91bb0`. No application edits, deployment or production actions. Implementation worktree is clean. Browser DOM confirms staging bundle `index-DQR1fg2G.js`; exact Vercel deployment SHA is attributed to Claude.

## Review decision: one required failure-path correction

Grouping aliases by owner + storage_path and returning deletedIds is the correct normal-path connection. FilesPanel now removes the returned aliases. This source review does not close live E3 acceptance.

**P1: failed alias discovery is treated as an empty alias set.** At `api/_routes/library.routes.ts:64-68`, the new query destructures only data, ignoring error. On a resolved Supabase query error, siblings is null; aliasIds retains only the requested id. The route then removes the shared object (:77), deletes only that id (:88), and reports success (:91). This recreates the original orphan-sibling defect specifically during the failure conditions E3 is intended to cover.

Required: inspect the alias-query error and return a failure before deleting either storage or rows. Add a regression asserting zero destructive calls on alias lookup failure. This is a correction to the existing criterion, not new infrastructure scope.

### Actual handler reproduction

Read the route text from the candidate filesystem, stripped TypeScript syntax with Node's stripTypeScriptTypes, registered its actual handler with a stub router, and injected a Supabase adapter whose first lookup succeeded but alias lookup returned `{data:null,error:{message:'injected alias lookup failure'}}`. No network or live storage was used. Actual output:

```json
[
  {"action":"remove_object","paths":["disposable/shared.png"]},
  {"action":"delete_rows","ids":["selected-id"]},
  {"status":200,"body":{"ok":true,"deletedIds":["selected-id"]}}
]
```

This proves handler control flow under a returned query error; it is not a deployed storage test. Initial scratch attempts had a JavaScript brace error and an unstripped TypeScript non-null assertion; both were corrected before obtaining this result. No repository file was modified for the reproduction.

## Current fixture and browser state

Browser inspection works again. Before loading the new bundle, the earlier disposable teacher-room fixture showed one codex_room.png entry and Output 13, versus two aliases and Output 14 at the preceding test's start. No reliable completion result was captured for that earlier stalled deletion. Do not attribute the changed fixture to the new route. After reload the current bundle still has one visible entry.

The two-alias fixture must be recreated in staging before testing multi-alias deletion. Merely deleting the remaining one would not cover the bug. The earlier sandbox UnidentifiedImageError remains unattributed.

## Harness contract for Claude

Build a bounded harness for these existing acceptance criteria. Use the real shipped UI/handlers, not copied decision rules or hidden-store writes. Keep browser/network tests and server dependency-failure tests labelled separately; neither is a substitute for the other.

### Controls needed

1. **Browser response ordering:** independently hold and release teacher project-state and library-list requests. Exercise both completion orders, including reload and project/context transition. Hold with explicit barriers rather than guessed sleeps.
2. **Browser transport outcomes:** fail library listing; fail an output save before forwarding it; separately allow the server to commit a save but withhold/fail its response. Those are different cases. Response loss after commit does NOT simulate metadata failure after object write.
3. **Server dependency boundaries:** run the actual output/delete handlers with a test-owned adapter that can fail alias lookup, storage upload, or the metadata insert/update after an actual staging-object write. Verify real storage contents before and after the chosen boundary. Label this controlled handler integration, not deployed-server fault injection.
4. **Disposable fixtures:** two teacher-owned rows sharing one staging storage path, plus a same-filename/different-path control. Include another-owner isolation in the appropriate server/API test. Generate real decodable PNGs. Scope fixtures by unique test run and preserve non-fixture data.
5. **Observable dialogs:** install the test runner's native-confirmation handling before the delete click and record that it accepted the intended test-file confirmation. Assert the subsequent HTTP result, UI state and storage state. A timed-out click is not deletion evidence.

Use the existing authorized teacher session or normal interactive sign-in. Do not mint/export teacher credentials to automate this. Restrict all fixture setup and storage writes to explicitly verified staging configuration. Do not expose public fault-trigger parameters/headers or ship failure switches into production. A test-process adapter seam is sufficient; a general-purpose fault-injection service is not needed.

### Required results

| Case | Pass condition |
| --- | --- |
| E2 project resolves first | Run remains disabled while required assets are pending; execution cannot start through another entry point. On release, Python reads the correct file. |
| E2 library resolves first | Same contract until project restoration settles. |
| E2 library failure | Visible explanation and usable retry/reload path; no silent success assumption or permanently pending control. Check the relevant teacher contexts and a project transition. |
| E3 aliases deleted | All targeted alias IDs removed from UI and returned listing; shared object absent. Same filename on another path and another owner's data remain intact. |
| E3 identical rerun after deletion | Correct PNG is saved again, reload resolves it, and no invalid stored-content evidence suppresses recovery. |
| E3 reset | Reset the disposable project without discarding the interpreter; identical rerun must persist and survive reload. |
| E3 upload rejected before commit | No hash claiming stored bytes; retry succeeds and reload uses the corrected bytes. |
| E3 object written / metadata insert or update fails | Actual object state and API failure are observed; client invalidates uncertain evidence; identical retry repairs the record and reload succeeds. Cover an existing same-name output as well as a fresh one where relevant. |
| E3 response lost after commit | Retry converges to the correct stored artifact without extra rows; no stale hash prevents recovery. |
| E3 alias lookup fails | Return failure and make zero object/row deletion calls. Corrected code passes; current 20a91bb0 fails. |

Instrument actual state at the boundaries: response status, returned IDs, complete listing, UI rows/URLs, stored-object hash, decoded dimensions/pixels and post-reload Python readback. Assert IDs/hash reconciliation without injecting desired state into the store. For incomplete/failed lists, retain the previously agreed non-deletion contract.

Prove the new controls are effective: the old readiness implementation must fail at least the delayed-library case; the old single-alias deletion rule must fail the multi-alias fixture; the current ignored-query-error route must fail the lookup-error case. Existing proven runtime/student cases remain closed unless a relevant change invalidates them.

## Exit and evidence boundaries

E1's old-alias freshness case and the independent seed pipeline/PDF evidence remain closed as recorded in codex-teacher-e338-validation.md. Do not rerun the entire lesson for each tiny harness adjustment.

Claude's current release 9/9, student HTTP 40/40 and static passes remain attributed to Claude for this candidate; this turn did not rerun them. After the small correction and harness results, verify the final candidate's applicable gates and perform the remaining normal-path staging teacher confirmation. E2/E3 close only on observable acceptance, not on source assertions. Production approval is still separate.

No new product-direction decision is required. Finish the agreed infrastructure criteria, then begin the report's AI continuation work as already agreed.
