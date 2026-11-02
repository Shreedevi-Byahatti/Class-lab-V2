# Lesson tracing: shared attempt / event / persistence contract (DRAFT v0.4)

**v0.4 (Codex QA of v0.3):** §6a: a different attempt/visit claim for an already-mapped record is kept as a classified `record_tag_conflicts` entry (never swallowed; the same mapping is idempotent), and the revision check, records, tags and conflicts commit in ONE server transaction or not at all; staging tests 4 and 5 cover both.

**v0.3 (Codex QA of v0.2):** §6a replaces "expand, then write until no old build is
seen" with a version-isolated sidecar and a server-checked capability, with its
assumptions, tests and rollback constraints written out; §9 anchors every timing
segment to wall-clock time with an uncertainty; §14 adds reader compatibility on
rollback; §18 lists known compatibility limits. Previous status line follows.

**Status (v0.2):** DRAFT v0.2, folding in G1-5's critique of v0.1
(`agent/doodle-id-nonce:docs/lesson-tracing/G15-CONTRACT-CRITIQUE.md`; both P0s
verified in code, §6 and §14). For Codex QA. Not accepted. Owner: G6-8 AI Studio.
**Release boundary (Suneet, 2026-11-02):** STAGING ONLY. Nothing here ships to
production until a full staging end-to-end run succeeds AND Suneet separately
approves. No production branch push/merge, deployment promotion, or prod DB/config
write. This document authorizes no code: API, store, migration and capture work are
later slices (D1-D5), each needing its own approval.
**Base:** written against prod source `claude/relaxed-galileo-vspgn` @ `db3eebd0`
(branch `agent/lesson-tracing-contract`). Line numbers below are at that commit
unless a ref is named.

---

## 0. What this contract is for

Paid lessons must launch with an evidence → human review → lesson-improvement loop.
That only works if every record says, honestly: **who** acted, **for which child**,
in **which attempt** and **step visit**, on **which exact content**, and what is
**unknown**. This contract fixes those meanings once, for both tracks (G1-5 Doodle /
Hatch / Buddy lesson boards; G6-8 Quiz Master / Buddy server), before any capture
is built.

Out of scope: CMS / Lesson Studio, autonomous drafts, mastery or attention
inference, any new raw child content.

## 1. Ground truth today (verified at db3eebd0)

