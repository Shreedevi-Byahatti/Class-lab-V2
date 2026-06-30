# Lesson Outcomes vs Portfolio Projects — and the Connecting Thread

*Resolves two design questions before authoring: (1) what is each lesson's **outcome**, and
how is it different from a **portfolio project**? (2) BrightChamps' 10 lessons are 10
disconnected stories — how do we **connect** them? Both are solved by the same move.*

---

## The problem with "every lesson = a full project"

BrightChamps makes **each session a complete standalone game** (a whole Flappy Bird, a whole
Car Game, in 45 min). Three costs:
1. **It drags** — cramming a full polished build into every lesson leaves no room to breathe.
2. **It blurs two different things** — "I learned the concept" gets mixed with "I made a
   showcase piece." Every lesson tries to be both, so neither is clean.
3. **10 disconnected stories** — Geometric Shapes → Hungry Robot → Flappy Bird → … share no
   world. Nothing accumulates; there's no journey.

**The move: separate the LEARNING unit from the SHOWCASE unit, and make every lesson add a
piece to ONE growing world.**

---

## 1. Two different artifacts (the distinction)

| | **Lesson Outcome** (every lesson) | **Portfolio Project** (milestones + capstone) |
|---|---|---|
| **Purpose** | *prove the new concept* — evidence of learning | *showcase a personal creation* |
| **Frequency** | every lesson | ~every 4th lesson + the capstone (3–4 total) |
| **Scope** | **one** concept, tight | **combines** many concepts |
| **Creativity** | guided, concept-pure | open-ended, the child's own choices |
| **Polish** | functional — "it works" | polished — "it's mine, and it looks good" |
| **What you keep** | a **skill** + a small **piece** added to your world | a finished, shareable **scene/game** in your portfolio |
| **Time** | fits inside the 45-min lesson | a dedicated **Build Day** lesson |
| **The child's words** | "**I can** ___" (e.g. *I can repeat with a loop*) | "**I made** ___" (e.g. *I made a catch-the-stars game*) |

So:
- A **lesson outcome** is a *tight proof of skill* + a reusable **piece**. It is NOT supposed
  to be a polished project — that's what makes BrightChamps drag.
- A **portfolio project** is a *bigger, personal, combined, polished* creation. It happens at
  **milestones**, not every lesson. It's where ownership and creativity live.
- **Lesson outcomes are the ingredients; portfolio projects are the meals.**

---

## 2. The connecting thread: **"One World, Many Pieces"**

Instead of 10 unrelated themes, the child builds **ONE persistent thing across the whole
module — *Robo's World*** (a little world / arcade you grow). This single thread connects
every lesson:

- **Each lesson adds a PIECE.** The lesson's new skill *produces a part of the world* — a
  character that moves, a forest made with a loop, a button that reacts, a scoreboard. The
  lesson outcome **is** that piece. The world visibly **fills up** lesson by lesson — that's
  the connection the child feels.
- **At milestones, pieces COMBINE into a portfolio project.** Every few lessons, a **Build
  Day** lets the child assemble their accumulated pieces into a polished, personal,
  *playable* scene they showcase.
- **The capstone = the finished World**, shown at a celebration (the *World Fair / Glow
  Festival*).

This connects the journey three ways at once:
1. **One world** → every lesson is the same place (not a new theme each time).
2. **Accumulation** → pieces pile up; you can *see* progress; later lessons reuse earlier
   pieces (the spiral).
3. **Combination** → milestones + capstone fold the pieces together (synthesis is built in).

> The earlier "Glow Festival" idea becomes the **showcase event** at the end; "Robo's World"
> is the *thing you build all journey* to show there.

---

## 3. Per-concept: the lesson outcome (skill + "I can" + the piece it adds)

Using the agreed order. Each row = one lesson's **outcome** (tight, concept-pure) and the
**piece** it drops into the world.

| Concept | "I can…" (the outcome / evidence) | The **piece** it adds to Robo's World |
|---|---|---|
| **Commands** | give one exact instruction a computer follows | a Robo you can move/act |
| **Sequence** | put steps in order to reach a goal | a route Robo walks across the world |
| **Debugging** | find & fix a wrong step | a broken part of the world, repaired |
| **Loops** | repeat with one loop instead of stacking | a built structure (forest / fence / tower) |
| ⭐ **Build Day 1** | — *(portfolio)* — | **"Robo's Patch"**: move + sequence + loop into a small walkable scene |
| **Events** | make it respond — "when tapped, do…" | an interactive prop (tap → it reacts) |
| **Conditionals** | make the program decide (if/else) | a "smart" character that reacts to its surroundings |
| **Variables / Score** | use a number that changes to keep score | a working scoreboard / collectible |
| ⭐ **Build Day 2** | — *(portfolio)* — | **"Robo's Game Corner"**: events + choices + score into a mini-game |
| **Nested Loops / Patterns** | put a loop in a loop to make a pattern | a patterned decoration (tiled floor / garden) |
| **Create** | make my own thing with code | a personal coded art / animation piece |
| ⭐ **Capstone Showcase** | — *(portfolio)* — | **"Robo's World Fair"**: finish, polish & **share** your whole World |

(≈12 lessons: ~9 concept lessons each yielding a *piece*, + ~3 portfolio Build Days. Exact
count/placement is tunable.)

---

## 4. The rhythm this creates

```
Learn → Learn → Learn → Learn → ⭐BUILD DAY 1
Learn → Learn → Learn         → ⭐BUILD DAY 2
Learn → Learn                 → ⭐CAPSTONE SHOWCASE
```

- **Concept lessons** (the majority): tight, one concept, outcome = a skill + a piece. Not
  dragged — they don't have to be a whole polished game.
- **Build Days** (periodic): no new concept — *combine your pieces* into a polished portfolio
  project. This is where creativity, ownership, and synthesis happen.
- **Capstone**: assemble + polish + showcase the whole World.

---

## 5. Why this is better (vs BrightChamps)

- **Lessons stop dragging** — a concept lesson proves *one* idea with a small piece, instead
  of forcing a full game build every time.
- **Clear difference between "learned" and "made"** — lesson outcome = *I can*; portfolio
  project = *I made*. Assessment and showcase become two clean things.
- **The journey connects** — one world, pieces accumulating, periodic combine. No more 10
  unrelated themes.
- **Scales** — Module 2 = a *new corner of the world* (or a new season's Fair) with deeper
  pieces. The "world you build" model extends indefinitely.

---

## Open decisions before we build per-lesson plans
1. **The world/frame** — "Robo's World" (build-a-world) vs an arcade vs a show. (I'd pick
   build-a-world: pieces map most naturally to a place you fill up.)
2. **How many portfolio Build Days** — 2 milestones + capstone (proposed), or more/fewer.
3. **Do lesson "pieces" literally live in one saved world file** (a persistent canvas the
   child keeps adding to), or are they separate small artifacts that *visually* assemble on a
   "world map" portfolio page? (Affects the engine — a persistent canvas is the bigger build.)
