# §3 diagnosis — generation → storage → display → Python identity

15 September 2026, Claude. Read-only source trace, as instructed, BEFORE any judgement on
prompting or a four-panel redesign. Candidate `3dbf9147`. No code changed by this document.

## Finding

**After a regeneration, the new image is stored but every surface the user relies on keeps
showing the old one.** This reproduces "the same wrong image after re-prompt" from our own
pipeline, on both session paths, without any model behaviour involved.

| stage | teacher path | student path |
| --- | --- | --- |
| storage path | `buildStoragePath({folder:"assets", filename})` — **stable** per (user, project, filename) · `tools.routes.ts` `/image` | `students/<id>/<project>/<Date.now()>-<filename>` — **timestamped** · `play.routes.ts` `/ai/image` |
| cache / URL | `downloadAndStoreImage` → `uploadToStorage(path, buf, "image/png")` — **no Cache-Control, no `?v=`** · `imageGenerator.ts:135-148` | fresh URL per generation (path differs) |
| metadata | **INSERT a new row per generation** · `tools.routes.ts` `/image` | new synthetic asset id per generation |
| client | `putAsset(r.asset); addAssetToProject(projectId, r.asset.id)` — **append** · `GenerateImageModal.tsx:122-123, 752-753` | same |
| `assetIds` order | oldest → newest · `store.ts:1360` `[...p.assetIds, assetId]` | same |
| **Python input staging** | walks `assetIds` in order, **first-wins by filename** · `ProjectWorkspacePage.tsx:752, 762-765` → **hands Python the OLD strip** | **same — hands Python the OLD strip** |
| **Files preview** | same bare URL as before → browser cache → **shows the OLD image** | new URL → shows the new image |
| remix source picker | `mine[mine.length-1]` — **newest** · `ProjectWorkspacePage.tsx:962` | same |

So on the **teacher path** a teacher re-prompts, a new `strip.png` is generated and stored,
and both the preview and the next Python step show the previous one. On the **student path**
the preview updates but Python is still cut from the previous strip — a child regenerates a
bad strip, sees a good one, and the comic is assembled from the bad one anyway.

The remix picker being newest-wins while staging is first-wins is the divergence Codex's
`plan.md` finding 3 named; this trace confirms it and adds the teacher-path cache half.

## What this does and does not establish

- **Established:** the reported symptom is fully producible by the pipeline; a regeneration is
  currently **invisible** to the preview (teacher) and to Python (both paths).
- **Not established:** that the model never repeats itself. It cannot be evaluated at all until
  a regeneration can be seen and consumed. Prompt adherence is therefore **not judged here**,
  per instruction; the four-panel inspect/regenerate/sample direction is retained.
- **Not claimed:** that this is what the teacher hit. It is the pipeline's behaviour on the path
  she reported using (her own laptop = teacher session), and it matches the symptom exactly.

## The fix this points to — bounded, same class as the accepted output fix

1. **Storage identity (teacher `/image`):** Cache-Control 0 + versioned URL + replace the
   existing same-name `assets` row instead of inserting — precisely what closed E1 for outputs.
2. **Consumption identity (both paths):** the input loader must hand Python the **newest**
   same-named source asset, matching the remix picker. First-wins was the defect on both paths.
3. **Client reconciliation:** when a same-named asset is replaced, refresh every cached record
   (the E1 lesson), and keep `assetIds` from accumulating same-name rows on the teacher path.

This is groundwork the §§4–5 work depends on: an inspect/regenerate flow is meaningless if the
regenerated strip never reaches the crop step. It is proposed as the first lesson-phase slice,
not as more infrastructure review; it has a concrete failing behaviour, reproducible by
generating twice and reading `strip.png` in step 4.
