# Fraction Pizzeria — Math Demo (LOCAL ONLY)

> **Status:** Brainstorm + entry point stood up. **Not for production.** Local branch
> `agent/math-pizza-demo`. Gate = local validate/typecheck/build + localhost eyes.
> **Dual goal:** (1) a high-quality **demo class** — engaging, great game-like experience;
> (2) the game + assets are **reusable for the full Fractions module** later. Design the
> engine reusable, but polish the DEMO first.

## Audience & topic
- **Grade 4–5, Fractions.** The canonical manipulative (pizza slices = fractions) made into
  a real game.

## Reference synthesis (3 links the user shared)
- **Google "Celebrating Pizza" doodle** (slice-to-order) → the **fraction engine**: an order
  = *toppings + number of EQUAL slices*; accuracy earns stars. Cut into 2/3/4/6/8 equal parts;
  "half pepperoni" = 1/2. This is the math-teaching core.
- **Pizza Real-Life Cooking** (girlsgogames) → the **creation loop**: dough → sauce → toppings
  → bake → slice → serve. Hands-on "I made this" satisfaction.
- **Pizza Tower** (Poki) → the **arcade juice**: fast, loud, funny, characterful energy that
  makes a kid lean in. Borrow the FEEL (juice/animation/sound/humor), not the platformer.

## Concept: "Fraction Pizzeria"
You're the new chef at the busiest pizzeria in town. Orders fly in — *"half pepperoni, cut into
fourths!"* — and you **build → slice into equal parts → top by fraction → serve.** Accuracy =
stars / tips / happy customers, wrapped in arcade juice. **Fractions ARE the gameplay**, not a
quiz bolted onto a game.

**Why it converts (G4–5 + parents):** ownable (your pizzeria), a satisfying make-and-serve
loop, instant "fair share" intuition, an AI moment (an AI customer/head-chef that generates
orders or judges the slice), grade-tiered difficulty, and a parent takeaway ("my kid *gets*
fractions now").

## How fraction learning works (the ladder, G4–5)
1. **Equal parts** — slice a whole into 2/3/4 EQUAL parts (halves, thirds, quarters). The core.
2. **Name the fraction** — "each slice is 1/4"; numerator/denominator via slices.
3. **Fractional toppings** — "half pepperoni" = 1/2 of the slices; "a quarter mushroom".
4. **Equivalent fractions** — 2/4 = 1/2 (cut in 4, cover 2 slices = same as 1/2).
5. **Compare** — 1/2 > 1/3 (bigger slice from fewer cuts).
6. **Add** — 1/4 + 1/4 = 1/2; an order that's 3/4 pepperoni + 1/4 mushroom.
> Demo scope ≈ steps 1–3 (+ a taste of 4). Steps 4–6 = the fuller module.

## The interactive (modality note — NOT Blockly)
Unlike football (Blockly coding), the references are **direct-manipulation games** (slice, drag
toppings). So this is a **new interactive "pizza" stage** the kid PLAYS directly (cut the pizza
into N equal parts, drag fractional toppings, serve), not a program they write. Architecturally
it's a stage component that owns its own interaction + reports `getResult` (order fulfilled
correctly) — it can ignore the Blockly/worker path. This is the "something other than a maze"
direction. **Build it as a reusable stage** (`pizza`), configured per lesson via `stageConfig`
(target slices, required toppings, the fraction concept forced), so the whole Fractions module
reuses it — exactly like MazeStage powers all the maze lessons.

## Tiering (grade-scaled completion, like football's Bronze/Silver/Gold)
- **G4 / core:** halves & quarters — slice into 2 and 4 equal parts, simple fractional toppings.
- **G5 / stretch:** thirds/sixths/eighths, equivalent (2/4 = 1/2), compare, a taste of adding.
- Each tier ends on a satisfying "shift complete / rush survived" beat; the stop point is the
  at-home / demo→paid hook.

## Demo arc (draft — to detail)
Cold open (grand opening) → learn "equal parts / a half" → **first order** (slice in 2) → learn
"quarters" → order (slice in 4 + half pepperoni) → rush round (juice + speed) → learn "name the
fraction" → a tricky order (equivalent hint) → the big review order → "you saved the pizzeria" +
cliffhanger (a whole season of orders / the Fraction Cup).

## Build state
- **Entry point DONE:** `client/src/data/projects/pizza-fractions.json` (grand-opening story
  step) + registered in `index.json`. Loads at `/projects/pizza-fractions`. `validate:lessons` ✓.
- **Next to detail:** the `pizza` interactive stage (slice-into-equal-parts + fractional
  toppings + order/serve + juice); fraction concepts added to the concept registry; the full
  demo step arc; pizza art (pizzeria, pizzas, toppings, customers) via the art pipeline.

## Story & mechanic — LOCKED (2026-07-09)
- **Story-driven, NOT a rote cutter.** Story: **"Nonna's Pizzeria" rescue arc** — Nonna retires
  and hands the kid the apron; rival robot chain **SliceBot 3000** across the street steals the
  town with cold, crooked, *unequal* slices. The kid wins the town back "one fair slice at a
  time." Recurring characters, a villain (SliceBot), a mentor (Nonna), stakes (save the shop),
  climax = a **cook-off at the Town Festival** vs SliceBot.
- **Slicing UX = the CUT-LINE mechanic.** Drag a cut-line across the pizza; it snaps through the
  centre and guides EVEN wedges (1 cut = halves, +1 = fourths…). Fair cut → customer beams;
  uneven → "that's not fair!" — the feedback teaches *equal parts*. N equal parts = the
  denominator; topping some slices = the numerator.
