> Latest assessment requirement (2026-10-09): Every lesson has two LabConcepts quiz checkpoints: three questions around the middle and five immediately before “What we learned.” Use the existing question-beat template, never Studio. Lesson 1 implements the reference; migrate the remaining lesson plans accordingly. Dedicated unplugged and debug steps remain required.

# Teach the Machine: redesign of lessons 1–9

Module 8 of the Grade 1–2 curriculum, lessons 61–70. Written 2026-10-08 from the played audit of production
`d2d8cf73` (136 findings; report: https://claude.ai/artifact/VQNGLZGPioP9Ma5uArzKvx).
Lesson 10 depends on a platform-wide feature (a shareable portfolio artefact) and is specified only as a
placeholder; see BACKLOG.md "Project sharing".

**The curriculum's promise for this module:** "An AI that recognises their own drawings, and a list of what
confuses it."

---

## Part A · The rules every lesson follows

### The four ideas (the whole module, said in a child's words)
1. **My AI learns from pictures I show it.** No one writes it steps.
2. **My AI guesses. A guess can be wrong. I check.**
3. **More kinds of pictures make it better. Wrong pictures make it worse.**
4. **It only knows what I taught it.**

Every lesson meets one of these, first as a problem and then as something the child fixes or decides.

### The story
Concy is getting a stand ready for the **Doodle Expo**. Concy's AI keeps getting things wrong. The child is the
maker who teaches their own AI, catches its mistakes and keeps the **Tricky List**. Every lesson opens with Concy
bringing a problem from the stand, and ends with the child's AI visibly better or the list longer. The Expo is
mentioned in every lesson.

### The Tricky List (the module's spine and the promised artefact)
A list of **what fools my AI**, built by the child across lessons 1–9 and shown at the Expo (lesson 10).
- **One entry** = the drawing that fooled it (the real picture) + what the AI said + a status.
- **Three statuses**, shown as big icons:
  - 🤔 **still tricky**;
  - ✅ **fixed** (with the lesson where the child fixed it);
  - 🚫 **not one of its shapes** (it only knows ⭕ and 🔺).
- **Entries are added by the child**, with one tap ("Add to my Tricky List"), whenever a check shows a wrong
  guess. Some boards require an entry before they pass.
- **It is always visible** as a small "🤔 3" chip in the lesson header. Tapping it opens the list.

### Words
- **One new word per lesson at most,** introduced with a picture on the slide that first uses it.
- **One name for each thing, everywhere:**
  - the machine is **"my AI"** (Concy's is "Concy's AI"; there is no "learner", "model" or "machine");
  - the pictures it learns from are **"teaching cards"**;
  - the two groups are **"⭕ Circle" and "🔺 Triangle"** (shown as the shape, not just the word);
  - checking is **"Is it right? ✅ / ❌"**.
- **Never on a child's screen:** signal, event, program, evidence, audit, version, model, label, supported,
  trace, behaviour, conclusion, ≠, arrows of dots (`→ … →`).
- **Sentences:** at most 10 words on a slide caption, 15 in an instruction. Instructions longer than that
  become numbered steps with icons.
- "AI" is introduced in lesson 1 because the module is called AI Studio and the curriculum promises "an AI".
  One honest word used everywhere beats the four interchangeable words in the current build.

### Concy speaks
Voice is off platform-wide (`client/src/lib/voice.ts`), so **Concy's lines are shown on screen in a speech
bubble**:
- on every opening slide;
- on the first slide of each step;
- on every board's win, look-again and Tricky-List moment.

The current build hides these lines in `say`, which children never see.

### Time
Each lesson is 45 minutes:
- opening story and recap: 3–4 min;
- slides: 5 min at most;
- **boards: 27 min or more (60%+)**;
- quick check: 4 min;
- celebration: 2–3 min.

The current build averages 43% board time and 21 slides per lesson.

### Boards require the idea
A board passes **only when the lesson's idea has happened**, not after one "look again" and a second tap.
- Each lesson's "Must happen to pass" column is a checkable condition.
- **The child's judgement stays the child's:** the board never says "wrong" about a check. It keeps the slot
  open and offers a kind, specific next action.

### Nothing breaks for a child who missed a lesson
If a lesson needs something from an earlier one (a taught AI, the plan, the Tricky List) and it is missing,
the lesson offers **"Use Concy's practice AI"** (pre-taught: 4 ⭕ + 4 🔺, upright only), or the missing piece made
on the spot. The lesson must never dead-end with "Go back to Lesson N" and no button.

### The right rail
The rail shows **the live board or preview, or, if the step has none, the steps.**
- Never a stack of text panels.
- One next action at a time.
- On world steps: the world, big, with the plan drawn inside it as pictures.

### Celebrations tell the truth
Every celebration is built from the child's own record:
- their drawings;
- their counts;
- their world;
- their Tricky List.

A child who skipped the board sees "Not done yet" and a button back. Forward navigation (the → arrow, the step
list and the quiz dots) does not skip an unfinished board or an unanswered quiz.

### Variety (a review, not a quota)
Each lesson keeps the same routine (story, puzzle, board, quick check, celebration). A fixed frame helps this age.
Monotony comes from repeating the same *thing inside* the frame. Before a lesson is built, check it against
these, and change only what makes sense for that lesson's idea (no retrofitting, no feature added to fill a box):
- **Hands:** the centrepiece activity is not the same as the lesson before.
- **Thinking:** not only "check"; also predict, create, fix, discover, compare, as the idea needs.
- **Who with:** a partner or class moment (an unplugged step) only where another person teaches the idea better.
  Today: Lesson 9, "A friend's turn".
- **Surprise:** something the child did not expect, from the idea itself (it gets fooled, it says a cloud is a
  circle).
- **Rhythm:** no one screen much longer than about 8 minutes.
- **Look:** a new picture or scene where the story moves.
- **Choice:** the child decides something that is theirs, where the idea allows it.
- **Repetition with purpose:** practise the same skill in a new context, not the same screen again.
- **Payoff:** what changed at the end is the child's own (the record), never authored praise.

Applied so far: Lesson 3's opening puzzle is "spot the ones it saw" (not a third two-bin sort in a row), and
Lesson 3 drops the predict question. Lesson 4's board is a game: a wrong guess is a win.

### Quick checks
- 2–3 questions, all of which must be answered.
- Each wrong option has its own feedback.
- The first-try score is what the teacher sees.

---

## Part B · The nine lessons

> **2026-10-08 L1 reference update:** Codex implemented the opt-in activity layout, early Neither explanation, honest prepared-card checks and terminal result views in the working tree. Before extending the redesign, read [Lesson 1 reference handoff](lesson-1-reference-handoff.md), including migration rules and verification. L2–L9 are not yet migrated.


Step types: **Story** · **Slides** (concept) · **Board** (the child works with the AI) · **Puzzle** (a small tap
game) · **Check** (quiz) · **Celebrate**.

---

### Lesson 1 (61) · Meet the Guessing Machine

- **Idea:** My AI learns from pictures. It guesses, and I check. **New word:** AI.
- **Concy's problem:** "My AI guesses drawings. But is it right? I need a checker!"
- **Callback:** "You told your character every step. My AI is different."
- **Tricky List:** introduced. The first entries come from Concy's AI.

**Opening story (3 slides)**
1. 🎪 Concy beside an empty Expo stand. Caption: *The Doodle Expo is coming!* Concy: *"Hi, maker! I'm Concy.
   Will you help me get my stand ready?"*
2. 🖼️ Concy's AI (the wooden box) with picture cards. Caption: *My AI learns from pictures.* Concy: *"Nobody
   wrote it steps. It looked at pictures."*
3. 👀 The AI guessing; a child's hand with a ✅ card. Caption: *It guesses. You check.* Concy: *"Sometimes it is
   wrong. Will you be my checker?"*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Hello, maker | Story | 3 slides above | Seen | as above |
| 2 | Steps or pictures? | Slides + Puzzle | 2 slides ("You wrote steps for your character." / "My AI looks at pictures with names."), then sort 4 cards into **➡️ Steps to do** and **🖼️ Pictures with names** | All 4 in the right bin | Bins as named. Wrong: *"Does this card say what to do? Or show a picture?"* |
| 3 | Play with Concy's AI | Board (demo tray) | For each of 3 new drawings: tap what **you** think (⭕ / 🔺 / 🤷), then **"What does Concy's AI say?"**, then **Is it right? ✅ / ❌** | 3 drawings, each with a prediction and a check. **"You said ⭕ · It said ⭕"** stays visible side by side | *"What do YOU think?"* · *"Concy's AI says: ⭕"* · *"Is it right?"* |
| 4 | Draw for Concy's AI | Board (test pad) | Draw a circle, a triangle and one **really wobbly** shape. Predict, guess, check each | 3 tries checked. Any wrong guess must be decided: **Add to Tricky List** or **Not tricky** | Pad prompt with a picture (⭕). *"Can you fool it? Try a wobbly one!"* |
| 5 | The Tricky List | Slides + Puzzle | Concy opens the list: *"When my AI gets fooled, we write it here. Then we can fix it."* The child taps each entry to see the picture | Each entry opened once (or Concy's sample entry, if the child's AI was never fooled) | *"🤔 Tricky List: things that fool my AI"* |
| 6 | Quick check | Check | Q1 "Concy's AI said 🔺. You drew ⭕. What do you do?" (✅ Say it is wrong · Believe it). Q2 "How did my AI learn?" (From pictures · From steps someone wrote) | Both answered | — |
| 7 | You're the checker! | Celebrate | Their 3 tries with ✅/❌, the Tricky List count. Concy: *"Next time, you teach YOUR own AI."* | — | Built from the child's tries |

- **Board time:** steps 2–5, 30 of 45 min (67%).
- **Kept from the current build:** the opening deck art, TwoJobsSort (bins renamed, examples slide moved before
  it), DoodleBench `demo` and `test` modes.
- **Changed:** a predict row on the test pad; "You said / It said" persists; the Tricky List. Dropped: the
  imagine-exhibit brief and the guest question (L1 steps 6–7 today). Their job (the Expo goal) is carried by
  Concy's stand.

---

### Lesson 2 (62) · Teach Your Own AI

- **Idea:** My pictures teach my AI. **New word:** teach ("teaching cards").
- **Concy's problem:** "My AI only knows MY drawings. Make your own AI, and teach it YOUR shapes."
- **Callback:** "Last time you checked my AI's guesses."
- **Tricky List:** the child's own list starts. Any wrong first guess goes on it.

**Opening story (3 slides)**
1. Concy hugging a blank card. *Your own AI!* Concy: *"It is empty. It knows nothing yet."*
2. A tray with crayon shapes. *Draw. Then tell it the name.* Concy: *"A picture plus its name is a teaching card."*
3. The box lamp glowing. *Press Teach. Watch it wake up!*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Your own AI | Story | 3 slides | Seen | — |
| 2 | Picture + name | Slides + Puzzle | 1 slide, then put 6 pictures in the **⭕ Circle tray** or the **🔺 Triangle tray** | All right | Wrong: *"Look at the shape. Which tray?"* |
| 3 | Draw your teaching cards | Board (learn) | Draw 4 circles and 4 triangles. After each drawing, tap where it goes: **⭕** or **🔺** (one big button each) | 4 + 4 | *"Draw one. Then tap where it goes."* Counter: *"⭕ 3 of 4"* |
| 4 | Look at your trays | Board (real trays) | The child's own 8 cards, big. For each tray: **✅ All right** or tap a card → **Move** / **Take out** (big buttons, with Undo) | Both trays confirmed | *"Is every card in the right tray?"* |
| 5 | Teach! | Board | Press **⚡ Teach**. The cards fly into the box, the lamp glows, the AI "wakes", Concy cheers | Taught | *"Your AI remembers 8 drawings!"* (never "knows") |
| 6 | First guesses | Board (test pad) | Draw 2 new shapes; predict, guess, check. The card it matched shows: *"It picked this card from your trays."* | 2 checked; any wrong one decided (Tricky List or not) | *"It picked this card"* + thumbnail |
| 7 | Quick check | Check | Q1 "You drew 8 cards but did not press Teach. Can it guess?" (No · Yes). Q2 "What is a teaching card?" (A picture + its name · Any picture) | Both answered | — |
| 8 | My first AI! | Celebrate | **Their** trays, their count, their first guesses. Concy: *"Next time we test it with brand-new drawings."* | — | Built from the record |

- **Board time:** 31 of 45 min (69%).
- **Kept:** ShapeSort, DoodleBench `learn` and `test`, closest-memory thumbnail.
- **Changed:**
  - step 4 shows the child's real trays (it shows fake ones today, L2-01);
  - the Teach moment becomes visible (L2-06);
  - "knows" becomes "remembers" (L2-04);
  - the "saving is not teaching" concept and the practice Teach puzzle are cut (L2-02);
  - "model" becomes "AI" (L2-03);
  - the take-out button grows from 22 px to 48 px (L2-08).

---

### Lesson 3 (63) · Test It With New Drawings

- **Idea:** To know if my AI works, I test it with drawings it has never seen. **New word:** test.
- **Concy's problem:** "Guests at the Expo will draw NEW pictures. Is your AI ready?"
- **Callback:** "You taught your AI with 8 cards."
- **Tricky List:** wrong guesses on new drawings go on it.

**Opening story (3 slides)**
1. Guests' hands drawing at the stand. *Guests draw new pictures.*
2. A tray card and a fresh card side by side. *A new drawing is a real test.* Concy: *"A card from the tray is
   not a test. It has seen that one!"*
3. A row of ✅ ✅ ❌ ✅. *Write down what really happens.*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Guests are coming | Story | 3 slides | Seen | — |
| 2 | New or seen before? | Puzzle | **Spot the ones it saw:** the tray is on show; tap the 2 cards among 4 that are already in it (a tap game, not a third two-bin sort in a row). All thumbnails the same size | Both copies found | Wrong (a new one tapped): *"Look at the tray. Is it there?"* |
| 3 | Four fair tries | Board (test pad) | 4 slots, each with a picture prompt (⭕, 🔺, ⭕ a new way, 🔺 a new way). Draw, tap **"I drew a ⭕"** (or 🔺), guess, check. No predict question here (variety review: the child has predicted 5 times in L1-L2; L3's idea is the fair test) | All 4 slots filled with **a new drawing of the asked shape** (the child's own declaration). Every wrong guess decided. (No near-copy refusal: see the note under "New".) | Slot prompt as a picture. Row: ✅ ✅ ❌ ✅ |
| 4 | What happened? | Puzzle | Three sentences built **from their own row** ("It got 3 right and 1 wrong" / "It got all 4 right" / "It got none right"); tap the true one | The true sentence picked | Their real numbers |
| 5 | Quick check | Check | Q1 "Which is a fair test?" (A new drawing · A card from the tray). Q2 "Your AI got one wrong. What do you do?" (Put it on the Tricky List · Hide it) | Both | — |
| 6 | Tested! | Celebrate | Their row of 4 and their Tricky List. Concy: *"A guest drew something tricky at my stand. Next time!"* | — | Built from the record |

- **Board time:** 29 of 45 min (64%).
- **Kept:** FreshOrUsed (feedback fixed, L3-04), test pad, the record row.
- **Cut:**
  - the evidence card with 12 text buttons (L3-01, L3-11);
  - "renamed copy" (L3-09);
  - the kind-detective report wording puzzle (L3-05);
  - "frozen learner", "test set" and "evidence" (L3-10).
- **New:** "I drew a ⭕" picture declaration (`declare`, built 2026-10-08).
- **Dropped: the near-copy check.** Measured 2026-10-08 on the real `embed()`: it stretches each drawing's
  bounding box to the full grid (`client/src/lib/trainer/engine.ts:104-128`), so size, position and squash are
  invisible to it. Cosine to a base circle: hand redraws of the same circle 0.87-0.93; genuinely new ways
  (oval 0.96, tall oval 0.94, double loop 0.86). The ranges overlap and the new ways often score HIGHER, so no
  threshold separates a copy from a new way. The declaration gate closes the actual hole (four circles passing
  a slot that asks for a triangle).
- **Catch-up:** no taught AI → "Use Concy's practice AI".

---

### Lesson 4 (64) · Trick It!

- **Idea:** My AI only knows what it saw. Something new can fool it. **New word:** tricky.
- **Concy's problem:** "Oh no! A guest drew a triangle upside down, and my AI said CIRCLE!"
- **Callback:** "Your AI passed your fair test… but guests draw in many ways."
- **Tricky List:** the first fixable entry: **upside-down triangles 🤔**.

**Opening story (3 slides)**
1. Concy shocked; a card with ▽ and a speech bubble "⭕?". *It said circle!*
2. Triangles pointing up, down and sideways. *Same shape, new way.* Concy: *"A triangle upside down is still a
   triangle."*
3. The child's AI with only upright triangles in its tray. *Did your AI ever see one upside down?*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | It said circle! | Story | 3 slides | Seen | — |
| 2 | Same shape, new way | Slides + Puzzle | Tap every triangle among 6 cards (up, down, sideways, tall, plus 2 circles) | All triangles found | Five different triangles; no copies (L4-11) |
| 3 | Try to fool it | Board (test pad + Concy's cards) | Run Concy's 3 cards (▽, ◁, a tall thin △) on **their** AI, then draw 2 upside-down triangles of their own. Predict, guess, check each | All 5 checked. **At least one wrong guess added to the Tricky List** as "upside-down triangles". If their AI gets all 5 right, Concy: *"Your AI already knew! Did you teach it upside-down ones?"* and the step passes on that branch | *"Can you fool your AI?"* |
| 4 | Why was it fooled? | Puzzle | Pick the reason: **It never saw one upside down** · It is broken · It is tired | Right reason | Wrong: *"Look at its tray. Is there an upside-down one?"* (shows the tray) |
| 5 | Quick check | Check | Q1 "A triangle upside down is…" (still a triangle · a circle). Q2 "Your AI was fooled. What do you do?" (Add it to the Tricky List · Throw the AI away) | Both | — |
| 6 | Tricky! | Celebrate | Their Tricky List with "upside-down triangles 🤔". Concy: *"Next time: can you FIX it?"* | — | Built from the record |

- **Board time:** 28 of 45 min (62%).
- **Proven (2026-10-08, `lib/doodle/trickCards.test.ts`):** against the upright-only practice AI and Concy's L1 AI, a
  40-seed probe fooled them with upside-down triangles 40/40 and pointing-left 25-33/40. **A tall thin triangle
  fooled them 0/40**: the engine stretches every drawing to fill its grid, so tall-thin is an upright triangle to it.
  It stays in the tray as the card that does NOT fool it, which gives "Will it be fooled?" a real answer either way.
- **As built (variety review):** step 3 is two boards, not one 15-minute screen: "Try to fool it" (Concy's three
  cards: 👍/👎 "Will it fool your AI?", Guess, a check that must be true to the card, "🎉 You fooled it!" collected
  onto the list, a fool counter, "Surprise!" / "You guessed right!") and "Draw your own tricks" (two of the child's
  own, the same game). A fool is the win: no "Not tricky" button here, and the celebration marks fools 🎉.
  "Why was it fooled?" shows the triangles in the child's REAL tray, all pointing up.
- **Kept:** the L4 painted art, the test pad.
- **Cut:** the "more kinds, not copies" proof puzzle, the before/after conclusion quiz (L4-03) and the
  predict-without-a-place (L4-07).

---

### Lesson 5 (65) · Fix It!

- **Idea:** More kinds of teaching cards make my AI better. **New word:** none (uses "kinds": *"a new kind of
  triangle"*).
- **Concy's problem:** "Look at your Tricky List. Can we fix 'upside-down triangles'?"
- **Callback:** "Last time your AI was fooled by an upside-down triangle."
- **Tricky List:** the entry gets its **✅ Fixed!** stamp. This is the module's biggest moment.

**Opening story (3 slides)**
1. The Tricky List open, one entry glowing. *Let's fix one!*
2. A hand putting a ▽ card into the triangle tray. *Teach it a new kind.*
3. A big ✅ stamp. *Then test it again.*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Let's fix one | Story | 3 slides | Seen | — |
| 2 | Before | Board (auto) | The drawings from the Tricky List entry are run again on the current AI. Result row shown as **BEFORE** | Shown | *"Before: ❌ ❌"* |
| 3 | Teach a new kind | Board (learn) | Add 2 upside-down triangles to the **🔺 tray**: drag Concy's ▽ cards in, or draw your own. For own drawings: *"Does it point down?"* with **▽ / △ picture buttons** | 2 upside-down cards in the 🔺 tray (Concy's cards are checked by id; own drawings by the picture answer). A ▽ dropped in the ⭕ tray gets: *"Is that a circle?"* | *"Teach it a new kind of triangle."* |
| 4 | Teach again | Board | ⚡ Teach (the same visible moment as L2) | Taught | *"Your AI remembers 10 drawings now!"* |
| 5 | After | Board (auto) | The same drawings run again, shown **BEFORE / AFTER** side by side. If all now right, the list entry gets **✅ Fixed in Lesson 5**. If not: Concy *"Almost! Add one more kind."* and back to step 3 (at most twice; then honest "still tricky 🤔, we'll keep trying") | After run shown and the entry's status set honestly | *"Before ❌ ❌ · After ✅ ✅"* |
| 6 | Quick check | Check | Q1 "What fixed it?" (A new kind of teaching card · Pressing Teach many times). Q2 "Will it be right every time now?" (Not always · Yes, always) | Both | — |
| 7 | You fixed it! | Celebrate | Their before/after pictures and the ✅ stamp. Concy: *"Uh-oh… something else is going wrong at my stand."* | — | Built from the record |

- **Board time:** 30 of 45 min (67%).
- **Kept:** CompareMode's before/after (minus the conclusion buttons), `learn` mode, `confirmAdd` (as picture
  buttons).
- **Changed:**
  - "a new circle" is no longer required (L4-06);
  - wrong-tray drops are caught (L4-02);
  - the step requires something added in this lesson (L4-10).
- **Catch-up:** no Tricky List entry from L4 → run Concy's ▽ card first and add it.
- **Proven (2026-10-08, `lib/doodle/fixKinds.test.ts`):** two of Concy's new-kind cards (`doodle-l5-kinds`, different
  drawings from L4's trick cards) turn the L4 upside-down trick from ⭕ into 🔺 on both upright-only AIs, and break no
  circle. Played on a child's own AI: Before ❌ ❌ ❌ → After ✅ ✅ ✅.
- **As built:** "Before" and "After" are one board in two phases (`mode: "fix"`). The "back to step 3" loop is
  inline on the After board ("Almost! Add one more kind": draw, put it in, Teach, run again, at most twice, then
  "still tricky, we'll keep trying"), so the child never has to navigate backwards. The stamp is a press the child
  makes, and only entries the record shows right are stamped.

---

### Lesson 6 (66) · The Sneaky Wrong Card

- **Idea:** A teaching card in the wrong tray makes wrong guesses. **New word:** none ("wrong tray").
- **Concy's problem:** "My AI is saying silly things! I think someone put a card in the wrong tray!"
- **Callback:** "You fixed your AI by adding good cards. What if a card is wrong?"
- **Tricky List:** "a card in the wrong tray ✅ fixed".

**Opening story (3 slides)**
1. Concy's AI saying 🔺 to an obvious ⭕. *Silly guesses!*
2. A tray with one odd card glowing. *One card is in the wrong tray.*
3. A wobbly triangle in the triangle tray, with a ✅. *Wobbly is OK. Wrong tray is not.*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Silly guesses | Story | 3 slides | Seen | — |
| 2 | Find the sneaky card | Board (Concy's practice AI, seeded with one 🔺 in the ⭕ tray) | Watch it guess 3 drawings (silly answers), then tap the card that is in the wrong tray, **Move** it, **⚡ Teach**, and run the 3 drawings again | The seeded card found and moved, re-taught, and the re-run shows the silly guesses gone | *"Find the card in the wrong tray."* Counter *"1 of 1 found"* |
| 3 | Wobbly or wrong? | Puzzle | 4 cards: wobbly triangle in 🔺, neat triangle in ⭕, wobbly circle in ⭕, a scribble in 🔺. For each: **✅ OK** / **↔️ Wrong tray** / **🗑️ Not a shape** | All right | Wrong: *"Wobbly is OK. Is it in the right tray?"* |
| 4 | Check your own trays | Board (the child's real trays) | Every card, big: **✅ OK** · **↔️ Move** · **🗑️ Take out**, each with **Undo** | Every card answered; if anything changed, Teach again | *"Look at each card. Is it in the right tray?"* Recap before Teach: *"You moved 1 card."* |
| 5 | Quick check | Check | Q1 "A card is in the wrong tray. What happens?" (It makes silly guesses · Nothing). Q2 "Your triangle is wobbly. Is it wrong?" (No, it is still a triangle · Yes) | Both | — |
| 6 | Trays checked | Celebrate | Their real count ("You checked 10 cards and moved 1"). Concy: *"A guest is drawing something strange…"* | — | Built from the record |

- **Board time:** 30 of 45 min (67%).
- **Kept:** the misplaced-cards puzzle idea, AuditMode (rebuilt).
- **Changed:**
  - a junk option (L5-02) and Undo (L5-01);
  - the child says what they meant before seeing the tray (L5-04);
  - "one card" and "two cards" no longer contradict each other (L5-06);
  - "audit" and "mismatched" are cut (L5-08).
- **Catch-up:** Concy's practice AI for step 4 if the child has none.
- **Proven (2026-10-08, `lib/doodle/sneakyCard.test.ts`):** with Concy's one triangle in the ⭕ tray
  (`doodle-l6-sneaky`), all three silly drawings (`doodle-l6-silly`) are read as ⭕; moved and taught again, all
  three are 🔺, and no circle changes. The silly drawings had to be picked: about 6 in 10 drawings near the sneaky
  card are fooled by it, and the first seeds tried were not.
- **As built:**
  - Step 2 runs in memory only. Concy's cards never enter the child's record, so there is no Tricky List entry
    for it (Part B's "a card in the wrong tray ✅ fixed" is not added).
  - Step 4 asks one card at a time, big: "What is it?" (⭕ / 🔺 / 🗑️ Not a shape) BEFORE the tray is shown, then
    "Right tray!", "Moved to the 🔺 tray" or "Taken out". Tapping a card in the strip answers it again (Undo).
    Each tray must keep 2 cards. Too few cards of their own (never taught) → Concy's practice trays, in memory,
    and the record says "practice".
  - A taught card can't be edited or retired, so a check is saved as a new dataset ("relabel" / "remove-card").
    `lib/doodle/trays.ts` makes that dataset the trays from then on (cards drawn later still join), so the next
    Teach in L7+ keeps the child's moves (`trays.test.ts`).
  - The puzzle in step 3 holds its own Next button but, like L4's, not the step rail: the strict-order gate
    holds boards and questions only.

---

### Lesson 7 (67) · Things It Never Learned

- **Idea:** My AI only knows the shapes I taught it. For anything else, I say **Neither**. **New word:**
  neither.
- **Concy's problem:** "A guest drew a cloud. My AI said CIRCLE! A cloud is not a circle!"
- **Callback:** "Your AI knows two shapes: ⭕ and 🔺."
- **Tricky List:** clouds, zigzags, stars → **🚫 not one of its shapes**.

**Opening story (3 slides)**
1. A cloud card; the AI says "⭕". *A cloud?!*
2. Two drawers labelled ⭕ and 🔺, and a third hand-held tray labelled 🚫. *My AI has two answers. You have three.*
3. The child's hand on 🚫. *You can say: Neither!*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | A cloud?! | Story | 3 slides | Seen | — |
| 2 | Two answers only | Puzzle | Sort 4 cards into **⭕**, **🔺**, **🚫 Neither** (today's L6 neither-sort, which plays well) | All right | — |
| 3 | Mystery drawings | Board (test pad) | Draw a cloud, a zigzag and a star (picture prompts). The AI guesses ⭕ or 🔺. The child checks | **🚫 Neither chosen for all three.** If the child taps ✅ "It's right": Concy *"Is a cloud really a circle? Look again!"*, then the try stays open with 🚫 Neither glowing until chosen. Each goes on the Tricky List as 🚫 | *"It said ⭕. Is a cloud a circle?"* |
| 4 | You decide | Puzzle | 3 guest cards (a triangle guessed ⭕, a circle guessed ⭕, a cloud guessed 🔺). For each: **✅ Use it** · **✏️ Fix it** · **🚫 Neither** | All right. A fix must name the true shape (fixes L6-02) | *"The guest drew a 🔺. It said ⭕."* (pronouns: "they drew") |
| 5 | Quick check | Check | Q1 "Your AI knows ⭕ and 🔺. A guest draws a 🐱. What will it say?" (⭕ or 🔺 · Cat). Q2 "Who says Neither?" (Me · My AI) | Both | — |
| 6 | You're the boss! | Celebrate | Their 3 mystery drawings with 🚫. Concy: *"Next time, let's make your stand move!"* | — | Built from the record |

- **Board time:** 28 of 45 min (62%).
- **Kept:** the L6 opening art, the three-bin sort, the test pad, gate practice (fixed).
- **Changed:**
  - Neither is required (L6-01);
  - feedback: *"🚫 Nothing happens. Good, a cloud is neither."* (L6-05);
  - "supported", "signal" and "blocks" are cut (L6-06);
  - the look-again first asks *"Did you draw a cloud?"* (L6-07).
- **As built (2026-10-08):**
  - Lives in `doodle-l7-make-it-do` (the persistence key); the old blocks lesson's content moves to L8 with that
    rewrite, and `scripts/world-playtest.mjs` still points at the old L7 steps until then.
  - Step 2's sort and step 4's "You decide" are the old L6 puzzles reworked in place: Grade-1 words, "they drew",
    no signal card, and a fix must name the shape the guest drew (L6-02). The cloud card is redrawn as an outline
    (three stacked circles read as a dark blob).
  - The mystery board already asked "What did you draw?" before Guess (L6-07) and refuses ✅ every time; now ✅
    says *"Is it really a ⭕ circle? Look again!"* and 🚫 Neither glows. A Neither try goes on the Tricky List as
    🚫 with no "Not tricky" choice (every lesson, not only L7).
  - Prompts are a cloud, a zigzag and a star (the spec's set; the old "both shapes together" is dropped).
  - New pictures: the three opening slides (`beats/l7-a-cloud`, `l7-three-answers`, `l7-say-neither`). The step
    pictures reuse the old L6 art, which shows exactly these moments.

---

### Lesson 8 (68) · Make It Do Something

- **Idea:** When I check a guess, my AI can make my world move. A wrong guess I catch makes nothing happen.
  **New word:** none (the **when** block is known from the coding modules).
- **Concy's problem:** "Guests love it when things move! Let's make your stand react."
- **Callback:** "You built games with blocks. Now your AI's guess can start your blocks."
- **Tricky List:** used, not grown. A drawing from the list is used to show a caught wrong guess.

**Opening story (3 slides)**
1. Concy's stand with bubbles rising when a ⭕ is drawn. *Draw ⭕ → bubbles!*
2. The ✅ check between the AI and the world. *First you check. Then it moves.*
3. A wrong guess with ❌ and a still world. *Catch a wrong guess, and nothing moves.*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | Make it move | Story | 3 slides | Seen | — |
| 2 | Pick your worlds | Puzzle | ⭕ → pick a world and what happens (🌊 bubbles, 🌷 flower, 🚀 rocket…); 🔺 → a different one. The **Save** button stays on screen | Both picked, saved | Pictures only |
| 3 | Build your ⭕ blocks | Board (BlockLab) | Snap **when ⭕** → **open world** → **play** (the blocks start with the child's world already chosen) | Test ⭕ opens the planned world and plays the action | Rail: **the world, big**, the plan as pictures inside it, and ONE action: *"1. Snap 🌍 and 🎬 into ✅ when ⭕. 2. Press ▶. 3. Tap ⭕ test."* Mismatch: *"Your plan says 🌷 Garden. Your blocks open 🌊 Ocean."* |
| 4 | Build your 🔺 blocks | Board (BlockLab) | The ⭕ blocks **are still there** (carried). Add a second **when 🔺** stack | Both tests work | Same rail rules |
| 5 | Draw, check, watch | Board (live) | ▶, draw ⭕, check ✅ → the world moves. Then draw something from the Tricky List (an upside-down triangle or a cloud) → the AI guesses wrong → the child taps ❌ or 🚫 → nothing moves | One checked guess moved the world **and** one wrong guess was caught | *"Good catch! You stopped the wrong world."* |
| 6 | Quick check | Check | Q1 "Your AI guessed wrong. You tapped ❌. What happens?" (Nothing moves · The world moves). Q2 "What starts your blocks?" (A guess I checked · Any drawing) | Both | — |
| 7 | It moves! | Celebrate | **Their** world and plan (not a stock ocean, L7-17). Concy: *"Tomorrow a friend tries it!"* | — | Built from the record |

- **Board time:** 32 of 45 min (71%).
- **Kept:** the world plan picker, WorldStage, the painted worlds, the honest code gate.
- **Changed:**
  - the rail rebuilt (M-06);
  - blocks carried between steps (M-05);
  - blocks start from the saved plan;
  - mismatch and empty-rule messages in words (L7-03, L7-13);
  - the missing-play-block stall fixed (L7-04);
  - auto-restart when blocks change (L7-05);
  - the iPad workspace fits (L7-06);
  - tap-to-add blocks as an option (L7-07);
  - "Finish 🎉" becomes "Next →" (L7-14).
- **Catch-up:** no AI → Concy's practice AI; no plan → step 2 makes it.
- **As built (2026-10-08):**
  - Lives in `doodle-l8-studio-swap` (the persistence key); the old studio-swap content becomes L9's material.
  - **Rail rebuilt (M-06), `WorldStage.tsx`:** the world, big, always on top (the plan drawn as the child's
    painted worlds until a world opens); ONE next action as dots plus words; the step's own board only (check:
    the ⭕/🔺 test buttons; live: draw → 🔍 Guess → ✅ / ❌ / 🚫, with their Tricky List cards); one message in
    Grade-1 words. Gone: traces, "→ … → …", "signal", the "not an AI guess" badge, the "Who is drawing?" switch
    (now `guest: true`, for L9).
  - **Blocks carried (M-05), `lib/doodle/worldSeed.ts`:** a step with no saved blocks starts from the plan:
    the ⭕ step gets the ⭕ hat with its 🌍/🎬 blocks loose beside it (already set to the plan); the 🔺 step
    carries the ⭕ rule and adds the 🔺 hat the same way; the live step carries both (`stageConfig.seed`).
  - **Messages:** empty rule (L7-02/13), missing play block, and the bench no longer stuck on "wait" (L7-04);
    wrong world or action named against the plan (L7-03), also as the panel's "not yet" reason (`whyNot`).
  - **Runs:** a block change while running restarts the run (L7-05); a stopped or replaced run no longer pops
    "Not there yet"; the program listens until Stop (L7-20).
  - **Catch:** ❌ "No, it's wrong" is a new gate action (`reject`): recorded, nothing moves. A Tricky List card's
    truth is known, so ✅ on its wrong guess asks "Is it really a ⭕? Look again!". The live step needs one move
    AND one catch (`catches: 1`).
  - **Tablet (L7-06):** on world steps ≤1100px the rail is 300px, so both rules and their dropdowns fit at
    1024×768; Guess sits beside Undo/Clear, and the answers scroll into view.
  - **"Finish 🎉" → "Next Level →" (L7-14)** in strict-order lessons until the true last step.
  - **Pick your worlds (L7-15):** painted worlds and emoji actions, the Save bar always on screen, a saved plan
    comes back picked.
  - **Not built:** tap-to-add blocks (L7-07; the seed reduces each rule to two drags), and listing the open
    world's actions first in the play dropdown (L7-16).
  - New pictures: slides 2 and 3 (`beats/l8-first-you-check`, `l8-catch-a-wrong-guess`); slide 1 and the step
    pictures reuse the old L7 art.

---

### Lesson 9 (69) · A Friend's Turn

- **Idea:** Other people draw differently. I keep checking and keep teaching. **New word:** none.
- **Concy's problem:** "Tomorrow is the Expo! Let a friend try your AI first."
- **Callback:** "You made your AI move your world."
- **Tricky List:** the friend's tricky drawing is added and fixed; the whole list is reviewed and **one entry
  is starred to show at the Expo**.

**Opening story (3 slides)**
1. A friend's hand drawing at the stand. *A friend draws in their own way.*
2. Concy with a finger to her lips. *Watch. Don't help their hand.*
3. The Tricky List with a ⭐. *Pick the best one to show the guests!*

| # | Step | Type | What the child does | Must happen to pass | Words on screen |
|---|---|---|---|---|---|
| 1 | A friend's turn | Story | 3 slides | Seen | — |
| 2 | Friend tries it | Board (live) | A friend draws 3 shapes, **or** the child taps **"Sam's drawings"** (3 big cards, Sam named on screen). At least one card is proven to fool a typical AI. The child checks each | 3 checked; each wrong one added to the Tricky List | *"Sam drew these for you."* |
| 3 | Teach it one more | Board (learn) | Add the friend's tricky drawing to the **right tray**, ⚡ Teach, try it again | Re-run done; entry status set honestly (✅ fixed / 🤔 still tricky) | *"Put Sam's drawing in the right tray."* |
| 4 | My Tricky List | Board (list) | The whole list from L1–L9, with pictures and statuses. Tap ⭐ on the one to show at the Expo | One entry starred | *"Which one will you show the guests?"* |
| 5 | Quick check | Check | Q1 "A friend's drawing fooled your AI. What can you do?" (Teach it one more · Nothing). Q2 "Is your AI right every time?" (No, I still check · Yes) | Both | — |
| 6 | Ready for the Expo! | Celebrate | Their AI, their world, their list counts ("8 tricky things: 3 fixed ✅, 3 it doesn't know 🚫, 2 still tricky 🤔"). Concy: *"Tomorrow, we show the guests!"* | — | Built from the record |

- **Board time:** 31 of 45 min (69%).
- **Kept:** the visitor's sheet idea (L8 today), bigger and named; `learn` mode.
- **Cut** (product and UX process, or covered by modules 15–16):
  - L8's trace triage, review etiquette and "revise with a reason";
  - L9's guest directions;
  - L9's exhibit form;
  - L9's observation study;
  - L9's feedback prioritising;
  - the approval and sharing slides.
- **As built (2026-10-08):**
  - Lives in `doodle-l9-ready-for-guests` (the persistence key). It is a doodle-bench lesson; no blocks.
  - **Proven (`lib/doodle/friendCards.test.ts`):** Sam's sideways 🔺 fools Concy's practice AI, Concy's L1 AI and
    an AI that learned L5's upside-down kinds; Sam's ⭕ and plain 🔺 fool none of them; teaching the sideways one
    fixes it and breaks no circle. A puffy (curved-sides) triangle fooled them too, but at card size it read as a
    lumpy circle, so a child answering honestly would be marked wrong; it was dropped after playing.
  - **Step 2** is the L4 trick board in `friend` mode: named ("Sam drew these for you"), no prediction game, every
    wrong guess goes on the Tricky List (no "Not tricky"). Only Sam's sheet is offered; a real friend drawing on
    the pad is left to the teacher (the online class has no second child at the device).
  - **Step 3** (`teachone`): the child picks the right tray (a wrong one gets a look-again), ⚡ Teach, ▶ Try it
    again; ✅ Fixed is stamped only when the record shows it right. Every phase is read back from the record. Sam's
    card joins the child's trays (`KIND_PACKS`).
  - **Step 4** (`star`): the whole list with pictures, statuses and lesson numbers, counts on top; one ⭐ at a time.
  - **Celebration:** their worlds, their list as counts by status, and the starred drawing.
  - The legacy L10's `clear-directions` concept was dropped from its visitor step: the redesign cut guest
    directions, so nothing teaches it any more.

---

### Lesson 10 (70) · Expo Day (placeholder)

Depends on the platform-wide **shareable portfolio artefact** (BACKLOG.md, "Project sharing"). Content to
design once that exists:
- the child shows their AI live (a guest draws, the child checks);
- Concy reads the starred Tricky List entry;
- the module's artefact is saved to the portfolio as **"My first AI"**: the child's teaching cards, their world,
  the Tricky List with pictures and statuses, and Concy's note;
- it can be shared in the way the platform feature allows (teacher-approved link, or print and download for
  home).

**Not to ship** as specified until the feature exists. Today the only option is the current L10, which this
redesign replaces.

---

## Part C · What has to be built (engineering view)

| # | Build | Used in | Today |
|---|---|---|---|
| 1 | **Tricky List**: a ledger event (drawing pixels, AI answer, status, lesson); header chip; list view; "Add to my Tricky List" on test boards; status changes (fixed / still tricky / not one of its shapes); star | L1–L10 | Does not exist. The only confusion artefact is one L3 card |
| 2 | **Gates that require the idea**: a slot stays open until its condition is met (declared shape, Neither chosen, a wrong guess decided, a correction naming the true shape); picture-button declarations. Near-copy refusal dropped (cannot be measured; see L3) | L3, L4, L5, L7 | One look-again, then anything passes (M-04) |
| 3 | **Predict row on the test pad** + "You said / It said" kept side by side | L1–L4, L7 | Demo board only, and it disappears |
| 4 | **Visible Teach moment** (cards fly in, lamp, Concy) | L2, L5, L6, L9 | A button label change |
| 5 | **Concy speech bubble**: Concy's lines shown on screen | All | Lines hidden in `say`; voice off |
| 6 | **Concy's practice AI** (catch-up) and Concy's proven card packs (▽ ◁, cloud, Sam's drawings), proven headless like `eval-trainer.ts` | L3–L9 | Dead ends; planned misreads don't happen |
| 7 | **World rail rebuilt**: the world big, the plan as pictures, one action at a time; blocks carried between steps and seeded from the plan | L8 | Eight-panel stack, empty hats (M-05, M-06) |
| 8 | **Navigation that cannot skip boards**; celebrations and the "Project Shipped" modal read the record | All | → arrow skips everything (M-03) |
| 9 | **Grade-1 word pass** on every on-screen string, plus a CI check for the banned words in Part A | All | 20–31-word instructions; untaught words |
| 10 | **Shareable portfolio artefact** (platform-wide) | L10, and every module's final lesson | Public share route is a 404 stub (BACKLOG.md) |

**Order:** 1, 2, 6 and 5 first (they carry the learning), then 3, 4 and 8, then 7 (L8 only), then 9 across the
board. Item 10 is its own platform project.
