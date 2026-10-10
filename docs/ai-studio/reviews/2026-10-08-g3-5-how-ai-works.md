# G3-5 "How AI Actually Works" (blip-l1 … blip-l9): review against the curriculum

Repo: `/Users/suneetjagdev/class-lab/.claude/worktrees/blip-l6-l9` (read-only). Lesson paths below are relative to
`client/src/data/projects/`. JSON line numbers come from `grep -n`. Nothing was played in a browser.
Everything here comes from reading the lesson data, the stage code and the curriculum PDF. Anything I did not
check is marked **Inferred**.

## Verdict, in five lines

1. **The curriculum map is good, but the promised artefact is not delivered.** The 9 lessons map one-to-one onto
   the curriculum's 7 bullets for Module 7 (classes 66-74), and L4 "New Eyes" is an extra. But from L6 onwards,
   Hatch is a set of cards written by the authors ("Drop Pack", "Model v3", "Model v4"). The Hatch on show on
   ship day contains **none of the child's drawings**. Even so, L9 tells the child to pitch it as "learned from
   examples we drew and sorted".
2. **The confusion report (Ghost Map) is mostly fixed content plus inflated counts.** Every child gets the same
   grid. The "mix-ups it kept making" section adds up every press of Run on the deliberately broken set-ups in L2,
   L3 and L5.
3. **The content contradicts the next module.** "Never told a rule", "No rule slot, ever" and "a chatbot must
   always answer" overclaim about chatbots. Module 8, "Directing AI", is entirely about giving AI rules.
4. **For 8-10 year olds, L1-L7 are well built.** There is one new idea per lesson, real gates (L3, L5, L6 and the
   belt are strong), a mentor set-up that predicts the error, and a good story frame (SlopWorks, Juno, Vik, Bo).
   The text on the explainer cards is acceptable: an average of 22-42 words, at most 60.
5. **The prior audit's headline bug is fixed.** That bug was L1's quiz contradicting itself on "learns a rule"
   versus "closest memory". L6-L9 and the Ghost Map now exist. Three new accuracy and continuity problems replace
   the old one.

## Per lesson

| L | Curriculum goal | What the child actually does | Verdict | Top issue |
|---|---|---|---|---|
| 1 The Hatch | Learning from examples | A paired "no-words" game, then feeds 3+3 crate cards and trains (decides nothing, `first-train`). Predicts the one-card flop. Taps the weakest-match card (`readWall`). Draws 2+2. Removes a junk card. Checks a 6-card belt that includes its own drawings (`carryDrawings`, l1:758). | Good | Big Check Q3: the narration says "A **scribble** got into the star bucket" (l1:899) but the card on screen says "A **heart**…" (l1:877), and one option says "The scribble becomes a class". The reveal "never told a rule" (l1:871) overclaims. |
| 2 Feed It Examples | Making the data | Sorts paper piles, then fills buckets one class at a time and watches the score go 3/9, 6/9, 9/9. Draws hard examples with Show-before-file. Fixes one mislabel. | Good idea, weak labelling | The labelling step is not a choice. `collect` only shows cards of the target class (TrainerStage.tsx:504-506), so the answer is always the same bucket. The recap says "a person put a name on every one" of a chatbot's examples (l2:1002), which is false for LLMs. The feedback "It never guesses" (l2:609) contradicts L1's "read every guess". |
| 3 Train It, Test It | Training and testing, watching accuracy change | Scores by hand. Gets a first honest number (10/12). Finds the failing kind and draws robots. Watches a wrong fix (rockets) leave the score unchanged. Fixes a stuck score by removing a mislabel. | Strong | The cliffhanger "Every card you tested came from your crate, drawn your way" (l3:1026) is false: the tray is cards the authors wrote. The unplugged step needs 20 minutes of teacher prep the night before (70 cards). |
| 4 The New-Eyes Test | (not in the curriculum: generalisation) | Predicts the crew-tray score. Reads the drop. Draws "like someone else". Its own cards are carried into `both-trays` and the belt (l4:486, 762). The memoriser debug step. | Good, extra | Ownership is muddled. The Quick Check answer is "It only ever saw drawings by one person, **Yes. Yours.**" (l4:642), but the buckets are the authors' `blip-l2-crate` "starter set" (the story says so itself). |
| 5 Break It on Purpose | Breaking it with bad data | A paper sabotage game. Predicts the damage from 3 poisoned cards. Hunts them. **Is the saboteur**: a four-phase gate measured by the engine. Two subtle poisoned cards. Writes a sabotage plan. | Strongest board | Assumes a "Debug It" module ("Same hunt as **Debug It**", l5:111) that has no lesson anywhere in ClassLab's G3-5 band. The paper game needs ~200 child-drawn cards made "in Lesson 4's spare minutes" (l5:95, l4:1035). L4's steps already add up to 45 minutes. |
| 6 The Unfair Machine | Bias: unfair without anyone meaning it | A census gate (count, then which kinds). Feeds the missing boxy robots, then draws them. Predicts bias before training. Follows misses to a kind nobody drew. | Strong concept | The child's Hatch is silently replaced: "Hatch learned from the Drop Pack" (l6:186). "Model v3 is on shift" (l6:631) appears with no explanation. "Bias" is named only in one quiz reveal. |
| 7 Ghosts in Its Eyes | Why it lies confidently | A paired always-answer game. Finds the mailbox "ghost" (`readWallWrong`). Keeps a Ghost Journal belt. Adds a Something Else bin. Finds the ghost that survives. A too-humble debug step. Draws 5 wild things. | Good mechanics, wrong transfer | The chatbot bridge is wrong on mechanism: "A chatbot does not have one [a Something Else bin]. It has to answer, every time… ask if it is sure: It will say yes" (l7:486, 918). This contradicts L5's "Other AI tools can be designed to ask for help" (l5:510). The `wild-inputs` gate passes on any 5 self-marked shows. |
| 8 The Ghost Map | (the "where it gets confused" report) | Tallies a paper grid. Taps the worst pair on the grid (`gridRead`). Fixes it and sees a square grow (`gridImprove`). Writes 3 watch-out lines. The "too good" debug step is two multiple-choice questions. Opens the Ghost Map. | Good teaching, hollow artefact | The grid comes from the authors' "Model v4" on a fixed tray, so it is the same for every child. The modal adds up misses from earlier lessons' sabotaged set-ups, once per run (see C2). |
| 9 Drop Day | Ship day: demo plus the confusion report | Rehearses a pitch. A sound check that cannot fail. The visitor belt (`roundMin 6`). A visitor encore. Audience questions. Presents the map. | Good shape, false premise | The pitch line "Hatch learned from examples we drew and sorted" (l9:111) and the teacher note "an AI trained on the child's own drawings" (l9:582) are untrue. Every trainer step runs `seedPack: blip-l7-v4` (l9:175, 249, 325) with no carry. |

