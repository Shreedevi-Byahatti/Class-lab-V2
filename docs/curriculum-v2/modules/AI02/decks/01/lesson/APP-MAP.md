# AI02 N01 "Meet the guessing machine": from the deck to an in-app lesson

Read-only study, 2026-12-08. Nothing in the repo was changed.

**Sources.** The production code (`origin/claude/relaxed-galileo-vspgn`). The working tree at `/home/user/class-lab` has the same
`client/src` and `docs/LESSON-RULES.md`: `git diff --quiet HEAD origin/claude/relaxed-galileo-vspgn -- client/src docs/LESSON-RULES.md`
printed `IDENTICAL`, so the `file:line` references below hold for production too. Also used: the deck
(`wt-n01/docs/curriculum-v2/modules/AI02/decks/01/project/`, 19 slides in `deck.json` order) and `MODULE-PLAN.md` §5 N01, §6, §10.
Slide 3 (`bridge`) is read in general words, as instructed.

---

## 0. Engine answers checked for this plan

I ran the real engine (`client/src/lib/trainer/engine.ts` `classify`, k = 1) through `api/node_modules/.bin/tsx --eval`, on the
prepared AI `doodle-l1-teacher` (six cards, `client/src/lib/trainer/packs.ts:1524-1536`). The gap is
|nearest circle similarity − nearest triangle similarity|. The repo treats a gap of 0.05 or more as "clear"
(`client/src/lib/doodle/m8l1Activities.ts:13-14`).

