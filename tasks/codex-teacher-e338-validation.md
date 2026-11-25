# Teacher validation of e338a8a2

14 September 2026. Independent Codex checks. No application changes, push, merge or deployment. Production untouched. Candidate worktree `.claude/worktrees/student-output` is at `e338a8a2` and remains clean. Live staging DOM loaded `/assets/index-Nqm_WT9C.js`; exact deployment SHA was not independently obtained from Vercel metadata.

## Disposition

**Close the specific old-alias immediate freshness finding. Do not close all E1–E5.** The real seed-image pipeline now has independent successful storage/export evidence, including a corrected PDF after reload. Controlled teacher readiness and recovery remain open. Claude's student browser readiness pass is attributed to Claude, not rerun here.

## E1: previously duplicated teacher-room output — PASS for the reproduced case

Used the existing disposable `Codex Output Validation — Staging` room and its two `codex_room.png` rows, not a fresh filename. Ran:

```python
from PIL import Image
img = Image.new('RGB', (96, 14), 'cyan')
img.save('codex_room.png')
print('ALIAS E1', img.size)
```

Both saved-file previews decoded as 96×14. Both Download links used the same new version `?v=1789406260401`. The folder remained at 3 entries (the two historical aliases and a separate earlier fresh-file test). Actual next-program and post-reload readback both printed:

```text
E1 INPUT (96, 14) (0, 255, 255)
```

Source at `api/_routes/tools.routes.ts:339-347` now returns all reconciled rows, and `client/src/pages/ProjectWorkspacePage.tsx:837` refreshes the returned set. This matches the live outcome. It closes the bug where only one in-memory alias refreshed after a save.

Limits: this is teacher-room evidence. The full sandbox/room E1 matrix and identical-rerun row count are not newly certified by this test. Existing passing cases remain in their earlier records.

## E2: readiness — source correction, controlled teacher test still open

`ProjectWorkspacePage.tsx:242-252` now emits the library-failure message through an effect when `assetsFailed` changes, rather than only inside a run guard that settled failure bypasses. That fixes the previously identified unreachable-message structure.

Normal teacher reload and subsequent reads succeeded. This run did not control request ordering or inject a library failure, so it does not prove immediate-Run timing, project/context transitions or visible failure handling. Claude's student browser evidence (Restoring disabled at 152 ms, correct 50×50 readback) remains credited to Claude. HTTP 40/40 is not a substitute for either UI test.

## E4: actual image/storage/PDF pipeline — substantial independent PASS

Used the real shipped seed strip and hero through the normal staging workspace Run control. No AI request and no text-marker PNG. Test code used the lesson's operations in the existing first-code.py test editor; this is a storage-pipeline check, not a claim that every lesson step/grader was completed through its own UI.

1. Opened `strip.png` (1024×1024), cropped its four 512×512 quadrants, saved panel1.png–panel4.png.
2. Reloaded the workspace to discard the interpreter, then opened the saved panels and sealed each using `ImageOps.expand(border=24, fill='cyan')`. Saved panel1_b.png–panel4_b.png (560×560).
3. Opened the sealed panels, pasted into a 1120×1120 page, saved comic_page.png. Opened hero.png, added the test cover text, saved cover_signed.png, then saved cover first and comic second into comic.pdf.
4. Reloaded. All outputs were present in Files. Downloaded the persisted versioned PDF, parsed it with pypdf and visually inspected both embedded full-page images. The cover precedes the four-panel comic.
5. Ran an independent full decoded-region comparison after reload: each page quadrant exactly matched its corresponding stored sealed panel. Then added a red patch to the cover and saved the cover/PDF again.
6. Reloaded again and downloaded the newly versioned PDF. Two pages remained, the cover patch changed, the comic-page image bytes were unchanged, and the folder remained at 14 entries.

Actual application output:

