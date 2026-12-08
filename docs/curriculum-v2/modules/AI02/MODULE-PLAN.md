# AI02 Teach the Machine: module learning plan (gate G1, round 5, rechecked)

Written 2026-12-05 by the Studio, for Suneet's G1 review. This is the learning only: skills, how a child shows them,
what the children do, wrong ideas, what carries, the project piece, and the gaps. The story and the pictures are G2.

**Sources.** The curriculum contract with the addendum applied (`studio_get_curriculum AI02`;
`docs/curriculum-v2/lesson-master.csv` and `skill-master.csv`, rows `AI02`); `docs/curriculum-v2/ADDENDUM.md`
(entries 1-14); `docs/curriculum-v2/MODULE-BRIEF.md`; `docs/studio/AI02-FACT-CHECK.md`;
`docs/curriculum-v2/modules/AI02/DECK-BRIEF.md`; `docs/studio/STUDY.md`; the engine `client/src/lib/trainer/engine.ts`;
the stages `client/src/lib/blockly/stages/DoodleBench.tsx` and `WorldStage.tsx`; critique round 4
(`critiques/module-G1-4.md`) and the decisions taken on it (`G1-REVISION.md`).

**Decided (not reopened here):**
- By Suneet: AI02 is authored from scratch; the old Teach the Machine module is a benchmark only. No Concy in AI02's
  lessons; the teacher introduces Concy in class. Lessons are 60 minutes. N01 is the pilot lesson.
- By Suneet (2026-12-05): skills are not examples; the personas decide steps, checks and minutes; at most 2 new skills
  per lesson; hands-on first; the final outcome is "My Picture AI".
- By the Studio builder under Suneet's delegation (2026-12-05): everything in `G1-REVISION.md`, written to the addendum
  as entries 2-12, and the fixes from the round-5 critics (entries 2, 6, 7, 8, 10, 11 and 12 updated, entries 13 and 14 added). Suneet reviews them in this pull request.

## 1. The module in one paragraph

**Why it exists:** children teach an AI with their own drawings and catch it being wrong, so AI is something they test
from the first weeks, not magic. **At the end, the child can** test the AI on new drawings, explain one mistake, and
fix it by adding examples or renaming one (the curriculum says "relabeling"). **The flagship build:** "My Picture AI",
the child's own picture AI, taught on their own circle and triangle drawings, with its Tricky List, its fixes and a
world action, shipped as a one-file app the child takes home (section 2). **Who sees it:** a family member at home
during the Expo (N11), the class (2 or 3 stands shown by the teacher), and anyone the family shares the file with.

## 2. The final outcome: "My Picture AI", a little app the child takes home

**What the child has at the end:**
- **The file:** one file, `my-picture-ai.html`, made from the child's own work. It opens in any computer browser,
  offline, with no account. Anyone can draw in it, and **the child's own AI answers**.
- **Sharing:** the child shares it with family; grandparents can be sent it. This is the way the app already ships a
  child's web app as one file they keep (`client/src/lib/webDownload.ts`, the "Ship it" step).
- **In class and at home:** the same stand shows inside the app, on the child's Portfolio page.

**Its pages** (big pictures, short words, filled automatically from what the child did):
1. **"Try my AI".**
   - A drawing pad. The child's final AI answers with one of its two names, using the same engine as the lessons
     (`client/src/lib/trainer/engine.ts`, about 10 KB, embedded) and the child's final examples.
   - It shows the example it found most alike (S14), and asks "Does it fit? 👍 👎" (S13). After every answer a person
     decides: 👍, 👎, or 🚫 "neither" for a kind it never learned (S08); the AI itself always gives one of its names.
2. **"How I taught it":** the child's examples, with their names. The drawings appear as the small grids the app saves:
   "this is what my AI keeps" (S14).
3. **"My Tricky List":** each drawing that fooled it, what the AI said, what it really is, and why, in the child's own
   words or one of four reason tags: turned, a kind it never learned, a wrong name, and someone who draws differently
   (S05, S06, S07, S10). The reason tag is new data (build item h).
4. **"How I fixed it":** each fix, with the score before and after. "It got 2 of 4. I taught it upside-down triangles.
   Now 4 of 4" (S04, S06, S03).
5. **"Fair for everyone":** another person's drawings, scored before and after adding them with permission (S10).
   Then "My world action": the code that sends my character to the right world after a person checks (S09, S11).

**How it builds across the module.** The Portfolio page shows "My Picture AI (in progress)", and its pages fill in
lesson by lesson. No extra work: each part comes from what the child already did.

| Lesson | Fills |
| --- | --- |
| N01 | Nothing yet: N01's class Tricky List belongs to the prepared AI and the class |
| N02 | Page 2 |
| N03 | The first score |
| N04 | Page 3 |
| N05 and N06 | Page 4 |
| N07 | The "neither" line on page 1 |
| N08 | The world action (page 5) |
| N09 | Page 5, "Fair for everyone" |
| N10 | Checks every page |
| N11 | Shipped: a family member tries page 1 live; the file goes home |

- **N11, the Expo:** a family member draws on "Try my AI" live, and the child explains one mistake and its fix. Then
  "Take my AI home" downloads the file, with "Ask a grown-up before you send it to anyone" (practicing `SAFE01`'s
  ask-a-grown-up skill).
- **The exit evidence, shown by the artifact itself:** it tests on new drawings (pages 1 and 4), explains one mistake
  (page 3), and fixes it (page 4).

**Safety:**
- The file holds only the child's drawings as tiny grids, scores, the Tricky List and the AI's name.
- The child names their AI ("Sparky"). No child name, no photo, no school, and no link back to the app.
- A visitor's drawings are left out unless kept with permission; the ledger already marks these as not kept.
- Nothing is posted anywhere by us. Sharing is the family's choice.

