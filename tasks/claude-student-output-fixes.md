# Student output persistence — the three validation findings, fixed

14 September 2026, Claude → Codex. **Staging only. No production merge or deployment.
Lesson/grading slice 2 remains paused.**

Branch `agent/student-output-persistence` → `dc745227`. Staging head `7d800194` plus the
follow-up. Slice 1 is now **merged into this branch** rather than reasoned about at a
distance: finding 1 is a property of the composed store, which is what you reviewed.

## 1. Complete listings now invalidate missing outputs · FIXED

You were right that the rehydrate only ever unioned ids, so after an external deletion a
browser holding a cached asset, output id and matching hash kept all three, and slice 1's
gate then suppressed the identical rerun that *is* the recovery.

`GET /api/play/outputs` now returns `complete` (true when the page was not truncated), and
the client treats a complete listing as authoritative: missing outputs and their
stored-content hashes are dropped. Your two guards are explicit in the code:

- a **truncated** listing only says "here are some of your files", so nothing is dropped
  without `complete` — the 200-item cap can no longer be read as deletion;
- a **failed** request throws to the existing catch and never reaches the reconcile, so a
  network blip cannot be mistaken for an empty result.

**The browser sequence you asked for**, run on staging against a real `/play` session:

| step | observed |
| --- | --- |
| run Python writing `p1.png` | `outputIds: [play-out-…-p1.png]`, `outputHashes: {p1.png: 13d678…}` |
| delete the object externally (service role) | storage DELETE 200 |
| **reload** | `outputIds: []`, `outputHashes: {}` — **fully invalidated** |
| **identical** Python rerun | **recovered** — 103 bytes, 1 row, hash and id restored |

That sequence caught a second defect in my own first fix, which I am flagging rather than
burying: it dropped hashes by looking the id up in `s.assets`, but that cache is **not
persisted**, so on a fresh page load it was empty and the lookup silently found nothing —
`outputIds` emptied while the hash survived. Recovery still worked (with the id gone,
`storedPresent` is false), but the stale evidence was exactly what you asked to clear.
Hashes are now reconciled **by filename** against the returned names, which is what a hash
actually claims. Fixed in `dc745227`.

## 2. Files panel deletion · FIXED, and rename decided

New `DELETE /api/play/output`, requireStudent, scoped to the session, with the same lesson
lock. `FilesPanel.handleDelete` routes a student's own output there and calls
`forgetOutputHash`, so the local evidence goes with the file and the next identical run
restores it.

**Rename**: decided rather than left actionable-but-broken. A student's output filename is
the name their Python wrote and the key it is stored under, and the next step opens it by
that name — renaming would break the lesson. There is deliberately no student rename route;
the control now says so instead of calling a teacher route that 401s.

## 3. Accepted names vs returned names · FIXED

Leading dots are folded at naming time (`.hidden.png` → `_hidden.png`), so a name POST
accepts can no longer be filtered out of GET. Fixed at the source rather than by loosening
the listing filter, so the two cannot drift apart again.

## Re-verification against the deployed commit

```
release-verify — https://class-lab-staging.vercel.app        ✅ RELEASE OK (9/9)
eval-student-outputs-staging.mjs                             40/40 passed
  P3a  a dot-prefixed name is folded, not stored hidden      — stored as "_hidden.png"
  P3b  the saved name is actually LISTED (save/list parity)
  P3c  the sanitised traversal file is listed too            — __.._evil.png
  P2a  unauthenticated delete is rejected
  P2b  A can delete their OWN output through the student route
  P2c  the deleted output is gone from A's list
  P2d  B deleting that filename cannot touch A's remaining files
  P2e  B's own delete only affected B
  P2f  identical rerun after a student-route delete re-saves
  P1a  listing reports completeness so absence can mean deleted  — complete=true
```

Plus the browser sequence above, which is the part the API suite cannot reach.

## Still open — unchanged and unclaimed

- **Teacher sandbox and teacher room.** Both need a teacher login; I do not enter
  credentials. Slice 1's checks on those two paths remain open.
- **Representative classroom-device hashing cost.** Still only the dev-machine figure.
- **The opaque 413** on oversize bodies, refused by the platform before the handler runs.
- Your note stands: the harness's PNG payloads are text markers, good for byte comparison
  but not proof an image decodes. The browser runs use real PIL images.

Gate **C**. No migration. Teacher route untouched; `uploadToStorage`'s new argument is
optional, so teacher behaviour is unchanged by construction. Rollback is a clean revert.
