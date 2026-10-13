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

## 10. Round 2 (Codex handoff 2026-10-12): acceptance status

Codex's R2-01..R2-04 changes are kept as delivered. My additions are a test id
on "Record: none matched", a repeat-run label fix, and a focusable board body.

| Item | Status | Evidence |
|---|---|---|
| R2-01 revisit L1 after L3: add, Teach, repeat Teach; later cards kept; validity recovers; no XP re-paid | fixed (Codex) · browser-tested | hatch-playtest "R2 L1 revisit" (6 checks) |
| R2-02 L3 refuses old comparison evidence; a rerun needs a NEW control; an old fresh tray is not offered again; history kept; no XP re-paid | fixed (Codex) · browser-tested | "R2 L3" (7 checks), 5 runs on record |
| Old saved unbound control/keep records: history, decided again | browser-tested | "R2 old record" (4 checks), with stored bindings stripped to the older shape |
| Same version, nothing scorable: keep, rerun, record "none matched"; the finding survives reload | browser-tested | "R2 unscored" (6 checks), fresh profile |
| A same-version rerun wore the "Fresh test" chip next to "a repeat" | **fixed** (ReportCard) · tested | "R2 unscored · labelled a repeat" |
| R2-03 bottommost action reachable, above the footer; keyboard scrolling | fixed (Codex) + the body is now a focusable region · tested | forward pass: Tab reaches the last action above the footer; PageDown scrolls |
| R2-04 test vs teach wording | fixed (Codex) | quiz scan clean |
| Final story art, consistent cast, neutral before/after | **done** | `art-status.md`; 9 stills painted (about $1.95), each viewed against its words |
| Actual picture for the L2 donut quiz | **done** | `hatch-queue-donut` on crew-check Q2. First play showed the quiz panel never drew `beat.image` (it only reserved layout for it); it now draws it, capped at 150 px (`ConceptBeats.tsx`). The forward pass checks the picture is on screen. |
| Dataset-explanation question asks WHY a card belongs | **done** | L2 big-check Q5 rewritten; counting is not marked wrong |
| Duplicated step titles on teaching canvases | **fixed** (14 headings) | each first canvas now names its idea |
| Forward path: story → every step → both quizzes → recap, with the child's controls | **tested**, desktop 1366x768 + touch tablet 1180x820 | forward pass: all 9 steps done in L1, L2 and L3; revised steps at their current revision |
| Both navigation controls | tested on desktop; **tablet has one** | see open item 3 |
| Error/recovery, reload/revisit | tested | pass 1 (wrong first, reload hash, revisit), R2 |
| L1 story CTA "Open the crate" after the crate was already open | **fixed** → "Find out 🔍" | |

**Open (not fixed here)**

1. **Reward toasts cover forward controls (platform).** Measured in the forward
   pass:
   - On the touch tablet, "Train time!", "Next question" and "Next →" were each
     covered for 2.7-6.6 s after the action before them, 38 times in one play of
     L1-L3.
   - On desktop, the rail's "Next step" was covered for 10-15 s after a board.
   - A tap in that window does nothing.
   - Suspected cause: the toasts take pointer events outside strict-order
     lessons, and every dismissal re-arms the remaining timers
     (`Toaster.tsx:35-39`).
   - Not changed, because the toasts are approved. Flagged as a separate task.
2. **The rail tick shows history, not current validity, for re-opened board
   steps.** After an L1 change, L3's two-versions keeps its ✓ in the rail while
   the board and the forward gate are locked. The gate is right; the tick reads
   as done. Fixing it needs live board validity for steps that are not mounted.
3. **The touch tablet has one forward control after a board.**
   - The collapsed strip's next tile stays locked until the step is completed by
     advancing, and the strip and sheet have no "Next step".
   - So a tablet child uses the board's own "Next →", which works.
4. **My Hatch cards have no rename or redraw UI.** The ledger supports a relabel;
   no board offers one. The browser regressions use "add a card" as the learner
   edit, and relabel and redraw are covered by unit tests.
