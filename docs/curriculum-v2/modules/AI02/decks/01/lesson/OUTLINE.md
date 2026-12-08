# AI02-N01 Meet the guessing machine: lesson outline (draft 4)

## Draft 4: what changed after the playtest (Suneet, 2026-12-08)

Claude played the built lesson end to end (a child making mistakes at 1366×768; iPad 1180×820 and 1024×768; a short
1100×600 laptop) and rated it 6.5/10. Suneet approved these fixes ("yes, make all the fixes, hold paintings"). The built
lesson (`client/src/data/projects/ai02-n01-guessing-machine.json` on `agent/ai02-n01-app`) is the source of truth for
every line on screen; the step sections below are draft 3 wherever this list changes them.

1. **The rule machine cannot see.** Draft 3's rule machine read a triangle on its side correctly while the learned
   machine got it wrong, so the lesson taught "rules are always right, AI is wrong". Now every screen shows a person
   telling the rule machine the drawing's name ("🧑 Triangle"), and nobody telling the learned machine. Step 2 gets a 5th
   beat, "Nobody says its name?": the rule machine cannot answer. That answers the opening question on screen. The
   unplugged step: the teacher says each drawing's name aloud (the person who tells the rule machine). The final quiz's
   question 5 now tests it: "Nobody says its name. Which machine can still answer?" (it replaced a repeat of quick-quiz
   question 3).
2. **The example the child picks matters.** Step 5 offers 1, a triangle standing up, and 2, a triangle on its side like
   the tricky drawing. Example 1 does not help: the learned machine still says Circle (its most alike example is still a
   circle; pinned by `ai02n01.test.ts`, gap ≥ 0.05). The child taps "Neither", adds example 2 too, asks again and sees it
   change. Example 2 helps at once. "Why did it change?" now says the new example lies on its side, like our drawing,
   and shows that the standing-up one still said Circle.
3. **Bigger drawing pad** on step 9 (250 instead of 167, before the play scale) and bigger words in the step 2 pictures.
4. **Wording.** "Does it fool her picture AI" is gone (no he or she for the teacher). Step 4's reveal names the machine
   that is wrong: "The learned machine says Circle. It is wrong: it is a triangle." The end picture shows one machine, so
   its line is "You met the guessing machine!" until the new painting.
5. **Timing: 54 minutes, 12 steps.** Step 11 (the class Tricky List) is folded into the last minute of step 9 (the
   teacher re-tests up to 2 drawings that fooled it); step 7 is 3 minutes and step 10 is 4.
6. **Missing links.** Step 9: when a drawing fools the AI, the board says "It fooled the AI! Tell your teacher for our
   Tricky List." Step 8's board says whether the guess and the answer were the same or different.

Not changed: the four paintings (briefs only, held until Suneet names a budget); the catalog placement and published
status (open for Suneet). The approved slides (PR 189) differ from the app on the example choice, step 11 and the rule
machine's person; the app is what children see.


Status: outline for Suneet's review, after three pressure tests (learning and truth, classroom, engineering; section
"Pressure tests"). Built from the approved teaching deck (PR 189, `decks/01`) and the approved module plan
(`MODULE-PLAN.md` section 5, N01). About 55 minutes on a live video call, each child on their own device; a pacing
guess until a class tries it. Every step has at most 5 beats (a quiz's start card is not counted). Rail titles are at
most 23 characters.

- **Central question:** "How can a machine guess, if nobody told it the answer?"
- **New capability:** tell a machine that follows a rule a person wrote from one that learned from examples, and say one
  way a person learns differently (S12); guess what an AI will say before checking it, and say it can be wrong (S13).
- **What the child shows:** on their own device, which machine changed its answer after they added an example, and why
  (marked); a guess and a check on the real picture AI; finding the one wrong answer among three.
- **Prior knowledge, in general words only:** a computer does what you tell it. No earlier lesson or module is named on
  screen (rule, 2026-12-08).
- **What N01 saves:** nothing of the child's (the plan: N01 adds nothing to My Picture AI). The class Tricky List lives on
  the teacher's screen. The summary is the big ideas, not the child's work. Every screen says only what really happens.
- **Next time:** "You teach your own picture AI."

| # | Step (rail title) | Anchor / tag | Min | Beats |
| --- | --- | --- | ---: | ---: |
| 1 | Two new machines | Introduction (anchor 1) | 3 | 4 |
| 2 | The rule machine | Learn (puzzle, then "nobody says its name") | 5 | 5 |
| 3 | Be the rule machine | Unplugged (anchor 2) | 5 | 3 |
| 4 | The learned machine | Learn | 5 | 4 |
| 5 | Add one example | Learn (one board) | 7 | 3 |
| 6 | Quick quiz | Quiz, 3 questions (anchor 4) | 3 | 3 |
| 7 | You learn other ways | Learn | 3 | 3 |
| 8 | Guess, then check | Learn | 5 | 5 |
| 9 | Your turn: draw | Puzzle (Studio board) | 7 | board |
| 10 | Find the wrong answer | Debug (anchor 3, Studio board) | 4 | board |
| 11 | Final quiz | Quiz, 5 questions (anchor 5) | 4 | 5 |
| 12 | What we learned | Summary (anchor 6) | 3 | 3 |
| | **Total (draft 4)** | | **54** | |

Draft 4: step 2 has 5 beats; step 7 is 3 minutes; draft 3's step 11 (Our class Tricky List, 2 min) is the last minute of
step 9.

**Cut list for the teacher (in the teacher brief), if time runs short:** 1) step 11 becomes one line at the end of step
10; 2) skip the robot check in 7.3 (final question 4 covers it); 3) step 9 stops after one drawing. That gives about 52.

