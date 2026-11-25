# Deck update, 16 Nov 2026: the decks follow the SHIPPED Lessons 1–5

Suneet, 16 Nov 2026, after Lessons 1–5 shipped to production (PR #175):

> "update the learning slide on the basis of the new content shipped first, so those stay latest"

Two goals:
- Decks 1–5 become the current record of what the shipped lessons teach.
- Decks 6–10 are rebuilt on what Lessons 1–5 **actually** teach now, to a higher bar.

`BRIEF.md` still governs format, look, notes and truth rules. This file overrides the brief and the module outline wherever they disagree with what shipped.

## Source of truth
- **The shipped lessons:** `/Users/suneetjagdev/class-lab/.claude/worktrees/ttm-board-notes/client/src/data/projects/doodle-l1-meet-ai.json`, `doodle-l2-make-examples.json`, `doodle-l3-how-it-answers.json`, `doodle-l4-find-where.json`, `doodle-l5-make-better.json`.
- **Their boards and figures:** `client/src/components/concepts/DoodleM8L*Activities.tsx`, `DoodleM8L*Better.tsx` (the Better versions override the `Diagrams` ones), and `client/src/lib/doodle/m8l*Activities.ts`.
- **Extracts:**
  - `/private/tmp/claude-501/-Users-suneetjagdev-class-lab--claude-worktrees-paid-classes-grade-1-2-b56b95/98f24270-1742-4c96-95a0-ccaf32c04043/scratchpad/l6-design/shipped-l1-l5.md`: every step and teaching beat.
  - `.../scratchpad/l6-design/shipped-detail.txt`: notes, teacher points, reveals.
- **The full slide-by-slide change list for each deck** is in the brief given to whoever updates that deck. It comes from a 16 Nov comparison of every deck against the shipped lessons.

## Module-wide decisions (apply in every deck)
1. **The not-sure sign.** Children see **"Not sure"** with a flat-hand picture; teacher text says "flat hand = not sure". Never "the not-sure hand", never "wobbly hand". The three checks stay *fits / does not fit / not sure*.
2. **"Practice picture AI"** is the shipped name for the prepared AI that belongs to no one (L3 on: "Today we test a practice picture AI."). Use it. Never "Concy's AI", never "a picture AI someone else taught".
3. **"My picture AI"** = the child's own, made in Lesson 2.
   - A child keeps their own only on the same device.
   - Otherwise the lesson falls back to the practice picture AI.
   - Notes must never assume every child has their own, or that it holds Lesson 5's added example.
4. **Tiny and small drawings follow shipped L4 and L5**, not the outline:
   - Small or big, here or there: "It fills the box", so they look alike.
   - A **very** small circle CAN fool it: its line gets fat in the box, "like a blob". That is a real find.
   - A small circle can be the missing kind taught in Lesson 5.
   - So the old "Grade 2 only, never tell children small looks the same" rule is gone.
5. **The Tricky List does not exist yet.** No shipped lesson starts or names it. Lesson 8 introduces it from scratch.
6. **Wobbly** is a new word in Lesson 6. Link it to shipped L2's "Drawings can look different… They can share one name."
7. **Decide** (shipped L1): a person decides by **saying the right name**. "Naming it right is a person deciding. It doesn't fix the AI." Later lessons extend that, e.g. Lesson 7: decide whether to use an answer.
8. **Story.** The shipped lessons carry the Expo story in their story slides. Decks stay learning-only, as the brief says: no Expo, no characters. Use "a visitor" only where the outline's lesson needs another person's drawing.
9. **Don't re-teach.** If shipped L1–L5 already taught an idea, a later deck recalls it in one line, then builds the NEW part. Known repeats:
   - the dog named "cat" (L2);
   - "it gives back the name we gave it, even a wrong one" (L3);
   - "it never says maybe" (L1);
   - "it can only say the names in its examples" (L2);
   - "we only know the drawings we tried" (L5);
   - "a taught drawing is not a fair test" (L3).
10. **Checks.** Match the shipped lesson shape: a 3-question check, then a 5-question check, plus act-based checks. The right option never repeats the slide's chant. The wrong options are the real misconceptions.

## What "a higher bar" means for decks 6–10 (from building and shipping L1–L5)
- **One idea per slide,** and the slide SHOWS it. Prefer a simple, true teaching diagram over a line of text. About 70% of the slide filled; no empty bottom halves.
- **Recall slides are one slide and one line,** said in the shipped words, then the new idea.
- **"Today we will learn" and "What we learned" use the same ideas in the same words,** short enough to chant. The shipped big ideas are the model: a heading plus a 4–7 word subline.
- **Every claim about the picture AI** agrees with the engine facts and with what shipped L1–L5 showed children.
- **Notes:**
  - start with KEY;
  - then SAY / ASK (with answers) / DO / WATCH FOR (misconception + exact words) / GRADE 2 / TEACHER-ONLY;
  - US English, no em dashes, plain words;
  - name the help taken away.
- **No activities on slides.** Boards, games and paper play are designed later. A check is an act: point, sign, sort aloud.
- **Placeholders stay placeholders** ("chosen in the examples pass") where a real drawing or AI result is needed. Never print an unproven AI result.

## Specific fixes for decks 6–10 (see DECK-DIFF section B for the full list)
- **Deck 6:**
  - `wobbly-or-wrong` and `wrong-name` shrink to a recall of L2 and L3. The new idea is **wobbly vs wrong name**.
  - `reach` is reframed: "In Lesson 2 a wrong name changed one answer. Does it change EVERY answer?"
  - The main act cannot be "find a wrong name in your own examples": shipped L2 and L5 refuse clearly wrong names. The primary act is finding the wrong name in a prepared practice picture AI. "Check your own examples" stays a short, honest second act ("none found" is a good answer).
  - Opening matches shipped L5's "Next: can an example mislead it? What if an example has the wrong name?"
- **Deck 7:** builds on L1's "It never says maybe" and L2's "It can only say the names in its examples". The new part: it STILL gives one of its names for something never taught, and a person decides whether to use the answer. Remove deck 6 `next`'s "don't reveal it must answer with one of its names".
- **Deck 8:**
  - Introduces the Tricky List from scratch.
  - Saved cases exist only for own-AI children on the same device (L3 tests, L4 tricks, L5 runs). Notes must handle the practice AI ("nothing saved there").
  - The tiny reason follows decision 4.
- **Deck 9:**
  - The visitor drawing must NOT be `sam-sideways` (shipped L1's debug drawing). Use a placeholder.
  - "One test shows only that drawing" is a recall of L5, extended to other people's drawings.
  - Remove "never say small drawings look the same".
- **Deck 10:**
  - No "paper Lesson 3 result": shipped L3 saved its checks in the app, own AI only.
  - Remove "testing mine".
  - `how-learned` must not assume every child taught it in L5 and L6.

## Decisions, 16 Nov 2026 (round 2): Suneet said "go with your recommendations on all of them"
These close the 20 open questions from the cross-deck pass. They override anything above.

**Portfolio (Lesson 10)**
1. The portfolio project lives in the app's **Portfolio page**, as its own card. Sharing comes later, as a link.
2. A child with no picture AI of their own on this device (they used the **practice picture AI**) still saves their checks and finds. Each is marked "tested on the practice picture AI". Their work still counts.

**Tricky List (Lessons 8–9)**

3. The Tricky List is **on paper** for now: a class chart plus each child's own paper list. The app does not save reasons, hard tries that fit, or "not sure" cases yet.
4. The class's standard first entry is **"the turned triangle says Circle"**. Decks 8 and 9 both use it.

**Deck wording**

5. Lesson 7's never-taught drawing is the **star**. It is proven to say Triangle.
6. **The chant is "Find it. Fix the name. Teach again."** Use it everywhere; no other version.
7. Every check's label is **"Quiz time"** (the shipped wording). The act line after it, such as "Show 1, 2 or 3 fingers", stays.
8. Deck 3 keeps the practice picture AI's **six** examples on the result slides, because that is the real pack (m8l3Activities.ts) and its results are proven. A teacher-only line on the four-example slides explains the difference.
9. Deck 7 `next` is cut down to just the question. Lesson 8 introduces the three reasons from scratch.
10. "Practice picture AI" first appears in Lesson 3, as shipped. Lessons 1–2 keep "the picture AI we met".
11. Deck 10 quiz question 4 wrong answers are confirmed: "Yes, it sees like me" and "Yes, it looks for round shapes".
12. Deck 1 is trimmed: `can-be-wrong` and `sure-not-right` merge into one slide.
13. The two crowded 5-question checks (deck 6 and deck 10 `check-2`) are each split into two slides: questions 1–3, then 4–5.
14. TEACH-THE-MACHINE-MODULE-OUTLINE.md is updated to the shipped facts: tiny drawings (decision 4 above), the words table, and the Lesson 1 and 2 help columns.

**Build items for Lessons 6–10 (the app, not the decks)**

15. Lesson 6 gets a **rename-and-teach-again board**, so the child fixes the wrong name on screen.
16. Concy (LabChat) does not say "not sure". Accepted: nothing is built for it, and no note or slide may claim Concy says it.
17. "Only a checked answer makes something happen" becomes a person's habit, "I use an answer only after I check it." No slide or note claims the app enforces it.
18. Lesson 9's "other people": a remote class uses a **prepared visitor pack**, drawings made by another class or by the teacher that these children have never seen.

**Clean-up and story**

19. Removing the old storyline lessons also removes the old "Concy's practice AI" and "Concy's trays" labels and `doodle-l6-mystery`. The deck-examples tests move over to the new lessons.
20. The Expo story stays off the decks; it lives in the lesson story slides only.

## Decisions, 16 Nov 2026 (round 3): after the module curriculum study and the tool study
Suneet answered "yes to all 4, go with your recommendations". The rule he added: **"the right rail interaction needs to be awesome here, not subpar."** These override round 2 where they disagree.

1. **The tool: one growing project, "My picture AI".**
   - The training bench (shipped) stays the tool for the AI ideas.
   - A BlockLab program that USES the child's own picture AI grows by one coding idea per lesson and becomes the Lesson 10 portfolio piece.
   - The plan, lesson by lesson:
     - L1: event + sequence warm-up;
     - L2: bench only;
     - L3: repeat;
     - L4: if;
     - L5: order (test before AND after Teach);
     - L6: counter, plus the tray fix;
     - L7: events, using the checked-event block;
     - L8: a list ("add to my Tricky List");
     - L9: repeat over the visitor drawings;
     - L10: everything combined.
   - Every code step uses the real BlockLab of the demo lessons, with the stage in the right rail.
2. **Lesson 7 is a coding activity.** It uses the existing block "✅ when a checked drawing is ⭕" (`blocks-world.ts`, `WorldStage.tsx`). Only an answer a person checked makes something happen; ❌ / 🚫 leaves it still. Round-2 decision 17 (a spoken habit only) is withdrawn.
3. **The Tricky List lives in the app.**
   - The child taps a reason, or "not sure yet", on cases they saved.
   - This needs a "reason" field in the doodle ledger (a data contract, release class C).
   - Round-2 decision 3 (paper) is withdrawn.
   - Remote classes: no class chart and no crayons.
4. **Lessons 1–5 get coding in a follow-up release:** the L1 warm-up, plus the parked L3–L5 code steps.
   - The parked L5 step is strengthened so the child places the test block before AND after Teach.
   - The lesson builder scripts (`scripts/m8l3..5-build.py`) must carry the steps, or the next rebuild wipes them.

**Also from the study (apply them):**
- **L6 is rebuilt around reach.** The child predicts which drawings a wrong name will flip, runs them, fixes the name on screen, and teaches again. `find-it` and `own-check` are dropped because they repeat L2.
- **Cut repeated quiz items:**
  - "only Teach changes it" in L4, L5, L6 and L10;
  - "we only know what we tried" in L9 and L10;
  - more than one "fooled is not broken" in L9 and L10.

  Give the time to act-checks.
- **L8's three reasons are linked to L1's:** "L1: it only has the examples people gave it. Today: three ways that goes wrong."
- **The class Tricky List entry must be a drawing that STILL fools it after L5**, not the upside-down triangle the class fixed in L5.
- **The privacy rule** (never type your name, phone and so on) gets a one-line recall in L7, where Concy appears.
- **Fingers 1/2/3 for true/false and quizzes;** the thumbs signs stay for fits / does not fit only.
- **L9 idea 3** ("one test shows only that drawing") becomes a one-line recall.
- **The removal of the old lessons must KEEP:**
  - `WorldStage`, `blocks-world`, `TOOLBOX_WORLD`;
  - `DoodleCheckTrays`.
- **Vary the payoff:** the end card shows the child's own work, never the same card every lesson.

## Decisions, 16 Nov 2026 (round 4): depth against K-2 standards
The source is the depth study, measured against AI4K12, CSTA 1A, Day of AI and Code.org A–C. The full report is in the session scratchpad: depth/DEPTH-REPORT.md.

Suneet said "yes to all three, go with your recommendations". These override earlier rounds where they disagree.

**A. Seven additions, each about 2–6 minutes; no new lessons.**
1. **L9, "Does it work for everyone?"** Teach "It works for my drawings, not yours", plus one voice-helper example (it may not understand every voice). Say "works for everyone"; never use "fair" for this.
2. **L9, a picture graph of the visitor results.** Children tap the results into a picture graph (fits / does not fit per visitor drawing), then predict the next drawing from the graph. The word **"data"** is taught here, once: "Data: the things we collected. Here, our results." "Fair" is reserved for "fair test", so Deck 9 "fair and harder" becomes "harder".
3. **L3/L4, "my clue vs its way."** A person uses clues: 3 corners, round. The picture AI only finds the most alike picture. Payoff: a turned triangle still has 3 corners, so a person isn't fooled, but it looks different, so the AI is.
4. **"Where else is AI?"**
   - L4: photo search finds your dog.
   - L7: a voice speaker that answers.
   - L10: "What would you teach an AI to sort, to help people?" Ask once how people did it before.
   - Replace L5's "the kind that helps, not how many" with "The right kind helps most. Big AIs need lots of examples of every kind."
5. **"My AI notebook" page per lesson (an app item).** It fills from the child's real work, plus one tapped or drawn reflection; L10's portfolio picks from it. Decks: each "What we learned" slide's notes say what goes on today's notebook page.
6. **Parent "Ask me about…" card and an "AI spotter" home task (an app item).** Decks: one line on the `next` slide's notes.
7. **Trims:**
   - L8: three reasons plus "not sure yet". "A hard try that fit" is dropped from the children's sorting. No grade-specific notes; one check for every child.
   - L6: "reach" is taught by doing, not as a chant.
   - Swap abstract quiz items (L4 checkpoint 1 Q3 "tall and thin", L5 checkpoint 2 Q2–5) for act-checks.
   - At most about 2 new words per lesson.

**B. "Data" is taught in L9** (above).

**C. Coding stays, in K-2 shapes** (CSTA 1A covers sequences and simple loops):
- L1: **when ▶ clicked** + steps in order.
- L3: **repeat**.
- L4: **"when it's fooled"** is an event block, not an if/else.
- L5: **order** (test, Teach, the same test again).
- L6: a **tally** the child watches tick, not a variable.
- L7: **"when a checked drawing is ⭕"**.
- L8: **"add to my Tricky List"**, one action block.
- L9: **repeat 3 times** over the visitor drawings.
- L10: the whole program.

**Coding on the decks:** each lesson with a code step gets ONE learning slide that teaches its coding idea in kid words, with the blocks drawn as they look in BlockLab. It is learning only; no activity. The coding words are "program", "when ▶ clicked", "repeat", "when …" and "add to …". Count each as a new word against the per-lesson cap.

**Fixes found this run:**
- Decks 8 and 9: the Tricky List is in the app (round 3), not paper or a class chart.
- Deck 1 `ai-around-us`: "tell a friend" becomes "Hold up fingers: how many have you seen?"
- The class Tricky List entry that still fools it after L5 is the triangle **on its side** (`practice-triangle-4`; deck 5 `is-it-fixed`: "The one on its side stayed wrong"). Use it in decks 8, 9 and 10 instead of the upside-down one.

## Decisions, 16 Nov 2026 (round 5): how the coding steps work on screen
Suneet looked at the first rail storyboard and said "it becomes very bad in later lessons… the bottom interaction sucks." He approved this model ("yes to all"):

1. **Three places, one job each:**
   - **Lab tab** (full height): MAKE and CHECK. Draw, name, check fits / does not fit, tap a reason. Big pad, big buttons.
   - **BlockLab tab:** CODE. Build the program and press the ONE ▶.
   - **Right rail:** WATCH, live program output only. **No controls in the rail, ever.**
2. **The program runs over what the child already made** in the Lab: their drawings are its data. No blocks that pause for chores ("draw a new drawing" and "I check its answer" blocks are gone). The parked L3–L5 steps are reworked this way.
3. **Lesson 7:** the child runs the program (now "listening"), then checks drawings in the Lab with big buttons. The rail's world opens only when a check arrives.
4. **The rail shows ONE big thing per lesson:** the same TV plus today's one new part, never an accumulating machine.
   - The shelf of examples shows only while the AI answers (the ⭐ on the real most alike example), then gets out of the way.
   - L10 is a replay, one scene at a time.
5. **A teacher-only "step" control** (one block at a time) for shared screens; children have only ▶.

## Decisions, 16 Nov 2026 (round 6): the right rail is "the Sorting Yard"
Suneet: "better. hopefully while integrating you'll use better graphics for tv and stuff."

Reference page: rail-world/index.html.

- **The rail is one small world the program drives:** a tray of the child's Lab drawings at the top (a mailbox from L9), a BIG TV that draws its answer as a shape, and two horizontal rows below, ⭕ and 🔺. Drawings fly tray → TV → their row. No helper character.
- **It grows one part per lesson and keeps it, each in a fixed place from L1:**
  - L3: lap counter;
  - L4: "!" pocket;
  - L5: Teach counter;
  - L6: ✓/✗ scoreboard;
  - L7: gate;
  - L8: the pocket becomes the Tricky List;
  - L9: mailbox, and the scoreboard becomes a picture graph;
  - L10: nothing new.

  Parts a lesson's program does not use stay faded.
- **Minimal look:** one plain background, soft tinted rows, white cards, small pills. One instruction line; a red ring marks a bug; one hint under the blocks; ▶ only in BlockLab; no controls in the rail.
- **When building, use real, polished graphics** (the shipped AiBox/RailTv TV art and the ClassLab tokens), not the sketch shapes on the reference page.

## Decisions, 16 Nov 2026 (round 7): the yard has two sections and no scoreboard
Suneet, on the Lesson 6 screen: remove the ✓/✗ count "in top right… depict it only through the green tick… it overcrowds the top", and "add that [space], so it becomes 2 sections, first is tv and then below are the 2 trays".

- **Section 1:** the incoming tray strip, the BIG TV and its label, the lap pill (L3+) and the 📚 Teach pill (L5+).
- **Section 2:** the ⭕ and 🔺 trays, plus the "!" pocket / Tricky List (L4+). The gate (L7+) is the top edge of section 2.
- **No dead band** between the two sections.
- **No scoreboard, ever.** Right or wrong is a ✓ / ✗ on each card. The L6 "tally" marks cards.
- **In L9 the two trays become "✓ it was right" and "✗ it was wrong":** the trays ARE the picture graph where "data" is taught.
- **For yard steps, the rail's bottom bar shows no text** ("🔒 Finish the activity first"). → stays dim until the win.

Reference page updated: rail-world/index.html.

## Decisions, 16 Nov 2026 (round 8): answers to the L6–L10 plan
Suneet said "yes to all three, go with your recommendations".

1. **Portfolio, Option A now:** a signed-in project page that renders the child's saved portfolio snapshot. The public share link (Option B: a new table plus a child-safety review) comes later and links to the same snapshot.
2. **Rename the "Studio" tab to "Lab"** in Lessons 1–5, to match the Lab / BlockLab model.
3. **New L6 story art:** 4 onboarding + 4 in-lesson pictures, made with the approved recipe and shown to Suneet before the build.

Also settled from the plan's questions (Suneet may overrule):
- the real hat wording "when green flag clicked";
- "add to my Tricky List" sits under "when it's fooled", and decks 8–10 are fixed to match;
- L9 drops "a hard try that fit" and keeps 12 steps;
- L7's reward is the yard gate, so the old Ocean/fish worlds go;
- L6 uses repeat, since L3's repeat ships first;
- 📚 counts the examples the AI has;
- the Tricky List reason schema expansion rides the L1–L5 coding release (expand first, writes later).
