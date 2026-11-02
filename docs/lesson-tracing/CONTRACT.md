# Lesson tracing: shared attempt / event / persistence contract (DRAFT v0.1)

**Status:** DRAFT for G1-5 critique and Codex QA. Not accepted. Owner: G6-8 AI Studio.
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
| Doodle record ids are `${lessonId}:${prefix}${seq}`: two tabs or devices can mint the same id for different trials (F0 fixes this) | `client/src/lib/doodle/ledger.ts:15-17` |
| Hatch record ids already carry time + a random nonce | `client/src/lib/hatch/ledger.ts:32-45` |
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
- `factDigest` = sha256 of the fact's canonical JSON payload (sorted keys; transport
  and timing fields excluded).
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
- Each record gains `lessonAttemptId` (and, where meaningful, `stepVisitId`) as a tag
  on the SAME module ledger, not a new ledger per attempt (G1-5's constraint: the
  fold and blipCarry read the whole lesson ledger).
- Per-attempt views are projections that filter by tag. Untagged records are
  `legacy-unknown` and never enter a current attempt's projection (§8).

## 7. Exact versions

Every fact carries, so a lesson edit never silently changes the question under a
saved answer:

| Field | Meaning |
|---|---|
| `contractVersion` | this contract's version |
| `appBuild` | the client build (commit SHA) that rendered and checked it |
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
  - **non-ledger fields** (completed steps, current step, timings) → an explicit,
    recoverable reconciliation rule per field, never "newest wins by accident".
- **Old clients with no `expectedRevision`** (cached app during a deploy):
  - if the row was never written by a new client (revision 0), today's behaviour is
    kept (it cannot be worse than now);
  - if the row has revision ≥ 1, the legacy snapshot **never overwrites it**. Its
    ledger records are unioned in, its non-ledger fields are kept as a recoverable
    **upgrade conflict** (bounded storage, visible), and the client is told to
    reload. Legitimate work is neither discarded nor blindly applied.
- Conflicting legitimate evidence is retained and reconciled, never silently dropped.

## 9. Timing

- Record raw facts per segment, not states: segment start / end (client monotonic
  clock deltas; server receive time for ordering), visible ms, focused ms, and a
  coarse "time since last input" histogram.
- A segment ends on hide, blur, page hide or close. A crash leaves a **lower-bound**
  record, never zero and never a guessed final duration.
- Several tabs or devices: separate segments; visible time is the **union of
  intervals**, reported with its uncertainty, never summed.
- AI waiting is its own dimension (it can overlap reading); it is not subtracted
  from useful time.
- Idle and session-boundary thresholds are an explicit, **versioned policy**, applied
  at analysis time. Quiet reading or watching is not inactivity.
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
- test fixtures and test rooms (`roleProvenance = test_fixture`, set by the seeding
  scripts, not by a "(delete me)" name).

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
  new columns with safe defaults. Readers ignore fields they do not know.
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
| 025 | D1 | `student_progress.revision` (+ the reset generation D2 needs) |
| 026 | D3 | the fact / segment ingestion table(s) with `unique (subject, fact_id)` |

Re-check numbering when each PR opens. Each one: staging rehearsal, a schema diff
against prod showing only the intended change, a backup before any destructive step
(none planned), and Suneet's approval.

## 16. Open questions for G1-5 and Codex

1. §6: which Doodle/Hatch records need a `stepVisitId` tag, and which only an
   attempt tag?
2. §8: the per-field reconciliation rule for `completedTaskIds` and `currentTaskId`
   on a conflict (union for completed? the newer visit for current?).
3. §4: does a teacher reset of a child's lesson count as "explicit start again" for
   the child, with `actorId` = the teacher (yes, proposed)?
4. §9: the first idle-policy version and its threshold per age band.
5. §12: where `test_fixture` provenance is set (the seed scripts and staging demo
   room are the candidates).

## 17. Confidence

- **Verified** (read at db3eebd0 or the named ref, cited above): every row of §1;
  migration numbering in §15.
- **Inferred**: that a `revision` column plus compare-and-set closes the stale-save
  race without client changes beyond sending `expectedRevision` (not prototyped);
  that the per-token namespace plus a server subject check prevents cross-learner
  rebinding (design, not tested).
- **Guessing / needs decision**: the idle thresholds; the bounded size of the
  quarantine and upgrade-conflict stores; the retention period for new metadata
  (A0, Suneet's call).
