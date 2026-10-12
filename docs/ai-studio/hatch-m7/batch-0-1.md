# My Hatch (G3-5 Module 7) · Batch 0 + 1 notes

Branch `agent/hatch-m7-slice` off prod `4594768f`. Local only, not pushed.
Kit: `hatch-m7-m8-implementation-kit` (Codex, 2026-10-12). Scope: M7 L1-L3
plus the ownership slice. L4-L9 and all of M8 are untouched.

## 1. Decisions (contract-level, written before they spread)

1. **One owned ledger per lesson (`lib/hatch`)**, the G1-2 doodle ledger's law:
   append-only facts (cards, edits, frozen dataset versions, models bound to a
   dataset, reserved test sets, judged runs, Lab facts), one pure fold across
   lessons, union-by-id merge. Stored in a new per-project slot `hatch`, merged
   at the three store load sites and carried to sibling lessons by
   `blipCarry`. **No API or DB migration**: both state routes accept any keys
   (`state.routes.ts:103`, `play.routes.ts:176`).
2. **Ids are globally unique** (`${lesson}:c${seq}.${now36}.${nonce}`, a
   64-bit random nonce; `setHatchNonce` injects one in tests). The earlier
   time suffix alone collided when two devices hit the same seq in the same
   millisecond (review of 998bc29e). Equal timestamps order by id, and an id
   clash in a merge keeps the same fact in either merge order.
3. **Class order is fixed module-wide** (`rocket, robot, donut`). It is part of
   a collection's fingerprint; a per-lesson list would make an untouched L1
   model look stale in L2.
4. **A model answers only from its frozen dataset.** "Stale" is a fingerprint
   comparison (labels + pixel hashes), so a relabel or redraw at the same
   count is versioned. Teaching an unchanged collection mints no new version.
5. **Report claims, strongest-supported only:** `fresh` (all learner-made,
   never taught, no training lineage, no earlier tuning, no drawing reused
   from an earlier test set) · `repair-check` (a Teach happened after the set
   was seen) · `descriptive` (prepared trays: their lineage cannot be proven
   independent). A repeat of the same set on the same version is labelled a
   repeat, not new evidence.
6. **A run must report every reserved item exactly once**, with the name fixed
   at reservation; hidden rows are refused at the source. Unclear and
   no-answer rows sit outside the scored denominator, visibly.
7. **Prepared Lab experiments and practice copies never enter My Hatch.** They
   are named on screen and saved as `labs` facts. Crew cards a child chooses
   to keep enter My Hatch as `source: "prepared"` and the exhibit claim is
   `mixed`, never "all mine".
8. **Legacy `aiStudioDrawings` import only by the child's explicit choice**,
   marked `legacy: true`, origin `legacy:<hash>`. Never automatic: the old pool
   cannot tell a real example from a sabotage fake.
9. **Step validity is scoped to the lesson's own work** (`lessonTaught`): a
   later lesson teaching a newer version never re-locks an earlier lesson's
   finished step. Within a lesson, any change re-locks both forward doors.
10. **Board steps get new ids**; `quick-check` became `crew-check`. Kept ids:
    `big-check` (validator contract) and `what-we-learned`. Both carry
    `revision: "hatch-2026-10"`, so an OLD completion stays as history (record
    and XP) but does not count as done for the rewritten step (§7.2). Board
    steps never inherit old credit.

## 2. Evidence adapters (kit `evidence-evals.mjs`, vendored verbatim)

`lib/hatch/evidence.ts` translates saved records, never fills a gap:
`reportEvidence(world, runId)` → kind `report` (E01/E02);
`ownedModelEvidence({before, after, ...})` → kind `owned-model` (E03).
Browser-exported records from the offline play-through: 7/7 pass. Known
evaluator limit, now covered by the ledger itself: E02 checks training
lineage only, so a fresh set reusing an earlier TEST drawing passed it.

## 3. M8 Buddy Card adapter (definition only, nothing built)

```ts
type BuddyCard = {
  id: string; version: number;             // stable id, every edit a new version
  ownerLessonId: string;                    // ledger home, like HatchCard
  name: string;                             // learner-chosen buddy name
  learnerLevel: "grade-3" | "grade-4" | "grade-5";
  subjectId: string;                        // one of the vetted packets
  job: "quiz-me" | "explain-back" | "check-my-steps";
  sourcePacket: { id: string; version: string; sentenceIds: string[] };
  rules: string[]; successCriteria: string[]; // learner words, never privileged text
};
type BuddyTurn = {
  conversationId: string; cardId: string; cardVersion: number;
  mode: "live" | "recording" | "simulation";
  requestHash: string; responseText: string; citedSentenceIds: string[];
  requestId: string; latencyMs: number; status: "ok" | "refused" | "timeout" | "error";
  costCents: number | null; costEstimated: boolean;
};
```
Adapters to the kit contracts: `recording-binding` from a `BuddyTurn` whose
`mode` is `recording` (requestHash computed from the DISPLAYED request, not
accepted from the client) and `citation-identity` from `citedSentenceIds`
against the packet version. The card would live in the same append-only
ledger shape (edits = versions) and carry the same way.

## 4. M8 safety gaps found read-only (not changed in this batch)

- Both chat routes accept client-supplied `assistant` history
  (`api/_routes/ai.routes.ts:99-107`, `play.routes.ts` ChatBody) and a
  free-form `context.extra` that `aiAssist.ts:178` appends to the prompt
  context. The contract forbids both for the Buddy, so Concy chat cannot be
  repurposed: M8 needs its own server-compiled route.
