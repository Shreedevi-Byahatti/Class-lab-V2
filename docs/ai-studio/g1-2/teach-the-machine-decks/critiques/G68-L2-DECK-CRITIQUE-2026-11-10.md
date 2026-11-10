# G6-8 critique: Teach the Machine Lesson 2 deck, "What do examples teach it?"

10 November 2026. Reviewer: G6-8 session (review only; nothing edited; no Supabase, no network).

**What I read**
- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-02/project/` (`deck.json` + all 15 `slides/*.html`, text and notes via `decktext.py`).
- All 15 screenshots in `lesson-02/shots/` (reveals open).
- Outline rows L1, L2, L3, L6, L7: `docs/ai-studio/g1-2/TEACH-THE-MACHINE-MODULE-OUTLINE.md:56-62`.
- Objectives doc, L2 row and engine facts: `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md:44`, `:96-108`.
- Deck brief: `teach-the-machine-decks/BRIEF.md`.
- Code: `client/src/lib/blockly/stages/DoodleBench.tsx:127,153,164-280`, `DoodleTrayReview.tsx:1-140`, `client/src/lib/doodle/trays.ts:24-49`, `client/src/lib/stepGate.ts:1-40`, `client/src/pages/ProjectWorkspacePage.tsx:835-840`, `client/src/lib/trainer/engine.ts:167-189`, `client/src/data/projects/doodle-l2-teach-it.json:12,239,324-376,492-561`.

**What I could not check**
- Whether a child who goes BACK to the draw step after "All right" can add a card that is then taught unreviewed (the review step's stored win may persist). Not checked.
- How many children one teacher can "check with" in a real class period. Not checked.
- No engine probe was needed: the deck shows no AI result.

---

## 2. Verdict: PASS with fixes

The deck follows the L2 row closely and is honest about the engine. It shows no AI result, fences L3 (how it answers) and L6 (which drawings a wrong name affects) in the notes, and keeps tiny drawings and Concy out. The 4-per-name routine is correctly framed as a classroom routine, not a rule of AI.

What needs work: two of the three checks give their answers away (check-ready, check-names). The deck uses "dog" both as the name it can "never" say and as a taught example name. And the "check every name before Teach" routine is enforced by the teacher, not the bench, which the notes do not say.

---

## 3. Findings

### P0
None. No slide states something false about the engine that a child would act on.

### P1

**P1-1. `check-ready`: every line states its own answer (fails R5).**
- Problem: "I made my examples. I haven't checked them." and "This drawing is great. Its name is wrong." The line itself says "not checked" or "name is wrong", so the child only matches words to the chant "I check every name before Teach". Line 4, "I fixed that name. Now every name fits.", also echoes the chant.
- Why it matters: a 6-year-old can get 4 out of 4 without checking a single name. The deck's own note names the real mistake, "Children often check the first one or two and stop" (`check-before` notes), but no line tests it.
- Fix: keep the thumbs-up / stop act, but make the child find the problem.
  - Line 1: "I checked the first two. The rest look fine." → Stop: check every one.
  - Line 2: keep "My drawings look different. Every name fits." → Ready (good trap, Objective 2).
  - Line 3: replace the words with a picture. Show a small tray of 4 example cards, one of which shows a [name 1] drawing with the name [name 2]. The words say: "Ready to Teach?" → Stop: fix it. The child has to find the card.
  - Line 4: "I checked every one. I fixed one name." → Ready.
  - Placeholder footer for the line-3 tray (examples pass).

**P1-2. `check-names`: two lines are giveaways, one is a straw man (fails R5).**
- Problem: the slide prints "Its examples have two names: name 1 and name 2." directly above "…name 1?" and "…name 2?". The previous slide already shows "The names it can say: name 1, name 2". So lines 1 and 4 are read-off. "…'pizza'?" is a straw man. Only line 3 ("…'dog', if I draw a dog?") tests the real mix-up.
- Why it matters: the check measures reading, not the idea "it can only say names it was given".
- Fix:
  - Remove the printed sentence "Its examples have two names…". The teacher asks first, "Which names did we give its examples?", and children say them.
  - Replace "pizza" with the deck's other real misconception, from the `only-examples` notes ("Not from TV, not from your room"): **"…'fish', if I say 'fish' to it?"** → Never. True: only Teach adds anything (`DoodleBench.tsx:220-231`; guesses only classify, `:411`).
  - Keep one "Yes" line (one of today's names) and drop the other.
  - Change the "dog" line to a word the deck never uses as a name: **"…'house', if I draw a house?"** → Never (see P1-3).

**P1-3. "dog" is both the name it can never say AND a taught name, and the bench can never produce a "cat for a dog" mistake.**
- Problem:
  - `check-names` line 3 teaches "it can never say 'dog'" because "no example had that name".
  - Two slides later, `wrong-name` shows a dog drawing named "cat" going into the picture AI box.
  - Then `check-agree` shows four examples named "dog" / "cat".
  - A child who held on to "it can never say dog" now sees examples named dog.
  - Also, the real bench has only the lesson's two fixed names (flag b). A child's real wrong name is always the OTHER of today's two names (a drawing put in the wrong tray), never "cat".
- Why it matters: the deck's central claim ("only names it was given") is muddied by its own pictures. And "cat for a dog" is so obviously wrong that check-agree card 3 is easy. The mistake children really make, tapping the wrong tray for a borderline drawing, is never practised.
- Fix:
  - `check-agree` notes: change "The examples pass **may** swap in drawings from today's two names" to "**must** use today's two names, keeping the two traps". The traps are: card 2, a different-looking [name 1] with name [name 1]; cards 3 and 4, the SAME [name 1] drawing, once with [name 2] and once with [name 1].
  - `wrong-name` can keep the L1 dog as the obvious teaching picture. If it does, P1-2's "house" line removes the collision.
  - Better still: use a [name 1] drawing named [name 2] there as well, as objectives doc `:44` did ("a triangle under a Circle name").

**P1-4. "Check every name before Teach" is teacher-enforced, but the notes do not say so (flag c).**
- Problem: the bench gates Teach on card count only, and the L2 review is per TRAY, not per card. See flag c below for the code.
- Why it matters: a child can tap "All right" twice without looking at one card. The outline's help-taken-away ("checks each name **with** the teacher") then never happens.
- Fix: add one TEACHER-ONLY line to `check-before` and `how-to-check`:
  > "On the bench, Teach opens once both trays have 4 and the child taps 'All right' on each tray. The bench does not make them look at every card. Before a child taps 'All right', they point to every card and say fits or does not fit, and you confirm. Every is your job, not the bench's."

### P2

- **`look-different` notes, WATCH FOR:** "Is it still the same kind of thing? Then it gets the same name." This breaks R1, where "kind" means a way of drawing a taught name. Replace with: "Is it still a [name 1]? Then [name 1] is its right name."
- **`check-names` notes:** "the picture AI doesn't [know 'dog']" frames the AI as a knower. Replace with: "You know the word 'dog'. The picture AI has no example named 'dog'."
- **Name ownership (flag b):**
  - `only-examples` ASK answer "(From the examples! From us!)" and `press-teach` SAY "it learned from your drawings and your names" imply that children author the names.
  - Replace with "your drawings and the names you picked for them".
  - Add to the `only-examples` TEACHER-ONLY line: "Today we can only give it our two names."
- **G2 target sentence appears in four different forms** (`wrong-name`, `check-agree`, `check-ready`, `learned`).
  - `check-agree`'s "later it could say 'cat' for a dog" leans toward L6 ("drawings like it").
  - Use the one sentence from flag a everywhere.
- **`how-to-check` has no route for "neither name fits".**
  - The slide offers only "Fits: keep it" and "Does not fit: fix the name". A scribble fits neither name, so "fix the name" cannot fix it.
  - The bench has "Take it out" (`DoodleTrayReview.tsx:59-61,108`).
  - Add a notes line: "If it isn't a [name 1] or a [name 2] at all, take it out." Do not mention wobbly drawings (L6).
- **KEY lines run long or describe the slide instead of the move:**
  - `remember` (29 words), `check-names` (27), `check-agree` (26).
  - Example fix for check-names: "KEY: Thumbs up or stop on each line. The trap is the 'house' line: it can never say a name it wasn't given."
- **`check-names` line 3 invites the L7 question** ("then what WOULD it say?"). The notes fence it well ("We'll find out in a later lesson"). Keep the fence. This is noted, not a defect.

---

## 4. Rulings on the builder flags

**(a) G2 sentence.** Keep it free of mechanism. Do not add "drawings like it" (L6) or "that same drawing comes back wrong" (L3).
- The anchor is already on the `wrong-name` slide: "It learns the name you give it."
- Use one target sentence in every note: **"It learns the name I give it. If the name is wrong, it learns the wrong name, so later it could say the wrong name."**
- It is true without the mechanism: a taught example comes back with the name it was given, and "could" stays hedged.
- Accept any child answer that links a wrong name going in to a wrong name coming out. If a child volunteers "for drawings like it", accept it but don't build on it. No outline change is needed.

**(b) "Names it was given".** True, with a small overclaim.
- The names are fixed per lesson: L2 tasks use `classes` Circle/Triangle (`doodle-l2-teach-it.json:101-108` and each learn step).
- A child can only drop a drawing into one of the two trays (`DoodleBench.tsx:198-207`, button `:256`), or move it to "the other" tray in review (`DoodleTrayReview.tsx:43,53-57`). There is no text entry.
- The engine only answers with a class from that list (`engine.ts:167-189`).
- So "It can only say names it was given" (`only-examples`) is true, and the `only-examples` TEACHER-ONLY line is accurate.
- The overclaim is "From us!" and "your names", which suggest the child invents names. Fix as in P2. The deeper effect is P1-3: the realistic wrong name is the other tray.

**(c) Is Teach gated on the per-card review?** No.
- `DoodleBench.tsx:173`: `ready` is only "≥ min cards in each tray" (min = 4 in L2, `doodle-l2-teach-it.json:561`). The Teach button is disabled on `!ready || teaching || asking || taughtCurrent` (`:277`). There is no review condition.
- The review is a SEPARATE step: `look-at-your-trays` with `"review": true` (`doodle-l2-teach-it.json:324-376`) renders `TrayReview` (`DoodleBench.tsx:127`). Its line `:153` is only footer text, "Check each picture and its name."
- `TrayReview` passes when each TRAY gets one "✅ All right" tap (`DoodleTrayReview.tsx:36,44-46,93-97`). Tapping a card is optional.
- Teach comes after review only because of lesson order: `strictOrder: true` (`doodle-l2-teach-it.json:12`), which stops a student opening a step past the first unwon board (`stepGate.ts:6-9`, `ProjectWorkspacePage.tsx:837-840`).
- So the per-tray look is bench-gated, but **"every name, with the teacher" is teacher-enforced only**. The notes must say so (P1-4 wording).

**(d) Stale objectives row.** Per R7, the deck follows the outline. Its help-taken-away, "checks each name WITH the teacher" (`check-before`, `how-to-check`, `learned` notes), is correct.
- Objectives doc `:44` ("teacher checks the first card with the class; the child checks the rest alone"; "teaching card"; "version 1") is a doc-update item, not a deck defect.
- The update also matters for sequence: "checks alone" is L6's step-down in the outline (`:61`). Leaving the stale row would collapse the L2 to L6 progression.

---

## 5. The 7 questions

1. **Fidelity.** High. All four parts of the L2 row are covered:
   - example = drawing + right name: `example-parts`;
   - only its examples / only given names: `only-examples`;
   - different-looking drawings share a name: `look-different`;
   - check every name before Teach: `wrong-name`, `check-before`, `how-to-check`;
   - Teach makes my picture AI: `press-teach`.
   - "Builds on L1 → sets up L3, L6" is done in `remember` and `next`.
   - No L3 mechanism appears on any slide. The notes forbid it (`only-examples`, `wrong-name`, `press-teach`). L6 is fenced (`wrong-name`, `check-ready`, `look-different` notes).
2. **G1 level.** Good. Short lines, one idea per slide, big diagrams, and pointing and hand-sign acts.
   - `check-ready` (49 words) is the exception: it is a reading slide. P1-1 fixes it.
3. **Truth.** Sound.
   - No AI result is shown.
   - "Later, it could say a wrong name" is hedged and true.
   - "Teach is when it learns" matches `DoodleBench.tsx:220-231`.
   - The 4-per-name claim matches `:172-173` and `doodle-l2-teach-it.json:561`.
   - "Fix the name" is a real bench move (`DoodleTrayReview.tsx:53-58`).
   - The only drift is the name-ownership wording (P2) and the dog/cat names the bench cannot make (P1-3).
4. **Checks.**
   - `check-agree` is the best check in the deck: an act with two real traps (card 2 different-looking; cards 3 and 4 the same drawing). It needs today's names (P1-3).
   - `check-names` and `check-ready` fail R5 (P1-2, P1-1).
5. **Notes in 8 seconds.** Every note opens with KEY. Most KEY lines are 8-20 words. `remember`, `check-names` and `check-agree` run 26-29 words and describe rather than direct (P2). Every note is under 1,600 characters.
6. **G1/G2 evidence + help taken away.**
   - G1 act: in the `learned` exit check and `how-to-check`.
   - G2 sentence: in four notes, in four wordings (unify per flag a).
   - Help taken away: matches the outline. The teacher shows the check once, then checks WITH the child. It needs P1-4's bench line to be real.
7. **Layout.** All 15 shots render cleanly: no overflow, fonts ≥ 24px, and placeholders clearly dashed and footed. `check-before` (accent) and `next` are sparse, which suits statement slides. No layout defects.

---

## 6. What clears it

1. Rewrite `check-ready` so the child must find the problem (P1-1).
2. Rebuild `check-names`: remove the printed names, replace "pizza" with "fish, if I say fish to it", and replace "dog" with "house" (P1-2).
3. In the `check-agree` notes, require today's two names with the two traps kept. Remove the dog-as-name collision (P1-3).
4. Add the TEACHER-ONLY bench line saying "every" is teacher-enforced (P1-4, flag c).
5. Use one G2 sentence everywhere (flag a), and make the P2 wording swaps ("kind", "doesn't know", "your names", the take-it-out route, shorter KEY lines).
6. Separately: update objectives doc `:44` to the outline's L2 row (R7).

No re-review is needed for P2s. P1-1 and P1-2 need one look at the rewritten slides.