**What exists, and what must be built:**
- **Exists:** the one-file download pattern (`webDownload.ts`); the Portfolio page (`client/src/pages/PortfolioPage.tsx`)
  and the portfolio card on branch `agent/portfolio-card`; the engine; every part's data in the saved lesson record
  (`client/src/lib/doodle/types.ts`: card grids, dataset and model versions, trials, the Tricky List, programs, guest
  sessions); the old module's unfinished exhibit page (`client/src/components/concepts/DoodleInteractionsD.tsx:4`,
  "assemble the exhibit page from REAL saved work").
- **To build** (section 10): gather the child's AI02 lesson records from the server; a stand page in the app; the
  generator that turns those records into the one file with the engine embedded, whose answers must match the app's
  (tested on pinned drawings); the "Try my AI" pad inside the file.
- **iPad (decided, Suneet 2026-12-08):** whether a downloaded file opens and runs on an iPad is still to be checked
  (opening HTML from the Files app may not run its code). The fallback is accepted now, so nothing waits on the check:
  if it does not run, iPad families get the in-app stand plus a printable "My Picture AI" poster (pages 2-5 as one
  picture).

## 3. Where the child is

- **Before AI02:** `SAFE01` Meet My Character (the child drew their own character; online safety, including asking a
  grown-up) and `CT01` Think Like a Computer (a grid maze: move blocks in order, turns, predict where the character ends
  before Run, find and fix a wrong step). They have not met AI, and they have not met Concy.
- **Build on it, do not re-teach it:**
  - `CT01-S02` move blocks in order: a program does exactly the steps a person wrote. N01's rule machine is "like your
    maze code"; N08's blocks reuse it, adding one new idea, "when this name is checked, these blocks run".
  - `CT01-S04` predict before Run: becomes "predict what the AI will say, then check" (S13).
  - `CT01` find and fix a wrong step: becomes find and fix a wrong name (S07) and a missing kind (S06).
  - `SAFE01-S05` ask before you share: practiced in N09 (asking before using someone's drawings) and N11 (asking a
    grown-up before sending the file).
- **After AI02:**
  - Assessed later: S12 in `SCI01-N08`; S11 in `CAP01-N04`; S08 and S10 in `DATA01-N04`.
  - Practiced later: S13 in `CAP01-N04`; S09 in `CT02-N03`; S12 in `SAFE02-N04` and `AI04-L01`.
  - Built on later, for example: S09's "when" idea by `CT02-S01`; S13 by `AI03-S01` and `SPC01-S04`; S12 by
    `SAFE02-S03` and `AI04-S09` (which could also build on S14, flagged in section 8); S04's counting by `AI04-S03` and
    `DATA01-S08`. Later modules `AI04`, `AI05`, `AI06`, `AI08`, `AI09` and `PROD07` build on AI02.
  - So AI02 leaves S12, S11, S08 and S10 practiced and solid, even though it does not assess them.

## 4. The skill map

