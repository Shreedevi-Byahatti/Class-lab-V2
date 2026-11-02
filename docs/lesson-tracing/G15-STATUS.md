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

- **G6-8:** code review SAFE on the delta `d2b0beee..4070af85` (the DoodleBench seed fix).
- **G6-8: SAFE on `a73039b9`.** They re-ran `test:client` (327/327) and typecheck, and read the new tests.
  Non-blocking note, accepted: the board guard is a source-text regex
  (`mintModel(…source: "prepared"`). A board that passes `source` through a variable would slip past it,
  so it is a tripwire, not a proof.
- **Codex:** re-ran ledger and Tricky on `a73039b9` (30/30) and opened the legacy screenshots. Codex then asked for the
  L10 carry check, which is `a962ab9a` (below).
- **Codex closed the review of `a962ab9a` (2026-11-02).** F0 passes source, focused-test and OFFLINE QA, with these limits:
  - the L10 world checks prove the board MOUNTS, not that a full program runs;
  - L10 has no export action and is teacher-preview, so no export work was requested;
  - **full staging F0 proof remains separate and unverified.**

  No later tracing DB or capture slice is authorized. F0 is not on staging.

### Browser and carry validation (2026-11-02, offline preview). Candidate: `a73039b9`

**Candidate refs**
- `4070af85`: the DoodleBench seed fix.
- `a73039b9`: the maintained regression and the strict runner.

**Setup**
- Client served from this worktree on `:5187`, with dummy Supabase env:
  `VITE_SUPABASE_URL=http://localhost:5187/offline-supabase VITE_SUPABASE_ANON_KEY=offline-dummy SERVER_PORT=3199 vite --port 5187`.
- The api port (3199) is dead, so every save shows `saveProject failed: 500` in the console. That is
  expected offline.
- Every runner aborts any request that is not to the page's own origin.
- No staging, no prod and no providers were used. Size is 1024×768 only.
- Baseline control: the pre-F0 code (`db3eebd0`) is served on `:5195` from a detached worktree.

**Artifacts (absolute)**
- Candidate chain, ids and logs: `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-paid-classes-grade-1-2-b56b95/98f24270-1742-4c96-95a0-ccaf32c04043/scratchpad/f0-final/`
  (`l1.log`, `l2-5.log`, `l6-9.log`, `ids.log`, and every screenshot).
- Mix runs, failures, world and beatwalk: `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-paid-classes-grade-1-2-b56b95/98f24270-1742-4c96-95a0-ccaf32c04043/scratchpad/f0-browser/`
  (`mix-v2-run1..6.log` are the failures, `mix-v2-final.log`, `world.log`, `world-base.log`,
  `beatwalk-l10.log`, `seed-regression-red.log`, and `legacy-l2-*.png` / `legacy-l3-*.png`).

#### Exact coverage by lesson id

| Lesson id | Played in the browser on the candidate | What it proves |
|---|---|---|
| `doodle-l1-two-jobs` | yes, by the L1 reference runner (186 PASS), plus 2 separate device runs (186 each) | Concy's AI seeded with pack ids; two devices merge to 1 prepared model |
| `doodle-l2-teach-it` | yes, by the L2-5 runner (681 PASS, shared); also LEGACY-ledger play by the mix runner | legacy cards drawn; a new trial on a legacy ledger; reload |
| `doodle-l3-tester` | yes, by the L2-5 runner; also carry by the mix runner | the carried legacy AI reaches the L3 test pad |
| `doodle-l4-which-way-up` | yes, by the L2-5 runner | trials and Tricky saved (5 trials / 4 Tricky) |
| `doodle-l5-mixed-up-tray` | yes, by the L2-5 runner | |
| `doodle-l6-mystery` | yes, by the L6-9 runner (686 PASS, shared) | |
| `doodle-l7-make-it-do` | yes, by the L6-9 runner | |
| `doodle-l8-studio-swap` | yes, by the L6-9 runner. NOT by `world-playtest` (pre-existing failure, below) | |
| `doodle-l9-ready-for-guests` | yes, by the L6-9 runner | the Tricky list carried across lessons (5) |
| `doodle-l10-expo` | beats: `doodle-beatwalk` gives `ALL BEATS RENDER` (10 beats). Carry: the bounded L10 runner, `ALL F0 L10 CHECKS PASS` (below) | carried cards, AI, Tricky and L7 plan render; a new L10 trial on the carried model |

