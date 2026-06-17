# ClassLab — Curriculum Researcher Brief

> A self-contained one-pager for anyone joining to research, design, or expand
> the curriculum. Reflects the live product as of 2026-06-17.

## What ClassLab is

A **live, in-classroom coding platform for ages 6-8 (Grades 1-2)**. A teacher
facilitates a 1-on-1 or small-group session; the kid drives the screen, building
real working programs by snapping visual blocks together. AI is woven in as a
tool the kid directs (typing a prompt → watching an image appear on their
rocket). Currently MVP / validation phase — scaled for **≤50 teachers** while
we prove out student engagement and conversion metrics.

## Intention

Teach foundational CS concepts the way a real coder uses them — by **building
something the kid genuinely wants to finish**. Story is the spine; every
concept (sequencing, loops, decisions, etc.) is introduced exactly when the
narrative *needs* it, not as a quiz item. Outcome metric: a finished, shippable
project the kid can show family and revisit.

## What's built today (shipped)

**One project, end-to-end:** **"Robo's Big Day Out"** — ~45 min, 12 tasks. A
robot crashed on Earth and needs to fly home; the kid rescues a crew of pets
(cat, dog, dragon, unicorn) across mini-mazes, paints the rocket with AI, dodges
asteroids, lands on the home planet, ships a portfolio entry.

**Task ladder** (each task introduces or reinforces one concept):

| # | Task | Concept introduced/used | Stage |
|---|---|---|---|
| 1 | Wake up, Robo! | **events** (▶ Play is an event) | maze |
| 2 | Out the front door | **sequencing** (3 ⬆️ stacked) | maze |
| 3 | Whiskers up the tree | sequencing — UP+RIGHT mixed | maze |
| 4 | Park Patrol | sequencing — *"5 of the same block, phew"* (loop bridge) | maze |
| 5 | Spring Beep free | **loops** (one `repeat 5 → ⬆️`) | maze |
| 6 | Into Sparky's cave | loops + turns mixed | maze |
| 7 | Find Glimmer in the dark forest | **decisions** (`if path clear`, fog-of-war) | maze |
| 8 | Paint Robo's Rocket | **AI-as-tool** (3 prompts → 1 image) | workshop |
| 9 | Power up the ship | decisions inside a loop (smart code) | maze |
| 10 | Launch through space! | loops + decisions in a *moving* world (asteroid dodge — currently under rework) | maze |
| 11 | The Big Party | synthesis of all three | maze |
| 12 | You did it! | shipping mindset → portfolio | n/a |

**Five concepts actively taught today**: events · sequencing · loops · decisions
· AI-as-tool. (A broader concept registry exists in the repo — Python, gen-AI,
design, engineering — but no shipped project teaches those yet; they're
catalog placeholders for future projects.)

**Per-task structure (the unit a curriculum researcher will work in):**
- `title` (with emoji)
- `whatYoullLearn` (one-line outcome)
- `conceptIds` + optional `introducesConcept` (which concept this task moves)
- `instructions` (3-line clamp, age-appropriate)
- `hints` (3, progressive)
- `stageConfig` (grid size, start/target, obstacles, optional moving obstacles, theme)
- `theory.body` (markdown explainer)
- `theory.beats` (2-4 mini-slides: each has scene id + caption + spoken text — animated as kid taps Next)
- Optional `rescuesFriend` (story bead)

**Stages currently used by shipped tasks:**
- `maze` — N×M grid, robot + walls/asteroids/collectibles + target. Robust.
- `workshop` — AI prompting (rocket-part painter).

Two more stages exist in code but aren't used by the shipped project: `scavenge`
(side-scrolling natural scenes) and `cockpit` (first-person rocket flight).
Treat as future capacity, not active palette.

**Block toolbox (unlocks progressively task-by-task)**:
- ⚡ Start (event = green flag) · 🏃 Move (⬆️⬇️⬅️➡️) — both from task 1
- 🔁 Loops (`repeat N → ...`) — unlocks at task 5
- 🚦 Decisions (`if path clear <dir> → ...`) — unlocks at task 7
- 🎨 Workshop (`paint the ... with ...`) — unlocks at task 8

No variables, no functions, no math primitives. K-2 ceiling held tight on
purpose.

## Pedagogical model (what to design against)

- **Story-first, concept-second.** Every concept lands inside a story beat the
  kid is already invested in. A "wait — there must be a better way" story moment
  precedes every concept introduction.
- **Mastery = completed teaching tasks / total teaching tasks for that concept,
  across all shipped projects.** A concept is "mastered" at 80%. Adding more
  projects naturally dilutes — that's intentional; mastery should mean *can
  apply across contexts*, not *finished one lesson*.
- **One concept introduced per task, never two.** Reinforcement tasks can
  combine concepts; introduction tasks may not.
- **Picture ↔ words ↔ gameplay must agree.** The most common bug class we've
  hit is when a task's beat *promises* one thing and the maze *delivers*
  another. Treat alignment as a first-class acceptance criterion.

## What's deliberately *not* in scope yet

- Other projects (`magic-pet`, `robot-home`, `superhero-comic`) — in the repo,
  parked, not shown to students.
- Python-track curriculum, deeper gen-AI curriculum, Design/Engineering tracks
  — concept catalog stubs exist; no project teaches them.
- Older age bands (3-5+) — current ceiling is Grade 2.
- Languages other than English.
- Asynchronous / take-home mode (live class only today).

## What curriculum research should focus on

1. **The next project after Robo's Big Day Out.** Same story-driven shape,
   advancing the same five concepts deeper OR introducing the next concept
   (variables? functions-as-blocks? — needs design call).
2. **The full ladder.** Robo is one rung. What does a year of weekly 45-min
   sessions look like? What concepts in what order? Which existing concept-
   registry entries graduate from stub to taught?
3. **Drop / hook analysis.** Where in Robo do kids disengage? Where do they
   light up? (Engagement data will come once observability lands.)
4. **Differentiation.** Same project, different kids — how do we widen without
   forking the story?
5. **Teacher facilitation script.** Today the teacher reads the kid's screen
   and improvises. A light script per task would standardize delivery.

## Source files a researcher will read most

- `client/src/data/projects/robo-big-day-out.json` — the entire shipped curriculum.
- `client/src/data/concepts/registry.json` — the concept catalog (taught + future stubs).
- `client/src/lib/blockly/toolbox.ts` — what blocks exist + when they unlock.
- `client/src/lib/blockly/stages/MazeStage.tsx`, `WorkshopStage.tsx` — what stage mechanics are available.
- `docs/PRD-platform-hardening.md` — platform engineering plan (not curriculum, but explains scale ceiling + roadmap).

## Tech context (so a researcher doesn't have to ask)

- Block engine: **Blockly** (Google). All task code is generated as JS that runs in a Web Worker.
- Stack: React 19 + Vite + Supabase (auth/storage) + Vercel (hosting) + fal.ai / OpenAI / Anthropic (AI).
- Teachers: invite-only via admin-minted Supabase auth links.
- Students: no auth — access via `/play/<token>` (token printed/shared by teacher).
- The platform is currently MVP — engineering is hardening it; curriculum capacity is the next leverage point.

---

*Last updated 2026-06-17. Maintainer: Suneet. Engineering questions → CLAUDE.md.
Platform roadmap → docs/PRD-platform-hardening.md.*
