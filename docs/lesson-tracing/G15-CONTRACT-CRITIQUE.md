# G1-5 critique of CONTRACT.md v0.1 (`agent/lesson-tracing-contract` @ 8b8fb369)

The line numbers below refer to CONTRACT.md. Code citations are at `db3eebd0` unless a commit is named.
Severity: **P0** = data loss if built as written; **P1** = wrong evidence; **P2** = clarity.

## P0-1. §6 "each record gains `lessonAttemptId`": old clients DELETE tagged records
Every Doodle record schema is `.strict()` (`client/src/lib/doodle/schema.ts:29`, `:38`, …). `sanitizeLedger`
runs `safeParse` on each item and drops the ones that fail (`fold.ts:63-73`; test "zod drops the ITEM,
not the row"). A cached old client that loads a ledger whose records carry a new key will drop
**every tagged record**. It then saves the ledger without them. The union on the next device saves
them only if that device still holds a copy.

**Required order (expand, then contract), for this field and any new record field:**
1. Release N adds the optional field to the schemas and writes nothing.
2. Wait until release N is the only client in use. Today that cannot be measured, because nothing
   reports `appBuild` (see P1-4).
3. Release N+1 starts writing the field.

Please put this order into §6 and §14. §14 "readers ignore fields they do not know" is false for
these ledgers today.

## P0-2. §6 / §5 "ledger records are canonical append-only facts": Doodle cards are not
`retireCard` mutates a card in place (`ledger.ts:54` at db3eebd0: `{ ...c, retiredAt: now }`). Doodle's
`unionById` keeps the LOCAL copy on an id clash (`merge.ts:12-13`, `unionById(l.cards, s.cards)`
at `:27`). This has two effects:
- (a) A stale tab's un-retired copy beats the server's retired copy, so the card comes back into the
  tray. This is a live bug, separate from the nonce fix.
- (b) Under §5, the same id with a different digest becomes a **conflict** on every legitimate
  retire.

**Proposal:**
- §5 names the mutable fields of a ledger record that are excluded from `factDigest` and have a
  merge rule. For `retiredAt`, the rule is that once retired the card stays retired (take the
  earliest defined value).
- The fix in `lib/doodle/merge.ts` is G1-5's. It is NOT in slice 2a and I have not started it. It
  needs approval as its own small slice.

Hatch merge already keeps a deterministic winner (`hatch/merge.ts:12-17`). I have not yet audited
Hatch for in-place edits. My grep found no `map(... id === ...)` mutation in `hatch/ledger.ts`.

## P1-1. §5 digest vs prepared packs (interaction with slice 2a)
Slice 2a gives `seedPrepared` deterministic ids so that two devices merge to one copy. The two
copies still differ in `createdAt` (each device's `now`). If `createdAt`/`at` stay inside the
digest, every two-device seed is a "conflict". §5 should say explicitly that `createdAt` and `at`
are excluded from `factDigest`. Excluding them is safe: different facts now have different ids,
so time is never what tells two facts apart.

Prepared/seeded records are **module scaffolding**, not a child's act. They should carry NO
`lessonAttemptId` or `stepVisitId` tag, or the tag makes the digest diverge again.

## P1-2. §6 bullet 5 "untagged records never enter a current attempt's projection"
This must be **analytics-only**. If a child's board ever reads a per-attempt projection, a child who
is mid-lesson at the tagging deploy loses sight of their own cards and trials. Every record they
made before the deploy is untagged. Rule to add: the child's UI keeps reading the whole
ledger/fold as today (carry and exposure across ALL attempts, §6 bullet 3). Projections exist only
for review/analytics. Reset (P1-3) is the one exception, and it is driven by the attempt boundary,
not by tags.

## P1-3. §8 Q2 reconciliation and reset
`completedTaskIds` union is wrong across a reset. A reset legitimately un-completes
(`play.routes.ts:248-250`: "null → CLEAR"). A union would bring back the completions from before the
reset. §8 should reconcile only **within the same reset generation**, the D2 field that §15 already
plans. Completions from an older generation go to that attempt's archive and never into the
current row. A completion also needs its `taskRevision` (`taskRevision.ts:8-27`), or an old
completion at a stale revision is resurrected as "done".

`currentTaskId`: take the newer **server-received** visit, never the client clock.

## P1-4. §7 `appBuild` is the gate for P0-1
Recording `appBuild` on every save, not only on facts, is what lets us know when no old client
remains and the "contract" step can run. I suggest pulling it into D1.

## P1-5. §8 "legacy snapshot: ledger records are unioned in" means a server-side merge
The union logic lives in `client/src/lib/{doodle,hatch}/merge.ts`. Running it on the server means
importing client code into the ESM api, with the `.js` import rules and the 2026-08-08 incident
class. **Proposal:** the server never merges ledgers. It stores the legacy snapshot as the
bounded upgrade-conflict record (as §8 already says for non-ledger fields) and tells the client to
reload. The next **new** client unions it in on hydrate, which already happens (`store.ts:1961-1962`,
`2013-2014`, `2200-2201`). This needs one server rule and no new merge code on the server.

## Answers to §16
- **Q1 (which records get `stepVisitId`):**
  - Child-made Doodle records get both tags: cards, trials, evidence, changes, audits, programs
    and tricky. Datasets and models get both too, since "Teach" happens in a step.
  - Prepared/seeded records get none (P1-1).
  - Hatch: every record a board mints gets both. Mint the tags inside the reducer as a context
    argument, next to the id, so they are fixed once at creation like the id (slice 2a pattern).
- **Q2:** see P1-3.
- **Q3:** today no server or UI flow lets a teacher reset a CHILD's lesson. `resetProject` runs
  only in the teacher's own context (contract §1, `store.ts:1264-1312`). If such a flow is added
  later: yes, it starts a new attempt with `actorId` = the teacher and provenance = teacher action.
- **Q4 (idle policy):** G1-2 children read slowly and watch animations; the robot moving IS the
  lesson (CLAUDE.md §7). Do not count time as idle while an animation, stage run or AI wait is
  active. Any first threshold is a guess (Suneet's call).
- **Q5 (`test_fixture`):** set it in the staging seed scripts and in the `CLASSLAB_BYPASS_USER_ID`
  path. It should be a column on the room or student row written by the seeder. Never a name
  match, and never inferred from "(delete me)".

## Agreed, no change
§2 (server-resolved role, room-scoped subject), §3 (`unknown` by default), §4 rows, §9-§11, §13 and
§15 numbering.