## Prior findings, re-checked

| Prior finding | Now |
|---|---|
| L1 quiz marks "TRAIN learns a rule" right, against the board's "closest memory" | **Fixed.** TRAIN now "keeps the example cards as memories". The rule question is answered "No, you can only test it", and its reveal says every answer traces back to a card (blip-l1-hatch.json Big Check / Quick Check). A small leftover: the label "you can **only** test it" undersells the tracing that the same reveal teaches. |
| L1 board: the child taps ×6, TRAIN, Run, and decides nothing | **Partly open.** `first-train` still needs no decision: crate taps file each card into its true class automatically (TrainerStage.tsx:591-599). The later L1 steps (flop prediction, `readWall`, `beforeAfter`, `cleanupTagged`, belt `roundMin`) do require decisions. |
| L1 opens with the chat panel suggesting "crop an image in Python" | **Not re-checked** (needs play). |
| L2: a rocket filed as Donuts gets "Not that bucket" | **Still true and still good** (TrainerStage.tsx:604-607). But the cards offered are only ever the target class (C6). |
| Teaching slides of 75-90 words | **Partly wrong.** That figure added the spoken `say` to the card. On screen, an explainer card shows only term + text + points (ConceptBeats.tsx:578), which averages 22-42 words and peaks at 60 (L2 recap). The `say` (25-44 words, worded differently from the card) is voiced over it (ConceptBeats.tsx:409). L1-L5 are still heavier than L6-L9. |
| L3, L4 and L5 boards not played | Checked from config only: their gates do require the idea (see C9 for the exceptions). |
| L6-L9 placeholders, no confusion report | **Fixed in existence. Open in substance** (C1, C2). |

## Cross-cutting findings, by severity

### Critical

- **C1 · curriculum/content · The module's artefact is not an AI trained on the child's own drawings.**
  - Child drawings are carried into only three steps: L1 `first-shift` (l1:758), L4 `both-trays` (l4:486) and L4
    `crew-ready` (l4:762). The carry is opt-in and returns early otherwise (TrainerStage.tsx:3262).
  - Every trainer step in L6-L9 loads authored packs: `blip-l6-drop`, `blip-l6-v3`, `blip-l7-v4` (l6:165-659,
    l7:165-737, l8:172/281, l9:175/249/325). `"blip-l7-v4": { title: "Model v4" }` is a fixed pack
    (lib/trainer/packs.ts:1088).
  - L9 still tells the child to say "Hatch learned from examples we drew and sorted" (l9:111). The teacher note
    calls this the deliverable (l9:582).
  - This is a fabricated-fine claim, the exact thing the module tells children to distrust.

