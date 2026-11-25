# My Picture AI: the right-rail design for the Teach the Machine code steps

A design for the rail in each code step of Teach the Machine (Grades 1–2). It covers L1, L3, L4, L5, L6, L7, L8, L9 and L10. L2 has no code step; it uses the bench only.

The bar is Suneet's: "the right rail interaction needs to be awesome here, not subpar."

## What is in this folder
- `storyboard.html`: every key frame, drawn at the real board size (373 × 540).
- `shots/`: the rendered pictures.
  - `shots/01-system.png` to `shots/10-l10.png`: one picture per section.
  - `shots/frames/<lesson>-<n>.png`: each frame on its own.
- `tools/shoot.mjs`: re-renders the pictures with Playwright and reports anything that sticks out of a frame. It reports none today.
- `ref/`: a screenshot of the robo-big-day-out BlockLab step, taken from the local server (5248). It was read-only: the intro modal was hidden in the page and every API write was blocked.

**The coding shapes follow DECK-UPDATE round 4, section C.** That file changed during this task, so round 4 overrides the brief I was given:
- L4 uses an event, "😮 when it's fooled". It is not an if.
- L6 is a tally the child watches tick. It is not a variable.
- L8 is a single action, "📋 add to my Tricky List", placed under the L4 event.
- L9 is "repeat 3", plus a picture graph and the word "data".
- The class Tricky List entry is the triangle on its side (`practice-triangle-4`).

---

## 1. What I studied, and what it taught me

### What makes the demo rails good
- **One thing moves, slowly enough to read.**
  - The maze robot steps every 600 ms on purpose (`lib/blockly/stages/MazeStage.tsx:533`, with the comment at `:25-26`).
  - The shipped L3 compare sweep lights one example every 380 ms (`components/concepts/DoodleM8L3Activities.tsx:83`). It then holds the answer for 4.5 s "long enough for a class to read" (`:174`).
- **Each event gets its own reaction, scaled to what it means.**
  - Archery gives every hit a flash, a burst, a sound that rises with the streak and a streak word ("DOUBLE!", `ArcheryStage.tsx:92-93`).
  - A miss gets a softer reaction of its own.
  - The win is a separate, bigger moment: Maze's eight-emoji `WIN_BURST` (`MazeStage.tsx:9`, animated at `:2011`).
- **The win belongs to the child.**
  - The workshop rail shows the rocket the child painted (`WorkshopStage.tsx:1-20`).
  - It does not show a generic trophy.
- **The board stays still and the actor moves.**
  - The maze grid never reflows.
  - Robo moves across it, and the grid fills most of the rail (`ref/robo-big-day-out.png`).
- **A failure says WHY, in the stage's own words.**
  - `AppLabPanel.tsx:796-798` calls `whyNot()` and shows the answer as the pill.
  - With no `whyNot()`, the pill is the generic "Not there yet".
- **The win flows into the standard card.**
  - A win marks the task done and fires `onWin` after a 450 ms glow (`AppLabPanel.tsx:769-781`).
  - So a rail only has to own the 450 ms before the card.

### What is subpar in the module's stages today (for a 6-year-old)
**WorldStage** (`lib/blockly/stages/WorldStage.tsx`, the rail for L7 to L10 today):
- **The AI is missing from its own program.**
  - In check mode the "⭕ test" button sends a label with no drawing and no picture AI (`TestButtons`, `:339`).
  - The child presses a button and a world opens. The machine they are learning about never appears.
- **The rail is dead while it runs.**
  - With no plan it shows "🌍 Pick your worlds first." in a flat lilac box (`:320`).
  - The lower half is a step list and a lone button.
  - Seen in the earlier session's screenshot `scratchpad/bl-l8/14-running.png`.
- **It is all text.**
  - It shows step dots, then a sentence, then a message card.
  - The only motion is one emoji gliding across a painted picture (`:549` and on).
- **It has no sound.** WorldStage imports nothing from `lib/sfx.ts`.
- **It uses old wording.** "Concy's practice AI" (`:449`, `:456`, `:529`) breaks round 2's naming decisions (2 and 19).
- **The win is buried.** On a win, the XP, level-up and badge toasts cover the rail's message and button (`bl-l8/15-tested.png`).

**DoodleStage** (`DoodleStage.tsx:52-54`):
- It is a wrapper around the training bench, with no-op handlers.
- It is good for the bench lessons. It does not drive a program and is not a rail.

