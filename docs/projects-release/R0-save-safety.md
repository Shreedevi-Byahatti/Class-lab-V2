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
  - 409: re-read, merge, resend. At most 3 rounds, then the chip shows. The
    give-up is not sticky (fix round 1): the next edit, `online`, the tab
    becoming visible or a tap re-reads first to refresh the stale base, so
    saves resume without a reload.
  - `Retry-After` from the server (on a 429 **or** a 5xx, for a save or a
    read) is not jumped by `online` or visible; only a tap overrides it. A
    plain backoff with no server hint is still skipped ahead by `online`.
  - A read that overlaps an acknowledged PUT keeps the ACK's newer base
    instead of the older one the read saw.
- `client/src/lib/studentMerge.ts` (new): the student server-to-local merge,
  moved out of `loadProject`. Reads now also happen mid-session (failed-read
  recovery and 409 reconcile), so it no longer takes the lists a child adds to
  from the server copy whole:
  - `completedAt` keeps a completion from either side;
  - `wonTaskIds`, `xpAwardedTaskIds`, `assetIds`, `outputIds` and
    `checkpointsSeen` are unioned like `completedTaskIds` (the sandbox merge
    in `store.ts` already did this for `assetIds`/`outputIds`);
  - `whiteboardSnapshots` are combined by url (`lib/whiteboardSnapshots`);
  - `taskAttempts` takes the larger count per step;
  - `chatMessages` (fix round 2): a union of both sides keyed on
    (ts, role, content), oldest first, on EVERY read. A deliberate clear
    (`clearChat`, `resetProject`) records `chatClearedAt`, and messages at or
    before the later clear on either side are dropped, so the union does not
    bring a cleared chat back. `introSeen` is an OR on every read;
  - **mid-session only**: `currentTaskId` stays local.
    `studentSaves.readStarted` returns true when a read failed, a save failed
    with unacked work, or a 409 came back in this tab, AND the local step
    means something: this tab once had an authoritative copy (`everOk`), or
    the child picked the step here (`notePosition`, from `setCurrentTask`;
    the page's mount fallback passes `{ auto: true }`). On an ordinary
    page-load read the server's step wins, as before R0.

  Fix round 2 (critic CRIT-A, major): round 1 kept local chat and step on any
  read after a failure. On a fresh device `ensureProject` creates a
  placeholder (`chatMessages: []`) before `loadProject`, and the mount effect
  sets the first step, so one transient GET 503 followed by the automatic
  retry PUT an empty chat and step 1 over the child's real chat and resume
  step. Chat can no longer be replaced by either side, and a placeholder
  that never saw a good read takes the server's step.

  Fix round 1 (critic finding 1): before this, a classroom wifi blip at load
  followed by recovery replaced the child's new `assetIds` with the older
  server list. A reload restores pictures through
  `restoreLibraryAssets(assetIds)` (`store.ts` student outputs rehydrate), so
  the chosen AI picture was lost for good even though `acceptedArt` still
  pointed at it. Regression tests "C1" (unit and over HTTP, plus a 409
  two-device variant and a page-load control) fail on the previous merge.
- `client/src/lib/studentSync.ts`, fix round 2:
  - CRIT-B: a good read proves the server answers, so a plain transient
    backoff (not a server `Retry-After`) is sent at once;
  - CRIT-C: a reset is remembered by revision (`forcedRev`). It is sent at
    once even when a backoff is pending, and without a base until acked,
    even after the reset intent has ended. A 409 on a PUT that was in flight
    when the child reset resends the reset rather than merging the server
    copy back in;
  - CRIT-D: `readSucceeded(id, null, { pushLocal })`. On a real no-row, a
    local copy with completed steps or `completedAt` (a reload after failed
    saves) is marked dirty, so the insert goes out without another edit;
  - chip: a read retry after a failure counts as unsynced and busy, so the
    chip shows "Saving…" instead of disappearing on every retry.
- Fix round 3 (critic, five minor findings):
  - X4: a merge that throws no longer leaves the read stuck in "reading"
    (no retry, no chip, Run disabled). `union` and `maxPerKey` in
    `studentMerge.ts` are null-safe (a row holding `taskAttempts: null`,
    `checkpointsSeen: null` or `wonTaskIds: null` threw before), and so is
    chat. `runStudentRead` catches a throwing `apply` and reports a failed
    read: the gate stays shut, the read is retried with backoff and the chip
    shows. The store's `set()` throws before it changes anything, so local
    work stays, and nothing is PUT until a good read. The store sets
    `projectHydrated` in a `finally` on the student branch, and anything else
    that throws there is turned into `readFailed`, so Run is never dead;
  - X8: whether a read is mid-session is decided when its merge is applied
    (`studentSaves.mergePlan`), not when the read started. A step the child
    picks while a slow retry read is in flight is kept;
  - X6: after an ACK, edits made during the PUT are sent at once only if the
    store's 500 ms debounce already asked for them (a `save()` after the last
    edit) or a reset is pending. Otherwise a 500 ms follow-up timer sends
    them; later edits do not re-arm it, so it cannot starve. A `save()`,
    `flushAll` (pagehide/hidden) or a tap jumps it. Continuous editing while
    saving is one PUT per round trip + 500 ms, not one per round trip;
  - chat clock: a device whose clock runs ahead no longer erases other
    devices' newer messages until real time catches up. The merge caps
    `chatClearedAt` at the server-clock `updated_at` of the row the read
    returned (a clear cannot be later than the write that carried it), and
    the store's `send` caps the value it sent at the ACK's `updatedAt`
    (`clampClearToServer`), so the skewed device does not re-assert it
    through the next `max()`;
  - reset race: a read that started before a reset's revision, or answers
    while a reset is unacked, is not merged (`mergePlan.apply = false`), so
    it cannot bring back what was reset. Reachable only if students can
    reset (today they cannot, see the limits).
