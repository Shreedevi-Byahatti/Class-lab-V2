# Coding Fundamentals (Tiny & the Giant World) — Master Spec

*Single source of truth for the 10-lesson intro module. Built by consolidating prior work
(module data, FINAL curriculum, story bible, authoring playbook, teaching arc, differentiation)
and reconciling the drift. Phase 0 = lock canon (below). Then Phase 1 rails → Phase 2 per-lesson
detail → Phase 3 coherence → Phase 4 build.*

Status: **Phase 0 LOCKED (2026-07-02). Phase 1 (rails) in progress.**

### Locked decisions
- **A → A1: Debugging folded into L2.** Spine = **7 concepts + 3 apply**. Debugging spirals as a
  step inside later lessons, not its own lesson.
- **B → L3 = Loops, "The Big Climb / Counter Cliffs," projectId `tiny-l3-loops`.** Retire
  `tiny-l3-climb`; archive the artist/maze `.bak` experiments (not in index).
- **C → L4 = "Dodge the Drips" (dodge/events, canon).** Toy Room / Sound Toy filed for Module 2;
  the tap/events engine we built still applies where useful.
- **D → adopt the intro-audit tweaks** into the rails (create-step every lesson · meaty steps ·
  ≤1 new mechanic/lesson · one light fix-it · variety = a feature).

The canonical spine below (§2) is now LOCKED.

---

## 0. Canon reconciliation (the point of this pass)

### The sources, and how they disagree
| Source | Authority | Debugging | # concept lessons |
|---|---|---|---|
| `client/src/data/modules/coding-fundamentals.json` | **the app renders this**; L1/L2 built to it | **folded into L2** | 7 concepts + 3 apply |
| `tiny-giant-world-curriculum.md` (FINAL doc) | best-designed *planning* spec, "no build yet" | **its own lesson (L3)** | 8 (incl. debug) + 2 apply |
| Built lessons L1/L2 + memory | **shipped reality** | folded (L2 has debug steps 9–11) | matches module data |

**The one decision that reshapes everything → DECISION A (below): is Debugging a standalone
lesson, or folded into L2?** Every downstream lesson number depends on it.

### What everyone already agrees on (no conflict)
- **No Functions in this module.** All sources: functions = *Module 2* ("teach Tiny a trick").
  → our session's L8-Functions is dropped.
- **Project-based, not concept-drills.** Adopt the FINAL doc's model: each lesson is an
  *adventure leg with a real accomplishment*; one NEW headline concept + reuse of earlier ones;
  a **distinct challenge TYPE per lesson** (open path · maze · repair · climb · dodge · sneak ·
  gather · pattern · gauntlet · create) so no two feel the same.
- **One rising story, one climax:** cross the giant world to reach Pib → reunion.
- **45 min · 2/week · ~5 weeks.** Live class.
- **L5 Conditionals = "Past the Cat" (sneak)** and **L6 Variables = "Crumbs" (gather)** — our
  session designs already match canon here. ✅

---

## 1. Open decisions (need your sign-off)

**DECISION A — Debugging: standalone lesson, or folded into L2? ⟵ the big one.**
- **A1 (recommended): folded into L2.** Matches the app data *and* the shipped L1/L2 (L2
  already teaches + debugs). Zero rework of live lessons. Gives **7 concepts + 3 apply**
  (Combine / Synthesis / Create). Debugging still spirals as a step inside later lessons.
- **A2: standalone (FINAL-doc model).** Debugging becomes its own "repair" lesson (L3 · The
  Broken Plan) — pedagogically cleaner focus, but **requires restructuring the live L2 and
  renumbering L3–L10**, and drops one apply lesson.
- *My rec: **A1** — honor shipped reality; keep debugging as a spiraled step, not a whole lesson.*

