# My Hatch · Batch 4 (M7 L7-L8) · mechanism plan

Source: `module-7-detailed-plan.txt` (M7L7 Ghosts in Its Eyes, M7L8 The Ghost
Map), `implementation-contract.txt` §2 (tests and reports), and the authoring
guide. Written before code, as CLAUDE.md requires for data-model changes.

**L9 Drop Day was first deferred, then brought in.** Suneet, 2026-10-12: skip
the portfolio lesson for now, then later the same day: complete the Module 7
capstone before Module 8 (whose outline goes to Codex first). L9 is planned at
the end of this file. Only the portfolio part (a portfolio entry, print and
share) stays deferred; see `BACKLOG.md`.

## Ledger additions (backward compatible, no DB migration)

### 1. "Something Else" is a class only when it is taught

The class list is part of every collection fingerprint (`fold.ts`). Adding
`else` to `HATCH_CLASS_ORDER` would change every existing fingerprint, so every
child's unchanged Hatch would read as "changed". Instead:

- `hatchClassOrder(labels)` = rocket, robot, donut, plus `else` only if a
  teaching card is named `else`.
- `fold.ts` (current fingerprint) and `teachHatch` (dataset and model
  `classOrder`) both use it.
- A three-class collection fingerprints exactly as before. Teaching the first
  Something Else card makes a new version with four classes. This is the
  contract's "new class lists change the model version and reporting scope".

### 2. Outside objects are tests with the intended name `else`

There is no new run status. A mailbox reserved as a test drawing has the
intended name `else`:
- On a three-class Hatch it is always a wrong answer. That is the lesson: the
  Hatch picks one of the classes it has.
- On a four-class Hatch it can match.
- The same items stay in the same denominator before and after Something Else
  is added, so a comparison never silently changes scope.

A drawing the child cannot name stays "unclear", kept apart from scored rows
as it is today. It is never filed as "definitely Something Else".

### 3. `notes`: the child's own records about My Hatch

`HatchLedger.notes?: HatchNote[]`. Missing means none, merged by id like every
other array. Each note is chosen from fixed options, never free text, so no
personal details can enter.

| kind | data | lesson |
|---|---|---|
| `journal` | runId, cardId, judgment, reason (option id) | L7 Ghost Journal |
| `limit` | modelId, choice (option id) | L7 honest limit |
| `grid-read` | runId, cell (intended→predicted), choice | L8 |
| `report` | modelId, testSetId, runId, decision (repair/keep), watchOuts (2 option ids) | L8 |

- A note about a run is valid only for the run's model.
- A report is **current** only while its `modelId` is the latest model.
  Otherwise it is history, shown as such, and never deleted.
- `labs` stays for prepared experiments only.

## L7 Ghosts in Its Eyes (`blip-l7-ghosts`), 9 steps

The shape is L4-L6's: three painted slides, then the steps below. Kept ids are
`big-check` and `what-we-learned`, at revision `hatch-2026-10`. Board steps
get new ids.

| Step | Kind | Mechanism |
|---|---|---|
| paper-sorter | unplugged | Three named bins and a mailbox; then an Other tray. |
| look-closely | concepts | Mailbox, its returned name and nearest example together. The bar measures closeness to one example, not truth. The Hatch picks from its own classes. |
| ghost-tray | board (prepared, three-class Lab Hatch) | Six prepared cards: rocket, donut, mailbox, robot, ball and one scribble nobody can name. For each card the child says what it really is first, then sees Hatch's answer, the closeness bar and the nearest example, and judges matches / wrong name / unclear. A judgment that disagrees with their own read is refused. The scribble must be "unclear". One reason why a close answer can be wrong. Saved as `labs` `ghost-tray`. |
| crew-check | quiz | Q1-Q3 |
| make-sense | concepts | Something Else adds labelled examples, not knowledge of every unknown. A worked mailbox still read as robot after Something Else. A chatbot is a different machine that can be wrong, unsure or decline. Invite a limit note. |
| else-repair | board (prepared, four-class practice copy) | Three clear robots were filed under Something Else. Inspect the shelf, move only those back to Robot (moving a real outside object is refused), teach the practice copy, recheck one robot and one outside object. Both results are saved whatever they are. `labs` `else-repair`. |
| my-ghosts | board (owned) | Reserve a prepared "visitor objects" tray (mailbox, ball, house, one robot), run the current My Hatch, judge each and journal the wrong ones. **Optional:** add four clearly labelled Something Else examples (fridge, TV, presents, chair), teach (version with four classes), rerun the same tray and compare item by item. Required: one honest limit note, offered even when everything matched. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | From the journal and the limit note only. |

## L8 The Ghost Map (`blip-l8-ghost-map`), 9 steps

