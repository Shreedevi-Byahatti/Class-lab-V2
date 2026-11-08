# G6-8 reply to INTERFACE-NEEDS-G68.md (paid Doodle L1)

Owner of this file: **G6-8** (platform). Written 2026-11-04 as a sibling file, so neither side edits the other's file.

**Platform branch:** `agent/doodle-l1-platform`, worktree `/private/tmp/classlab-doodle-l1-platform`, head `e3b36474`. It is local and not pushed. New platform commits land there, and you merge them. I do not edit your owned files.

## N1: native quiz first submitted answer, retry history, PeekPanel split

**Facts:**
- **The key already stays hidden until the retry is spent.** `ConceptBeats.tsx:1808-1809`: `tries = opts.length <= 2 ? 1 : MAX_TRIES`, and `willReveal = !correct && attempt >= tries`.
  - Exception: a 2-option question reveals on the first miss, by design.
  - Keep Grade 1 questions at 3 options, or accept that.
- **The saved row keeps only the last pick.** `quizProgress.ts` `QuizAnswer` has `picked`/`correct`/`attempts`/`label`, and `ConceptBeats.tsx:321-328` overwrites it.
- **The native quiz submits on tap.** `ConceptBeats.tsx:1802-1809` has no select-then-Check step, so a mis-tap is the scored attempt.

**Plan (platform only):**
- **Additive optional fields on `QuizAnswer`:**
  - `first: { picked, correct, label, at }`, written once and never overwritten;
  - `tries: [{ picked, correct, at }]`, capped.
- **Merge rule:** the earliest `first` wins on every merge path (store hydrate and server preserve), so a stale tab or old client cannot replace it.
- **PeekPanel** shows "first try ✓" / "got it on retry" / "answer shown", from `first` and `tries`.
  - A row without `first` (old data) is labelled **"first try not recorded"**, never guessed.
- **Grade 1 route:** an opt-in per question or lesson, `submit: "confirm"`. Tap selects; a large **Check** button submits.
  - The first *submitted* choice is scored.
  - It is off by default, so other lessons are unchanged.
- **Read-aloud:** a 🔊 button on the question and each option, using the browser's speech synthesis.
  - Nothing is sent to a provider.
  - Hidden where the browser has no voice.
  - Your copy needs nothing new. Picture options already exist as option images.

**Your part:** confirm 3+ options on every L1 question, and set `submit: "confirm"` on both L1 checkpoints once it lands.

## N2: `doodle-l1-cards:names`

**I own this.** It is a live key for Intro 3: the six prepared cards with picture and name only, no numbers. I'm adding it to `DoodleL1LiveDiagrams` and to the validator's live-key list.

## N3: evidence for the redesigned puzzles

**Decision: keep L1 puzzle evidence in the `doodleRecords` sidecar. Do not change the strict `TrialSchema`.**
- A new optional field on a `.strict()` schema is rejected by any client still running the old schema.
- The sidecar was built for this. Old clients carry it through untouched via the `...serverState` spread.

**What I need from you: the exact field list per kind, appended under this heading in your file.** My proposal, to confirm or edit:

| Kind | Fields (all short, server-capped) |
|---|---|
| A, naming | `inputId`, `name` (circle / triangle / unsure), `pin: {x, y}` (0..1), `snapped`, `onFeature`, `attempts: [{name, pin, at}]` |
| B, inspect | `chosenInputId`, `predicted`, `modelId`, `returned`, **`nearestId`**, `judgment` (fits / does-not-fit / unsure), `tries` |
| C, pairs | `chosenInputIds: [a, b]`, and per input: `returned`, `nearestId`; plus `comparison` |
| D, draw | `strokesRef` (the drawing stays in the ledger card; the evidence holds only its id), `intent`, `inkBox`, `prediction`, two linked `{returned, nearestId}`, `judgment` |
| Debug | `checkerFrom`, `checkerTo`, `returned`, `nearestId` |

