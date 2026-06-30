# Tiny's Verbs — the action system that makes every lesson exciting

*Decision B: don't leave Tiny able only to walk. Give it a growing set of VERBS — jump, climb,
grab, call, hide, push — so even Lesson 1 is "Tiny DOES exciting things," not "move to a dot."
This is the foundational engine for the whole module: build once, reused by all 10 lessons.*

---

## The principle

The early lessons felt flat because **navigation is the only verb.** Excitement comes from
**doing**: leaping a gap, scaling a cliff, grabbing a crumb, calling out and hearing Pib answer,
ducking the cat. So the core engine isn't a maze — it's a **little adventure stage where Tiny
has a verb-set and the world has things to act on.** Each lesson's drama is a *different verb
meeting a different obstacle.*

---

## Tiny's verbs (the command vocabulary)

Each is a command block; each does something real in the world. They **unlock as the journey
demands them** (a power you gain when you reach the obstacle that needs it):

| Verb | What it does | Unlocks at |
|---|---|---|
| 🦶 **Step** (↑↓←→) | move one tile | L1 |
| ⬆️ **Jump** | leap over a gap / a twig / a crack | L1 |
| 📣 **Call** | call for Pib — Pib answers, *closer each land* (the heart-thread) | L1 |
| 🧗 **Climb** | go up a vertical face (counter, table-leg) | L2 |
| 👐 **Grab / Drop** | pick up & carry an item (crumb, thread, key) | L7 (taste earlier) |
| 🫣 **Hide** | duck out of sight (the cat) | L6 |
| 👊 **Push** | shove a giant thing (a marble, a block) | as needed |

**The world Tiny acts on:** gaps (jump), climbable faces (climb), collectibles (grab), hazards
(drips, water, the cat — dodge/hide), pushables, and **Pib-signals** (call → Pib calls back,
the distance shrinking toward the reunion).

---

## The 10 lessons, re-imagined for excitement (verb × obstacle)

| # | Land | Concept | The exciting hook (verbs) |
|---|---|---|---|
| 1 | Rug Meadow | Commands | **step, jump a twig, and CALL** — and Pib's faint voice answers from across the field |
| 2 | Kitchen | Sequence | a multi-action route: step → **climb** the counter → **jump** a gap → step (order across *different* verbs) |
| 3 | Counter Cliffs | Debugging | Tiny's plan says *step* where it should *jump* the gap — **find the wrong action before it falls!** |
| 4 | Table-Leg | Loops | **climb** the towering leg — repeat the climb with a loop (scale a huge height) |
| 5 | Dripping Sink | Events | **when a drip falls → jump!** real-time dodging |
| 6 | Cat's Room | Conditionals | **if the cat's asleep → tip-toe, else → HIDE** (stealth + the dragon) |
| 7 | Pantry | Variables | **grab** crumbs and **count** them — carry enough for the road |
| 8 | Plant Jungle | Nested | climb-and-step a grid of leaves (a loop in a loop) |
| 9 | Great Stairs | Combine | the gauntlet — **every verb**: climb, jump, dodge, hide, count |
| 10 | Garden | Create | design your own way + **CALL** one last time — and Pib runs into your arms |

The **Call → Pib answers** thread is the emotional engine: every land, Pib's voice is closer,
and the final Call is the reunion. That single verb carries the whole arc's heart.

---

## What Lesson 1 becomes (no more "move to a dot")

**"First Steps Out"** — Tiny crosses the Rug Meadow by *doing*, not just walking:
- **Step** out onto the meadow,
- **Jump** over a fallen twig blocking the path,
- **Call** for Pib — *and a faint "…Tiny?" answers from far ahead* (goosebumps for a 6-yo).
The child mixes three verbs to a goal. The concept is still Commands (one exact instruction),
but the *experience* is an adventure, not a navigation drill — and the **build steps are
genuinely different** (a jump puzzle ≠ a step path ≠ calling out), so no repetition.

---

## The engine (what we build — once)

A **Tiny-world stage** that replaces "maze, move-only" with:
1. **A verb system** — command blocks (step/jump/call/climb/grab/hide/push) → worker handlers →
   the stage performs each (animation + world effect). *This is the core build.*
2. **Interactive objects** — gaps, climb-faces, collectibles, hazards, pushables, Pib-signals —
   declared as data in `stageConfig` (like the maze grid is today).
3. **Clean emoji/CSS look** (NOT pixel), like today's stages.

**Phasing (reused across all 10, so never throwaway):**
- **Wave 1** — step (have) + **jump** + **call** + interactive gaps/twigs/Pib-signal → unlocks
  L1–L3 (exciting, not navigation-only) + sets the verb pattern.
- **Wave 2** — **climb** + collectibles/**grab** + **loops on verbs** → L4, L7, L8.
- **Wave 3** — **events** (real-time triggers) + **hide** + conditionals on the world → L5, L6,
  then Combine + Create (L9, L10).

**Honest cost:** this is a real build — a small adventure engine, bigger than the maze. But it
is the engine for the *entire module* (every lesson is a recipe of verbs), and it's what turns
"each lesson builds excitement" from a slogan into the actual mechanic. Built once, paid back
ten times.

---

## Decision to confirm before building

- The **verb list** above (step/jump/call/climb/grab/hide/push) — right set, or add/cut?
- **Wave 1 first** (step + jump + call + Pib-signal) so we can rebuild L1 as the *adventure*
  version and feel it — then L2/L3 — before the later waves?