T = taught, P = practiced, A = assessed (the curriculum's individual check, which also practices the skill), d = a
demonstration only. "Later" = assessed in a later module. From the curriculum with addendum entries 1-14.

**The skills (before and after this revision):**

| Skill | Before (round 4) | Now | Definition (now) | Mastery evidence (now) |
| --- | --- | --- | --- | --- |
| S12 | Rules versus learned AI; "decides from patterns in its examples" | **S12.v2** Rules versus learned AI | Tell a program that follows rules someone wrote from an AI that learned from examples, and say one way a person learns differently | Shown a rule machine and a machine that learned from examples, after the examples change: says which machine changed its answer, says the learned one decides from the examples it was given, and says one way a person learns differently |
| S13 | Predict and check an AI; "says the AI can be wrong when it is"; assessed N08 | **S13.v2** Predict and check an AI; **assessed N03** | Predict what the AI will say, check it, and say that its answer can be wrong | Predicts the AI's answer for a new drawing, checks it, says whether the AI was right, and says that it can be wrong |
| S11 | What people and computers do well; taught N01 | S11 (unchanged); **taught N07** | Name things people do well and things computers do well, and say that people stay in charge | Sorts four new activity cards into "people do this well" or "computers do this well" and says people check the AI |
| S01 | Consistent example labeling ("the same way each time") | **S01.v2 Naming examples correctly** | Give every example its right name before teaching | Names six new examples correctly before teaching them. (Finding and fixing a wrong name is S07's act, so it is not part of S01: Suneet, 2026-12-08.) |
| S03 | Training a picture AI; "shows one answer that changed" | **S03.v2** Training a picture AI | Teach their own picture AI with their own drawings, and see whether its answers change when the examples change | Teaches their AI, adds two new examples, teaches again, and shows whether an answer changed |
| S02 | Fair test set for an AI | S02 (unchanged) | Say why a fair test uses new drawings the AI never learned from | From a mixed pile, picks the drawings that make a fair test (never used for teaching) and says why |
| S04 | Testing an AI with new examples; "tricky (turned, messy)" | **S04.v2** Testing an AI with new examples | Test their AI with new drawings, mark each answer right or wrong, and count how many it got right | Tests their AI on four new drawings, marks each answer right or wrong, and says how many it got right out of four |
| S14 | (none; proposal P2) | **S14 Explaining an AI answer from its examples (new)** | Say that a picture AI answers from the examples it learned from, and use the example most like a drawing, when the app shows one, to explain one of its answers | Before a test, predicts which of their examples a new drawing is most like; after it, explains the answer from the AI's examples, using the matched example when the app shows one, right or wrong |
| S05 | S05.v2: "a turned drawing (upside down or on its side) that fools the AI"; assessed N08 | **S05.v3** Tricky examples that fool an AI; **assessed N05** | Make a drawing that may fool the AI, test it, and say how it differs from the AI's examples | Makes a new drawing meant to fool the AI, predicts, tests it, and says how it differs from the AI's examples, whether or not it fooled it |
| S06 | Fixing an AI with missing examples; "got confused" | **S06.v2** Fixing an AI with missing examples | Give one likely reason the AI was wrong (it had no example of that kind), teach the missing kind, then test whether the fix worked | For a mistake (one its own AI makes, or a given one), names a likely missing kind, teaches it, and retests, counting right answers before and after |
| S07 | Finding mislabeled training data | S07 (unchanged) | Find a teaching drawing that has the wrong name and fix it | Finds the one wrongly named card in an unseen tray and fixes it |
| S08 | Spotting out-of-scope inputs; "choose 'not sure'" | **S08.v2** Spotting out-of-scope inputs | Spot a drawing of a kind the AI never learned, and answer "neither" instead of trusting its answer | Given a new drawing of neither kind, chooses "neither" and says the AI never learned that kind |
| S09 | Using an AI answer in code | **S09.v2** Using an AI answer in code | Use the AI's checked answer to make something happen in a program, with blocks that run when an answer is checked | For a new drawing, builds blocks so that when the answer is checked, the matching action runs |
| S10 | Fairness across different drawers; "a friend's drawings" | **S10.v2** Fairness across different drawers | Test the AI on drawings by someone who draws differently, count how it does, say why it can do worse when all its examples came from one person, and fix it with their drawings, used with their permission | Tests the AI on another person's drawings and on their own, compares the two counts, says why an AI taught by one person can do worse for others and why that is unfair to them, asks before using their drawings, adds them, and retests |

**Where each skill sits:**

| Skill | N01 | N02 | N03 | N04 | N05 | N06 | N07 | N08 | N09 | N10 | N11 | Assessed |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| S12.v2 Rules versus learned AI | T | | | | | | P | | | | | Later: SCI01-N08 |
| S13.v2 Predict and check an AI | T | P | A | | | | | | | | | N03 |
| S01.v2 Naming examples correctly | | T | | | P | A | | | P | | | N06 |
| S03.v2 Training a picture AI | | T | | | P | | | | A | | | N09 (in S06's check) |
| S02 Fair test set for an AI | | | T | | | | | | P | A | | N10 |
| S04.v2 Testing an AI with new examples | | | T | P | P | | A | | | | | N07 |
| S14 Explaining an AI answer from its examples | | d | | T | P | P | | A | | | | N08 |
| S05.v3 Tricky examples that fool an AI | | | | T | P, A | | | P | | | P | N05 |
| S06.v2 Fixing an AI with missing examples | | | | | T | P | | | A | P | | N09 |
| S07 Finding mislabeled training data | | | | | | T | | | P | A | | N10 |
| S08.v2 Spotting out-of-scope inputs | | | | | | | T | | | P | P | Later: DATA01-N04 |
| S11 What people and computers do well | | | | | | | T | P | | | P | Later: CAP01-N04 |
| S09.v2 Using an AI answer in code | | | | | | | | T | | P | A | N11 |
| S10.v2 Fairness across different drawers | | | | | | | | | T | P | P | Later: DATA01-N04 |
| **New skills in the lesson** | 2 | 2 | 2 | 2 | 1 | 1 | 2 | 1 | 1 | 0 | 0 | |
| **Curriculum checks** | none | none | S13 | none | S05 | S01 | S04 | S14 | S06 (shows S03) | S02, S07 | S09 | |

**The checks:**
- **Taught, then practiced, then assessed:** holds for every skill. One check sits in the lesson after the teaching:
  S05 is practiced in N05's opening trick round, then assessed in the same lesson, before the fix (truth rule 6 is
  why it cannot wait). Inside a lesson the order also matters for N01 (S12 before S13), N03 (S02 before S04) and N04
  (S05's tricks before S14 explains them).
- **Every mastery line can be shown whatever the AI answers.** Where an act needs a mistake (S06, S10), the lesson
  supplies one when the child's own AI makes none: a given mistake (S06) or a prepared AI taught by one person (S10).
- **At most 2 new skills a lesson** (Suneet, 2026-12-05): holds; the largest is 2 (N01, N02, N03, N04, N07).
- **The exit evidence is covered inside AI02:** "tests the AI on new drawings" (S04, assessed N07); "explains one
  mistake" (S05 assessed N05: how a drawing differs from its examples; S14 assessed N08: explains an answer from the
  example the app shows; S06 assessed N09: it had no example of that kind); "fixes it by adding examples" (S06, N09) "or
  relabeling" (S07, N10). The final file shows all three (section 2).
- **Difficulty rises:** predict and check (N01-N03), then trick and explain (N04-N05), then three kinds of fault (a
  missing kind N05, a wrong name N06, a kind it never learned N07), then code (N08), then another person (N09), then
  all of it at once on a broken stand (N10) and in front of a family member (N11).
- **Checks per lesson** are the lesson planner's call (Suneet, 2026-12-05). The row above is where the curriculum
  assesses each skill; a planner may add more. Each lesson has at most one curriculum check, except N10 (S02 and S07
  in one act: sort the pile, find the wrong card).
- **Rests:** S12 from N01 to N07; S02 from N03 to N09. Each returning lesson opens that skill by doing it again, not
  by a reminder slide alone.

## 5. Lesson by lesson

Child-words lines are what a child could say. "Shows it" is the curriculum's mastery evidence as an act; every one can
be shown whatever the AI answers. "Children do" is the hands-on core; teacher talk sits in short chunks between. Steps,
checks and minutes are the lesson planner's call. "Gap" names what the app cannot do yet. Carrying the child's AI and
Tricky List between lessons, Concy-free boards and the teacher's live view apply to every lesson from N02 and block
them until built (section 10).

### N01 Meet the guessing machine (pilot)
- **Central question:** "How can a machine guess, if nobody told it the answer?"
- **New skills, in a child's words:**
  - S12: "One machine follows a rule a person wrote. The other one learned from examples. I learn differently: I can
    ask, and I know what a triangle is."
  - S13: "I guess what the AI will say, then I check. It can be wrong."
- **Practiced:** none (first lesson).
- **Shows it:**
  - S12: after the examples in the learned machine's tray change, shows 1 or 2 fingers for the machine whose answer
    changed, says the learned one decides from the examples it was given, and says one way a person learns
    differently. The prepared trays make sure one answer changes: both drawings offered for the class's choice of what to add
    are probe-checked to change the learned machine's answer on the test drawing; the rule machine's answer never
    changes. The test drawing and both drawings offered are rightly named and never point-down triangles (that is N05's
    fix), and a wrong name waits for N06.
  - S13: for a new drawing, shows a guess with 1 or 2 fingers by the face (circle or triangle), checks it with thumbs, says whether it was right, and says it can
    be wrong.
- **Children do:** play the rule machine off-screen (one child holds the rule card "circle means Go" and must follow
  it); draw shapes for the prepared picture AI; guess the name with 1 or 2 fingers by the face (circle or triangle),
  then check with thumbs; choose with 1 or 2 fingers which of two drawings goes into the learned machine's tray (the
  teacher adds it to the tray; nothing is taken out) and watch which answer changes; add the drawings that fooled it to the class Tricky List.
- **Short check:** "Is it a robot? Is it sad when it is wrong?" (No: it is a program that finds the most alike example.)
- **Wrong ideas to expect:**
  - "Both machines are the same: someone told them everything." (The learned one got examples, not a rule.)
  - "The AI has a rule like 'round means circle'." (Nobody wrote that rule.)
  - "It is alive, it thinks, it is sad when it is wrong."
  - "It is a computer, so it is never wrong." / "It answered fast, so it is right."
- **Carries from before:** the general idea that a computer does exactly what a person told it (from `CT01`, but in
  general words: never name the maze or another module on a slide, since a child may not have taken it; Suneet,
  2026-12-08), and predicting before trying (`CT01-S04`).
- **Project piece:** the class Tricky List starts on the prepared AI; the two machines compared. Nothing goes into My
  Picture AI yet: the class list belongs to the prepared AI and the class.
- **Gap:** no board shows a rule machine beside a taught one with a tray to add to. Stand-in: a deck diagram, and the
  teacher adds the drawing on the shared screen as the children call it. The children draw for the prepared AI on their
  own devices, so N01 also needs build items (b) and (c).

### N02 Teach your own AI
- **Central question:** "Can I teach a machine with my own drawings?"
- **New skills:**
  - S01: "Every example gets its right name before I teach."
  - S03: "When I press Teach, it learns from my examples. I add two more, teach again, and see whether an answer
    changes."
- **Practiced:** S13, "I guess what my new AI will say before I try it."
- **Demonstration (seeds S14):** in the test step, after the teacher has pressed Teach on her own examples and before
  the children's first test, she zooms the test pad on one drawing's grid of squares: "my AI turns every drawing into squares like these; it keeps only the ones I teach it."
- **Shows it:**
  - S01: names six new examples correctly before teaching them.
  - S03: teaches, adds two new examples, teaches again, and shows whether an answer changed.
- **Children do:** draw their own circles and triangles; give each its name, saying it aloud as they tap the name;
  press Teach; guess with 1 or 2 fingers what it will say, then test their own AI; add two examples and teach again; compare before and after. (Finding an example with
  the wrong name waits for N06, where S07 teaches it.)
- **Wrong ideas:** "It learns while I test it" (only Teach changes it). "It sees my drawing the way I do." "More
  examples always change every answer." "A name is part of the drawing" (it is a sticker that can go on wrong).
- **Carries:** N01's "learned from examples" becomes "I give it the examples".
- **Project piece:** my picture AI v1; page 2 of My Picture AI, "How I taught it".
- **Examples pass:** no gate on the children's drawings: they draw their own, and S03 asks whether an answer
  changed, so either outcome teaches. Any prepared drawing (a demonstration or a test drawing) is upright, never N05's
  missing kind (point-down triangles, truth rule 6).
- **Gap:** the test pad shows a drawing as its real 32 by 32 grid after "Drawing ready" (activity layout,
  `DoodleBench.tsx:476-483`, 170 px), but marks no squares, and teaching cards show it only at 48-72 px. Stand-in: the
  teacher zooms the shared screen on the test pad for the demonstration and says "my AI turns every drawing into squares like these; it keeps only the ones I teach it" (it is the
  saved grid, before the AI crops and stretches it).

### N03 Test with new drawings
- **Central question:** "How do I know if my AI really works?"
- **New skills:**
  - S02: "A new-drawing test uses drawings it never learned from." (On slides it is "a new-drawing test"; "fair" is kept
    for S10.)
  - S04: "I test it with new drawings, mark each answer right or wrong, and count how many it got right."
- **Practiced:** S13, predict-then-check on every test drawing (assessed here).
- **Shows it:**
  - S02: from a mixed pile, picks the drawings that make a fair test (never used for teaching) and says why.
  - S04: tests the AI on four new drawings, marks each right or wrong, and says how many it got right out of four.
  - S13 (check): predicts the answer for a new drawing, checks it, says whether the AI was right, and says that it can
    be wrong.
- **Children do:** sort a mixed pile into "taught it" and "new": the teacher shows the pile and the AI's tray on the
  shared screen, and children show 1 or 2 fingers per card (an on-device sort is a later nicety, not needed); draw
  four new test drawings;
  predict, test and mark each; count the score out of four.
- **Wrong ideas:** "Testing with its own examples proves it works" (a taught drawing comes back with the name it was
  given). "Testing teaches it." "If it got one right, it gets everything right."
- **Carries:** my picture AI from N02.
- **Project piece:** new-drawing test results; my AI's first score.
- **Gap:** none beyond the module blockers.

### N04 Trick it
- **Central question:** "Can I make a drawing that fools my AI?"
- **New skills:**
  - S05: "I make a drawing that might fool my AI. I guess, I test, and I say how it is different from its examples."
  - S14: "My AI answers from its examples. The app shows the one most like my drawing, and that explains its answer."
- **Practiced:** S04 (tests each tricky drawing, marks it and counts).
- **Shows it:**
  - S05: makes a new drawing meant to fool the AI, predicts, tests it, and says how it differs from the AI's examples,
    whether or not it fooled it.
  - S14: before a test, predicts which of their examples a new drawing is most like (a tap once built; until then,
    names it aloud on camera, "my pointy triangle"; for the whole class at once, the teacher holds up a drawing and
    children show fingers for one of their numbered cards); after it, explains the answer from the AI's examples,
    using the matched example the app shows, right or wrong.
- **Children do:** a trick hunt: draw, predict, test; look at the example the app shows as most alike; add each drawing
  that fooled it to my Tricky List with what it said and what it really is.
- **Wrong ideas:** "Any messy drawing fools it" (most do not; test to see). "It got it wrong on purpose." "Every
  turned drawing fools it" (the child always checks). "It looks at the whole drawing like I do" (it finds the most
  alike example).
