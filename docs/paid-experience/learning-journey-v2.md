# Coding Fundamentals — Learning Journey (v2)

*Grades 1–2 (ages 6–8) · 45-min lessons · 2 per week · 12 lessons ≈ 6 weeks.*
*A redesign of the journey, before any authoring. This file is the **pedagogy + storyline +
sequence** — the "what & why," not the JSON. Grounded in the BrightChamps session decks
(`source-brightchamps/`) and code.org Course A (`source-code.org/`).*

---

## 1. Why the current version drags (the diagnosis)

The v1 curriculum (`coding-fundamentals-curriculum.md`) took a sound concept ladder and
delivered it as **~35 thin maze/flap "beat-steps"** — 3–4 near-identical puzzles per lesson,
each wrapped in slides. Two things broke:

1. **It dropped the project-per-lesson model.** BrightChamps' engagement engine is that
   *every session builds one recognizable, shareable thing* — a Hungry Robot, a Flappy Bird,
   a Dance Party. The child finishes a **thing they show a parent**. v1 replaced that with
   "do the same maze 3 more times," so there's no payoff and no variety → it feels dragged.
2. **Depth = a real build, not more drills.** "Depth" for a 6-year-old isn't more puzzles of
   the same shape; it's *using the new idea to make something*. v1 has reps but no making.

The **concept order is fine** (it matches code.org + BrightChamps). The fix is the
**wrapper**: one engaging arc, one finished build per lesson, a tight 45-min rhythm, and a
spiral that keeps reusing what came before.

---

## 2. Design principles (the fixes)

- **One build per lesson.** Every lesson ends with a finished, shareable artifact. The
  concept exists *to make the thing*, never as a drill for its own sake.
- **One concept, fully realized.** Each lesson teaches **one** new idea and immediately
  *builds with it* — introduce + apply + stretch, all in 45 min. No concept is smeared
  across thin steps.
- **A tight 5-phase rhythm** (§6) — Spark → Show → Build → Stretch → Share. Five moves, not
  twelve. The Build is the meat (~half the lesson).
- **Spiral, don't silo.** Each lesson opens by *using last lesson's power* and its build
  *reuses* earlier powers. Concepts compound; nothing is one-and-done.
- **Concrete → name → abstract.** Act it out / see it happen **before** it gets a word.
  Words like "loop" and "event" arrive *after* the child has felt them.
- **A world with a finish line.** A clear goal pulls the whole journey forward, so each
  lesson is "one step closer," not a disconnected exercise.

---

## 3. The world & the arc (the storyline)

**Code Valley & the Glow Festival.**
Once a season, Code Valley throws the **Glow Festival** — a night when everyone lights up the
valley with the gadgets, games, dances, and drawings **they made themselves**. The festival
is **8 weeks away** and **Robo just powered on** — a brand-new robot who can't do *anything*
yet. **You are Robo's coder.** Lesson by lesson you teach Robo a new skill and, together,
build one act for the festival. On the final night, **your own creation glows in the valley**.

Why this arc works for 6–8s and scales:
- **Clear finish line.** "Get ready for the Festival" pulls every lesson forward — each
  lesson is a thing that *will glow at the show*. Kids feel the countdown.
- **You are the coder, Robo is your creation.** That's the real CS framing (you give precise
  instructions to a machine) *and* maximum agency — it's *your* Robo, *your* act.
- **Leveling up.** Each lesson unlocks a **new Power Chip** for Robo (Command → Loop →
  Choice → …). A visible "powers earned" shelf = momentum you can see.
- **Variety inside one world.** The valley has many corners (forest path, town square,
  river, night sky), so builds stay fresh — a walk, a dance, a game, a drawing — without
  ever leaving the story.
- **Scales cleanly.** Module 2 = the **next season's festival** (a Winter Glow, a Space
  Fair) with deeper Power Chips (functions, smarter choices). Same model, new world.