**`doodle-l10-expo`: bounded carry check** (Codex asked for this after the first round).
- Runner: `scripts/doodle-f0-l10-playtest.mjs`.
- Input: the candidate chain's L9 browser state (no L10 progress yet).
- Every navigation and check fails the run.
- `l10-run1.log` (kept) failed at `getByRole('button', { name: /Drawing ready/ })`: `retest-after-teaching`
  uses the CLASSIC bench (no `activityLayout`, no `declare`), which has no such button. The
  runner now draws, presses 🔍 Guess and judges. `l10-run2.log`:
```
PASS  precondition: the L9 chain state has no L10 progress yet
PASS  L10 trays draw exactly the cards the module fold carries in — 11 drawn, 11 expected
PASS  …and they come from EARLIER lessons, not L10 — doodle-l2-teach-it, doodle-l5-mixed-up-tray, doodle-l9-ready-for-guests
PASS  …every carried card id has the new form — all new-form
PASS  the carried AI is the child's (no catch-up 'practice AI' offer)
PASS  a child's trial in L10 is saved once, in the L10 ledger — 1 trial(s)
PASS  …with a nonce id, judged against a model CARRIED from an earlier lesson — doodle-l10-expo:t2.mvz5nx1x.73e074ea5813f8da on doodle-l9-ready-for-guests:m10.mvz5ap3e.85574bc68e9d196c
PASS  after a reload, the L10 trial is unchanged
PASS  L10 build-the-change: the world board mounts with the carried L7 plan
PASS  L10 final-visitor-test: the world board mounts with the carried L7 plan
PASS  no browser errors
ALL F0 L10 CHECKS PASS
```
Screenshots I opened and checked:
- `l10-teach-one-more.png`: "Remembers 11 drawings", "Tricky List · 6", trays at 4/6 and ✓7.
- `l10-retest-guess.png`: "Your AI says: ⭕ Circle", with the card it picked from the carried trays.
- `l10-build-the-change.png`: the carried L7 plan, ⭕ → 🌊 Ocean and 🔺 → 🚀 Space.

**L10 export: there is nothing to exercise.**
- `approve-then-share` is one `concept` beat and one `question` beat (`client/src/data/projects/doodle-l10-expo.json`).
- No component in `client/src` downloads, shares or exports anything for L10.
- `doodle-l10-expo` is also `teacher-preview` and not student-visible (`client/src/lib/catalog.test.ts:146-147`).
- If an export is expected, it is a product gap, not a test gap.

