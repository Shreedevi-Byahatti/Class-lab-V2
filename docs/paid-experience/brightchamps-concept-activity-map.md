# BrightChamps "Coding Fundamentals" (G1–2) — Concept & Activity Map

*Extracted directly from the 10 teacher session decks in `source-brightchamps/`. This is the
**ground-truth map** of what each session teaches and the exact order of activities — the
basis for designing ClassLab's concept order (storyline comes after). Faithful to the decks;
labels/definitions quoted where they matter.*

---

## A. The fixed lesson DNA (every session is the SAME 55–60 min shell)

Every one of the 10 sessions runs this identical structure. This repeating shell is the real
"how":

| # | Phase | Time | What it is |
|---|---|---|---|
| 1 | **Warm-up** | 5 min | Revise *last* session's concept (Q&A) + recall last project |
| 2 | **Problem Statement** | — | A story hook (a character in "Codeville/Roboville…" wants to build X) |
| 3 | **Solution** | — | Preview of the finished artifact (motivation) |
| 4 | **Teacher's Activity** | 5 min | **Unplugged concept teach** — real-life analogy first, *then* the term |
| 5 | **Student login** | 5 min | Log into code.org (section code + "secret words") + teacher demo puzzles |
| 6 | **Assessment 1 → Checkpoint 1** | 1 min | 8-mark recall → pace-sort (Slow/Med/Fast) |
| 7 | **Student Activity 1** | 10 min | code.org **puzzle set** for the concept (pace-differentiated levels) |
| 8 | **Fun Activity 1** | 10 min | Non-CS brain break (a casual game) |
| 9 | **Assessment 2 → Checkpoint 2** | 1 min | "solve puzzle N" → pace-sort |
| 10 | **Student Activity 2** *(often optional)* | 10 min | A second puzzle set (deeper / different lab) |
| 11 | **Student Activity 3 = the PROJECT** | 20 min | Build the **shareable artifact** (remix → build → rename → save) |
| 12 | **Assessment 3 → Checkpoint 3** | 1 min | "build mini-X" → pace-sort |
| 13 | **Fun Activity 2** *(optional)* + **Resource Table** + **Wrap-up** | ~12 min | Break · per-pace link table · name the concepts learned |

**Two structural truths to carry (or deliberately change):**
- **Concrete → name → practice → build.** The concept is *always* taught via a real-life
  analogy first (PB&J sandwich = sequence; alarm clock = event; lunchbox = variable; analog
  clock = nested loop), the **word** is given second, *then* code.org puzzles, *then* the project.
- **Pace differentiation everywhere.** Three lanes (Slow / Medium / Fast) drive puzzle level
  ranges AND project difficulty, gated by an 8-mark checkpoint after every block (**0–3 →
  reteach · 4–5 → continue · 6–8 → continue/stretch**).

---

## B. The concept ladder (the 10 sessions, in order)

| # | Session (project) | code.org lab | **New concept(s) taught** | Recalled / applied | Shareable artifact |
|---|---|---|---|---|---|
| 1 | **Geometric Shapes** | Artist | **Command**, program, programming, block coding; directions N/S/E/W; Jump block | — | A drawing of your name's letters |
| 2 | **Hungry Robot** | Play Lab | **Sequence & Algorithm** (names *sequencing / selection / iteration*) | commands | A 2-actor "got food!" scene |
| 3 | **Customized Photo Frame** | Artist (+ Maze) | **Bug & Debugging** (Step button, find/fix) | sequence, directions, Jump | A coded photo frame |
| 4 | **Steve & Alex Friendship** | Play Lab | **Events** (event → action; green blocks) | debugging | An interactive 2-friend story |
| 5 | **Birthday Dance Party** | Dance Lab | **Loops** (the **repeat** block) + more events; *measures* | events | A coded dance party |
| 6 | **Flappy Bird** | Flappy (+ Artist) | **Variables** (+ types: numeric/string/boolean) + score + sound | events, repeat | A playable Flappy Bird |
| 7 | **Car Game** | Sprite Lab (+ Bee) | **Conditionals** (if/else) + **IPO** (input-process-output) | variables, events | A 4-car race game |
| 8 | **Wizard Game** | Sprite Lab | **Loops, formally** (repeat **+ for loop**, counter/step/stop) | variables, events, conditionals, sprites | A +1/−1 collect game |
| 9 | **Wonders of the World** | Sprite Lab | **Nested Loops** (loop in a loop) | loops, events, sprites | A clickable world-map info app |
| 10 | **Sunrise & Sunset** | Game Lab | **Draw Loop** + **Sprite Properties** (dot notation, x/y) | conditionals, variables, velocity | A sunrise→sunset animation |

**The actual concept order (verbatim):**
`Command → Sequence/Algorithm → Debugging → Events → Loops(repeat) → Variables → Conditionals/IPO → Loops(for) → Nested Loops → Draw Loop`

