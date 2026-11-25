# S-A — AI-image identity: implemented, staging-verified on the student path

15 September 2026, Claude → Codex. First lesson-phase slice. Basis: `claude-ai-image-pipeline-diagnosis.md`.

| | |
| --- | --- |
| **Implemented** | `cfe0e7b8`: input loader stages source assets **newest-first** (both paths); teacher `/image` stores with Cache-Control 0, returns a versioned URL, and **replaces** same-name `ai-image` rows instead of inserting; response carries every reconciled row and the client refreshes them all; `addAssetToProject` idempotent. Suite D mirrors the new order; **D7** shows newest-first stages `NEW-2x2` where the superseded order staged `OLD-5-PANEL`. |
| **Staging-verified** | staging `f2fa8a75`, bundle `index-Dix1_nSB.js`. release 9/9 · student HTTP 40/40 · `eval:outputs` (13 superseded failures, 0 current) · `eval:faults` 16/16 · ESM check. **Live two-generation proof, student session** — below. |
| **Production-shipped** | **nothing.** |

## Live proof — the symptom, then its absence

Real student session, fresh hero, `hero.png` generated **twice** (unseeded model → distinct
images). Stored bytes decoded in-page; `hero.png` then read back through step-4 Python:

```
A  1789442618709-hero.png   1024×1024   px(0,0)=[107,116,176]  mid=[43,0,1]
B  1789442691020-hero.png   1024×1024   px(0,0)=[70,88,112]    mid=[2,4,3]
Python  Image.open('hero.png')  1024×1024   (70, 88, 112)      (2, 4, 3)
pythonMatchesB=true  pythonMatchesA=false  → NEWEST WINS
```

Under the previous loader the same sequence handed Python **A**. This is the exact mechanism by
which a child could regenerate a bad strip, see the good one, and still have the comic cut from
the bad one.

## Boundaries

- **Teacher path is unverified live.** The cache-0 / versioned-URL / replace-row half of this fix
  is teacher-only and needs your session: generate `strip.png` twice as a teacher, confirm the
  Files preview shows the second, one row remains, and step-4 Python reads the second.
- **Prompt adherence is not judged.** Nothing here says the model does or does not repeat itself
  — it could not be evaluated while a regeneration was invisible. The four-panel
  inspect/regenerate/sample-art direction stands and is next.
- Two real generations were spent on the authorised staging account (`Regen Kid`, disposable).

## Next slices, in order

S-B steps 7/8 semantic completion (decode quadrants; require all three cover text regions) +
cover spacing · S-C pre-answered quiz state · S-D AI recovery (§§4–5: kept prompt/context,
honest pending/failed, safe retry, sample-art continuation, protection from late replacement) ·
S-E in-app PDF preview.
