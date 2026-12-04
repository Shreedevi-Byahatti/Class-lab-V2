# G6-8 critique: Teach the Machine Lesson 8 deck, "What confuses it, and why?"

Date: 10 Nov 2026. Reviewer: G6-8 session (review only; nothing edited; no Supabase, no network).

## 1. What I read

- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-08/project/` (`deck.json`, all 18 `slides/*.html` with notes, via `decktext.py`).
- All 18 screenshots in `lesson-08/shots/` (two contact sheets, plus `03-last-time`, `12-find-reason`, `13-check-reason`, `15-g2-tiny` at full size).
- Outline draft 2, rows 7, 8, 9: `TEACH-THE-MACHINE-MODULE-OUTLINE.md:62-64`.
- Deck brief: `teach-the-machine-decks/BRIEF.md`.
- Objectives doc, decisions and L8 row: `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md:22-28`, `:50`, `:71-80`.
- Code (branch `agent/doodle-l1-rebuild`, `d662acea`), all under `/Users/suneetjagdev/class-lab-doodle-l1/client/src/`:
  - `lib/doodle/schema.ts:48-60` (Trial), `:62-68` (Evidence), `:101-109` (Tricky List);
  - `lib/blockly/stages/DoodleBench.tsx:81-82`, `:165-235` (learn mode), `:370`, `:386`, `:411`, `:467`, `:485`, `:570`;
  - `lib/blockly/stages/DoodleTrickyList.tsx:37-122`;
  - `lib/doodle/benchChecks.ts:82-84`;
  - `data/projects/schema.ts:1190-1191`;
  - `lib/doodle/ledger.ts:104`;
  - `lib/trainer/strokes.ts:20-47`, `lib/trainer/engine.ts:100-130`, `lib/trainer/packs.ts:1608-1613`.

**Could not check:**
- I ran no new engine probe. Every engine result below is from the brief's verified list or from reading code.
- I did not read the L7 or L9 decks, so I can't confirm the bridge wording matches them.
- Whether a very tiny stroke clears `BLANK_INK` on the bench pad (not checked).

## 2. Verdict

**PASS with fixes.**
- The deck does more than re-list the three reasons. It teaches a way to choose one: a 4-part entry, an ordered "look first" test (`find-reason`) and a fingers check whose wrong option is the real mix-up (`check-reason`). No AI result is printed as fact, and Concy is absent.
- What blocks a clean pass:
  - leftover "kind" meaning a name (R1);
  - the "look at the example it used" method can't be done on a child's own saved case today;
  - Q1 "Did we teach it this name?" is ambiguous for a G1 child;
  - tiny leaks outside the G2 slide;
  - the paper fallback doesn't cover the cases the app can't store.

## 3. Findings

No P0.

### P1

**P1-1. `last-time`, `reason-3`, `find-reason`: "kind" used for an untaught name (R1).**
- Quotes:
  - `last-time` slide: "a kind we never taught" and "Did we teach this kind?" (both on screen, see `03-last-time.png`);
  - `last-time` notes: "we showed it a kind of drawing we never taught", "What question do we ask? ("Did we teach this kind?")";
  - `reason-3` slide placeholder: "a kind we never taught";
  - `reason-3` notes: "Show it a kind we never taught";
  - `find-reason` notes: "(Lesson 7 asked "Did we teach this kind?": same question.)".
- Why it matters: in this same deck, "Teach that kind" is reason 1's fix (`reason-1`, `three-reasons`, `learned`). A child hears "a kind we never taught" on `reason-3` and "teach that kind" on `reason-1`. That merges reasons 1 and 3, the exact pair this lesson must pull apart.
- Fix:
  - `last-time` box label: "a name we never taught".
  - `last-time` question pill: "Did we teach it this name?"
  - `last-time` notes: "Last time we showed it a drawing whose name we never taught." and "What question do we ask? ("Did we teach it this name?")".
  - `reason-3` placeholder: "a name we never taught". Notes: "Show it a drawing whose name we never taught".
  - `find-reason` notes: delete the parenthesis, or write "(Lesson 7's question.)".
  - Leave "teach that kind" on reason 1; that use is correct. The `reason-3` WATCH FOR "it's a kind of circle" is the child's misconception, quoted to correct it, so it can stay.

**P1-2. `find-reason`, `your-turn`: the method depends on the example it used, but saved cases don't keep it (flag d).**
- What the notes claim: "TEACHER-ONLY: the picture AI shows the example it used after it answers. Looking at it is fine."
- What the code does:
  - That is true for a live test only: `DoodleBench.tsx:485` and `:570` ("It picked this card").
  - The trial record keeps `modelId`, `cardId`, `returned`, `judgment` and no example used (`DoodleBench.tsx:467`; `schema.ts:48-60` has no such field).
  - A Tricky List entry keeps `cardId`, `said`, `status` (`schema.ts:105`). The list shows drawing, "It said" and status, and never reruns (`DoodleTrickyList.tsx:66-72`).
  - The test pad classifies a fresh drawing from strokes (`DoodleBench.tsx:370`, `:411`). So "testing again" is a redraw, not the same drawing.
- The note "testing a drawing again is safe ... today's answer can differ" is honest about the answer changing. It is not honest that:
  - the child can't see the saved case's example at all;
  - the redraw is a new drawing.
- Why it matters: on `your-turn` a G2 child is asked to defend a reason for their own case with "because the example it used ...". They will look for an example that isn't there, or the teacher will invent one.
- Fix (`find-reason` TEACHER-ONLY, replace the two lines):
  > "The list does not keep the example it used. To look, the child draws the same thing again and tests it. That is a new drawing. If it says the same name as part 2, look at the example it shows. If it says a different name, the reason for the saved case is 'not sure yet'. Add the new try as its own case."
- Keep the rule as written: ask about the example's NAME, never which example. The deck already does this ("Never ask children to guess which example it will use", `find-reason` notes). Also tighten `check-reason`'s frame "The example it used is ___" to "The example it used is named ___".

**P1-3. `find-reason`: Q1 "Did we teach it this name?" doesn't say WHICH name.**
- The slide shows "It said ___" just before (`tricky-list`, `check-reason`). The name it said is always a taught name (`engine.ts:161-190`, k=1). A G1 child who reads "this name" as the name it said answers "Yes" every time, and never reaches reason 3.
- R1 fixes the question's wording, and I am not changing it. The deck needs a step before it.
- Fix:
  - On `find-reason`, put a first line above Q1: "What is it really? ___".
  - Add to the Q1 note: "'This name' means what the drawing really is, not what it said. What it said is always a name we taught."

**P1-4. `reason-1`, `g2-tiny`: tiny leaks to Grade 1, and the G2 slide doesn't say prepared drawings only (R2).**
- `reason-1` WATCH FOR, said to the whole class: "Turning can fool it, and so can a very tiny drawing." Under R2, tiny is only a G2 extension.
- The `g2-tiny` notes never say where the tiny case comes from. They ask "A very tiny drawing got a name that doesn't fit" as if it were the child's own.
- **Engine correction for G6-8 (re-probed):**
  - the "pad refuses tiny ink" rule (`strokes.ts:43-47`) is wired only into the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533`, `:538`; the only callers found);
  - the Teach the Machine test bench checks only near-blank ink (`DoodleBench.tsx:370`, `isBlank`, `BLANK_INK = 0.012` at `strokes.ts:20`);
  - so in L3 to L9 a child may be able to test a tiny drawing (not checked live), and results can flip (`strokes.ts:22-27` comment; `guest-tiny-1` is drawn at 0.2 of the pad, `packs.ts:1612`).
  - That makes "prepared drawings only" a deck rule, not something the pad enforces.
- Fix:
  - `reason-1` WATCH FOR: "Bigger or moved doesn't fool it. It stretches every drawing to fill its box. Turning can fool it."
  - `g2-tiny`, add a PLACEHOLDER line: "Use only the prepared tiny drawing (candidate: guest-tiny-1, a tiny circle). It comes back Triangle on the Lesson 1 teacher set and Circle on the practice set. Name which set before you show it. Don't ask children to draw tiny ones."
  - `g2-tiny` ASK: "How could we find out?" Change the answer to "(Test the same drawing, drawn bigger.)". This also removes a stray "same kind of drawing".
  - Consider drawing the slide's tiny shape as a circle to match the proven case. The current one is a triangle.

**P1-5. `your-turn`, `hard-try`, `check-list`: the paper fallback covers reasons only, but the app can't hold a hard try that fit at all (flag c).**
- The app offers a try to the Tricky List only if it was judged "not what I drew" or "neither" (`benchChecks.ts:83`, used at `DoodleBench.tsx:386`). So these never reach the in-app list:
  - a hard try that fit;
  - a "not sure" try.
- The list has no reason field (`schema.ts:101`). Evidence cards only know "mismatch" or "no-mismatch-found" (`schema.ts:64`).
- The `your-turn` note says only: "keep each child's reasons where your class keeps written work". Meanwhile `hard-try` and `check-list` teach "Yes, that too!", which a child will try to do in the app.
- Fix (`your-turn` TEACHER-ONLY):
  > "Build needed. The app can't save a reason, a hard try that fit, or a not-sure try. Until it can, write each entry on paper: a quick sketch of the drawing, It said ___, We checked ___, Why ___. Keep the papers for Lessons 9 and 10."
- The same-browser carry fallback on `saved-cases` ("tests one new drawing now and uses that") is adequate.

### P2

- **`learned` QUICK-FIRE gives the answer away (R5).** "An example has the wrong name. Which fix?" The answer, "fix the name", echoes the question. Instead, point at the `reason-2` drawing: "This one. Which fix?"
- **`your-turn` G2: "Choose a reason for each" doesn't fit a hard try that fit.** Add to the notes: "A hard try that fit has no 'why'. Write 'it fit'."
- **`check-list` line 2 note:** "it tells us nothing new" is too strong. A taught example that comes back wrong exposes a wrong name (reason 2, `sneakyCard.test.ts`). Say instead: "It says the name we gave it, so it isn't a fair test of a new drawing."
- **`find-reason` reading load for G1:** 45 words in three conditional rows (min 33px). It works only if the teacher reads every row aloud. Add "DO: read each row aloud; G1 children point, they don't read" to the notes.
- **`next` notes:** "other people will draw for your picture AI". Per the objectives doc, L9's visitor drawing is prepared (`OBJECTIVES.md:51`). Say "drawings by other people" (L9 deck not checked).

## 4. Rulings on the builder flags

**a) "KIND" (R1).**
- `find-reason` correctly asks "Did we teach it this name?".
- The leftovers in `last-time` (on screen and in notes), `reason-3` (slide and notes) and the `find-reason` note are findings (P1-1).
- "Teach that kind" (reason 1) is the correct sense and stays.

**b) "A person decides" is narrower than the engine.**
- It is honest enough. In the current app a child cannot add a name:
  - the bench config takes exactly two names (`data/projects/schema.ts:1191`);
  - learn mode saves only into those two trays (`DoodleBench.tsx:81-82`, `:199-207`);
  - Teach rejects any label outside them (`ledger.ts:104`).
- The `reason-3` note, "A person could decide to teach it a new name one day. Until then, a person decides", is true. Teaching a new name is itself a person deciding.
- Keep the slide as the outline says. Optional tightening: "In our lessons it only has these two names."

**c) Build gaps (R6).**
- Named correctly on `your-turn` and `saved-cases`.
- The paper fallback is real for reasons and for a missing device. It is missing for a hard try that fit and for not-sure tries, which the app cannot list at all (`benchChecks.ts:83`). See P1-5.

**d) "The example it used" for saved cases.**
- Not handled honestly enough. It is not stored (`schema.ts:48-60`, `:105`), and re-testing is a redraw.
- The notes must say so, and must send a changed answer to "not sure yet". See P1-2.
- The deck already asks about the NAME and never which example. Good.

**e) The objectives doc's L8 row is stale (R7).**
- `OBJECTIVES.md:50` still says "card", "rename it", "add a card like it" and "possible reason".
- The deck correctly follows outline row 8. This is a doc-update item, not a deck defect.

## 5. The seven questions

1. **Fidelity.** It covers every outline item (`OUTLINE.md:63`):
   - the 4 parts (`tricky-list`);
   - three reasons with fixes, in the outline's words (`three-reasons`, `reason-1..3`);
   - not sure yet (`not-sure`);
   - a hard try that fit (`hard-try`);
   - the G2 tiny extension (`g2-tiny`).

   It doesn't pre-teach L9 (only `next` bridges). It doesn't reteach L4 to L7 (notes say "Don't reteach").
2. **Teaches at G1 level.** Mostly.
   - The new skill, choosing a reason by looking, is taught and then checked on a prepared case. That is teaching, not re-listing.
   - Two things undercut it for G1: Q1's ambiguity (P1-3) and the missing example on own cases (P1-2).
   - G1 "points to one reason" is respected (`check-reason`, `your-turn`, `learned` notes).
3. **Truth.**
   - Every result is a placeholder.
   - The notes' candidates match proven cases: upside-down to Circle; one added example fixes upside-down while pointing-left stays Circle; a wrong name fools near drawings.
   - "Can't say I don't know" matches `engine.ts:161-190`.
   - There is no "got worse" claim.
   - Truth gaps: P1-2, and the tiny note in P1-4.
4. **Checks.**
   - `check-list` targets the real mix-up ("only wrong answers") as a thumbs act.
   - `check-reason` is an act with the true tempting distractor (reason 2 for a reason-1 case). That is strong.
   - `learned` quick-fire is a giveaway (P2).
5. **Notes in 8 seconds.** Every note leads with a KEY line, and all are short (the longest is about 1,200 characters).
6. **G1/G2 evidence and help taken away.**
   - The G1 and G2 "shows it by" lines are in `check-reason`, `your-turn` and `learned`, and match the outline.
   - "Help we take away" is stated on `today` and `your-turn` ("don't pick the cases, and don't say the reason").
7. **Layout.**
   - The 18 slides are clean, with no overflow seen.
   - `last-time` and `g2-tiny` leave the lower third light but acceptable.
   - Placeholder footers are readable.
   - `find-reason` is text-heavy for G1 (P2).

## 6. What clears it

- Fix P1-1 to P1-5 with the wording above. All are notes or short slide-text edits, and none needs an engine change.
- Update G6-8's engine-truth list. The tiny-ink refusal is L1-puzzles only, not the L3 to L9 bench (`DoodleBench.tsx:370`). Decide whether the bench should call `tooSmall`. That is a product question for G1-5 and Suneet, not a deck change.
- The examples pass then fills the placeholders, using the proven candidates the notes already name.