---

## C. Per-session activity map (the ordered teaching flow)

Condensed to the *teaching* spine (login/breaks omitted). Format: **unplugged teach → puzzles
→ project**.

**S1 · Geometric Shapes — Command**
1. Warm-up: "coding = talking to a computer in special words."
2. Teach (unplugged): commands = exact instructions; the Artist UI (workspace/toolbox/play/instructions); direction blocks N/S/E/W.
3. Puzzles: **Artist** Course1 L8 lv1–7 (Slow 1–3 / Med 1–5 / Fast 1–7); Jump block at pz6.
4. (opt) **Maze/"Angry Bird"** directional puzzles (reach the pig); defines "Programmer."
5. **Project:** Artist drawing — Slow=rectangle / Med=first letter of name / Fast=name+surname. *Repeat block forbidden (saved for later).*

**S2 · Hungry Robot — Sequence & Algorithm**
1. Warm-up: recall commands.
2. Teach (unplugged): **Sequence** = right order (morning routine; **PB&J sandwich video**, 7 steps).
3. Puzzles: **Bee "Spelling Bee"** Course1 L11 lv2–5 (spell SOUTH/WEST/NORTH/JUMP) (Slow 2–3 / Med 2–4 / Fast 2–5).
4. Teach 2 (unplugged): **Algorithm** = step-by-step plan ("planting a seed", "brushing teeth" 8 steps); names *sequencing/selection/iteration*.
5. (opt) **Scrat** sequencing puzzles.
6. **Project (Play Lab):** Robot + Spacebot — converse, arrow-key move, click→throw sandwich, collision→"Yippee! I got food."

**S3 · Customized Photo Frame — Bug & Debugging**
1. Warm-up: recall sequence/algorithm.
2. Teach (unplugged): a **maze**, draw the path — red=wrong, green=right; "we go back, find the mistake, fix it." Define **bug** + **debugging**.
3. Teach: the **Step button** (run one block at a time) to find a missing block.
4. Puzzles: **Maze debugging** CourseA L4 lv2–7 (Slow 2–3 / Med 4–5 / Fast 6–7) — find the bug, add the missing block.
5. (opt) **Harvester** counting/Jump puzzles.
6. **Project (Artist):** photo frame — outer square, inner square, sticker in the middle (Jump blocks); Simple vs Double-Boundary by pace.

**S4 · Steve & Alex Friendship — Events**
1. Warm-up: recall debugging.
2. Teach (unplugged): **Event = an action that causes something to happen** (raise hand; alarm clock; microwave Start; TV remote); on screen, *touch = event*.
3. Worked examples: `when run → say hello`; arrow keys (green "when …" blocks) → movement. **Event vs Action.**
4. Puzzles: **Play Lab** events lv (Slow 1–3 / Med 1–4 / Fast 1–6).
5. **Project (Play Lab):** 2-actor story — backgrounds, conversation, **when-clicked** + **when-touch** triggers, story title, hearts. (Green = event block.)

**S5 · Birthday Dance Party — Loops (repeat) + Events**
1. Warm-up: recall events.
2. Teach (unplugged + demo): dance moves; UI (play space/toolbox/workspace); **"when up pressed" = event (green)**.
3. Puzzles: **Dance Lab** `dance-2019` L1 lv1–9 — green=event blocks, *measures*, and **pz9 introduces the `repeat` block ("an event triggered over and over") = the Loop**.
4. **Project (Dance Lab):** make 10 cats + 10 bears; key-press moves (events); visibility/layout (events); **every 4/8 measures → repeat forever (loops)**.

**S6 · Flappy Bird — Variables + Events + sound**
1. Warm-up: recall events + the repeat block.
2. Teach (unplugged): **Variable = a container holding a value that can change** (lunchbox); **types: numeric / string / boolean.**
3. Worked example: draw a triangle with **`set length to 150`** variable.
4. Puzzles: **Artist** Course4 L6 lv1–9 (variables); then **Flappy** lv1–9 (Slow 1–5 / Med 1–7 / Fast 1–9) — *flap = jump on click* (event).
5. **Project (Flappy):** set player/scene/speed/obstacle/ground/**gravity**/gap; click→flap+sound; cross obstacle → **score +1**; hit → game over. (Events + score variable + sound.)

**S7 · Car Game — Conditionals + IPO (+ Events + Variables)**
1. Warm-up: recall variables (+ 3 types).
2. Teach (unplugged): **IPO** = Input→Process→Output (ATM, heater, fridge tables); then **Conditionals** = decision-makers, **if/then, if/else** ("if password right → enter"); IF-ELSE lives in the **Logic** section.
3. Worked example: **Bee** "if nectar = 1" check.
4. Puzzles: **Bee conditionals** Course2 L13 lv3–5; then **Sprite Lab** puzzles ("sprite begins" block, behaviors).
5. **Project (Sprite Lab):** 4-car race — start-button event auto-moves opponents, arrow-key player, **conditional `finished` true/false** decides the winner. (Slow=2 cars / Med=3 / Fast=4.)

