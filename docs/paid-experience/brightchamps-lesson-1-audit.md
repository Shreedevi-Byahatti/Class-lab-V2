# BrightChamps Lesson 1 — detailed audit, vs our "First Steps Out"

*Source: `source-brightchamps/LC_CodingFundamentals_SessionPlan#1 (US).pdf` (62 slides) +
`Geometric Shapes Notes (LC#1).pdf`. Everything below is from the actual deck, slide-cited.*

---

## 1 · What BrightChamps L1 actually is — "Geometric Shapes / Command" (55 min)

| Slide | Phase | Time | What happens |
|---|---|---|---|
| 4–5 | **Warm-up** | 5 | Conversation: *you speak languages → to talk to a computer we use a language → that's **coding** — telling the computer with special words called "codes."* Names Python/Java/JS. |
| 6–7 | **Problem + Solution** | — | Story: land of *Geometria*, shapes in the **Artist Lab** want to draw the **first & last letters of their names**. Shows the finished artifact (a drawn "P"). *(motivation: you'll make THIS)* |
| 8–9, 20–24 | **Teacher's Activity (teach)** | 5 | Defines **Command** = "an instruction which tells the computer what to do." Teaches the Artist UI (workspace/toolbox/play/instructions), the **N/S/E/W** direction blocks (each arrow = one command = one step), "**block programming / Blockly**," and "**Programmer** = one who gives commands." |
| 25–26 | **Assessment 1 → Checkpoint 1** | 1 | 4 recall Qs × **2 marks** (what is command / coding / which platform / what is the E block). Pace-sort: **0–3 slow · 4–5 medium · 6–8 fast.** |
| 28–33 | **Student Activity 1 — Artist puzzles** | 10 | code.org **Artist** Course1 L8, **levels 1–7**. Slow 1–3 / Med 1–5 / Fast 1–7. Each puzzle draws a shape by sequencing N/S/E/W. Counts ramp: pz1 = 1 cmd → pz3 = 4 → pz5/6/7 add the **Jump block** (pen-up). |
| 34–35 | **Fun Activity 1** | 10 | Bouncy Balls brain break. |
| 36–37 | **Assessment 2 → Checkpoint 2** | 1 | Solve **Puzzle 8** (8 marks, **1 mark per correct block** — ~6 blocks incl. jumps). Pace-sort. |
| 38–46 | **Student Activity 2 — Angry Bird maze** *(opt)* | 10 | code.org **Maze**: guide the bird to the pig with N/S/E/W. Re-drills command + programmer. Slow 1–3 / Med 1–2&4–5 / Fast 1–2&4–7. |
| 47–55 | **Student Activity 3 — THE PROJECT (Artist Lab)** | **20** | **remix → draw → rename → save** a personal, shareable artifact. **Slow = a colorful rectangle · Med = first letter of your name · Fast = first letter of name + surname.** Uses N/S/E/W **+ NE/SE/NW/SW + jump + set color + set pattern + draw sticker**. *Repeat block forbidden (saved for the loops lesson).* The Fast "P + octopus" is **~30 command blocks.** |
| 56–57 | **Assessment 3 → Checkpoint 3** | 1 | Solve Puzzle 3 (8 marks). Pace-sort. |
| 58–61 | Fun 2 + Resource table + **Wrap-up** | ~12 | Per-pace link table; name the concepts learned. |

**The spine:** *analogy → name the term → 7 puzzles → (7 more) → **draw your own name as a 30-block
artifact** → assessed 3×, pace-sorted 3×.* The concept (**Command**) is taught once and then
**practised ~15 times and applied in a real creation.**

---

## 2 · Side-by-side with our "First Steps Out"

| Dimension | **BrightChamps L1** | **Our L1 (tiny-l1)** |
|---|---|---|
| Concept naming | Command + **coding, program, programmer, Blockly, N/S/E/W** — 6 named terms | "command," loosely |
| Command vocabulary | **8 directions + jump + set color + set pattern + draw sticker** | step(4 dir) + jump + call |
| Practice volume | **7 Artist puzzles + 7 Maze (opt) + 20-min project** ≈ 15+ solves | **3 puzzles** (~9 block placements total) |
| Hardest task | draw a letter = **~30 ordered commands w/ pen-up jumps** | "reach the door" = **~5 commands** |
| Core mechanic | **CREATION** — you *draw a thing* (the trail IS the artwork) | **NAVIGATION** — reach a dot (trail is decoration) |
| Take-home artifact | **your name, drawn, renamed, saved, shareable** | none |
| Assessment | **3 checkpoints** (8-mark recall + solve-a-puzzle) | none |
| Differentiation | **3 pace lanes** on every block + the project | none |
| Time it truly fills | 55 min, comfortably | **<10 min** |

---

## 3 · Why ours is "too easy / no learning concept" — the real diagnoses

1. **Navigation ≠ creation.** Their whole lesson is *draw something* — the child's commands
   PRODUCE an artifact (a letter, a shape). That's generative: it scales from 1 command to 30,
   it's personal, it's hard to fake. Ours is *reach the dot* — a mechanic that's solved in 2–5
   commands and has nowhere to grow. **This is the #1 gap: we picked the weaker mechanic.**
2. **No volume.** They drill the concept ~15 times across two labs before the project. We have
   3 trivial puzzles. Mastery needs reps; we have almost none.
3. **No real artifact.** "Draw your own name and save it" is the motivation engine and the
   proof of mastery. "You reached the door" leaves nothing in the child's hands.
4. **No assessment / pace-sorting.** They check understanding 3× and branch slow/med/fast. We
   never check, and every child gets the identical trivial path.
5. **Difficulty is flat, not a curve.** Their puzzles climb 1→4→6 commands and introduce
   **pen-up (jump)** as a real new idea. Ours is 2, 2, 5 — flat and tiny.
6. **The concept is under-named.** They give the child a vocabulary (command, program,
   programmer, Blockly, directions). We hand-wave "command."

---

## 4 · What this means for our redesign (the uncomfortable part)

The honest implication: **a "commands" lesson wants a DRAW/Artist mechanic, not a
reach-the-dot maze.** Our `MazeStage` (even with the `trail` flag) is navigation; BrightChamps'
power comes from the **Artist** — move + pen-down draws a line, so sequencing commands *makes a
picture*. To match their depth we likely need an **Artist-style "draw" stage** (move draws a
line; jump = pen-up; the child draws a shape / their initial), then:
- a real **puzzle ladder** (draw a line → an L → a square → a letter), ~6–8 puzzles, pace-gated;
- a **create-your-own** artifact (draw your initial) that's saved/shareable;
- **2–3 knowledge-checks** woven in (the beat-type we discussed);
- the **story** wrapped last so it threads the ladder.

So before we go beat-by-beat, the **L1 step list itself needs to change**: its backbone should be
*draw, with an escalating puzzle ladder + a personal artifact*, not *cross a meadow to a door*.

---

## Open question this raises
Do we **(a)** build an Artist/draw stage so L1 can be a real drawing lesson like BrightChamps,
or **(b)** deliberately diverge — keep navigation but massively increase volume/difficulty/
assessment? (b) is cheaper now; (a) is what actually closes the "too easy / no concept" gap.