**The parked tester stages** (`class-lab-ttm-staging/.../ttm-code-steps-2026-11-13.patch`: TesterStage `:1243`, FoolStage `:981`, BetterStage `:710`, testerKit `:1641`). The bones are good: one fixed board scaled whole, chunky buttons, a bug stamped on its row, and `whyNot` pills. But:
- **The "thinking" is fake.**
  - `useSpin` flips ⭕/🔺 every 110 ms "like a slot machine" (testerKit, `useSpin`).
  - That suggests chance. The real engine is k = 1 and deterministic (`lib/trainer/engine.ts:1-22`), and it finds ONE most alike example (`m8l3Activities.ts:55-59`, which returns `nearestId`).
  - The spin hides the one thing L3 teaches. A 110 ms flicker also smears on a video call.
- **The answer has no reason.** The examples are never shown, so the child cannot see WHERE the answer came from.
- **The buzzer breaks a written rule.** `playBugBuzz` is a sawtooth buzzer. `lib/sfx.ts:239-240` says "Never a sound for a wrong answer: a buzzer reads as a telling-off at 6."
- **Each lesson has its own board.** The rows of L3, the fooled rows of L4 and the before/after of L5 look like three games, not one machine growing.

**Platform gap:**
- No block glows on the canvas while it runs.
  - `MazeStage.tsx:27-28` says "Active block in the kid's program highlights via the worker".
  - Nothing in `client/src` calls `highlightBlock`; I grepped for it.
- So in every BlockLab lesson today, the child cannot see which block is running.

---

## 2. Design principles
1. **One machine, everywhere.**
   - The rail's hero is the SAME wooden picture-AI TV (`AiBox`, `components/concepts/DoodleM8L2Diagrams.tsx:37`).
   - It stands in the same warm room and on the same birch table (`RailScene`, `components/concepts/RailTv.tsx:22`) as every L1–L5 board and slide.
   - The code steps do not invent a new world.
2. **It grows one part a lesson.** Each lesson bolts ONE new part onto the bench, in a fixed home:
   - L1: tray, lamp, shelf, belt and stamp;
   - L3: pad and loop track;
   - L4: Keep box and the "!" event;
   - L5: the before/after slots and the shelf growing;
   - L6: the tally;
   - L7: the window and its wire;
   - L8: the Tricky List;
   - L9: the mailbox and the picture graph;
   - L10: all of it.
3. **The truth, shown.**
   - Every answer comes from `askAI()`, and its ⭐ is the real `nearestId`.
   - The compare sweep lights every example, then a dotted beam runs from the ⭐ example to the screen.
   - There is no spin, no confidence bar and no "thinking…" theatre.
   - Same drawing, same ⭐, same answer, and the rail says so ("same as before").
4. **Machine voice, person voice.**
   - The machine's answer is a blue printed label: "📺 Circle".
   - The child's check is a rubber stamp at an angle: 👍 fits · 👎 doesn't fit · 🤚 not sure.
   - So children SEE that the AI prints and a person decides.
5. **Events are amber and come from one lamp.**
   - The lamp in the hat block's colour lights for ▶ (L1), "!" when it's fooled (L4, L8) and ✓ for a checked drawing (L7).
   - Lamp lit = an event happened.
6. **Motion teaches; decoration waits.** Motion shows what a block does: the drawing flies in, examples light, the ⭐ beams, the label prints, the card rides the belt, the stamp thumps, a tally mark flies, a list card pins.
   - Confetti is only for the win.
   - The block tag in the corner always names the running block, in its BlockLab colour.
7. **One fixed board, scaled whole.**
   - The board is 373 × 540 and is drawn once. It scales with a transform, the way testerKit `useBoardScale` does.
   - The pad and buttons stay real size.
   - Nothing reflows between lessons or screen sizes, so the teacher's shared screen and every child's tablet show the same picture.
8. **One line, one row.** The rail asks one question (≤ 6 words) and shows only the buttons needed now.
9. **A bug is shown where it happens.**
   - A sticky note slaps onto the spot, and the run stops there.
   - The fix goes in BlockLab's own pill (`whyNot`). Each pill names the block to move.
   - The sound is a soft wood tock, never a buzzer.
10. **The win shows THEIR work, a different payoff each lesson:**
    - L1: the three stamped cards;
    - L3: three fair tests;
    - L4: the drawing in the Keep box;
    - L5: before → after;
    - L6: the tally, then and now;
    - L7: their world, opened by their checks;
    - L8: their list;
    - L9: their graph;
    - L10: their portfolio card.
11. **Built for a shared screen.** Rules for a class watching the teacher's screen over a video call:
    - drawings are drawn with thick lines (≥ 5 px at 60 px);
    - the AI's answer is 23–27 px and the rail's line 16.5 px;
    - fills are high contrast;
    - nothing flickers faster than 300 ms;
    - in L10 a spotlight dims every part the running block does not touch.