**Hands-on:** the child acts (a sign, a tap, a drawing, talking when called) in every step. No more than two beats in a
row are only listening. Signs (plan section 7): thumbs up (fits), thumbs down (does not fit), hand side to side (not
sure); 1 or 2 fingers by the face for a choice, and the slide shows the number on each option (1 = circle, 2 =
triangle; 1 = the rule machine, 2 = the learned machine). No pointing at the screen, no left or right. **Talking is
whole-class:** the teacher calls 2 or 3 children by name. Never breakout rooms.

## 1. Two new machines · 3 min · Introduction

Painted, full-bleed scenes with one short line each, read by the teacher. A bright lab or the children's own homes, as on
a call; no classroom of desks. Machines are plain boxes: no arms, faces, eyes or legs.
1. STORY: A big box comes for our class! (stand-in until the new picture: the live `box-arrives.jpg`)
2. STORY: "One has a rule card. One has a tray of drawings." Two plain boxes: the rule card in a slot on the front; the
   other with a tray of drawings on top, beside a screen. **Sign:** "Which one can guess? 1 or 2 fingers." (a prediction,
   answered in step 4)
3. STORY: "Everyone gets drawings ready." Children at home with paper circles and triangles.
4. QUESTION CARD: "How can a machine guess, if nobody told it the answer?" The teacher takes 2 ideas aloud.

## 2. The rule machine · 5 min · Learn

1. BRIDGE: "A computer does what you tell it, **step by step**: click the pencil, click red, draw a circle." (the live
   `m8l1-steps` diagram, which shows exactly this). **Sign:** "Does it do it every time? Thumbs."
2. CONCEPT: "This machine follows a **rule** a person wrote." The rule-machine picture: a drawing goes in, the rule card
   ("Circle means Go. Triangle means Stop."), out comes Go.
3. EXPLAIN: "It does **exactly** what the card says. It cannot change the card." **Sign:** "Can it change its own card?
   Thumbs." (down)
4. PUZZLE: "What will the rule machine say?" A triangle goes in. Three answers: **Stop** · Go · It picks by itself.
   Feedback for each wrong pick: Go: "Look at the card: Triangle means Stop." It picks by itself: "It cannot pick. It
   follows the card a person wrote."

**Teacher key:** the answer comes from the card. Nobody's rule is changed by a drawing.

## 3. Be the rule machine · 5 min · Unplugged

One route, for every child at home. The teacher stops sharing, so her camera is big.
1. SETUP: The screen shows the rule card big. One child, called by name and unmuted, is the rule machine and reads the
   card from their own screen.
2. PLAY: The teacher holds up 4 paper drawings she prepared, one at a time: a circle, a triangle, a circle with a happy
   face, a triangle on its side ("still a triangle: Stop"). The rule machine says Go or Stop. Everyone shows thumbs:
   "Did it follow the card?" Swap the rule machine twice.
3. DEBRIEF: "Did the rule machine follow the card every time? Could it change its own card? Who wrote the card?" (A
   person.)

