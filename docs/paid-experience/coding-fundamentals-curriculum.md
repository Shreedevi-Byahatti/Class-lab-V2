# Coding Fundamentals — Full Curriculum (v2, correct beat model)

*Modeled on how Robo actually works (`robo-big-day-out.json`): a lesson is an ordered list of
**steps**, and **every step is something the kid DOES** (an interactive puzzle, or an unplugged
activity) **plus its own beats** — the learning slides that explain *that* step. Beats vary in
count. Order chosen for progressive learning (ages 6–8). Companions: `coding-fundamentals-
build-plan.md` (engine/phases), `content-architecture.md` (step types).*

---

## A. The order — a learning ladder

**Commands → Sequence & Algorithm → Debugging → Loops → Events → Conditionals → Variables →
Nested Loops → Synthesis → Capstone (Draw).** Concrete before abstract; each rung reuses the
one below. (Differs from BrightChamps' source order: Loops pulled before Events; Conditionals
before Variables — see build-plan §0.)

---

## B. The beat model (corrected, from Robo)

A **step = a task** with two halves:
1. **An interaction the student does** — a playable `stageType`+`stageConfig` (maze/etc.), OR
   an `unplugged` off-screen activity. *No step is passive.*
2. **Its own `theory.beats[]`** — the learning slides that explain this step. Each beat is
   `{ scene, caption, say }` (caption ≤ ~10 words, **bold** = the signal word; `say` = narration).

**Beats vary by the step's role:**
- **Introduce step** (`introducesConcept` set) → the full **4-beat teach**:
  *Concrete → Representational → Anchor+Name → Your-Turn* (the Loops scenes are the reference).
