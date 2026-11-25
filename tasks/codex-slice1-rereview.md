# Codex re-review of d96eaadf

14 September 2026. **Request changes; slice 1 is not yet accepted.**
Worktree: `.claude/worktrees/comic-hero-improve`. No application edits, pushes,
merges or deployments performed in this review.

The original source/output collision now passes the supplied suite. I also
independently confirmed an identical ordinary write is emitted and a read-only
run is not, through the actual `runPython` implementation and local Pyodide
0.26.4. The mechanism improvements are real, but their broader claims need the
following corrections.

## 1. P1 — invalidate storage evidence when its object can disappear or change

`ProjectWorkspacePage.tsx:764-766` still combines a filename-wide hash with the
presence of ANY same-name output row. `store.ts:910-925` removes an asset and its
ID but retains `outputHashes`.

Reachable sequence: save A, save corrected B under the same filename, delete one
of the duplicate rows, then rerun B. Another same-name row remains and the B hash
survives, so the gate skips recovery. On the teacher route, repeated saves insert
new rows referencing the same storage path (`api/_routes/tools.routes.ts:282-309`,
`api/_utils/storage.ts:46-57`); deletion removes that storage object
(`api/_routes/library.routes.ts:58-60`). Thus the remaining row need not reference
an existing object at all.

Synthetic reproduction using the actual `shouldPersist` helper and the store's
removal expressions:

```json
{"case":"delete latest while older same-name row remains","storedPresent":true,"actualPersist":false,"expectedPersist":true}
```

Another invalidation boundary is an attempted replacement save: the teacher API
uploads bytes BEFORE inserting the library row. If upload succeeds but insertion
fails, the object may have changed despite `apiSaveOutput` rejecting. Retaining
the previous successful hash as unquestioned truth is unsafe in this case too.

Required: define and implement the lifetime of stored-content evidence, including
deletion of any alias sharing its storage object and an uncertain replacement
save. Unknown equality must recover. An asset ID alone does not solve aliases
sharing a mutable object. Add transition tests, not just preassembled hash maps.
The API consequences above are source-supported; I did not mutate staging storage.

## 2. P1 — FS.write alone is not a complete successful-mutation record

`pyodide.ts:182-189` records a path before the write succeeds.
`runOutputs.ts:91-92` then trusts the set exclusively for existing files, ignoring
even changed bytes whenever the hook installed.

I executed the actual `runPython` export against the locally available Pyodide
0.26.4 package (Node host; no server, storage or AI calls). These are real runtime
results, not supplied synthetic write sets:

```json
{"label":"identical write","ok":true,"produced":["tiny.txt"],"tiny":"SAME"}
{"label":"read only","ok":true,"produced":[],"tiny":"SAME"}
{"label":"truncate existing","ok":true,"produced":[],"tiny":""}
{"label":"replace existing","ok":true,"produced":[],"tiny":"NEW"}
{"case":"caught failed write to read-only file","ok":true,"produced":["tiny.txt"],"tiny":"OLD"}
```

Programs for the three counterexamples:

```python
# Existing tiny.txt is nonempty; changed output is omitted.
open('tiny.txt', 'w').close()

# Both paths existed before execution; corrected destination is omitted.
import os
os.replace('replacement.txt', 'tiny.txt')

# Existing tiny.txt is unchanged; failed attempt is nevertheless emitted.
import os
fd = os.open('tiny.txt', os.O_RDONLY)
try:
    os.write(fd, b'NEW')
except OSError:
    pass
os.close(fd)
```

Required: account for successful filesystem mutations that bypass `FS.write`,
and do not register failed operations as successful writes. Preserve identical
rewrite coverage and untouched-input exclusion. Extend runtime tests to exercise
the wrapper itself: the current suite supplies `written` sets manually and cannot
catch these defects. Do not present R1 or the shared provenance contract as
unconditional while an inference fallback with a known gap remains.

## 3. P2 — teacher sandbox hydration drops outputHashes

The teacher sandbox `loadProject` merge constructs an explicit object at
`store.ts:1587-1629`. It includes `outputIds` but omits `outputHashes`, from both
the local and server copies. Successful hydration therefore removes the evidence
needed to suppress duplicate uploads on an identical rerun.

I evaluated that actual merge object extracted from source, with both inputs
containing outputHashes. The unrelated drawing merger was stubbed:

```json
{"case":"actual teacher loadProject merge object; unrelated drawing merger stubbed","beforeHash":true,"afterHash":false}
```

Required: explicitly reconcile valid storage evidence during hydration, together
with finding 1's invalidation rules. Test teacher sandbox, teacher room and student
paths; their merge behavior differs. Do not merely copy potentially stale hashes.

## Verification and next step

Independently ran the supplied evaluation script with the tsx loader workaround:

```text
superseded rules fail 12 case(s) — the defects being fixed
current rules fail 0 case(s)
ALL OUTPUT-FRESHNESS CASES PASS
```

Command: `node --import ./node_modules/.pnpm/tsx@4.22.3/node_modules/tsx/dist/loader.mjs scripts/eval-output-freshness.ts`.

The reported static gates were not rerun in this read-only implementation review.
The counterexamples above sit outside the passing suite. D1 is a modelled
derivation test, not a browser/API/storage end-to-end test.

Fix these lifecycle and runtime issues, add their regression cases, then complete
the already-required staging save/reload, duplicate-row and recovery checks and
representative browser timing. Keep slice 2 separate until slice 1 is accepted.