**Materials:** 4 paper drawings for the teacher (listed in the teacher brief). Only circles and triangles: the card has
no rule for anything else. **Evidence:** the called children follow the card; everyone signs. The step is marked
hands-on and off-screen.

## 4. The learned machine · 5 min · Learn

1. CONCEPT: "This machine **learned from examples**." The six examples (3 circles named Circle, 3 triangles named
   Triangle) and the plain box: captioned "The learned machine". **Teacher question:** "Where is its rule card?" (It has
   none.)
2. CONCEPT: "An **example** is a drawing with its right name." One drawing + its name card = an example. "Nobody wrote it
   a rule. A machine that learns from examples is an **AI**."
3. WORKED EXAMPLE, "Same drawing, two machines": a triangle on its side (pointing left). **Sign first:** "Circle or
   triangle? 1 or 2 fingers." The children show 2. Then: rule machine (a person looked: triangle, so Stop); learned
   machine finds its **most alike** example: a circle. So it says **Circle**. "That is wrong!" (probe:
   `practice-triangle-4` turned left on the prepared AI: Circle, gap 0.081)
4. LET'S TRY: "Can we help the learned machine? We will give it one more example."

**Teacher note:** "The point is where each answer comes from, not which machine is better."

## 5. Add one example · 7 min · Learn

One board on each child's own device (NEW: `ai02n01-add-example`). It is one interaction, so its parts share what the
child picked. Every child picks for themselves: both choices work.
1. INTRO: "Which example do we add? Pick 1 or 2." Two triangles on their side, both named Triangle:
   1 = `doodle-l6-sneaky/sneaky-triangle-1` turned left; 2 = `doodle-l1-name-check/l1n-guest-triangle` turned left.
   Nothing is taken out.
2. THE BOARD, four parts, one at a time with a step track:
   1. **Pick:** tap 1 or 2. It slides into the learned machine's tray.
   2. **Guess (a prediction, not marked):** "We show both machines the same drawing again. Which one will change its
      answer?" 1 = the rule machine, 2 = the learned machine.
   3. **Ask both again:** the rule machine: Stop, then Stop (its card did not change); the learned machine: Circle, then
      **Triangle**. Computed live by the real engine on the child's pick (Triangle, gap 0.394 for 1 or 0.445 for 2;
      upright, neither would change it, so the drawings stay on their side).
   4. **Which one changed? (marked):** 1 or 2. Feedback for 1: "The rule machine said Stop both times. Its card did not
      change."
3. WHY: "Now the drawing is most alike to our **new example**, named Triangle. So it says Triangle. The learned machine
   decides from its **examples**." **Class talk:** "Why did it change?" (2 or 3 children, by name; listen for "it got a
   new example").

**Teacher key:** the learned machine decides from its examples; the rule machine from its card. **Teacher stretch:** "How
could the rule machine change? A person writes a new card."

## 6. Quick quiz · 3 min · 3 questions

Native quiz. Start card: "Quiz time · 3 questions · Start".
1. "Could the rule machine change its own card?"
   - **No: a person wrote the card.** · Yes: it changes it by itself. · Yes: when it sees new drawings.
   - Feedback: "by itself": "It cannot. It only follows the card." "new drawings": "Drawings do not change the card. Only
     a person can."
2. "Where did the learned machine get its answers?"
   - **From drawings with names.** · From a card a person wrote. · A person tells it each time.
   - Feedback: "a card": "That is the rule machine. The learned one has no card." "tells it each time": "Nobody told it.
     It answers from its examples."
3. "We added one example. Which machine could change its answer?"
   - **The learned machine.** · The rule machine. · Both machines.
   - Feedback: "rule machine": "Its card stayed the same, so it said Stop again." "Both": "Only the learned machine got
     the new example."

## 7. You learn other ways · 4 min · Learn

1. CLASS TALK: "What can you do that the learned machine cannot?" A triangle with its 3 corners marked on the corners
   (adapted `m8l4-clue-way`, no Practice tag). The teacher calls 2 or 3 children.
2. REVEAL: "I can **ask**: 'Is this a triangle?' I **know** a triangle has 3 sides and 3 corners. Turn it, and it is still
   a triangle." **Your turn (class talk):** "Tell us one way YOU learn."