---

## 3. The shared visual system (storyboard: `shots/01-system.png`)

| Part | Where on the board | States | Meaning |
|---|---|---|---|
| Block tag | top left | idle (white) · running (block colour + white dot) | the running block, in its BlockLab words |
| AI tag | top right | MY PICTURE AI (lilac) · PRACTICE PICTURE AI (sand) · PICTURE AI (L1–2, "the picture AI we met") | whose machine this is |
| Lamp | on the machine's head (L7: on the window) | off · listen (breathing ring) · ▶ · ! · ✓ | an event happened |
| Machine | centre, 150–171 px wide | off (grey glass, "Press ▶") · on (blue, "?") · looking (drawing + scan line + …) · says ("It says / Circle"; "same as before") | the picture AI |
| Input | left column | tray of 3 cards (L1, L6) · pad card + real-size pad sheet (L3–L8) · mailbox (L9–10) | where a drawing comes from |
| Shelf | under the machine, on a plank that names it ("My examples") | rest · sweep (amber) · ⭐ most alike (purple + beam) · NEW (green) · wrong name (red) → fixed (green) · dim | its examples and their names |
| Belt | the table, 3 places (L5: BEFORE / AFTER) | empty dashed · pulse (next) · card · active (purple) · good (green) · bug (amber) · gold (fooled it) | results in order |
| Loop track | under the belt, from L3 | fills 1/3, 2/3, full ring | repeat, lap by lap |
| Printed label | card bottom | "📺 Circle" · struck through after 👎 (L7) | machine voice |
| Stamp | card's top-right corner | 👍 green · 👎 red · 🤚 slate | person voice |
| Bug note | on the spot | yellow sticky, ≤ 5 words + one small line | where it went wrong |
| Program memory | right column | Keep box (L4–5) · tally (L6) · window + wire (L7) · Tricky List (L8, L10) · picture graph (L9) | what the program changed |
| Bar | bottom 88 px, white | one line + buttons | the one question now |

**Shelf counts are the real ones.**
- My picture AI has 4 examples: 2 circles + 2 triangles (`L2_PER_NAME = 2`, `client/src/lib/doodle/m8l2Activities.ts:24`). It has 5 after the L5 Teach.
- The practice picture AI has 6: 3 + 3 (`practicePictureAI`, `m8l3Activities.ts:47`).
- Every ⭐ in the storyboard sits on an example that is on that shelf.
- The hat is the real BlockLab text, "🟢 when green flag clicked" (`client/src/lib/blockly/blocks.ts:74`).

**Colours.**
- From `client/src/index.css:115-170`:
  - `--lc-current #8839ef` for the ⭐ and the active card;
  - `--play-right #22c55e` and `--play-wrong #ef4444` for the stamps and wins;
  - `--play-again #f59e0b` for the sweep and bug notes;
  - the CTA in `--snap-pink → yellow`, as `RailCta` (`RailTv.tsx:54`).
- The machine's wood and lilac come from `AiBox`. The screen is blue when on, never green (the comment in `AiBox`).
- The block colours are the ones the parked toolbox already uses:
  - event #FFAB19, draw #E8731A, guess #9966FF, ask #4EA1FF, check #0F9D74, repeat #0FBD8C;
  - keep #EAB308, Teach #7C3AED, tally #FF8C1A, list #FF661A.
- Type: Inter.

---

## 4. Per lesson: frames, and what moves and why

The timings are targets. The answers in the frames are layout examples; the product always shows the engine's own result.

### L1 · when green flag clicked + steps in order
**Program:** `🟢 when green flag clicked` · then `🤖 ask the picture AI`, `📺 show its answer`, three times.
**Machine:** the practice picture AI, labelled "Picture AI".

| Frame | What moves (ms) | Why it teaches |
|---|---|---|
| 1 Waiting | nothing; the machine is grey, 3 cards wait in the tray, 3 dashed belt places | where the input comes from and where results go is visible before any code runs |
| 2 ▶ | the lamp flashes ▶ (amber, 300), then the screen glows on (250) | an event starts the program |
| 3 🤖 ask | the top card flies tray → screen (450); a scan line; the examples light one by one (380 each) | it works from its examples, all of them |
| 4 It answers | ⭐ on one example + a beam to the screen (300); "It says Circle" pops (380) | the answer comes FROM an example (no words for it yet) |
| 5 📺 show | the drawing drops onto belt place 1 (450); the label "prints" (150); the belt nudges | two blocks, two visible jobs, in order |
| 6 I check | tap a sign → the stamp thumps onto that card (200) | "AI can be wrong. I check." |
| 7 Bug | show runs first: an empty frame slides to place 1 and a sticky note lands | order matters, and the cost is visible |
| 8 Win | the three stamped cards glow in turn (150 stagger), confetti | they caught the wrong one |