5. **Playwright click artifact (not a product defect).**
   - Playwright's click scrolls its target into view first. On a touch tablet,
     mid-transition, that scrolled the workspace sideways by 337 px.
   - Real coordinate taps never did.
   - The cause is that the closed rail sheet leaves `<main>` 337 px wider than the
     screen. That is latent, so the forward pass now asserts no sideways shift.
6. Not covered: physical iPad/Safari, real touch hardware, live cloud merging,
   staging, and classroom use.

**Correction to my round-1 note:** I said keyboard focus was not visible. The
platform draws focus as a faint 2px mauve box-shadow (`index.css`
`*:focus-visible`), and the board controls get it.

## 11. Batch 3 (M7 L4-L6): what was built and how it was checked

Plan: `batch-3-plan.md`. The shell and the approved reward toasts are unchanged.

**Built**
- Ledger: `artist` (fixed pseudonyms only: me, partner-1..4, town-set, juno,
  vik, bo; free text is refused) and `style` (a short group tag) on test cards.
  Older ledgers fold unchanged. 3 new unit tests (32 in `hatch.test.ts`).
- L5's practice copy and every prepared experiment are `labs` facts. They never
  touch My Hatch's datasets or models; "My Hatch unchanged" is a fingerprint
  comparison.
- 9 boards: L4 other-hands, new-artist-claim, my-variety; L5 sandbox-sabotage,
  junk-fault, sabotage-report; L6 style-case, style-audit,
  denominator-dashboard. Each lesson: 9 steps, kept ids `big-check` and
  `what-we-learned` at revision `hatch-2026-10`.
- Prepared packs proven in `eval-trainer.ts` (L4 leak and honest swap, L5 junk
  and fixed test, L6 case, dashboard, recheck and audit tray).
- Story art: see `art-status.md` §5.

**Fixed while checking**
| Found | Fix |
|---|---|
| L4's opening still gave Juno a round robot; L5 and L6 say Juno's robots are boxy | prompt names each child's style; repainted |
| L4 slide 2 reused `l4-swap-day`: animal cards, Hatch with a mouth | new `hatch-l4-swap` |
| L5 recap lost the word "Practice" when its lines were shortened | restored |
| Recaps with no cards (L5, L6) showed "(your saved cards appear here)" | shown only when there is no evidence at all |
| L6 audit's refused claim always named Juno, even when this child's Hatch missed Vik's round robots | names whoever drew the weaker style |
| **L7 (already in production):** on `meet-the-ghost` and `still-a-ghost` a wrong wall tap cost a star, but its hint was never drawn | `TrainerStage.tsx` now shows the bright-miss prompt and hint |

**trainer-playtest retargeted again.** The rebuild moved L4-L6 off the legacy
bench, so its plays now run on L7/L8 steps that use the same gates (wall read →
L7 meet-the-ghost, repair-not-purge → L7 too-humble, before/after → L8
fix-the-worst). `readWall` and `drawnPerClass` no longer ship anywhere and are
asserted absent, like `requireFailFirst`.

**Verified (2026-10-12, offline, Chromium only)**
| Check | Result |
|---|---|
| typecheck, build, `validate:lessons` (63 projects) | pass |
| `test:client` | 252 pass, 0 fail (32 in `hatch.test.ts`) |
| `eval:trainer` | all proofs pass |
| `check:blipart`, `check:blipcarry` | pass |
| `trainer-playtest` (retargeted) | 24/24 |
| `hatch-playtest` full run, L1-L6 | 514 pass, 6 fail. All 6 are the same case at 3 viewports: L3 two-versions and L4 my-variety reopen once L6 teaches My Hatch version 7. That is designed (R2-01/R2-02) and the screenshots show the "run version 7 on the SAME drawings" prompt. The replay check now accepts exactly that prompt; **the updated check has not been rerun end to end.** |
| Forward pass, story → recap, L1-L6, desktop mouse 1366x768 + touch tablet 1180x820 | 256/256 in the forward-only run; also clean inside the full run |

Evidence: `~/Downloads/hatch-batch3-evidence` (193 shots). Only the 5 I opened
from that folder are marked inspected; the L4-L6 board and recap states were
viewed from an earlier run of the same code.

**Open (L4-L6)**
1. All round-2 open items still apply (toasts cover forward controls; the rail
   tick shows history, not current validity, which this batch makes more
   visible because two boards now reopen; one forward control on the tablet).