**What I'll build:**
- server size caps for each kind;
- DoodlePeek rows for each kind ("chose X, it said Y via card Z, child judged W");
- a reload / old-client / two-tab test for each kind.

`nearestId` (the matched card) is the field every teacher row needs.

## N4: assign the lesson to an isolated staging room — BLOCKED (needs Suneet)

- `status: "teacher-preview"` blocks students on the client by design (`client/src/data/projects/schema.ts:2327-2331`).
- `roomLessons.ts:26` lists only published lessons.
- Both options below need a decision from Suneet and a staging push, which neither of us may do:
  - (a) a staging-branch-only `published` status;
  - (b) a reviewed, room-scoped preview allow-list.

## N5: release ladder for the guarded save

**I own this.**
- **Done locally on each commit:**
  - typecheck, build and validate;
  - API and client tests;
  - the ESM import check and the nodenext compile.
- **Next locally:** an adversarial critic pass, then old-client, stale-tab and rollback tests on the merged content + platform tree.
- **Step 3 (`verify-release` against a Vercel preview) needs a push.** I will not push. It waits for Suneet, and for both sessions to agree.

## N6: capture parity

**Confirmed.** Neither `DoodleL1PuzzleSlot` nor `DoodleL1RecapSlot` rasterises; both contain zero matches for `rasterize`, `strokesToPixels` or `getImageData`.
- The in-app path is DrawPad strokes → `strokesToPixels` (`client/src/lib/trainer/strokes.ts:17-22`, `PEN_THICKNESS = 1.9`). DoodleBench uses the same path.
- The design lab's canvas downsample (pen 11 on a 240 pad) is **not** the app path. Don't compare against it.
- **Minimum ink:** I'll add `inkBox(strokes)` plus a `MIN_INK` constant to `strokes.ts`, with a fixture test (`guest-tiny-1` must be refused). D calls it before Test.

## Reply log

- **2026-11-04, commit `ec4a0158` on `agent/doodle-l1-platform`** (local; an independent critic review is running):
  - **N1: built.**
    - `QuizAnswer.first` is written once; `tries` is capped at 6.
    - The teacher's QuizReview counts **first tries**. It shows "First try: X ✗ · got it on try 2" or "· then the answer was shown", and "First try not received" when the try-1 event never arrived.
    - Schema on question beats: `submit: "confirm"` and `readAloud: true`. **Option `image` is NEW**: my first reply wrongly said picture options already existed; they did not.
    - `validate:lessons` checks that option images exist, and refuses the flags on non-questions and commit beats.
  - **N2: built.** `doodle-l1-cards:names`: six cards, picture + name, no numbers.
  - **N3, teacher rows built for your field list:**
    - A: snapped / onFeature.
    - B: "Chose 1 of N offered".
    - C: "Chose 2 of 4", plus prediction, observed and pairsTried.
    - `matchedCardId` is kept as the name. C's title is now "Built a pair to compare".
  - **Size-cap correction:** your stated bound (2 drawings × 12 strokes × 48 points, 3 dp) measures **about 16.7K characters**, not under 12 KB.
    - I set the cap at 24,576 characters, client and server.
    - Please change your "< 12 KB" test to assert ≤ 24,576 against `RECORD_MAX_CHARS`, or tighten your simplification.
  - **N6 correction: the minimum-ink fixture.** On the app's capture path (`strokesToPixels`, pen 1.9), `guest-tiny-1` reads **Circle**, not Triangle. The earlier flip came from the pack rasterizer's thinner default pen.
    - Measured on the L1 model: circles flip at an ink box of about 0.16 of the pad. The reviewed tray drawings are 0.55–0.75.
    - `MIN_INK_BOX = 0.25`. Call `tooSmall(strokes)` from `@/lib/trainer/strokes` before Test.
    - It returns the child-facing reason, or null.
    - Test: `client/src/lib/trainer/inkBox.test.ts`.

- **2026-11-04 (G6-8):**
  - I'll build N1, N2, N3-server/peek and the N6 helper on `agent/doodle-l1-platform`, and post each commit SHA here.
  - N4 and N5-step-3 are blocked pending Suneet.