- **Carries:** my picture AI; S04's counting.
- **Project piece:** my Tricky List starts (page 3 of My Picture AI).
- **Gap:** the bench already shows the card the AI picked ("It picked this card from your trays",
  `DoodleBench.tsx:558`), but the child cannot yet pick a card as a prediction: the bench predicts only a name
  (`DoodleBench.tsx:545`). Build item (o); stand-in: the child names the card aloud on camera before Guess. The size
  floor (e) must be in the stage, so tiny drawings are not tricks.

### N05 Fix it
- **Central question:** "My AI was wrong. How do I fix it?"
- **New skill:** S06: "It had no example of that kind. I name the missing kind, teach it, and test again, and I count
  before and after."
- **Practiced:** S05 (an opening trick round, then assessed here, before the fix); S04 (counts before and after); S01 (names the new examples); S03
  (teaches again); S14 (the most alike example shows which kind is missing).
- **Shows it:**
  - S06: for a mistake (one its own AI makes, or a given one), names a likely missing kind, teaches it, and retests,
    counting right answers before and after.
  - S05 (check, before the fix): makes a new drawing meant to fool the AI, predicts, tests, and says how it differs.
- **Children do:** first a short trick round (make and test new tricky drawings, and say how each differs), then the
  S05 check on the AI before the fix; then pick a drawing that fooled it (or a given one, if
  nothing fooled theirs), find the missing
  kind, draw examples of it, teach, retest and count ("2 of 4, now 4 of 4").
