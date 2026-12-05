# AI02 Teach the Machine: module learning plan (gate G1)

Written 2026-12-05 by the Studio, for Suneet's G1 review. This is the learning only: skills, how a child shows them,
wrong ideas, what carries, the project piece, and the gaps. The story, the portfolio frame and pictures are G2.

**Sources.** The curriculum contract with the addendum applied (`studio_get_curriculum AI02`;
`docs/curriculum-v2/lesson-master.csv` and `skill-master.csv`, rows `AI02`); `docs/curriculum-v2/ADDENDUM.md`;
`docs/studio/AI02-FACT-CHECK.md`; `docs/curriculum-v2/modules/AI02/DECK-BRIEF.md`; `docs/studio/STUDY.md`; the engine
`client/src/lib/trainer/engine.ts`; the N01 deck, version 2 (PR 187, `docs/curriculum-v2/modules/AI02/decks/01/` on
`agent/studio-ai02`), used only as evidence of what N01 teaches.

**Decided by Suneet (not reopened here):** AI02 is authored from scratch, the old Teach the Machine module is a
benchmark only. No Concy in AI02's lessons; the teacher introduces Concy in class. `AI02-S05.v2`: only turned drawings
are tricks (addendum entry 1). Lessons are 60 minutes. N01 is the pilot lesson.

Proposals in this plan are marked **Proposal**, with the recommendation first. None is applied to the curriculum until
Suneet answers (section 8).

## 1. The module in one paragraph

**Why it exists:** children train an AI on their own drawings and catch it failing, so AI is something they test from
the first weeks, not magic. **At the end, the child can** test the AI on new drawings, explain one mistake, and fix it
by adding or renaming examples (the curriculum says "relabeling"). **The flagship build:** my picture AI, taught on my
own circle and triangle drawings, its Tricky List (every drawing that fooled it), and an Expo stand a visitor tries.
**Who sees it:** a classmate visitor (N11) and the child's family.

## 2. Where the child is

- **Before AI02:** `SAFE01` Meet My Character (the child drew their own character; online safety) and `CT01` Think
  Like a Computer (a grid maze: move blocks in order, turns, predict where the character ends before Run, find and fix
  a wrong step). They have not met AI, and they have not met Concy.
- **Build on it, do not re-teach it:**
  - `CT01-S02` putting move blocks in order: a program does exactly the steps a person wrote. N01's rule machine is
    "like your maze code"; N08's blocks reuse it.
  - `CT01-S04` predict before Run: becomes "predict what the AI will say, then check" (S13).
  - `CT01` find and fix a wrong step: becomes find and fix a wrong example (S07) and a missing kind (S06).
- **After AI02:** `DATA01` assesses S08 and S10 (`DATA01-N04`); `SCI01-N08` assesses S12; `CAP01-N04` assesses S11 and
  practices S13; `CT02-N03` practices S09; `SAFE02-N04` and `AI03-N01` build on S12 and S13. So AI02 must leave S12,
  S11, S08 and S10 practiced and solid, not assessed.

## 3. The skill map