- Spend caps are in-instance memory (CLAUDE.md §5): a bounded leak on
  serverless, and M8 has live calls per child.

## 5. Art (no generation run)

Superseded by `art-status.md`: every L1-L3 still checked against its words,
the Hatch and crew references taken from existing art, and briefs A-F. Shared rules for every brief: Hatch has no mouth, four chest
sockets in a row with only the Eye lit in M7, subjects inside the central 4:3
box, no painted text or tallies.

## 6. Authoring rules learned the hard way in this batch

1. **A fresh check must be independent of earlier TESTS too**, not only of
   teaching. Pixel-identical reuse is refused; near-duplicates still need a
   human look (the evaluator's stated limit).
2. **Never gate an earlier lesson on module-wide state.** Validity reads the
   lesson's own cards and the version that covers them.
3. **Prepared drawings are shown as vector strokes, not 32px rasters.** The
   raster is what the engine reads, not what a child can recognise.
4. **One-item checks run immediately**; a second "Run" click after "Ask" is a
   dead step.
5. **Copy must follow the path taken**: the keep-unchanged branch cannot say
   "two versions"; a repeated run cannot be called new evidence.
6. **Re-measure the pad before scripted drawing**: it moves as the shelf grows,
   and drags land off the pad without any error.

## 7. Review of 998bc29e: what changed

1. **Per-lesson validity (`lessonTaught`, fold.ts).** A lesson counts as taught
   only when the latest model built from THIS lesson's and earlier lessons'
   ledgers matches their current fingerprint. A relabel, exclude, include or
   redraw in the current lesson locks both forward controls until it is taught
   and checked again. A later
   lesson's edit never erases an earlier lesson's credit. XP is untouched.
2. **Historical credit vs current validity (`lib/taskRevision.ts`).** A step
   may carry `revision`. `completedTaskIds` and `xpAwardedTaskIds` stay the
   history. A revised step counts as done now only if `taskRevisions[id]`
   equals its revision. `markTaskComplete` records it on every completion
   path, through a registry the workspace fills when a lesson loads. Only
   `big-check` and `what-we-learned` carry `hatch-2026-10`: they are the only
   ids shared with the pre-rebuild lessons.
3. **Saved quiz answers follow the revision (`quizKey`).** Old picks were keyed
   `project::task::beat`, so a child who answered the OLD big-check would have
   seen those picks locked onto the rewritten questions. A revised step now
   keys `project::task@rev::beat`. The old picks stay saved as history.
4. **Playtests.** `scripts/hatch-playtest.mjs` replaces the lost L1 coverage
   (1366 full play, 1024/1180/900 replays, touch and keyboard, reload,
   old-credit). `scripts/trainer-playtest.mjs` is retargeted to the legacy
   L4/L5 bench.
5. **Quizzes.** All 24 were reviewed (§8). Seven option sets were reworded and
   one teaching line was added.
6. **Art.** See `art-status.md`. Nothing was generated.

## 8. Quiz review (24 items)

- **Feedback:** every wrong option has its own misconception and feedback; a
  scripted check confirms this.
- **Cues fixed:**
  - In five items the key was the only longest option (L1 big Q2, Q4; L3 big
    Q1, Q2) or the only option sharing words with the stem (L1 crew Q3, L2 big
    Q3).
  - L2 crew Q2's stem named the answer ("a clearly drawn donut"). It now pits
    the drawing against the queue position that the lab-queue board teaches.
- **Taught before asked:** every item maps to an earlier step's child-visible
  text, except L3 big Q5 ("no saved before version → no improvement claim").
  That rule lived only in a hidden teacher note. It is now in L3 make-sense
  beat 1's words and points.
- **Key slot:** the player shuffles options by caption and index. Displayed key
  slots across the 24 are 3/9/6/6, with no quiz all in one slot and never
  three in a row.
- **Selection persistence:** answers persist across leaving and reload (they are
  stored per question). Only a revised step starts fresh, which is item 3 above.
- **Platform-wide, not changed here:**
  - Quizzes can be skipped with the rail arrow, because Blip lessons are not
    `strictOrder`. A skipped quiz is never marked done.
  - Answering the rewritten questions pays the per-question 5 XP once more,
    because they are new questions under new keys. The step's own XP is not
    paid twice.

## 9. Evidence (2026-10-12, offline, Chromium only)

- **Run A** (`~/Downloads/hatch-batch01-evidence`): `hatch-playtest` 129/129,
  60 screenshots. All 60 were opened, and `manifest.json` carries a note per
  shot. The run was on the tree before the last two changes: one L3 teaching
  line and the harness visibility guard.
- **Run B** (`~/Downloads/hatch-batch01-evidence-final`): the final tree,
  129/129. Only the 1024 L3 fair-test replay was re-opened, to confirm the
  board this time.
- **Seen once and not reproduced:** in run A at 1024, the L3 fair-test replay
  showed the concept slide although its DOM check passed. Six fresh attempts
  at 1024 and 1366 kept the board on screen for 3s each, and run B did not
  need the new reopen guard. The guard now fails the check if the board is not
  visible at screenshot time.
- **Layout notes, not fixed:**
  - At 768px high, "Save this test" (L3 fair-test) and "Teach My Hatch" (L2 at
    1024) sit half under the footer until the board is scrolled.
  - XP, level and badge toasts stack over the rail (platform-wide).
- **Not covered:**
  - physical Safari or iPad;
  - real touch hardware (CDP-emulated touch only);
  - cross-device sync over the network (the merge is unit-tested);
  - staging;
  - a focus indicator after keyboard Enter on Ask (none visible in the still).