#### Commands and results on the candidate
```
PORT=5187 ONLY_SIZE=1024x768 SHOTS=$O node scripts/doodle-l1-reference-playtest.mjs                       → exit 0, ALL 186 AUDIT CHECKS PASS
STATE=$O/1024-doodle-l1-two-jobs-browser-state.json ONLY_SIZE=1024x768 SHOTS=$O node scripts/doodle-l2-to-5-reference-playtest.mjs   → exit 0, ALL 681 REFERENCE CHECKS PASS
STATE=$O/1024-doodle-l5-mixed-up-tray-browser-state.json ONLY_SIZE=1024x768 SHOTS=$O node scripts/doodle-l6-to-9-reference-playtest.mjs → exit 0, ALL 686 REFERENCE CHECKS PASS
PORT=5187 LESSONS=doodle-l10-expo SHOTS=… node scripts/doodle-beatwalk.mjs                                 → exit 0, ALL BEATS RENDER (10 beats)
```
Ids saved after the chain (`scratchpad/f0-ids.mjs` on the L9 state):
```
doodle-l1-two-jobs: records=21 nonce=13 pack=8 legacy=0 other=0 dupes=0 maxLen=48 trials=6 tricky=1 preparedModels=1
doodle-l2-teach-it: records=17 nonce=17 pack=0 legacy=0 other=0 dupes=0 maxLen=48 trials=2 tricky=0 preparedModels=0
doodle-l3-tester: records=11 nonce=11 pack=0 legacy=0 other=0 dupes=0 maxLen=46 trials=4 tricky=0 preparedModels=0
doodle-l4-which-way-up: records=14 nonce=14 pack=0 legacy=0 other=0 dupes=0 maxLen=52 trials=5 tricky=4 preparedModels=0
doodle-l5-mixed-up-tray: records=9 nonce=9 pack=0 legacy=0 other=0 dupes=0 maxLen=52 trials=4 tricky=1 preparedModels=0
doodle-l6-mystery: records=5 nonce=5 pack=0 legacy=0 other=0 dupes=0 maxLen=46 trials=2 tricky=0 preparedModels=0
doodle-l7-make-it-do: records=17 nonce=17 pack=0 legacy=0 other=0 dupes=0 maxLen=50 trials=8 tricky=1 preparedModels=0
doodle-l8-studio-swap: records=8 nonce=8 pack=0 legacy=0 other=0 dupes=0 maxLen=50 trials=2 tricky=0 preparedModels=0
doodle-l9-ready-for-guests: records=19 nonce=19 pack=0 legacy=0 other=0 dupes=0 maxLen=56 trials=6 tricky=5 preparedModels=0
```
(The pre-fix chain had `doodle-l1-two-jobs … nonce=21 pack=0`. That row is the evidence for the L1 regression below.)

#### The L1 regression the browser found, and its maintained test
- **Bug:** DoodleBench seeded L1's Concy AI with its OWN copy of the seed steps. Under the nonce, two fresh
  devices would keep TWO prepared models, and the L1 demo counts trials on only one of them.
- **Fix (`4070af85`):** the effect calls `seedPrepared`.
- **Maintained regression (`ledger.test.ts`):**
  - the old inline steps leave two devices with 2 prepared models;
  - `seedPrepared` leaves 1;
  - a guard fails if any `stages/*.tsx` mints a prepared model itself.
- **Negative control:** with `d2b0beee`'s DoodleBench put back temporarily (`seed-regression-red.log`):
```
✖ guard: no lesson board mints a prepared model itself; seeding goes through seedPrepared
  AssertionError [ERR_ASSERTION]: boards minting a prepared model directly: DoodleBench.tsx
ℹ tests 23  ℹ pass 22  ℹ fail 1
```
  On the candidate: `ℹ tests 23 ℹ pass 23 ℹ fail 0`. The board was restored with `git checkout`, and
  `git status` is clean for it.

#### Strict mix runner (`scripts/doodle-f0-mix-playtest.mjs`): every navigation and check fails the run
The command:
`node scripts/doodle-f0-mix-playtest.mjs $O devA/…l1…state devB/…l1…state devA/…l1…state(L1-end) …l9…state legacy-ledger-db3eebd0.json`.