2. Once, in one of two tablet forward runs, the L1 board was replaced by its
   concept slide straight after completion, so the board's Next was hidden. It
   did not reproduce. The harness already notes the same symptom at 1024 px.
   Cause unknown.
3. The L5 sabotage path where a renamed card DOES change an answer is proved in
   `eval-trainer` but not played in the browser (the harness's card changes
   nothing).
4. The L6 practice dashboard's prepared Hatch misses round robots, while the
   rest of L6 is about Juno's boxy robots. It is honest, but a child may find
   the switch confusing.
5. Minor art drift: Bo wears pink trousers in `hatch-l5-payoff`.
6. Not covered: physical iPad/Safari, staging, real partners, classroom use.

## 12. Batch 4 (M7 L7-L8): what was built and how it was checked

Plan: `batch-4-plan.md`. **L9 Drop Day is deferred** to the portfolio feature
(Suneet, 2026-10-12, "as we did for grade 1-2"). It is logged in `BACKLOG.md`
with its artefact and one side effect: legacy L9's Ghost Map reads legacy
L7/L8 data, so a child who did the new L7/L8 sees "not yet" sections there.

**Built**
- **Ledger.**
  - "Something Else" becomes a class only when a card is taught as it
    (`hatchClassOrder`). Three-class collections fingerprint exactly as before.
  - New `notes` array for the child's own records: journal, limit, grid-read and
    report. Notes use fixed options only and must point at real runs, models and
    trays.
  - 5 new unit tests (37 in `hatch.test.ts`).