**DECISION B — L3 identity + projectId cleanup.** Three names exist for the Loops lesson:
"Counter Cliffs" (data), "Up to the Landing" (story bible), file `tiny-l3-loops`; data points at
`tiny-l3-climb`. And this session left experiments (`tiny-l3-loops` = staircase, `-artist.bak`,
`-maze.bak`).
- *Rec: L3 = **Loops**, challenge type **climb**, one title **"The Big Climb / Counter Cliffs,"**
  one projectId **`tiny-l3-loops`** (retire `tiny-l3-climb`); archive the artist/maze `.bak`
  experiments (not in index).*

**DECISION C — L4 Events activity.** Canon = **"Dodge the Drips" (dodge)**, a react-at-the-
right-moment event game. Our session built a **Toy Room / Sound Toy** instead.
- *Rec: adopt canon **Dodge the Drips** (simpler, fits "event = the world acts on Tiny, react").
  Keep the ToyRoom/play-lab idea filed for Module 2. The tap-wiring + events engine we built
  still applies.*

**DECISION D — the intro-module design tweaks** from our audit (create-step every lesson, meaty
steps, ≤1 new mechanic/lesson, one light fix-it, variety-is-good). Adopt into the rails? *Rec: yes.*

---

## 2. Proposed canonical 10-lesson spine (under DECISION A1)

| # | Land · Project | Challenge type | NEW concept | Reuses | projectId | Status |
|---|---|---|---|---|---|---|
| 1 | Rug Meadow · **Tiny's Signal** | open path | **Commands** | Seq, Debug | `tiny-l1-signal` | ✅ built |
| 2 | Kitchen Floor · **The Cluttered Kitchen** | maze | **Sequence/Algorithm** (+Debug) | Commands | `tiny-l2-kitchen` | ✅ built |
| 3 | Counter Cliffs · **The Big Climb** | climb | **Loops** | Seq, Debug | `tiny-l3-loops` | ⚠ rework |
| 4 | The Dripping Sink · **Dodge the Drips** | dodge | **Events** | Move, Loop | `tiny-l4-events` | ⚠ redo (was Toy Room) |
| 5 | The Cat's Room · **Past the Cat** | sneak | **Conditionals** | Loop, Event | `tiny-l5-conditionals` | ◻ draft exists (stealth ✅) |
| 6 | The Pantry · **Crumbs for the Road** | gather | **Variables (count)** | Loop, If | (todo) | ◻ blueprint |
| 7 | The Plant Jungle · **Through the Leaves** | pattern | **Nested Loops** | Loops, Var | (todo) | ◻ blueprint |
| 8 | The Great Stairs · **The Last Climb** | gauntlet | **Combine** (all) | ALL | (todo) | ◻ blueprint |
| 9 | The Last Stretch | gauntlet | **Synthesis** (all) | ALL | (todo) | ◻ blueprint |
| 10 | The Garden · **Home at Last / Reunion** | create | **Capstone (Draw/Create)** | ALL + design | (todo) | ◻ blueprint |

*(If you pick DECISION A2, L3 becomes "The Broken Plan · Debugging," Loops→L4, and 4–10 shift
down one, collapsing to a single gauntlet + create at the end.)*

---

## 3. RAILS — every lesson obeys these (Phase 1, LOCKED)

Consolidated from `lesson-01-teaching-arc.md`, `differentiation-and-checkpoints.md`,
`tiny-authoring-playbook.md`, + the intro-audit tweaks (Decision D).

### 3.1 The 45-minute teaching arc (gradual release) — the shape of *every* lesson
| Phase | Time | Who drives | What happens | On-screen? |
|---|---:|---|---|---|
| 1 · **Hook** | 5 | teacher + story | create the NEED + the goal (story beats) | story beats |
| 2 · **I Do** | 10 | teacher teaches/models | what the concept is · **unplugged** game · model on screen | teach beats (support the I-Do) + teacher script |
| 3 · **We Do** | 8 | teacher + class | build the first 1–2 together, scaffolded, fix one together | 1–2 guided steps |
| 4 · **You Do** | 16 | child, independent | **≈5 escalating challenges + Challenge Bank** — the volume that fills time & builds it | **the bulk of the JSON** |
| 5 · **Stretch / Create** | 4 | child, open | make your own way (create step — *every* lesson) | 1 open/create step |
| 6 · **Reflect** | 2 | teacher + class | name the learning · quick check · hook next lesson | celebrate beat |

