# Lesson Design — Rethink (depth over drill)

*Triggered by L1 being repetitive. The honest diagnosis, the design fix, the empty-stage
answer, and richer per-lesson learning objectives drawn from the BrightChamps + code.org
research. This governs how every lesson is built from here.*

---

## 1. Why L1 is boring (the honest diagnosis)

L1's four build tasks were: move 1 tile · move 3 tiles · move with a turn · move freely.
**That's ONE mechanic (move-to-target) at four difficulties.** A 6-year-old learns "give a
move command" in the *first* one; the other three teach nothing new — they're reps, not depth.
This is the precise "dragged" failure we flagged in BrightChamps v1, reproduced.

Three root problems:
1. **We varied DIFFICULTY, not the MECHANIC.** Farther target ≠ new learning.
2. **The learning objective was too thin** — "give a move command" can't fill 45 min, so we
   padded it with reps.
3. **The empty stage** — teach steps leave the right-rail stage showing a "read the slides"
   placeholder; the surface feels dead.

---

## 2. The fix: vary the MECHANIC, not the difficulty

> **A lesson explores ONE concept through 3–4 *different things the child does* — not the same
> puzzle 3–4 times.**

The research proves this: BrightChamps Session 1 (Commands) wasn't "navigate to a farther dot
×4" — it was **draw shapes (Artist) + navigate a maze + build a name-drawing project**. Same
concept, *different mechanics*. Code.org Course A does the same — within one concept it changes
the block, the obstacle, adds debugging, switches plugged↔unplugged.

So for **Commands**, the variety is *different kinds of commands*, not different distances:
- **move** Pip to a friend (navigate),
- **action** commands — Pip jumps / waves / spins / changes colour (commands ≠ only movement),
- **draw** — Pip leaves a trail to make a shape (commands *create*),
- **fix** — a command is wrong; make it exact (precision).

Four genuinely different experiences, all "commands." That's depth.

---

## 3. The richer objective per class

Each lesson's objective must be **multi-faceted and transfer-level**, not the bare concept name.
Bad: *"give a move command."* Good: **"I can command a computer to do exactly what I want — it
follows my instructions literally, one at a time, and I can make it do many different things."**

The **4-lens menu** every lesson draws from (pick 3–4, always *different* lenses):
1. **Feel it** — unplugged / embodied (act the concept out).
2. **Discover it** — a task that *fails* without the concept (creates the need).
3. **Use it elsewhere** — the concept in a *different* mechanic/context.
4. **Make it** — open, creative application (build something small).

Escalating cognitive demand: *recognise → apply → transfer → create.* No two tasks in a lesson
share a lens.

---

## 4. The empty-stage answer: the cabinet ALWAYS shows something

The right-rail stage IS the **arcade cabinet screen** — and a screen is never blank. So:

- **Teach steps:** the cabinet *plays the story* — the beat picture (frozen Pip, the dark
  arcade) renders **in the stage**, full-bleed, with Next. Not a "read the slides ←"
  placeholder; the teaching *is* the screen.
- **Build steps:** the same cabinet becomes the playable game.

One continuous surface: **the cabinet shows the story, then the game** — thematically perfect
*and* it kills the dead stage. (Implementation: for `teach` steps, render the beat scene in the
stepFocus stage area instead of the placeholder; dim/hide BlockLab since there's nothing to
build yet.) No standalone empty-stage steps ever.

---

## 5. The 10 lessons — richer objectives + varied-activity menus

Each: the **transfer-level objective**, then **4 different lenses** (no repeated mechanic).

| # | Concept | Learning objective ("By the end I can…") | The 4 varied activities (different mechanics) |
|---|---|---|---|
| 1 | **Commands** | command a computer to do EXACTLY what I want — literally, one at a time, many different actions | Feel: Command Captain · Action: Pip jumps/waves/spins · Move: steer Pip to a friend · Create: Pip draws a trail |
| 2 | **Sequence** | put steps in the RIGHT ORDER — order changes the result; a plan = an algorithm | Feel: order routine cards (wrong order = silly) · Discover: two orders, one works · Use: a get-dressed/recipe order · Make: plan a 2-stop trip |
| 3 | **Debugging** | FIND and FIX mistakes — and mistakes are normal | Feel: spot the wrong step in a drawn plan · Fix a crash · Find a MISSING step · Compare: two programs, one buggy |
| 4 | **Loops** | make the computer REPEAT — more with less; choose how many | Feel: clap a repeated pattern · Discover: stack 8 then squash to a loop · Use: loop an action (spin ×4) · Make: loop to draw a row of stars |
| 5 | **Events** | make my program RESPOND — when X happens, do Y | Feel: "when I clap → you jump" · when-tapped → react · when-key → controls · Make: a 2-event interactive toy |
| 6 | **Conditionals** | make the program DECIDE — choose based on what's true | Feel: if-raining→umbrella sort · if-path-clear→go · if/else→two outcomes · Make: choose the rule |
| 7 | **Variables/Score** | make the program REMEMBER a number that changes | Feel: a tally that changes · score up on catch · lives down on hit · Make: show it + win at N |
| 8 | **Nested/Patterns** | make PATTERNS — a loop inside a loop | Feel: a tiled floor (rows×cols) · one row → many rows · draw a grid · Make: tune both counts |
| 9 | **Combine** | put my powers TOGETHER to make something work | recap mash-up · move+choose · tap+count · Make: a tiny mini-game |
| 10 | **Create** | PLAN and make my own | sketch a plan · pick a mechanic · build it · share it |

The variety lives in the **mechanic column** — that's the anti-boring engine. (It does raise the
build ask: "action," "draw," "tap/score" need the engine to do more than move-to-target — but
that's exactly the investment that makes the lessons *not* drills. Phase it like the cabinets.)

---

## 6. L1 redesigned (the concrete example)

Old L1: move 1 · move 3 · move+turn · move free. **New L1** — same concept, 4 different things:

| Task | Lens | What the child does | Why it's new (not a rep) |
|---|---|---|---|
| `welcome` (teach) | — | story plays IN the cabinet (frozen Pip, dark arcade) | stage isn't empty |
| `command-captain` | Feel | (unplugged) command the teacher-robot exactly | exactness, embodied |
| `pip-acts` | Action | give Pip action commands → it **waves, jumps, spins** | commands ≠ movement |
| `pip-moves` | Move | steer Pip across to a waiting friend | navigation (1 mechanic, 1 task — not 3) |
| `pip-draws` | Create | Pip leaves a trail → draw a simple shape/line | commands *create* (Artist-style) |
| `cabinet-lit` (teach) | — | celebrate plays in the cabinet | — |

Same Commands concept, but the child *waves, moves, AND draws* — four felt-different uses, one
clear objective. That's the template for all 10.

---

## What this changes vs. the current build
- **L1 content** gets rebuilt to the table in §6 (vary the mechanic).
- **Engine** needs "action commands" + a "draw/trail" mode (beyond move-to-target) — small adds
  to the cabinet, phased like the event/score canvas.
- **The teach stage** renders the beat in the cabinet (no empty stage).
- **The breakdown + CSV** get re-derived from the richer objectives in §5.

*Open question to settle first: do we accept the bigger engine surface (action/draw/tap), or
constrain the variety to what move-to-target + the tile grid can already express (e.g. "draw"
= leave a trail on tiles, "action" = emote on a tile)? The latter ships sooner; the former is
richer. My lean: tile-expressible variety now (trail-draw + tile-emotes), richer canvases later.*