3. QUICK CHECK (signs): "It is a robot." / "It feels sad when it is wrong." Thumbs, one at a time. Then: "Both do not
   fit. It is a program. It finds the most alike example and says its name. It feels nothing."

## 8. Guess, then check · 5 min · Learn

1. CONCEPT: "The **picture AI** on your device is a learned machine too. It has the 6 examples, not our new one." The
   same six-example picture, with our added triangle greyed outside the tray.
2. ROUTINE: a four-part strip: **Look** · **My guess** (1 finger: Circle, 2 fingers: Triangle) · **The AI says** ·
   **Check**: does its answer fit the drawing? (NEW strip, or the live `m8l3-habit` with "My guess")
3. DO IT TOGETHER: tap a new drawing in, guess, see the real answer, check (the live `m8l1-ask` board: a new circle and a
   new triangle, both answered right).
4. CAN IT BE WRONG?: "Our turned triangle." **Sign first** (1 or 2 fingers). Then the answer appears: Circle. Thumbs
   down: "Does not fit. It was wrong." "An AI can be wrong. A **person** checks." (adapted `m8l1-look-closely`: the answer
   stays hidden until the reveal; captioned "Our turned triangle")
5. THE TRICKY LIST: "The **Tricky List** keeps drawings that fooled it. Our first one: this turned triangle." (NEW
   diagram, the same on every screen)

## 9. Your turn: draw · 7 min · Puzzle (Studio)

Instruction: "Draw a circle or a triangle, big. Guess. Then see what the AI says." A Studio board (adapted
`m8l3-test-mine`, as an `m8l3-…` key) on the prepared picture AI, never an older lesson's AI.
- Each round: draw (big) → **My guess** (Circle or Triangle only; no "not sure" guess, so the guess cannot be skipped) →
  **See what the AI says** → **Check:** 👍 Fits · 👎 Does not fit · 👋 Not sure → if it does not fit, "What is it really?"
  Circle or Triangle.
- The step is done after **1 round**; rounds 2 and 3 are optional. The teacher calls time at 6 minutes.
- No hint says "saved" or "fair" (nothing is saved on the prepared AI; "fair" is kept for a later lesson). After
  "Does not fit", the hint says "You decide: it's a Triangle. Saying it does not change the picture AI. Only a new
  example can." (not "Teach", which is the next lesson's). No "Something else" option.
- **Teacher notes:** "Tiny drawing? 'Draw it big and test again.'" "Did it get one of yours wrong? Thumbs down. Remember which way the
  point went, and tell us in step 11." Fast finishers: "Test one more circle or triangle. Show your guess first." (Making a drawing to fool it
  is lesson 4's job.)

**Evidence:** the board's notes in the teacher's view: each round's guess, the AI's answer and the child's check.

## 10. Find the wrong answer · 5 min · Debug (Studio)

