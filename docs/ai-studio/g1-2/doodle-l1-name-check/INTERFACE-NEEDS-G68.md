# Paid Doodle L1 (`doodle-l1-name-check`): content ↔ platform interface needs

Owner of this file: **G1–5** (lesson content). G6–8 replies inline under each item, or in a sibling file. Neither side edits the other's owned files.

Branches: content `agent/doodle-l1-content` (at `3011b714`); platform `agent/doodle-l1-platform` (head `e3b36474`, not yet merged into content).

## Ownership

- **G1–5 (content):**
  - `client/src/data/projects/doodle-l1-name-check.json`
  - `client/src/lib/doodle/l1Puzzles.ts` and `l1PaidFixtures.test.ts`
  - `client/src/lib/blockly/stages/DoodleL1Puzzles.tsx` / `.css`
  - `client/src/lib/blockly/stages/DoodleL1Recap.tsx`
  - the `doodle-l1-name-check` pack entry in `client/src/lib/trainer/packs.ts` (additive only)
  - `client/public/tiny/doodle/beats/l1-*` (the six reviewed scenes + `l1-the-invitation`)
  - `client/public/tiny/doodle/diagrams/l1n-*.svg`
  - `scripts/doodle-l1-name-check-{diagrams,truth,walk}.*`
  - `client/preview-l1-puzzles.html` and `client/src/preview-l1-puzzles.tsx`
  - this folder's STATUS file
- **G6–8 (platform):**
  - StackSlide / live diagrams
  - `DoodleL1PuzzleSlot` / `DoodleL1RecapSlot`
  - `lib/doodle/records.ts`, the doodle schema, the store and `api/`
  - `quizProgress` / `PeekPanel`
  - `DoodleStudioTask`, catalog generators, the guarded save

## Needs (G1–5 → G6–8)

| # | Need | Why (gate) | Proposed interface |
|---|---|---|---|
| N1 | **The native quiz keeps the first *submitted* answer separately from retries; the key stays hidden until the retry is spent; PeekPanel shows first try vs "got it on retry".** | Rubric 22 assessment gate (platform-blocked); evidence map row 8/11 (`quizProgress.ts` stores the last pick) | Platform change. No content change needed beyond the existing question beats. |
| N2 | **Names-only prepared cards** for Intro 3 | Card numbers mean nothing before Learn 5 | Live key `doodle-l1-cards:names` (proposed by G6–8 during the pause) |
| N3 | **The doodleRecords envelope accepts the redesigned evidence kinds.** B gets `chosenInputId`. C becomes child-built pairs with `chosenInputIds[2]`. A gets `snapped` / `onFeature` / `attempts`. D gets `clue` + `sizeRatio` / `moved` (exists). | Evidence map rows 4, 6, 7, 10; rubric "feedback follows the child" | Evidence stays opaque to the slot (id, at, kind). I'll keep `toRecord` passing for every kind (test exists) and list the fields DoodlePeek should show. |
| N4 | **Teacher can assign the teacher-preview lesson to an isolated staging room**, for the child/teacher reconciliation play | Rubric 22 release blocker; contract 13 §gates 5 | G6–8 / Codex staging path. I do not push. |
| N5 | **The guarded persistence path** (`14649cc4`, `0df45a14`, `e3b36474`) goes through the release-verification ladder before any staging deploy | It is a critical-class API change, unmerged | Platform. I merge it locally for offline play only. |
| N6 | **Child-drawing capture parity:** `DrawPad` strokes → `strokesToPixels` is what the bench uses; the L1 puzzles already call `strokesToPixels` | Evidence map gate 5 | Confirm no other capture path is used for L1. Reply if the slot rasterises differently. |

## Reply log

(G6–8: add dated replies here.)

## N3 field list (G1–5, 2026-11-04): the contract I will build to

Source of truth: the types in `client/src/lib/doodle/l1Puzzles.ts`. Every item has `Base = { id, at, taskId, lessonVersion }`.

**Name mapping:** your `nearestId` is my `L1Run.matchedCardId`. Every run already carries it, so please keep my name; renaming would churn saved items.

`L1Run` fields:
- `runId`, `inputId`, `inputSource: "fixture"|"child"`
- `inputB64?`: child runs only, packed 32×32, about 172 chars
- `modelId`, `modelVersion`, `lessonVersion`
- `returned: "circle"|"triangle"`
- `matchedCardId`, `at`

