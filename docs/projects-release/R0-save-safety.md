# PR-R0: student save safety

Branch `agent/projects-r0-save-safety`, cut from production `db3eebd0`.
Blast radius **C** (it changes `api/`, a deploy-affecting surface). Not pushed,
no PR opened, no merge, deploy or migration. The agreed requirements are the
"R0 amendments" in `docs/student-home-portfolio/SYNC.md` on
`agent/student-home-portfolio`.

## Why (production behaviour at db3eebd0)

1. **A failed read wiped progress.** `GET /api/play/progress` ignored the
   Supabase error: `const { data } = await ...maybeSingle(); res.json({ progress: data ?? null })`
   (`api/_routes/play.routes.ts:164-170`). A DB blip looked exactly like "never
   started". The client then marked the project hydrated whether the read
   worked or threw (`client/src/store.ts:2031-2033` catch, then `:2117`
   `markHydrated`), which the wipe guard documented as intended
   (`client/src/lib/wipeGuard.ts:43-47`). The blocked placeholder save was
   replayed (`client/src/pages/ProjectWorkspacePage.tsx:494-498`), and the upsert
   replaced `completed_task_ids`, `extra` and cleared `completed_at`
   (`api/_routes/play.routes.ts:272-289`). On a fresh or shared device (the
   paid classroom case) one bad read erased the child's cloud progress.
2. **Failed saves were invisible and never retried.** The student save caught
   and logged every error (`store.ts:2333-2338`), and the dirty flag was deleted
   in the same loop pass the save was started (`store.ts:2520-2525`), so nothing
   re-sent it until the child changed that lesson again.
3. **D7, two devices.** A full-blob unconditional upsert means an older device's
   autosave overwrites newer progress from another device. Reproduced over
   HTTP in `api/_routes/playProgress.test.ts` ("(g) BASELINE"): after device B
   saves `[t1,t2,t3]` with a completion, device A's stale PUT leaves the row at
   `["t1"]` with `completed_at: null`. **So D7 is not deferrable; the fix is in R0.**
4. **D8, quota.** The quota retry checked `st.appLabProjects`
   (`store.ts:686-687`) but the persisted value is
   `{ state: { projects: { <id>: { appLabProjects } } } }`, so it never slimmed.
   Run against the verbatim db3eebd0 function with a capped fake localStorage,
   the stored copy after a quota failure was the stale `["t1"]`, not the
   latest `["t1","t2","t3"]`.

## What changed

**Server (`api/_routes/play.routes.ts`).**
- `GET /progress`: a Supabase error answers **503** `{ "error": "progress_read_failed" }`.
  Only a successful query with no row answers `200 { "progress": null }`. The
  success shape is unchanged. `GET /progress/all` already answered 500 on error
  and is unchanged.
