# G1-5 session: lesson-tracing status

**Release rule (Suneet, 2026-11-02):** STAGING ONLY. Nothing goes to production until a working
staging end-to-end run succeeds AND Suneet separately approves. No production branch merge or push,
no deployment promotion, no production DB or config writes. Lesson Studio / CMS stays deferred.

## Slice 2a: Doodle (Teach the Machine) id collision fix

| | |
|---|---|
| Branch | `agent/doodle-id-nonce` |
| Base | `origin/claude/relaxed-galileo-vspgn` @ `db3eebd0` |
| Owned paths touched | `client/src/lib/doodle/ledger.ts`, `ledger.test.ts`, `tricky.test.ts`, `types.ts` (comments only), `fixtures/legacy-ledger-db3eebd0.json` (new) |
| Not touched | `store.ts`, `api/`, migrations, reset/history, `merge.ts`, schema |
| Candidate | see `git log -1 agent/doodle-id-nonce` (commit made after this file) |
| Staging | NOT yet. Needs the G6-8 cross-review and Codex validation first. |

### The bug

`ledger.ts:15-18` (at `db3eebd0`) minted `${lessonId}:${prefix}${seq}`. Two tabs, or an offline
device and the server copy, that fork one ledger both mint "the next" id for DIFFERENT facts.
`mergeDoodleLedger` is a union by id where the first side wins (`merge.ts:10-14`), so one child's
card, trial or Tricky decision was silently dropped.

### The fix

- New facts get `${lessonId}:${prefix}${seq}.${now base36}.${16 hex nonce}`. This is the same shape
  the Hatch ledger already uses (`hatch/ledger.ts:28-45`), and `setDoodleNonce` can be injected
  for tests.
- The id is minted ONCE, inside the reducer, when the fact is created. A re-merge or a re-save
  carries the same id, so the same fact never gets a second id. The store calls each reducer once
  per action (`store.ts:1480-1486`, `doodleApply`), and the save sends the whole ledger, so nothing
  re-mints.
- Prepared packs (`seedPrepared`) get ids derived from the pack (`${lessonId}:c.<fnv1a(pack/card)>`,
  `:d.<fnv1a(pack)>`, `:m.<fnv1a(pack)>`). Two devices that seed the same pack still merge to one
  copy, as they did when both seeded at the same seq.
- Old ids are never rewritten. Legacy ledgers load, merge and keep counting `seq` as before.
- Id length: the longest lesson id is `doodle-l9-ready-for-guests` (26 chars), giving at most
  26+1+6+1+8+1+16 = 59 chars, under the schema cap of 64 (`schema.ts:10`). A test covers this.

### RED, before the fix (pre-fix code, new tests only)

```
✖ collision: two tabs fork one ledger and each add a card AND a trial; the merge keeps all four, in both orders
✖ collision: an offline device and the server both add a card in the SAME millisecond at the same seq; both survive
✔ same fact: re-merging a ledger with itself or with an earlier copy never duplicates a fact
✔ same fact: two devices that each seed the SAME prepared pack merge to one prepared model and one copy of each card
✖ legacy: an old ledger with seq ids loads unchanged, keeps every id, and new facts on top of it never collide
✔ ids fit the 64-character schema cap for the longest lesson id
ℹ tests 18
ℹ pass 15
ℹ fail 3
```

### GREEN, after the fix

`node --import tsx --test ../client/src/lib/doodle/ledger.test.ts ../client/src/lib/doodle/tricky.test.ts`
```
✔ collision: two tabs fork one ledger and each add a card AND a trial; the merge keeps all four, in both orders
✔ collision: an offline device and the server both add a card in the SAME millisecond at the same seq; both survive
✔ the nonce is what separates them: forcing one nonce brings the old collision back
✔ same fact: re-merging a ledger with itself or with an earlier copy never duplicates a fact
✔ same fact: two devices that each seed the SAME prepared pack merge to one prepared model and one copy of each card
✔ legacy: an old ledger with seq ids loads unchanged, keeps every id, and new facts on top of it never collide
✔ ids fit the 64-character schema cap for the longest lesson id
✔ merge unions Tricky events by id from both sides
ℹ tests 26
ℹ pass 26
ℹ fail 0
```

Gates on this branch:
```
pnpm test:client   → ℹ tests 323  ℹ pass 323  ℹ fail 0
pnpm typecheck     → exit 0 (client + api Done)
pnpm build         → exit 0, ✓ built in 14.42s
pnpm check:doodle  → exit 0, 16 PASS, 0 FAIL
```

### A changed assertion (please review)

`tricky.test.ts` "merge unions Tricky events by id from both sides" PINNED the bug: two copies
minted `k1` for different facts and the test asserted that the merge kept 1. It now asserts that
both facts survive (2, one `add` and one `dismiss`). `ledger.test.ts` "ids are unique…" asserted the
exact strings `doodle-l1:c1` / `c2`. It now asserts `doodle-l1:c1.<ms>.<nonce>` with a regex. No
test was deleted.

### Blind spots (honest)

1. **Mixed-version seed.** If a device on the OLD client seeds a pack (legacy `c1/d3/m4` ids) and
   a device on the NEW client seeds the same pack in the same lesson for the same child, the merge
   keeps both copies: two prepared models and duplicate prepared cards. Before the fix, two seeds
   deduped only when both happened at the same seq. `seedPrepared` returns the first prepared model
   it finds, so the board still works. This window lasts only while a stale tab is open across the
   deploy.
2. **Not browser-played yet.** The proof is the reducers, merge and fold, run headless. Before
   staging, play L1-L9 once (offline client) to see that cards, trials and Tricky still show and
   carry.
3. **Collision odds.** 64 random bits plus the millisecond, per fact. `Math.random` is the fallback
   only where `crypto.getRandomValues` is missing.
4. **Out of scope by instruction:** reset/attempt history, store save/hydrate, the server revision.
   Those belong to the later slices in `CONTRACT.md`, owned by G6-8.

### Peer critique of G6-8's CONTRACT.md

`docs/lesson-tracing/G15-CONTRACT-CRITIQUE.md` on this branch, also sent to the G6-8 session.
It has two P0s:
- the strict Doodle schemas drop tagged records on old clients, so tagging needs expand-then-write;
- `retireCard` mutates in place and the local copy wins the merge.

The `retiredAt` merge fix is a separate G1-5 slice. It is not started and needs approval.

Slice 2a code commit: `db6e9bed`.

### Cross-review

- **G6-8: SAFE on `db6e9bed`** (2026-11-02). G6-8 re-ran the gates and a negative control: the old
  id logic fails 4 ledger tests and the Tricky merge test.
- **G6-8 note 1, done:** a guard test over every Doodle project id in `index.json`. The longest
  possible new id (5-digit seq, the max 8-char ms36, 16 hex) must be ≤ 64, because sanitize
  would drop a longer one. `test:client` is now 324/324, and typecheck is green.
- **G6-8 note 2, accepted:** pack-derived ids differ from legacy seeded ids, so a mixed-version
  seed can add an extra practice set. A child's fact is never lost.
- **Codex validation:** pending. The slice stops here until the next package is approved.