- **Reinforce step** → **2–3 applied beats** (explain *this* step's twist, not re-teach).
- **Setup step** (feel-the-need before a reveal, e.g. stacking 5 blocks before loops) → **2 beats**.
- **Unplugged step** → **1–2 beats** framing the off-screen activity.

`instructions` (the goal, shown in-world via Spark's speech bubble) is **separate** from beats
(the "Learn" slides). `hints[]` are progressive. This is exactly Robo's shape
(`robo-big-day-out.json`: per-task `theory.beats`, varying 3–4; `introducesConcept` on the
teaching task).

### Per-step detail template (what each step's JSON carries)
`id` · `title` · `conceptIds[]` (+ `introducesConcept` if it's the teach) · **interaction**
(`stageType`+`stageConfig`: grid/start/target/obstacles/collectibles/emojis/theme — *or*
`unplugged`: materials + teacher script) · `instructions` (short, Spark-voiced) · `hints[]`
(2–3) · `theory{ title, beats[] }` · **win condition**.
Lesson-level: `id·title·subtitle·ageBand·stage·sidebarMode·toolbox·crew·outcomes·storyBeat·postClass`.

---

## C. The 10 lessons (steps = interactions, each with its beats)

> Notation per step: **what the kid does** · `introduces?` · **beats** (count + scene ids).
> Introduce-step beats are written in full; reinforce/setup/unplugged beats are given as
> captions (full `say` authored at JSON time).

### L1 · Tiny's Signal — **Commands** (`commands`) → shipped project `tiny-l1-signal` · toolbox `robot-home`

> ⭐ **This lesson is BUILT** — it is the live `client/src/data/projects/tiny-l1-signal.json`
> ("Tiny's Signal"), not a sketch. The app currently ships **two playable projects**:
> **`robo-big-day-out`** (the original) and this — **Coding Fundamentals · Lesson 1**. The rows
> below mirror the actual 15 steps.

**Story.** Tiny the mouse must cross a giant, dark night-garden to find **Pib**, a lost little
bird. Tiny *moves*, *jumps* obstacles, *calls* out — and finally **draws a glowing signal** so
Pib can see Tiny in the dark, and the two reunite.

**6 tracked concepts (each its own concept slide):** `commands` · `block-programming` ·
`sequencing` · `jump` · `call` · `drawing`. → "Concepts unlocked: 6/6."

| # | Step | Interaction (kid does) | Introduces | Slides |
|---|---|---|:--:|---|
| 1 | What is a command? | maze: one ➡️ Move → 🍄 | **commands** (+ block-programming) | concept · 3 beats |
| 2 | Two steps | maze: stack 2 ➡️ Move → 🍄 | — | **story · 2 img** |
| 3 | The long walk | maze: longer path → 🍄 | — | **story · 1 img** |
| 4 | Commands in order | maze: right-then-up around a rock | **sequencing** | concept · 2 beats |
| 5 | Order again | maze: zig-zag between flowers | — | **story · 1 img** |
| 6 | Jump over | maze: ⤴️ Jump a blocking wall | **jump** | concept · 2 beats |
| 7 | Jump again | maze: jump a fallen twig | — | **story · 1 img** |
| 8 | Call for Pib | maze: reach Pib + 📣 Call (`requireCall`) | **call** | concept · 2 beats |
| 9 | The big crossing | maze: jump **and** call to reach Pib | — | **story · 2 img** |
| 10 | Draw a line | maze: draw a glowing line (`drawTarget`) | **drawing** | concept · 2 beats |
| 11 | Draw an L | maze: draw an L of light | — | **story · 1 img** |
| 12 | Draw a square | maze: draw a square of light | — | **story · 1 img** |
| 13 | Make your own signal | maze: free-draw a signal (`drawFree`) | — | **story · 2 img** |
| 14 | Did it stick? | quiz: 5 questions (command · order · jump · block-programming · programmer) | — | quiz · 5 Q |
| 15 | You did it! | celebrate: Tiny & Pib reunite under the signal | — | celebrate · 2 beats |

**Story-image steps = the 8 pure-puzzle steps only** (2, 3, 5, 7, 9, 11, 12, 13) — **11 images
total**. Each is a short auto-playing storyboard on the LabConcepts board (pause-on-hover, ↻
replay), then "Let's try! →" hands to BlockLab. Concept steps (1, 4, 6, 8, 10) teach in
LabConcepts and need **no** story image; the quiz (14) and celebrate (15) own their content.

### L2 · Step by Step — **Sequence & Algorithm** (`sequencing`) → Sequence Wing · `robot-home`
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | The right order | maze: up-then-right (order matters) | **sequencing** | **4** |
| 2 | Sort the morning | **unplugged**: order routine cards (socks→shoes) | — | **2** |
| 3 | The long way | maze: 4–5 step path | — | **2** |
| 4 | Two stops | maze: plan a route visiting 2 ⭐ | — | **2** |

**S1 beats:** `seq-stack` "Up, then right — **in order**." / `seq-swap` "Wrong **order** = wrong
path!" / `seq-life` "Steps in order = an **algorithm**!" / `seq-your-turn` "**Your turn!** Put
them in order."

### L3 · Spot the Mistake — **Debugging** (`debugging`) → Fix-It Badge · `robot-home` *(needs fix-it seed)*
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | The wrong turn | maze: **broken** 3-block program, fix 1 block | **debugging** | **4** |
| 2 | Hunt the bug | maze: longer broken program, find the bug | — | **2** |
| 3 | Static strikes | maze: "the Static scrambled it" — repair & run | — | **2** |

**S1 beats:** `bug-crash` "Spark went the **wrong** way!" / `bug-find` "Find the **bug** — one
block is wrong." / `bug-life` "Fixing a mistake = **debugging**!" / `bug-your-turn` "**Your
turn!** Fix the bug."

### L4 · Again and Again — **Loops** (`loops`) → Loop Wing · `robo-big-day-out` *(loops scenes exist)*
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | The tall climb | maze: stack **5** ⬆️ to reach ⭐ (feel the pain) | — (setup) | **2** |
| 2 | One magic block | maze: replace 5 with `repeat 5 → ⬆️` | **loops** | **4** |
| 3 | Clap it out | **unplugged**: "repeat: clap 3 times" | — | **1** |
| 4 | Pick the number | maze: choose the repeat count to reach ⭐ | — | **2** |

**S1 (setup):** `count-five` "**Five** ups… again and again." · `stack-sweat` "So much
stacking — phew!" **S2 beats (existing):** `loops-stack` / `loops-squash` / `loops-life` /
`loops-your-turn`.

### L5 · When This, Do That — **Events** (`events`) → Event Wing · `robo-big-day-out` *(needs event wiring)*
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | Wake up, Spark | sprite: `when ▶/flag` → program runs | **events** | **4** |
| 2 | Tap to fly | sprite: `when tapped` → Spark reacts | — | **2** |
| 3 | Tap and spin | sprite: on tap, do a `repeat` (events+loops) | — | **2** |

**S1 beats:** `event-wait` "Spark **waits** — then you tap!" / `event-hat` "The hat block
**listens** for 'when'." / `event-life` "When-this-then-that = an **event**!" / `event-your-turn`
"**Your turn!** Add a 'when' block."

### L6 · Make a Choice — **Conditionals** (`decisions`) → Choice Wing · `robo-big-day-out`
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | If the path is clear | maze: `if path clear → move` past one ☁️ | **decisions** | **4** |
| 2 | Or else turn | maze: if/else — clear→straight, else→turn | — | **2** |
| 3 | Check every step | maze: `repeat( if clear → go )` down a corridor | — | **2** |

**S1 beats:** `if-block` "**If** the path is clear — go!" / `if-branch` "**If** clear go,
**else** turn." / `if-life` "If-then choices = **decisions**!" / `if-your-turn` "**Your turn!**
Add an if block."

### L7 · Keep the Score — **Variables** (`variables`) → Counter Wing · `robo-big-day-out` *(needs counter overlay)*
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | Count the stars | maze: grab 3 ⭐, counter 1→2→3 | **variables** | **4** |
| 2 | Add one more | maze: `change score by 1` each pickup | — | **2** |
| 3 | Star rush | maze: loop a collect-run, score climbs | — | **2** |

**S1 beats:** `var-count` "Grab a ⭐ — score goes **up**!" / `var-box` "A **variable** holds a
number." / `var-life` "A number that **changes** = a variable!" / `var-your-turn` "**Your turn!**
Add to the score."

### L8 · Loops Inside Loops — **Nested Loops** (`nested-loops`) → Spiral Wing · `robo-big-day-out`
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | One row | maze: a loop draws one row | — (setup) | **2** |
| 2 | A loop in a loop | maze: `repeat( repeat(move) )` → grid | **nested-loops** | **4** |
| 3 | Egg-carton rows | **unplugged**: "2 rows of 3 claps" | — | **1** |
| 4 | Climb the tower | maze: tune both counts to climb | — | **2** |

**S2 beats:** `nested-row` "A loop **inside** a loop." / `nested-run` "Inner finishes, **then**
outer repeats." / `nested-life` "Loops in loops = **nested loops**!" / `nested-your-turn` "**Your
turn!** Nest the loops."

### L9 · Put It Together — **Synthesis** (reinforce all) → Ace Badge · `robo-big-day-out`
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | Your wings so far | maze: a warm recap run | — (recap) | **3** |
| 2 | Loop & choose | maze: move with loops, choose with if | — | **1** |
| 3 | Tap & count | sprite: tap to start, count what you collect | — | **1** |
| 4 | The Grand Trial | maze/sprite: assemble a mini-game from all blocks | — (build) | **1** |

**S1 recap beats:** `recap-wings` "Look at all your **Wings**!" / `recap-combine` "Now use them
**together**." / `recap-your-turn` "**Your turn!** Mix your powers."

### L10 · Your Big Build — **Capstone / Draw loop** (`draw`) → Pilot Wings 🎓 · *(needs draw canvas)*
| # | Step | Interaction | Introduces | Beats |
|---|---|---|:--:|---|
| 1 | Spark's pen | draw: pen-down + move → a line | **draw** | **4** |
| 2 | Draw a shape | draw: `repeat( move, turn )` → square/star | — | **2** |
| 3 | The Sky Show | draw: **open canvas** — design & share a show | — (build) | **1** |

**S1 beats:** `draw-pen` "Spark's pen draws a **line**." / `draw-loop` "**Repeat** to draw a
pattern." / `draw-life` "Repeat patterns = **draw loops**!" / `draw-your-turn` "**Your turn!**
Make your show."

---

## D. Totals (correct model)

| | Steps | of which unplugged | Beats | Introduce steps |
|---|:--:|:--:|:--:|:--:|
| L1 | 4 | 1 | 9 | 1 |
| L2 | 4 | 1 | 10 | 1 |
| L3 | 3 | 0 | 8 | 1 |
| L4 | 4 | 1 | 9 | 1 |
| L5 | 3 | 0 | 8 | 1 |
| L6 | 3 | 0 | 8 | 1 |
| L7 | 3 | 0 | 8 | 1 |
| L8 | 4 | 1 | 9 | 1 |
| L9 | 4 | 0 | 6 | 0 (recap) |
| L10 | 3 | 0 | 7 | 1 |
| **Σ** | **35** | **4** | **82** | **9** |

~35 steps (31 interactive + 4 unplugged), **~82 beats**. Every step is a doable thing; the
introduce step of each new concept carries the 4-beat teach, the rest carry applied beats.

---

## E. Authoring plan (the work, in order)

1. **Concept ids** — add `commands`, `debugging`, `nested-loops`, `draw` to `concepts/registry.json`.
2. **Beat scenes** — Loops' 4 scenes exist; the rest (`command-*`, `seq-*`, `bug-*`, `event-*`,
   `if-*`, `var-*`, `nested-*`, `recap-*`, `draw-*`) ship first as **text-scenes** (caption+say),
   animated later as polish. *(A scene is a registered React component in `ConceptBeats.tsx`.)*
3. **Author lesson JSON, per the template (§B)** — `pnpm validate:lessons` each:
   - **Phase A (maze, no engine):** L1, L2, L4, L6, L8, L9.
   - **Phase B (light engine):** fix-it seed → L3; event wiring → L5; counter overlay → L7.
   - **Phase C (big engine):** draw canvas → L10.
4. **Per lesson, author each step:** interaction (`stageConfig` grid/obstacles or unplugged) +
   `instructions` + `hints` + `theory.beats` (4 for the introduce step, 2–3 applied otherwise) +
   `conceptIds`/`introducesConcept`, + the lesson `postClass`.
5. **Gate:** validate → headless playtest (assert win) per step.
