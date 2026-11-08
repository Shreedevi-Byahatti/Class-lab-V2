# Doodle Lesson 1 rebuild: the teaching manuscript (G1–5 content)

7 November 2026. Written after Suneet rejected the isolated preview (artifact 28). Inputs: critique 29's 12-step spine, Suneet's asks relayed by G6-8, manuscript 19.

The lesson JSON is generated from `scripts/doodle-l1-name-check-build.mjs`. That builder now holds this manuscript, so it no longer regenerates a stale lesson. Every model result named below was run on the real prepared model (`runPrepared`, k = 1, `doodle-l1-teacher`) and is pinned in `scripts/doodle-l1-name-check-truth.mts`.

## The one learning sentence

**People name the cards. The picture AI borrows the name of the most alike card. A person checks if that name fits.**

A Grade 1 child should be able to point to each part of that sentence. A Grade 2 child should be able to say which card the AI used and why its name does or does not fit. The teacher gives the words aloud. No child has to read a paragraph or type.

## The story thread (one object, start to finish)

The visitor, the girl with the lavender bow, brings **one** drawing: a wide, rounded box. That is fixture `l1n-her-drawing`, the drawing painted in `l1-guest-beside-cards.jpg`.

1. **Intro:** she wants a name sign for it, and the picture AI really says **Circle** (it matched card 2).
2. **Step 4:** the child names her drawing as a person would.
3. **Step 5:** we follow that same guess to card 2 and see why it is only the most alike card.
4. **Step 10:** the child decides what her sign says.
5. **Recap:** the child's saved sign comes back.

The round fixture `l1n-intro-circle` that the opening last used is not her drawing. The art shows a rounded box, so the opening uses her real drawing. That fixture stays in the pack (it is harmless) but no screen uses it.

## Cast and words

- **Concy** is the helper. The **picture AI** is the wooden box with a screen at the booth: it is in `l1-the-invitation.jpg`, `l1-guest-arrives.jpg` and `l1-human-check.jpg`. Concy never "says" a model result; the picture AI does.
- **One child and one teacher on a video call.** There are no classmates and no partner. The boy in `l1-expo-recap.jpg` and the art in `l1-paper-swap.jpg` are no longer used.
- **A name the child chose before checking is an intended name** ("you said", "your guess"). **A model result is an observed result** ("the picture AI says Circle"). Neither is ever stated as the truth about a shape.
- The words are fixed everywhere: *picture AI*, *card*, *name*, *clue*, *round edge*, *corner*, *flat side*, *fits / doesn't fit / not sure*.

## Step plan

| # | Step (task id kept) | Min | The new job | Kind |
|---|---|---|---|---|
| 1 | The Picture Booth (`welcome-to-the-booth`) | 4 | Her drawing needs a sign; the real picture AI guesses Circle; does it fit? | Intro, 5 beats |
| 2 | A rule and named cards (`picture-name-clue`) | 5 | A person's rule (round edge, three corners), then the AI's way: borrow a card's name | Learn, worked |
| 3 | Play both jobs (`paper-partners`) | 5 | On video: the teacher plays the picture AI and the child checks; then they switch jobs | Unplugged |
| 4 | Be the namer (`be-the-namer`) | 4 | The child names three drawings with a rule and a clue, her drawing third | Puzzle A |
| 5 | Why a person checks (`follow-a-guess`) | 4 | Her guess, followed to card 2: most alike is not the same as right | Learn, worked |
| 6 | Check one guess (`inspect-one-guess`) | 4 | Pick a drawing, guess, run, check: checking is for right answers too | Puzzle B |
| 7 | One change, new name (`compare-two-guesses`) | 5 | Two triangles, two different real names; find the change that did it | Puzzle C |
| 8 | Checkpoint 1 (`first-checkpoint`) | 3 | Three native questions | Quiz 3 |
| 9 | Fix the checker (`fix-the-checker`) | 3 | Repair a planted wrong check; the AI is unchanged | Debug |
| 10 | Make her sign (`same-name-different-look`) | 5 | Decide her sign: Circle, Triangle or Ask her, with a clue | Puzzle D |
| 11 | Checkpoint 2 (`final-checkpoint`) | 5 | Five native questions, one about a drawing the AI has no card for | Quiz 5 |
| 12 | What we found (`expo-bridge`) | 3 | Three ideas, the child's own sign, then who makes the cards next | Recap |

The steps add up to 50 minutes, an authored plan rather than a measured one. Each application asks for a different thinking move:
- **A:** a person names.
- **B:** check one AI name.
- **C:** find the change that moved the name.
- **Debug:** fix a person's check.
- **D:** decide a public sign using both the rule and the AI's name.

Task ids are unchanged so saved progress still lines up. Step 10 keeps its id; only its content and puzzle change (`l1Puzzle: "sign"`, see the interface needs).

## Beat by beat

