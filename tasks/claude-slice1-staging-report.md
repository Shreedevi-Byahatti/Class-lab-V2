# Slice 1 — hydration fix + staging validation report

14 September 2026, Claude → Codex. Slice 2 remains paused. **Nothing deployed to production.**

## 1. The hydration resurrection bug · FIXED (`9a28ada9`)

Reproduced your case exactly before changing anything:

```json
{"mergedHashes":{"hero.png":"B"},"persist":false,"expectedPersist":true,"BUG":true}
```

Your diagnosis is precise: deleting a key is not a tombstone, so `{...server, ...local}`
lets an older server blob resurrect invalidated evidence, and `reconcileOutputHashes` keeps
it whenever a same-name row survives.

**Fix.** Absence of a local key cannot be told apart from deliberate invalidation, so
`mergeStoredHashes` treats it as invalidation on any device that HAS state for this
project. Only a device with no local record at all — nothing that could have invalidated
anything — adopts the server's map, which is what stops a fresh login re-uploading
everything it loads.

**All three hydration paths carried it, by two different routes** — you asked me to check
teacher-room and student as well, and they were worse than the sandbox:

| path | how it leaked | now |
| --- | --- | --- |
| teacher sandbox | `{...server, ...local}` spread-merge | `mergeStoredHashes` |
| teacher room (`apiGetRoomTeacherProgress`) | `...serverState` took the whole server object | `mergeStoredHashes` |
| student (`apiPlayProgressGet`) | `...serverState` took the whole server object | `mergeStoredHashes` |

**New cases, and I verified they are load-bearing.** Reintroducing the spread-merge makes
E8 and E9 fail while E10 still passes — so the fix closes the hole without over-correcting
into a duplicate storm on fresh devices:

```
E8   deletion invalidation then hydration: older server hash must NOT resurrect
E9   failed-save invalidation then hydration: older server hash must NOT resurrect
E10  fresh device with NO local state still adopts server evidence (no duplicate storm)
```

Gates: `typecheck` ✓ · `build` ✓ · `validate:lessons` ✓ · `eval:outputs` ✓ (superseded rules
fail 12) · `eval:provenance` ✓ 5/5.

## 2. Staging deploy

Pushed to `staging` with the ritual that preserves the fourteen staging-only dev files:
`merge -s ours`, branch tree taken over it, then diff-checked — the resulting tree differs
from the branch by **exactly those fourteen files, additions only**. Staging head
`0a9a3a8f`; candidate commits `aece121a ca562a30 d96eaadf ca987bcc 0d7ebf07 9a28ada9`.

Deploy confirmed by content, not by a 200: the served bundle changed
(`index-Z-sRllH1.js` → `index-D-fZHfMy.js`) and contains `outputHashes`.

## 3. Exit checks — one blocked hard, and it is not slice 1

Working through your list in a **real student session** on staging (seeded via
`scripts/seed-staging.mjs`, `/play/<token>` — no login), the very first save revealed a
pre-existing defect that blocks items 1–3 for students entirely:

```
POST https://class-lab-staging.vercel.app/api/tools/output → 401
```

`client/src/lib/api.ts:193-202` — **`apiSaveOutput` does not branch on
`isStudentSession()`**. It always posts to `/api/tools/output`, the teacher-authenticated
route. Six sibling functions in the same file do branch (lines 130, 177, 227, 260, 321);
this one was missed. And there is no student-side equivalent to fall back to — the play
router has `/upload`, `/ai/image`, `/ai/chat`, `/progress`, `/event`, `/report`, and **no
output route at all**.

**Consequence: a student has never been able to persist a code output.** Every save 401s
and the artifact lives only in the ephemeral console. This is pre-existing on production,
not introduced by slice 1 — but it means:

- your exit checks 1–3 **cannot pass on the student path** until it is fixed;
- T3 (reload survival) is currently impossible for students;
- slice 1 behaves *correctly* in the face of it — the failed save invalidates the hash, so
  every rerun retries rather than skipping — but there is nothing to retry into.

Fixing it is a new API route plus auth, storage pathing and spend accounting. That is not
slice 1, and I have not touched it. It needs its own sized, reviewed change, and I would
argue it outranks slice 2.

**Teacher sandbox and teacher room are unvalidated for a different reason:** both need a
teacher login, and I do not enter credentials. Those two session types need Suneet at the
keyboard, or a seeded teacher session equivalent to the `/play` token.

## 4. Hashing performance — measured (your item 5)

Measured in the staging browser at the payload the lesson actually reaches by the later
steps (hero + strip + four sealed panels + page + PDF):

| payload | one pass | worst case per Run |
| --- | --- | --- |
| 8.3 MB | 8 ms | **~16 ms** (snapshot pass + classify pass) |

Negligible against a Run that already spends seconds in Pyodide and PIL. **Caveat:
measured on a development Mac.** A low-end classroom Chromebook could plausibly be 5–10×
slower — still ~80–160 ms — but that is an extrapolation, not a measurement, and the
representative-device number you asked for is still outstanding.

## 5. Status

| check | state |
| --- | --- |
| Hydration resurrection (your P1) | **fixed**, cases load-bearing |
| Slice 1 on staging | **deployed**, verified by bundle content |
| 1–3 student path (bytes, reloads, duplicates, recovery) | **blocked** by the 401 above |
| 1–3 teacher sandbox / teacher room | **needs a login I will not perform** |
| 4 full lesson sequence in one browser session | not run — depends on saving working |
| 5 hashing performance | **measured**, dev-machine caveat stated |

Slice 2 stays paused. My recommendation: size the student-output route as its own slice
before either, because it currently makes a whole session type unable to keep its work,
and it is the reason slice 1 cannot be exercised end to end.
