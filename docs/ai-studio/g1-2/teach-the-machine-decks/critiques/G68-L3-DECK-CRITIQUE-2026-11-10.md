# G6-8 critique: Teach the Machine Lesson 3 deck, "How does it answer, and how do I test it fairly?"

**Date:** 10 November 2026. Review only. No deck, doc or code was edited. No Supabase, no staging, no AI calls.

**What I read**
- Deck: `/Users/suneetjagdev/class-lab-doodle-l1/docs/ai-studio/g1-2/teach-the-machine-decks/lesson-03/project/` (`deck.json`, all 17 `slides/*.html` with notes), and all 17 `shots/*.png` (contact sheets plus full-size views of `most-alike`, `taught-drawing`, `check-2`, `test-not-teach`, `learned`).
- Contract: `TEACH-THE-MACHINE-MODULE-OUTLINE.md` rows 2, 3, 4 (lines 57-59), plus rows 5-10 for pre-teaching.
- `teach-the-machine-decks/BRIEF.md`; `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md` (decisions, L3 row line 45, build-needed line 75, engine facts lines 96-108).
- Code: `client/src/lib/trainer/engine.ts:166-190`; `client/src/lib/blockly/stages/DoodleBench.tsx:92-126, 350-470`; `DoodleBenchKit.tsx:178-187`; `DoodleTestDesigner.tsx:91-128, 214, 232`; `client/src/lib/doodle/trays.ts:25`; `client/src/lib/doodle/fold.ts:177`; `client/src/data/projects/doodle-l3-tester.json` (task `four-fair-tries`, line 389 on); `client/src/lib/trainer/inkBox.test.ts:30-42`; `tooSmall` call sites.
- Probe (my own): `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-ai-studio-grade-6-8-f0910a/a810541d-1662-4851-a4d5-78c63f3fd105/scratchpad/l3/l3-probe.mts`, run with the brief's tsx recipe. Output quoted below.

**Coordinator correction applied:** `tooSmall` is called only in the Lesson 1 puzzles (`DoodleL1Puzzles.tsx:533, 538`; no other caller in `client/src/lib`, `components` or `pages`). The L2-L10 test pad refuses only a blank drawing (`DoodleBench.tsx:370`). So in Lesson 3 a child CAN test a very tiny drawing, and below the ink floor names do flip (`inkBox.test.ts:30-42`). See P2-8.

**What I could not check**
- I did not play any board. The L3 board in the repo (`doodle-l3-tester.json`) is the older design; the deck targets a rebuild.
- Whether any board lets a child re-run one of their OWN stored examples. I searched every `classify(` call in `client/src/lib/blockly/stages/*.tsx` and found none that does (not exhaustive; not played).
- Whether a new device reloads the child's ledger from the server (not checked). I relied on the build-needed row (objectives doc line 75): "Same browser only".

---

## 2. Verdict: PASS with fixes

The engine story is true, and the deck never says a taught drawing "comes back right". It keeps "which example" out of every question. It keeps L4 (turning, stretching) and L6 (wrong-named examples) out. The G2 sentence is the outline's, word for word. Two things are wrong with the design. First, "Testing does not teach it" is built up into a third numbered objective with its own slide and check, so the one causal chain (most alike, so a taught drawing gives back the name we gave it, so a fair test is a new drawing) is drawn as three equal ideas, and its middle link is missing from both "Today" and "What we learned". Second, the Grade 1 evidence for the routine cannot be seen, and two notes send the teacher to live demos that have no app path. No P0.

---

## 3. Findings

### P0
None. Every claim about the picture AI agrees with `engine.ts:166-190` (k = 1 at every Doodle call site) and with the probe below.

### P1

**P1-1. `today`, `learned`, `test-not-teach`, `check-3`, `deck.json` section s4: "testing doesn't teach it" is a whole objective, and the chain's middle link is missing.**
- `today.html:14` shows it as numbered idea **3**. `deck.json` s4 says "Objective 3". It gets a teaching slide (`test-not-teach`) and a 4-line check (`check-3`). The design intent says it is ONE line.
- `today.html:18` KEY says "Three ideas in one chain". That is false: idea 3 is not caused by ideas 1-2. The `learned` slide's arrow (1 to 2 only) shows this too.
- The link the lesson hangs on, "a taught drawing gives back **the name we gave it**", is not on `today` at all. On `learned` it is only "A taught drawing just finds itself." (`learned.html:13`). "Finds itself" is abstract for a 6-year-old, and it drops "the name we gave it, right or wrong", which is the whole reason a taught drawing is no test.
- **Why it matters:** a 6-year-old remembers what is numbered and chanted. Three equal ideas plus a routine is four things. The point is one chain: "so ... so ...". Two slides spent on idea 3 come out of the time for `your-turn`, which is the Grade 1 act.
- **Fix:**
  - `today` cards: **1** "It finds the most alike example. It says its name." **2** "So a taught drawing gives back the name we gave it." **3** "So a fair test is a new drawing." Put arrows between all three. Under them, unnumbered: "Testing does not teach it. Only Teach does." Then the habit line.
  - `today` KEY: "One chain: most alike example, so a taught drawing gives back our name, so a fair test is a new drawing."
  - `learned`: the same three linked cards. Card 2 sub-line: "Right name or wrong name." Keep "Testing does not teach it. Only Teach does." as one line next to the habit line.
  - Cut `check-3`. Keep `test-not-teach` as one slide, but move it to just after `your-turn`, titled "Did our test change it?". Ask one thumbs question there: "We tested it again and again. Did it change?" (No.) Line 4 of `check-3` ("I make a new example and press Teach" = Yes) echoes the chant "Only Teach", and with three "No" lines before it the pattern gives the answers away (R5).
  - `deck.json`: change s4's description so it no longer says "Objective 3".