| Drawing | Answer, via its most alike example | Gap | Use |
|---|---|---|---|
| Deck test drawing: `practice-triangle-4` turned left. This is exactly `sidewaysDrawing()` (`client/src/lib/doodle/m8l5Activities.ts:37`): the first points (18.9,44.3) (68.4,24.1) (63.7,81.6) (16,49.9) match the deck SVG path | **Circle** via `l1teach-circle-2` | 0.081 | same-drawing, can-be-wrong, tricky-list (the deck's 0.081 is confirmed) |
| The same, after adding option 1 (`doodle-l6-sneaky/sneaky-triangle-1` turned 3π/2, named Triangle) | **Triangle** via the added example | 0.394 | check-which-changed |
| The same, after adding option 2 (`doodle-l1-name-check/l1n-guest-triangle` turned 3π/2, named Triangle) | **Triangle** via the added example | 0.445 | check-which-changed |
| `doodle-l1-tray/l1tray-circle-1` | Circle via `l1teach-circle-1` | 0.472 (the deck says 0.446) | guess-then-check |
| `m8l1-ask` drawings (`delivery-circle`, `l1n-namer-triangle`) | Circle, Triangle | 0.512, 0.531 | guided guess and check |
| `m8l1-check-answers` drawings | Circle; **Circle** for `sam-sideways` (wrong); Triangle | 0.535, 0.066, 0.536 | debug anchor |
| Existing sideways cards: `trick-pointing-left`, `vis-triangle-1` | Circle | 0.004, 0.022 (near ties) | not usable on a slide |
| Quiz picture `{shape: triangle, look: side, seed: 7}` (`DoodleQuizFigure.tsx` `doodleOf`) | Circle | 0.020 (near tie) | never give it a `says` |

The deck's two offered drawings both change the learned machine's answer, as the plan requires (MODULE-PLAN:199-204). The rule
machine's answer cannot change, because it is a card.

---

## 1. The proposed lesson

**Lesson fields** (copied from `doodle-l1-meet-ai.json:1-17`):
- `id`: `ai02-n01-guessing-machine`. The plan says not to reuse `doodle-` ids (MODULE-PLAN:544).
- `title`: "Meet the guessing machine". `estimatedMinutes`: 60. `stage`: `"doodle"`.
- `sidebarMode: stepFocus`, `focusMode`, `railCollapsible`, `railStartsCollapsed`, `railTeacherBrief`, `strictOrder`,
  `quizLook: "play"`.
- **No `mentor`.** A mentor puts the mentor's picture on every slide's `say` (`LabConceptsPanel.tsx:251-252`).
- `ageBand: "1-2"` has to stay. Without it the lesson loses its K-2 free unlock (`lib/unlockToll.ts:33`,
  `ProjectWorkspacePage.tsx:447`) and its K-2 interface (`ProjectWorkspacePage.tsx:580,1823`). Keeping it brings a grade label on
  screen (see §4).
- Concept ids, all already in `client/src/data/concepts/registry.json`: `ai-vs-rule-based`, `learning-from-examples`,
  `teaching-example`, `guess-then-check`, `predict-then-run`.

**Steps** (all 19 slides are placed; total 60 min; titles are 23 characters or fewer; at most 5 beats per step; the six anchors
are marked ⚓):

| # | step id · title | stepType / stageType | min | What the child does | Deck slides → beats |
|---|---|---|---|---|---|
| 1 ⚓intro | `guessing-machine` · "A guessing machine" | intro / teach | 5 | Says how a machine could guess; repeats today's two ideas; recalls that a person wrote every step | cover → b1 story · today → b2 · bridge → b3 |
| 2 | `rule-machine` · "Machine 1: a rule" | teach / teach | 3 | Reads the rule card; predicts the triangle's answer (Stop) before the reveal | rule-machine → b1 (with a held reveal) |
| 3 ⚓unplugged | `be-the-rule-machine` · "Be the rule machine" | unplugged / teach (`handsOnOffScreen`) | 4 | One child on camera holds a paper rule card and says Go or Stop. The teacher holds up 4 paper drawings, one a triangle on its side. The class shows thumbs: did it follow the card? Swap the child twice | be-rule-machine → b1 |
| 4 | `learned-machine` · "Machine 2: examples" | teach / teach | 6 | Sees the six examples (no rule card). Guesses circle or triangle for the turned drawing, then sees both machines answer | learned-machine → b1 · same-drawing → b2 (held reveal) |
| 5 | `add-one-example` · "Add one example" | teach (Learn, mixed) / teach | 7 | Shows 1 or 2 fingers, then taps which drawing to add (nothing is taken out). Taps which machine will change. Asks both machines again: rule Stop→Stop, learned Circle→Triangle. Tells a partner why | choose-example + check-which-changed → b1 board · why-changed → b2 |
| 6 | `i-learn-more-ways` · "I learn in more ways" | teach / teach | 3 | Pair talk, then the reveal: I can ask, I know 3 sides and 3 corners, turned is still a triangle | you-learn → b1 (held reveal) |
| 7 ⚓3-Q quiz | `checkpoint-1` · "Checkpoint 1" | checkpoint / teach | 3 | The class shows thumbs, then each child taps. 3 questions | check-which-changed (asked again after the change), check-robot ×2 → b1 intro + 3 question beats |
| 8 | `guess-then-check` · "Guess, then check" | teach (Learn) / teach | 7 | Meets the picture AI someone else taught. Fingers first, then the reveal. Guided turn: taps a drawing in, taps a guess, it answers for real, checks with a thumbs sign (2 drawings) | meet-picture-ai → b1 · guess-then-check → b2 + b3 board |
| 9 | `it-can-be-wrong` · "AI can be wrong" | teach / teach | 5 | Guesses for the turned triangle, sees "Circle", shows thumbs down, says "a person checks". Sees the first Tricky List entry (the class poster stays on paper) | can-be-wrong → b1 + b2 · tricky-list → b3 |
| 10 ⚓debug | `find-the-wrong-answer` · "Find the wrong answer" | debug / doodle, `stageConfig {mode:"activity", activity:"m8l1-check-answers", activityLayout:true, classes:[circle,triangle]}` | 3 | Checks three real answers, finds the one that does not fit, decides its right name. **Not in the deck: added for the debug anchor** (LESSON-RULES:31-37) | (none) |
| 11 | `draw-guess-check` · "Draw, guess, check" | practice / doodle, `{mode:"activity", activity:"m8l3-test-mine", …}` | 8 | Draws a circle or a triangle. Fingers, then taps a guess. Asks it. Checks with 👍 / 👎 / 🤚. If the answer does not fit, says what the drawing really is. The teacher adds fooled drawings to the paper Tricky List | check-your-turn → the board |
| 12 ⚓5-Q quiz | `final-check` · "Checkpoint 2" | checkpoint / teach | 3 | 5 question beats on S12 and S13. **Not in the deck: added for the anchor** | (none; built from the deck's ideas) |
| 13 ⚓summary | `you-did-it` · "You did it!" | celebrate / teach | 3 | Cheers; says the four ideas back; hears what comes next | learned → b2 recap · next → b3 cliffhanger (b1 is painted closure) |

Minutes come from the deck's `<aside>` times. The added pieces (the m8l1-ask board in step 8, the debug, the 5-question quiz) use
the deck's spare ~10 minutes.

### Beat by beat (teaching words in **bold** are on screen)

1. **guessing-machine**
   - b1 `story`: image `/tiny/doodle/m8l1/new-drawing.jpg`, caption "Can a machine guess?", say "How can a machine guess, if
     nobody told it the answer?"
   - b2 `concept` "Today we will learn": "One machine follows a **rule** a person wrote. One machine **learned from examples**. I
     **guess**, then I **check**."
   - b3 `concept` "A person wrote every step": "You tell it each step. It does exactly that." Diagram `m8l1-steps`.
2. **rule-machine**, b1 `concept` "This machine follows a rule": "A **rule** tells a machine what to do. A person wrote this one."
   The reveal "And a triangle?" shows the triangle and **Stop**.
3. **be-the-rule-machine**, b1 `concept` "Be the rule machine": the rules of the game as 4 numbered moves. The teacher's note
   carries the deck's DO and WATCH FOR, rewritten for a video call (LESSON-RULES:20).
4. **learned-machine**
   - b1 `concept` "This machine learned from examples": "An **example** is a drawing with its right name. Nobody wrote it a
     rule. A machine that learns from examples is an **AI**."
   - b2 `concept` "Same drawing, two machines": first "Circle or triangle?". The reveal: "Rule machine: **Stop**. Learned machine:
     its **most alike** example is a Circle, so it says **Circle**."
5. **add-one-example**
   - b1 `example`, interaction: the new board (§3, N2).
   - b2 `concept` "It decides from its examples": "Give it a new **example**, and its answer can change." The reveal: "A change
     is not always right. After a change, we **check** again."
6. **i-learn-more-ways**, b1 `concept` "What can you do that it cannot?" The reveal: "I can **ask**: is this a triangle? I
   **know** a triangle has 3 sides and 3 corners. Turned, it is still a triangle."
7. **checkpoint-1** (assessment intro + 3 questions, 3 options each, no picture that gives the answer away):
   - Q1 "We gave the learned machine one new example. Which machine changed its answer?" Choices: The learned machine ✓ / The
     rule machine / Both machines. Picture: `figure {kind:"doodle", items:[{shape:"triangle", look:"side"}]}` with **no
     `says`** (that drawing is a near tie, §0).
   - Q2 "Is the learned machine a robot?" Choices: No, it is a program ✓ / Yes, a robot / Yes, it is alive.
   - Q3 "Does it feel sad when it is wrong?" Choices: No, it feels nothing ✓ / Yes, it feels sad / Only sometimes.
   - `reveal` lines on Q2 and Q3: "It is a program. It finds the most alike example and says its name. It feels nothing."
8. **guess-then-check**
   - b1 `concept` "The picture AI": "A **picture AI** names drawings. Someone else taught this one the same 6 **examples**. It did
     not get our new example."
   - b2 `concept` "Guess first. Then check.": "**Guess**: 1 finger Circle, 2 fingers Triangle." The reveal: "Did it say my
     guess? Does its answer fit? **Check** with your thumbs."
   - b3 `example`, interaction `m8l1-ask`.
9. **it-can-be-wrong**
   - b1 `concept` "Can an AI be wrong?": "Our turned triangle. This picture AI did not get our new example. What will it say?"
     The reveal: "Does not fit. It was **wrong**."
   - b2 `concept` "A person checks": "It never says maybe. Fast does not mean right." Diagram `m8l1-i-check`.
   - b3 `concept` "Our class Tricky List": "The **Tricky List** keeps the drawings that fooled the AI."
10. **find-the-wrong-answer**: the board only (Studio).
11. **draw-guess-check**: the board only (Studio).
12. **final-check** (assessment intro + 5 questions):
    - "Who wrote the rule card?" (A person ✓)
    - "We give the learned machine a new example. What can change?" (Its answer ✓ / Its rule card / Nothing)
    - "How does the learned machine answer?" (The name of its most alike example ✓ / It follows a rule card / It asks a person)
    - "What do you do before the AI answers?" (Guess what it will say ✓ / Press Teach / Nothing)
    - "The picture AI says Circle. The drawing is a triangle. Was it right?" (No, it was wrong ✓ / Yes, it answered fast /
      Yes, AI is never wrong). Here the AI's answer is in the question text as a made-up case. Do not draw a TV saying
      "Circle" over a drawing that was not probed (truth rule 10, MODULE-PLAN:475).
13. **you-did-it**
    - b1 `celebrate`: image `/tiny/doodle/m8l1/you-did-it.jpg`.
    - b2 `recap`: the four ideas from the `learned` slide.
    - b3 `cliffhanger`: image `/tiny/doodle/m8l1/we-each-make.jpg`, caption "Next: teach your own picture AI!"

---

## 2. Verdict for every beat and board

**REUSE** means the piece already shows the right thing, as it is. **ADAPT** means a small text, prop or drawing change to an
existing piece (in TypeScript unless marked JSON). **NEW** means a new component.

| Beat | Deck slide | Verdict | Piece | What it shows (evidence) | Change needed |
|---|---|---|---|---|---|
| 1.b1 | cover | **REUSE** (art) | `/tiny/doodle/m8l1/new-drawing.jpg` (+ `.webp` twin present) | I viewed it: a boy holds a paper circle up to the picture-AI box, whose screen is blank. Fits "can a machine guess?". No Concy, no text in the picture | none (the art pass is G2) |
| 1.b2 | today | **NEW** (tiny) | `ai02n01-today` | none exists. `m8l1-big-ideas` is different ideas and says "Even Concy" (`DoodleM8L1Better.tsx:471-477`) | `HeadlineIdeas`/`Rows` helpers already exist (`DoodleM8L1Better.tsx:82-120`). Zero-code stand-in: explainer `points`, but that is a text-only slide (LESSON-RULES:91) |
| 1.b3 | bridge (general words) | **REUSE** | `m8l1-steps` | `DoodleM8L1Better.tsx:137-170`: "You tell it: 1 Click the pencil, 2 Click red, 3 Draw a circle" → a screen doing each numbered step. That is "a person wrote every step; the computer did exactly that" | none |
| 2.b1 | rule-machine | **NEW** (small) | `ai02n01-rule-machine` (the `revealed` prop draws triangle → Stop) | grep for a rule card / "means Go" in `client/src` found nothing in the doodle code | drawing → rule card "Circle means Go. Triangle means Stop." → Go |
| 3.b1 | be-rule-machine | **NEW** (small) | `ai02n01-play-rule` | `m8l1-play-steps` is the wrong game (draw, teacher names it, check: `DoodleM8L1Better.tsx:314-332`) | 4 moves through the existing `RulesCard` (`DoodleM8L1Better.tsx:98-108`); optionally a child holding the card, as in the deck |
| 4.b1 | learned-machine | **ADAPT** (tiny) | `m8l1-its-examples` | `DoodleM8L1Better.tsx:248-263`: the six `doodle-l1-teacher` cards (`preparedCards`, `liveMatch.ts:13,62-64`), 3 Circle + 3 Triangle, each with its name tag → the AI box. These are the deck's six. But the caption under the box says **"The picture AI"** (`:261`), and slide 6 calls it the learned machine | a `caption` prop or a second key with "The learned machine" (LESSON-RULES:211) |
| 4.b2 | same-drawing | **NEW** (small), built from existing parts | `ai02n01-same-drawing` | Halves exist, but each has the wrong drawing. `m8l3-most-alike` (`DoodleM8L3Better.tsx:121-132`): new drawing → examples with ⭐ most alike → the box says it, but its drawing is `l1tray-circle-1` (a right answer). `m8l4-clue-way` (`DoodleM8L4Better.tsx:130-150`): "I count 3 corners" vs "it finds the most alike picture", but on `trick-upside-down` (`m8l4Activities.ts:87`). The plan bans point-down triangles in N01 (MODULE-PLAN:203), and that diagram has a "Practice" tag | a rule row (Stop) + a most-alike row on `sidewaysDrawing()` (Circle via `l1teach-circle-2`, gap 0.081, §0) |
| 5.b1 | choose-example + check-which-changed | **NEW** (medium) board | `ai02n01-add-example` | No board adds a chosen example and re-asks two machines. `m8l5-which` has a right answer (B) and point-down drawings (`DoodleM8L5Activities.tsx:100-113`). The plan's build item (i) says "No board" (MODULE-PLAN:559). The logic exists: `practiceAfter` (`m8l5Activities.ts:147-152`) and `askAI` (`m8l3Activities.ts:55-60`) | §3 N2. Zero-code stand-in: two `commit: true` question beats (`schema.ts:1661-1673`; never marked) for "which example" and "which machine". The change is then only told, not shown |
| 5.b2 | why-changed | **NEW** (small) | `ai02n01-why-changed` | none | drawing; rule: "card did not change, Stop then Stop"; learned: "one new example, Circle then Triangle", computed live with `practiceAfter` |
| 6.b1 | you-learn | **ADAPT** (small) | `m8l4-clue-way` (left column) | `DoodleM8L4Better.tsx:134-141`: the drawing with 3 numbered corners, "I count 3 corners: a triangle!". Same idea, wrong (point-down) drawing | swap to `sidewaysDrawing()`, drop the Practice tag; the deck's 3 lines go in the reveal |
| 7 | check-which-changed (recall), check-robot | **REUSE** (JSON) | question beats + `assessmentIntro` | `doodle-l1-meet-ai.json:190-320` is this exact pattern; `DoodleQuizFigure.tsx` draws `look:"side"` | none |
| 8.b1 | meet-picture-ai | **REUSE** | `m8l1-its-examples` | as 4.b1: the same six examples → "The picture AI". The slide also says "picture AI" | none |
| 8.b2 | guess-then-check | **REUSE** | `m8l1-scene-check` | `DoodleM8L1Scenes.tsx:74-104`. Before the reveal: a girl holds a new circle drawing to the box, blank screen (I viewed `what-will-it-say.jpg`). This is the guess moment. After "Let's check": the screen says Circle, with marks "1 look at it, 2 its answer, 3 does it fit?" and the three hand signs | none. The "1 finger / 2 fingers" key lives in the slide text, not in the picture. Alternative: ADAPT `m8l3-habit` (`DoodleM8L3Better.tsx:177-191`, the same `l1tray-circle-1` drawing) by renaming "What I thought" to "My guess" |
| 8.b3 | guess-then-check (doing it) | **REUSE** | `m8l1-ask` | `DoodleM8L1Activities.tsx:129-207`: tap a new drawing into the real `doodle-l1-teacher` AI → tap a guess → the real answer → check with Fits / Does not fit / Not sure. Two drawings, both fit (§0). No Concy | none |
| 9.b1 | can-be-wrong | **ADAPT** (tiny) | `m8l1-look-closely` | `DoodleM8L1Better.tsx:277-291`: a new drawing → the AI box with its real answer; the reveal adds "✗ Does not fit". Wired to `trick-upside-down` (`:124`, banned in N01) | use the test drawing (`askPictureAI`, `m8l1Activities.ts:28-33`). Once the pack in N1 exists, the JSON-only live key `doodle-l1-says:ai02-n01/n01-test` (`DoodleL1LiveDiagrams.tsx:150-167`) does the same with no component change |
| 9.b2 | can-be-wrong (last line) | **REUSE** | `m8l1-i-check` | `DoodleM8L1Better.tsx:480-496`: "AI can be wrong. I check." with the fits / does not fit / not sure signs | none |
| 9.b3 | tricky-list | **NEW** (small) | `ai02n01-tricky-list` | `doodle-tricky-tour-concy` shows Concy (`DoodleInteractionsE.tsx`). `TrickyListModal` reads the child's own ledger, not a class list | a poster: the test drawing, "It said: Circle" (live), "It is: a triangle", two empty "?" places (not dashed: dashed means "drop here") |
| 10 | (debug anchor) | **REUSE** | `m8l1-check-answers` (Studio) | `DoodleM8L1Activities.tsx:213-283` + `m8l1Activities.ts:18-22`: 3 new drawings, real answers, one wrong (`sam-sideways` → Circle, gap 0.066); the child decides its name; closes with "It can be wrong about any drawing. So check every one." Same config as `doodle-l1-meet-ai.json:534-570` | Caveat: `sam-sideways` is the drawing the plan keeps for N09's "other drawer" (MODULE-PLAN:468-474). Swapping it is a one-line TS change |
| 11 | check-your-turn | **REUSE as is (playable)**; ADAPT for fidelity (small) | `m8l3-test-mine` (Studio) | `DoodleM8L3Activities.tsx:488-603`: draw → "What will it say? Show it with your hands" (⭕ / 🔺 / 🤚) → Ask → the real answer → 👍 / 👎 / 🤚 (`DoodleM8L2Activities.tsx:121`) → "What is it really?". Has the "Draw it bigger" floor (`:517`, `tooSmall`). On a device without the old Lesson 2 it uses the six-example practice AI (`:57-61`, `m8l3Activities.ts:47-52`) and saves nothing (`:510-516`). No Concy | Mismatches: the title is "Test the practice picture AI" (`:575`); the boxes say "What I thought" (`DoodleM8L3Diagrams.tsx:201`); 2 rounds, not 3; it reads the OLD `doodle-l2-make-examples` ledger if this device has one (`:59`). The adaptation: always the prepared AI, the word "guess", 3 rounds |
| 12 | (5-Q anchor) | **REUSE** (JSON) | question beats | as step 7 | none |
| 13.b1 | (closure) | **REUSE** (art) | `you-did-it.jpg` | viewed: four classmates cheer, thumbs up, around the box | none |
| 13.b2 | learned | **NEW** (tiny) | `ai02n01-big-ideas` | `m8l1-big-ideas` has other ideas and "Even Concy" (`DoodleM8L1Better.tsx:474`) | `HeadlineIdeas` with the deck's 4 lines |
| 13.b3 | next | **REUSE** (art) | `we-each-make.jpg` | viewed: four children at desks drawing circles and triangles. That is the deck's "you draw circles and triangles" | none |

### 2b. Every other existing id I checked, and why it is not in the list

- **Optional extras that fit:**
  - `m8l1-scene-example` (`DoodleM8L1Scenes.tsx:55-71`: painted "a picture + its right name = an example") or
    `m8l2-example-parts` would teach the word "example" before 4.b1 (+1 min).
  - `m8l1-hand-signs` would teach the three signs.
  - `m8l1-make-examples` (match 2 drawings to names) would be a short "example" puzzle.
  - `m8l1-steps-or-examples` (`DoodleM8L1Activities.tsx:94-117`): ADAPT the box names to "A rule a person wrote / Examples to
    learn from" for an S12 puzzle.
  - `m8l3-compare` (`DoodleM8L3Activities.tsx:143-188`, "Watch it compare": sweeps the 6 examples and stars the most alike):
    ADAPT the `COMPARE` drawing to the test drawing to make 4.b2 interactive.
- **Live keys that need no component change** (`liveMatch.ts:14-35`, drawn by `DoodleL1LiveDiagrams.tsx:189-200`, checked by
  `liveKeyProblem` `liveMatch.ts:41-60`):
  - `doodle-l1-cards[:names|:ink]`: the six cards, but as bordered tiles.
  - `doodle-l1-says:<ref>`: shows the answer before any guess, so it serves the check, not "guess first".
  - `doodle-l1-match:<ref>`: shows numbered cards ("Card 2 → picture AI says…"); N01 has no card numbers.
  - `doodle-l1-intro-guess:<ref>`: labels the drawing "Visitor's drawing".
  - `doodle-l1-two-ways`: an upright triangle, where person and AI agree.
  - `doodle-l1-says3`, `doodle-l1-paper-example`, `doodle-l1-recap`.

  All of them need a pack card. The deck's turned drawings are not pack cards yet (N1).
- **Excluded because they show Concy, or mention Concy on screen:**
  - `m8l1-find-labchat` and `m8l1-concy-rules` (`DoodleM8L1Better.tsx:421,440`), `m8l1-big-ideas`.
  - Every `doodle-play-*` (`DoodlePictureRegistry.tsx`): `GuessWindow` defaults to "Concy's AI" (`DoodlePlay.tsx:20`), and the
    chapters draw Concy (`DoodleLessonChapter.tsx:17,37,102`).
  - `doodle-teach-commands` (`DoodleTeaching.tsx:27`), `doodle-tricky-tour-concy`, and the old `doodle-*` tap puzzles
    (`DoodleInteractions*.tsx`, written with the mentor).
- **Excluded because they teach another lesson's idea or use point-down drawings:**
  - `m8l1-look-closely`/`m8l1-sounds-sure`/`m8l1-why-wrong` as they are.
  - `m8l4-*` (picture box, fool-it), `m8l5-*` (the fix, with A/B right answers).
  - `m8l2-*` (own examples, wrong names: N02/N06), `m8l1-show-check`/`switch-jobs`/`play-steps` (another paper game),
    `m8l1-dogs`/`ai-learns`/`ai-jobs`/`ai-around-us`/`in-charge` (not in this deck).
- **Doodle stage modes** (`schema.ts:1152`): demo, learn, test, evidence, compare, audit, trick, fix, sneaky, check, teachone,
  star, sort, list, quiz, gallery, practice, question, claim, nexttest, route, guide, activity. **Only `activity` is free of
  Concy** (`DoodleStudioActivity.tsx:8`: "No mentor in the band: Concy is LabChat only").
  - `demo` (the natural fit for "the picture AI on your device") shows Concy (§4).
  - `test` falls back to "Concy's practice AI", which is the 4+4 `doodle-practice` pack, not the six examples
    (`DoodleBench.tsx:384-390`, `packs.ts:1541-1550`).

---

## 3. New code needed

| # | What | Size | File(s) |
|---|---|---|---|
| N1 | A pack `ai02-n01` with three cards: `n01-test` = `practice-triangle-4` turned 3π/2 (the deck's test drawing), `n01-option-1` = `sneaky-triangle-1` turned 3π/2, `n01-option-2` = `l1n-guest-triangle` turned 3π/2, all `classId: triangle`. The same `turn` already exists there (`packs.ts:315-318`). Plus a test that pins Circle, then Triangle after either option (the §0 numbers). This also makes the JSON-only live keys work for the test drawing | small (data + test) | `client/src/lib/trainer/packs.ts`; test e.g. `client/src/lib/doodle/ai02n01.test.ts` |
| N2 | Board `ai02n01-add-example`, four parts in one ActivityFrame: (1) pick 1 or 2 (both named Triangle; nothing taken out); (2) "Which machine will change?" (a prediction, not marked); (3) ask both again: rule Stop→Stop, learned Circle→Triangle (`practiceAfter` + `askAI`, in memory, saves nothing); (4) "Why did it change? Tell your partner." `boardNote` lines for the teacher. Register it in `ALL_INTERACTIONS` and `FRAMED_ACTIVITIES` (`ConceptBeats.tsx:80-83`; that file is ~3.4k lines, so add 2 lines and nothing else) | medium | `client/src/components/concepts/Ai02N01Activities.tsx`, logic in `client/src/lib/doodle/ai02n01.ts` |
| N3 | Seven new coded diagrams, all made from parts that exist (`Sheet`, `Drawing`, `SlideTag`, `AiBox`, `RulesCard`, `HeadlineIdeas`, `Examples`): `ai02n01-today`, `-rule-machine`, `-play-rule`, `-same-drawing`, `-why-changed`, `-tricky-list`, `-big-ideas`. Answers are computed live, never typed in | small each (~1 day together, my guess) | `client/src/components/concepts/Ai02N01Diagrams.tsx` + one spread in `diagramRegistry.ts:39-62` |
| N4 | Adaptations as new keys, so the live L1/L4 slides do not change: `m8l1-its-examples` with the caption "The learned machine"; `m8l1-look-closely` on the test drawing (or use the live key after N1); `m8l4-clue-way` left half on the test drawing, no Practice tag | tiny | same new diagrams file (import the parts from `DoodleM8L1Better.tsx` / `DoodleM8L4Better.tsx`) |
| N5 | (fidelity) A `m8l3-test-mine` variant: always the prepared AI (never the old L2 ledger), "guess" wording, 3 rounds, no save | small | `DoodleM8L3Activities.tsx` (wrapper with props) |
| N6 | Platform: hide the grade label on the first-open card for this lesson or module (`ProjectIntroOverlay.tsx:179`, and `RoboOnboardingOverlay.tsx:276` if onboarding is added) | tiny | those two files |
| N7 | Platform: add the N01 id to `HELD_REWARD_LESSONS` (`client/src/lib/doodleWorld.ts:24`). That list exists because confetti and "Level up!" fired on wrong answers and on the "AI was wrong" reveal in the old L1 (`:22-23`) | one line | `doodleWorld.ts` |

No server, API or database change is needed.

Not needed, if the plan is followed:
- Widening the Studio activity id pattern `^m8l[1-5]-` (`schema.ts:1157`). It is needed only if an `ai02n01-*` board is made a
  Studio step. N2 sits in a mixed Learn step, so it lives in LabConcepts, where `interaction` has no pattern (`schema.ts:1728`).
- Onboarding wiring (`onboarding.ts:419`): optional. The L1 onboarding captions are about "the Doodle Expo"
  (`doodle-l1-meet-ai-slides.ts:14-44`), and the story is G2's job.

---

## 4. Blockers for a playable preview

**Concy.**
- **Every doodle *bench* mode shows Concy:**
  - the footer draws Concy's picture for any `activityLayout` mode except quiz (`DoodlePlay.tsx:46` via `DoodleBench.tsx:139`);
  - the machine is labelled "Concy's AI" by default (`DoodlePlay.tsx:20`), and demo never passes another label
    (`DoodleBench.tsx:658-662`);
  - test with no AI says "No AI yet. Try my practice AI." with "Use Concy's practice AI" (`DoodleBench.tsx:384-390`);
  - the classic header has "Concy's AI" and "Ready-made by Concy" (`DoodleBench.tsx:99-101`, `DoodleBenchKit.tsx:178-187`);
  - classic demo asks "What will Concy's AI say?" (`DoodleBench.tsx:694-704`).

  This plan avoids every bench mode. It uses only LabConcepts beats and `mode: "activity"` boards. A grep for "concy" in
  `DoodleM8L1Activities.tsx`, `DoodleM8L3Activities.tsx`, `ActivityFrame.tsx` and `RailTv.tsx` found nothing.
- **No `mentor` on the lesson** (`LabConceptsPanel.tsx:251-252`).
- **LabChat (the Concy chat tab) is in every lesson**: `ChatPanel.tsx:1-11`, and `schema.ts` has no switch to hide it per lesson.
  LESSON-RULES:247 says Concy stays on in AI Studio lessons. So "no Concy in the lesson" holds for the lesson's content, not for
  the tab. The owner should confirm that this is what the plan means (MODULE-PLAN:14, item (b) at :552).

**Grade names on screen.** The first time a child opens the lesson, the intro card prints "Grades 1-2"
(`ProjectIntroOverlay.tsx:179`, opened by `ProjectWorkspacePage.tsx:1785-1791`). With onboarding it prints "Grade 1–2"
instead, even with no `ageBand` (`RoboOnboardingOverlay.tsx:276`). `ageBand` cannot be dropped (see §1). Needs N6. Not a safety
issue, but it breaks the plan's rule. The lesson JSON itself must also never name a grade (teacher notes: LESSON-RULES:235).

**Server data.** None needed. Every AI answer is computed on the device from packs (`liveMatch.ts`, `m8l3Activities.ts`), and the
boards proposed here save nothing except the teacher's board notes. A *shared live* class Tricky List would need server data, so
it stays a paper poster plus the slide in 9.b3, as the deck says.

The teacher's live view:
- The drawing-evidence view in Peek is for `doodle-` ids only (`PeekPanel.tsx:526`). That is the plan's item (c) (MODULE-PLAN:553).
- For other ids, Peek shows the step's content and the board's notes (`PeekPanel.tsx:574-594`, fed by `noteBoardPart.ts:5-12`).
  So the m8l1/m8l3/new boards should show the child's taps. **Inferred, not checked in a real room.**

**Validation.**
- `explainer.diagram` must name a registered key or a live key that resolves, or validation hard-fails
  (`scripts/validate-lessons.ts:343-370`). So N1, N3 and N4 must land with the JSON.
- `interaction` ids are **not** validated, and an unregistered one renders nothing (inferred from the lookup at
  `ConceptBeats.tsx:80-81`). Test N2 by playing it.
- The Studio activity pattern (`schema.ts:1157`, rule at `:1275-1276`) accepts `m8l1-check-answers` and `m8l3-test-mine`.
- Concept ids exist (`validate-lessons.ts:330-340`).
- Adding a lesson also needs data and generator updates, not code: `index.json`, a catalog module (`gen-catalog --check`: every
  live lesson must be in a module), a thumbnail tile (`gen-lesson-tiles --check`), and the concept index.
- With a non-`doodle-` id, the Grades 1-2 gates **do not run**: the 32-word `say` cap, no em dashes, no teacher key on
  intro/celebrate, the mentor-name scan (`validate-lessons.ts:380-470`). That is plan item (d). Author to those rules by hand.

**Other.**
- **Pictures:**
  - Without N7, confetti or "Level up!" can fire on a wrong tap or on the "it was wrong" reveal (`doodleWorld.ts:22-24`).
  - `m8l3-test-mine` tests the owner's OLD Lesson 2 AI if the preview device has one (`DoodleM8L3Activities.tsx:57-61`).
    Preview on a fresh staging account.
- **Rule conflicts:**
  - `m8l1-check-answers` shows `sam-sideways`, the drawing the plan keeps for N09 (MODULE-PLAN:468-474).
  - LESSON-RULES:180 asks for 4-5 painted story pictures in the lesson. This plan reuses 4 (`new-drawing`, `what-will-it-say`
    via `m8l1-scene-check`, `you-did-it`, `we-each-make`), all from the old "Expo" story. That is G2.
- **Not a blocker:** with a non-`doodle-` id the lesson is outside `DOODLE_LESSON_ORDER` and the sibling ledgers
  (`doodleWorld.ts:46-52`, `ProjectWorkspacePage.tsx:2693`). That is harmless for N01, which carries nothing forward. The stage
  mounts for any id (`ledger={project?.doodle ?? emptyLedger(projectId)}`, `ProjectWorkspacePage.tsx:2689`).

---

## 5. Summary

With no new code, about 7 of the 19 slides map to app pieces that already show the right thing:
- cover → reused art;
- bridge → `m8l1-steps`;
- meet-picture-ai → `m8l1-its-examples`;
- guess-then-check → `m8l1-scene-check`, plus the live `m8l1-ask` board;
- check-robot → question beats;
- check-your-turn → `m8l3-test-mine`, playable but titled "Test the practice picture AI", with "thought" wording and 2 rounds;
- next → reused art.

The anchors are free too: both quizzes as question beats, and the debug as the live `m8l1-check-answers` board. So the S13 half
(guess, then check; it can be wrong) is nearly playable today.

The S12 half is the lesson's new idea: a rule machine beside a learned one, the class adds one example, and only the learned
machine's answer changes. It does not exist in the app. Without code it would be text slides and untracked taps. The owner would
see words, not the idea.

Three more slides (learned-machine, can-be-wrong, you-learn) are one small change away. Their existing pictures carry the wrong
caption, or the point-down drawing the plan bans.

Making all 19 slides real needs no server work. It needs:
- one small pack with the deck's three turned drawings (§0 confirms Circle, then Triangle after either option);
- seven small diagrams and three tiny adaptations;
- one medium "add one example" board;
- two one-line platform fixes: hide the grade on the intro card, and hold the confetti.

Concy stays out of the lesson's content only if no doodle bench mode and no `mentor` is used. The LabChat tab remains in every
lesson.

---

### How sure I am
- **Verified** (code read at the lines cited, or tool output pasted in §0):
  - the engine answers and gaps in §0;
  - that the deck's test drawing is `sidewaysDrawing()`;
  - the Concy sources and the Concy-free paths;
  - the schema's activity pattern, the grade labels, `ageBand` and the K-2 unlock;
  - the diagram validation;
  - the pictures I opened (`new-drawing`, `what-will-it-say`, `you-did-it`, `we-each-make`, `carpet-wonder`).
- **Inferred, not run:**
  - that `commit` beats look right in the "play" quiz look (they are used only in G7/G8 lessons today);
  - that Peek shows `boardRecords` for a non-`doodle-` id in a real room;
  - that an unregistered `interaction` renders blank.

  None of the boards was played in a browser.
- **Guessing:** the effort sizes in §3.