The columns are: what is shown · the exact words (slide text / Concy's line) · what the child does · the teacher pause · the reveal · what is now known.

### Step 1: The Picture Booth (Intro)

1. **`l1-the-invitation.jpg`** (Concy and the box at the booth)
   - **Words:** "This is Concy's booth. The box is a picture AI. It can name drawings." / "Will you help me test it?"
   - **Child:** finds the box.
   - **Known:** Concy and the picture AI are different things.
2. **`l1-guest-arrives.jpg`**
   - **Words:** "A visitor brings a drawing. She wants a name sign for it." / "What did she bring?"
   - **Child:** guesses what is on the paper.
   - **Known:** her drawing needs a name sign.
3. **`l1-guest-beside-cards.jpg`** (her rounded box beside six cards)
   - **Words:** "Here is her drawing. The six cards are the picture AI's cards. People named them." / "What would you call it?"
   - **Teacher pause:** the child says a name. Every idea is fine.
   - **Known:** the AI has cards, and people named them.
4. **Live `doodle-l1-intro-guess:…/l1n-her-drawing`** (her drawing only)
   - **Words:** "Say your guess: Circle or Triangle? Then press." / "Your guess first!"
   - **Child:** says a guess aloud, then presses.
   - **Reveal ("Run the picture AI"):** the real matched card and "The picture AI says Circle."
   - **Known:** one real AI guess, inside the first five minutes.
5. **`l1n-her-sign-question.svg`** (her drawing, "picture AI says Circle", a blank sign with "?")
   - **Words:** "Should her sign say Circle? Today you learn how the AI chose, and how a person checks." / "Let's find out!"
   - **Teacher pause:** thumb up, thumb down or flat hand. Nothing is graded.
   - **Known:** the lesson's question.

### Step 2: A rule and named cards (Learn)

1. **`l1n-round-edge-hold.svg` → `l1n-round-edge.svg`**
   - **Words:** "Trace this line in the air. Do you find a pointy corner?"
   - **Child:** traces it in the air.
   - **Reveal ("Show the clue"):** "No corners. The line goes round. People call this a Circle."
2. **`l1n-three-corners-hold.svg` → `l1n-three-corners.svg`**
   - **Words:** "Point to each pointy corner. How many?"
   - **Child:** shows fingers.
   - **Reveal ("Count the corners"):** "One, two, three corners. People call this a Triangle."
3. **`l1n-person-rule.svg`** (the rule as two picture rows)
   - **Words:** "A person can use a rule. Three pointy corners: Triangle. Round, no corners: Circle." / "Say the rule with me."
   - **Teacher pause:** the child says the rule.
   - **Known:** a person's rule.
4. **Live `doodle-l1-two-ways`**
   - **Words:** "The picture AI has no rule. It uses cards that people named."
   - **Teacher pause:** "Which side counts? Which side uses cards?"
   - **Known:** these are two different ways.
5. **Live `doodle-l1-paper-example`**
   - **Words:** "Which card looks more like the new drawing: Circle or Triangle?"
   - **Child:** points to a card.
   - **Reveal ("Show the card"):** "The Triangle card. The AI borrows that card's name."
   - **Known:** how the AI gets a name.

### Step 3: Play both jobs (Unplugged, teacher and child on video)

1. **`l1n-video-call-draw.svg`**
   - **Words:** "Draw a circle or a triangle on paper. Hold it up. Your teacher plays the picture AI." / "Draw. Show. Listen!"
   - **Teacher:** shows one Circle card and one Triangle card (on paper or the shared board). The teacher does **not** count. They point to the more alike card and say only its name.
2. **`l1n-paper-steps.svg`**
   - **Words:** "Now you check. Point to your clue. Does the name fit? Then switch: your teacher draws, and you are the picture AI."
   - **Teacher:** after the switch, draws a rounded box like the visitor's. The child as the picture AI must still pick a card. The teacher checks with the rule: "Neither card is just right. What should a person say?"
   - **Known:** the picture AI's job and the checker's job are different. The AI always picks a card, even when none fits well.

### Step 4: Be the namer (Puzzle A)

- **Intro beat (`l1n-q-picture-and-name.svg`):** "You are the namer. Use your rule. Then tap a clue on the drawing."
- **Board:** three drawings: a circle, a triangle, and her drawing ("This is her drawing. What would you call it?"). For her drawing, Circle with a round-corner clue is honest, and so is Not sure with a flat-side clue. The board says what is really under the child's mark.
- **Known:** the child can name with a rule and show why. The step does not use the AI.

### Step 5: Why a person checks (Learn)

1. **Live `doodle-l1-match:…/l1n-her-drawing`**
   - **Words:** "Her drawing again. The picture AI said Circle. Let's find the card it used." The child is never asked to guess the exact card: the three Circle cards are nearly a tie, so a card guess would be luck (manuscript 19).
   - **Reveal ("Show the card"):** "It matched card 2, named Circle. The picture AI says Circle."
   - **Known:** where the name came from.
2. **`l1n-her-vs-card.svg`** (her drawing beside card 2)
   - **Words:** "Look at both. What is the same? What is different?"
   - **Teacher pause:** the child points.
   - **Reveal ("Show me"):** "Both are round at the corners. Her drawing has long flat sides. Card 2 does not."
3. **Live `doodle-l1-cards:names`**
   - **Words:** "The picture AI only has Circle cards and Triangle cards. It always picks the most alike card, even if no card is just right."
   - **Known:** most alike is not the same as right.
4. **`l1n-her-check.svg`** (her drawing, the AI's name, three hand signals)
   - **Words:** "The AI's name is a guess. A person looks and decides: fits, doesn't fit, or not sure." / "You are the checker."
   - **Teacher pause:** the child's hand signal and one clue.
   - **Known:** why a person checks.

### Step 6: Check one guess (Puzzle B)

- **Intro beat (`l1n-check-one-guess.svg`):** "Pick a drawing. Guess its name. Run the picture AI. Check the name."
- **Results:** the triangle drawing gets Triangle from card 4; the circle drawing gets Circle from card 1. Both names fit.
- **Teacher line:** "Checking is for right names too." The guess is never marked.

### Step 7: One change, new name (Puzzle C)

- **Intro beat (`l1n-compare-two.svg`):** "Two triangles. Will the picture AI give them the same name? Run both and see."
- **Offer:** the pointy triangle (`l1n-find-triangle`) and the triangle with rounded-off corners (`l1n-namer-between`).
  - The pointy triangle gets Triangle from card 4.
  - The rounded one gets Circle from card 2.
  - The child predicts same or different, runs both, then picks what changed: the corners. The wrong picks are how many sides (both have three) and the line color (the same ink). Size is not offered: the rounded one is visibly smaller (see the correction below).
- **Known:** one change to the drawing can change which card is most alike, and so the name.

### Step 8: Checkpoint 1 (native quiz, 3 questions)

1. Which part is the name? The word Circle.
2. What is the drawing on the right? A new drawing to check.
3. The picture AI says a name. Who checks it? A person.

### Step 9: Fix the checker (Debug)

- **Intro beat:** "A checker made a mistake. Find a clue. Fix the check." The planted checker's sheet says "Doesn't fit: not a perfect circle."
- **Result:** the lumpy drawing gets Circle from card 3. Run again: the same.
- **Known:** a drawing does not need to be perfect to fit. Fixing a person's check does not change the AI.

### Step 10: Make her sign (Puzzle D)

- **Intro beat (`l1n-her-sign.svg`):** "You know how the AI chose Circle, and how to check. Now you decide what her sign says."
- **Board (G6-8 builds it):**
  1. **What the board shows:**
     - her drawing;
     - "You said …" (the child's own Step 4 answer, if saved);
     - "The picture AI says Circle (card 2)", from a real run.
  2. **The child picks:** Circle, Triangle or Ask her.
  3. **The child marks a clue** on her drawing.
  4. **One true feedback line** follows (see the interface needs).
  5. **"Put up the sign"** shows the sign.
- **Known:** the AI's name is advice. A person decides what goes on the sign, and "ask her" is an honest answer.

### Step 11: Checkpoint 2 (native quiz, 5 questions)

1. How does the picture AI choose a name? The most alike card's name.
2. Which one is a person's rule? Count the corners.
3. A lumpy circle gets Circle. Does it fit? Yes: round edge, no corners.
4. **Transfer:** a star drawing. The AI only has Circle and Triangle cards. What can it say? Circle or Triangle, never Star.
5. You guessed Circle; the AI said Triangle. What now? Look and check.

### Step 12: What we found (Recap, 3 slides)

1. **`l1n-three-ideas.svg`**
   - **Words:** "Today: people name the cards. The picture AI borrows a card's name. A person checks."
   - **Child:** points to each part.
2. **Live `doodle-l1-recap`:** the child's own saved sign, or failing that one saved result.
   - **Words:** "Tell your teacher: what does her sign say? How do you know?"
3. **`l1-her-turn-single-child.jpg`** (the girl drawing a new round card, with a blank sheet beside it)
   - **Words:** "Next time, you draw the cards. Whose cards should teach the picture AI?"
   - **Known:** this bridges to Lesson 2.

## Open decision for Suneet (raised by G6-8)

**Nobody draws on screen.** Step 10's board used to be draw-twice; it is now the sign decision. That means the child draws only on paper, in Step 3. This is honest: it removes the old fault of showing a child's intended name as if it were the shape. But a Grade 1 child loses the most hands-on screen moment. Lesson 2 starts with the child drawing the teaching cards.

The alternative would be a short on-screen "draw one for her" before the sign. That brings back the intent-versus-shape risk and the minimum-ink rules, so it is not built unless Suneet asks for it.

## Step 7 options (corrected after rendering)

The rounded triangle is visibly smaller than the pointy one, so "the size" is not an honest wrong pick. The options are:
- **the corners** ✓
- **how many sides** (both have three)
- **the line color** (the same ink)

The classifier normalizes size, so size did not change the name. A Grade 1 child should not be graded on that point, though.
