# Coding Fundamentals — Final Build Plan (v1)

*Turns the locked arc (`coding-fundamentals-module.md`) + the module metadata
(`coding-fundamentals.json`) into a buildable plan, grounded in three verified facts:
the BrightChamps source order (source CSV), our concept registry, and the real engine.*

---

## 0. Reconciliations to lock (discrepancies the grounding surfaced)

1. **Lesson order — fix the module JSON to the source order.** The source CSV
   (`source-brightchamps/New Demo Conversion - Coding Fundamentals.csv`) verifies
   **Events before Loops** (L4 Steve&Alex = Events, L5 Birthday Dance = Events+Loops) and
   **Variables before Conditionals** (L6 Flappy = Variables, L7 Car Game = Conditionals).
   The LOCKED doc matches this; **`coding-fundamentals.json` currently has Loops→Events→
   Conditionals→Variables — wrong.** → reorder the JSON. *(Recommend: keep source-faithful.)*
2. **World / naming — lock what's already built.** The shipped lesson uses **"Sky School" +
   "Spark" (🐲)**; the arc doc drafted "Skyforge / Sparkwing". → lock **Sky School / Spark**.
3. **L1 & L3 vehicle — adapt to maze, defer the draw canvas to L10 only.** Source L1
   (Geometric Shapes) & L3 (Photo Frame) are *draw* lessons. Building the draw canvas is the
   single biggest engine job. → realize **L1 as maze-commands (already built)** and **L3 as
   maze + fix-it**, so the draw canvas is needed for **only the L10 capstone**. Concept is
   still taught; ships far faster. *(Alternative: build the draw canvas first for fidelity.)*

---

## 1. The final 10 (reconciled, source order)

| L | Concept | our concept id | Source project | Sky-School beat — Spark earns | Stage realization | Build status |
|---|---|---|---|---|---|---|
| 1 | Commands | `commands` * | Geometric Shapes | First Command — **Command Wing** | **maze** (built ✅) | **TODAY** |
| 2 | Sequence & Algorithm | `sequencing` | Hungry Robot | Flight Plan — **Sequence Wing** | maze / scavenge | **TODAY** |
| 3 | Debugging | `debugging` * | Photo Frame | Spot the Static — **Fix-It Badge** | maze + **fix-it seed** | +small engine |
| 4 | Events | `events` | Steve & Alex | Signal Lights — **Event Wing** | sprite + **event wiring** | +light engine |
| 5 | Loops | `loops` | Birthday Dance Party | Sky Dance — **Loop Wing** | maze + `repeat` | **TODAY** |
| 6 | Variables | `variables` | Flappy Bird | Star Counter — **Counter Wing** | maze + collectibles + **counter overlay** | +light engine |
| 7 | Conditionals | `decisions` | Car Game | Fork in the Sky — **Choice Wing** | maze + `sensor_path_clear` + `controls_if` | **TODAY** |
| 8 | Synthesis (apply) | reinforce all | Wizard Game | The Grand Trial — **Ace Badge** | maze (loops + if) | **TODAY** |
| 9 | Nested loops | `nested-loops` * | Wonders of World | Spiral Climb — **Spiral Wing** | maze + **nested** `repeat` | **TODAY** |
| 10 | Draw loop (capstone) | `draw` * | Sunrise & Sunset | The Sky Show — **Pilot Wings** 🎓 | **draw canvas** | +big engine |

`*` = concept id **missing from the registry** → add it (§2).
**6 of 10 (L1,2,5,7,8,9) are authorable as pure JSON today.**

---

## 2. Concept registry — what to add

Already present (`engineering`/`python` categories): `sequencing`, `events`, `loops`,
`variables`, `decisions`. **Add to `concepts/registry.json` (engineering, K-2 wording):**
- `commands` — "a command is one instruction"
- `debugging` — "find the mistake and fix it" (the existing `rubber-duck-debugging` /
  `debugging-tracebacks` are Python-flavored, wrong for G1–2)
- `nested-loops` — "a loop inside a loop"
- `draw` (a.k.a. `draw-loops`) — "repeat to draw a pattern"
- `algorithm` — optional; can fold into `sequencing` ("an algorithm is a plan of steps").