| Fact | Where |
|---|---|
| Teacher role is stamped `admin` or `teacher` from the email; `/settings/me` returns only those two | `api/_utils/auth.ts:112-123`, `api/_routes/settings.routes.ts:15` |
| A dev bypass user exists (env `CLASSLAB_BYPASS_USER_ID`), refused on prod | `api/_utils/auth.ts:129-132` |
| A student is a play-link token resolved to ONE `students` row in ONE room (`classId`, `teacherId`); permanent token, no device binding | `api/_utils/playAuth.ts:14-33`, `:106-114` |
| Student progress is one row per (student, project), written by a whole-state upsert with no revision (last writer wins) | `api/_routes/play.routes.ts:183` (PUT /progress), `:272` |
| Teacher progress is separate: sandbox `project_states` (`/api/state`), in-room `room_teacher_progress` | `api/_routes/state.routes.ts:10,108`, `api/_routes/rooms.routes.ts:533` |
| An idempotency middleware exists for the two TEACHER autosaves: a 24 h response cache by (key, user). It does NOT compare payloads | `api/_utils/idempotency.ts:1-30,89` |
| `resetProject` (teacher-only) replaces the whole project state with `newProject()` and flushes the empty state | `client/src/store.ts:1264-1312` |
| The wipe-guard blocks saves before hydration, but lets a reset's empty write through | `client/src/lib/wipeGuard.ts:1-25,58-68` |
| On load, Doodle and Hatch ledgers are merged server ⇄ local by record id (union; first side wins on an id clash) | `client/src/store.ts:1961-1962,2013-2014,2200-2201`; `client/src/lib/doodle/merge.ts:10-15` |
| Doodle record ids are `${lessonId}:${prefix}${seq}`: two tabs or devices can mint the same id for different trials (fixed by F0: `agent/doodle-id-nonce` @ `db6e9bed` + guard `d2b0beee`, not on staging) | `client/src/lib/doodle/ledger.ts:15-17` |
| Hatch record ids already carry time + a random nonce | `client/src/lib/hatch/ledger.ts:32-45` |
| Every Doodle record schema is `.strict()`; `sanitizeLedger` DROPS any item that fails, so a client that does not know a field deletes the record | `client/src/lib/doodle/schema.ts:29,38,46,60,68`; `client/src/lib/doodle/fold.ts:60-75` |
| `retireCard` sets `retiredAt` on an existing card (a mutable field), and the merge keeps the LOCAL copy on an id clash, so a stale tab can un-retire a card | `client/src/lib/doodle/ledger.ts:50-54`; `client/src/lib/doodle/merge.ts:20-32` |
| A reset clears the server's `completed_at` | `api/_routes/play.routes.ts:248-250` |
| A per-task authored `revision` decides whether an old completion still counts | `client/src/lib/taskRevision.ts:8-27` |
| Per-step time is wall clock from first start to completion; revisits not counted | `client/src/store.ts:129,1891-1921` |
| Code runs keep a count + the LATEST result per task (no history) | `client/src/store.ts:1841`; `client/src/lib/teacherTrace.ts:7-33` |
| `student_events` is append-only, typed by a free `type` + `payload` jsonb; only `quiz_answer` is sent by the client | `api/migrations/001_classroom.sql:76`; `play.routes.ts:296-334`; `ConceptBeats.tsx:292`, `LabConceptsPanel.tsx:744` |
| Buddy actions already model idempotent, versioned, explicit-unknown records | `api/migrations/022_buddy.sql:104` (staging only), `unique (student_id, idempotency_key)`, `state` incl. `unknown` |
| A preview flag `simulationPreview` exists on the Hatch branch only, not on prod | `agent/hatch-m8-buddy:client/src/store.ts:453` |

## 2. Who acted, and for whom

Every record carries these, **resolved on the server** from the authenticated
request at the moment it is received, never from a client claim:

| Field | Meaning | Source |
|---|---|---|
| `userRole` | `student` \| `teacher` \| `admin` \| `unknown` | `req.student` → `student`; `user_profiles.role` / `isAdminEmail` → `teacher` \| `admin`. The client's `user` value is never used (it is never emitted, §1). Never the chat roles, never Doodle's `TrialRole`. |
| `actorId` | the authenticated principal | `students.id` or the teacher's `auth.users.id` |
| `roleProvenance` | how `userRole` was known | `play_token` \| `teacher_session` \| `dev_bypass` \| `test_fixture` |
| `subjectLearnerId` | the child the evidence is about | `students.id`. **Room-scoped**: one child in two rooms is two subjects. Never joined across rooms (not by name, not by anything) until a real learner identity exists. |
| `roomId` | the child's room | `students.class_id` |

Rules:
- A role proves which account was signed in, **not which human held the device**.
- Teacher help on a child's device is recorded only when explicitly attributed (a
  teacher action that says so). Otherwise help provenance is `unknown`; an
  independent-looking attempt is not assumed to be unassisted.
- Teacher preview, demo or a teacher's own lesson run **never** creates, scores or
  appears in a child attempt or in student analytics (teacher work already lives
  in separate tables, §1).
- Assigned ≠ joined ≠ started ≠ completed. Roster membership is not participation.

## 3. Where it happened (context)

`activityMode`: `classroom` \| `independent` \| `teacher_demo` \| `preview` \| `test` \| `unknown`.

- **Default and today's only honest value for a play-link child: `unknown`.** The
  server cannot tell class from home: the token is the same and is not bound to a
  device (§1).
- `classroom` requires a `classroomRunId` created by an explicit teacher action
  (a "start class" run). That does not exist yet: it is a missing capability, not
  something to infer. Never infer context from time of day, IP or location.
- `independent` likewise needs an explicit signal. Testing a link from home does
  not make home telemetry.
- `preview` / `test` / `teacher_demo` come only from trusted provenance (§12), never
  from names.