- `client/src/store.ts`:
  - the student `loadProject` uses `runStudentRead`, and `markHydrated` is
    called only on an authoritative read. It passes
    `pushLocal: hasLocalProgress(local)` (CRIT-D);
  - `setCurrentTask(projectId, taskId, { auto })` notes a child's own pick
    for students; `clearChat` and `resetProject` set `chatClearedAt`. UI readiness (`projectHydrated`) is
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

  Progress fields are never touched. If even level 2 does not fit (for
  example a large `aiStudioDrawings` blob), the previous, older backup stays
  in localStorage and `onQuotaFailure` logs a `console.error` naming the
  bucket. **Accepted limit:** this only loses work if the cloud save is also
  failing, and then the chip is already showing; once the cloud save lands, a
  reload's read gate and merge take the newer server copy. A test pins this
  behaviour.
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
- `client/src/lib/studentSync.test.ts`: 41 cases (after fix round 3), added to `test:client`.
- `client/src/lib/throttledStorage.test.ts`: 6 cases, added to `test:client`.
- `api/_routes/playProgress.test.ts`: 31 cases (after fix round 3), picked up by the api `test`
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
- restoring the old GET fails three HTTP cases;
- fix round 1: with the previous `studentMerge.ts` the 5 new merge cases fail
  (1 unit, 4 HTTP); with the previous `studentSync.ts` 8 fail (5 unit for the
  mid-session flag, ACK overlap, 409 give-up recovery and Retry-After on
  5xx/read, plus the 3 mid-session HTTP cases);
- fix round 2, one mutation at a time:
  - the round-1 chat rule fails 4 (3 unit, 1 HTTP);
  - `readStarted` returning `reconcile` alone fails 4 (2 unit, 2 HTTP,
    including CRIT-A2 and CRIT-B);
  - dropping `forcedRev` fails CRIT-C;
  - ignoring `pushLocal` fails CRIT-D (1 unit, 1 HTTP);
  - dropping the read-retry chip rule fails the chip case.

