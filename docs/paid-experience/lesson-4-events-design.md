# Lesson 4 — Events · "The Toy Room" (Act II opener)

**Headline concept:** events (`when … → do …`). **Reuses:** commands, sequencing, loops.
**Story (v2 canon):** Tiny + Pib are reunited — but the **cat is waking** and blocks the way out. The kid's room is full of **wind-up toys**; set them off to **distract the cat** and slip out before sunrise. *Events = the toys reacting to a trigger.*

This is the **first lesson of Act II** (escape home). Goal verb: **REACT**.

---

## Engine reality (verified — this is the key to a realistic plan)
- **EXISTS in the runtime** (`worker-runtime.ts`): two event hats —
  - `event_when_flag_clicked` → the **▶ Run** script (every program already starts with this; kids just never saw it *named*).
  - `event_when_character_tapped` → registers an `onTap(spriteId)` handler; it fires when the stage reports a tap on a sprite.
- **MISSING:** a **stage that surfaces tappable sprites** + a reactive element. The maze/sky stages have no tap. So events need a **new "Toy Room" stage** (DOM, same `MazeStageRef` contract as `SkyStage`): several **tappable toy sprites** + a **cat whose attention reacts**. Tapping a toy → the stage calls the worker's tap handler → that toy's `when tapped` script runs.
- **Scope:** comparable to the SkyStage lift — one new stage + wiring the tap → runtime. The *event primitive is free*; the *stage is the work*.

## The mechanic — events made physical
The cat watches the exit. Each toy carries a `when tapped → [react]` script (spin / light up / rattle). **Tapping a toy fires its event → the cat's gaze snaps to that toy → for a beat the path is clear → Tiny advances.** So:
- **Events** = wiring *trigger → reaction* (the new idea).
- **The puzzle** = *which* toy to set off, *in what order/timing*, to steer the cat and open the way. (This is why it's events, not just "press the toy.")

## Concept arc (ramp → challenge; beat discipline from L3)
| # | step | engine | teaches |
|---|---|---|---|
| 1 | the escape begins | teach (story) | reunited, cat waking, the toys can help |
| 2 | the green-flag trigger | toyroom | name the `when flag clicked` hat every program already starts with |
| 3 | **when tapped** (NEW) | toyroom | wire `when tapped → react`, tap the toy, it goes off — *2–3 concept beats* |
| 4 | two toys, two events | toyroom | a second `when tapped` handler — events are independent |
| 5 | distract the cat | toyroom | tap a toy → cat looks → Tiny slips one step (the mechanic) |
| 6 | a toy that won't stop | toyroom | **event + loop:** `when tapped → repeat [react]` (reuses L3) |
| 7 | clear the path | toyroom | set off toys **in order** to open each gap (reuses L2 sequencing) |
| 8 | **the big distraction** | toyroom | **CHALLENGE:** orchestrate several toys/events to fully occupy the cat and escape with Pib |
| 9 | did it stick? | teach | 2 Qs: *what's an event? / which trigger fires when you tap?* |
| 10 | you did it! | teach | reunion-escape beat → hooks to L5 (sneak past the cat = conditionals) |

Net: **8 activities + quiz + celebrate**, every activity *does*, difficulty climbs to the orchestration challenge — same shape as the final L3.

## Carry-over rules (locked in L1–L3)
- **Beat discipline:** a puzzle step = 1 image; a concept step = 2–3 *animated* beats; never image + a lone concept card.
- **Cumulative toolbox:** ⚡Start(`when flag`) + 👆`when tapped` + 🏃Move + 🔁Loops (+ Jump). New **🎉 Events** category holding the two hats.
- **New animated scenes** (build like the loops ones): *"what's an event"* (trigger → action), *"when tapped"* demo, *"two toys, two events."*
- **Visuals:** warm-light room theme (the L3 contrast hierarchy). Both art paths are now available — **real sprites** (`assets`) for the toys, or the **signal/light** motif — decide per taste.
- **Concept registry:** add `events` (already on the ladder); credit it on the activity steps; `introducesConcept: "events"` on step 3.

## Open decisions (need your call before I build)
1. **Stage:** build the full **Toy Room** stage (tappable toys + cat-attention), or first prototype `when tapped` on a **simpler one-toy stage** to validate the tap→runtime round-trip cheaply?
2. **Mechanic:** is **"steer the cat with events"** the right puzzle, or simpler for v1 — **"set off all the toys"** (no cat AI), with the cat as story dressing?
3. **Event types:** keep to **flag + tap** (engine-ready, zero runtime work), or add a 3rd trigger later (e.g. *when a sound/clap* / *when Tiny reaches here*) — each new trigger is real runtime work.
4. **Art now or later:** ship with emoji/signal first (like L3 did), real toy sprites after?

## My recommendation
Start with **decision 1 = prototype `when tapped` on a small stage** (cheap, de-risks the tap→runtime path), **2 = "set off the toys" for v1** (cat as dressing; add cat-AI in a polish pass), **3 = flag + tap only**. That gets a real, playable events lesson without a big reactive-AI build, and we add the cat-steering depth once the basics feel right — exactly how L3 grew.