T = taught, P = practiced, A = assessed (the lesson's individual 3-5 minute check). "Later" = assessed in a later
module (named). From the curriculum, with addendum entry 1 applied (S05 is `AI02-S05.v2`).

| Skill | N01 | N02 | N03 | N04 | N05 | N06 | N07 | N08 | N09 | N10 | N11 | Assessed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S12 Rules versus learned AI | T | | | | | | P | | | | | Later: SCI01-N08 |
| S13 Predict and check an AI | T | P | | P | | | | A | | | | N08 |
| S11 What people and computers do well | T | | | | | | | P | | | P | Later: CAP01-N04 |
| S01 Consistent example labeling | | T | | | P | A | | | P | | | N06 |
| S03 Training a picture AI | | T | | | P | | | | A | | | N09 |
| S02 Fair test set for an AI | | | T | | | | | | P | A | | N10 |
| S04 Testing an AI with new examples | | | T | P | P | | A | | | | | N07 |
| S05.v2 Turned drawings that fool an AI | | | | T | P | | | A | | | P | N08 |
| S06 Fixing an AI with missing examples | | | | | T | P | | | A | P | | N09 |
| S07 Finding mislabeled training data | | | | | | T | | | P | A | | N10 |
| S08 Spotting out-of-scope inputs | | | | | | | T | | | P | P | Later: DATA01-N04 |
| S09 Using an AI answer in code | | | | | | | | T | | P | A | N11 |
| S10 Fairness across different drawers | | | | | | | | | T | P | P | Later: DATA01-N04 |
| New skills in the lesson | 3 | 2 | 2 | 1 | 1 | 1 | 1 | 1 | 1 | 0 | 0 | |

**The checks** (verified against the rows above; lesson rows and skill rows agree for all 13 skills):
- **Taught, then practiced, then assessed:** holds for every skill. Inside a lesson, the order matters twice: N01
  teaches S12 before S13 (S13 needs S12), and N03 teaches S02 before S04 (S04 needs S02).
- **No more than 3 new skills a lesson:** holds. N01 is at the limit and is also the pilot, which is why its deck time
  matters most (section 6).
- **The exit evidence is covered inside AI02:** "tests the AI on new drawings" (S04, assessed N07); "explains one
  mistake" (S05.v2 assessed N08, S06 assessed N09); "fixes it by adding examples" (S06, N09) "or relabeling" (S07,
  N10). Weak point: "explains one mistake" has only "it is turned", "it never saw that kind" or "a wrong name" as
  reasons. A child cannot say WHY a turned drawing gets the other name unless they know how it answers (Proposal P2,
  question 3).
- **Difficulty rises:** each new skill needs the one before it (S12, S13, S01, S03, S02, S04, S05, S06; S07 needs S01;
  S08 needs S04; S09 needs S04 and `CT01-S02`; S10 needs S06). N09 practices 5 earlier skills; N10 combines 6; N11 is
  the same skills in front of a visitor.
- **Two thin spots (no change proposed):** N03 practices nothing from before in the contract; the plan's steady routine
  (predict, then check) keeps S13 alive there without changing the contract. S01 and S03 rest from N03 to N04 and come
  back in N05.

## 4. Lesson by lesson

Child-words lines are what a child could say. "Shows it" is the curriculum's mastery evidence as an act.

### N01 Meet the guessing machine (pilot)
- **Central question:** "How can a machine guess, if nobody told it the answer?"
- **New skills, in a child's words:**
  - S12: "One machine follows a rule a person wrote. The other one learned from examples."
  - S13: "I guess what the AI will say, then I check. It can be wrong."
  - S11: "Computers are fast at doing the same thing again and again. People notice when something is wrong, and
    people decide. People check the AI."
- **Practiced skills:** none (first lesson).
- **How the child shows each new skill:**
  - S12: two machines on screen, one with a rule card ("circle means Go"), one taught from a tray. The examples in the
    tray swap. The child points to the machine whose answer changed, and says the learned one decides from its
    examples. (Wording: see question 1.)
  - S13: for a new drawing, shows a guess with a hand shape, checks it with thumbs up or down, and says "it can be
    wrong" when it is.
  - S11: sorts four new activity cards into "people do this well" and "computers do this well", and says people check
    the AI.
- **Wrong ideas to expect:**
  - "Both machines are the same: someone told them everything." (The learned one got examples, not a rule.)
  - "The AI has a rule like 'round means circle'." (Nobody wrote that rule.)
  - "AI has no steps." (It also follows steps; it learned which name to give from examples. Deck brief truth rule.)
  - "It is a computer, so it is never wrong." / "It answered fast, so it is right."
  - "Computers are better at everything", or the opposite.
- **Carries from before:** `CT01` maze code (a person wrote every move) and `CT01-S04` predict before Run.
- **Project piece:** the Tricky List starts with the first drawing that fools the prepared picture AI; the two machines
  compared; the people-or-computer sorting cards.
- **What the app cannot do yet:** no board shows a rule machine beside a taught one with a tray to swap. Stand-in: the
  deck shows it as a diagram and the teacher acts out the swap. The Tricky List exists (`client/src/lib/doodle/`), but
  starting it in N01 is not designed. Stand-in: the teacher keeps it on a shared slide until G2 designs it.
