# Tiny Lesson Authoring Playbook

Everything we hardened building **L1 (Tiny's Signal)** and **L2 (The Cluttered
Kitchen)**. Every new Tiny lesson MUST inherit these. This is the quality bar —
re-read before authoring.

---

## 0 · Lesson identity
- Module: **Coding Fundamentals — "Tiny & the Giant World"**, Grades 1–2 (ages 6–8), ~45 min/lesson.
- Story spine: **Tiny** (mouse) crosses the giant world to find — and get home with — its friend **Pib** (bird). To Tiny, everything is epic/giant.
- A lesson = **one adventure leg with a real accomplishment**, not "a concept drilled." It uses as many concepts as it needs; **ONE new headline concept** advances the ladder, the rest spiral from earlier lessons.
- **Distinct challenge TYPE per lesson** (open-path/draw, maze, climb, dodge, sneak, gather, pattern, gauntlet) so no two feel the same.
- ~15 steps.

## 1 · Learning ≠ storyline (the core separation — most important)
- **Puzzle steps are STORY-ONLY**: a story-image beat (+ the maze). NO teaching slides bolted onto a puzzle.
- **Learning lives in dedicated CORE teach steps** (scene / explainer / options beats). Puzzles are the building blocks between storyline and concept; the story is the vehicle, but **learning is the core**.
- A concept is **taught BEFORE any puzzle requires it**. Never make a kid debug / loop / branch before it's been introduced.
- Don't invent fake "learning" out of puzzle mechanics ("what is around-the-corner", "the missing step" as a concept). If it's not a real, transferable idea, it's not a teach step.