- **Six boards.**
  - L7: `ghost-tray` (prepared, the closeness bar is not truth), `else-repair`
    (practice copy with four names) and `my-ghosts` (owned: Ghost Journal,
    optional Something Else version, honest limit).
  - L8: `grid-run` (owned: a live confusion grid from the child's own run),
    `my-report` (owned: repair or keep, repair check, fresh tray, report bound to
    version, tray and run, two evidence-backed watch-outs, earlier reports kept
    as history) and `report-fix` (prepared practice report: two versions plus a
    duplicate run).
- **Six coded diagrams.** The old `blip-bar-meaning` ("longer bar = surer") is
  not used, because the plan forbids presenting closeness as confidence.
- **Lessons.** 9 steps and 42 minutes each; `big-check` and `what-we-learned`
  kept at revision `hatch-2026-10`. The 16 quiz items are keyed to the plan and
  scanned (no answer-is-longest, no stem echo).
- **Art.** See `art-status.md` §6.

**Engine proofs** (`eval-trainer`):
- the mailbox reads closer to a robot than the real robot does;
- the Something Else repair fixes the robot and not the outside object;
- the L8 trays are 2/2/2 plus 3 outside objects;
- the fresh tray shares no drawing with the Ghost Map tray.

**trainer-playtest.** No Module 7 step runs the legacy bench any more. The
script asserts that, and asserts every legacy gate absent. The L7 wall-hint fix
in `TrainerStage.tsx` (batch 3) stays, but no live step uses that bench.

### L9 Drop Day: the Module 7 capstone (built the same day)

L9 was first deferred, then Suneet asked for the Module 7 capstone to be
completed before Module 8. Module 8 is outline-only: `docs/ai-studio/hatch-m8/outline.md`,
for Codex review.

- **Three boards.**
  - `visitor-test` (owned): a partner pseudonym names, then draws, one of each;
    or the labelled practice set. Predict, run, judge. The drawings are sealed
    as tests and never taught.
  - `stale-exhibit` (prepared): version 3 is on display with version 2's report.
    The engine gives 5 of 9 against 4 of 9 (proved).
  - `my-exhibit` (owned): the current version and a matching report (the L8
    report, or one made on the separately reserved exhibit tray); keep or
    change, with a repair check and fresh tray after a change; the visitor
    observation (solo labelled as solo); one honest limit.
  - These save **My Exhibit**, a `notes` record of kind `exhibit`, shown as a
    card and read by the recap.
- **The portfolio part is not built:** a portfolio entry, print and share link
  (`BACKLOG.md`).
- **Two coded diagrams:** an honest demo line, and the Eye earned with the Voice
  as a different machine next.
- **Art:** `art-status.md` §7.

### Another agent in this worktree (2026-10-12)

Codex reviewed L1-L6 and applied narrow fixes directly in this worktree while
L7-L9 were being built here. See `codex-l1-l6-review.md`. Its changes touch:
- L3-L6 lesson JSON;
- the L1, L2, L4, L5 and L6 boards in `HatchStage.tsx`;
- `authoring-guide.md` and `art-status.md`;
- the harness's board helper.

Both sets of changes were checked to coexist (L7-L9 boards present, Codex's
L6 dashboard change present). A snapshot of the tracked tree was taken as
commit `8b2718e6` (dangling, via `git stash create`), with untracked files
copied to the session scratchpad. Next time, give each agent its own worktree.

### The intermittent tablet flip (open)

In 2 of 6 L1-only tablet runs, a finished board's view switched back to the
step's LabConcepts a moment after completion, hiding the board's own Next:
- it was never at the tap itself;
- it was never in the four lighter-load runs;
- both failures happened while other browser runs were loading the machine.

What has been ruled out:
- `handleMazeWin` does not change the tab for trainer steps.
- `lesson` is set once on load.

The step-sync effect (`ProjectWorkspacePage.tsx:1824-1888`) forces LabConcepts
whenever it re-runs, so the next suspect is anything that re-sets
`currentTaskId` after completion.

The harness now logs the last events and the moment the board disappeared,
records a FAIL ("the finished board stays on screen until Next") and recovers.
**Cause not proven.** It may affect real tablets under load.

### Final L1-L9 run on the settled tree (2026-10-13)

After Codex's L7-L9 fixes (`codex-l7-l9-review.md`) and one more fix of mine,
a full run on this worktree's own dev server ended `ALL MY HATCH PLAYS PASS`:
778 checks passed, 0 failed, 270 screenshots in
`~/Downloads/hatch-m7-final-evidence-2`. The tablet flip did not reproduce
(still unproven, see above). I opened the L7-L9 saved, wrong-answer and recap
screens at 1366x768, 1180x820 and 900x700.

Fixed in this pass:
- **L8 "Make my report" offered two runs at once** after a later lesson taught
  a new version (the repair check and the fresh tray, both "Run My Hatch
  version 10"; visible in Codex's own final screenshot). The fresh-tray run now
  appears only after the repair check. The harness asserts "one run offered at
  a time" at every replay width.
- **L7 journal copy:** taught cards read "It is Robot" beside "It is a mailbox".
  The three mixed rows now say "a robot". Other boards keep the "It is Rocket ·
  said Donut" name style.

### Codex release review of L1-L9 (2026-10-13) and what was decided

Codex reviewed `7b1b866a`: "strong learning experience", fresh run 778/0. Its
findings and Suneet's decisions:

- **Skipping quiz questions and finishing early (Codex: release-blocking).**
  Not changed, by Suneet's rule ("check behaviour in demo lessons and other, if
  same, then don't change; students can skip, no blocker"). Checked on this
  tree: 54 of 63 lessons allow free skipping (only the nine G1-2 Teach the
  Machine lessons set `strictOrder`); 31 of those 54 have multi-question quiz
  steps that complete the same way, and 29 end on a teach step whose Finish
  ships the lesson the same way (demo, Tiny, Candy Shop, Robo Junior, Archery,
  World Cup among them). Module 7 matches the platform. The gate exists
  (`lib/stepGate.ts`) if this is revisited platform-wide.
- **L9 recap claimed work the child may have skipped.** Fixed: the celebrate and
  "three things" beats now describe what an honest exhibit does; the evidence
  card (`hatch-my-evidence`, saved work only) is the one that says what this
  child did.
- **L5 "give one card a wrong name" beside a scribble picture.** Fixed without
  new art: the picture (junk, `l5-repaired.jpg`) moved to the "Two kinds of bad
  example" beat that explains junk; the practice-copy beat keeps its diagram.
- **12 px secondary caption on tablet.** Not changed: it is the shared
  `StoryCaption` used by every lesson's story slides and concept beats, which
  Suneet accepted.
- **Tablet flip.** Still not reproduced, still not explained (see above).