- fix round 3, one mutation at a time (each restored after):
  - no `try/catch` around `apply` in `runStudentRead` fails both R3-X4
    "merge THROWS" cases (1 unit, 1 HTTP);
  - the old `union`/`maxPerKey` fails both R3-X4 null-list cases;
  - `mergePlan` returning the mid-session flag captured at read start fails
    both R3-X8 cases;
  - sending straight after every ACK fails both R3-X6 unit cases and the
    R3-X6 HTTP case (and, incidentally, the HTTP chat-clock case);
  - dropping the read-side `chatClearedAt` cap fails both chat-clock cases;
  - `mergePlan.apply` always true fails the reset-race case.

  The critic's round-3 suite (`r0-critic3/critic3.test.mts`) asserts the
  bugs, so its X4 and X6 now fail, as expected. Its X8 still "passes"
  because that harness captures `readStarted`'s flag at read start instead
  of calling `mergePlan` at apply time as the store now does; the repo's
  harnesses mirror the store.

  The critic's throwaway suite (`r0-critic2/critic.test.mts`) now passes 6
  of 7. CRIT-D fails there only because that harness calls
  `readSucceeded(id, base)` without `pushLocal`, which the store passes; the
  repo's HTTP CRIT-D case drives the store's call.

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
- Known limits (corrected in fix round 1):
  - on any read, per-key maps (for example `codeBuffers`, `acceptedArt`)
    prefer the local device's key, so the same key edited on both devices
    keeps this device's value;
  - chat is a union of both devices (fix round 2), so two devices' chats
    are interleaved by timestamp. Devices' clocks can differ, so the order of
    messages typed on two devices is only as good as their clocks;
  - `chatClearedAt` is the clearing device's clock, capped at server time
    (fix round 3). A clock running ahead can still drop another device's
    messages typed between the real clear and the ACK of the PUT that
    carried it (normally the 500 ms debounce plus a round trip; longer if
    that save kept failing). A clock running behind clears less: messages
    another device typed shortly before the clear can come back. Messages
    the skewed device itself typed before the clear carry its own clock and
    can come back from another device's copy. None of this touches
    progress;
  - on a mid-session reconcile `currentTaskId` is this device's; on a
    page-load read, and after a failed read in a tab that never had a good
    read where the child did not pick a step, it is the server's. A child who
    only scrolled to a step through the page's own fallback is moved to the
    server's step when the read recovers. Since fix round 3 this is decided
    when the merge applies, so a pick made while the read is in flight
    counts;
  - resets (corrected in fix round 3): `resetProject` is teacher-only today.
    `SettingsModal`'s `DangerZone` returns null for a student session
    (`client/src/components/settings/SettingsModal.tsx:263`), and nothing
    else calls it. So the student reset path in `studentSync` (`forcedRev`,
    base-less send) is defensive and unreachable in production. The
    earlier line here said a racing read was "still merged into the reset
    copy, the reset PUT goes without a base, so the server is reset either
    way". That was wrong: the merged copy is what the base-less retry would
    send, so a racing read could undo a reset. Fix round 3 drops such a read
    (`mergePlan.apply = false`; test "R3 reset race");
  - a merge that throws is retried with the read backoff (10 tries). If the
    server blob stays malformed, the chip stays until a tap, a repair, or
    another device rewrites the row; local work is kept meanwhile;
  - continuous editing with no 500 ms pause and no PUT in flight still sends
    nothing until the pause (the pre-R0 trailing debounce); pagehide and
    hidden flush it;
  - other scalars not listed in `studentMerge.ts` come from the server copy;
  - lists are combined, so a picture or output removed on one device can come
    back as an id on the other (the sandbox merge has the same rule; an id
    with no library record restores nothing).

  None of these loses completion, chosen pictures, outputs, snapshots or
  checkpoints.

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
- `pnpm -F @class-lab/api test`: 142 of 142 pass (after fix round 3);
- `pnpm test:client`: 363 of 363 pass (after fix round 3);
- `pnpm validate:lessons`: all 63 projects valid;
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
  its pure parts are tested). Not covered by any test: `markDirty` in the
  subscription, `mayPersist` checked before `studentSaves.save`,
  `readSucceeded`/`readFailed` after the outputs rehydrate, passing
  `readStarted`'s mid-session flag into the merge, `pushLocal`,
  `setCurrentTask`'s `notePosition` and the mount effect's `auto` flag,
  `chatClearedAt` on clear/reset, and the listeners. Fix round 3 adds
  store glue covered only by typecheck and by the harnesses that mirror it:
  `mergePlan` called inside `apply`, the `serverTime` passed to the merge,
  the ACK-time `clampClearToServer` in `send`, and the `try/catch/finally`
  that sets `projectHydrated`. Covered only by
  typecheck and by the HTTP harness that mirrors the store's glue;
- the PUT's conditional `.update().eq('updated_at', base)` against real
  PostgREST timestamptz equality: only the in-memory fake has run it. If
  equality behaves differently, the by-key fallback in `play.routes.ts` is
  the only guard;
- beforeunload delivery (no `keepalive`);
- `/hello` still ignores a progress read error. It is display-only on the
  landing page and is not changed;
- D9 (`requireStudent` turning a DB blip into a 401) is not changed;
- a quota failure that survives slimming is only reported to the console
  (accepted limit, see above).

**Required before merge (class C, from the critic):**
1. `node scripts/verify-release.mjs <preview-url>` green against the Vercel
   preview;
1a. one real-DB check of the 409 path on staging: two devices, a real
   `student_progress` row with the touch trigger;
2. a staging browser run with a student link: a GET 500 wipes nothing; an
   offline save shows the chip and recovers; a two-device stale save keeps
   both sides; and C1 in the real app (block the GET at load, draw or pick a
   picture, chat, finish a step, restore the network, reload: the picture,
   chat and step are all still there).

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
> - The student merge combines the lists a child adds to (pictures, outputs,
>   snapshots, checkpoints, attempts, chat) and, on a mid-session reconcile in
>   a tab that had a good read or where the child picked the step, keeps the
>   child's step. A placeholder never initialises chat or step.
> - A reset is sent without a base until acked; a real no-row with completed
>   local work is inserted at once.
>
> **Blast radius:** every student (all demo children today); teachers
> unaffected. **Schema:** none, no migration. **Reversibility:** code revert
> or Vercel Instant Rollback; no data migration to undo.
> **Verified:** typecheck, build, ESM guard, nodenext tsc, api tests 142/142
> (incl. real-HTTP route tests), client tests 363/363; D7/D8 baselines
> reproduced; critic fix rounds 1-3 regressions fail on the previous code.
> **Required before merge:** `node scripts/verify-release.mjs <preview>` green;
> a real-DB 409 check on staging;
> staging rehearsal with test paid accounts (read 500 → nothing wiped, offline
> save → chip → retry, two-device stale save); independent critic pass;
> Safari via Codex. **Blind spots:** PostgREST `updated_at` equality is
> inferred (guarded); store glue not unit-testable; beforeunload best-effort.
>
> 🤖 Generated with [Claude Code](https://claude.com/claude-code)
>
> https://claude.ai/code/session_018Nenyx2N9uSCqqKt6TeYVb