- **Story DRIVES the fraction** — every order is a fair-share reason tied to a character
  ("the Rossi twins share ONE pizza" → halves; "family of 4, half no-mushroom" → fourths + 1/2).
- **AI moment = SliceBot** (reacts/taunts + judges the cook-off); optional AI-generated quirky
  customers for replay.

## The pizzeria as a WORLD OF SCENES (holistic — user-locked 2026-07-09)
The `pizza` stage is a **scene router**: the playable area transforms per activity, each a
distinct interaction that is secretly a fraction. `stageConfig.scene` picks the area + the
challenge; the stage renders it + checks the fraction via `getResult`. ONE reusable stage powers
the whole Fractions module (like MazeStage powers all maze lessons).

| Scene | Interaction | Fraction taught |
|---|---|---|
| 🪟 Counter | greet customer, take the fair-share order | sets the goal + story reason |
| 🍥 Dough | roll/stretch; split dough into N equal balls | equal parts of a whole |
| 🥫 Sauce | swipe to cover a fraction (half spicy/half mild) | coverage / area |
| 🍕 Topping | drag toppings to cover M of N parts | the numerator |
| ✂️ Slicing | drag the CUT-LINE → N equal wedges | the denominator |
| 🔥 Oven | slide in, pull out golden at the right beat | pacing + juice |
| 🍽️ Dining | hand each guest their fair share | distribution + equivalence |
| 🏆 Festival | cook-off vs SliceBot (full pizza, timed) | everything, under pressure |

- **A single order flows THROUGH scenes** (take → dough → sauce → top → slice → bake → serve),
  so one pizza carries the whole fraction (denominator at slicing, numerator at topping,
  equivalence at serving). Early demo steps isolate ONE scene; later steps chain them.
- **Curriculum → interaction:** equal parts→slice/dough · numerator→topping · coverage→sauce ·
  naming→ticket/serve · equivalent→serving (2/6=1/3) · compare→"bigger share?" · add→mixed order.
- Story threads it: Counter = SliceBot's customers defecting; Dining = town falling back in love;
  Festival = the showdown. Shop visibly glows back to life; SliceBot taunts escalate.

## Demo-class STRUCTURE — 7 phases (user template, ~45-60 min) — LOCKED
The lesson follows this inquiry arc; each phase maps to a Pizzeria moment + scene:

| Phase (time) | Pizzeria moment | Student action | Fraction | Scene(s) |
|---|---|---|---|---|
| 1 · Mission Hook (3-5) | Nonna's rescue + SliceBot; "share 1 pizza among 4 fairly?" | predict the split, pick a strategy | intuition | teach/story |
| 2 · Concept Mini-Demo (5-8) | Nonna demos ONE cut → 2 equal halves = 1/2 (visual, no formula) | manipulate one guided example | equal parts / 1/2 | Slicing (guided) |
| 3 · Build Challenge (15-20) | the RUSH — fulfill orders end-to-end | construct/drag/slice/serve | quarters, numerator, serving | Counter→Top→Slice→Dining |
| 4 · Misconception Check (5-8) | SliceBot's CROOKED "fourths" (unequal) | spot + fix the unequal cut, explain why | equal parts = the definition | Slicing (fix-it) |
| 5 · Upgrade Challenge (8-12) | 2nd constraint: bigger crowd / equivalence (sixths served as thirds) / timed cook-off | adapt the solution | equivalence / scale / rate | Dining / Festival |
| 6 · Student Showcase (5) | "present your signature pizza to the town" | explain the math choice | reasoning | teach/showcase |
| 7 · Parent Output (2) | Grand Review card + SAVE the pizzeria artifact | save the artifact | visible outcome | teach/celebrate |

Design notes: phase-4 misconception = the classic "4 pieces ≠ fourths unless equal" trap, staged
as SliceBot's crooked pizza. Phase-5 upgrade = equivalence/scale. Phases 1/2/6/7 are teach/story
beats; phases 3/4/5 are the interactive `pizza` scenes.

## Two fraction MODELS (richer than any single reference)
- **Fraction of a WHOLE** → the **Slicing Board** (cut into N equal parts; each is 1/N; area/continuous).
- **Fraction of a COLLECTION/SET** → the **Topping Station** (N topping spots; place M → M/N; discrete).
  This is exactly Cuemath's proven mechanic ("1/2 of 8 spots = 4 mushrooms") — we use it in-world.
Teaching both is a real pedagogical edge (a fraction means part-of-a-whole AND part-of-a-set).

## Competitor bar — Cuemath "Pizza Party" (find fraction of a collection)
- Their game: clean drag-and-drop, order ticket → place the fraction of topping spots, 6 rounds,
  ~5 min, satisfying pop on correct. Polished but minimal — "core mechanics over visual complexity",
  no story, flat art.
- **How we beat it:** (1) BOTH fraction models (whole via slicing + set via toppings), (2) a
  story-driven world (Nonna/SliceBot/characters/scenes/rush/cook-off), (3) cinematic art + juice
  (fal.ai pipeline) vs flat, (4) the 7-phase inquiry vs flat rounds, (5) an AI moment (SliceBot).
  Match their polish + tactile clarity; exceed on story, models, art, and inquiry depth.

## Still open (next detailing round)
1. **Creation vs slicing** — full cooking loop (dough/sauce/bake) for immersion, or keep it
   **slice-and-top** so the math stays front-and-center? (Lean slice-and-top for the demo.)
2. **Art vibe** — bright Pizza-Tower cartoon energy vs cozy real-cooking. (Lean warm-but-punchy.)
3. **Exact demo step list** — lock the ~10-step arc (story beats + cut-line game orders, tiered).