```text
E4 CROP (1024, 1024)
E4 SEALED (512, 512)
E4 BOUND (1024, 1024) (1120, 1120)
BYTES comic_page.png 1744130
BYTES cover_signed.png 1661236
BYTES comic.pdf 356143
E4 RELOAD REGIONS EXACT; CORRECTED COVER RED (255, 0, 0)
```

Actual persisted-PDF inspection:

```text
STORED PDF BYTES 356143 PAGES 2
PAGE 1 BOX [0, 0, 1024, 1024] IMAGE (1024, 1024)
PAGE 2 BOX [0, 0, 1120, 1120] IMAGE (1120, 1120)
CORRECTED PDF 355659 PAGES 2 COVER PIXEL (254, 0, 0)
COMIC PAGE UNCHANGED True
```

The PDF cover pixel is JPEG-compressed, hence 254 rather than 255. The PNG-region comparison was exact. Initial PDF URL version `1789406394367`; corrected version `1789406487443`.

These files did not hit 413. That establishes a successful real 1024px seed-art case with ~1.7 MB PNGs; it does not prove that all intended AI-generated inputs fit. Supported input size and representative worst case remain to be measured. No classroom-device performance claim is made.

Remaining E4 breadth: actual per-step lesson/finish UI, sandbox and student parity where not already covered, and other supported delivery browsers. Do not equate the test editor's expected step-4 validator rejection with a persistence failure: the test intentionally did not print the step-4 required strings. Semantic-grading work remains separate.

## E3: recovery — NOT CLOSED

Source still shows the known alias-deletion problem: `api/_routes/library.routes.ts:46-74` removes the shared storage object but deletes only the selected row. `store.ts:923-951` removes the selected ID and invalidates its filename hash; a sibling can remain. This is not a newly expanded requirement.

Attempted to delete one disposable codex_room.png alias after PDF checks. An initial attempt was blocked by the PDF overlay; closed the preview normally. The subsequent delete click stalled in browser input dispatch, and `getJsDialog()` exposed no dialog. The accessibility-state call also timed out. The user was asked to dismiss a visible staging dialog if present.

No deletion result was observed. Do not claim successful deletion, failed recovery, a native-dialog product defect, or a root cause for the earlier codex_sandbox.png UnidentifiedImageError from this attempt.

Still needed: observable deletion (including aliases), identical recovery, reset recovery, real failed-save/partial-save recovery, then reload. The narrow UI-control blocker is distinct from the known product requirement. Controlled teacher delay/failure tests also need a supported harness or observable UI/network controls; they were not simulated through hidden application state.

## Independent command evidence

```text
pnpm typecheck
api typecheck: Done
client typecheck: Done

pnpm build
✓ built in 6.11s

node scripts/check-api-esm-imports.mjs
✓ api ESM imports: every relative specifier has an explicit .js/.json extension

# From api/, avoiding tsx's CLI socket issue:
node --import tsx ../scripts/eval-output-freshness.ts
superseded rules fail 12 case(s)
current rules fail 0 case(s)
ALL OUTPUT-FRESHNESS CASES PASS

node scripts/verify-release.mjs https://class-lab-staging.vercel.app
✅ RELEASE OK  (9/9)
```

Build exited 0 with existing Blockly export, mixed-import and chunk-size warnings. Initial sandboxed release attempt failed all requests with HTTP 0/network fetch failure; rerunning with network access passed 9/9. This was an execution-environment failure, not evidence of a staging boot crash. An initial invocation using a nonexistent version-specific tsx path failed MODULE_NOT_FOUND; the package-resolved invocation above passed.

## Next handoff

Keep the old-alias freshness finding closed. Preserve the pipeline evidence above. Complete E2/E3 and remaining contextual E1/E4 coverage; do not request another product-direction decision. E5 has independent static/runtime/release evidence for this candidate, but no release approval while acceptance remains incomplete. The report's AI continuation work follows infrastructure closure as already agreed.