**S8 · Wizard Game — Loops, formally (repeat + for) + synthesis**
1. Warm-up: recall IPO + if/else.
2. Teach (unplugged): **Loop** = repeat until a condition is met; **Repeat loop** (N times) vs **For loop** (counter + start/step/stop value); real-life (song on repeat, sunrise/sunset).
3. Worked example: **Bee for-loop**, count **down 5→1**.
4. Puzzles: **Bee for-loop** Course4 L9 lv1,4,7.
5. **Project (Sprite Lab):** wizard catches pumpkins (**+1**) / avoids lights (**−1**); spawn loop, arrow-key events, win at +10 / lose at −1. *(Synthesizes variables + events + conditionals + loops.)*

**S9 · Wonders of the World — Nested Loops (+ sprites + events)**
1. Warm-up: recall loops.
2. Teach (unplugged): **Nested Loop = a loop inside a loop** (inner runs fully each outer pass); real-life: **Earth spin+orbit, analog clock** (seconds/minutes/hours).
3. Worked example: 3 equilateral triangles via **outer×3 (triangles) + inner×3 (sides)**.
4. Puzzles: **Artist nested loops** Course3 L11 lv1–3; (opt) **Bee** nested (outer 5 flowers × inner 3 nectars).
5. **Project (Sprite Lab):** world map; colored dots appear; **click a dot → show that wonder** (event); a sprite **patrols using a nested loop**.

**S10 · Sunrise & Sunset — Draw Loop + Sprite Properties**
1. Warm-up: recall loop vs nested loop.
2. Teach (unplugged/demo): **Game Lab**; **sprite** = named character holding its values; `createSprite()`, `setAnimation`, `drawSprites`; **Sprite Properties** via **dot notation** (`sprite.x` read vs `sprite.y =` write); **Draw Loop** = redraw 30×/sec (flipbook).
3. Puzzles: **Game Lab drawing** csd3-2022 L3 lv3,5,7 (`rect()`, `ellipse()`, `fill()`, grid).
4. **Project (Game Lab):** sun sprite rises (velocity) until `sun.y` < 6, then an **if-else-if** flips a flag and it sets — all inside the **Draw Loop**; warm colors → sunset.

---

## D. How the teaching actually works (the pattern to keep or improve)

1. **Real-life analogy → term → puzzle → build.** Every concept is *felt in the world* before
   it's named, then drilled on code.org, then used in the project. (This is the strong part —
   worth preserving.)
2. **The project is the payoff** — a recognizable, *shareable* artifact each session (drawing,
   story, dance, Flappy Bird, car race, wizard game…). Variety comes from **different code.org
   labs** (Artist / Play Lab / Dance / Flappy / Sprite Lab / Game Lab).
3. **Spiral via warm-ups** — each session opens by recalling the previous concept; later
   projects reuse earlier ones (S8 wizard synthesizes 4 concepts; S10 uses conditionals+loops).
4. **Two halves per session** — guided **puzzles** (learn) then an open **project** (apply).

---

## E. Observations on the order (the decisions for ClassLab)

The BrightChamps order is **project-led, not strictly concept-clean** — a few wrinkles to
decide on before we set ClassLab's order:

- **Loops are split across 3 sessions** — `repeat` appears almost incidentally in **S5 (Dance,
  pz9)**, isn't formally taught until **S8 (Wizard, repeat+for)**, and nests in **S9**. That's
  a long, fuzzy runway. *ClassLab decision:* teach Loops as one clean concept earlier, then
  nest later.
- **Variables (S6) come before Conditionals (S7)** — defensible (score before decisions), but
  the earlier ClassLab draft flipped this (Conditionals before Variables). *Decision needed.*
- **Debugging (S3) lands early** — good: it normalizes mistakes before things get complex.
- **IPO (S7)** and **for-loop/counter, boolean/string types (S6–S8)** are arguably **too
  abstract for G1–2** in one pass — candidates to soften or push later.
- **Labs ≠ ClassLab engine.** The variety (Artist/Dance/Play/Sprite/Game Lab) is what keeps it
  fresh; ClassLab is maze-centric today. The order is portable; the *canvases* are the build
  question (tracked separately).

**A clean candidate order for ClassLab** (concept-led, keeping the strong analogy→build model):
`Commands → Sequence → Debugging → Loops → Events → Conditionals → Variables/Score →
Nested Loops/Patterns → Combine → Create` — i.e. BrightChamps' concepts, **with loops pulled
forward into one clean lesson** and the abstract bits (IPO, variable types, for-loop counters)
deferred or folded in gently.

---

*Next: agree the **ClassLab concept order** (resolve the loops/variables/conditionals
questions above), then design the storyline + per-lesson builds on top of it.*