- `PUT /progress` accepts an optional `baseUpdatedAt` (string, or null for "I
  read that there is no row"):
  - absent: the legacy unconditional upsert, as before (old cached bundles, and
    a deliberate reset);
  - `null`: insert only; a primary-key conflict (`23505`) is **409** `stale_progress`;
  - a string: one `UPDATE ... WHERE student_id, project_id AND updated_at = base`;
    no row matched is **409** `stale_progress`, with nothing written.
  - Guard: if the update matched nothing but the row still reports exactly the
    sent revision (our own filter missed on representation, not staleness), it
    writes by primary key instead of returning 409 on every save.
  - Every success now also returns `updatedAt` (additive). Each write sets
    `updated_at`; the `student_progress_touch` trigger
    (`api/migrations/001_classroom.sql:70-73`) overwrites it on UPDATE. **No
    schema change, no migration, no auth or AI policy change.**

**Client.**
- `client/src/lib/studentSync.ts` (new, pure): the read classifier, the per-project
  save queue and the read-retry state machine.
  - Only an authoritative read opens the write gate.
  - A failed or ambiguous read (network, timeout, 5xx, non-JSON, wrong shape)
    keeps it shut, on a fresh device and on one with stale local work.
  - The read is retried with backoff (2 s doubling to 60 s, 10 tries), on
    `online`, when the tab becomes visible, and when the chip is tapped.
  - Saves: one PUT in flight per project. Each local change bumps a revision,
    and a project is dirty until the exact revision sent is acknowledged.
    Edits made during a PUT are sent next.
  - Transient failures (status 0, 408, 429, 5xx) back off from 1 s doubling to
    60 s, ±20% jitter, at most 8 tries. `Retry-After` is honoured, clamped at
    5 min.
  - 401/403: no automatic retry. 401 keeps `playRequest`'s re-auth bounce. Only
    a tap retries.
  - 400/413: no automatic retry. The next edit or a tap re-arms one attempt.
  - 409: re-read, merge, resend. At most 3 rounds, then the chip shows.
- `client/src/lib/studentMerge.ts` (new): the student server-to-local merge,
  moved verbatim out of `loadProject`, with three monotonic changes:
  - `completedAt` keeps a completion from either side;
  - `wonTaskIds` and `xpAwardedTaskIds` are unioned like `completedTaskIds`.

  Reads now also happen mid-session (recovery and 409 reconcile), so a local
  completion must not be undone by them.
- `client/src/store.ts`:
  - the student `loadProject` uses `runStudentRead`, and `markHydrated` is
    called only on an authoritative read. UI readiness (`projectHydrated`) is
    still set either way, so the lesson stays editable;
  - the student `saveProject` goes through the queue;
  - the subscription bumps revisions immediately;
  - `online` and visible listeners call the retry;
  - `beforeunload`/`pagehide` flushing stays best-effort.
- The teacher-room and sandbox branches are unchanged.
- `client/src/lib/throttledStorage.ts` (new): the persist storage, moved out of
  the store, with a slimming ladder that works on the real shape:
  1. strip `lastPdf.dataUrl`;
  2. also cap `chatMessages` at 30 and clear `designCanvases`.

  Progress fields are never touched.
- `client/src/lib/api.ts`:
  - `playRequest` errors carry `retryAfterMs`;
  - `apiPlayProgressPut` takes an optional base.
- `client/src/lib/wipeGuard.ts`: adds `hasResetIntent`, and the doc comment is
  corrected.
- `client/src/components/workspace/SaveStatusChip.tsx` (new), placed at the
  right end of the workspace tab rail (`EditorTabs.tsx`):
  - it reads "Not saved yet · Retry" and turns to "Saving…" while busy; a tap
    retries;
  - students only, and only after a real failure, so it never flickers on a
    normal autosave;
  - it uses its own solid amber colours, not theme tokens, so it reads the
    same in light, dark and vibe.
- Teachers are unaffected (no chip; their save paths are unchanged).

**Tests.**
- `client/src/lib/studentSync.test.ts`: 20 cases, added to `test:client`.
- `client/src/lib/throttledStorage.test.ts`: 5 cases, added to `test:client`.
- `api/_routes/playProgress.test.ts`: 16 cases, picked up by the api `test`
  glob. It runs the real play router on express on an ephemeral port, the same
  way `index.ts` mounts it, with an in-memory `student_progress` that emulates
  the primary key and the touch trigger. Two-device cases use the real client
  queue and merge over real HTTP.

Coverage against the brief:
- (a) a failed read leads to no PUT on a fresh device: unit and HTTP;
- (b) the same on a stale-local device, with local work kept: unit and HTTP;
- (c) a legitimate no-row lesson initialises: unit and HTTP, including two
  fresh devices racing the insert;
- (d) offline, then recovery;
- (e) edits made during an in-flight PUT;
- (f) a completion made before the ACK, plus the merge never un-completes;
- (g) two devices with a stale save: the baseline overwrite is shown, and R0
  keeps both B's progress and A's edit;
- (h) quota-full keeps the latest state;
- (i) real HTTP status codes and bodies;
- (j) `Retry-After` is honoured, and there is no retry on 401/403/400/413.

The tests were mutation-checked:
- forcing the gate open fails (a) and (b);
- acking the live revision instead of the sent one fails (e);
- restoring the old GET fails three HTTP cases.

Test discovery follows db3eebd0's explicit `test:client` list (appended). The
release branch should move to discovery plus a separate portfolio-exclusion
check (SYNC agreement item 9); that is not part of R0.

## D7 decision

- **Chosen:** an optimistic `updated_at` guard plus client reconcile (409, then
  re-read and merge with local, then resend).
- **Rejected:** a server-side union of `completed_task_ids`. Devices hydrate
  from `extra` (the blob), not the column, so a column union alone still loses
  progress on the next device. It also does nothing for the rest of the blob.
- No schema change: `student_progress.updated_at` exists
  (`001_classroom.sql:60`), with the touch trigger (`:70-73`) and the primary
  key (`006c_tighten.sql:57`).
- Known limits:
  - on reconcile, per-key maps (for example `codeBuffers`) still prefer the
    local device's key;
  - scalars such as `currentTaskId` come from the server.

  Neither loses completion.

## Blast radius

- **Every student, today including every demo child.** Every student read and
  save goes through the new path.
- Failure modes are now visible ("Not saved yet") instead of silent. A
  regression would show as saves not landing.
- The worst case is a 409 storm if `updated_at` equality fails in real
  PostgREST. That is guarded server-side (the fallback write) and bounded on
  the client (3 rounds, then the chip).
- Teachers: their save paths are unchanged.
- The API gains an additive request field and an additive response field.
- `GET /progress` can now return 503. An old cached bundle treats that as a
  failed read: its old catch, then its old local-wins path. That is no worse
  than before.
- Old bundles keep the old behaviour until they reload.

## Reversibility and rollback

- **No migration, so a code revert fully restores the old behaviour.**
- Rollback:
  1. revert the R0 merge commit on `claude/relaxed-galileo-vspgn`, or use Vercel
     Instant Rollback to the previous production deployment;
  2. run `node scripts/verify-release.mjs` against prod.
- An R0 bundle still open against the old server is safe:
  - zod strips `baseUpdatedAt`, so the save is the legacy upsert;
  - `updatedAt` is absent, so the client sends without a base;
  - only the pre-R0 failure modes come back.
- localStorage keys and shape are unchanged.

## Confidence

**Verified, with output in the session:**
- `pnpm typecheck` and `pnpm build` pass;
- `check-api-esm-imports` passes;
- the api `tsc` under nodenext is clean;
- `pnpm -F @class-lab/api test`: 127 of 127 pass;
- `pnpm test:client`: 341 of 341 pass;
- the D7 and D8 baselines were reproduced against db3eebd0 code;
- the mutation checks above fail as expected;
- importing `lib/catalog` into the store does not grow the entry chunk
  (`conceptsUsed` was already in `index-*.js`: 875.42 kB without the import,
  875.40 kB with it).

**Inferred, not checked:**
- that real PostgREST round-trips `updated_at` for `eq` exactly (the guard
  covers a miss);
- that prod has the touch trigger and the primary key. The PK is implied by
  today's upsert working;
- that the `23505` code reaches supabase-js on an insert conflict.

**Not verified:**
- the Vercel preview `verify-release.mjs`, gate 3, which blocks merge;
- staging with test paid accounts;
- real Safari, iPad and mobile;
- the chip's look in a real browser in light, dark and vibe;
- the store glue in a running app (the store cannot be imported headless; only
  its pure parts are tested);
- beforeunload delivery (no `keepalive`);
- `/hello` still ignores a progress read error. It is display-only on the
  landing page and is not changed;
- D9 (`requireStudent` turning a DB blip into a 401) is not changed;
- a quota failure that survives slimming is only reported to the console.

## PR body draft (not opened)

> **R0: student save safety (class C, api/)**
>
> - `GET /api/play/progress` returns 503 on a DB error; `{progress:null}` only
>   for a real no-row (play.routes.ts).
> - Students write to the cloud only after an authoritative read; failed reads
>   keep local work editable and retry (online/visible/backoff/tap).
> - Per-project serialized save queue: dirty until the sent revision is acked,
>   edits during a PUT kept, transient retry with Retry-After, no blind
>   401/403/400/413 retry; "Not saved yet · Retry" chip for students.
> - D7: optional `baseUpdatedAt` on PUT → 409 `stale_progress` → client
>   re-reads, merges, resends. Legacy upsert unchanged when absent.
> - D8: localStorage quota ladder slims the real persisted shape.
>
> **Blast radius:** every student (all demo children today); teachers
> unaffected. **Schema:** none, no migration. **Reversibility:** code revert
> or Vercel Instant Rollback; no data migration to undo.
> **Verified:** typecheck, build, ESM guard, nodenext tsc, api tests
> (incl. real-HTTP route tests), client tests; D7/D8 baselines reproduced.
> **Required before merge:** `node scripts/verify-release.mjs <preview>` green;
> staging rehearsal with test paid accounts (read 500 → nothing wiped, offline
> save → chip → retry, two-device stale save); independent critic pass;
> Safari via Codex. **Blind spots:** PostgREST `updated_at` equality is
> inferred (guarded); store glue not unit-testable; beforeunload best-effort.
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
>
> https://claude.ai/code/session_018Nenyx2N9uSCqqKt6TeYVb