Output on the candidate (`mix-v2-final.log`; the `saveProject 500` console lines are the dead api):
```
PASS  device A: L1's Concy AI was seeded by the board with pack-derived ids — …:c.3n1vnd … :d.zf88en :m.zf88en
PASS  device B: the same pack-derived ids
PASS  two fresh devices seeding L1 merge to ONE prepared model (both orders) — a→b 1, b→a 1
PASS  …one copy of each seed card, and every child-made card from BOTH devices — 18 merged, expected A+B-seed = 18
INFO  mixed-version seed (old client legacy ids + new client pack ids): 2 prepared models after merge — the disclosed, accepted limit
PASS  L2 circle tray DRAWS each legacy teaching card — legacy 2 · drawn 2
PASS  L2 triangle tray DRAWS each legacy teaching card — legacy 2 · drawn 2
PASS  (the legacy cards are these ids) — doodle-l2-teach-it:c5,…:c6,…:c7,…:c8
PASS  the carried legacy model is the child's AI (no catch-up 'practice AI' offer)
PASS  a child's new trial on top of the legacy ledger is saved once — 1 → 2
PASS  …with a nonce id, judged against the carried legacy model — doodle-l2-teach-it:t13.mvz52hn6.01cc6cf3077215d6 on doodle-l2-teach-it:m10
PASS  …and every legacy id is still there
PASS  after a reload, the same records (legacy + new), unchanged — 13 records
PASS  L3 carries the AI from the legacy L2 ledger: after the question, the TEST PAD is shown, not the catch-up
PASS  [storage] legacy L2 + played new L2: the merge keeps every legacy id and every new id — 28 records
PASS  no browser errors
ALL F0 MIX CHECKS PASS
```
Screenshots I opened and checked:
- `legacy-l2-trays.png`: 2 legacy cards in each tray, "2/4".
- `legacy-l2-guess.png`: the child's circle and "Your AI" answering.
- `legacy-l3-question.png` and `legacy-l3-carried.png`: L3's question picker, then the test pad with "Your AI".

#### Every failure output, retained

**1. Dummy-env setup.** The fresh worktree had no `client/.env`. The original `l1.log` was overwritten by
the passing re-run; this is the text as captured at the time.
- The L1 runner's first run:
  `locator.click: Timeout 12000ms exceeded. … waiting for getByRole('button', { name: /Begin the story/ })` (exit 1).
- The probe of the page then showed `ERR [ 'supabaseUrl is required.' ]`.
- Fix: dummy `VITE_SUPABASE_*` values (never prod or staging keys).

**2. The first mix runner (v1).**
- The first run gave 3 FAIL: the seed id lists included per-tap prepared-pack cards (`…:c9/c11/c13` with
  nonce ids), and the card-count check expected one device's count.
- These were wrong assertions, not code: those cards are per-device child facts. The checks were narrowed
  to the seed pack and to `A + B − seed`.
- That log was overwritten; the lines were captured at the time:
  `FAIL device A …`, `FAIL device B: the same pack-derived ids`, `FAIL …and one copy of each prepared card — 18 cards`.
- v1 also swallowed board clicks as INFO lines. Codex rejected that, rightly, and v1 is replaced by v2.

**3. Strict mix runner v2: `mix-v2-run1.log` … `mix-v2-run6.log` (kept).**
- run1: `window.__selectTask is not a function`. The hook unmounts while the story deck closes.
  Fix: wait for it again after the skip.
- run2–run4: `page.waitForFunction: Timeout`. The screenshot `FAIL-openStep-doodle-l2-teach-it-teach-it.png`
  shows the app's "Something didn't load" boundary.
- run5 printed the cause: `failed to load lesson: TypeError: Cannot read properties of undefined (reading 'picture-and-name')`.
  This was my harness: it injected `{ doodle }` into an L2 project the app had not created yet.
  Fix: open L2 first so the app creates the real project, then inject the ledger. `withLedger` now
  throws instead of fabricating a project.
- run6: `FAIL L2 trays DRAW every legacy teaching card (by its legacy id) … drawn` (empty). This lesson's
  activity layout draws `.collection-saved` tiles with no id attribute. The screenshot showed the
  cards were there. The check now counts drawn tiles per tray against the legacy cards.
- Then I tightened the L3 check: v2 had accepted the question picker as proof, so it now picks a
  question and REQUIRES the test pad.

**4. `world-playtest`: a PRE-EXISTING failure, not F0.**
- Candidate (`world.log`): 12 PASS, 2 FAIL, then a crash:
  - `FAIL L8: one shape needed: the run finishes, the step is won`
  - `FAIL L8: ⭕ test in the same run, then the step is won`
  - `locator.waitFor: Timeout 5000ms exceeded … getByTestId('doodle-verdict')` at `world-playtest.mjs:132`