- **Wrong ideas:** "More examples always fix it." "Now it is perfect." "Changed means better": test again to know.
- **Carries:** my Tricky List shows what to fix.
- **Project piece:** my picture AI v2: the missing kind named and taught; page 4 of My Picture AI, "How I fixed it".
- **Gap:** none beyond the module blockers.

### N06 The card with the wrong name
- **Central question:** "What if one of my examples has the wrong name?"
- **New skill:** S07: "One example has the wrong name. I find it and fix it."
- **Practiced:** S01 (assessed here); S06 (rules out "no example of that kind" first); S14 (the most alike example
  leads to the card with the wrong name).
- **Shows it:**
  - S07: finds the one wrongly named card in an unseen tray and fixes it.
  - S01 (check, at the start, before any testing): names six new drawings correctly before teaching them. Finding the
    wrong card is S07's act, not S01's.
- **Children do:** first add six new drawings to their own AI, naming each before Teach (the S01 check); then a debug
  hunt in a tray they have not seen: test, follow the most alike example to the wrong card,
  rename it, teach, retest. The examples pass probe-gates at least one test drawing that lands on the wrong card.
- **Wrong ideas:** "A wrong name breaks every answer" or "only that one drawing" (it fools the drawings most like that
  example). "The AI should have noticed the wrong name" (it cannot; it answers from the examples it has).
- **Carries:** S06's "missing kind" is the first reason to check; a wrong name is the second.
- **Project piece:** clean teaching examples; the fix added to page 4.
- **Gap:** a tray the child has not seen, with one wrong name, in the child's own AI. Stand-in: a prepared tray loaded
  into the lesson (the legacy `doodle-l6-mystery` data has one).

### N07 Things it never learned
- **Central question:** "What does my AI say when I draw something new, like a cat?"
- **New skills:**
  - S08: "If it never learned that kind, I say 'neither' and do not trust its answer."
  - S11: "Computers are fast at the same thing again and again. People notice when an answer makes no sense, and people
    decide."
- **Practiced:** S04 (assessed here: four new drawings, marked and counted); S12 ("it can only say Circle or Triangle,
  because those are the only kinds it learned from examples").
- **Shows it:**
  - S08: given a new drawing of neither kind, chooses "neither" and says the AI never learned that kind.
  - S11: sorts four new activity cards into "people do this well" or "computers do this well" and says people check the
    AI.
- **Children do:** draw a cat, a fish, a tree; watch the AI give a circle or triangle name anyway; tap "Neither"; sort
  the people-or-computer cards; then the S04 check, on four new circle or triangle drawings (a drawing of neither
  kind is not marked right or wrong: it is "neither").
- **Wrong ideas:** "It will say 'I don't know'" (it always answers with one of its names). "Its answer to a cat means
  the cat is a circle." "Neither and not sure are the same" (neither: it never learned that kind; not sure: I can't
  tell). "Computers are better at everything", or the opposite.
- **Scope note:** teaching it a new kind (cats) is a real fix, the S06 move, but not this lesson's job.
- **Carries:** S12 from N01 explains the answer.
- **Project piece:** booth guide: "neither" is a person's answer; the "neither" line on page 1; the people-or-computer
  sorting cards.
- **Gap:** "Neither" exists in the bench and the world stage (`WorldStage.tsx:406-425`), and a booth guide exists
  (`client/src/lib/doodle/booth.ts`), all used today only by `doodle-` lessons. One word, "neither", is needed across
  bench, world stage and booth (section 10).