> Replaces the thin "Spark the dragon flies" frame. Robo (ClassLab's existing mascot) stays,
> but now has a goal, a coach (the child), and a growing set of powers.

---

## 4. The concept ladder (and why this order)

Concrete, useful ideas first; abstraction only once it's been *felt*. Each rung reuses the
one below.

| # | Power Chip | CS concept | The "felt need" that motivates it |
|---|---|---|---|
| 1 | ⚡ Command | a command = one exact instruction | Robo does nothing until *told*, exactly |
| 2 | 🪜 Plan | sequence / algorithm | one command isn't enough — *order* matters |
| 3 | 🔧 Fix-It | bug & debugging | the plan went wrong — find the bad step |
| 4 | 🔁 Loop | loops | stacking 8 blocks is exhausting — repeat! |
| 5 | ⚡ React | events ("when…") | a show needs to *respond* to the audience |
| 6 | 🔀 Choice | conditionals (if/else) | the path changes — Robo must *decide* |
| 7 | 🔢 Counter | variables (score) | a game needs to *remember* a number |
| 8 | 🌀 Pattern | nested loops | decorating one-by-one is slow — patterns! |
| 9 | 🧩 Combine | synthesis | a real act needs *all* the powers together |
| 10 | 🎨 Create | draw / make loop | the festival wants *your own* art |
| 11–12 | 🏆 Showtime | plan → build → share | put it all into *your* festival act |

This is the code.org Course A spine (sequence → loops → events → conditionals → create) with
BrightChamps' project framing layered on top.

---

## 5. The 12 lessons (the journey)

Each lesson = one festival stop, one new Power Chip, one finished build. "I can…" is the
child-facing goal (and the checkpoint). "Builds on" shows the spiral.

| # | Lesson (festival build) | Power Chip | "I can…" | The shareable artifact | Builds on |
|---|---|---|---|---|---|
| 1 | **Wake Up, Robo!** | ⚡ Command | give one clear instruction a computer follows *exactly* | Robo's first moves (a tiny routine) | — |
| 2 | **The Snack Run** | 🪜 Plan | put steps in the right *order* to reach a goal | Robo crosses the square to the snack | 1 |
| 3 | **Robo's Mix-Up** | 🔧 Fix-It | *find and fix* a wrong step in code | a repaired routine that works | 1–2 |
| 4 | **Again and Again** | 🔁 Loop | *repeat* with one loop instead of stacking | a tall climb / a row of stamps | 1–3 |
| 5 | **Robo Reacts** | ⚡ React | make it *respond* — "when tapped, do…" | a tap-to-play Robo toy | 1–4 |
| 6 | **Watch Out, Robo!** | 🔀 Choice | make the program *decide* (if path clear → go) | Robo safely walks a tricky path | 4, (1–3) |
| 7 | **Catch the Sparks** | 🔢 Counter | use a number that *changes* to keep score | a little collect-game with a score | 4–6 |
| 8 | **Light the Stage** | 🌀 Pattern | put a *loop inside a loop* to make a pattern | a glowing patterned stage backdrop | 4 |
| 9 | **Robo's Game Booth** | 🧩 Combine | *combine* powers into one working thing | a small playable booth game | 4–7 |
| 10 | **Festival Lights** | 🎨 Create | *create my own* with code (draw + repeat) | a coded drawing / light animation | 4, 8 |
| 11 | **Plan Your Act** | 🏆 Showtime | *plan* my own act and start building it | a chosen, sketched, started project | all |
| 12 | **The Glow Festival!** | 🏆 Showtime | *finish & share* my own coding creation | **your act, glowing at the show** | all |

### Per-lesson depth (story hook → build arc → connection)

**L1 · Wake Up, Robo!** — *Hook:* Robo powers on and just… sits there. Why? It has no
instructions yet — and you're its coder. *Build:* give Robo single commands and watch each do
exactly one thing; assemble a 3–4 command "hello" routine. *Lands:* code = precise
instructions a machine follows literally. *→* sets up "one isn't enough" for L2.

**L2 · The Snack Run** — *Hook:* Robo's hungry; the snack is across the square. *Build:* plan
the ordered steps to get there; discover that **swapping two steps breaks it** (order
matters) → that's an *algorithm*. *Reuses* commands. *→* sets up "what if a step is wrong" for L3.

**L3 · Robo's Mix-Up** — *Hook:* Robo's plan crashes — one step is wrong. *Build:* hunt the
**bug**, fix the single bad step, re-run. *Lands:* mistakes are normal; debugging = find &
fix (a feeling, not a failure). *Reuses* sequence.

**L4 · Again and Again** — *Hook:* the festival stage is 8 steps tall — stacking 8 blocks is
*exhausting* (feel the pain first). *Build:* replace the stack with **`repeat`**; tune the
count. *Lands:* loops do more with less. The workhorse power — heavily reused after.

**L5 · Robo Reacts** — *Hook:* a show is boring if nothing *responds*. *Build:* "**when
tapped → Robo jumps/talks**"; make an interactive toy. *Lands:* events = when-this-then-that.
*First interactivity* (audience can poke it).

**L6 · Watch Out, Robo!** — *Hook:* the path keeps changing — a fixed plan won't work.
*Build:* "**if path clear → go, else → turn**"; Robo walks safely *without* a hardcoded path.
*Lands:* conditionals = the program decides. *Reuses* loops (`repeat: if clear → go`).

**L7 · Catch the Sparks** — *Hook:* a festival game needs a **score**. *Build:* collect
sparks; a **counter** goes 1→2→3; reuse a loop + an event to drive it. *Lands:* a variable is
a number that changes — the program *remembers*.

**L8 · Light the Stage** — *Hook:* decorate the whole stage with lights — one-by-one is slow.
*Build:* a **loop inside a loop** stamps a grid/row pattern. *Lands:* nested loops = patterns.
*Reuses* loops, now doubled.

**L9 · Robo's Game Booth** — *Hook:* run your own booth at the fair. *Build:* a small game
that **combines** move + loop + event + score + choice. *Lands:* the powers work *together*;
first taste of a real, self-contained creation. (Mini-synthesis before the capstone.)

**L10 · Festival Lights** — *Hook:* the valley wants *your* art for the sky. *Build:* draw
with code — pen + `repeat` to make patterns/animations. *Lands:* code is a creative tool, not
just puzzles. *Reuses* loops/patterns.

**L11 · Plan Your Act** — *Hook:* one week to the festival — what will *you* make? *Build:*
choose a mechanic (game / dance / drawing / gadget), sketch it on the LabBoard, and start it.
*Lands:* planning before building; ownership.

**L12 · The Glow Festival!** — *Hook:* it's showtime. *Build:* finish your act, debug it, and
**share it** in the showcase. *Lands:* I can plan → build → share my own thing. Celebrate the
full Power-Chip shelf.

---

## 6. The 45-minute lesson model (the anti-"dragged" rhythm)

Same five phases every lesson — predictable for the teacher, with the **Build** as the core.
No lesson exceeds ~5 distinct activities.

| Phase | Time | What happens |
|---|---:|---|
| **1 · Spark** | ~5 min | Story beat for today's festival stop + **revise last lesson's power in 1 line** + a "what do we need / what could go wrong?" question that *creates the need* for the new idea. |
| **2 · Show** | ~8 min | Teach the new idea: **one unplugged/embodied moment** (act it out — clap a loop, play "Command Captain") **+ one live demo** of the new block. **Name** the concept *after* they've felt it. |
| **3 · Build** | ~22 min | **The project.** 3 rising challenges that assemble the artifact: *guided → with-a-twist → on-your-own*. Three pace lanes (needs-support / on-track / stretch) so fast kids go deeper and no one stalls. |
| **4 · Stretch** | ~5 min | One open "make it yours" challenge (a choice, a decoration, a harder level) — creativity + differentiation. |
| **5 · Share & Name** | ~5 min | Show the artifact to a partner / save to the festival shelf; recap in the child's words: **"Today I learned ___; I can ___."** = the checkpoint. |

This mirrors the BrightChamps deck shape (warm-up → problem → teach → build → wrap) compressed
into a tight, repeatable 45-min loop.

---

## 7. Cadence & spiral

- **2 lessons/week → 6 weeks** for the 12-lesson arc (the festival countdown the kids feel).
- **Weekly shape:** lesson A introduces a power via a build; lesson B *reuses* it inside the
  next build. (e.g., Week 4: L7 introduces score → L8 patterns; both lean on L4 loops.)
- **The spiral, explicitly:** Every **Spark** revives the prior power in one line; every
  **Build** after L4 reuses loops; L6 reuses loops; L7 reuses events+loops; **L9 reuses
  everything**; L11–12 reuse the whole shelf. No concept is taught and abandoned.

---

## 8. Assessment (light, formative, kid-safe)

- **Per-lesson checkpoint** = the "I can…" said back in the child's words + did the artifact
  work? Three lanes: 🟡 needs another go · 🟢 got it · 🔵 stretched further. (No grades, no
  failure language — "not yet" is the worst it gets.)
- **The Power-Chip shelf** = the visible running record of skills earned.
- **The Festival portfolio** = the collection of finished artifacts; the **L12 showcase** is
  the summative "share what you made."

---

## 9. Scaling & the engine fork (honest note)

- **Scales by season.** Module 2 = the next festival (Winter Glow / Space Fair) with deeper
  chips (functions/"teach Robo a trick," richer conditionals, simple data). Same world, same
  rhythm, new builds.
- **Buildable in ClassLab today (maze/grid idiom):** L1, L2, L3, L4, L6, L8 map cleanly to
  the existing grid+stage engine.
- **Needs light new canvases (the real investment):** L5 (events/tap), L7 (score game),
  L9 (combined game), L10 (draw), L11–12 (open build). These are exactly the BrightChamps
  "creative labs" (Play/Dance/Sprite/Game/Artist) — the open fork is **re-skin into the
  maze idiom vs. grow small creative canvases.** The variety that makes the journey *not
  drag* lives largely in these canvases, so they're worth scoping deliberately, not faking
  with more mazes.

---

## 10. What changes vs v1, in one line each

- Storyline: thin "dragon flies" → **a festival countdown with a goal you build toward.**
- Lesson unit: 3–4 same-shape maze drills → **one finished, shareable build.**
- Depth: more reps → **make something real with the new idea.**
- Rhythm: 8–12 beat-steps → **a tight 5-phase 45-min loop.**
- Concepts: (unchanged, sound) → **same ladder, now each fully realized once.**
- Scale: one repeating maze → **a world that grows by season + a clear canvas roadmap.**
