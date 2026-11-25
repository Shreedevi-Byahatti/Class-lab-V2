# Teacher staging validation — failed acceptance

14 September 2026. Tested the signed-in staging teacher through the real browser
at https://class-lab-staging.vercel.app. **Teacher validation is no longer blocked
on login: it has run and found failures. No production approval.**

Used the previously empty sandbox and created the staging-only room
`Codex Output Validation — Staging`, room ID
`bf24c223-c2db-4e72-970f-e2b59617e1db`, with one disposable test learner.
Room context was visibly confirmed by the Leave room control and learner chip.
No AI generation was used. Opening the fresh sandbox/room lesson consumed the
app's displayed 5-credit unlock charge each (595 then 590 remaining).

## P1: corrected teacher outputs are delivered stale

In step 4's Python editor, generated and saved two versions under the same name.
Used distinct dimensions and colors so actual readback establishes the version.

| Context | First saved version | Corrected version printed by Python | Files preview | Python read after reload |
|---|---|---|---|---|
| Sandbox, codex_sandbox.png | 32×32 red | 48×24 blue | 32×32 | 32×32 red |
| Teacher room, codex_room.png | 40×40 green | 60×20 yellow | 40×40 | 40×40 green, after hydration settled |

Actual stdout:

```text
SANDBOX A (32, 32) (255, 0, 0)
SANDBOX B (48, 24) (0, 0, 255)
SAVED READBACK (32, 32) (255, 0, 0)

ROOM A (40, 40) (0, 128, 0)
ROOM B (60, 20) (255, 255, 0)
ROOM READBACK (40, 40) (0, 128, 0)
```

Readback program did not write anything:

```python
from PIL import Image
img = Image.open('codex_sandbox.png')  # codex_room.png for room test
print('SAVED READBACK', img.size, img.getpixel((0, 0)))
```

The Files-panel image element's natural dimensions independently matched the old
version, while the inline output images had the new dimensions. Its Download link
used a stable, unversioned public URL. Direct HTTP reads of the sandbox test image
outside the browser returned the corrected bytes:

```json
{"label":"saved URL","status":200,"bytes":109,"width":48,"height":24,"hash":"a007b5b9e2de67d39c92b4d0245e5107cdcfb1e4f2eb7eac7f02fbe07fd5a5b9","cache":"public, max-age=3600","age":null,"cdn":"MISS"}
{"label":"fresh query","status":200,"bytes":109,"width":48,"height":24,"hash":"a007b5b9e2de67d39c92b4d0245e5107cdcfb1e4f2eb7eac7f02fbe07fd5a5b9","cache":"public, max-age=3600","age":null,"cdn":"HIT"}
```

Thus correction reached storage but was not what the browser delivered to the
learner or fed to the next program. This is not a failed-upload diagnosis.

Source support in the composed student-output worktree:
`api/_routes/tools.routes.ts:289` uploads without explicit cache control;
`:296` returns the unversioned public URL. `api/_utils/storage.ts:22` upserts to
the stable path. `ProjectWorkspacePage.tsx:698` fetches asset URLs normally and
`:710-712` stages those output bytes for Python.

Required: make corrected teacher outputs fresh in both preview/download and
subsequent input loading, including after reload. Include metadata hydration and
existing same-name rows in the solution; changing an upload header alone does not
invalidate a browser's previously cached URL.

## P2: changed saves create duplicate teacher output rows

In BOTH contexts: first save produced Output 1; corrected save produced Output 2,
with two same-name entries; a subsequent identical run stayed at Output 2. The
identical-run suppression works in this test, but replacement does not provide the
student route's one-artifact behavior. `tools.routes.ts:292` inserts a new row on
each upload while both rows reference one storage path.

Treat this as an observed teacher behavior requiring reconciliation with the
agreed output contract, not a claim it was newly introduced by these commits.
Duplicate aliases also matter to deletion/recovery correctness.

## P2: Run becomes available before room outputs finish restoring

After teacher-room reload, the editor and Run button were available while Output
showed 0. Running the readback then produced:

```text
FileNotFoundError: [Errno 44] No such file or directory: 'codex_room.png'
```

The files subsequently appeared as Output 2. Running the same read-only code again
succeeded, but read the stale 40×40 version noted above. **This is a loading race,
not permanent disappearance.** The captured warning was:

```text
[wipe-guard] skipped a pre-hydration save for hero-comic-studio (would clobber server state)
```

Required: do not allow a run that depends on persisted inputs to start while those
inputs are still restoring; exercise an immediate run after reload as well as a
run after the loading state settles. The warning is evidence recorded, not proof
of the underlying cause.

## Scope and remaining work

Initial saves, corrected saves, identical reruns, preview dimensions and reload
readback were exercised in both teacher contexts. These checks fail freshness.
The lesson correctly reported its expected stdout missing because this was a
purpose-built persistence test, not a lesson-completion attempt.

Deletion/reset/failed-save recovery is not claimed complete. Opening the sandbox
delete confirmation stalled browser interaction; no successful deletion was
observed. A fresh room tab became usable after reload and room testing continued.
The transient browser interruption is not classified as an application defect.

Keep lesson/grading slice 2 paused. Address the teacher freshness and hydration
failures, settle replacement behavior, then rerun the remaining recovery matrix.
Student-route fixes previously accepted are not invalidated by these teacher
findings. Classroom-device timing and the 413 remain separate recorded limitations.

Only staging test data and this report were changed. No application edits, pushes,
merges or production actions occurred. Test artifacts and room remain available
for reproduction; no student play tokens are included in this report.