**Pills:**
- "It has not answered yet. Put 🤖 ask before 📺 show."
- "Only 2 drawings were asked. Add 🤖 ask and 📺 show."
- "Put your blocks under 🟢 when green flag clicked."

### L3 · repeat
**Program:** `🟢 when green flag clicked` · `🔁 repeat 3 { ✏️ draw a new drawing · 💭 my guess first · 🤖 ask my picture AI · 👀 I check its answer }`

| Frame | What moves | Why |
|---|---|---|
| 1 Waiting | the shelf now shows MY examples; a pale loop track | the same machine, now theirs |
| 2 ✏️ draw | the real-size pad slides over the wall; 1/3 of the loop track lights green; "1 of 3" | a block can wait for a person; you can watch the laps |
| 3 💭 guess | an empty bubble pops on the drawing, then fills with the tap | guess first, so the answer can surprise you |
| 4 🤖 ask | fly in · sweep · "⭐ most alike" + beam · name | shipped L3: "It finds the most alike example. It says its name." |
| 5 👀 check → lap 2 | the stamp; the track fills to 2/3; a green pulse runs back to the pad | repeat = the same steps, a new drawing |
| 6 Bug | lap 2 brings back the SAME drawing, the same ⭐, the same answer ("same as before"); a note | a fair test is a new drawing (shipped L3), shown deterministically |
| 7 Win | the track closes into a ring; 3 cards glow | their 3 tests, saved for L4 (own AI only) |

**Pills:**
- "Same drawing again! Put ✏️ draw inside 🔁 repeat."
- "Nobody checked its answer. Add 👀 check after 🤖 ask."
- "It answered before your guess. Put 💭 before 🤖 ask."

### L4 · when it's fooled (an event)
**Program:**
- `🟢 when green flag clicked` · `🔁 repeat 3 { ✏️ draw a tricky one · 🤖 ask my picture AI }`
- `😮 when it's fooled { ⭐ keep it for Lesson 5 }`

| Frame | What moves | Why |
|---|---|---|
| 1 Waiting | an open Keep box on the right | parts of the program are parts of the machine |
| 2 draw + say | pad; then "What did you draw?" → a grey "you drew 🔺" chip | the truth comes from the person who drew it |
| 3 ask | ⭐ + beam lands on a circle example, "It says Circle"; the two chips slide to the lamp from both sides | fooled = what I drew ≠ what it says |
| 4 fooled | the lamp flashes "!", "Fooled!" pops gold; the tag becomes the 😮 hat; the drawing flips into the box; the box star glows | an event: it happened, so ITS blocks ran (the same lamp as ▶) |
| 5 Not fooled | the chips match; the lamp stays dark; the card rides on | no event, no keep; nothing broke |
| 6 Bug | keep placed inside the repeat: a RIGHT answer is kept with the lamp dark; it hops back out; a note | a block under an event hat runs only on that event |
| 7 Win | the lid closes; the window shows the kept drawing; the fooling card is gold | their find. With 0 found: "Not fooled this time. You tested fair." |

**Pills:**
- "It got that one right. Put ⭐ keep under 😮 when it's fooled."
- "Same drawing again! Put ✏️ draw inside 🔁 repeat."

### L5 · order (test, Teach, the same test again)
**Program:** `🟢 when green flag clicked` · `🧪 test the tricky one` · `✏️ draw a new example` · `📚 Teach` · `🧪 test the tricky one`

| Frame | What moves | Why |
|---|---|---|
| 1 Waiting | the belt has BEFORE · 📚 · AFTER; the shelf ends in a "+" | the board asks the question |
| 2 test (before) | the kept drawing hops box → screen; ⭐ on a circle; it goes to BEFORE with 👎 | measure first |
| 3 draw | pad: a NEW turned triangle, then its name | teach the missing KIND |
| 4 📚 Teach | the new card arcs onto the "+" place; NEW tag; the shelf has one more card | only Teach changes it, and you can see what changed |
| 5 test again | the same drawing; the sweep includes the new card; ⭐ lands ON it; "Triangle"; "changed!" | why it changed, truthfully |
| 5b Honest | ⭐ stays on the old circle: "Still Circle" | Teach is not magic; still a win (the order was right) |
| 6 Bug | the second test before Teach: same ⭐, same answer on AFTER; a note | the shelf did not change, so the answer couldn't |
| 7 Win | BEFORE / AFTER glow side by side | their before/after pair |

