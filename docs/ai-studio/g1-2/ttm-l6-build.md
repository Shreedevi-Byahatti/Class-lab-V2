# Teach the Machine Lesson 6: "Can an Example Mislead It?" (build contract)

Owner: the G1-5 session, 18 Nov 2026. Lessons 6–10 ship to production TOGETHER, so this lesson stays on branch `agent/ttm-l6` (and on staging for review) until L10 is ready.

**What this contract updates.** It replaces the Lesson 6 section of the 16 Nov plan (`class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/l6-screens/PLAN.md` §1) with three later decisions:
- **Round 7:** no scoreboard; right or wrong is a ✓ / ✗ on each card.
- **The yard as shipped in #178 and #179:** ask/put blocks, a smaller TV, Lesson 5's BEFORE/AFTER yards, the pocket in L4 only.
- **One growing program:** L6 extends the child's L3 program by ONE block.

**Content contract:** the learning deck `teach-the-machine-decks/lesson-06/project/slides/*.html`, slides plus teacher notes, and `DECK-UPDATE-2026-11-16.md` rounds 2–8.

## What it teaches (three ideas, deck `today` / `learned` wording)
1. Wobbly is OK. A wrong name is not.
2. It can't spot a wrong name. I can.
3. A wrong name fools only SOME drawings: the ones whose most alike example is the wrong one. Find it. Fix the name. Teach again.

**New words** (about two): wobbly, tally.

## The data: one prepared pack, proven by a test
- **The pack `doodle-l6-wrong-name`:** the practice picture AI (`doodle-l1-teacher`, the 6 examples shipped L3/L4 call "practice picture AI") plus ONE triangle named Circle: `vary(TRIANGLE, 66699, KID_HAND)`.
- **Three new triangles** to test: seeds 66046, 66147 and 66021, all `KID_HAND`.
  - Before the fix: exactly ONE flips (66147 says Circle; its most alike example is the wrong one, similarity 0.955 against 0.43–0.45).
  - After renaming that example to Triangle and Teaching again: none flip.
- **Source of these numbers:** the G6-8 search, commit c13eb85d (`scripts/m8l6-reach-search.mts`, `m8l6-reach-render.mts`). Picture: `~/Downloads/ttm-l6-art-review/l6-reach-candidates.png`.
- **Pin it** in `client/src/lib/doodle/m8l6Activities.test.ts` on the real engine (k = 1):
  - the before answers;
  - the after answers;
  - the flipped drawing's `nearestId` IS the wrong example, and the other two's are not;
  - a gap of at least 0.03.
- **Every child does the same acts on this practice pack** (deck `cover` note). L2/L5 refuse clearly wrong names, so a child's own AI has none. "Check your own examples" is a spoken one-minute aside.

