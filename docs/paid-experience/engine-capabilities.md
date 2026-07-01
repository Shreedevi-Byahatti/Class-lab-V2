# Engine Capabilities — what "Option A" actually means across the module

*We chose the richer path: vary the MECHANIC per lesson (move / action / draw / events /
score…), not the difficulty. The fear is "we'll build a one-off canvas per lesson." We won't.
This maps the **small set of reusable capabilities** the rich lessons need, who reuses each,
and the order to build them. Built once, reused 3–7× each.*

---

## The principle

A lesson's variety comes from **composing a few primitives**, not from bespoke code. Blockly
already gives us blocks + loops + conditionals for free; we add a handful of **stage
capabilities** that every lesson then mixes. Think LEGO bricks, not custom toys.

---

## The capability set (this is the whole list)

| # | Capability | What it is | Build size | Status |
|---|---|---|---|---|
| C0 | **Tile move / navigate** | a character moves on a grid to a goal | — | ✅ exists (MazeStage) |
| C1 | **Beat-in-stage** | teach steps render the story IN the cabinet (no empty stage) | S | small add |
| C2 | **Action / emote commands** | the character DOES things beyond move — wave, jump, spin, change colour, "say" | M | new |
| C3 | **Draw / pen (trail)** | the character leaves a trail / draws lines as it moves (Artist/turtle) | M | new |
| C4 | **Debug mode** | a *broken* program is given; Step through, find the bug, fix, re-run | S–M | partial (Step exists) |
| C5 | **Loops / nested** | repeat + loop-in-loop | — | ✅ exists (Blockly) |
| C6 | **Sensors / conditionals** | "if path clear", if/else branching | — | ✅ exists (pathClear + blocks) |
| C7 | **Real-time events / input** | tap / key-press / a running game loop — the character responds live | **L** | **the milestone** |
| C8 | **Score / variable + collision** | a number that changes, shown on a HUD; catch/hit detection | M (on C7) | new, builds on C7 |
| C9 | **Create / template + share** | a "make your own" sandbox + a play-others link | M | new, composes C0–C8 |
| (C10) | **Card-sort mini** *(optional)* | drag cards into the right order | S | optional (or keep unplugged) |

**That's ~7 things to build (C1–C4, C7–C9), three of them small.** Everything else already
exists or is composition.

---

## Who reuses each (the answer to "only this lesson?")

Each capability is shared across the module — none is a one-off:

| Capability | Lessons that use it |
|---|---|
| C0 Tile move | L1, L2, L3, L6, L9 |
| C1 Beat-in-stage | **every lesson** (all teach steps) |
| C2 Action/emote | L1, L4, L5, L9, L10 |
| C3 Draw/pen | L1, L4, L8, L10 |
| C4 Debug mode | L3, L5, L9, L12 (debugging recurs) |
| C5 Loops/nested | L4, L8, L9 |
| C6 Sensors/conditionals | L6, L9 |
| C7 Real-time events | L5, L6, L7, L9, L10, L11, L12 |
| C8 Score/collision | L7, L9, L10, L11, L12 |
| C9 Create/share | L10, L11, L12 |

The two biggest builds (C7, C8) are reused **5–7 lessons each** — they're the opposite of
throwaway. C7 (real-time events) is the single highest-leverage build in the module: it
unlocks *playable games* for the entire back half.

---

## The phasing — and why it lines up with the story

The capabilities phase naturally into **three waves — which are exactly the three cabinets**.
So the engine roadmap and the story arc are the *same* sequence:

**Wave 1 — "Build the game" (Cabinet 1, L1–5) — tile-grid capabilities**
- Build: **C1** (beat-in-stage), **C2** (action/emote on a tile), **C3** (draw a trail on
  tiles), **C4** (debug/step). Reuse C0, C5.
- Unlocks: L1 (move+action+draw+fix), L2 (sequence), L3 (debugging), L4 (loops), L8 patterns
  (draw+nested). All on today's tile engine, no real-time. **Ships first.**

**Wave 2 — "Make it playable" (Cabinet 2, L6–9) — the real-time milestone**
- Build: **C7** (real-time events/input — tap, key, game loop), then **C8** (score + collision)
  on top. Reuse C6.
- Unlocks: L5 (events), L6 (live conditionals), L7 (score), L9 (combined mini-game). This is
  the moment "your program" becomes "a game you play." **The one heavy lift.**

**Wave 3 — "Design your own" (Cabinet 3, L10–12) — composition**
- Build: **C9** (create template + share/play-others). Reuse everything above.
- Unlocks: L10 (design a level), L11 (make your own), L12 (the Game Jam).

So you don't build 10 canvases — you build **3 waves of shared capability**, each cabinet's
worth, and every lesson is a *recipe* mixing them.

---

## What this means concretely

- **For L1 right now:** Wave-1 only. I add **C2 (tile-emote: Pip waves/jumps/spins)** and **C3
  (trail-draw)** to the cabinet, plus **C1** so the teach steps aren't empty. That kills the
  repetition (move / act / draw / fix = four different things) using capabilities L4, L8, L10
  will reuse anyway. Nothing built here is L1-only.
- **The big decision you've effectively made by choosing A:** we commit to building **C7** (the
  real-time game canvas) before Cabinet 2. It's the largest piece, but it's reused by 7 lessons
  and it's the thing that makes the whole "Game Maker" promise real (playable games, not maze
  re-skins).
- **No bespoke per-lesson engines.** ~7 capabilities, reused 3–7× each, in 3 waves that match
  the cabinets.

---

## One-line summary

Option A is not "a canvas per lesson" — it's **~7 reusable capabilities (4 small, 1 large) in
3 waves that mirror the three cabinets**, with the lessons as recipes that mix them. The single
big build is **C7 real-time events**, which alone unlocks the entire playable-game back half.
