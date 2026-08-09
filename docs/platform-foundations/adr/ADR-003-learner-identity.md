# ADR-003 — Learner identity: durable profile now, learner table on a defined trigger

**Status:** accepted 2026-08-07 (Suneet delegated: "think and decide from an infra/solution
architect POV") · **Owner:** platform-foundations cycle

## The question

A child's record (XP, badges, concepts mastered) lives only in device localStorage (CF-6):
change Chromebooks and the child's history is gone — untenable for any paid-cohort promise.
How far toward a full learner identity do we build this cycle?

## The entity truth

`students` today is not a person — it is a **membership**: "a child in classroom X". The same
child in a demo room and later a paid classroom is two unlinked rows. The correct end-state is:

```
learners (the person)  1 ──── n  students (a membership of a learner in a class)
```

But building `learners` NOW means solving guardian claiming, cross-device auth for
account-less children, and dedup heuristics — heavy machinery that nothing in this cycle's
mission (teacher entitlements, paid types, catalog) consumes.

## Decision

**1. Ship durability now, additively.** `students.profile jsonb` with a versioned envelope:

```json
{ "v": 1, "xp": 240, "xpAwardedTaskIds": [...], "badges": [...],
  "concepts": [...], "updatedAt": "..." }
```

- Dual-write (localStorage + server) for one full release before reads flip — the 012 pattern.
- **Merge rules — AMENDED 2026-08-07 per the expert review (03-expert-review.md, A4).**
  The original spec said `xp = max(local, server)`. The review proved max is the wrong
  operator for a COUNTER: two devices diverging (130 and 145 from a shared 100) merge to
  145 under max when the child truly earned 175 — silent destruction of earned XP even with
  perfectly atomic writes. The corrected spec:
  - **Sets merge by union** (concepts, badges, awarded-ids) — unchanged.
  - **XP is ledger-derived, never stored-and-merged:** every award source carries an event
    id (quiz keys already exist in quizProgress; the two unguarded bonus sites get keys
    minted); the merged `xpAwardedTaskIds`-style unions ARE the ledger, and
    `xp = Σ(award value of each unioned id)` — conservation-correct by construction.
  - **The merge executes server-side in one atomic SQL statement**
    (`merge_profile(student_id, incoming jsonb)`) — under READ COMMITTED a blocked
    concurrent UPDATE re-evaluates against the updated row, so the row lock serializes
    devices; the client never computes the merged result.
  - Property tests assert **convergence + conservation over two-site interleavings**, not
    merely monotonicity. (State-based CRDT semantics; the union-of-ledger design is the
    standard grow-only-set construction.)
- The wipe-guard (Phase 1, CF-7) is a hard prerequisite — profile sync is exactly the kind of
  new write path that would amplify the first-load wipe.

**2. Defer the `learners` table — on an explicit trigger, not indefinitely.** Create it when
the first real cross-class continuity need arrives, defined as: *a returning demo child joins
a paid classroom and their history must follow them* (the conversion/"beat my score" moment).
The migration is pre-written and additive:

```sql
create table learners (id uuid primary key default gen_random_uuid(), ...);
alter table students add column learner_id uuid references learners(id);
-- backfill: one learner per existing student (learner_id groups rows thereafter)
```

Linking two memberships to one learner is then an admin action (set both rows' `learner_id`),
and the profile envelope **moves verbatim** — it was shaped for that from day one (merge two
profiles = the same monotonic merge already in production for device sync).

**3. No speculative columns now.** A `learner_id` column today would carry no semantics, no
flow, and no reader; adding it at trigger time costs exactly the same. We defer the *table*,
not the *decision* — the decision (memberships under a person, monotonic portable profile) is
made here and everything this cycle ships conforms to it.

## Why not the alternatives

- **Full learner model now:** front-loads guardian-auth/dedup risk into a cycle that doesn't
  consume it; violates "move cautiously" for zero current feature value.
- **Defer entirely:** leaves CF-6 open — every device swap silently destroys a child's record,
  and paid reporting would be built on sand.

## Consequences

- Phase 5 gains a concrete task list: envelope schema, dual-write, monotonic merge, read flip.
- The conversion story (demo child → paid classroom, history intact) has a pre-written,
  additive path — no future rewrite, no data migration of the profile itself.
- `student_events` remains the append-only activity stream per student; rollups keyed by
  student today aggregate cleanly to learners later via the join.
