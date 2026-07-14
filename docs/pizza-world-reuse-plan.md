# Plan — Scaling Nonna's Pizzeria across math topics (reuse demos)

**Status:** DRAFT recommendation — awaiting the user's pick before build. Local-only.
**Goal:** prove the story-first gamified world scales across topics by reusing the
**Nonna's Pizzeria** assets/world/layout (today only Fractions) on a *different* G3–4
math topic. Minimal new art, same world, new math — and a *genuine model*, not a skin.
**Basis:** a 6-agent workflow (map the pizza world → rank all G3–4 topics → design the
top 3 → synthesize), grounded at file:line.

---

## Key grounding fact (shapes everything)

The pizza world is **codeless direct-manipulation** — NO Blockly, NO toolbox (`NOOP`
handlers, `PizzaStage.tsx:105-114`). It's a **scene router** with 5 interactive
mini-games (`AssembleScene`, `SlicingScene`, `ServeScene`, `CompareScene`,
`CapstoneScene`) + 1 ambient world, all mounted under `stageType:"pizza"`. So "reuse the
pizza world" = **add new scenes to the router + new stageConfig fields**, not new blocks.
Forcing lives in each scene's **win predicate** (invisible to the JSON reviewer), so every
new demo needs a **headless forcing assertion** — the same discipline mazes use.

---

## The decision

**Build two demos, in order:**

1. **FLAGSHIP — Multiplication & Division** ("Nonna's Pizza Trays"). Build first.
2. **BREADTH — Money** ("Nonna's Register"), extensible to G4 Decimals. Second headline.

