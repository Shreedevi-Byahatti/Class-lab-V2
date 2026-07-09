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

## Open questions (for the next detailing round)
1. **Slicing UX** — how does a kid cut into equal parts? (tap-to-add-a-cut that auto-spaces
   equal wedges · drag a knife across · pick "cut into N" then it slices) — pick the most
   satisfying + most clearly "equal parts".
2. **How much creation vs slicing** — full cooking loop (dough/sauce/bake) for immersion, or
   keep it slice-and-top so the math stays front-and-center?
3. **AI moment** — AI generates the customer + their order? AI "head chef" praises/corrects the
   slice? AI lets the kid invent a pizza and names its fractions?
4. **Art direction** — bright cartoon pizzeria (Pizza-Tower-ish energy) vs cozy real-cooking look.