**Authored-as-JSON = phases 2 (teach beats), 3, 4, 5, 6 + the 2 checkpoints.** Phases 1–3's
unplugged game + teacher modeling are **teacher script** (a facilitator note), NOT student steps.
So a lesson's JSON ≈ **2–3 teach beats + 1–2 We-Do + ~5 You-Do + Challenge Bank + Stretch/Create
+ 2 checkpoints + celebrate** ≈ the ~15-step shape L1/L2 already ship.

### 3.2 The You-Do rule (how we fill 16 min and avoid thin lessons)
**≈5 challenges, each a *different use* of the concept, escalating to a synthesis climax**, then a
**Challenge Bank** of bonuses (same world, no new concept) for fast finishers. This is flaw-fix
#4/#6: real volume + creation, not 3 quick puzzles.

### 3.3 Differentiation — teacher-led + content-scaffolded (NOT auto-adaptive; engine can't)
Three in-world lanes, **same core puzzle for all** — only help/extra changes:
- 🐣 **Helper** (support): both hints shown · teacher traces together · stop at core goal.
- 🐭 **Trail** (on-track): the step as built · one hint if stuck.
- 🦅 **Pathfinder** (stretch): a Challenge-Bank bonus · no hints.
Levers that EXIST: 2-level progressive `hints` per step · replay-the-concept-slide (reteach) ·
Challenge Bank (authored) · per-step support/stretch guidance (in `curriculum-csv/`).

### 3.4 Checkpoints — two per lesson (catch a lost child; never a graded test)
- 🧭 **Compass Check** (mid, after the planning act) — gated MCQ beats.
- ✅ **Quick Check** (end, before celebrate).
Gate: 0 wrong → Pathfinder bonus · 1 → continue · 2 → **replay the concept slide** then continue.
Tells the *teacher* who needs reteach; no marks shown to the child.

### 3.5 Authoring checklist (gate every lesson before "done")
From the playbook + our flaws-as-gates:
1. **Learning ≠ storyline** — the concept is the spine; the story is the skin.
2. **One NEW headline concept**; earlier ones reused (spiral), not re-taught.
3. **Distinct challenge TYPE** vs the neighbouring lessons (open path·maze·climb·dodge·sneak·
   gather·pattern·gauntlet·create). Variety = a feature.
4. **≤1 new mechanic per lesson**, and it's graspable in <30s (never new-concept + new-mechanic
   in the same step).
5. **The arc (§3.1) is present**; You-Do has ≈5 + a bank; **a create step closes it**.
6. **One light fix-it** (debug taste) — predict-then-fix, kept light for an intro.
7. **Two checkpoints** wired.
8. Concepts REAL + registered; captions Grade-1; visuals coherent at mouse-scale; toolbox gates
   to exactly the cumulative set.
9. Gates green: `typecheck` + `build` + `validate:lessons`.

### 3.6 Per-step detail fields (what "detailed" means in Phase 2)
`step name · phase (hook/I-do/we-do/you-do/stretch/reflect) · teaches (micro-objective) ·
builds-on · playground/mechanic · what the student DOES · blocks available · win/success ·
lane notes (helper/stretch) · ~time · teach/story beat · assets`.

## 4. Next steps
Phase 0 sign-off (§1) → Phase 1 fold the rails into §3 → Phase 2 detail L1→L10 to teaching-arc
level (per-step) → Phase 3 coherence pass → Phase 4 build lesson-by-lesson.

---

# Lesson 3 — DETAILED (exemplar for the Phase-2 format)