**P1-2. `your-turn` (and the `learned` exit): no one can see the Grade 1 evidence for the routine.**
- `your-turn.html:31`: "Keep it in your head, or whisper it into your hand and close your fist." `your-turn.html:34`: "Ask 3 children to say all three parts."
- **Why it matters:** the outline's G1 act is "fills in the three-part routine for one new drawing" (outline line 58). A thought kept in the head cannot be seen, and it is easy to change after the answer, which is the very habit the slide is trying to stop. Only 3 children ever show the routine. The teacher can't tell who else has it.
- **Fix:** make the thought an act that everyone shows BEFORE the run. "Show me the name you think it will say: arms in a circle for Circle, fingers in a triangle for Triangle. Hold it. 3, 2, 1, show!" Then run, chorus "It said ___", then fits / does not fit / not sure hand signs. Replace line 4 with: "Each child says the three parts to a partner. Walk around and listen to 5." For the activity, add: "Paper fallback: a three-box mat. Draw the shape you thought, the shape it said, and circle the sign."

**P1-3. `taught-drawing` TEACHER-ONLY and the `learned` IF line send the teacher to a live demo with no app path. Improvising it would teach the opposite of `check-2`.**
- `taught-drawing.html:31`: "Candidate for the examples pass: re-test one of the class's own examples live". `learned.html:29`: "start next class by testing one of their own examples and showing it gives back the name they gave it."
- The test pad takes new ink only. No `classify(` call site re-runs a child's stored example (searched `stages/*.tsx`; not played). There is also no pinned test of "an example finds itself", which R4 needs before a result is shown as real. The only near match is a code comment (`inkBox.test.ts:34`).
- **Why it matters:** a teacher who wants to show it will draw the example again by hand. That is a NEW drawing, the exact mix-up `check-2` drawing B is there to correct. The answer will probably match anyway, so the demo will "work" for the wrong reason.
- **Fix:** `taught-drawing` TEACHER-ONLY: "Never redraw an example to show this. A redrawn copy is a new drawing. The examples pass supplies a prepared result." Rewrite the `learned` IF line the same way: "...start next class with the prepared 'taught drawing' picture again, then do the `check-2` sort." Dependency for the examples pass: pin a test. My probe gives the facts to pin:
  ```
  doodle-l1-teacher: retest l1teach-circle-1..3, l1teach-triangle-1..3: each says its own name via itself 1.000
  doodle-practice:   retest practice-circle-1..4, practice-triangle-1..4: each says its own name via itself 1.000
  wrong-name l1teach-circle-1 taught as triangle: says triangle via l1teach-circle-1 1.000
  wrong-name practice-circle-1 taught as triangle: says triangle via practice-circle-1 1.000
  ```

**P1-4. `your-turn` TEACHER-ONLY (builder flag a): the device check comes last in a 1,672-character note, has no fallback, and "quietly" is inaccurate.** See ruling (a) for the full wording.

### P2