**Pills:**
- "You tested again before you taught it. Put 📚 Teach before the second 🧪 test."
- "Test it first too. Then you can see if it changed."

### L6 · a tally (reach, by doing)
**Program:** `🟢 when green flag clicked` · `🔁 repeat 3 { 🤖 ask about a test drawing · 👀 I check · ✏️ make a tally mark }`
**Machine:** the practice picture AI, with one wrong name on its shelf.

| Frame | What moves | Why |
|---|---|---|
| 1 Predict | 🤔 pins on the drawings they think will be wrong | reach: guess how far one problem spreads |
| 2 lap 1 wrong | ⭐ on a circle example NAMED Triangle → "Triangle"; 👎; a chalk mark flies to the 👎 row | the answer is the ⭐ example's NAME, even a wrong one |
| 3 lap 2 right | 👍; the mark lands under 👍 (orange, then ink) | a tally is marks you can count |
| 4 Same culprit | both 👎 cards beam back to ONE shelf card; the rest dims; its tag wobbles | one wrong name changed two answers |
| 5 Fix + Teach | tap the card: Triangle → Circle (green); 📚 Teach again | "Find it. Fix the name. Teach again." done with hands |
| 6 Bug | the mark block is outside the repeat: 3 checks, 1 mark | inside = every time |
| 7 Win | three marks land under 👍; "last time: 👍 1" stays | the marks are the evidence |

**Pill:** "3 checks but only 1 mark. Put ✏️ make a tally mark inside 🔁 repeat."

### L7 · when a checked drawing is ⭕ (the existing block)
**Program:** `✅ when a checked drawing is ⭕ { 🌍 open world 🌊 Ocean · 🎬 play 🐟 fish swim }`, plus one for 🔺.

| Frame | What moves | Why |
|---|---|---|
| 1 Listening | the shutters are closed; the window lamp breathes; the wire is dark | a handler waits |
| 2 Draw + answer | the usual ask; the window does NOT react | an answer is not yet an event |
| 3 👍 → world | the stamp → an amber dot runs up the wire → the lamp ✓ → the shutters slide → Ocean → 🐟 swims (the tag follows each block) | THIS is the event |
| 4 The star | the never-taught star still finds ONE triangle: "Triangle", in the same look as a right answer | recall: it never says maybe; only its own names |
| 5 👎 → nothing | the label is struck through; the wire stays dark; the shutters only shake | only a checked answer makes something happen |
| 6 Bug | 🌍 placed under ▶: the window bursts open before any drawing | which event a block hangs on decides WHEN |
| 7 Win | the world stays open; 2 👍 cards and the struck star | their decisions, side by side |

**Pills:**
- "It opened before anyone checked. Put 🌍 open world under ✅ when a checked drawing is ⭕."
- Keep WorldStage's existing "Your ⭕ blocks are empty…" (`WorldStage.tsx:237`).

### L8 · add to my Tricky List
**Program:**
- `🟢 when green flag clicked` · `🔁 repeat 3 { ✏️ draw a tricky one · 🤖 ask · 👀 I check }`
- `😮 when it's fooled { 📋 add to my Tricky List }`

| Frame | What moves | Why |
|---|---|---|
| 1 Waiting | the clipboard: row 1 is the class find (the triangle on its side); rows 2–4 are numbered and empty | a list is a numbered column, in order |
| 2 👎 → "!" | a very small circle (its line gets fat in the box, "like a blob") → "Triangle"; 👎; the lamp "!" | L4 recalled in one beat |
| 3 📋 add | the card shrinks, flies to the next empty row, a pin pops; the badge 1 → 2 | add = at the END; it stays after the run |
| 4 👍 | the lamp stays dark; the list does not move | only fooled ones join |
| 5 Why? | the row glows; four big buttons: 🆕 Never saw one · 🏷️ Wrong name · 🚫 Not its shape · 🤚 Not sure yet | L1's "only the examples people gave it", three ways |
| 6 Bug | add placed inside the repeat: a 👍 card joins; a note | the right things go in a list |
| 7 Win | the pins bounce 1, 2, 3 | their list; it feeds L10 |

**Pill:** "That one was right. Put 📋 add under 😮 when it's fooled."

### L9 · repeat 3 over visitor drawings, then a picture graph
**Program:** `🟢 when green flag clicked` · `🔁 repeat 3 { 🤖 ask about a visitor drawing · 👀 I check }`