## Steps (12 steps, about 50 min; Suneet: time is fine)
| # | id · type · min | Beats | Board / stage | teaches (≤12 words) |
|---|---|---|---|---|
| 1 | `mislead` · intro · 4 | story · Remember L5 ("Same drawings. Only its examples changed.") · Today we will learn (the 3 ideas) | none | none |
| 2 | `wobbly-or-wrong` · teach · 4 | Remember L2 (the dog named "cat", one line) · New word: wobbly (3 real wobbly circles) · puzzle | NEW `m8l6-which-wrong`: A wobbly circle named Circle vs B neat triangle named Circle; tap the one that teaches it wrong. Built from `m8l2-wrong-name`'s picture tiles (`DoodleM8L2Activities.tsx`). | Check the name, not the neatness. |
| 3 | `cant-spot` · teach · 3 | "It can't spot a wrong name. I can." · puzzle | NEW `m8l6-find-it`: the pack's 7 examples with name chips in a row; tap the one whose drawing and name don't agree. The look of `m8l4-why` (`DoodleM8L4Activities.tsx`). | A person finds a wrong name. The AI never does. |
| 4 | `which-flip` · practice · 6 | Remember L3 (most alike, one line) · Lab board | NEW Lab board `m8l6-predict-flip` (doodle `activity` mode, like shipped Lab boards): the 3 new triangles; the child locks a guess (tap the ones they think it will call Circle, or "None"); then the board runs all 3 on the pack's AI; each lands with its real answer and its most alike example lit; "You guessed 2. 1 flipped." | A wrong name flips some drawings, not all. |
| 5 | `be-the-ai` · unplugged · 4 | How to play · "It flips when the wrong example is its most alike one." (said after the run, not chanted) | On the call: the teacher holds up 3 example cards (one triangle named Circle) and a new drawing; children point at the most alike one and say its name. Paper only. | It flips when the wrong example is most alike. |
| 6 | `checkpoint-1` · checkpoint · 3 | Quiz time + 3 questions (deck `check-1`) | quiz | Wobbly is fine; a person finds the wrong name. |
| 7 | `count-it` · code · 5 | tally slide (deck `code-tally`, blocks as in BlockLab at 1×, like the shipped yard slides) | **Code, see below.** Before: 2 right, 1 wrong. | A tally counts right and wrong for us. |
| 8 | `fix-it` · practice · 6 | "Find it. Fix the name. Teach again." (deck `find-fix`, said AFTER doing it) | NEW Lab board `m8l6-fix-name`: the wrong example big; tap 🔺 Triangle to rename it (the drawing stays); press 📚 Teach again. The logic comes from `SneakyBoard` (`DoodleCheckTrays.tsx:37`: relabel in memory, Teach, run again), re-skinned to name words. No "tray" words. | Fix the name, keep the drawing, Teach again. |
| 9 | `count-again` · code · 4 | one line: "Same program. Run it again." | **Code, see below.** The child's own `count-it` program is carried in. After the fix: 3 right. | Same drawings, same program: now 3 of 3. |
| 10 | `still-flips` · debug · 4 | story ("Oh no! It still says Circle!") · puzzle | NEW `m8l6-what-went-wrong`: a classmate's fix that redrew the triangle neater but kept the name Circle. Tap what is still wrong: the name / the drawing / Teach. One case per screen. | Neat drawing, same wrong name: still fooled. |
| 11 | `final-check` · checkpoint · 4 | Quiz time + 5 questions (deck `check-2` + `check-2b`) | quiz. Q5 is an act: a picture of 3 tallied cards; tap how many are wrong. | One wrong name reaches only drawings most alike to it. |
| 12 | `you-did-it` · celebrate · 3 | celebrate (payoff: the child's own result, before 2 right → after 3 right) · big ideas · cliffhanger ("What about things it was never taught?", the star) | none | none |

All six anchors are present: intro, unplugged (5), debug (10), two checkpoints, celebrate. Every Lab board keeps the 15 Nov rule: Next stays locked until the board is finished on this visit.

## The code steps (`count-it`, `count-again`): the child's L3 program grows by one block
```
🟢 when green flag clicked
🔁 repeat 3 times
    🤖 ask the picture AI
    🧺 put it in its row
    📊 tally it ✓ or ✗          ← NEW (yard_tally)
```
- **The new block `yard_tally` "📊 tally it ✓ or ✗":** it marks the drawing that was just put with ✓ when the AI's answer is the drawing's TRUE name (all three are triangles, known from the pack), or ✗ when it isn't. Shape: statement, `await rt.yardTally(id)`, a new colour token.
- **No scoreboard** (round 7). The ✓ / ✗ marks on the cards ARE the tally. The win line, in the pill spot as shipped, says the count: `count-it` "2 right, 1 wrong." and `count-again` "3 right! Before the fix: 2."
- **Toolbox `yard-l6`:** ⚡ Start, 🔁 Loops, 🧺 Yard (ask, put), 📊 Tally.
  - `count-it` starts with the child's own L3 program if it is saved; otherwise the flag hat with repeat 3 { ask; put }, as L4 carries L3's.
  - `count-again` starts with the child's own `count-it` program.
- **Yard parts:** `laps`, plus the tally marks. No pocket, no Teach pill, no gate. Use the shipped yard (`YardStage.tsx`) as is, with one new part: the ✓/✗ mark that `yard_tally` stamps. The shipped L5 cards already carry ✓/✗; reuse that mark.
- **Data `source: "l6-wrong-name"`:** the 3 pack triangles in order. The AI is the pack's AI, or for `count-again` the fixed AI after the child's rename + Teach (read from the L6 ledger / board state the `fix-it` board saved).
  - If `count-again` opens without a fix on this device: show the pack AI fixed as the practice "after", and say so in the teacher record. Never block the child.

**Win checks** (the stage sees real runs; random clicks can't pass):
- **`count-it`** wins when one ▶ run:
  - asked and put all 3, each once, in order;
  - called 📊 once per drawing, after its put;
  - left marks equal to the engine's real answers (2 ✓, 1 ✗; pinned).
- **`count-again`** wins when:
  - the L6 ledger shows the wrong example renamed to triangle with its drawing unchanged;
  - a Teach happened after the rename;
  - a full ▶ run after that Teach gave 3 ✓.

**Bugs** (one hint, ringing its block as the shipped yard does; plus a red ring in the yard):

| Bug | Yard shows | Hint |
|---|---|---|
| 📊 below the repeat, not inside | 3 cards land, only the last has a mark | "3 drawings, 1 tally. Put 📊 inside 🔁 repeat." |
| 📊 before 🧺 put (or before ask) | no card to mark yet (TV ringed) | "Nothing to tally yet. Put 📊 under 🧺 put." |
| `repeat 2` | a card left in the tray | the shipped "One drawing is still in the tray. Change repeat to 3." |
| no 📊 at all | 3 cards, no marks | "No tally yet. Add 📊 tally it ✓ or ✗." |
| `count-again` ▶ before the fix | the same 2 right, 1 wrong | "Not fixed yet. Fix the name and press 📚 Teach in 🔧 Lab." |

Reuse every shipped yard rule: loose blocks, extra blocks, the honest win (no green rows, no splash), the win line kept on a first win, the hint clearing on edit, the record written at the win and never overwritten by a non-winning run.

## Teacher side (the L1–L5 bar)
- **Board records** (`lib/doodle/m8l6Notes.ts`, as m8l1..5Notes, with tests): every board saves what the child did. For the yard steps: the asks, the marks, and before vs after.
- **`railTeacherBrief`:** before-class, a NOW line per slide, WATCH; railTeacher.test rules (≤70 characters per note, short `teaches`, the note's minutes = the step's minutes).
- **Teacher keys** on every step with a right answer (the teacher-key skill): `solutionBlocks` on both code steps.
- **No grade-specific notes:** one check for every child, plus the reason.
- **Registration:** `usesStandardSizes` (lib/standardSizes.ts); `BLOCK_STAGES` already has yard.

## Story and art (APPROVED by Suneet, 18 Nov)
- **Final set:** `~/Downloads/ttm-l6-art-review/`. `still-circle.jpg` is the approved v3; do NOT use `still-circle-v2-with-sticker.jpg`.
- **Copy into** `client/public/tiny/doodle/m8l6/`.
- **Onboarding** (`doodle-l6-wrong-name-slides.ts`, the L5 pattern, `lib/onboarding` registry), 4 pictures, captions as reviewed:
  1. `recall.jpg` "Last time, we taught it the kind it was missing."
  2. `wrong-sticker.jpg` "Look! This triangle has a circle sticker."
  3. `mislead.jpg` "Can one wrong example mislead our picture AI?"
  4. `find-out.jpg` "Let's find out which drawings it changes."
- **In the lesson:**
  - `fix-name.jpg` (step 8 story);
  - `still-circle.jpg` (step 10 story, "Oh no! It still says Circle!");
  - `we-fixed-it.jpg` (celebrate);
  - `next-star.jpg` (cliffhanger).
  - The intro step's story follows L5's pattern.
- **Display:** `imageFit: "cover"`. The pictures were fit-checked for the lesson player at 1920×907, 1470×695 and 1194×834 (`l6-art/fit.html`).

## Lesson file
- **Builder:** `scripts/m8l6-build.py`, as m8l5-build.py, with TEACHER_BRIEF and quiz pictures through `ttm_quiz_pictures.py`.
- **Lesson:** `client/src/data/projects/doodle-l6-wrong-name.json`, `status: "teacher-preview"` until the L6–L10 release.
- **Catalog:** add it to `index.json` and the `teach-the-machine` module's lessonIds right after `doodle-l5-make-better`. The old storyline lessons stay until the L6–L10 release removes them (PLAN §9).

## Done means
- All gates pass, with output pasted: `pnpm typecheck`, `pnpm build`, `pnpm validate:lessons`, `pnpm test:client` (with the new tests), gen-catalog `--check`.
- The whole lesson played locally as a child, by real drags and taps: every step, every board, both code steps wrong-first then win. Screenshots at 1440×900 and 1470×695.
- Every image opened against the words that use it.
- Demo lessons unchanged (the shared `ab-sweep` / `ab-diff` recipe, `yard-rail-a2` memory).
- Then staging for Suneet's review, a child walk proven from the staging DB, and the teacher panel checked.
