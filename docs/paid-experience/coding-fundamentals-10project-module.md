# Coding Fundamentals — 10-Project Storyline Module (concept v1) — SUPERSEDED

> ⚠️ **Superseded by [`coding-fundamentals-module.md`](./coding-fundamentals-module.md)** (the
> LOCKED spec: Skyforge Academy world + Sparkwing companion + the reconciled 10-beat arc).
> Kept for history — the storyline options here (A/B/C) are resolved and the concept ladder is
> superseded by the faithful BrightChamps mapping in the locked spec.

*Status: ideation draft for reaction. Workstream B of the "paid project experience."
Source: BrightChamps "Coding Fundamentals" G1-2 curriculum (extracted from the module-
outcomes export) + the G1-2 demo teardown for pedagogy.*

## The source, grounded
BrightChamps Coding Fundamentals G1-2 is a **20-class module**. Classes **1-10 are the CS
fundamentals core** (the concept ladder); 11-20 are application projects in Code.org
Sprite/Game Lab. **The 10-project module = classes 1-10**, the clean developmental ladder
(matches the research order in your teardown: *sequence → loops → events → conditionals →
variables → functions*).

## The 10 projects → ClassLab mapping
For each: the source class, the CS concept, whether ClassLab's engine already covers it
(Robo teaches events / sequencing / loops / conditionals / ai-as-tool), the proposed stage
type, and what's **net-new in the engine**.

| # | Concept (source class) | In engine today? | Proposed stage | Net-new engine work |
|---|---|---|---|---|
| 1 | **Commands** — "what is code" (Geometric Shapes) | ✅ (move blocks) | maze | — (low-floor intro) |
| 2 | **Sequence & algorithm** (Alice in Wonderland) | ✅ sequencing | maze | — |
| 3 | **Debugging** (Photo Frame) | ❌ | maze (pre-loaded **buggy** program) | **"fix-the-bug" task mode**: ship a broken starter stack the kid repairs |
| 4 | **Loops** incl. nested (Patterns Made Easy) | ✅ repeat-N | maze | nested-loop affordance (minor) |
| 5 | **Events + IPO** (Catch the Birds) | ⚠️ events ✅, IPO ❌, tap events defined-but-unwired | sprite (Play-Lab style catch) | **tap/catch interaction wiring** + IPO framing |
| 6 | **Conditionals** (Angry RoboCop) | ✅ decisions / if-path-clear | maze (fog/if) | — |
| 7 | **Variables** — score (Flappy Bird) | ❌ | cockpit / side-scroller | **variable (score) blocks + on-screen counter** |
| 8 | **Apply: events + variables** (Happy Feet) | partial | sprite | reuse #5 + #7 (reinforcement) |
| 9 | **Advanced loops** — while / repeat-until (Types of Loops) | ❌ (only repeat-N) | maze | **while / repeat-until blocks** (condition loops) |
| 10 | **Functions + IPO** (Minecraft Hero) | ❌ | maze / build | **define + call a reusable block (function)** |

## What this exposes: the engine build roadmap
Robo already covers #1, #2, #4, #6. The new module needs **five bounded engine additions**,
each reusable across many future projects:
1. **Debug/fix-it task mode** (#3) — a task that loads a broken program for the kid to repair.
2. **Sprite-Lab catch/tap interactions** (#5, #8) — the sprite stage + tap-event blocks
   exist but are parked/unwired; this lights them up.
3. **Variables / score** (#7, #8) — a `score`-style variable block + an on-screen counter
   (the single biggest new primitive; unlocks dozens of game projects later).
4. **While / repeat-until loops** (#9) — condition-controlled loops beyond `repeat N`.
5. **Functions** (#10) — define-once / call-many reusable block.

This is a **sequencable build plan**: each project's lesson JSON is authorable today against
our schema; the 3-4 with net-new engine bits get the engine work just-in-time, in concept
order. None requires touching auth/money/DB.

## Storyline options (brand-new, distinct from Robo)
The arc has to carry 10 beats for 6-8-year-olds, be highly visual, give each lesson a
**shareable artifact**, and — for the cohort — make "the next lesson unlocks at your next
class" feel natural. Three directions:

- **A · "Pip & the Pixel Forest"** — a small fox (Pip) wakes a sleeping magic forest; each
  project restores one part (clearing, river, animal friends). *Warm, nature, animal-led
  (animals tested well in your data). World visibly grows each session.*
- **B · "Spark's Flight School"** — a baby dragon earning its wings across 10 trials at a
  flight academy; each trial is a code-skill ("spell"). *Academy/level-up frame maps
  perfectly to a scheduled cohort — each class = the next trial opens. Strong "my kid leveled
  up" beat for parents. Maps cleanly to the source's Wizard/quest projects.*
- **C · "Captain Coco's Island Hop"** — a kid + a parrot sail to 10 islands, each a
  self-contained mini-game. *Travel arc = crystal-clear progression; islands = juicy,
  standalone shareable artifacts.*

**Recommendation: B (Flight School), with A as the warmer alternative.** The
academy/earn-your-next-badge structure is the most natural fit for *scheduled cohort
unlocks* (the whole product feels like "leveling up week by week"), and it gives the
parent-facing "look what they unlocked" moment the conversion data says matters. But the
narrative is the easiest thing to swap — the concept ladder and engine plan above are
storyline-agnostic.

## How it plugs in
- Each of the 10 is a **lesson JSON** in `client/src/data/projects/`, validated by
  `pnpm validate:lessons` (the schema we just shipped).
- The **course container** (`coding-fundamentals-10project-module`) orders them; the
  **class schedule** drips them at session times — see `cohort-experience-concept.md`.
- Pedagogy carried from the teardown into every project: **play-first → own it → build →
  name the concept for the parent → publish a shareable artifact → between-class mission.**

## Open decisions (for Suneet)
1. **Pick a storyline** (A / B / C / something else) — unblocks me fleshing out the
   per-project narrative + writing the first lesson JSON.
2. **10 = classes 1-10 only?** Or should the module pull any of the application projects
   (11-20: Wizard App, Car Game, Cake Defender…) into the 10? My read: 1-10 is the cleanest
   *fundamentals* arc; the application projects are a natural **Season 2**.
3. **Engine-work appetite:** author all 10 lesson JSONs first (some will be "concept-
   complete but waiting on engine bits"), or build strictly in order so each ships fully
   playable before the next? 