1. **`real-test`, title, `real-test.html:2`:** "Which one is a real test?" The next slide's chant says "fair test". Use one word for one thing: "Which one is a fair test?" The slide also shows both answers at once under a question title. Either reveal the second card on click or make the title a statement.
2. **`real-test.html:23` WATCH FOR:** "It only got it 'right' because it found itself." This still calls it right. Use: "It only gave back the name we gave it, because it found itself. A new drawing shows what it really does."
3. **AI-as-person traces in the notes.** `most-alike.html:26`: "It doesn't see drawings the way you do." Use: "It doesn't compare drawings the way you do." `compare.html:25`: "or think about the drawing like you do". Use: "It doesn't count corners like you do."
4. **`check-2` placeholder spec (`check-2.html:25`):** A = example 1 and D = example 3 put each copy in the same end position as its example. Children can match by position. Swap them (A = copy of example 3, D = copy of example 1). See ruling (c) for B.
5. **`taught-drawing`:** the "same one!" card shows no drawing, so the slide never SHOWS that the two are the same drawing. Placeholder line: "The examples pass shows the identical drawing in the test box and in the starred example."
6. **Example counts change between teaching pictures:** 4 on `last-time` and `test-not-teach`, 6 on `compare`, `most-alike` and `taught-drawing`, 3 on `check-2`. Lesson 2 made 4 + 4 (objectives doc line 44). Ask the examples pass to use one set throughout.
7. **`routine` / `watch-me`:** these show a clear new drawing (correct per the in-between rule), so all three parts will usually match. Add to the `watch-me` notes: "Today they may all match. That's fine. The habit is keeping them apart." Without this, "They can all be different!" promises something the class will not see.
8. **Tiny drawings (coordinator correction).** The L3 pad does not refuse tiny ink (`DoodleBench.tsx:370` checks only `blank`; `tooSmall` lives only in `DoodleL1Puzzles.tsx:533, 538`). Below the floor, names flip (`inkBox.test.ts:30-42`), e.g. guest-tiny-1 goes to Triangle on `doodle-l1-teacher`. In the activity a child may draw tiny and get a surprising answer. Add to `your-turn` DO: "Draw it so it fills most of the pad." Add a WATCH FOR: "A very tiny drawing gets a surprising answer: record it honestly (does not fit). Don't explain why today." Do not say "size doesn't matter" (R2).
9. **`check-1` line 3 is 15 words of double hypothetical** ("We taught a drawing with a wrong name. Test it: it says the right name."). That is heavy for Grade 1. Shorter: "We gave a drawing the wrong name. It says the right one." (No.)
10. **App dependencies, not deck defects (R6):**
    - the L3 board labels the AI "Concy's AI" / "Your AI" (`DoodleTestDesigner.tsx:116, 214`; `DoodleBenchKit.tsx:187`), and its catch-up says "Try my practice AI" in Concy's voice (`DoodleTestDesigner.tsx:124`). This conflicts with R3 and Decision 1.
    - the current `four-fair-tries` board asks "what did you draw" (`declare: true`) and has no prediction slot, so "What I thought" is not recorded, and the declare step could be confused with it.

---

## 4. Rulings on the builder flags

**(a) Own AI may not load.** Code: the L3 board takes `world.currentModel` (`DoodleTestDesigner.tsx:94`), which is simply the newest model on record (`fold.ts:177`).
- With an empty ledger (new device), the child sees "No AI yet. Try my practice AI." and a big "Use Concy's practice AI" button (`DoodleTestDesigner.tsx:122-126`; same in `DoodleBench.tsx:394-402`).
- If the newest model is Lesson 1's prepared one, the guess window is labelled "Concy's AI" (`DoodleTestDesigner.tsx:116, 214`; `DoodleBenchKit.tsx:178-187`). The "Remembers N drawings" pill is hidden in activity layout (`DoodleBench.tsx:103-105, 124`).

So it is not silent, but a 6-year-old will press the button and not notice. **Ruling:** a teacher-only check IS enough for L3, because every L3 idea (most alike, fair test, the routine) is true on any picture AI. But the note must be a fallback, not just a check, and it must come before class, not last. Replace `your-turn.html:39` with a line near the top:

> "BEFORE CLASS: open each child's test board. It must say 'Your AI'. If it says 'No AI yet' or 'Concy's AI', that child is on a practice picture AI today (it loads only in the same browser). Don't let them press the practice button alone. Say: 'Today you're testing a practice picture AI, not yours.' For that child, their own Lesson 2 drawings are NEW drawings to it. Paper fallback: the three-box mat."

Change "quietly show" to "show a practice picture AI instead".

**(b) "Most alike to the AI" is told, not shown.**
- My probe confirms the candidate on `doodle-l1-teacher`: `trick-upside-down: says circle | top3 l1teach-circle-2/circle 0.471 > l1teach-circle-1/circle 0.462 > l1teach-circle-3/circle 0.409`.
- **Ruling:** keep it a teacher line plus the one on-slide signpost. Do NOT show this case in L3. It is a turned drawing, which is exactly what L4's child discovers by designing the hard drawing with "no choices offered" (outline line 59). The deck itself forbids hints about turning (`next` notes). Its two nearest examples are also a near-tie (0.471 vs 0.462), so it would tempt a "which example" question.
- Told-only is acceptable here because no G1 check tests it (`check-1` does not) and it is not in the G2 sentence (R4).
- Add to `most-alike` notes: "Told today, not shown. Lesson 4 shows a real case."