- **Evidence from deck v2:** v2 teaches all three skills on slides (21 slides, sections s2 to s4), so the learning is on
  the slides, not in the notes. It runs about 34 minutes of teacher talk, over this plan's budget (section 6).

### N02 Teach your own AI
- **Central question:** "Can I teach a machine with my own drawings?"
- **New skills:**
  - S01: "Every circle gets the name Circle, every time. Every triangle gets the name Triangle."
  - S03: "When I press Teach, it learns from my examples. I add two examples, and one answer can change."
- **Practiced:** S13, "I guess what my new AI will say before I try it."
- **Shows it:** S01: names six new teaching drawings the right way and the same way, and fixes any wrong name before
  Teach. S03: teaches the AI, adds two new examples, and shows one answer that changed (before and after).
- **Wrong ideas:** "It learns while I test it" (only Teach changes it). "A different name for the same shape is fine"
  ("circle", "Circle", "round thing"). "It sees my drawing the way I do." "More examples always change every answer"
  (an answer changes only if a new example is now the most alike one).
- **Carries:** N01's "learned from examples" becomes "I give it the examples".
- **Project piece:** my picture AI, before and after (the curriculum says "v1"); the teacher shows a drawing as a grid
  of filled and empty squares, the way the machine sees it.
- **Gap:** no grid diagram in the app. Stand-in: a slide with a coarse grid labeled "like this" (the real grid is
  32 by 32). The child's AI must carry into N03 to N11 (`BENCHMARK-BRIEF.md` G1-G4); named for G2.

### N03 Test with new drawings
- **Central question:** "How do I know if my AI really works?"
- **New skills:**
  - S02: "A fair test uses new drawings it never learned from."
  - S04: "I test it with new drawings, and some tricky ones, and I mark each answer right or wrong."
- **Practiced:** none in the contract. The predict-then-check routine runs on every test drawing.
- **Shows it:** S02: from a mixed pile, picks the drawings that make a fair test (never used for teaching) and says why.
  S04: tests the AI on four new drawings and marks each answer right or wrong.
- **Wrong ideas:** "Testing with its own examples proves it works" (a taught drawing comes back with the name it was
  given). "Testing teaches it." "If it got one right, it gets everything right." "A messy drawing will fool it"
  (squashed and wobbly drawings are named right: addendum entry 1).
- **Carries:** my picture AI from N02.
- **Project piece:** fair test results.
- **Proposal P2 (question 3):** also teach how it answers here: "It finds the example most like my drawing and says
  that example's name." This is also the reason behind S02 (a taught drawing is most like itself).
- **Gap:** none beyond carrying the AI. The app already shows the most alike example after a miss
  (`TrainerStage.tsx:1937-1955`).

### N04 Trick it
- **Central question:** "Can I make a drawing that fools my AI?"
- **New skill:** S05.v2: "I turn my drawing upside down or on its side, it fools my AI, and I say what is different:
  it is turned."
- **Practiced:** S04 (tests each tricky drawing and marks the answer); S13 (guesses whether each one will fool it).
- **Shows it:** makes one new turned drawing that fools the AI and says it is turned.
- **Wrong ideas:** "Any messy drawing fools it" (squashed and wobbly do not). "Bigger or in the corner fools it" (it
  stretches every drawing to fill its box). "It got it wrong on purpose." "Every turned drawing fools it" (some turned
  drawings are still named right; the child checks).
- **Carries:** the Tricky List from N01; the child's own tricks are added.
- **Project piece:** tricky drawings added to the Tricky List.
- **Gap:** none known. Tiny drawings are unproven: no slide or note claims them until probed.

### N05 Fix it
- **Central question:** "My AI got confused. How do I fix it?"
- **New skill:** S06: "It never saw that kind of drawing. I name the missing kind, teach it, and test again."
- **Practiced:** S04 (tests before and after Teach); S05.v2 (uses the turned drawings to show the confusion); S01 (names
  the new examples of the missing kind); S03 (teaches the AI again).
- **Shows it:** for a new confusion, names a likely missing kind, teaches it, and tests again to show whether it is
  fixed.
