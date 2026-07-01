# Content Architecture — the structure for paid modules (v1, finalized)

*Status: structure finalized in brainstorm (decisions locked below). Reference doc for
building the **Coding Fundamentals** module. No production changes — this whole module is
built and evaluated on **local only** before we decide to replace the Robo MVP in prod.*

## Scope & ground rules
- **Robo's Big Day Out is a discardable MVP** — a single mock lesson. We are not extending
  it; we're designing the real structure and building one full module against it.
- **Build the whole `Coding Fundamentals` module on local first.** See how it turns out
  end-to-end (structure → story → lessons → post-class) before touching the deploy branch.
- This doc defines the **generic content model** (reusable for Maths later). The module's
  actual concept ladder + story arc live in the module spec (next doc).

---

## 1. The six-level content hierarchy

Borrowed from Code.org's discipline (`Course → Unit → Lesson → Activity → Level`) but with a
**subject level on top** (for Maths later) and a **story spine woven through** (which
Code.org has not — its lessons are deliberately disconnected). Every level has a stable ID.

```
Curriculum   coding              "Coding"                  the discipline (future: maths)
  └ Course   cod-g1-2            "Coding · Grades 1–2"     sellable, grade-banded program  ← Option A
     └ Module  cf                "Coding Fundamentals"     ONE connected story · 10 lessons  (was a "chapter")
        └ Lesson  cf-l01         "Lesson 1: …"             one session  (was a "Project")
           └ Step  cf-l01-s3     typed: story/puzzle/unplugged/build/…  (was a flat "Task")
              └ Stage  maze       the reusable engine that renders a playable step
```

**Decision — Course granularity = A (grade-banded).** `Coding` is the curriculum; the Course
is the grade-banded program **"Coding · Grades 1–2"**; **Coding Fundamentals is its first
module**. Later modules (Game Makers, App Builders…) join the same course; later courses
(`Coding · Grades 3–5`) and later curricula (`Maths`) reuse this exact model.

**Why each level earns its place:** Curriculum = cross-subject reporting + future Maths.
Course = unit of sale/enrollment + grade band. Module = unit of **story** (a self-contained
arc) and what a cohort runs over a term. Lesson = one session. Step = the authoring atom.
Stage = reusable engine.

---

## 2. The Lesson — a *typed step sequence* (not a flat task list)

Today a lesson is `tasks[]` where every task is a Blockly puzzle — too rigid. A Lesson is now
an **ordered list of `steps`**, each with a `type` that decides its payload. Variable count
per lesson; story and unplugged woven in where the concept needs them.

