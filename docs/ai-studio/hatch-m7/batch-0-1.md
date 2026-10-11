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
2. **Ids carry a time suffix** (`${lesson}:c${seq}.${now36}`) so two devices
   that edit before syncing never fold two facts into one.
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
    `big-check` (validator contract) and `what-we-learned`. **Deviation to
    flag:** a child who completed the OLD `big-check` keeps that completion on
    the rewritten quiz. Board steps never inherit old credit.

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

Reused stills, each checked against its words: see the header of each
`blip-l*-slides.ts`. Gaps written as briefs A-F in the batch handoff (crew at
the crate, Eye-projection plate, recap with cards, curator handover, three-tray
desk, sealed tray). Shared rules for every brief: Hatch has no mouth, four chest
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