**(c) `check-2` depends on the examples pass.**
- **Ruling:** fair and faithful to the G1 act, on conditions. The labels don't echo the chant. B's wrong answer ("looks alike, so taught with") is the real mix-up, not a straw man. It checks spotting, not the reason, but the G2 ASK carries the reason. That is acceptable.
- It gives answers away unless the examples pass:
  1. breaks the position cue (P2-4);
  2. makes B differ from example 2 by its own strokes (a different hand-drawn copy). It must NOT differ by size, position or turning: size and position are stretched away by the AI (L4 territory), and turning pre-teaches L4;
  3. draws the cards at least 280px wide on the 1920 canvas. Today's dashed boxes are about 200px (`10-check-2.png`), too small to tell "same" from "nearly the same" at the back of a room.
- Write all three into `check-2.html:25`.

**(d) Objectives doc L3 row is stale (R7).** `TEACH-THE-MACHINE-LEARNING-OBJECTIVES.md:45`:
- has the old question ("How can I test it fairly?") with no "how it answers";
- uses "teaching card" (replaced by "example", outline lines 16, 98);
- has no most-alike mechanism;
- has a different G2 ("explain why testing an old teaching card is less useful").

Its build-needed wording ("silently falls back", lines 45 and 75) is also imprecise (see a). **Ruling:** this is a doc-update item for the G1-5 owner. The deck rightly follows the outline (the G2 sentence matches outline line 58 exactly). Not a deck defect.

---

## 5. The 7 questions

1. **Fidelity.** Every part of the outline row is there: compare (`compare`), most alike to the AI (`most-alike`), taught drawing gives back the name you gave it (`taught-drawing`), fair test (`real-test`, `fair-test`), testing doesn't teach (`test-not-teach`), the routine (`routine`, `watch-me`, `your-turn`). The G1 act is `check-2` + `your-turn`. The G2 sentence is verbatim. Builds on L2 (`last-time`) and sets up L4 (`next`). The miss is weight and shape: the one-line idea is a full objective, and the chain's middle link is missing on `today` and `learned` (P1-1).
2. **G1 level.** Mostly yes: 8-60 words per slide, one idea each, big diagrams. "Finds itself" (P1-1) and `check-1` line 3 (P2-9) are the hard spots.
3. **Truth.**
   - No false engine claim.
   - Grep of all slides: "the right name" appears only as `check-1` line 3, a statement the answer key marks "No".
   - No "which example" question anywhere. Notes forbid it at `most-alike`, `check-1`, `routine`, `watch-me` and `your-turn`.
   - "Testing doesn't teach" is true: Guess only classifies (`DoodleBench.tsx:411`). Judging stores the test drawing as `drawnAs: "test"` (`DoodleBench.tsx:463`), and Teach uses only `drawnAs === "train"` cards (`trays.ts:25`). So `check-3` line 3 ("thumbs down doesn't teach it") is true too.
   - No L4 pre-teaching (the stretching is kept TEACHER-ONLY at `compare`, and `next` forbids hints). No L6 pre-teaching (a wrong name stays hypothetical). No tiny, no Concy.
4. **Checks.** `check-1`: good; line 1 is the real misconception. `check-2`: fair on conditions (ruling c). `check-3`: echoes the chant, and its No-No-No-Yes pattern gives the answers away; cut it (P1-1).
5. **Notes in 8 seconds.** All 17 start with KEY. Most KEYs are good. `today`'s KEY is wrong (P1-1). `your-turn` is 1,672 characters with its one operational must-do last (P1-4).
6. **G1/G2 evidence + help taken away.** G2 evidence is fine (the sentence is said aloud at `fair-test` and `learned`). G1 sort evidence is fine (`check-2`). G1 routine evidence is not observable (P1-2). Help taken away is stated clearly (`your-turn` HELP WE TAKE AWAY, `check-2`).
7. **Layout.** All 17 screenshots are clean, with no overflow or cut-off text. The one accent slide is `fair-test`. The weak spot is `check-2`: the cards are small for a same-or-different task and the bottom third is empty, so there is room to enlarge them (P2, ruling c).

---

## 6. What clears it

1. P1-1: rebuild `today` and `learned` as the three-link chain with "Testing does not teach it" as one unnumbered line; cut `check-3`; move `test-not-teach` after `your-turn` with one thumbs question; fix the `today` KEY and `deck.json` s4.
2. P1-2: the hand-shape thought before the run, partner talk-through, and a paper mat.
3. P1-3: "never redraw an example" in `taught-drawing` and `learned`; a pinned engine test before any "finds itself" result is shown.
4. P1-4: the before-class device check with its fallback, at the top of the `your-turn` notes.
5. Write ruling (c)'s three conditions into the `check-2` placeholder.

The P2s can go to a follow-up list. None blocks.