| Step type | What it is | Payload | On screen? |
|---|---|---|---|
| `warmup` | recap last lesson, reconnect the story arc | recap copy · "where we left off" | light |
| `story` | a narrative beat that advances the module arc | scene · dialogue · what changes in the world | cutscene |
| `unplugged` | **off-screen** activity (act out a loop, sort sequence cards, draw the algorithm) | instructions · materials · *no engine* | no |
| `concept` | the explicit **"name the concept"** teach beat | conceptId · kid-definition · the analogy | yes (theory) |
| `puzzle` | a guided challenge with a win condition | **`stageType` + `stageConfig`** (today's task) + `toolbox`/`seed` | yes (engine) |
| `build` | the open creative project — produces the **artifact** | engine · open goal · the shareable output | yes |
| `checkpoint` | a quick *interactive* check — predict/debug, **not a quiz** | a tiny broken program or a "what happens?" | yes |
| `celebrate` | publish the artifact + auto-generate the parent **concept card** | artifact ref · share targets | yes |

**Rules:**
- Today's `task` is just the `puzzle` / `build` step types — nothing is lost, everything
  generalizes. Puzzle steps carry their **own** `toolbox` / `paletteUnlock` / `seed` as data
  (this is the de-hardcode win — see §6).
- **Unplugged is allowed but never forced.** It appears *inside* a lesson (teacher runs it
  live) and/or *post-class*, only when the concept genuinely benefits (e.g. sequence,
  algorithm). Many lessons will have none.
- Step **count varies** per lesson; the sequence is the authoring surface.

---

## 3. The story spine — first-class, module-level (the moat)

Code.org has no equivalent; this is the differentiator. The **Module owns the world + arc**;
each **Lesson owns one beat** that references it.

```
Module "Coding Fundamentals"
  story:
    world:  <chosen world>            e.g. "Spark's Flight School"
    hero:   <protagonist>             e.g. Spark, a baby dragon earning its wings
    arc:    [ beat1 … beat10 ]        the throughline; each lesson advances exactly one
  lessons: [ cf-l01 … cf-l10 ]

Lesson cf-l05
  storyBeat:
    ref: arc[5]
    opens:  "Spark reaches the Storm Trial…"      ← the warmup references the previous beat
    earns:  "the Loop Wing"                         ← the concept, dramatized
    changesWorld: a new part of the world lights up on the Course Map
```

**Two rules that make the arc *connect* 1→10:**
1. Every lesson **opens by referencing the previous beat** (`warmup`) and **closes by earning
   something** that visibly changes the world map.
2. **The concept and the story beat are the same event** — "you mastered the LOOP" *is*
   "Spark earned the Loop Wing." Concept progression and narrative progression are **one
   ladder, not two.** That's what makes a parent feel learning and a kid feel story from the
   same moment.

**Delivery (locked): platform-embedded *light* narration, teacher-amplified.** The narrative
is **data in the lesson JSON** (story/concept steps, crew with text + optional TTS, a
world-map that grows, the artifact), rendered with simple motion / emoji / illustration — NOT
broadcast-grade animation. The live teacher amplifies it. Keeps content velocity + avoids the
production/licensing bar heavy animation would raise.

**Cohort resilience (locked): episodic-but-accreting.** A weekly cohort *guarantees* kids
miss weeks, replay, and drop in late — so the story is built from **self-contained beats that
accumulate**, not a linear plot. A late-joiner can enjoy lesson 7 as its own episode and earn
its concept-token; the **world grows by accretion** (collectibles on the Course Map). The
caveat: **concepts** still have real prerequisites (sequence → loops → variables), so it's
*narratively standalone but pedagogically scaffolded* — the replay/mission system carries a
late-joiner's concept catch-up. **Never let the world imply a plot-order on top of the
concept-order.** (This is a top-weight criterion when choosing the story world.)

---

## 4. Metadata, by level

Attach Code.org's discipline (objectives, vocabulary, standards) at the right altitude.

| Level | Carries |
|---|---|
| **Curriculum** | id · name · icon |
| **Course** | id · name · **gradeBand** · ordered `moduleIds` · blurb |
| **Module** | id · name · **story {world, hero, arc}** · ordered `lessonIds` · concept ladder covered · est. weeks |
| **Lesson** | id · title · `sequence` · `storyBeat` · **objectives** · `conceptsIntroduced`/`conceptsReinforced` · **vocabulary** · est. minutes · the **artifact** it produces · ordered `steps[]` · **`postClass`** (§5) |
| **Step** | id · `type` · type-specific payload (puzzle: `stageType`+`stageConfig`+`toolbox`+`seed`) |

Three Code.org fields worth keeping because they pay off later: **objectives** (parent
dashboard + "what your child learned"), **vocabulary** (the concept-naming beat + glossary),
**standards** (optional now; it's how schools buy later — the CSTA CSV is already in
`source-code.org/`).

---

## 5. Post-class activities — the between-class life (retention spine)

Not a quiz. The post-class activity is what keeps the kid + paying parent engaged *between*
scheduled cohort sessions — the renewal trigger. Designed as a system.

**Decision — one post-class per lesson by default; two only when the concept warrants it.**

**Framework — every post-class hits ≥3 of these 4 levers:**
> **Reinforce** the concept solo · **Create** an artifact · **Advance** the story · **Involve** the parent.
(A quiz hits only "reinforce." A great post-class hits all four.)

**Palette of types** (draw from these so 10 lessons stay varied):

| Type | What the kid does | Levers | Platform leverage |
|---|---|---|---|
| **Remix Quest** | make the in-class artifact *theirs* (recolor, redesign, add a sticker) | create · reinforce | Blockly + saved workspace |
| **Help-a-Crew build** | a story character asks for help (*"Spark needs a bridge — build one with loops"*) | create · story · reinforce | open `build` step |
| **Unplugged Mission** | screen-free: act out a loop with family, hunt for "things that repeat" | reinforce · **parent** | none (deliberately) |
| **Predict & Fix** | a short pre-loaded *broken* program; predict, then debug | reinforce | "fix-it" engine mode |
| **Constraint Challenge** | *"draw a square with only 8 blocks"* | reinforce · create | engine + block budget |
| **Story Choice** | a small choice that seeds the *next* lesson's opening | story · agency | a flag the next `warmup` reads |
| **Show-your-grown-up** | publish; auto-make a **"My child learned LOOPS today"** card | create · **parent** · story | shareable artifact + concept card |
| **World Collectible** | finishing earns a collectible that **grows the Course Map** | story · reinforce | the cohort Course-Map screen |

**How it plugs in:** each Lesson carries a `postClass` block (1, or 2 if warranted). On the
cohort **Course Map**, the gap *between* two session nodes shows the open Mission ("do this
before your next class") — so schedule, story, and post-class are the **same UI**. Completing
it lights the next node early + drops a collectible + emits the parent concept-card. The loop:
**class → artifact → mission → collectible → next class**, parent renewed each turn.

---

## 6. How this maps onto today's code (what's reused vs net-new)

Mostly a **rename + two new containers + de-hardcode**, not a rewrite.

- **`Project` → `Lesson`** (same JSON file, same loader via `index.json`). **`Task` → `Step`**
  with a `type` field; today's tasks become `puzzle`/`build` steps. Engine, Worker sandbox,
  stage contract, `validate:lessons` all **reused as-is**.
- **Net-new containers (data, no DB to author):** a `Module` JSON (story + ordered lessons)
  and a `Course`/`Curriculum` registry above `index.json`.
- **De-hardcode (the scale unlock):** grow `schema.ts` so a step/lesson carries its own
  `toolbox` / `paletteUnlock` / `seed` / `onboarding`; delete the Robo branches in
  `toolbox.ts` (`isRoboProject`), `ProjectWorkspacePage.tsx`, `magic-pet.seed.ts`,
  `NewRoomDialog.tsx`. After this, **a new lesson = a validated JSON, zero code.**
- **Stage registry → data-driven:** `stageType → { component, configSchema }` so new engines
  (Artist/Dance/Game-Lab-style canvases the module needs) register declaratively.
- **Delivery layer (later, needs staging DB):** `courses`/`course_projects`/`class_sessions`/
  `subscriptions` + `classes.type` (`demo|paid|masterclass|self_serve`). Not needed to build
  or evaluate the module on local.

---

## 7. Sequencing (local-only build path)
1. Lock the **story world** + design the **10-beat arc + concept ladder** (the one creative gate).
2. Grow `schema.ts` for the step-typed lesson + per-step `toolbox`/`seed` (de-hardcode).
3. Author **Lesson 1** end-to-end (steps + story beat + post-class) → `validate:lessons`.
4. Headless-playtest it → iterate the pattern → author lessons 2–10.
5. Evaluate the full module on local. *Then* decide on prod replacement.

Decisions locked: Course = Option A · post-class 1 (2 if warranted) · unplugged allowed-not-forced ·
story connects 1→10 · everything on local until proven.