## 4. Attempts, visits, page instances, timing segments

| ID | Created when | Survives |
|---|---|---|
| `lessonAttemptId` | the child first starts the lesson; again on an explicit "start again" / teacher reset / repeat after completion | reloads, reconnects, tab switches, classroom → home continuation of an unfinished lesson |
| `stepVisitId` | the child enters a step (each re-entry is a new visit) | reloads within the same visit (resumes it) |
| `pageInstanceId` | each page load (a reload or a new tab is a new one) | nothing; one per page load |
| `segmentId` | each timing segment (see §9) | nothing |

Rules:
- **Reload / reconnect / network loss** → SAME attempt, SAME visit (if the step is
  unchanged), NEW page instance and segment. Never a new first try.
- **Explicit start again, teacher reset, or repeating a completed lesson** → NEW
  attempt, linked by `previousAttemptId`. Earlier first checks and evidence are kept
  and stay queryable under their own attempt (archive, never replace).
- **Classroom → home on an unfinished lesson** → same attempt, new segment; context
  stays `unknown` unless an explicit signal says otherwise.
- **Hidden tab** = a timing boundary, never abandonment and never a new attempt.
- **Legacy rows** (before this contract) carry `lessonAttemptId = "legacy-unknown"`.
  No backfill invents precision.

## 5. Semantic facts and their identity

A **fact** is one thing that happened and matters to learning or review: a quiz
pick, a code run result, a check verdict, a help opened, a ledger record (card,
trial, run, note, audit), an AI turn outcome.

- `factId` = a UUIDv4 (or the existing ledger record id, §6) **minted once, when the
  fact is created**, and stored with it. Never re-minted on flush, merge, retry or
  render.
- `factDigest` = sha256 of the fact's canonical JSON payload over its IMMUTABLE
  fields only (sorted keys). Excluded: transport fields, the minting timestamps
  (`createdAt`, `at`: two devices seeding one prepared pack mint the same fixed id
  at different times, and that is not a conflict), and declared mutable fields
  (below).
- **Mutable fields are declared, never implicit.** A record may have a short list of
  named mutable fields, each with one merge rule. The first one:
  `DoodleCard.retiredAt` = the EARLIEST defined value (a card once retired stays
  retired; a stale tab cannot un-retire it). A change to a mutable field is itself a
  fact (`card_retired`), so history keeps it. Fixing the Doodle merge to apply this
  rule is a G1-5 slice of its own, not started, needing approval; it is a
  prerequisite for digest checks on Doodle cards.
- Server rule, keyed by `(subjectLearnerId, factId)`:
  - new → store, acknowledge;
  - same id + same digest → acknowledge again (a retry), store nothing new;
  - same id + **different** digest → **conflict**: keep BOTH payloads, flag the
    conflict, never silently pick one.
- Facts are **append-only**. A correction is a new fact that references the old one.
- The existing teacher-route idempotency cache (§1) is not this: it replays a cached
  response and never compares payloads. Fact dedup is a separate, stricter rule.

## 6. Ledger records (G1-5 lessons): preserve, don't replace

- Doodle and Hatch ledger records are canonical facts already. Their record `id` is
  the `factId`. F0 (G1-5) makes Doodle ids collision-safe like Hatch's (§1); old ids
  stay valid as they are.
- A ledger is merged as **append-only, union by id**. An old client's ledger records
  are unioned in, never used to replace the ledger.
- **Module carry and exposure are computed across ALL attempts** (blipCarry, the
  Hatch fold, "ever seen" items). A new attempt never makes a seen item unseen and
  never resets training or test exposure.
- Each CHILD-MADE record gets a `lessonAttemptId` (and `stepVisitId`) tag for the
  SAME module ledger, not a new ledger per attempt (G1-5's constraint: the fold and
  blipCarry read the whole lesson ledger). The tag is decided inside the reducer
  from a context argument, at the same moment the id is minted, never added later.
  **Where the tag is stored is the version-isolated sidecar below, never inside the
  `.strict()` record.**
