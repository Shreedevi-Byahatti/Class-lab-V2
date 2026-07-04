# Tiny & the Giant World — canonical module spine (reconciled to shipped code, 2026-07)

> This supersedes earlier outlines. Two beats were **redesigned** after playtests and are corrected here:
> **L4 is world-triggered events (no tapping)** and **L5 is tiptoe (not a pure freeze)**. Build status is real (eval-verified).

## Story spine
Pib is snatched from the nest and carried up through the giant house by the cat. As Pib is carried, they drop a signal-trail — bread in the kitchen, cheese in the living room — so Tiny can follow. Tiny chases the trail up floor by floor, **rescues Pib from the cat at the midpoint (L5)**, and the two **escape home together through the garden (L6→L10)**. Find the way in → rescue → escape home.

## Per-lesson (concept · story · build status)

| L | Concept | Story | Status |
|---|---|---|---|
| **L1** | Commands + Drawing (order touched) | The Dark Garden — nest empty, a light glows in the house, a faint "cheep!"; Tiny lights its tail and heads in | ✅ **at bar** (14 steps, QA-clean) |
| **L2** | Sequencing + Debugging | The Kitchen — follow Pib's bread-crumb trail around forks/mugs; **now a JUMP over a bread loaf** | ✅ **at bar** (12 steps, QA-clean) |
| **L3** | Loops + Counting | The Living Room — cheese-crumb patterns climbing to a staircase; a cat sleeps (villain foreshadow); **build the staircase with a loop** | ✅ **at bar** (12 steps, QA-clean) |
| **L4** | **Events (world-triggered)** | The Leaky Sink — drips + clutter on their own; **`when 💧 a drip → hop`, `when 🪥 clutter → jump` — the sink fires each hazard, the kid's rule reacts. NO tapping, NO timing** | ✅ **at bar** (12 steps, QA-clean) |
| **L5** | **Conditionals (if/else)** → RESCUE 🎉 | Past the Cat — the cat's gaze blinks unpredictably; **`repeat [ if cat looking → 🐾 tiptoe (wait out the stare, then step), else → move ]`** (both branches advance one tile, so repeat = tile count; forced by requiring the if/else). Reach Pib, free them | ✅ **at bar** (11 steps, QA-clean) |
| **L6** | Variables | Out to the Garden — Pib safe and now with Tiny; home gate LOCKED until enough **crumb-energy**; keep count with a variable (a box that remembers a number, +1 each crumb) | ⚠️ **built, below bar** (10 steps — see l6-plan.md) |
| **L7** | Nested Loops | Through the Leaves — a giant plant, rows × leaves; a loop in a loop | ⚠️ **built, below bar** (8 steps; eval WARN: `loop-in-loop` drilled in 4 steps — repetitive) |
| **L8** | Combine (all powers) | The Great Stairs — each landing re-tests one prior concept in a fresh spot; Pib helps | ⚠️ **built, below bar** (10 steps) |
| **L9** | Synthesis (pairs) | The Last Stretch — each stretch needs two powers at once (loop+variable, conditional+event) | ⚠️ **built, below bar** (8 steps) |
| **L10** | Capstone (make your own) | Home at Last — Pib safe, both together; the child composes their own adventure | ⚠️ **built, below bar** (6 steps) |

## The bar (definition of "at bar", from the L1–L5 QA)
Concept **forced** (no brute-force bypass) · full arc (story → **unplugged** → guided → 3–4 practice → **debug** → create → **reflect** → celebrate) · **2 checkpoints** with valid keys + per-option feedback · ~45 min · art-dressed (real PNG or full-bleed scene, no 404s) · Grade-1 reading level · **zero em-dashes** · coherent story with a cliffhanger into the next lesson · concept scenes **full-bleed** (not the old boxed `<Frame>`).

## Engine forcing primitives (reuse per concept)
`crashOnWall` (order — L1/L2) · `maxBlocks`+`requireBlockType` hard-gate via AppLabPanel (loops — L3; if/else — L5) · world-triggered `registerHazard` + handler-required (events — L4) · **`gateCount`** door stays locked until `varValue ≥ N` (variables — L6) · nested-loop budget (L7).
