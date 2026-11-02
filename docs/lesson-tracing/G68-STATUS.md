# G6-8 lesson-tracing status

**Release boundary:** STAGING ONLY (Suneet, 2026-11-02). No production push/merge,
deployment promotion, or prod DB/config write. Production needs a full successful
staging E2E AND Suneet's separate approval. No new agents, dependencies or provider
calls.

## Where

| | |
|---|---|
| Worktree | `/Users/suneetjagdev/class-lab/.claude/worktrees/qm-slice` |
| Branch | `agent/lesson-tracing-contract` |
| Base | `origin/claude/relaxed-galileo-vspgn` @ `db3eebd0` (prod source; docs only, no code) |
| Files | `docs/lesson-tracing/CONTRACT.md`, `docs/lesson-tracing/G68-STATUS.md` |
| Checklist | Codex owns `/private/tmp/classlab-tracing-review-2026-11-02/WORKING-CHECKLIST.md` (not edited here) |

## Scope of this slice (F1)

- IN: draft the shared attempt / event / persistence contract; agree it with G1-5;
  hand it to Codex for QA.
- OUT: any API, store, migration, capture or adapter code (D1-D5 need separate
  approval). CMS / Lesson Studio deferred.
- Later, after the current staging batches settle: review G1-5's isolated Doodle
  collision diff (F0).

## State

| Item | State | Evidence |
|---|---|---|
| F1 contract draft v0.1 | superseded | 8b8fb369 |
| G1-5 critique of v0.1 | received, folded in | `agent/doodle-id-nonce:docs/lesson-tracing/G15-CONTRACT-CRITIQUE.md`; P0-1 (`.strict()` drop) and P0-2 (mutable `retiredAt`, local-wins merge) re-verified in code by G6-8 |
| F1 contract draft v0.2 | superseded | a6f43cfd |
| Codex QA of v0.2 | received: 2 required corrections | §6/§14 "no old appBuild seen" is not proof old clients are gone (dormant tabs); §9 needs wall-clock anchors + clock uncertainty |
| F1 contract draft v0.3 | implemented (reported) | `CONTRACT.md` v0.3: §6a version-isolated `record_tags` sidecar + server-checked `ledgerCapability`, assumptions A1-A5 (A2/A3 source-verified at db3eebd0, A1 evidence only), 4 required staging tests, rollback constraints; §9 wall-clock anchors, clock offset ± half RTT, driftBound, `unplaced` segments, union as a range; §14 rollback reader compatibility; §18 known limits |
| G1-5 ACK of v0.3 | **ACK with 5 corrections, all folded in** | merge-not-replace for concurrent writers (P0 for D2), no server pruning, no backfill, tag in the same persisted slice as its record, A5 insert default; A4 worded per G1-5 (Hatch nonce from e560345d/85072d67, 2026-10-12). G6-8 verified `rooms.routes.ts:509` and the Hatch commit dates |
| Codex QA of v0.3 | received: design blockers addressed; one mandatory clarification | same-record different-tag claims must not be swallowed; tag + record + revision in ONE server transaction |
| F1 contract draft v0.4 | implemented (reported) | §6a: conflicting mapping kept as a classified `record_tag_conflicts` entry (same mapping idempotent); one transactional SQL write or nothing; staging tests 4 (conflicting mappings) and 5 (atomicity), rollback constraints extended |
| G1-5 ACK of v0.4 clarification | **ACK, no changes** | (a) conflicting tag kept as a counted, bounded entry, never dropped; (b) tag + record + revision commit together or not at all |
| Codex QA of v0.4 | **ACCEPTED as the shared DESIGN contract for the first slice** (Codex, 2026-11-02, read 539692f6→46822cf8 + this file) | Design acceptance only. NOT passed today, mandatory LATER acceptance: the five §6a staging tests (late legacy tab, rollback, A1/A5 insert+update, concurrent writers incl. conflicting mappings, atomicity) and the §9 timing proof. Known limits (§18) stay explicit. NOT authorized: runtime/API/migrations/capture, the Doodle `retiredAt` merge repair, production. Still open: F0 browser/carry check (G1-5), first-slice staging gate. |
| F0 peer review (G1-5 Doodle ids, `agent/doodle-id-nonce` @ db6e9bed) | **G6-8: safe**, 2 notes | see below |