Each lesson task references these via `conceptIds` (drives mastery + the concept-card).

---

## 3. Engine — reuse vs net-new (build just-in-time, in this order)

**Reused as-is (zero code) — covers 6 lessons:** `maze`/`scavenge` for L1,2,5,7,8,9.
- Loops = `controls_repeat_ext`; **nested loops = the same block dragged inside itself**
  (native Blockly — no new block); conditionals = `sensor_path_clear` + `controls_if`.

**Net-new, bounded, in concept order:**
1. **Fix-it seed (L3)** — a `seed`/`startBlocks` field that pre-loads a *broken* program into
   the workspace for the kid to repair. *Small* (data + workspace hydration).
2. **Event wiring (L4)** — `event_when_character_tapped` already exists but is wired only in
   Magic Pet; dispatch tap/key events to the active stage. *Light.*
3. **Variable counter overlay (L6)** — variable blocks exist (Blockly stdlib); add an
   on-screen counter that reads a `score` var. *Light* (stageConfig + a worker read + overlay).
4. **Draw canvas (L10)** — a `DrawStage` + pen/move/turn/`repeat` draw blocks. *Large* — the
   one real build; isolated to the capstone.

**Cross-lesson polish (optional):** the **Sparkwing companion** (parts accrue per lesson — the
Workshop slot framework is a starting point) + the **Wing Board** on the Course Map.

---

## 4. How we author each lesson (the velocity path)

A lesson = **one validated JSON**, using the shipped **Lesson 1 template**:
- `tasks[]` (each a `puzzle` step) — `stageType` + `stageConfig` (grid/start/target/obstacles)
  + `conceptIds` + `hints` + **`theory.beats`** (the "name the concept" teach: `scene` /
  `caption` / `say`, played by `ConceptBeatsPlayer`).
- **`toolbox`** (data-driven — just shipped): name the palette, e.g. `"robot-home"` for moves,
  `"robo-big-day-out"` for moves+loops+if. New palettes are a registry entry, no per-lesson code.
- **`crew`** (the rescuable companions) + the **story** woven into the first task's theory beat
  and the onboarding — light narration, teacher-amplified (no schema growth needed yet).
- **`postClass`** — one per lesson (the framework levers: Reinforce·Create·Advance·Involve),
  authored as data now; rendering it is a later UI piece.
- **Gate:** `pnpm validate:lessons` (Zod) on every save; later, a headless playtest that
  asserts `getResult()==="win"` with a known-good program.

The **typed-step model** (warmup / story / unplugged / checkpoint / celebrate) from
`content-architecture.md` is approximated today by `tasks + theory.beats`; growing `schema.ts`
to first-class step types is a later enhancement, not a blocker.

---

## 5. Build sequence (phases)

- **Phase A — data only, ships today (no engine):** add the 4 concept ids; reorder the module
  JSON to source order; author **L2, L5, L7, L8, L9** as maze JSON from the L1 template.
  → **6 playable lessons (1,2,5,7,8,9)** with zero engine code.
- **Phase B — light engine, just-in-time:** fix-it seed → author **L3**; event wiring → author
  **L4**; counter overlay → author **L6**. → **9 lessons**.
- **Phase C — the big build:** draw canvas → author **L10** capstone. → **10 lessons**.
- **Phase D — retention polish:** Sparkwing companion parts, Wing Board, post-class rendering.

---

## 6. Open decisions (need a call before Phase A)
1. **Order:** keep source-faithful (Events→Loops, Variables→Conditionals) — *recommended* — or
   switch to the textbook order the JSON currently has?
2. **L1 / L3 vehicle:** maze-adapt (defer draw canvas to L10) — *recommended* — or build the
   draw canvas up front so L1/L3 are draw-based like the source?
3. **Concept beats:** author a new animated `scene` per concept (Loops already has scenes;
   commands/sequence/conditionals/variables/nested/debug need them) — or start text-only and
   add scenes later?
4. **Naming:** lock **Sky School / Spark** (built) over the doc's Skyforge / Sparkwing?
