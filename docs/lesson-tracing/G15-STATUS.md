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
- **Codex:** the source and focused-test gate passed on `d2b0beee` (27/27). Codex then asked for this
  browser and carry validation.

### Browser and carry validation (2026-11-02, offline preview)

**Setup**
- Client served from this worktree on `:5187` with dummy Supabase env (`VITE_SUPABASE_URL=http://localhost:5187/offline-supabase`).
  The api port is dead (3199), and every runner aborts any request that is not to `localhost:5187`.
- No staging, no prod and no providers were used. Size is 1024×768 only.
- Artifacts: `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-paid-classes-grade-1-2-b56b95/98f24270-1742-4c96-95a0-ccaf32c04043/scratchpad/f0-browser/`
  holds 544+ screenshots, the logs and the browser states.

**Commands**
```
PORT=5187 ONLY_SIZE=1024x768 SHOTS=$O node scripts/doodle-l1-reference-playtest.mjs            → ALL 186 AUDIT CHECKS PASS (exit 0)
STATE=$O/1024-doodle-l1-two-jobs-browser-state.json ONLY_SIZE=1024x768 SHOTS=$O \
  node scripts/doodle-l2-to-5-reference-playtest.mjs                                           → ALL 681 REFERENCE CHECKS PASS (exit 0)
STATE=$O/1024-doodle-l5-mixed-up-tray-browser-state.json ONLY_SIZE=1024x768 SHOTS=$O \
  node scripts/doodle-l6-to-9-reference-playtest.mjs                                           → ALL 686 REFERENCE CHECKS PASS (exit 0)
```

**Ids saved after L1 → L9** (from `scratchpad/f0-ids.mjs` on the L9 browser state): every record in every
lesson has the nonce form. There are 0 legacy-form ids, 0 duplicates, and the longest id is 56 chars. Trials and
Tricky are saved and carried:
```
doodle-l1-two-jobs: records=21 nonce=21 … trials=6 tricky=1 preparedModels=1
doodle-l4-which-way-up: records=14 nonce=14 … trials=5 tricky=4
doodle-l9-ready-for-guests: records=19 nonce=19 maxLen=56 trials=6 tricky=5
```
L9's "Choose one real discovery" board lists Tricky items from earlier lessons (screenshot
`1024-doodle-l9-ready-for-guests-8-studio-done.png`).

**Regression the browser run found, and its fix (`DoodleBench.tsx`).**
- L1's Concy AI is seeded by DoodleBench's OWN copy of the seed steps, not by `seedPrepared`.
  Under F0 its ids therefore got a nonce: the L1 row above shows `preparedModels=1, pack=0`.
- Before F0, two fresh devices seeding L1 minted the same seq ids, so the copies deduped. With nonce ids
  they would have kept TWO prepared models, and the L1 demo counts trials on only one of them.
- Fix: the effect now calls `seedPrepared` (same steps, pack-derived ids).

**Two devices, legacy mix, mixed seed:**
- Runner: `scripts/doodle-f0-mix-playtest.mjs`.
- Inputs: two separate fresh L1 runs (devA, devB) on the fixed code, both `ALL 186 AUDIT CHECKS PASS`,
  plus the L9 chain state and the legacy fixture rewritten to `doodle-l2-teach-it`.
- Merges are computed by the SERVED `merge.ts`.
```
PASS  device A: L1's Concy AI was seeded by the board with pack-derived ids — …:c.3n1vnd … :d.zf88en …:m.zf88en
PASS  device B: the same pack-derived ids
PASS  two fresh devices seeding L1 merge to ONE prepared model (both orders) — a→b 1, b→a 1
PASS  …one copy of each seed card, and every child-made card from BOTH devices — 18 merged, expected A+B-seed = 18
INFO  mixed-version seed (old client legacy ids + new client pack ids): 2 prepared models after merge — the disclosed, accepted limit
PASS  legacy L2 ledger + new L2 ledger: the merge keeps every legacy id and every new id — 28 records
PASS  L2 page loads the mixed ledger and keeps every record — 28 records
PASS  after a reload, the same ids, unchanged
PASS  L3 (carries L2) opens with the mixed L2 ledger intact
PASS  no browser errors
ALL F0 MIX CHECKS PASS
```

**Gates after the DoodleBench change:**
- `test:client` 324/324
- `typecheck` exit 0
- `build` exit 0
- `check:doodle` 16 PASS / 0 FAIL

**Limits (honest)**
- Offline only: no server save, so "save/reload" means the localStorage store reloading, not a
  server round trip. The server hydrate merge was not exercised in a browser.
- One size, 1024×768.
- The mixed L2 ledger was proven by its stored ids, a reload, L3 opening and zero page errors. I did
  not capture a screenshot of the legacy cards drawn on a board: the L2 lesson resumed on its last
  slide and my clicks did not open the bench.
- A new child action ON TOP of a legacy ledger is proven by the unit test ("legacy: … new facts on
  top never collide"), not in the browser.
- The two-device merge was run through the served merge module, not through two live tabs syncing
  via a server.
- The mixed-version seed duplicate remains, as disclosed.
- Not approved and not started: the `retiredAt` merge fix, reset, API, migrations, later slices.