Then, cheaply, a **phase-3 follow-on** (not a headline): **Area & Perimeter** ("Festival
Trays") — reuses the flagship's grid engine almost wholesale.

**If only ONE is built → Multiplication & Division.** It re-purposes the *exact objects*
fractions used (toppings, slices, fair-share) to do a *different core operation*, so a
stakeholder sees the **same pizza doing multiplication where it did fractions** — the
cleanest possible "same world, new math" proof. Arrays are the textbook array model; both
division meanings (fair-share + measurement) are native to a pizzeria. It also builds the
rectangular-grid scene primitive that every later demo reuses, de-risking the whole track.

**Why Money, not Area, as the second headline:** Mult&Div and Area are *both* rows×cols
models — shipping them as the only two demos proves "we can do rectangles," not "the world
scales across topics." The second headline must be a **different math family**. Money is
transactions (not tiling), is the most authentic pizzeria setting (a pizzeria *is* a
shop), and opens the G4-decimals path. Area is better as a cheap phase-3 add-on precisely
*because* it's the flagship's sibling.

| Topic | Genuine model | Reuse / new art | Showcase impact | Build cost | Verdict |
|---|---|---|---|---|---|
| **Multiplication & Division** | Very strong (=fractions-grade) | ~90% reuse; 5 slides, 0 sprites | Highest | Moderate (the forcing IS the build) | **Flagship** |
| **Money → Decimals** | Genuine as *context* (coins carry the number) | ~5 slides; coins coded | High (max topical distance) | Moderate (+ feasibility refinement) | **2nd headline** |
| **Area & Perimeter** | Very strong (tiling *is* area) | ~6 slides; coded SVG | Good but array-adjacent | Low (near-clone of flagship) | **Phase-3 follow-on** |

---

## DEMO 1 — Multiplication & Division ("Nonna's Pizza Trays") · flagship

- **Story:** Same shop, same SliceBot rivalry. Nonna's secret shifts from "fair every
  time" to **"equal rows, equal boxes — never count one by one,"** motivated by *bulk*
  orders. SliceBot is the misconception villain ("5 boxes of 2 beats 2 boxes of 5",
  shorted shares).
- **14-task arc** (mirrors `pizza-fractions.json` rhythm): 2 story → teach (equal groups +
  arrays) → practice **array** (rows×cols) + **groups/build** → SliceBot **compare**
  (commutativity) → checkpoint MCQ → array (bigger) → **debug** (equalize SliceBot's boxes)
  → guided **share** (partition division) → practice **group** (measurement division) →
  **create** capstone (fact family on one tray) → checkpoint (fact-family recall) →
  celebrate/report card. Name task ids with `twins/family/rush/birthday/slicebot`
  substrings so `railCustomerFor` wires the existing cast for free.
- **Reused as-is:** `stageType:"pizza"` (so `registry.tsx` untouched), the scene-router/win
  contract, `StageShell`, `KitchenBackdrop`, `DotCounter`, `Confetti`, `CuttingBoard`,
  `ToppingIcon`, SFX; `CompareScene` verbatim (step 6); `CapstoneScene` (step 12).
- **Minimal new build:** ONE new scene family in the 3 named places (`PizzaSceneConfig`
  union, router switch, zod `PizzaConfig` enum+refinements): an **`array`** scene
  (rectangular tray, row-atomic placement) + a **`groups`** scene (modes `build|fix|share|group`).
  New fields `rows, cols, groups, perGroup, total, mode` + refinements (`rows*cols ≤ 30`,
  `total % groups === 0` for share, `total % perGroup === 0` for group). New coded
  `lib/arrays/ArrayDiagrams.tsx` wired into `ConceptBeats`; a "3 × 4 = 12" fact chip; small
  `SproutSidebar` rail/chalk cases. **No new blocks/toolbox/worker.**
- **New art:** 5 story slides only (`nonna-rows`, `slicebot-unequal`, `tray-array`,
  `party-share`, `chart-test`) via existing `STYLE_PIZZA/NONNA/SLICEBOT`. Tray/grid drawn
  in code — **0 new sprites, 0 backdrops.**
- **Forcing (the crux):** placement is **row-atomic** (a tap adds a whole row of `cols`), so
  unequal rows and one-by-one counting are *physically impossible*; a "3 rows of 4" order
  rejects a 6×2 even at equal total. Groups confirm only when every box holds exactly
  `perGroup`; share/group win only when all items are dealt AND every box is equal. **Do NOT
  ship a "place anywhere, count===target" version** — it passes review but secretly teaches
  counting, not multiplication.
- **Phases:** (0) scaffold `pizza-arrays.json` + `index.json`, stub enum/router/schema →
  (1) `array`+`groups` scenes with row-atomic/equal-groups win predicates + refinements →
  (2) `ArrayDiagrams` + ConceptBeats + rail/chalk → (3) 5 slides → (4) author 14 tasks;
  `validate:lessons`/`typecheck`/`build` + **a headless assertion that unequal configs
  cannot win**.

---

## DEMO 2 — Money ("Nonna's Register") · breadth → G4 Decimals

- **Story:** Same counter/cast. Nonna's other secret: **"honest change, every time."** The
  register jams during lunch rush; **you become the cashier.** SliceBot short-changes people
  ("5 coins beats 2 coins") — same villain, new error.
- **14-task arc:** 2 story → teach (coins & values) → **register/bill** (total = add prices)
  → **register/pay** (compose a value in coins) → SliceBot **compare** (count vs value) →
  checkpoint → **register/change** (make change = subtraction) → practice pay → **debug**
  (fix SliceBot's wrong change) → guided change (party bill) → **create** capstone
  (`bill`→`change` chained via the existing `sequence` field) → checkpoint (decimals bridge:
  $2.50 = 2 dollars + 5 dimes) → celebrate. Reuse `twins/family/picky/rush/party/critic`.
- **Reused:** ONE new **`register`** scene that *generalizes* the existing engine —
  `AssembleScene`/`CapstoneScene` already "add items to a computed target, confirm on exact
  match, reject overshoot." The only new math: palette items have **values** (coins) → win =
  **sum of values === target**. Reuse `StageShell`, supply grid, `DotCounter`, `Confetti`,
  `AmbientScene`, and `CompareScene` (its "more ≠ bigger" logic *is* the count-vs-value
  misconception). New fields: `registerMode (bill|pay|change)`, `price`, `paid`, `billItems`,
  `coinSet`, `tillLimits`.
- **New build:** coded `CoinIcon` set + `PriceChip` + `lib/money/MoneyDiagrams.tsx` into
  ConceptBeats; rail/chalk cases. **No new stageType/blocks/toolbox/worker.**
- **New art:** ~5 story slides; coins/bills coded. **0 new world art, 0 sprites.**
- **Forcing:** exact-value gate (`runningTotal === target`); **finite `tillLimits`** so a kid
  can't spam one denomination to brute-force; **derived change target** (`paid − bill`, never
  shown) forces real subtraction; misconception uses the un-gameable `CompareScene`. Honest
  caveat: "count coins to a price" is weaker forcing than "make the slices equal" — tune till
  limits tight so random tapping overshoots.
- **MANDATORY mitigation:** a zod `.refine` proving **feasibility** — the target must be
  composable from `coinSet` within `tillLimits`, and `change` mode must assert `paid > bill`.
  Without it, `validate:lessons` passes a config that **soft-locks a live kid** mid-lesson
  while looking green in CI. (The money analogue of the "slices must be even" footgun.)

---

## Phase-3 follow-on — Area & Perimeter ("Festival Trays")

Genuine (unit-square tiling *is* area; the crust ribbon *is* perimeter; same-area/
different-perimeter modeled perfectly) and the **cheapest** next demo (tiling ≈ the flagship
grid). Not a headline (array-adjacent → poor breadth proof). Real new piece: **perimeter
edge-slot geometry** — tappable slots must be exactly the `2·(r+c)` boundary *edges*, never a
"ring of border cells" (that silently teaches the border's *area*); gate behind a headless
"tappable slots == boundary edges" assertion. Story seam: round pizzas → rectangular *pizza
al taglio* sheet trays (the top-down `table.png` is shape-neutral).

---

## Do NOT build (forced skins / wrong tool)

- **Place Value / G4 rounding** — only "works" by imposing arbitrary "always exactly 10";
  base-10 blocks model this honestly, pizzas don't. Weakest fit.
- **Geometry (shape-naming)** — cosmetic; the one genuine bit (slice angle = 360/n) is the
  fractions slicing action relabeled in degrees.
- **Data / graphs** — pizza is a decorative counting icon bolted onto a generic chart widget.
- **Addition/Subtraction alone** & **Unit conversion** — generic counting / a recipe backdrop
  with no pizza-specific structure. Absorb add/subtract into Money & Multiplication word
  problems; skip conversion.
- **Algebraic thinking** — the genuine bits *are* the multiplication demo in disguise; ship as
  bonus levels, not standalone.

## Adjacent (fold in later, not standalone)

- **Decimals** — nearly free (tenths of a 10-cell tray) but fractions-*adjacent*; chain after
  Fractions and after Money ($6.50), not a breadth flagship.
- **Factors & Multiples** — genuine rectangle model but an array cousin; a bonus level inside
  the Multiplication project.
- **Elapsed Time** — only the bake *interval* is genuine (the oven loop already exists); scope
  narrowly to "the oven schedule," not clock-reading.

---

## Cross-cutting engineering note

All three genuine demos reuse the **same rectangular-grid scene primitive** (`count===target`
with *structural* win predicates). Build it once in the flagship, generalize deliberately, and
demos 2–3 inherit most of their mechanic. Every demo's genuineness lives in **win predicates
the JSON reviewer can't see** → every PR carries a **headless forcing assertion** before merge.

## Files a builder touches

`client/src/data/projects/{pizza-arrays,nonnas-register}.json` + `index.json`;
`client/src/lib/blockly/stages/PizzaStage.tsx` (scene enum, router switch, new scenes, footer
chip); `client/src/data/projects/schema.ts` (`PizzaConfig` fields + refinements, recipe-diagram
union); new `client/src/lib/{arrays,money}/*Diagrams.tsx` → `ConceptBeats.tsx`;
`client/src/components/workspace/SproutSidebar.tsx` (rail cast / chalk); `api/_scripts/gen-tiny-art.mjs`
(~5 new slides per demo, reusing existing style constants).
</content>