| Frame | What moves | Why |
|---|---|---|
| 1 Waiting | a blue mailbox showing 3, flag up; an empty "Our results" graph | will it work for other people's drawings? |
| 2 Lap 1 | the flag wiggles; an envelope pops out and opens; the drawing flies in; 3 → 2 | repeat 3 = three envelopes |
| 3 Run ends | the flag is down (0); 3 stamped visitor cards | "it works for my drawings, not always yours" |
| 4 Picture graph | tap a card → it stacks in 👍 or 👎; "data" pulses once | "Data: the things we collected." (round 4 B) |
| 5 Bug | ask outside the loop: 1 asked; the loop spins twice with nothing to do; 2 places stay "?" | outside = once |
| 6 Win + predict | a dashed "?" place over the column they predict | a graph helps you guess what comes next |

**Pill:** "Only 1 drawing was asked. Put 🤖 ask inside 🔁 repeat 3."

### L10 · the whole program, live
**Program:**
- `🟢 when green flag clicked` · `🔁 repeat 3 { ask · check · ✏️ tally }`
- `😮 when it's fooled → 📋 add`
- `✅ when a checked ⭕ → 🌍 open world`

| Frame | What moves | Why |
|---|---|---|
| 1 The machine I built | every part, compact; the example they taught in L5 is still marked NEW | one machine, grown one part a lesson |
| 2 Spotlight | parts the running block doesn't touch dim (0.38 veil, 200 ms) | on a shared video screen, the spotlight is the teacher's pointer |
| 3 Live check | the same stamp; each part reacts as in its own lesson | nothing new: all theirs |
| 4 Portfolio card | the shelf, list, tally, before/after and world each fly into one card (150 ms stagger), then a sparkle; "Saved to my Portfolio" | the child owns the result |

---

## 5. Win and fail states (all lessons)
**Win (the rail owns about 1.2 s, then the standard level-complete card, `AppLabPanel.tsx:769-781`):**
1. The belt cards glow green in turn, 150 ms apart.
2. A ribbon drops over the top strip, in the lesson's colour (green; gold for finds; purple for Teach).
3. 8 bursts from the part that changed (the machine, the box, the tally, the list), like Maze's `WIN_BURST`.
4. `playAllDone`.

**Fail:**
- The run halts at the bug, the way the parked stages do (`halted`, so the rest of the program does nothing).
- A sticky note lands ON the spot:
  - it rotates ±4–6°;
  - it drops in 220 ms with a little overshoot;
  - it has a title of ≤ 5 words and one small line.
- The bar says "Fix it, then press ▶".
- BlockLab's pill comes from `whyNot()` and names the block to move. Instruction-names-block rule: every pill above names a block.
- There is no red shake on a child's check: a 👎 is a right act, not a fail.

**Look again:**
- shapeLooks (`lib/doodle/shapeLooks.ts:74`) still catches a stamp that plainly contradicts the drawing.
- The rail then shows the amber "Look again at your drawing!", as the parked TesterStage does.

---

## 6. Sound (`lib/sfx.ts`, synth, mute-aware)

| Moment | Sound | Status |
|---|---|---|
| a lamp event (▶, !, ✓) | `playLampOn`: soft rising two-note blip | NEW (~8 lines) |
| drawing flies into the screen | `playFeedWhoosh` | parked patch `:1879` |
| each example lit in the sweep | `playRailTick` (`sfx.ts:153`), very quiet | reuse |
| the answer lands | `playDing` (`:235`) | reuse |
| a stamp lands | `playStampThud` | parked `:1889` |
| 👍 only | `playRightChime` (`:242`) | reuse |
| a tally mark | `playRailTick` | reuse |
| a list card pins / Teach lands | `playPlaceTopping` (`:233`) | reuse |
| a fooled keep / a mailbox | `playServedSfx` (`:123`) | reuse |
| the world opens | `playTideSwell` (`:165`) | reuse |
| a bug | `playBugTock`: low wood tock, triangle wave | NEW. It replaces the parked `playBugBuzz` sawtooth, which breaks `sfx.ts:239-240` |
| the win | `playAllDone` (`:253`) (+ `playSettleJingle` `:137` for L10) | reuse |

**Dropped: `playScanBeeps`.** Three square-wave beeps read as "computing". The quiet ticks on the real sweep are the honest version.

---

## 7. Reused vs new