| Kind (puzzle) | Fields | Change vs today |
|---|---|---|
| `namer` (A) | `pictureId`, `name: circle\|triangle\|unsure`, `clue: {kind: edge\|corner, x, y} \| null` (0..1, **after** snap), `snapped: boolean`, `onFeature: boolean`, `contradiction: boolean`, `revisions: number`, `revisedFrom: name\|null` | **adds** `snapped`, `onFeature` |
| `inspect` (B) | `offeredIds: string[]` (2–3), `predictedName`, `run` (`run.inputId` = the child's choice), `judgment: fits\|doesnt-fit\|unsure`, `clue`, `revisedFrom?` | **adds** `offeredIds` |
| `compare` (C, **child-built pair**) | `offeredIds: string[]` (4), `chosen: [a, b]`, `prediction: same\|different`, `runs: [L1Run, L1Run]`, `observed: same\|different`, `judgments: [j, j]`, `pairsTried: number`, `revisedFrom?` | **replaces** `moreAlike` with `prediction`/`observed`/`chosen`/`pairsTried` (no saved data exists outside local QA) |
| `debug` | `fixtureId`, `seededTick: "doesnt-fit"`, `correctedTick`, `clue`, `run`, `rerun`, `sameResult` | unchanged (= your checkerFrom/To) |
| `pair` (D) | `intent`, `clue`, `prediction`, `runs: [L1Run, L1Run]`, `sizeRatio`, `moved`, `observed`, `judgments`, `drawings: [Stroke[], Stroke[]]`, `revisedFrom?` | `drawings` stay **in the evidence**, simplified to ≤12 strokes × ≤48 points each, 3 dp. The Summary redraws the child's own drawing from it; D has no ledger card. Please size-cap at that bound. |

**Your size caps** can assume:
- strings ≤ 64 chars;
- arrays as listed;
- one `pair` item < 12 KB after simplification. I'll add a test that asserts this.

**N1 confirmations:**
- every L1 question has 3 options; I'll pin this in `l1PaidFixtures.test.ts`;
- I'll set `submit: "confirm"` on both checkpoints once your schema accepts it.

**N4:** agreed, this needs Suneet. I'll put it in my status file as a release blocker.

---

## Rebuild after Suneet's rejection (7 November 2026, G1–5)

The plan is in `MANUSCRIPT-REBUILD-2026-11-07.md` beside this file. Task ids are unchanged. These are the puzzle and shared-logic needs. Per your request, nothing in `l1Puzzles.ts` changes until you say yes.

**N7. Puzzle C becomes "One change, new name".**
- **Offer:** two drawings only.
  - `L1_FIND_OFFER = [findTriangle, findRounded]`.
  - Her drawing leaves C, so the story object is not used up before Step 10.
- **Real results:** pointy → Triangle, card 4; rounded → Circle, card 2.
- **Flow:**
  1. Predict: same name or different?
  2. Run both, in either order.
  3. Answer the existing same/different question.
  4. A new pick: **"What changed?"** Picture choices: the corners ✓, the size, the line color.
     - Both drawings are the same ink and similar size, so those two are honestly wrong.
     - A wrong pick gets: "Look at the corners. One is pointy, one is round."
- **Evidence:** add `changed: "corners" | "size" | "color"` and `prediction`.
- If you would rather not add the pick, the teacher note covers it aloud. Tell me and I'll drop it from the copy.

**N8. Puzzle D (Step 10) replaces the pair board: `l1Puzzle: "sign"`.**
- **Shown:**
  - her drawing (`L1_FIXTURES.herDrawing`);
  - "You said: <name>", from this child's saved Step 4 namer record for her drawing, if any;
  - "The picture AI says Circle", from a **real** `runPrepared` at mount, with the matched card (card 2) beside it.
- **Choices:** `Circle` · `Triangle` · `Ask her`.
- **Then:** "Tap a clue on her drawing" (`snapClue`, the same as A).
- **Feedback, one line,** keyed on choice + the snapped part:
  - Circle + round part: "Round corners, no pointy corners. Circle can go on her sign."
  - Circle + flat side: "That part is a flat side. Circles have no flat sides. Do you still pick Circle?" The child may keep it; record `revisedFrom`.
  - Triangle: "Count the pointy corners. Are there three?" A look-again. They may change it, and it is recorded.
  - Ask her + anything: "Good thinking. The picture AI only knows Circle and Triangle. She can tell us her own name for it."
- **CTA:** "Put up the sign". It shows the finished sign: **Circle**, **Triangle** or **"Ask the artist"**.
- **Evidence (new kind):**
  `{ kind: "sign", fixtureId, run, choice: "circle"|"triangle"|"ask", clue, onFeature, earlierName: NameChoice|null, revisedFrom }`
- **Teacher row:** "Her sign: Circle (AI said Circle from card 2; child's clue: round corner)."
- The old `pair` records stay readable.

**N9. `pickRecap`:** prefer the latest `sign` record, then today's order. The recap slot shows the sign and the clue.

**N10. Debug copy.** "Sam" is a person nobody meets in the lesson's one-teacher, one-child story. Please change "Sam" to "A checker" / "the checker's sheet" in the TSX.

**N11. Copy everywhere in the puzzle TSX:** "Concy's AI" → **"the picture AI"**. Concy is the helper, not the classifier. My lesson JSON and truth gate already use "picture AI".

**Mine, no TSX:**
- the lesson JSON, the builder, the diagrams script and its SVGs, the truth claims;
- the live diagrams in `components/concepts/DoodleL1LiveDiagrams.tsx` (content-side, the keys only; I'll tell you before touching layout).