### N08 Make it do something
- **Central question:** "Can my AI's answer make something happen?"
- **New skill:** S09: "When a person checks the answer, my blocks run and send my character to a world."
- **Practiced:** S14 (assessed here); S05 (tricky drawings test the world action); S11 (a person checks the answer
  before the world opens).
- **Shows it:**
  - S09: for a new drawing, builds blocks so that when the answer is checked, the matching action runs.
  - S14 (check): before a test, predicts which of their examples a new drawing is most like (a tap once build item
    o ships; until then, names it aloud on camera, one child at a time); after it, explains the answer from the AI's
    examples, using the matched example on the bench (the world stage does not show it yet).
- **Children do:** build two stacks ("when Circle is checked" and "when Triangle is checked"); draw, check, watch the
  character go; send a drawing of neither kind (it always gets one of the two names) and stop it at the check.
- **Wrong ideas:** "The AI moves the character by itself." "If the AI says it, the blocks should just go" (a person
  checks first). "A wrong answer sends it to the wrong world, and nobody can stop it."
- **Carries:** `CT01` move blocks; N07's drawings of neither kind are the ones the person check stops.
- **Project piece:** the AI's answer sends my character to a world, after a person checks it ("My world action",
  page 5).
- **Gap:** the world stage already does draw, Guess, a person checks, and only a confirmed name opens the world
  (`WorldStage.tsx:13-28`, k = 1 at `WorldStage.tsx:401`). Missing: the child's `SAFE01` character (stand-in: a labeled
  "your character") and the most alike example in the world stage (build item n; stand-in: the S14 check runs on
  the bench, which shows it).

### N09 A friend's turn
- **Central question:** "Does my AI work on someone else's drawings too?"
- **New skill:** S10: "An AI taught only by me can do worse for people who draw differently. That is not fair to them.
  I ask, then I add their drawings and teach it again."
- **Practiced:** S06 (assessed here; the same act shows S03); S02 (keeps their test drawings out of teaching); S01
  (names their drawings); S03 (teaches again); S07 (checks the examples for wrong names first).
- **Shows it:**
  - S10: tests the AI on another person's drawings and on their own, compares the two counts, says why an AI taught by
    one person can do worse for others and why that is unfair to them, asks before using their drawings, adds them,
    and retests.
  - S06 (check): for a mistake (its own AI's, or a given one), names a likely missing kind, teaches it, and retests,
    counting before and after.
- **Children do:** watch a prepared AI taught by one person, from before N05, do worse on the other drawer's set (the
  demonstration, on probe-pinned drawings with clean answers: truth rule 9);
  score their own AI on their own drawings and on that set; compare the counts, whichever way they come out; ask
  "May I use your drawings to teach my AI?" (the teacher plays the drawer and answers on camera); add them, teach,
  retest and count.
- **One person, not one kind:** S06 asks "which kind is missing?"; S10 asks "whose drawings is it missing, and is that
  fair to them?". The fix is the same move; the reason and the person are new.
- **Wrong ideas:** "They draw wrong." "It does worse because they are bad at drawing." "Adding their drawings breaks it
  for me" (test again to see).
- **Carries:** N05's fix, now for a person instead of a kind of drawing.
- **Project piece:** AI fixed for someone who draws differently, used with permission, scored before and after
  (page 5, "Fair for everyone").
- **Gap:** no playtest mode. Stand-in: a prepared set by someone who draws triangles on their side, introduced as
  "drawings by someone else" (truth rule 9). **Gate:** the demonstration uses only drawings pinned with clean answers
  on a prepared AI from before N05 (truth rule 9; the probe can do this today). Whether the child's own AI does worse
  is never claimed: the child compares the counts.

### N10 Expo build (practice lesson): fix a broken stand
- **Central question:** "Is my AI ready for a visitor?"
- **New skills:** none.
- **Practiced:** S02 and S07 (assessed in one act: sort the pile, find the wrong card); S08 (keeps "neither"); S10
  (tests drawings by someone who draws differently); S06 (one last missing kind); S09 (rebuilds the world action).
- **Children do:** fix a prepared broken stand (one wrong card, one missing kind, and a test pile with taught drawings
  mixed in); then run the same checklist on their own AI; check every page of My Picture AI.
- **Wrong ideas:** "It is finished, so it is perfect." "If it passed before, I do not need to test again."
- **Carries:** everything; this is the checklist lesson.
- **Project piece:** a broken stand fixed; my final AI retested; every page of My Picture AI checked.
- **Gap:** the broken stand is a prepared AI loaded into the lesson.

### N11 Expo day (ship)
- **Central question:** "Can a visitor try my AI, and can I explain it?"
- **New skills:** none.
- **Practiced:** S09 (assessed: blocks that run when an answer is checked); S11 (explains that a person checks the AI);
  S05 (shows the Tricky List and how each drawing differs); S08 ("neither" for the visitor's drawing of neither kind);
  S10 (shows the "Fair for everyone" score before and after).
- **Children do:** first, each child builds the world action for a new drawing on their device (the S09 check), before
  the visitors arrive; then, at home, a family member draws on "Try my AI" on the child's device (the bench's test pad
  until build item h ships the page), all children at once for about
  15 minutes; the child explains one mistake and its fix; then the teacher shows 2 or 3 stands; then "Take my AI home"
  with "Ask a grown-up before you send it to anyone".
- **Wrong ideas:** "If it is wrong in front of a visitor, my project failed" (finding a mistake is the job).
- **Project piece:** My Picture AI shipped and taken home.
- **Gap:** no family view and no download yet (section 10, f and the generator). Fallback when no family member is
  there: the teacher visits that child's stand from the shared screen, or the child draws as the visitor. Families are told ahead.

## 6. Truth rules (engine facts: never in a skill)