**Land · Project:** Counter Cliffs · **The Big Climb**  ·  **Challenge type:** climb  ·
**NEW concept:** Loops  ·  **Reuses:** Commands, Sequence, Debugging (light fix-it)
**Objective (child can say):** *"I used one little loop to climb the whole cliff, and I picked
the right number."*  ·  **Playground:** SkyStage (vertical climb, wins on EXACT count — already
built; no new mechanic).  ·  **Story leg:** Pib can't fly up; Tiny must scale the giant
counter-cliff to the shelf. Stacking climb-blocks is exhausting → one loop climbs them all.
**Toolbox (cumulative):** Move + Jump + Call + **Repeat**.

### Teacher-led phases (facilitator script, NOT student JSON)
- **HOOK (5m):** story beats — the towering cliff, Pib waiting above; "Tiny's arms will get so
  tired climbing one block at a time… is there a faster way?"
- **I DO (10m):** teach beats — *a loop = do the same thing many times, said once.* **Unplugged:**
  "Everyone clap 5 times — that's *repeat clap 5*, not five separate claps." Model on screen:
  drag 6 climb-blocks (slow, tiring) → replace with one `repeat 6 [climb]` (same result, one block).
- **WE DO (8m):** build `repeat 3 [climb]` together; miscount on purpose (repeat 2 → stops short)
  and fix it together — previews the debug taste.

### YOU DO — the on-screen build (the JSON bulk, ~5 escalating + bank)
| # | Step | Phase | What the student DOES | Teaches | Lane notes | ~t |
|---|------|-------|------------------------|---------|-----------|----|
| 1 | **Stack it** | you-do | climb 4 by stacking 4 separate `climb` blocks — feel the tedium | commands recall → the *pain* loops will solve | Helper: 2-tall target | 2m |
| 2 | **One little loop** | you-do | replace the stack with `repeat 4 [climb]`; watch it climb all 4 | the loop reveal | Helper: number pre-filled | 3m |
| 3 | 🧭 **Compass Check** | check | MCQ: "what does `repeat 4` do?" + "how many blocks to climb 5?" | check the reveal landed | 2 wrong → replay slide | 2m |
| 4 | **Count the ledge** | you-do | set the loop to reach a ledge that's *exactly* 6 up — too few stalls, too many overshoots off the top | counting / choose N | Helper: ledge marked "6" | 3m |
| 5 | **Fix the plan** *(light debug)* | you-do | given `repeat 5 [climb]`, Tiny stops one short of the shelf — predict what it does, then fix the number | debugging spiral (predict→fix) | Helper: "count the steps again" hint | 3m |
| 6 | **The Big Climb** | you-do | the tallest cliff to Pib's shelf — choose loop + count to reach it; a plain stack would be dozens of blocks | synthesis + efficiency (loop, not stack) | Stretch: fewest blocks | 4m |
| — | **Challenge Bank** 🦅 | stretch | *Tallest tower* · *Fewest blocks* · *Two ledges (two loops)* · *Guess the number first, then build once* | Pathfinder bonuses, same cliff, no new concept | fast finishers | flex |

### STRETCH / CREATE (4m)
**"Climb your own tower"** — free height; the child sets their own loop and number, watches Tiny
scale it. (Creation every lesson; also soaks up fast-finisher time.)

### REFLECT (2m) — ✅ Quick Check + celebrate
Quick Check MCQ (loop + counting); celebrate reaching the shelf; **hook L4:** "up top — a
dripping sink, and the drips are falling…"

### Assets (placeholders)
`/tiny/l3/cliff-bg` (or reuse Sky), climb sprite = existing Tiny, shelf/Pib marker, celebrate img.

### Notes / open Qs for this lesson
- Canon L3 = single-command loop + count + efficiency ONLY (no pattern-loop, no nested — those
  are L7). Kept to that.
- Uses the existing SkyStage exact-count win — the mechanic that makes *counting* actually matter
  (a maze halts on the target, so counting isn't enforced; the climb is the right playground).