The live `m8l1-check-answers` board, as a variant with new drawings (an `m8l1-…` key). One drawing at a time, a 1-to-3
step track. The child checks each answer: 👍 Fits or 👎 Does not fit. On the wrong one: "You decide. What is this drawing?"
Circle or Triangle (the live board's words). The step passes only when the child finds the wrong answer and names it.
1. `check-circle` → Circle (fits; the live board's, pinned by its test)
2. `doodle-l6-silly/silly-2` turned right → **Triangle** (fits: a turned triangle it gets right, gap 0.084)
3. `doodle-l6-silly/silly-1` turned left → **Circle** (wrong; never seen before in this lesson; gap 0.110)

Debrief (teacher note): "Did you check the other two as well? A person checks every answer, even when most are right."

## 11. Our class Tricky List · 2 min · Learn

1. LIVE RE-TEST (teacher's shared screen): "Did the AI get one of yours wrong?" The teacher picks up to 3 children,
   asks how they drew it ("Which way did the point go?"), draws it big on step 9's board on her own device (reset first;
   up to 3 rounds) and shows the real answer. It counts for our list only if it fools her AI too. If not: "It got mine
   right!" Only big, clear circles and triangles.
2. OUR LIST: the Tricky List picture (the same on every screen) shows our turned triangle. The teacher names any drawing
   that fooled her AI in 11.1 ("Maya's triangle fooled it too") and may sketch it on paper and hold it to her camera. No
   screen stores the class's finds.

**Honest path:** if nothing fooled it, the list has the turned triangle only. The list is the teacher's (the prepared
AI's), not the child's: the child's own list starts in a later lesson.

## 12. Final quiz · 4 min · 5 questions

Start card: "Quiz time · 5 questions · Start".
1. "Before the AI answers, what do you do?"
   - **I guess what it will say.** · I wait to see what it says. · I copy my partner's answer.
   - Feedback: "wait": "Guess first! Then you can check your guess." "copy": "Make your own guess. Then check."
2. (picture: our turned triangle, drawn from the lesson's own drawing, a small quiz-picture change in the new code; the
   caption says "The AI said Circle") "What is true?"
   - **The AI was wrong.** · The drawing is a circle now. · It was fast, so it is right.
   - Feedback: "a circle now": "Its answer does not change the drawing. Count the corners: 3." "fast": "Fast does not mean
     right. A person checks."
3. "What can you do that the learned machine cannot?"
   - **Ask: "Is this a triangle?"** · Find the most alike example. · Say one of its names.
   - Feedback: "most alike": "That is what the learned machine does." "its names": "It does that too. You can also ask."
4. "Is the picture AI sad when it is wrong?"
   - **No: it is a program.** · Yes: it feels sad. · A little: it is alive.
   - Feedback: "sad": "It feels nothing. It finds the most alike example." "alive": "It is not alive. It is a program."
5. "Which machine decides from examples?"
   - **The learned machine.** · The rule machine. · Both machines.
   - Feedback: "rule": "The rule machine follows its card." "Both": "Only one has examples. The other has a card."

The quiz pictures show drawings only, never a printed answer on the figure (the caption states it).

## 13. What we learned · 3 min · Summary

1. CELEBRATE (painted): children at home, waving, the two plain machines on a big screen with our Tricky List.
2. THE BIG IDEAS: "How can a machine guess? It finds its most alike example and says its name." Then four lines: a rule
   machine does what a person wrote; a learned machine answers from its examples, and a new example can change its
   answer; I guess, then I check: an AI can be wrong; I learn in more ways: I can ask.
3. NEXT TIME (painted): "You teach your own picture AI." (the live `we-each-make.jpg`)

## The one new board: storyboard for Suneet's OK (LESSON-RULES section 4)

`ai02n01-add-example`, step 5. What it teaches: only the learned machine's answer changes when it gets a new example.
Why it might confuse: two machines and two choices on one screen; so it shows one part at a time.
- **Frame 1:** the two machines side by side (rule card in a slot; tray of six on top). Below: two numbered triangles on
  their side. "Pick 1 or 2." Tap one: it slides into the tray (seven now).
- **Frame 2:** the test drawing (triangle on its side) above both machines, answers hidden. "Which one will change its
  answer? 1 or 2." (a guess, not marked)
- **Frame 3:** both answer: the rule machine "Stop", then "Stop"; the learned machine "Circle", then "Triangle", its new
  example lit. "Which one changed? 1 or 2." (marked) → "Yes! It got a new example."

## Pictures

| Picture | Where | Kind |
| --- | --- | --- |
| A box comes for our class | 1.1 | Painted, new (stand-in: live `box-arrives.jpg`) |
| Two plain machines: rule card in a slot; tray and screen | 1.2 | Painted, new |
| Children at home with paper drawings | 1.3 | Painted, new |
| Celebration at home, machines on a big screen | 13.1 | Painted, new (stand-in: live `you-did-it.jpg`) |
| Next time | 13.3 | Live `we-each-make.jpg` |
| Rule machine, learned machine, same drawing, why it changed, Tricky List, big ideas, guess strip | teaching beats | Coded diagrams, with the real probe-checked drawings |

Four new paintings, each needing an image brief and a budget OK before any generation. With `.webp` twins.

## Implementation map

| Step | Pieces | Verdict |
| --- | --- | --- |
| 1 | story beats; question card | NEW art (stand-ins exist) |
| 2 | `m8l1-steps`; `ai02n01-rule-machine`; 3-option question beat | REUSE + NEW diagram |
| 3 | rule card shown big (`ai02n01-rule-card`); off-screen, hands-on flag | NEW diagram (small) |
| 4 | `m8l1-its-examples` captioned "The learned machine"; `ai02n01-same-drawing` | ADAPT + NEW diagram |
| 5 | board `ai02n01-add-example`; `ai02n01-why-changed` | **NEW board** + NEW diagram |
| 6, 12 | native question beats; `DoodleQuizFigure` drawings only | REUSE |
| 7 | `m8l4-clue-way` with corners marked on the corners, no tag | ADAPT |
| 8 | six-example picture with the greyed added example; 4-part strip; `m8l1-ask`; `m8l1-look-closely` (answer hidden until the reveal); `ai02n01-tricky-list` | ADAPT + REUSE + NEW diagrams |
| 9 | `m8l3-test-mine` variant: prepared AI only, guess Circle/Triangle only, done after 1 round, no "saved"/"fair" wording | ADAPT (small) |
| 10 | `m8l1-check-answers` variant with three new drawings | ADAPT (small) |
| 11 | `ai02n01-tricky-list` | NEW diagram (shared with 8) |
| 13 | `ai02n01-big-ideas`; live art | NEW diagram + REUSE |

**New code (one production pull request; Suneet merges after a preview check):**
1. **The lesson's drawings** (`ai02-n01` pack): the test drawing, the two offered examples, the two new debug drawings;
   a test pinning their answers (Circle; Triangle after either addition; silly-2 turned right Triangle; silly-1 turned
   left Circle). Small.
2. **The "Add one example" board** (`ai02n01-add-example`): four parts, real engine for the learned machine, the rule
   machine as a shape check plus the card; board notes for the teacher and a notes test. Medium, after Suneet's OK on the
   storyboard above.
3. **About eight coded diagrams** from existing parts. Small each.
4. **Five adaptations under new keys** (learned-machine caption; clue-way corners; look-closely hidden answer; the
   test-mine and check-answers variants, with their constants made props and registered), and **a quiz picture that can
   show one of the lesson's own drawings** (an optional `ref` on the quiz figure). Small each. Without the quiz change,
   question 2 uses a made-up turned triangle that is probe-checked clean (`look: side`, seed 1: Circle, gap 0.065).
5. **Wiring** (about ten small edits): the lesson file with every step's `instructions`, `stepType`, `revision`, teacher
   notes and keys (on steps 2, 5, 6, 9, 10, 12); the `index.json` entry; catalog and quality-cohort enrolment; the
   diagram file in the validator's list; the off-screen claim for step 3; the Grade 1-2 checks extended to the new id;
   the new test in the client test list; a thumbnail; the confetti hold list (no "Level up!" on a wrong answer).
6. **No grade name on screen:** the module page's lesson card shows "Grade 1-2" to students too (`ModulePage.tsx:158`,
   `LandingPage.tsx:197`). A platform fix, for every AI02 lesson.

No server, API or database change.

## Open for Suneet

1. **The "Add one example" board** (storyboard above): OK to build?
2. **N01 saves nothing of the child's:** the summary is the big ideas, and the class Tricky List is the teacher's.
   Recommendation: accept for N01; the child's own record starts in N02.
3. **Concy:** no Concy on any lesson screen; the Concy chat tab stays (there is no per-lesson switch).
4. **Four new paintings:** OK to make briefs now, and a budget?

## Pressure tests (draft 1 → draft 2)

| Test | Verdict on draft 1 | What changed |
| --- | --- | --- |
| Learning and truth | Revise, no P0. All AI answers true on the engine | The offered drawings named exactly (turned on their side; upright neither works); a fresh wrong drawing for the debug, plus a turned triangle it gets right; S12's "says" asked of the child (class talk, final question 3); quiz options balanced, feedback for every wrong option; nothing from later lessons (no "fair", no "neither", no tricks for fast finishers) |
| Classroom | Revise, 1 P0 (the class Tricky List had nothing behind it) | Step 11 is a live re-test on the teacher's screen; signs on every listening stretch; remote-first story words and plain boxes; one unplugged route; whole-class talk, never breakout rooms; 58 minutes with a cut list |
| Engineering | Revise, 2 P0 (a "saved" message with nothing saved; recaps of drawings nothing stores) | No "saved" wording; nothing claims the child's saved work; the summary is the big ideas; the board done after 1 round; the look-closely answer hidden until the reveal; the new board as one interaction with a marked check; the wiring list |
| Recheck of draft 2 | Revise, no P0; 5 P1 wording fixes (every AI answer re-run on the engine and true) | Step 11 says what screens really show (the list picture plus the teacher naming finds); no "keep it" note; step 10 in the live board's own words; the quiz picture can show our real drawing; step 9's hint does not name Teach |