| Step | Kind | Mechanism |
|---|---|---|
| look-closely | concepts | Build a grid from three result rows; intended down the side, Hatch's answer across the top; trace one off-diagonal cell to its drawings. |
| grid-run | board (owned) | Reserve the named prepared "Ghost Map tray" (2 rockets, 2 robots, 2 donuts, 3 outside objects; lineage shown), run the current My Hatch, judge. A live grid of scored rows; unclear rows counted outside it. Open every nonzero off-diagonal cell and explain one pattern. If nothing is off the diagonal, open a diagonal cell and choose the sample-size limit. `grid-read` note. |
| paper-grid | unplugged | Nine result cards on a paper grid. |
| crew-check | quiz | Q1-Q3 |
| make-sense | concepts | A report belongs to one version and one tray. A new version makes it history. The same total can hide changed items. |
| my-report | board (owned) | Choose repair (add prepared examples for the worst cell) or keep. If repaired: teach, rerun the same tray (a repair check, now familiar), then run the separately reserved fresh tray. Save a report for the current version with two watch-outs that the evidence supports. An earlier report stays as history. |
| report-fix | board (prepared) | A practice report mixes two versions and counts one rerun twice. Keep one version and one named run, remove the duplicate rows, rebuild the totals. Accepted on exact rows and denominator. `labs` `report-fix`. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | The current report: version, tray, two traced cells, watch-outs. |

**Printing or sharing the report is the portfolio feature, not this batch.**
L8 shows the report on screen and saves it.

## Crew and art

- Crew names as from L4 (Juno, Vik, Bo), Hatch with no mouth, cards only
  rockets, robots, donuts and named outside objects.
- Reused: `l7-ghost` (L7 slide 1: a mailbox on the belt, Hatch looking).
- New, about $1.05 (7 stills):
  - L7: role, mission (mailbox and three bins), recap;
  - L8: Drop Day eve, role, mission, recap (a report pinned up, no painted
    numbers: exact counts live in coded diagrams).
- Not reused:
  - `l7-always-answer`, `l7-ghost-hunter`: Hatch drawn with a mouth; the second
    child is not in the crew.
  - `l8-map-eve`: a painted grid with digits.

## What this batch changes elsewhere

- `trainer-playtest`: L7/L8 leave the legacy bench, so the wall-read,
  repair-not-purge and before/after plays lose their steps. Each is asserted
  absent, the same rule used for retired gates.
- Legacy L9 keeps running. Its Ghost Map reads legacy L7/L8 data; see
  `BACKLOG.md`.

## L9 Drop Day (`blip-l9-drop-day`), 9 steps: the Module 7 capstone

The question: can I show what my model does and explain its limits? No new AI
idea is introduced.

The artefact is **My Exhibit**, a `notes` record of kind `exhibit`:
- the current My Hatch version;
- its current report (the L8 report if the version has not changed since, or a
  new one made here);
- the visitor test run;
- the keep-or-change decision;
- one observation: a real visitor's comment, or an explicitly labelled solo
  check;
- one explanation of a limit backed by the report.

It is shown on the board and in the recap. A portfolio entry, print and share
link are the platform portfolio feature (`BACKLOG.md`).

| Step | Kind | Mechanism |
|---|---|---|
| paper-pitch | unplugged | With a partner: show one drawing, explain one test, state one limit. Solo: an empty chair and three cue cards. |
| look-closely | concepts | Collection → version → report. A short honest demo. "We have not tested that." |
| visitor-test | board (owned) | A visitor (a partner pseudonym) names, then draws, one rocket, one robot and one donut. The drawings are sealed as TEST drawings, never taught. The child predicts, then runs and judges. Solo: the labelled prepared visitor-practice set (`hatch-l9-visitors`), named as practice. |
| crew-check | quiz | Q1-Q3 |
| stale-exhibit | board (prepared) | A practice exhibit shows version 3 with version 2's report. The child spots the mismatch, runs version 3 on the report's named tray, and replaces the stale report. `labs` `stale-exhibit`. |
| make-sense | concepts | A visitor result is evidence, not retraining. Teach and rerun before changing claims. A no-change decision is as valid as a repair. |
| my-exhibit | board (owned) | Shows the version and its current report. If no report fits the current version, run the separately reserved exhibit check tray (`hatch-l9-check`) and pick two watch-outs. Decide: keep, or change. A change adds two prepared examples for the class the visitor's miss belongs to, teaches, reruns the visitor drawings (a repair check) and the exhibit tray (fresh), and makes the report on the fresh run. Then the observation (visitor comment or labelled solo) and the explanation. Saves the `exhibit` note. Done requires a current exhibit, not a perfect score. |
| big-check | quiz | Q4-Q8 |
| what-we-learned | recap | The exhibit, the Eye badge earned, and the Voice socket as the next module's invitation (a different machine). |

**Legacy L9 code.** `GhostMapModal` and the legacy bench no longer have a live
step. They stay in the code until a cleanup task removes them; `trainer-playtest`
asserts every legacy gate absent.
