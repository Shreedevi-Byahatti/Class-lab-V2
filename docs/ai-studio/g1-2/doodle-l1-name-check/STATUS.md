# Paid Doodle Lesson 1 (`doodle-l1-name-check`): content status

Owner: G1–5 (lesson content). 4 November 2026. Branch `agent/doodle-l1-content`, local only: nothing pushed, nothing deployed. Status stays `teacher-preview`.

**Integrated code SHA:** `c4e9118d` = content `744a511d` + platform `d9bed92a` (includes G6-8's critic fixes in `f92dd3c0`). The commit that adds this file only adds documentation.

## What changed in this pass (manuscript 19, rubric 22, reviews R1–R5)

| Area | Change | Closes |
|---|---|---|
| Clue marks (A, B, Debug, D) | A tap **snaps** to the line. A corner mark snaps to a real corner (`snapClue`, `cornersOf`). The feedback line states what is really there, e.g. "That part is a straight side…" or "Tap on the line of the drawing." A wrong-kind mark is only accepted on the second try. `snapped` and `onFeature` are saved. | R1, design-lab P0-3, rubric "feedback follows the child" |
| Screen order | Every puzzle screen: title → choices → drawing → **one** feedback slot (fixed height) → actions. | R3 |
| Her drawing | `l1n-her-drawing` is a real pack fixture: a rounded box like the Intro 2/4 art. It is Puzzle A's third picture ("This is her drawing. What would you call it?") and one of Puzzle C's choices. Pinned: Circle via card 2. | R5, design-lab finding 6 (story object identity) |
| Puzzle B | The child **chooses** one of two visitors' drawings. Pinned results: the triangle gets Triangle via card 4, the circle gets Circle via card 1. Saves `offeredIds`. | Evidence map row 6 |
| Puzzle C | Rebuilt as **Find the Triangle**. The child picks which of three drawings to run (rounded-corner triangle, pointy triangle, her drawing) and checks each name, two tries. Real results: pointy → Triangle via card 4; rounded → Circle via card 2; hers → Circle via card 2. Nothing is scripted. | Evidence map gate 1 (fixed two-run tap loop), "consequential child action" |
| Learn 5 | Asks for a **name**, not a card number (manuscript 19). Its reveal names the card and the name, and replaces the instruction. | Manuscript 19 L1, R3 of rubric review |
| All reveals | `replacesText: true` (platform `e2beecc8`). | Rubric R3 (stale pre-reveal line) |
| Debug | Keeping Sam's error gets a look-again naming the clue. The child may still keep it. | Design-lab finding 4 |
| Puzzle D | Uses the app's `tooSmall` (MIN_INK_BOX) before both drawings. Drawings are compacted to ≤12×48 points. The record is pinned under `RECORD_MAX_CHARS` on a worst-case scribble. | Evidence map gate 5, N6 |
| Quizzes | All 8 questions have `submit:"confirm"` and `readAloud`. 3 options each, pinned. | N1 (with G6-8's first-try record) |
| Teacher rows | `noteLine` uses the child's card numbers ("card 4", as on the board), not "Triangle card 1". | Teacher/child mismatch found in this pass |
| Builder | `scripts/doodle-l1-name-check-build.mjs` is now in the repo and regenerates the JSON byte-for-byte. | Reproducibility |

## Gates on `c4e9118d` (run 4 Nov 2026, output in this session)

- `pnpm typecheck` → exit 0
- `pnpm build` → exit 0
- `pnpm validate:lessons` → exit 0; "OK — all 72 project(s) valid"; "copy truth: 8 model claims match the real prepared model; no undeclared claims"; "checked 20 diagrams". The truth gate rejected a 2-mutant copy (wrong card, wrong name) with 4 problems.
- `pnpm test:client` → 504/504 pass, including `l1PaidFixtures.test.ts` (23 tests)
- `pnpm -F @class-lab/api test` → 531/531 pass
- `node scripts/check-api-esm-imports.mjs` → ✓
- nodenext compile → exit 0

## Offline play (client only on :5241, every non-same-origin request and every `/api/` request aborted; nothing on :3001)

`scripts/doodle-l1-name-check-walk.mjs` played every step, reveal and puzzle, deliberately including wrong paths:
- A: contradiction, corner on a circle, empty-middle tap, corner on a straight side, Not sure + no clue
- B: a wrong check, then changed
- C: rounded first, then a wrong check on the pointy triangle
- Debug: keeping Sam's error
- D: tiny first drawing, too-small second drawing
- both quizzes: a wrong answer first, then the right one, through Check

It also reloaded at the end.

- **Content tip `744a511d` (before the final merge), all 3 sizes** (1440×900, 1194×834, 1280×800): 96 shots each, reached Finish and reloaded, **0 page errors**. Blocked requests were only `/api/state`, `/api/library` and `/api/auth/whoami`. Every feedback line the walk recorded matches what was tapped (report.json `feedback`).
- **Settled-screenshot run (SETTLE=1):** complete at 1440×900 and 1194×834 (96 each). I stopped it at 1280×800 shot 12 because of time, not because it was stuck: each shot waits 2.6 s.
- **Integrated `c4e9118d`:** see the reply log below.

**What this does NOT prove:**
- server save;
- the teacher's view of the records;
- a second device;
- the real staging room path.

These need N4/N5 (below).

## Remaining gaps / blockers

1. **Staging assignability (N4).** A teacher-preview lesson is blocked for students (`schema.ts:2327-2331`), and `roomLessons.ts:26` lists published lessons only. The unreferenced preview needs Suneet/Codex's isolated candidate path. This is a release blocker for the child↔teacher reconciliation play, not for the build.
2. **Guarded save release ladder (N5).** `verify-release` against the deployed preview has not been run. It needs the push that Suneet is doing. G6-8 owns this.
3. **Platform overlays (rubric R1), G6-8:** XP / level-up / badge toasts and confetti still cover the rail and parts of slides during holds (screens 012, 031, 040 at 1194×834). On the checkpoint, the wrong-answer feedback bar overlaps the bottom of the Check button at 1194×834 (screen 048).
4. **Names-only cards for Intro 3 (N2).** `doodle-l1-cards:names` exists on the platform, but **Intro 3 still uses `doodle-l1-cards`** (numbered). This is a one-line builder change, held until G6-8 confirms how the key renders.
5. **R4 visual polish.** Puzzle screens have empty space below the board at 834 px height. Not a P0/P1.
6. **R2 (Not sure on a clear drawing):** there is no "look again" label. The clue stage reads "What makes it hard? Mark a clue." The prototype's suggested gentle extra line is not added.
7. **Paper-steps diagram, step 3:** still shows a label, not a hand pointing to the clue (my file, review-2 non-blocker).
8. ~~Drawing 3 = "her drawing"~~ **Decided 2026-11-04 (Suneet): keep "her drawing" as Be the namer's third picture.** It carries the same girl and story object into the activity.

## Reply log

- 2026-11-04 (G1–5): integrated SHA `c4e9118d`, gates as above.
- 2026-11-04 (G1–5): offline walk of the integrated `c4e9118d` code at 1440×900, 1194×834 and 1280×800.
  - 96 shots each; reached Finish, then reloaded. **0 page errors.**
  - Blocked requests: only `/api/state/doodle-l1-name-check`, `/api/library` and `/api/auth/whoami`.

---

## 7 November 2026: rebuild after Suneet's rejection (G1–5 content)

The 4 November candidate (`bbe51c4b` lineage) was **rejected** (artifact 28). Everything above this line is history. The checkout is now `/private/tmp/classlab-doodle-l1-staging-candidate` (HEAD `80f58547`, uncommitted, shared with G6-8; nothing committed, pushed or deployed). The plan, beat by beat, is in `MANUSCRIPT-REBUILD-2026-11-07.md`.

**What changed (content):**
- **One story thread:** her rounded-box drawing (the one in the art).
  - Intro: the real AI guesses Circle (card 2).
  - Step 4: the child names it as a person.
  - Learn 5: why the most alike card is not the same as the right name.
  - Step 10: "Make her sign".
  - Recap: the child's own sign.
- Two worked Learn steps, distinct from the puzzles: a person's rule against the AI's named cards, then "why a person checks".
- The Unplugged step is the teacher and one child on video, switching the AI and checker jobs.
- C is "One change, new name"; Step 10's puzzle is `sign` (G6-8 built both boards).
- Checkpoint 2 Q4 is a transfer question: a star, which no card is like.
- The recap has three slides.
- Task ids are unchanged; 50 minutes.
- **Nine new or changed diagrams**, all from real runs.
- **The builder is reconciled and is the source of the JSON again.** It no longer regenerates a stale lesson.
- The truth gate now also catches "AI chose X" and "gets X", and pins 11 claims. A planted mutant was caught.
- Codex's `captionPlacement:"above"` was not in the schema. Story art now uses the standard stack slide: text above, image `object-contain`.

**Gates on the shared tree (my run):**
- typecheck 0, build 0;
- validate:lessons 0 (72 valid, truth 11, 24 diagrams);
- test:client 519/519, api 531/531;
- ESM ✓, nodenext 0.

**Offline play:** client on :5187 with a dead API (39999) and dead Supabase; Playwright aborts /api and every non-local request.
- `scripts/doodle-l1-name-check-walk.mjs` at 1440×900, 1194×834 and 1280×800: 107 screens each, all 12 steps, all wrong, unsure and retry branches, both quizzes (a wrong answer first), Finish, then reload. 0 page errors.
- Evidence: `/private/tmp/classlab-doodle-l1-walk-2026-11-07/` (PNGs, `report.json` with every feedback line, and the diffs).
- **The walk caught one real defect of mine:** the recap's last picture showed "Picture missing" because there was no `.webp` twin. Fixed, and pinned by a test that fails without the twin.

**Open:**
- N12/N13 (G6-8) are DONE and played: Step 4 offers "Flat side" on her drawing ("Yes, that side is flat. Circles have no flat sides."); the boards say "Her drawing" and "the picture AI". Re-walked at 3 sizes: 107 screens each, 0 errors.
- Suneet's call: nobody draws on screen (paper only, in Step 3).
- Intro 3 art: the tablecloth runs off the bottom of the painting itself. Nothing in the lesson is cut.
- Not proven: server save, the teacher's view, a second device, the staging room path (N4/N5).
- Suneet's acceptance.

## 8 November 2026: Suneet rejected the opening (supersedes "ready for review")

He stopped after two slides: no Learn/Studio distinction, no learning, story art not full bleed with a bottom caption as in production. The green walk was mechanics only. Root cause and the revised opening: `OPENING-PROPOSAL-2026-11-08.md`. No JSON, art or code has changed since; awaiting review and G6-8 on the Step 4 board and Studio look.

## 9 November 2026: opening rebuilt (content side), in the new worktree

**Where:** `/Users/suneetjagdev/class-lab-doodle-l1`, branch `agent/doodle-l1-rebuild` (local only). The `/tmp` candidate was wiped overnight; see G6-8's recovery notes. Suneet's acceptance of the opening and the Step 6 cut was relayed by G6-8.

**Content changes (builder → JSON; proposal §5 and §10):**
- Step 1 is 3 story beats in production's treatment (`type: "story"`, `activityLayout`, bottom caption). No AI answer in the Intro.
- Step 2 "How the AI picks a name" (5 beats): the rule; six named cards; the worked example (guest triangle, card 5, Triangle); two ways, same name; the child's turn (round drawing, card 2, Circle). The reveals say "Show the card".
- Step 4 "You and the picture AI" (id `be-the-namer`), 7 minutes: name and clue, then run, then compare. Its teacher note pins the three real results (card 2, card 5, card 2).
- Step 5 lost its find-the-card slide (the child does that in Step 4).
- `inspect-one-guess` is cut. "predict-then-run" is now introduced by `compare-two-guesses`. 11 steps, 48 minutes.
- The recap's closing picture is a story beat too.

**Two changes from the accepted text, both forced by existing rules:**
1. Learn 2.3 and 2.5 ask "a Circle card or a Triangle card?", not the exact card. The three closest cards are nearly a tie (manuscript 19). The reveal still names the exact card.
2. The step title "How the picture AI picks a name" was 31 characters, over the rail limit of 23. It is now "How the AI picks a name".

**Also restored:** `projects/index.json` lost its `doodle-l1-name-check` entry in the wipe. It was compared with the 7 November build's list: that entry is the only difference.

**Gates (9 November):**
- `validate:lessons`: exit 0. 72 projects valid; truth: 10 claims; 24 diagrams. The truth check now reads "Card 5" case-insensitively, proven by a broken copy that fails.
- client typecheck: 0 errors.
- `test:client`: 511 of 515 pass. All 4 failures come from the wipe:
  - 3 catalog/room tests: Codex's later `catalog.test` is lost;
  - `recordsStudentPath`: imports the unrestored `api/_utils/doodleRecords.ts`.

**Next (G6-8):** the Step 4 run phase, the booth and machine bar, the "Show the card" pill, the walk at 3 sizes, the caption measure.
**Not done:** no play-through of the new opening yet; nothing is committed by me, pushed or deployed.