- **Wrong ideas:** "More examples always fix it." "Now it is perfect." "Changed means better": test again to know.
- **Carries:** the Tricky List shows what to fix.
- **Project piece:** my picture AI, after the fix (the curriculum says "v2"): the missing kind named and taught.

### N06 The sneaky wrong card
- **Central question:** "What if one of my examples has the wrong name?"
- **New skill:** S07: "One example has the wrong name. I find it and fix it."
- **Practiced:** S01 (gives the sneaky card the right name; assessed here: names six new teaching drawings the right
  way and the same way); S06 (rules out "it never saw that kind" before blaming the card).
- **Shows it:** finds the one wrongly named card in a tray it has not seen before, and fixes it.
- **Wrong ideas:** "A wrong name breaks every answer" or "only that one drawing" (it fools drawings that are most like
  that example). "The AI should have noticed the wrong name" (it cannot; it answers from the examples it has).
- **Carries:** S06's "missing kind" is the first reason to check; a wrong name is the second.
- **Project piece:** clean teaching trays.

### N07 Things it never learned
- **Central question:** "What does my AI say when I draw something new, like a cat?"
- **New skill:** S08: "If a drawing is neither kind, I choose 'not sure' instead of trusting its answer."
- **Practiced:** S04 (tests drawings of neither kind; assessed here: tests four new drawings and marks each answer
  right or wrong); S12 ("It can only say Circle or Triangle, because those are the only kinds it learned from
  examples").
- **Shows it:** given a new drawing of neither kind, chooses "not sure" instead of trusting the AI's answer.
- **Wrong ideas:** "It will say 'I don't know'" (it always answers with one of its names, `engine.ts:182-189`). "Its
  answer to a cat means the cat is a circle." "I should teach it cats" (out of scope for the booth; the child's job is
  to say not sure).
- **Carries:** S12 from N01 explains the answer.
- **Project piece:** booth guide: for a drawing of neither kind, the child says "not sure". "Not sure" is the child's
  answer, never the AI's (fact check F2).

### N08 Make it do something
- **Central question:** "Can my AI's answer make something happen?"
- **New skill:** S09: "My blocks use the AI's answer, after a person checks it, to send my character to a world."
- **Practiced:** S05.v2 (uses turned drawings to test the world action; assessed here: makes one new turned drawing that
  fools the AI and says it is turned); S13 (guesses which world each drawing will open; assessed here); S11 (a person
  checks the answer before the world opens).
- **Shows it:** for a new drawing, builds blocks so the checked AI answer moves the character to the right world.
- **Wrong ideas:** "The AI moves the character by itself." "If the AI says it, the blocks should just go" (a person
  checks first). "A wrong answer sends it to the wrong world, and nobody can stop it."
- **Carries:** `CT01` move blocks; the Tricky List gives drawings that should be stopped by the check.
- **Project piece:** the AI's answer sends my character to a world, after a person checks it.
- **Gap:** the child's `SAFE01` character does not carry across modules yet; a world stage exists
  (`client/src/lib/blockly/stages/WorldStage.tsx`) but not wired to the picture AI. Stand-in: question 4.

### N09 A friend's turn
- **Central question:** "Does my AI work on my friend's drawings too?"
- **New skill:** S10: "It does worse on my friend's drawings, because all its examples came from me. I add my friend's
  drawings and teach it again."