## 2 · Concepts must be REAL and registered
- Register only **genuine, transferable CS concepts.** Game command primitives (Jump, Call) are **NOT** concepts — they are commands taught *within* `commands`. (We demoted `jump` + `call` from the registry.)
- Every `conceptIds` / `introducesConcept` id MUST exist in `client/src/data/concepts/registry.json`. **`pnpm validate:lessons` now HARD-FAILS** on unknown ids — a typo or phantom concept can't ship.
- A real, distinct concept the lesson teaches gets its **own teach step + scene + registry entry** (that's how `efficiency` got added).
- `introducesConcept` = first taught here (drives the NEW badge). `conceptIds` = teaches/credits (drives mastery %). Recap + quiz steps list **all** the lesson's concepts.
- **Onboarding concept chips MUST mirror the lesson's tracked concepts** exactly (count + ids), or the "Concepts unlocked: N/N" header lies.

## 3 · Story captions = a connected, exciting, Grade-1 storyline
- Treat captions as **one storyline**, not isolated lines. Each says where the story is heading; if the kid must act, say so plainly.
- **Grade-1 reading level. Simple words.** BANNED: *navigate, towering, sequence, route, massive, obstacle,* and similar. (We rewrote every "plan around it" dead line.)
- **Energy, scale, surprise.** Never dead/flat. "Splat! Slippery noodles! 🍜" beats "Avoid the noodles."
- The caption on the story image **never wraps to two lines** (`whitespace-nowrap`; the box widens instead). See `ConceptBeats.tsx` ImageSlide.
- **Em-dashes → commas** everywhere (captions + scene text).

## 4 · Visuals coherent at mouse-scale
- Obstacles: **one giant object = a wall / fence / boulder**, never a vague "pile." Each obstacle a **distinct, recognizable** thing (fork, mug, cookies, bread, noodles, tomatoes…), sized as Tiny would see it.
- The maze board is **visually PLAIN**: night theme, **no random dots / gradient / starfield**. Maze visuals must **match the teaching scenes**.
- Story art: **mouse's-eye giant world**; "home" = a **warm-glowing arched mouse-hole doorway**; Tiny leaves a **glowing golden footprint trail**. Shared style blocks live in `docs/paid-experience/tiny-image-prompts.md`. 16:9; keep the lower-center calm for the caption overlay.

## 5 · Debugging / "fix-it" steps
- A debug step **pre-loads REAL broken code** in BlockLab via `task.starterBlocks` (a Blockly workspace-save JSON).
- The **maze AND the broken code must actually match** — the wrong step must land exactly where the story says (we trace the bonk cell-by-cell). A mismatch ships a confusing level.
- `starterBlocks` only loads when the task isn't completed; it's a guarded no-op for every other lesson.

## 6 · Beat + scene mechanics
- **Beat types:** `scene` (animated React component from `TINY_SCENES`), `image` (story image — auto-plays once ~4.6 s, pauses on hover), `explainer` (definition card: `term` + `text` + `points`), `options` (inline MCQ — gated until the correct answer), `interaction` (right-rail micro-activity).
- Scenes live in `client/src/components/concepts/scenes/tinyScenes.tsx`, exported via `TINY_SCENES`, registered by key. Concept-teach scenes follow **Concrete → Representational → Anchor+Name → Your-Turn**.
- Caption band is suppressed for `image` / `explainer` beats (they carry their own text).

## 7 · Structure pattern (~15 steps, from L1/L2)
- Open with a **teach** step (introduce/feel the headline). Interleave **story-only maze puzzles**. Add a **second teach** for the deeper idea before harder puzzles. Drop a **mid-lesson compass-check quiz** (`options` beats). Place concept-core steps (e.g. debug/loops) where the concept was just taught. Near the end a **"did-it-stick" quiz**. Close with a **"you-did-it" celebration** (teach/celebrate).
- Puzzles: `stageType: maze`, plain `night` theme, `trail: true`, `robotEmoji: 🐭`, mouse-scale obstacles, the doorway-home target.

## 8 · Toolbox gates the lesson
- **The palette gates the lesson, not the other way around.** Adding a block category before the kid is ready = decision paralysis.
- `robot-home` toolbox = ⚡ Start + 🏃 Move (up/right/down/left + jump + call). **No** loops/AI/math/vars.
- A loops lesson needs a loops-enabled toolbox (`controls_repeat_ext`). Add the **minimum** new category, only when the kid needs it.

## 9 · Onboarding storyboard (per lesson)
- Each lesson has a **5-slide onboarding**: a `*-slides.ts` file mirroring `tiny-l1-signal-slides.ts` (`image` / `caption` / `narration` / `emoji` / `bg`) + a branch in `getOnboarding()` (`onboarding.ts`) + **concept chips that mirror the tracked concepts.**

## 10 · Gates (every change — never "done" on a red tree)
```
COREPACK_ENABLE_STRICT=0 pnpm validate:lessons && pnpm typecheck && pnpm build
```
- Lesson/content change = blast radius **A**. Work on an `agent/*` branch, open a PR; never push the deploy branch. Only Suneet merges.

---

## The concept ladder (and where we actually are)
`Commands → Sequence/Algorithm → Debugging → Loops → Events → Conditionals → Variables → Nested Loops → Synthesis → Capstone(Draw)`

| Lesson | Land · Project | Challenge | Headline concept | Status |
|---|---|---|---|---|
| L1 | Giant Garden · Tiny's Signal | open path → draw | **commands** (+ block-programming, sequencing, drawing) | shipped |
| L2 | Kitchen Floor · The Cluttered Kitchen | maze | **sequencing** (+ efficiency, **debugging**, commands) | shipped |
| **L3** | **Table-Leg · The Big Climb** | **climb** | **loops** (+ sequencing, efficiency) | **in build** |
| L4 | Dripping Sink · Dodge the Drips | dodge | events | planned |
| L5 | Cat's Room · Past the Dragon | sneak | conditionals (decisions) | planned |
| L6 | Pantry · Crumbs for the Road | gather | variables / count | planned |
| L7 | Plant Jungle · Through the Leaves | pattern | nested-loops | planned |
| L8 | Great Stairs · The Last Climb | gauntlet | combine (all) | planned |

> **Note the shift:** the original curriculum put Debugging at L3 and Loops at L4.
> Our built L2 absorbed Debugging (real broken-code steps + quiz), so everything
> moves up one: **L3 = Loops.** Debugging is taught once, where it lives.
