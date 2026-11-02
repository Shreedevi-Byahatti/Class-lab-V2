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
| F1 contract draft v0.1 | implemented (reported) | `CONTRACT.md`; every §1 fact cited to file:line at db3eebd0 or a named ref |
| G1-5 critique | pending | |
| Codex QA | pending | |
| F0 peer review (G1-5 Doodle ids) | waiting | after the L1 + Hatch and Buddy staging batches |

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