- **Practiced:** S06 (names the likely reason; assessed here); S02 (keeps the friend's test drawings out of Teach); S01
  (names the friend's drawings); S03 (teaches again; assessed here: adds two new examples and shows one answer that
  changed); S07 (checks the trays for wrong names before Teach).
- **Shows it:** tests the AI on a new person's drawings, says why it does worse (its examples came from one person),
  and adds their examples to fix it.
- **Wrong ideas:** "My friend draws wrong." "It does worse because my friend is bad at drawing." "Adding their drawings
  breaks it for me" (test again to see).
- **Carries:** N05's fix, now for a person instead of a kind of drawing.
- **Project piece:** AI fixed for a friend's drawings: their drawings named, trays checked, AI taught again.
- **Truth risk:** "it does worse on a friend's drawings" is not guaranteed for every child's AI. The examples pass must
  probe it with drawings from a different drawer before any slide claims it.
- **Gap:** no playtest mode. Stand-in: question 4.

### N10 Expo build (practice lesson)
- **Central question:** "Is my AI ready for a visitor?"
- **New skills:** none.
- **Practiced:** S02 (tests again on fresh drawings; assessed: picks a fair test from a mixed pile and says why); S07
  (checks the trays; assessed: finds the one wrongly named card in a new tray); S08 (keeps "not sure" for drawings of
  neither kind); S10 (tests a visitor's drawings); S06 (teaches one last missing kind and tests again); S09 (rebuilds
  and retests the world action with the final AI).
- **Wrong ideas:** "It is finished, so it is perfect." "If it passed before, I do not need to test again."
- **Carries:** everything; this is the checklist lesson.
- **Project piece:** final AI: tested again on fresh drawings, trays checked, "not sure" kept as the child's answer, a
  visitor's drawings tested, world action rebuilt and retested.
- **Gap:** "a visitor's drawings" has the same stand-in as N09.

### N11 Expo day (ship)
- **Central question:** "Can a visitor try my AI, and can I explain it?"
- **New skills:** none.
- **Practiced:** S09 (shows the checked answer opening a world for the visitor; assessed: for a new drawing, builds
  blocks so the checked answer moves the character to the right world); S11 (explains that a person checks the AI);
  S05.v2 (shows the turned drawings on the Tricky List); S08 (says "not sure" for the visitor's drawing of neither
  kind); S10 (points out how the AI does on the visitor's drawings).
- **Wrong ideas:** "If it is wrong in front of a visitor, my project failed" (finding a mistake is the job).
- **Project piece:** the Expo stand: the trained AI, test results, Tricky List and world action. A classmate visitor
  draws, including things of neither kind. Shown to the classmate visitor and the family.
- **Gap:** no playtest mode; no family view of the stand. Stand-ins: question 4.

## 5. Truth rules for every lesson

From the engine (`client/src/lib/trainer/engine.ts`) and the deck brief:
1. It answers with the name of the **one most alike example** (k = 1). A drawing it was taught comes back with the name
   it was given, right or wrong.
2. It **always** answers with one of its names. It cannot say "not sure" (`engine.ts:182-189`). "Not sure" is the
   child's answer, never the AI's.
3. **Only Teach changes it.** Testing never teaches it.
4. It crops every drawing to its ink and stretches it to fill its box (`engine.ts:98-101`), so **bigger, moved,
   squashed and wobbly drawings do not fool it**. **Turned drawings can** (`trickCards.test.ts:14-16`; addendum
   entry 1). **Tiny** is unproven: probe before claiming it.
5. A wrong name fools the drawings most like that example, not everything.
6. Changed is not better: after every Teach, test again.
7. Never print an AI answer on a slide unless `studio_probe_ai` returned it and it is not a near tie (the benchmark's
   pointing-left triangle is a known near tie).
8. Honest words: the AI can be wrong; a person checks. Never "the AI thinks, knows, wants" or "is tired".

## 6. The 60-minute budget

**Proposal (question 2).** Recommendation first: **about 25 minutes of teacher talk (the deck), about 35 of
activities**, for every lesson that teaches new skills; N01 may go to 30 because it carries 3 new skills; the two
Expo lessons have short decks.

| Lesson | New skills | Deck (teacher talk) | Activities |
| --- | --- | --- | --- |
| N01 | 3 | 30 at most (v2 is about 34: cut about 4) | 30 |
| N02 to N09 | 1 or 2 | about 25 | about 35 |
| N10 | 0 | about 10 | about 50 |
| N11 | 0 | about 5 | about 55 (the Expo) |

Why: the child learns by drawing, teaching and testing their own AI; the six lesson anchors (introduction, unplugged,
debug, two quizzes, summary) need room. At 34, N01 leaves 26 minutes for all of that with three new skills.

## 7. Curriculum changes

- **Applied:** none new at G1. Entry 1 (`AI02-S05.v2`) stands and is used throughout.
- **Proposed (in the "Proposed" table of `docs/curriculum-v2/ADDENDUM.md`):**
  - **P2:** a new skill `AI02-S14` How a picture AI answers, taught in N03. Definition: "say that the picture AI finds
    the example most like a new drawing and answers with that example's name". Mastery: "For a new drawing, points to
    the example it was most like and says that is why it gave that name." Practiced in N04 (why a turned drawing gets
    the other name), N06 (why a wrong name fools drawings like it). Evidence: k = 1 (`engine.ts`); the app already
    shows the most alike example after a miss (`TrainerStage.tsx:1937-1955`); fact check F3. N03 would then have 3 new
    skills (at the limit).
  - **P3:** `AI02-S12.v2`, mastery wording only. From "...says the learned one decides from patterns in its examples"
    to "...says the learned one decides from its examples". Evidence: the engine answers from the single most alike
    example, not a pattern (k = 1); at this age "pattern" means a repeating pattern (red, blue, red, blue), which
    teaches a wrong idea. The standard (CSTA E1-ALG-ML-02, "patterns in data") stays cited in the skill row; its
    alignment is already PARTIAL.
- `addendum.json` holds only applied entries, so it does not change until Suneet approves P2 or P3. On his yes, both
  files get the entry in the same pull request.

## 8. Questions for Suneet

1. **"Patterns" in S12.** Recommendation: **change the wording (P3)**, so the child says "it decides from its
   examples". Teaching the word "patterns" would describe something this engine does not do (k = 1) and clash with
   the child's math meaning of "pattern". If you prefer to keep the word, the deck must define it truthfully as "what
   its examples look like", which is harder to check.
2. **Teacher-talk budget.** Recommendation: **about 25 of 60 minutes**, N01 at most 30, Expo lessons short (section 6).
   N01 deck v2 (about 34) is then trimmed by about 4 minutes in its next revision.
3. **N03 "how it answers" (P2).** Recommendation: **yes, as new skill `AI02-S14` in N03.** Without it the exit
   evidence's "explains one mistake" has no reason behind it, and S02's "why a fair test" rests on it. Cost: N03 has
   3 new skills.
4. **Stand-ins.**
   - **N08 character.** Recommendation: **a plain stand-in character, labeled on screen as a stand-in for "your
     character"**, until the `SAFE01` character carries across modules. Build item: carry the `SAFE01` character into
     the world stage. (Alternative, only if the world stage can take a drawing: the child draws their character again
     in 2 minutes.)
   - **N09 friend's drawings.** Recommendation: **a prepared set of drawings by a different person, loaded into the
     lesson and introduced honestly as "drawings by another child"**, probed in the examples pass so the drop is real.
     A live classmate cannot send drawings into another child's AI today.
   - **N10 and N11 visitor.** Recommendation: **the child shares their screen; the classmate visitor says what to draw
     and the child draws it** (the curriculum's fallback has the teacher do it on the teacher's screen, which takes the
     stand away from the child). Build item: playtest mode.

## 9. What the app cannot do yet (a build list, not a mark against the module)

| Lesson | Needs | Today | Stand-in |
| --- | --- | --- | --- |
| N01 | A rule machine beside a taught one, with a tray to swap | No board | Deck diagram; the teacher acts it out |
| N01 to N11 | The Tricky List from N01, added to from N04 | The list exists (`client/src/lib/doodle/`); not designed from N01 | A shared slide the teacher keeps until G2 |
| N02 | A drawing shown as a grid of squares | No diagram | A coarse grid slide, "like this" |
| N02 to N11 | The child's AI and Tricky List carry from lesson to lesson | `BENCHMARK-BRIEF.md` G1-G4 | Named for G2 and the builder |
| N08 | The `SAFE01` character in AI02; the picture AI's answer driving the world stage | `WorldStage.tsx` exists; no carry | Labeled stand-in character (question 4) |
| N09, N10 | A friend's or visitor's drawings in the child's AI | No playtest mode | Prepared set by another drawer |
| N11 | A visitor tries the stand; family sees it | No playtest mode; no family view | Child shares screen; family view named for G2 |