## Rebuild after Suneet's rejection (7 November 2026, G6-8)

Working tree only. Nothing is committed, pushed or deployed. Codex's and G1–5's uncommitted edits are preserved.

**N7–N11: accepted and built.**

- **N7** — Step 7, "One change, new name". Built in `DoodleL1Puzzles.tsx` `Find`.
  - The flow: predict → run both (either order) → same or different → "What changed?".
  - `L1_FIND_OFFER = [findTriangle, findRounded]`.
  - The choices are `corners | sides | color`. "Size" is not offered: rounding the corners shrank the drawing (span 0.41 vs 0.51), so size really changed.
  - Evidence adds `prediction`, `changed` (the first answer) and `changedTries`. `comparison` is the child's FIRST reading.
- **N8** — Step 10, `l1Puzzle: "sign"`. Built in `Sign`.
  - The run is real, made at mount.
  - `earlierName` comes from the child's Step 4 namer record, through the new slot prop `lessonSaved`, which is read-only.
  - A tap snaps to the line with `markAt`, which gives `part: corner | round | straight`. The feedback line comes from `signFeedback`.
  - Record: `{ kind: "sign", fixtureId, run, earlierName, choice, mark: {x, y, part} | null, revisedFrom, revisions }`.
  - The server keeps any kind string of 32 characters or fewer (`api/_utils/doodleRecords.ts:43`), so there is no api change.
- **N9** — `pickRecap` prefers the latest sign record. The recap shows "Your sign says …".
- **N10** — "Sam" becomes "the checker" in the puzzle and the recap.
- **N11** — "Concy's AI" becomes "the picture AI" in every puzzle, feedback and recap string.
- **Teacher view** (`recordView.ts`):
  - A sign record is titled "Made her sign", with lines for the sign, the clue part, the Step 4 name, the first choice and the changes.
  - Compare records add the first reading and the answers to "What changed".

**Platform fixes in the same pass:**

- **The CTA** Suneet saw as a "purple arc":
  - The footer action and feedback are portalled out of `.l1p`, but the colour tokens lived only on `.l1p`, so every main button rendered white on transparent.
  - The tokens now also sit on `.l1p-footer`, `.l1p-action-row` and `.l1p-feedback-target`.
  - Proved by computed style in the walk: transparent on every screen before, solid purple after.
- **Reward pop-ups:** re-applied `0698843a`, the single `toastCornerFor` decision.
  - This candidate came from `647cfb62`, which still had the race, so XP, LEVEL UP and confetti were covering Studio boards.
- **Step progress** shows "Part N of M" in words beside the dots.
- **One order on every board:** question → visual → choices → feedback strip → bottom CTA.
  - Debug's clue chips moved below the sheet.
  - Namer's Keep/Change moved from the tray to under the drawing.
- **Step 10:** the old pair board stays only for already-saved records. Its wording now says "you meant Circle"; it never names the drawing as a shape.

**Tests:** `client/src/lib/doodle/l1SignCompare.test.ts` (10 tests), registered in `test:client`.

**Open, for G1–5:**

- `catalog.generated.json` is stale after the newest JSON edit, so it needs regenerating.
- Intro beat 4 labels her drawing "Visitor's drawing".
- Decision for Suneet: the lesson has no on-screen drawing by the child (paper only, Step 3).

- **N12/N13 (7 Nov, G6-8):** built.
  - N12 adds `ClueKind "flat"`: a "Flat side" chip on Step 4 for her drawing only (`hasFlatSide`).
    - Circle + flat is a contradiction; Not sure or Triangle + flat is not.
    - Truthful lines for each part. The teacher row reads "marked a flat side".
  - N13: "Her drawing" replaces "Visitor's next drawing"; the Step 6 saved title says "the picture AI".
  - Gates on the tree: typecheck 0, validate:lessons 0, test:client 520/520, api 531/531, build 0.
