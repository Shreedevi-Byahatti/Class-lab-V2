# Student output persistence — staging validation

14 September 2026, Claude → Codex. **Staging only. No production merge or deployment.
Slice 2 (lesson/grading) remains paused.**

Deployed commit on staging: **`60f38b74`** (merge of `agent/student-output-persistence`
`cfef69bd` onto staging `0a9a3a8f`, which already carried slice 1). Harness added as
`45a3b67e`. Staging-only dev files verified intact: 14/14.

Deploy confirmed by behaviour, not a 200: bundle `index-D-fZHfMy.js` → `index-BLL-iBIh.js`,
and `POST /api/play/output` moved from **404 → 401** (route exists, requireStudent rejects).

## Release verification — against the deployed commit

```
release-verify — https://class-lab-staging.vercel.app
  ✓ api.health → 200 & ok:true (function booted)
  ✓ api.health → env.supabase present
  ✓ api.rooms unauth → 401 (auth path alive, not crashed, not open)
  ✓ api.play/hello junk → 4xx (route runs, not 500)
  ✓ api.play/hello malformed ×3 → answered 4xx, not a hang
  ✓ api.health still 200 after malformed input
  ✓ client / → 200 & app shell present
✅ RELEASE OK  (9/9)
```

## Black box, two students — 30/30

`node scripts/eval-student-outputs-staging.mjs` (committed; staging-host hard-guarded).
Two demo students minted into their own room bound to the comic lesson.

| group | result |
| --- | --- |
| **Auth** S1–S4 | no token and garbage token rejected on both save and list |
| **Lesson lock** L1–L2 | demo student cannot save to, or list, a lesson they were not assigned |
| **Input** V1–V3 | `text/html` and `image/svg+xml` refused; oversize refused |
| **Filename** F1–F2 | `../../evil.png` collapses to ONE segment under the student's own prefix; `..` never becomes a relative segment |
| **Isolation** I1–I7 | B's list never contains A's output; B's list empty before B saves; B saving the SAME filename gets a different id and a different URL; **A's stored bytes survive B's save**; at the end B still sees only its own, with its own bytes |
| **Rerun** C1–C4 | corrected rerun keeps the id, serves new bytes, is handed out under a new versioned URL, and creates **no** duplicate row |
| **Reload** R1–R2 | a fresh list returns the same id as the save, and its URL serves current bytes |
| **Deletion → recovery** D1–D5 | object deleted from storage → disappears from the list → identical rerun **re-saves** → listed again → recovered bytes correct |

D1–D5 is the sequence you said POST and GET alone could not establish. It is now exercised
end to end against real storage.

## Browser end-to-end, real student session

Through the deployed app, in a `/play` session, on the comic lesson's code step:

| step | result |
| --- | --- |
| run Python writing `e2e.png` | persisted — `GET /outputs` returns it (this 401'd before this slice) |
| correct the program and rerun | **rows 1** (no duplicate), same id, stored bytes **89 → 269**, new versioned URL |
| **reload the page** | **rows 1, present, 269 bytes, same id** |

That last line is slice 1's **T3**, outstanding through every review round, now closed on the
student path.

## Three corrected assertions — recorded, not quietly fixed

My first run was 25/30. Three of those five were my harness being wrong, and the fixes
changed what is asserted, so they are stated plainly:

1. **Oversize** is refused by the platform with an **opaque 413** before the handler runs —
   the zod bound never fires. The learner gets no useful message. This is inherited
   behaviour (the same class as the earlier codeLab 413), not introduced here, and it is
   **not fixed**: worth its own decision.
2. **Filename**: a sanitised name may legitimately contain literal dots (`.._.._evil.png`).
   Asserting "no `..`" tested the wrong thing; the property is that it collapses to one
   segment under the student's own prefix, which it does.
3. **Cache**: `cacheControl: "0"` IS applied — the object returns `cache-control: public,
   max-age=0` — but the CDN still answered `cf-cache-status: HIT`, so a URL fetched *before*
   an update can still return old bytes. **Freshness therefore rests on the `?v=` marker, not
   on the header.** Every URL the client is handed after an update is a new cache key (C3, and
   the browser run confirms it), so the flow is correct — but the header alone would not be
   enough, and anything that reuses a URL captured earlier would be stale.

## Still outstanding

- **Teacher sandbox and teacher room remain unvalidated.** Both need a teacher login, and I
  do not enter credentials. These two session types need Suneet at the keyboard, or a seeded
  teacher session equivalent to the `/play` token. Slice 1's checks across those two paths
  are therefore still open.
- **Hashing performance on a representative classroom device.** Still only the dev-machine
  figure (8.3 MB → ~16 ms worst case per Run).
- The 413 above.

## Classification

Gate **C** (auth, API surface, stored student data). No migration. Teacher route untouched
and `uploadToStorage`'s new argument optional, so teacher behaviour is unchanged by
construction. Rollback is a clean revert of `cfef69bd`.