**Reused as is, or nearly:**
- **The machine and its room:**
  - `AiBox` (`components/concepts/DoodleM8L2Diagrams.tsx:37`);
  - `RailScene`'s wall and table (`RailTv.tsx:22`) and its looking-state scan (`TvFace`, `RailTv.tsx:86`);
  - `RailCta` (`:54`).
- **The engine:**
  - `askAI` → `nearestId` (`lib/doodle/m8l3Activities.ts:55`);
  - `useLessonAI` = `myPictureAI ?? practicePictureAI` (`DoodleM8L3Activities.tsx:58`; `m8l3Activities.ts:31`, `:47`);
  - `classify` (`lib/trainer/engine.ts:167`).
- **The sweep:** `useSweep` at 380 ms (`DoodleM8L3Activities.tsx:79`), with `ExamplesGrid`'s ⭐ look (`:130`) and `ExampleInk` (`components/concepts/PlayBoard.tsx:70`).
- **The pad and checks:** `DrawPad` (`components/draw/DrawPad.tsx:36`), `tooSmall` (`lib/trainer/strokes.ts:43`), `shapeLooks` (`lib/doodle/shapeLooks.ts:74`).
- **Celebration:** `Burst` (`components/templates/Celebrate.tsx:36`).
- **The parked stages' run logic** (patch `:1243`, `:981`, `:710`):
  - `wait()` / `give()` for blocks that wait;
  - `halted`, `whyNot`;
  - "save only on a win";
  - the RPC verbs `drawNew` / `askAI` / `checkAnswer` / `teach` / `retest` (worker patch `:1827-1866`, runtime `:1806-1826`);
  - `useBoardScale` (testerKit).
- **L7:**
  - WorldStage's handlers (`openWorld` / `playAction` / `awaitChecks`, `WorldStage.tsx:131-176`);
  - `reduceGate` (`lib/doodle/checkGate.ts:59`);
  - the `doodle_when_checked` hat (`lib/blockly/blocks-world.ts:35`);
  - `WORLDS` art (`stages/worlds.ts:37`).
- **Data:**
  - `addTricky` (`lib/doodle/ledger.ts:252`), `recordTrial` (`:144`), `addCard` (`:51`);
  - the `getPack` visitor pack, as WorldStage uses it.
- **Hosting:**
  - the `worldRail` path in `SproutSidebar.tsx:228`, extended the way the parked patch does for `tester`;
  - the `.sprout-rail--world` 300 px tablet width (`index.css:999`);
  - `hasGetResult` (`registry.tsx:65`).

**New:**
- **The shared rail kit "MachineBench"** (one component file):
  - the board frame + scale;
  - block tag, lamp, input slot, shelf (plank, sweep, ⭐, beam, NEW, rename);
  - belt + card + printed label + stamp;
  - loop track, bug note, ribbon.
- **Running-block feedback:**
  - the generator emits `await rt.step('<blockId>')` (STATEMENT_PREFIX, only for these toolboxes);
  - the stage shows the block tag;
  - AppLabPanel calls `workspace.highlightBlock(id)`.
  - This is class B because it touches the shared worker path; scope it to these stage types.
- **New blocks:**
  - L1 `ask` / `show`;
  - L4/L8 the `😮 when it's fooled` hat (an event, dispatched the way `awaitChecks` holds `doodle_when_checked`);
  - L6 `make a tally mark`;
  - L8 `add to my Tricky List`;
  - L9 `ask about a visitor drawing`.
- **Fixtures:** Keep box, tally, window + wire (rebuilt WorldStage live mode), Tricky List clipboard + reason picker, mailbox, picture graph, the L10 spotlight and the portfolio card hand-off.
- **Data:**
  - a `reason` on Tricky List entries. This is class C: a ledger contract, with fold, merge and tests.
  - The L9 picture-graph results, if they must persist.
- **Sound:** `playLampOn`, `playBugTock`.

---

## 8. Build size (estimate; I have not built it)

| Piece | New/changed code | Days | Gate |
|---|---|---|---|
| MachineBench kit + its tests | ~800 | 2.5 | B |
| Running-block tag + canvas highlight | ~80 | 0.5–1 | B (worker) |
| L1 (2 blocks, stage, step JSON) | ~280 | 1–1.5 | A/B |
| L3 (port the parked HabitStage onto the kit; drop the spin) | ~260 | 1 | B |
| L4 (the "when it's fooled" event hat + stage) | ~320 | 1.5 | B |
| L5 (port BetterStage; place test before AND after) | ~240 | 1 | B |
| L6 (tally block + stage + rename in the rail) | ~320 | 1.5 | B |
| L7 (WorldStage live mode rebuilt onto the kit; keep the gate and handlers) | ~300 | 1.5–2 | B |
| L8 (add block, clipboard, reason picker) + ledger `reason` | ~300 + ~150 | 2–3 | **C** |
| L9 (mailbox, picture graph, visitor pack data) | ~280 | 1.5 | B |
| L10 (compose, spotlight, portfolio card hand-off) | ~280 | 1.5–2 | B |
| **Total** | **~3.6k lines** | **~16–19 dev days** | |