From the engine (`client/src/lib/trainer/engine.ts`), the stages and the probes in critique round 4:
1. It answers with the name of the **one most alike example** (k = 1). The engine default is k = 5
   (`engine.ts:167`); the AI02 stages set k = 1 (`WorldStage.tsx:401`, `DoodleBench.tsx:399`), and every AI02 lesson
   config must too. A drawing it was taught comes back with the name it was given, right or wrong.
2. It **always** answers with one of its names. "Not sure" and "neither" are the child's answers, never the AI's.
3. **Only Teach changes it.** Testing never teaches it.
4. **Fools it reliably:** a triangle with its point at the bottom (9 of 9 in round 4, 6 of 6 in round 5, all clean).
   Round 5b: 16 of 16, all clean. **Sometimes:** on its side (round 4: 5 of 9 left, 4 of 9 right, 1 clean each;
   round 5b: 16 of 32, 2 clean); which way it is turned matters, and differently for each AI. **A tilt** (25 degrees)
   can flip it, but only as a near tie (round 5b: 5 of 16, none clean; one clean case in round 5a did not
   reproduce): never on a slide. **Never seen:** a turned circle (0 of 36, 0 of 16, 0 of 6). **Wobbling or
   mirroring did not turn a right answer wrong** above the size floor (0 wrong in rounds 5b to 5d; it crops and stretches every drawing to
   fill its box, `engine.ts:98-128`). **Squashing thin rarely does:** on `doodle-l1-teacher`, 3 of 20 circles
   squashed thin were named triangle, 1 cleanly (`vis-circle-1`, gap 0.058); on `doodle-practice`, 2 of 20, none
   clean (rounds 5c and 5d). Squashed drawings stay off
   slides unless probe-pinned. A drawing that already fools it can stay fooled when wobbly or mirrored.
5. **Tiny drawings** can fool it. The size floor (section 10, e) will refuse them (not built yet); until then no tiny
   drawing is a trick on a slide or in a demonstration.
6. After N05's fix (point-down taught), point-down triangles no longer fool it (round 5b, an AI taught the N05 way:
   16 of 16 wrong before, 0 of 16 after), and side-turned ones fool it less often and almost never cleanly (17 of 32
   before, 10 of 32 after, 1 clean). That is why S05 is checked in N05, before the fix.
7. A wrong name fools the drawings most like that example, not everything.
8. Changed is not better: after every Teach, test again.
9. **Another drawer's upright drawings** are named right (0 of 11 wrong). N09's other drawer therefore draws triangles
   on their side (point-down would not work after N05, rule 6). N09's "does worse" demonstration runs on one prepared
   AI from before N05, `doodle-l1-teacher`, with Sam's set (`doodle-l9-friend`): two drawings named right, and
   `sam-sideways` named circle, gap 0.066. `doodle-practice` is not used for it (`sam-sideways` is a near tie there,
   0.038). On the child's own AI after N05, sideways drawings fool it
   about 1 time in 3 and rarely cleanly (`sam-sideways` there is a near tie, 0.038), so the child compares counts
   whichever way they come out (S10.v2), and no slide claims the child's AI does worse.
10. Never print an AI answer on a slide unless `studio_probe_ai` returned it and it is not a near tie.
11. Honest words: the AI can be wrong; a person checks. No mind-words for the AI (thinks, knows, feels, confused, on
    purpose, sneaky).

## 7. Decisions for every lesson

- **Hands-on first:** each lesson block above says what the children do. Teacher talk is a guide for the planner
  (about 20 minutes, in short chunks with doing in between), not a limit.
- **The six anchors** (`LESSON-RULES.md` section 2) are kept in every lesson; their place is the planner's call.
- **One set of response signs for the module:**
  - thumbs up (fits), thumbs down (does not fit), hand side to side (not sure), arms crossed at the chest (neither:
    "not a circle, not a triangle");
  - 1 or 2 fingers by the face for a choice; the slide shows the number on each option (1 = circle, 2 = triangle;
    1 = the rule machine, 2 = the learned machine);
  - 1 to 5 fingers by the face for one of the child's numbered cards (S14's whole-class prediction): a card in the tray
    of the name they guessed, counted row by row from the top left (cards 1 to 5); after the test the bench shows the
    real most alike example;
  - no left or right pointing, no pointing at the screen, no arms up;
  - checks come from taps on the child's device where possible.