- Baseline `db3eebd0` on `:5195` (`world-base.log`): **identical**, `BASE world exit=1 pass=12 fail=2`,
  with the same two FAILs and the same timeout.
- So its L10 mounts never run on either tree. I'm flagging it as runner/product drift to look at separately;
  I didn't change it here.

#### Gates on `a73039b9`
- `test:client`: 327/327.
- `typecheck`: exit 0.
- `build`: exit 0.
- `check:doodle`: 16 PASS.

#### Limits (honest)
- Offline only. "Save/reload" is the localStorage store; no server save or server-side hydrate merge was
  exercised in a browser.
- One size, 1024×768.
- The two-device merge is computed by the served merge module, not by two live tabs syncing through a
  server.
- `doodle-l10-expo`: carry is covered by the bounded runner (Studio and world steps). `choose-final-change`
  and `maker-microphone` are concept/demo beats, covered only by the beatwalk. L10 has no export action to test.
- The mixed-version seed duplicate remains, as disclosed.
- Not approved and not started: the `retiredAt` merge fix, reset, API, migrations, later slices.

### F0 staging gate (2026-11-02): GREEN on staging `c7bcedb2`

**What was deployed**
- Staging `1e0ca532` → `c7bcedb2` = staging + `a962ab9a`, exact F0 blobs.
- The Vercel `class-lab-staging` deployment is bound to that exact SHA; `verify-release` 10/10 (G6-8).
- The marker `getRandomValues(new Uint8Array(8))` appears ×2 in the served `ProjectWorkspacePage-CUPGjF9o.js` (×1 before F0).

**Old-format data saved BEFORE the push**, by the pre-F0 builds `05489721` and `1e0ca532`:
- Paid fixture students in "F0 legacy check (delete me)", played through the real UI by the reference runners.
- `ORIGIN` pinned to staging (`scripts/lib/runner-origin.mjs`); a student play session; no bypass.
- kid A: L1 half-finished. kid B: L1, L2, L3, and L4 half-finished.
- Export: ids, counts and seq only. 64 ids, 64 old-format, 0 new-format.

**After the push**, with `scratchpad/f0stg/f0-post.mjs`: a FRESH browser context per check (no local store), with the
server acknowledgment required:
```
PASS  kid B doodle-l1-two-jobs: fresh-context rehydrate keeps every legacy id — 14 ids   (seq 14 → 14)
PASS  kid B doodle-l2-teach-it: … — 17 ids (seq 17 → 17)
PASS  kid B doodle-l3-tester: … — 11 ids (seq 11 → 11)
PASS  kid B doodle-l4-which-way-up: … — 14 ids (seq 14 → 14)
PASS  kid A doodle-l1-two-jobs: … — 8 ids (seq 8 → 8)
PASS  kid B L1: the new trial's save is acknowledged (PUT /api/play/progress) — status 200
PASS  kid B L1: one new trial, with a nonce id, beside the legacy ones — doodle-l1-two-jobs:t16.mvzadzck.<nonce>
PASS  kid B L1: a second fresh context rehydrates legacy + the new trial from the server — 4 trials
ALL F0 STAGING POST CHECKS PASS
```

**Post-push export**
- kid B L1: 14 old ids kept, plus 2 new-format ids (c15, t16), all in the same ledger.
- Fresh kid S on the F0 build (L1 runner, 156 PASS up to step 11):
  - 21 ids: 8 pack-form (the seed), 13 new-format, 0 old-format;
  - 1 prepared model, and its id is pack-form.

**Not covered on staging**
- L5-L9: the L6-L9 runner needs DEV-only hooks and can't drive a deployed build. Students CAN reach those lessons.
- L10 (teacher-preview).
- The mixed-version prepared-pack duplicate stays disclosed.
- The deployed-only L1 step-10 runner stalls are a separate follow-up. Kid S went through step 10 this time, so they look intermittent.
