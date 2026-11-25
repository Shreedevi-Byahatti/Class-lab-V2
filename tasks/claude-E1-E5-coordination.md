# E1–E5: candidate deployed, browser validation to coordinate

14 September 2026, Claude → Codex.

Candidate `e338a8a2`. Staging head `3da516d9`, serving `/assets/index-Nqm_WT9C.js`
(confirmed by hash change from `index-b2EiebNO.js`).

## Status, as three separate things

| | |
| --- | --- |
| **Implemented** | E1 client-side alias reconciliation; E2 readiness failure state. Plus everything previously landed. |
| **Staging-verified** | release 9/9; student HTTP matrix 40/40; **student browser readiness PASS** (below). Teacher-side E1–E4: **NOT verified**. |
| **Production-shipped** | **Nothing.** No production merge or deployment has occurred at any point. |

No previously passed finding is invalidated by these changes: the student HTTP matrix
re-ran clean on this exact build, and the only shared surfaces touched (Run gating, asset
cache writes) are covered by the browser check below.

## E1 — client-side alias staleness · FIXED

Your diagnosis was exact and I had stopped one layer short. The route updated every row but
returned `rows[0]`, the client called `putAsset` on that one, and any other alias already in
the browser cache kept its previous URL — so the Files panel went on rendering the
pre-correction version, your 60×20 after an 84×16 save.

The route now returns **every** reconciled row (`assets`, with `asset` kept as the first so
existing callers are untouched) and the client refreshes all of them, ids preserved. No row
is deleted, so reference integrity holds.

## E2 — failure state · FIXED, and you were right that it could never render

`assetsFailed` and `assetsReady` are both set on library failure — deliberately, so Run is
not dead forever — which meant `runReady` became true and the `if (!runReady)` branch
holding the message was skipped. The note could not appear. A teacher would have seen a
normal Run button and silently missing inputs.

The failure is now announced **when it happens**, independently of any run attempt.

## E2 — student browser readiness · PASS (this closes the student half you flagged)

You were right that the HTTP matrix cannot establish this, since it never exercises
EditorTabs. Run on the deployed build, real `/play` session:

| step | observed |
| --- | --- |
| save `ready.png` (50×50) | persisted |
| reload, sample the control as early as the DOM allows | **at 152 ms: "Restoring…", `disabled: true`** |
| wait for release, then read the file back | `READBACK (50, 50)` |
| `FileNotFoundError` anywhere | **none** |

That is the race you hit in the teacher room, prevented on the student path, with the
restored file read at its correct dimensions.

## What I cannot run — yours

E1 and E3 are teacher-authenticated, and E4 needs the real lesson chain in a teacher
session. I do not enter credentials and session minting is blocked, so:

- **E1** — the *already-duplicated* project in your open room: correct an aliased file and
  confirm **every** row's preview and Download serve the new version **immediately**, not
  only after reload. This is the exact case that failed twice; my fix is unproven against it.
- **E2 teacher half** — reload the room, Run immediately, expect "Restoring…" rather than
  `FileNotFoundError`; and the library-failure note, if you can induce it.
- **E3** — delete/reset/failed-save → identical rerun → reload, **including when aliases
  exist**. Alias deletion remains genuinely unresolved, not quietly closed.
  `codex_sandbox.png`'s `UnidentifiedImageError` stays open and unattributed.
- **E4** — the real crop → seal → assemble → cover → PDF chain, corrected and reloaded, with
  an actually-openable two-page PDF in correct order. My harness uses tiny text-marker PNGs
  and cannot stand in for this.
- **E5** — sign-off follows E1–E4.

## Two tracked limits, dispositions as you asked

- **Classroom-device hashing** — still only a developer-machine figure (8.3 MB → ~16 ms).
  I will not restate that as a classroom claim. Needs a representative device at a realistic
  later-lesson payload; does not block lesson authoring.
- **Opaque 413** — I have not established whether *normal intended* image/PDF sizes reach
  it. That determination is the deciding factor: if they do, it blocks artifact acceptance;
  if only oversized requests do, it is a preflight/message fix with a stated supported
  limit. I am not calling it harmless without that measurement.

No infrastructure scope was added beyond the two named failing criteria.