### F0 review: db6e9bed (G6-8, re-run, not just reported)

- Read: `client/src/lib/doodle/ledger.ts`, `types.ts`, `tricky.test.ts`, `ledger.test.ts` diff vs db3eebd0. Not touched: store.ts, api, migrations, merge.ts, schema.ts.
- Ran on db6e9bed: `pnpm test:client` 323/323; `pnpm check:doodle` ALL PROOFS PASS; `pnpm typecheck` and `pnpm build` green.
- Negative control (old id logic at db3eebd0 + a no-op `setDoodleNonce` so the test file loads): `ledger.test.ts` 4 fail (two-tab collision, same-ms offline collision, legacy + new, and the eviction test whose expected format changed); `tricky.test.ts` "merge unions Tricky events" fails (old merge keeps 1). Restored.
- Changed assertions, both legitimate: the Tricky merge test pinned the bug (kept 1), now asserts both facts survive; the eviction test now matches the new id format by regex, with its uniqueness intent unchanged.
- Old clients: the schema validates `id` as `z.string().min(1).max(64)` with no pattern (`schema.ts:10`), so a pre-fix client accepts new-format ids.
- Note 1 CLOSED by d2b0beee (G1-5): a test builds the longest possible new id (seq 99999, ms36 `zzzzzzzz`, 16 hex) through `addCard` for every `doodle-*` project in `index.json` and asserts ≤ 64. Re-run by G6-8 on d2b0beee: pass. (It covers `doodle-*` ids, which today are all the projects with a Doodle board.) Original note:
- Note 1 (P2, guard): the 64-character cap. Longest Doodle project id today is 26 (`doodle-l9-ready-for-guests`), giving a worst-case new id of ~59 characters (5-digit seq, 8-char ms36). A future project id of ~32+ characters would push new ids past 64, and the sanitizer would silently drop them. Add a test over every Doodle project id asserting the longest possible new id is ≤ 64.
- Note 2 (accepted trade): prepared packs now use pack-derived ids, which differ from legacy seeded ids (`c1`..). Seeding only happens on a child's click, and only when no model exists; so a duplicate prepared set needs a click before hydration, or an old client and a new client both seeding. The result is an extra practice set, not a lost child fact (the bug being fixed).

## Verification done for the draft (read-only)

- Roles: `api/_utils/auth.ts:112-123,129-132`; `api/_routes/settings.routes.ts:15`.
- Student identity: `api/_utils/playAuth.ts:14-33,106-114`.
- Progress write: `api/_routes/play.routes.ts:183,272` (whole-state upsert, no revision).
- Teacher stores: `api/_routes/state.routes.ts:10,108`; `api/_routes/rooms.routes.ts:533`.
- Idempotency middleware is a response cache, no payload compare: `api/_utils/idempotency.ts:1-30,89`.
- Reset and wipe-guard: `client/src/store.ts:1264-1312`; `client/src/lib/wipeGuard.ts:1-25,58-68`.
- Ledger ids and merges: `client/src/lib/doodle/ledger.ts:15-17`; `client/src/lib/doodle/merge.ts:10-15`; `client/src/lib/hatch/ledger.ts:32-45`; `client/src/store.ts:1961-1962,2013-2014,2200-2201`.
- Timing and runs: `client/src/store.ts:129,1841,1891-1921`; `client/src/lib/teacherTrace.ts:7-33`.
- Events: `api/migrations/001_classroom.sql:76`; `api/_routes/play.routes.ts:296-334`.
- Migration numbers: prod 001-021; `origin/staging` adds 022-024; `origin/agent/storage-lockdown` has 027; `git log --all` finds no other 025-029.
- `simulationPreview` exists only on `agent/hatch-m8-buddy` (`client/src/store.ts:453` there).

No gates run: the change is two Markdown files (typecheck/build/validate:lessons
are unaffected). No provider calls, no DB reads or writes.

## Separate, independently authorized work in flight (not tracing)

- L1 `agent/qm-live-l1` @ `5057960e` + G1-5's Hatch batch: staging merge pending
  both sessions' "safe".
- Buddy `agent/buddy-monitor-not-block` @ `df8b1248` (docs-only head `566d0264`):
  safe from both sessions; staging batch after L1 + Hatch.