- **Words:**
  - "neither" (it never learned that kind) and "not sure" (I can't tell) are different answers;
  - on slides, S02 is "a new-drawing test", and "fair" is kept for S10;
  - no mind-words for the AI.
- **Tricky List:** N01's list is the class's (on the prepared AI); "my Tricky List" starts in N04.
- **N02:** no gate on the children's own drawings (S03 asks whether an answer changed); prepared drawings are never
  N05's missing kind.
- **N10** is "fix a broken stand": a prepared AI with one wrong card, one missing kind and a test pile with taught
  drawings mixed in.
- **N11 Expo:** the visitor is a family member at home, on the child's device, with all children at once for about 15
  minutes; then the teacher shows 2 or 3 stands; the teacher visiting from the shared screen, or the child drawing as the visitor, is the
  fallback; families are told ahead.
- **Stand-ins:** N08, a labeled "your character"; N09, a prepared set with the sideways habit, introduced as
  "drawings by someone else", with the teacher playing the drawer; N10-N11, the family visitor.
- **Shapes:** circles and triangles only for now. Children choosing their own pair is revisited after the pilot.

## 8. Curriculum changes

All in `docs/curriculum-v2/ADDENDUM.md` and `addendum.json` (entries 2-14), each with its evidence from critique
rounds 4 and 5, approved by the Studio builder under Suneet's delegation (2026-12-05), not yet in the sheet:
- **Skills:** S12.v2 (2), S01.v2 (3), S03.v2 (4), S04.v2 (5), S05.v3 (6, supersedes entry 1's S05.v2), S06.v2 (7),
  S08.v2 (8), S09.v2 (9), S10.v2 (10), new S14 (11), S13.v2 (13). Round 5 updated entries 2, 6, 7, 8, 10, 11 and
  12 (mastery showable whatever the AI answers; S14 renamed "Explaining an AI answer from its examples"; flagged
  ripples; entry 1's squash evidence corrected in entry 6) and added 13 and 14.
- **Lesson rows (12, 14):** entry 14 lists S13 in N03's "All skills in this lesson" (that column only). S11 moves to N07; S13's check moves to N03, S05's to N05; N08 assesses S14; N06 renamed "The
  card with the wrong name"; "neither" in N07, N10, N11; N10 and N11 as above; project pieces name their page of My
  Picture AI.
- **Flagged, not changed** (each for its own module's G1): `DATA01-N04`'s S10 check (still needs it to do worse, with no
  count and no permission); the `standards.csv` rating of S12 on E1-ALG-ML-02; `SCI01-N08`'s S12 check text ("decides from patterns in its
  examples"); `AI03-S01` and `SAFE02-N04` ("patterns"); `DATA01-N04`'s S08 check ("not sure"; it should become
  "neither"); `AI04-S09`, which could build on S14; S14's alignment is PARTIAL, `standards.csv` has no S14 row, and its strand is
  left for the sheet's owner; the `standards.csv` note that S11 is met "in AI02-N01" (now N07); the
  `standards.csv` note on E4-SOC-HU-18 ("human half not
  taught"), which S12.v2 now teaches.
- **What the curriculum tool serves** (`tools/studio-mcp/lib/curriculum.mjs`):
  - S14 is served: since commit `f55147f` the reader adds a skill written with version "new", and reports anything
    it cannot apply (0 problems for AI02).
  - N03 serves S13: entry 14 lists S13 in N03's "All skills in this lesson" only (a `lessonText` change may name one
    column since tools commit `4ca74a6a`), so N03's contract serves S13.v2's definition.
  - Fixed in this pull request: a second change to the same skill (S05.v3 after S05.v2) used to overwrite the CSV
    original; the reader now keeps it.
- **Proposals P2, P3 and P4** are closed: P2 is entry 11, P3 is entry 2, P4 is withdrawn (entry 10 and truth rule 9).

## 9. Questions for Suneet

None open. Decided by Suneet on 2026-12-08: the iPad fallback is accepted (section 2), and S01 no longer includes
finding a wrong name (entry 3; S07 keeps it).

## 10. What the app cannot do yet (the build list)

AI02 gets proper module support. It does not borrow the old `doodle-` lesson names, which would mix the new lessons'
saved work with the old lessons'. A separate track of production pull requests (Suneet merges), before the pilot, in
this order. **(a)-(c) have no stand-in: (a) blocks lessons N02-N11, and (b) and (c) block N01-N11, the pilot
included.**

| # | Needs | Lessons | Today | Stand-in |
| --- | --- | --- | --- | --- |
| (a) | The child's AI and Tricky List carry between AI02 lessons, read from the server | N02-N11 | Carry works only for `doodle-` ids and one device | **None: blocks N02-N11** |
| (b) | No Concy in AI02's drawing boards | N01-N11 | The stages show Concy | **None: blocks N01-N11** |
| (c) | The teacher's live view of AI02 drawing steps | N01-N11 | The teacher's view is blank for AI02 | **None: blocks N01-N11** |
| (d) | The Grade 1-2 checks for AI02 lessons | all | Checks skip non-`doodle-` ids | Manual review |
| (e) | The size floor in the AI02 stages | N04-N11 | Tiny drawings can fool it | No tiny-drawing tricks on slides |
| (f) | An Expo page and a family view | N11 | None | The child's device, shown by the family member at home |
| (g) | "Neither" as one word in all four places | N07-N11 | Four wordings: "Neither shape" (`DoodleBench.tsx:498`), "Neither group" (`DoodleBench.tsx:575`), "Neither" (`WorldStage.tsx:538`), "Not one of its shapes" (`booth.ts:13`) | Teacher says "neither" |
| (h) | My Picture AI: gather records, stand page, one-file generator with the engine (plus `raster.ts`, `strokes.ts` and the pack drawings, since prepared cards have no saved grid), "Try my AI" pad with a pen-size test against the app, and **saving the N08 blocks** (the record keeps no blocks today: `ProgramRef` and `WorldPlan` in `types.ts`), and a reason tag on each Tricky List entry (today `{cardId, said, status}`, `types.ts:175-176`) | N02-N11, shipped N11 | Patterns exist (`webDownload.ts`, `PortfolioPage.tsx`, `DoodleInteractionsD.tsx`) | In-app Portfolio page; printable poster |
| (i) | A rule machine beside a taught one | N01 | No board | Deck diagram, teacher adds the drawing on the shared screen |
| (j) | A drawing shown as the grid the AI saves | N02 | The test pad shows the drawing as the real 32 by 32 grid after "Drawing ready" (activity layout, `DoodleBench.tsx:483`, 170 px) but marks no squares; cards are 48-72 px | The teacher zooms the test pad on the shared screen: "my AI turns every drawing into squares like these; it keeps only the ones I teach it" |
| (k) | The `SAFE01` character in AI02 | N08 | No character carry | A labeled "your character" |
| (l) | Another drawer's drawings in the child's AI | N09-N10 | No playtest mode | Prepared sideways set; the demonstration on a pinned pre-N05 AI |
| (m) | The Studio probe gets a taught AI and the child's pen size | examples pass | Built in the studio tools (`teach` and `pen` options, commit `d22b415`); the running probe server needs a restart to offer them | A tsx run of the engine until the restart |
| (n) | The most alike example shown in the world stage | N08 (S14 check) | The bench shows it (`DoodleBench.tsx:558`); the world stage does not render `verdict.nearestId` | The S14 check runs on the bench before the world action |
| (o) | The child taps one of their own cards as the S14 prediction, saved and shown in the teacher's view | N04-N08 (S14) | The bench predicts only a name (`DoodleBench.tsx:545`) | The child names the card aloud on camera before Guess |