- **C2 · logic/content · The Ghost Map's numbers are not "where Hatch gets confused".**
  - Section 3 pools `trainerMisses` from **every** blip lesson and adds them up (GhostMapModal.tsx:51).
  - A miss count goes up by one on **every tray run** (store.ts:1381-1383).
  - So it reports the deliberately broken set-ups as Hatch's confusion: L2 rocket-only, L3 thin, L5 poisoned, L7
    humble. A child who pressed Run 5 times on the poisoned set gets "🤖 read as 🚀 · 5 times".
  - Section 1 (the grid) is the authors' Model v4 on a fixed tray, so it is identical for every child.
  - Yet the file's own header says "Nothing on it is authored" (GhostMapModal.tsx:3-4).
  - Only sections 2 and 4 (the journal and the child's own lines) are truly the child's.

- **C3 · content (accuracy) · "AI is never given rules" is taught as fact.**
  - The overclaims:
    - "it was shown examples, never told a rule" (l1:871)
    - "No rule slot, ever" (l9:650)
    - "a person put a name on every one", said of chatbots (l2:1002)
    - "A chatbot … has to answer, every time" and "It will say yes" (l7:486, 918)
  - What is actually true: chatbots are trained largely on unlabelled text, are then steered by written
    instructions, and can say "I don't know".
  - The curriculum's very next module is **8 · Directing AI**: "Setting rules. Constraining what it may do"
    (G3-5 PDF p.6). G1-2 M9 is "a story machine with rules the child wrote".
  - So a child arrives at M8 having been marked wrong for "rules somebody typed in". L5's own feedback already
    concedes the point: "Other AI tools can be designed to ask for help too" (l5:510).
  - Scope the claims to Hatch ("Hatch has no rule slot"). For chatbots, frame the ghost as "it makes
    likely-sounding words, so check it". Do not use the "no bin" mechanism.

### High

- **C4 · content/story · Whose Hatch is it? The module tells the child three different stories.**
  - L1-L5 say "it is yours" and "everything it knows, you put there". L4 says its data is "Yours" (l4:642). L3
    says the tray was "drawn your way" (l3:1026). Both are false: they are authored packs.
  - L6 then swaps in "the Drop Pack" (l6:186) and "Model v3" (l6:631), and L7-L9 use "Model v4". No beat ever
    says the crew's model replaced the child's, or what "v3" means.
  - Hatch the character survives in art and the sockets arc. **The child's own Hatch does not.**
- **C5 · content · L1 Big Check Q3: the voice and the screen disagree.** The voice says "scribble" (l1:899), the
  screen says "heart" (l1:877), and one option is "The scribble becomes a class". This trips up exactly the
  learners who listen.
- **C6 · logic/curriculum · "Making the data" is mostly tapping.**
  - Crate cards file themselves into their true class (TrainerStage.tsx:591-599).
  - In L2's labelling mission, every card shown is the target class (TrainerStage.tsx:504-506), so "choose the
    bucket" always has the same answer. After the first card, batches of 3 go in with one tap (:511-513).
  - The only real labelling decisions are the child's own drawings (2 per class per step).
  - Mixing the classes in the collect queue would make the label an actual decision.
- **C7 · curriculum · Earlier-module references the platform cannot honour.**
  - "Same hunt as **Debug It**" (l5:111), "In Debug It you wrote down…" (l8:60) and "bugs… you have hunted in
    code before" (L1 `find-the-junk`) all assume curriculum M3.
  - In ClassLab, `index.json` lists only `blip-l1…l9` and `world-cup-penalties` as ageBand `3-5`. There is no
    Debug It lesson.
  - That fits the curriculum but not the product. Either soften to "like hunting a bug" or gate the module behind
    the real prerequisite.

### Medium

- **C8 · content · "Guess" means two things.** L1 teaches "read every guess" and "the wall shows the guess"
  (`read-the-wall`). L2 then marks "It never guesses" (l2:609). In L4, "guess" is also the child's prediction.
  Pick one word for what Hatch does: "call" is already used on the belt.
- **C9 · logic · Gates that accept anything.** The rest of the gates are strong: L3 `wrong-fix` reaches 12/12
  only with robots, L5 `sabotage` has four engine-measured phases, L6 `census`, and belt `roundMin` scores the
  child's checking (TrainerStage.tsx:975-985). The exceptions:
  - L9 `sound-check`: `trayMin 8` on a model the authors' own note says scores 8/8. It is TRAIN, Run, pass.
  - L7 `wild-inputs` and L9 `visitor-encore`: `showMin` counts shows the child marks themselves
    (TrainerStage.tsx:881; the child's mark is stored as truth at :690). Five rockets marked "right" pass.
    Requiring at least one "Wrong" (a found ghost) would force the idea.
  - L8 `too-good` (l8:504): a "debug" step that is two multiple-choice questions on a teach stage, with no grid
    to inspect.
  - L8 `watch-outs`: does a blank character sheet complete the step? **Inferred, not checked.** The modal's
    onSaved completes the step (ProjectWorkspacePage.tsx:2398-2406).
- **C10 · ux · Reading load and two channels.**
  - The card text is fine (see the re-check table). Every concept beat also voices a *different* 25-44-word
    `say` over the card (ConceptBeats.tsx:409). An 8-year-old reading the card while hearing other sentences
    gets two texts at once.
  - The 45-60-word cards are L2 recap (60), L1 recap (53), and L3/L5 (46-47).
  - Vocabulary introduced with a definition first: dataset, accuracy, generalising, census, bias, ghost. Good.
  - "Model v3/v4", "Drop Pack" and "confusion" grid (on the board) get no introduction.
- **C11 · ux/teacher · Paper prep that does not fit the 45 minutes.**
  - L3 needs 20 minutes the night before for 70 cards.
  - L5 needs ~200 child-drawn cards from L4 "spare minutes" that do not exist: L4's step minutes add up to
    exactly 45.
  - L6 and L8 are light. Consider moving card-making into L4 as its own step, or making the L5 game run on the
    Lab instead.

### Low

- **C12 · ux · Same closing mechanic every lesson.** Every lesson ends with the same six-card Right/Wrong belt.
  The same "tap the weakest/brightest card on the wall" hunt appears in L1, L4, L5 and L7 (twice). The ideas
  change, the interaction does not.
  - **Inferred** that this fatigues by L7. Story beats and a census or grid in L6 and L8 help.
- **C13 · ui · Art thins out.** Painted images per lesson: L1 6, L2-L4 3, L5-L9 2, and only on the story and
  celebrate beats. L8's slides reuse `l8-map-eve.jpg` twice and L1's `blip-first-light.jpg`
  (blip-l8-ghost-map-slides.ts). Hatch is never drawn inside a working step after L1.
- **C14 · curriculum · Repeats G1-2.** G1-2 M8 "Teach the Machine" ships the same artefact: a classifier of own
  drawings plus a list of what confuses it. A child moving up bands rebuilds it. G3-5 does add accuracy, bias,
  confident-wrong and a report, so this is acceptable if L1 says so.
- **C15 · content · Smaller items.**
  - L7 never gives the child the real-world word "hallucination". It sits in a teacher note only (l7:487).
  - L5 `be-the-saboteur` beat 0 has no narration, and its points have no full stops.
  - The L9 Quick Check says the tilted house's word was "not close". The authored note does not state that
    word. **Unverified:** it needs an engine run.

## UX/UI complexity (from code; not played)

- The bench can show all of these at once (TrainerStage.tsx:1-1000, 34 `<button>`s): the crate, buckets, the
  TRAIN lever, the tray, the wall with words, "Why it missed", the Test Log, the before/after row, a gate
  checklist, census, grid, and journal.
- L2 deliberately uses a smaller `CollectionBench` (:1128-1150). That is the right instinct and is not repeated
  later.
- **Inferred:** by L6-L8 a child juggles a census or grid plus the crate, lever, tray and a gate checklist. Run
  one played session with an 8-year-old on L6 `count-the-shelves` and L8 `fix-the-worst` before calling it
  age-appropriate.

## Fix order

1. **C3: scope the rule and chatbot claims** to Hatch. Content only (blast radius A): l1:871, l2:1002, l7:486,
   l7:918, l9:650.
2. **C5:** align narration and caption in L1 Big Check Q3. **C8:** pick one verb for Hatch. Both are content A.
3. **C1 + C4, one decision needed: is it really the child's Hatch?** Either:
   - (a) set `carryDrawings: true` on the L6-L9 trainer steps and let the child's drawings ride along with the
     crew pack (with re-tested gates, since authored scores like "v4 = 8/8" would change), or
   - (b) say it honestly on screen: "the crew merged everyone's cards into Model v4", and drop "we drew" from the
     pitch and the teacher note.

   (b) is A. (a) is B and needs the headless re-test the teacher notes rely on.
4. **C2: make the Ghost Map honest.**
   - Count a miss once per card, not per run.
   - Pool only the ship model's runs (L7-L9) or the child's own drawings, never the sabotage lessons.
   - Fix the "Nothing on it is authored" claim.
   - Show the child's drawings on the map.

   This is logic, blast radius B.
5. **C9:** require one "Wrong" in `showMin`, give `too-good` a real perfect grid to inspect, and give
   `sound-check` a card that can fail. **C6:** mix the classes in the collect queue. Both B.
6. **C7, C11:** remove or soften the "Debug It" references. Fold the L5 card-making into L4 as a timed step.
7. **C10, C12, C13:** trim narration that duplicates the card, add one painted working-step image per lesson
   L5-L9, and vary the closing mechanic.
