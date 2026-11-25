# Re-review of teacher fixes 0835f121

14 September 2026. **Request changes.** Reviewed the commit and exercised the
signed-in staging teacher through the browser. No application edits or deployment.

## Confirmed improvement

In the existing test room, created `codex_room_fresh.png` as 22×22 red, then
corrected it to 44×11 blue. The total folder count stayed at 3 (two old aliases
plus ONE fresh file). Its saved Files preview had natural dimensions 44×11 and
a versioned Download URL. New-file replacement and immediate preview freshness
work in this test. This is narrower than a full teacher acceptance pass.

## P1 — existing aliases still deliver stale versions

Corrected the existing `codex_room.png` to 72×18 purple. Python printed:

```text
ROOM C (72, 18) (128, 0, 128)
```

The first row's Download URL acquired `?v=1789401275564`. The second row kept
the bare URL and its saved preview loaded 60×20, an older version. Folder count
remained 2 for that filename. The initial dimension read on the versioned image
was 0 while loading; I do not treat that as a failure. The old alias's decoded
60×20 dimensions establish the stale-version defect independently.

Therefore pre-existing duplicate rows are NOT harmless aliases. An existing
project can still expose a stale artifact after a successful correction. The
route updates only a single `.limit(1)` match; the other metadata remains stale.
Deletion is also ambiguous because those rows share a storage object.

Required: define and implement safe behavior for ALL existing aliases, including
freshness and deletion. A destructive historical cleanup is not the only option,
and this review does not authorize one. Updating or reconciling metadata and
preserving reference integrity may suffice. Test an already-duplicated project,
not just a fresh filename.

## P1 — Run readiness does not wait for teacher library assets

`ProjectWorkspacePage.tsx:299` starts `loadProject`; `:315-318` separately starts
`apiListLibrary(...).then(putAssets)`. The new `projectHydrated` flag is set inside
`loadProject`, which does not wait for that teacher library request. EditorTabs
gates Run only on this flag (`ProjectWorkspacePage.tsx:230,2103`). Thus project IDs
can be restored while their asset records are not available yet.

Live observation on returning to sandbox: the editor was visible, Output showed
0, and Run was enabled. The previously saved output then appeared. This confirms
the readiness gap remains; adding a reactive flag did not include all required
work in the flag's lifetime.

Required: gate on completion of BOTH project-state and required asset restoration,
with an explicit failure/retry state. Cover both completion orders using a test
that delays the library request. Also guard execution itself, rather than relying
solely on the visual button state if other run entry points exist.

There are duplicated consecutive `set(projectHydrated...)` calls in both student
and teacher-room branches; remove these redundant updates while correcting the
readiness lifecycle. They are not the root cause above.

## Recovery observation, not a new root-cause claim

Sandbox `codex_sandbox.png`, the artifact involved in the previous ambiguous
delete-confirmation interaction, now has one visible row. A read-only attempt
ended with:

```text
PIL.UnidentifiedImageError: cannot identify image file 'codex_sandbox.png'
```

I have not established why that file's read failed and do not attribute it to the
loading race. The prior delete outcome was not observed reliably. Keep this in
the recovery matrix; do not label the earlier confirmation stall either a proven
application defect or a proven harmless browser issue. My previous classification
meant insufficient evidence to file a product bug, not proof of absence.

## Validation boundaries

Claude's 9/9 release and 40/40 student HTTP results remain attributed to Claude in
this turn. The HTTP matrix does not exercise EditorTabs, so it cannot establish
that the shared Run-state change is student-regression-free. A student browser
readiness check is still needed. Passing typecheck/build likewise does not prove
the teacher behavior source-correct.

The full teacher deletion/reset/failed-save/reload matrix remains incomplete.
Stop describing all three teacher findings as fixed: the fresh-file improvement
is verified, but old aliases and asset-readiness are still open. Keep lesson /
grading slice 2 paused and rerun targeted checks after these corrections.