- **Prepared / seeded records carry no attempt tags** (they belong to the pack, not
  to an attempt), so two devices seeding one pack never conflict.
- **Tags never change what the child sees.** Per-attempt projections are for
  analytics and review only. A child who is mid-lesson at the deploy has only
  untagged records and must keep seeing all of their own work.
- In analytics, untagged records are `legacy-unknown` and never enter a current
  attempt's projection (§8).
### 6a. New per-record data lives in a sidecar old code cannot see or touch

The Doodle schemas are `.strict()` and the sanitizer drops a record it does not
understand (§1), so an old client that met a tagged record would DELETE it and then
save the ledger without it. **"No old build has saved for a while" is NOT proof that
old clients are gone**: a dormant or offline tab opened before an upgrade can return
days later (Codex QA of v0.2). So v0.3 does not wait for old clients to disappear.
It makes them unable to see or mutate the new data:

- **Representation.** Ledger records keep EXACTLY the shape every released client
  already understands. Tags and any future per-record field go in a separate
  column, `student_progress.record_tags` (jsonb, proposed): a map
  `recordId → { lessonAttemptId, stepVisitId, capability }` for that project's
  ledgers. A record and its tags are joined by record id (unique per lesson
  ledger once F0's nonce is in; legacy ids are unique within their ledger).
- **Old readers never see it.** Hydrate returns the progress state from `extra`
  (§1); the sidecar is not part of `extra`, so an old client loads the same records
  it always did and its strict sanitizer has nothing to drop.
- **Old writers cannot mutate it.** The progress upsert names its columns
  (`play.routes.ts:272`); a column it does not name is left as it is (A1 below).
  An old client's save, and the old server code after a rollback, therefore never
  write `record_tags`.
- **No reader of a ledger needs the tags.** The child's fold and blipCarry read the
  ledgers in the client store; the teacher carry reads only `extra->hatch` /
  `extra->doodle` (`rooms.routes.ts:509`). Only analytics projections join the
  sidecar.
- **Two writers merge, never replace (P0 for D2).** Two capability-1 devices each
  save their own tags, so the server MERGES `record_tags`, never replaces it (the
  plain upsert would replace the column). Per incoming `recordId`:
  - not yet mapped → store the mapping;
  - mapped to the SAME `{lessonAttemptId, stepVisitId}` → idempotent, nothing new;
  - mapped to a DIFFERENT attempt or visit → the established mapping is KEPT, and
    the conflicting claim is NOT swallowed: it is appended to
    `record_tag_conflicts` (bounded, kept) with both mappings, the claiming
    `pageInstanceId`, `appBuild` and server time, and a class:
    `cross_attempt` (the record claimed by two attempts), `cross_visit` (same
    attempt, different visit), or `unexplained`. A tag is minted once, so any
    conflict means a client bug or a race worth reviewing, never noise.
- **One atomic server transaction.** The §8 revision check, the ledger records in
  `extra`, the `record_tags` merge and any `record_tag_conflicts` entries commit
  together in ONE server transaction (a single SQL function, not ledger merge code
  on the ESM server), or not at all. Sending them in the same HTTP request or
  keeping them in the same persisted client slice is NOT enough. A rejected save
  (a revision mismatch, a capability refusal, any error) rolls ALL of it back: no
  record, no tag, no conflict entry, no revision change. Consistent with §11, the
  acknowledgement means this transaction committed.
- **No server-side pruning.** A tag can exist before its record reaches that row
  (the record is still on another device) or after it is gone (Doodle eviction at
  a cap: an untouched practice card in `addCard`, a practice trial in
  `recordTrial`; or the sanitizer dropped it). Readers ignore orphan tags. Any
  pruning is a later, bounded, offline job, never part of a save.
- **No backfill.** A client tags ONLY records it minted, in the reducer that minted
  the id. It never tags a legacy or capability-0 record it hydrates (§4: no
  backfill invents precision).
- **Same lifecycle as the record.** The tag lives in the same persisted per-token
  store slice as its record and is flushed in the same save. A tag held only in
  memory would be lost on a crash between minting and saving, leaving the record
  untagged and wrongly `legacy-unknown`.
- **A capability boundary, checked by the server.** Every hydrate and save says its
  `ledgerCapability` (absent = 0). The server accepts writes to `record_tags` only
  from capability ≥ 1. A capability-0 save never touches the sidecar, and under §8
  it never overwrites a row a newer client has written (upgrade-conflict record).
  Records a capability-0 client creates get no sidecar entry: they are
  `legacy-unknown`, honestly.
- **The same rule for every future field on a `.strict()` record**: it goes in a
  sidecar keyed by record id, never inside the record, unless a later contract
  version adds a server-enforced minimum capability that refuses lower-capability
  saves (each refused save kept as a recoverable upgrade-conflict record, never
  dropped).

**Assumptions this rests on (explicit; NOT verified as a whole, staging tests
required before D2 is accepted):**
- **A1.** A Supabase/PostgREST upsert updates only the columns present in its
  payload. Evidence: the code already relies on it (`play.routes.ts:223-224`: "omitting
  the column on upsert leaves the existing map untouched" for `blocks_by_task`).
  No test proves it. Required: a staging test that an upsert without `record_tags`
  leaves it unchanged.
- **A2.** Nothing else rewrites the whole `student_progress` row. Evidence at
  db3eebd0: the only app writer is the upsert at `play.routes.ts:272`; the only other
  writes are two one-off migrations that update named columns
  (`002_slug_rename_robo.sql:22`, `013_student_progress_room_id.sql:28`). Re-check
  when the D2 PR opens.
- **A3.** Hydrate returns named columns, never a whole-row dump that an old client
  would round-trip back. Evidence at db3eebd0: both student reads select named
  columns (`play.routes.ts:150` for `/progress/all`, `:166` for `/progress`), and so
  do the teacher reads (`rooms.routes.ts:71,238,480,534`). Re-check in the D2 PR.
- **A4.** Record ids are unique enough to key the sidecar:
  - new Doodle records (after F0) and Hatch records are globally unique: the id
    carries the `lessonId` and a 64-bit nonce. Hatch had its nonce from the day its
    ledger was created (`e560345d` and `85072d67`, both 2026-10-12, before PR #161
    shipped on 10-13), so prod Hatch ids always carried one; staging may still hold
    pre-nonce rows from 10-12;
  - legacy Doodle ids are unique within a ledger only because the union merge kept
    one fact per id (a dropped fact never comes back). That is acceptable here
    because legacy records are never tagged;
  - prepared/seeded ids are deterministic ON PURPOSE (the same id on every device
    is the same fact) and stay untagged (§6).
- **A5.** On the first INSERT of a row, `record_tags` has a server default of
  `'{}'::jsonb` (not null), so the merge above works from the first save.

**Required tests before D2 is accepted (staging, not prod):**
1. Late-returning legacy client: a capability-0 tab is opened before the upgrade
   and left offline. A capability-1 client then writes records and their sidecar
   tags. The old tab returns and saves. Assert: no tagged record is dropped, the
   sidecar is unchanged, the old tab's new records survive (via the §8
   upgrade-conflict path and the next capability-1 hydrate) as `legacy-unknown`,
   and nothing is silently overwritten.
2. Rollback: capability-1 client and server code are rolled back to
   capability-0 code. Old clients keep working on unchanged records, and
   `record_tags` is untouched. Re-upgrading restores every tag.
3. A1 and A5: an upsert without `record_tags` leaves it unchanged, on both the
   INSERT path (a new row gets `'{}'`) and the UPDATE path.
4. Concurrent writers: two capability-1 devices save interleaved tag sets; every
   tag from both survives, and an existing tag is never changed by a later save.
   The same mapping sent twice adds nothing. A DIFFERENT mapping for an existing
   record keeps the established one AND appears in `record_tag_conflicts` with
   its class.
5. Atomicity: a save rejected for a revision mismatch (and one that fails part
   way) leaves the records, `record_tags`, `record_tag_conflicts` and the revision
   exactly as they were. A save that commits changes all four together.

**Rollback constraints.** The `record_tags` and `record_tag_conflicts` columns are
expand-only and are never dropped as part of a rollback. Rolling back the CLIENT is
always safe. Rolling back the SERVER below the release that enforces §8 brings back
last-writer-wins for the non-ledger fields (today's behaviour, a known risk), but
cannot touch either sidecar (A1, A2); old server code never calls the transactional
write, so no partial tag write can happen during or after a rollback. Rollback
acceptance includes tests 2 and 5: a save rejected at any point, before or after a
rollback, leaves records, tags, conflicts and revision unchanged. Dropping either
column needs its own approval and an export first.

## 7. Exact versions

Every fact carries, so a lesson edit never silently changes the question under a
saved answer:

| Field | Meaning |
|---|---|
| `contractVersion` | this contract's version |
| `appBuild` | the client build (commit SHA) that rendered and checked it. Also recorded on every progress save, for diagnosis only: it is NOT a safety gate (a dormant old tab can return at any time, §6a) |
| `ledgerCapability` | the highest ledger representation this client reads and writes (absent = 0), checked by the server (§6a) |
| `projectId` | canonical lesson id |
| `contentVersion` | hash of the lesson JSON the child saw (at build time) |
| `taskId` + `taskRevision` | the step and its authored revision (§1) |
| `graderVersion` | the checker that judged it, where one exists |
| `promptVersion` / `model` | for AI turns (already on `ai_trace`) |

A mid-attempt lesson update pins the attempt to the version it started on until the
child moves on (rendering policy is a later slice; recording the versions is not).
Missing version → the field is absent and the record says so, never guessed.

## 8. Concurrency for saved progress (D1, later; contract only)

The whole-state, last-writer-wins upsert (§1) can roll a child's progress back when a
delayed older save lands after a newer one. The rule:

- `student_progress` gains a server-owned `revision` (integer).
- A client save sends `expectedRevision` = the revision it last READ. The server
  writes only if the row's revision still equals it, then sets `revision + 1`
  (compare-and-set). The server never trusts a client-incremented number.
- On a mismatch the server returns the current revision and state (a conflict),
  writes nothing, and the client re-reads, reconciles and retries:
  - **ledger parts** → union by id (§6);
  - **non-ledger fields**, one named rule each:
    - `completedTaskIds`: union ONLY within the same reset generation, and only for
      completions at the task's current `taskRevision` (§1). A union across a reset
      would bring back completions the reset cleared (`play.routes.ts:248-250`);
    - `currentTaskId`: the step of the newer server-received visit;
    - timings: never merged by sum (§9).
- **Old clients with no `expectedRevision`** (cached app during a deploy):
  - if the row was never written by a new client (revision 0), today's behaviour is
    kept (it cannot be worse than now);
  - if the row has revision ≥ 1, the legacy snapshot **never overwrites it**. The
    server stores the WHOLE snapshot as an **upgrade-conflict record** (bounded,
    visible) and tells the client to reload. The server does NOT merge ledgers
    itself: that would put the client's merge code into the ESM serverless
    function, the 2026-08-08 incident class. The next new client unions the
    snapshot's ledger records in on hydrate, exactly as hydrate already unions the
    server copy (`client/src/store.ts:1961-1962,2013-2014,2200-2201`), and applies
    the per-field rules above to the rest. Legitimate work is neither discarded nor
    blindly applied.
- Conflicting legitimate evidence is retained and reconciled, never silently dropped.

## 9. Timing

- Record raw facts per segment, not states: visible ms, focused ms, and a coarse
  "time since last input" histogram, measured with the page's monotonic clock
  (`performance.now()`).
- **Every segment is anchored to wall-clock time with an uncertainty**, because a
  monotonic clock only measures within one page, and server receive time cannot
  place an interval that happened offline (Codex QA of v0.2). Each segment carries:
  - `wallStart` = `performance.timeOrigin + performance.now()` at the start (the
    device's wall clock), and the monotonic `start` / `end`;
  - the page instance's last **clock sync**: on each acknowledged request,
    `offset = serverTime − clientMidpoint`, with `offsetUncertainty` = half the
    round trip;
  - `sinceSyncMs`: how long before the segment the last sync was.
- Placing a segment on the shared timeline: `wallStart + offset`, with uncertainty
  = `offsetUncertainty + driftBound × sinceSyncMs`. `driftBound` is part of the
  versioned timing policy (below).
- A segment from a page instance that NEVER synced (opened and closed offline) has
  no offset: it keeps its own duration but is marked `unplaced`. It is reported
  separately and never put into a cross-device union.
- Several tabs or devices: separate segments. Visible time is the **union of placed
  intervals**, reported as a range: the smallest and largest union consistent with
  each interval's uncertainty. Never summed.
- A segment ends on hide, blur, page hide or close. A crash leaves a **lower-bound**
  record, never zero and never a guessed final duration.
- AI waiting is its own dimension (it can overlap reading); it is not subtracted
  from useful time.
- Idle and session-boundary thresholds, and `driftBound`, are an explicit,
  **versioned policy**, applied at analysis time. Quiet reading or watching is not
  inactivity.
- Checkpoints are cumulative and upserted per `segmentId`; the server accepts a
  checkpoint only if its `checkpointSeq` is newer than the stored one.

## 10. Who owns a queued batch (outbox flush)

- Every queued item carries its original `subjectLearnerId`, `lessonAttemptId` and
  the namespace it was queued in. The outbox lives in the per-token storage
  namespace (`client/src/store.ts:3-6`), but the namespace alone is NOT the proof.
- On flush the server checks the authenticated subject equals each item's
  `subjectLearnerId`. A mismatch is **rejected and quarantined** (bounded, per an
  agreed policy), never rebound to whoever is signed in now.
- Re-authentication can only resume the SAME owner's queue. No credentials are ever
  stored in the outbox.

## 11. Retries and uncertain outcomes

- Transport retries resend **telemetry facts only**, with the same `factId`.
- A retry never re-runs code, never re-sends a paid AI call, never repeats a lesson
  mutation.
- An outcome whose delivery is uncertain is `pending` / `unknown` and is reconciled
  later by its action id, the way `buddy_actions` already does (§1).
- Every acknowledgement means "durably saved on the server" (written in the same
  transaction), not "received".

## 12. Exclusions (QA must not swamp lesson data)

Excluded from lesson analytics by **trusted provenance**, never by names:
- the dev bypass user (`roleProvenance = dev_bypass`, §1);
- preview sessions (`activityMode = preview`; the `simulationPreview` flag where it
  exists, §1);
- test fixtures and test rooms (`roleProvenance = test_fixture`, from a column the
  seeding scripts write, never from a name match such as "(delete me)").

## 13. Data policy boundary

- NEW capture is **metadata only**, from an allowlist: ids, versions, verdict codes,
  counts, timings, provenance. No new raw child text, code, drawings or audio.
- Existing protected learning records keep their existing rules (Suneet's
  2026-10-29 decision on AI traces; quiz answers; ledgers). New facts **reference**
  them by id; they are not copied.
- A retention and access decision for the new metadata (checklist A0) is required
  before D3 capture is built.
- Authored distractor tags describe author intent, not a child's misconception.

## 14. Compatibility and rollback

- Every change in the later slices is **additive**: new optional fields, new tables,
  new columns with safe defaults.
- **Readers do NOT all ignore unknown fields.** The Doodle ledger schemas are
  `.strict()` and drop a record with an unknown field (§1). So a new per-record
  field never goes inside a `.strict()` record: it goes in a version-isolated
  sidecar old code cannot see or write, behind a server-checked capability (§6a).
  Waiting until no old build is seen saving is NOT a safety rule (a dormant tab
  can return).
- **Reader compatibility on rollback.** Every representation an older release can
  meet stays readable by it: ledger records keep their released shape; new data
  lives only in sidecars and new tables that older code ignores and never writes
  (§6a, assumptions A1-A5 and their tests).
- Old rows keep working and are labelled `legacy-unknown`; nothing is rewritten.
- Rollback of code = revert the merge (staging first). A code rollback does NOT
  undo a migration: each migration ships with a written rollback and is
  expand-only, so the old code runs against the new schema.
- A failure of tracing must never block a child: capture is fire-and-forget from
  the child's point of view, with failures counted and visible to us.

## 15. Proposed migration numbering (not applied)

Verified 2026-11-02 across all branches: prod has 001-021; staging adds 022-024
(Buddy); `agent/storage-lockdown` claims **027**; nothing else claims 025-029.

| Proposed | Slice | Content |
|---|---|---|
| 025 | D1 / D2 | `student_progress.revision` (+ the reset generation D2 needs) and the `record_tags` + `record_tag_conflicts` sidecar columns, written by one transactional SQL function (§6a) |
| 026 | D3 | the fact / segment ingestion table(s) with `unique (subject, fact_id)` |

Re-check numbering when each PR opens. Each one: staging rehearsal, a schema diff
against prod showing only the intended change, a backup before any destructive step
(none planned), and Suneet's approval.

## 16. Questions

Answered by G1-5 (v0.2):
1. Tags: every child-made record is tagged inside its reducer from a context
   argument, the same way the id is minted; prepared records get none (§6).
2. Reconciliation of `completedTaskIds` / `currentTaskId` (§8).
3. There is no teacher-resets-a-child flow today (the only reset is the
   teacher-only `resetProject` on the teacher's own state). If one is added, it is
   a new child attempt with `actorId` = the teacher.
5. `test_fixture` is a column written by the seeding scripts, never a name match
   (§12).

Still open:
4. §9: the first idle-policy version and its threshold per age band.
6. The size bounds of the quarantine (§10) and upgrade-conflict (§8) stores.

## 17. Confidence

- **Verified** (read at db3eebd0 or the named ref, cited above): every row of §1;
  migration numbering in §15. F0 (the Doodle id fix in §1) is
  `agent/doodle-id-nonce` @ `db6e9bed` + guard `d2b0beee`, G6-8 SAFE, Codex re-ran
  ledger/tricky 27/27; not on staging.
- **Verified in v0.2** (G1-5's critique, re-read by G6-8 at db3eebd0): the
  `.strict()` drop (§1, §6, §14), the mutable `retiredAt` and local-wins merge (§1,
  §5), the reset clearing `completed_at` (§1, §8).
- **Inferred**: that a `revision` column plus compare-and-set closes the stale-save
  race without client changes beyond sending `expectedRevision` (not prototyped);
  that the per-token namespace plus a server subject check prevents cross-learner
  rebinding (design, not tested).
- **Verified in v0.3** (G6-8, at db3eebd0, source only): the only app writer of
  `student_progress` is `play.routes.ts:272` (A2); every read selects named
  columns (A3); the code relies on "an omitted column is left as it is"
  (`play.routes.ts:223-224`), which is evidence for A1, not proof.
- **Proposed, NOT verified** (v0.3): the §6a sidecar as a whole. It holds only if
  A1-A5 hold, and only the five §6a tests on staging (late-returning legacy
  client, rollback, A1/A5, concurrent writers incl. conflicting mappings, atomicity) can show it. The §9 clock-offset method is standard but not
  prototyped here; `driftBound` has no value yet.
- **Guessing / needs decision**: the idle thresholds and `driftBound`; the bounded
  size of the quarantine and upgrade-conflict stores; the retention period for new
  metadata (A0, Suneet's call).

## 18. Known compatibility limits (disclosed, not solved)

- **Doodle prepared packs across versions.** After F0, a prepared pack seeded by a
  new client gets pack-derived ids, which differ from the `c1…` ids an old client
  gave the same pack. If an old and a new client both seed one pack, or a child
  seeds before hydrating, the merged ledger holds two copies of that practice set.
  It is an extra practice set, never a lost child fact. Until a browser check
  covers the boards and module carry (blipCarry) with a mixed-version ledger, this
  contract does NOT claim the prepared-pack semantics are fully preserved.
- **Server rollback below §8** brings back last-writer-wins for non-ledger fields
  (today's behaviour) until re-upgraded (§6a rollback constraints).
- **Context** stays `unknown` for play-link children until an explicit
  `classroomRunId` exists (§3).