Also required, per round 3: the builder scripts (`scripts/m8l3..5-build.py`) must carry the L3–L5 steps, or the next rebuild wipes them.

---

## 9. Risks
- **Performance:**
  - `classify` at k = 1 over 4–6 examples × 1024 floats takes well under 1 ms.
  - The cost is animation. Animate only `transform` and `opacity`: no animated `filter`, `box-shadow` or blur; the glows are static layers that fade.
  - The board is one scaled layer. The pad is NOT scaled, as in the parked sheet.
  - The sweep makes runs long: 380 ms × 4–6 examples (own picture AI: 4, or 5 after L5; practice: 6) × 3 laps ≈ 5–7 s of sweeping per run.
    - Rule: the full 380 ms sweep on the first ask of a run.
    - Then 120 ms per example on later laps and re-runs.
    - The ⭐ and beam always hold for 900 ms.
- **Reading level:**
  - The rail line is ≤ 6 words. The new words per lesson (cap of about 2, round 4 A7):
    - L3 "most alike" (shipped);
    - L4 "fooled" (shipped);
    - L6 "tally";
    - L8 "list" and "add";
    - L9 "data".
  - The pills run 8–14 words. The teacher reads them aloud. They are the longest text in the design; check them against the shipped pills.
  - The reason buttons are two words plus an icon.
- **Shared screen:**
  - On a video call, the 373 px rail is about ¼ of the shared screen, so on a child's tablet it is small. Hence the thick ink, big answers, no flicker under 300 ms and the L10 spotlight.
  - Do NOT add root CSS zoom to enlarge it: it breaks Blockly drag hit-targets (CLAUDE.md §7).
- **"My picture AI only on this device":**
  - Every stage takes `useLessonAI()`. The AI tag switches to PRACTICE, and nothing is saved to the child's own record (as the parked L3 does).
  - L5 teaches a copy and saves only on a win.
  - L8–L10 rows and the portfolio card carry "tested on the practice picture AI" (round 2, decision 2).
  - **To verify before building L8:** `DoodleTrickyList.tsx:10-12` says the list syncs ("another device shows the same list"). DECK-UPDATE round 2, decision 3 says a child keeps their own AI only on the same device. Which is true decides whether a child's Tricky List follows them.
- **Reduced motion:** do NOT freeze the teaching motion (CLAUDE.md §7). Only confetti, ribbon shimmer and the lamp's breathing may drop.
- **Event hat in L4/L8:** "when it's fooled" needs the truth: "you drew" in L4, the person's 👎 in L8. The event must fire from that, never from the AI alone, or the lamp claims a fact nobody checked.

---

## 10. Found this run
1. **There is no block highlight anywhere.**
   - Where: every BlockLab lesson. `MazeStage.tsx:27-28` claims one; `highlightBlock` appears nowhere in `client/src`.
   - Fix: the `rt.step(id)` + `workspace.highlightBlock` above, scoped to the new stages first.
2. **WorldStage check mode never involves the AI.**
   - Where: `WorldStage.tsx:339`. A label is sent with no drawing.
   - Fix: L7's design (draw → ask → stamp → event). Retire check mode for these lessons.
3. **WorldStage still says "Concy's practice AI".**
   - Where: `:449`, `:456`, `:529`. Round 2 decisions 2 and 19 say "practice picture AI".
   - Small and in-scope for whoever touches WorldStage next. Not fixed here: the repo is read-only for this task.
4. **The parked slot-machine spin fakes randomness.**
   - Where: testerKit `useSpin`, used by all three parked stages.
   - Fix: replace it with the real sweep + ⭐ + beam.
5. **The parked `playBugBuzz` contradicts `sfx.ts:239-240`.**
   - Fix: a soft `playBugTock`.
6. **WorldStage has no sound at all,** and its win is covered by toasts (`bl-l8/15-tested.png`).
   - Fix: the sound table above. Hold the XP and badge toasts until after the rail's 1.2 s win moment.
7. **DECK-UPDATE round 4 reshaped L4, L6, L8 and L9** while this design was being made. Any build brief written before it (an if in L4, a variable in L6, a for-each in L9) is stale.
