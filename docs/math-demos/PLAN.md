# Two new math demo worlds — build plan

**Branch:** `agent/math-demos-kg-g2`
**Goal:** two demo classes that wow a parent in 30 minutes, on the pizza formula —
*take a famous game, reverse-engineer it so the game's core action IS the maths.*
**Grades:** Kindergarten/1 and Grade 2. Nonna's Pizzeria stays Grade 3.
**Reuse rule:** each world must have headroom to carry *other* concepts in that
grade's paid classes later, exactly as the pizzeria can carry × and ÷ later.

---

## 0. What we are copying from the Pizzeria (and what we are not)

Read `client/src/lib/blockly/stages/pizzaSim.ts` before writing a line of either
sim. Its opening comment is the house doctrine and both new games obey it:

> **THE FORCING IS BY CONSTRUCTION, not by a checked predicate. The models expose
> ONLY structure-preserving mutators, so a wrong state is UNREPRESENTABLE… the
> forcing lives in the missing API.**

Worked examples from pizza we are directly imitating:
- `placeRow()` exists, `placeCell()` **does not** → unequal rows cannot be built.
- `dealRound()` gives +1 to **every** plate at once → the quotient is *discovered,
  never typed*.
- `packBox()` removes exactly `perGroup` → a partial box cannot exist.

**Copy from pizza's pedagogy** (this is why the lesson works, not just the game):
1. **Prove-it baseline** — step 1 ends with an MCQ on the core misconception, is
   retested in the final check, and is explicitly called back in the celebration.
2. **Every wrong option names its misconception** in the feedback. No "try again".
3. **Word problem → child derives the number → board verifies it.** The story does
   the thinking; the stage confirms it. Never the reverse.
4. **Dual representation** on concept beats — the object *and* a number line.
5. `teacherNote` on every beat, tagged with the phase.
6. Roughly 6 teach steps to 5 interactive steps; ~40 min (30 for KG/1).

**Do NOT copy from pizza:**
- Its lack of `conceptIds` (both new lessons need real math concepts — see §3).
- Its missing playtest harness (`scripts/pizza-playtest.mjs` is referenced by the
  sim header and **does not exist**). Both new sims ship with one.
- Its 3-stars-unconditionally win (pizza never passes through the forcing layer).
- Its eight-scene sprawl. Each new world ships **3 scenes**, with a 4th designed
  but unbuilt as documented headroom.

---

## 1. MERGE ORCHARD — Kindergarten / Grade 1

### The game it comes from
**Suika / the Watermelon Game** — the merge mechanic that is everywhere right now.
Two things touch, they fuse into something better. Every child already understands
it without instruction, which is the whole reason to borrow it.

### The reverse-engineering
In Suika, two *identical* fruits merge. Here, **two fruits merge only if they make
ten.** A 3 and a 7 fuse into one golden Ten-Melon. A 3 and a 4 bounce apart.

That single rule change turns a viral toy into the make-ten strategy — the
central Grade 1 fluency target (1.OA.C.6), and the thing children otherwise
avoid by counting on their fingers.

### World & story
**Nonno's orchard, up the hill behind the pizzeria.** (Same universe, new place —
Nonna's brother grows the tomatoes.) A storm knocked the fruit down. Loose fruit
rots; fruit packed into **crates of ten** keeps until market day. The child's job
is to save the harvest before sundown.

The stakes give "make ten" a reason: *ten is what a crate holds.*

### Maths delivered
| Scene | The action | Standard |
|---|---|---|
| `pick` | Count exactly N fruits into a basket, one tap per fruit | K.CC.B.5 count out a set · K.CC.B.4b the last number is how many |
| `pair` | Tap two fruits; they fuse **only if they sum to the crate size** | 1.OA.C.6 make ten · K.OA.A.3 decompose |
| `bond` | A crate is short; find the fruit that completes it | 1.OA.D.8 the **missing addend** — the hardest of the three |
| *(headroom)* `compare` | Two baskets, which has more | K.CC.C.6 — designed, not built |

Crate size is config: **5 for Kindergarten, 10 for Grade 1.** Same game, two grades.

### Forcing by construction — the missing API
`mergeSim` exposes:
- `pick(i)` — move one fruit to the basket. Caps at the target.
- `tryFuse(i, j)` — **succeeds only if `fruits[i] + fruits[j] === crate`.** On a
  miss it returns false and the fruits visibly bounce apart.
- `fillGap(i)` — `bond` mode: place a fruit into the crate's gap; only the exact
  complement is accepted.

**What is missing on purpose:** there is no `setCrate()`, no `addOne()`, no way to
type a number, and no way to force a fuse. A crate that is not exactly ten
**cannot be brought into existence** — the only constructor is a valid bond. A
child can therefore never "get it wrong and be told"; they simply can't build the
wrong thing, which is the emotional difference between a game and a test.

### Lesson arc (10 steps, ~30 min — shorter, they are five)
1. **story** The storm — the orchard is down, market is tomorrow. *Prove-it MCQ:* "This crate holds 10 and has 6 in it. How many more?"
2. **pick** Fill a basket with 5 fruit. Count aloud.
3. **concept** *The last number is how many.* Dual representation: basket + number line.
4. **pick** Fill a basket with 8. Bigger set, same rule.
5. **concept** *Crates hold ten.* Introduce fusing: 6 and 4 make a crate. Show the bond as a picture and on the line.
6. **pair** Three easy bonds: 5+5, 9+1, 6+4.
7. **story** Word problem: Nonno has 7 in the crate. How many more? Child derives 3 *before* touching the board.
8. **bond** The missing-addend board — four short crates to complete.
9. **checkpoint** Four MCQs, including the step-1 prove-it retest.
10. **celebrate** Market day. Callback: "you said 4, and now you know why."

### Headroom for paid Grade 1 classes
Same world, config only: doubles (5+5, 6+6), teen numbers (a full crate **and**
loose fruit = 13), adding three numbers, and later skip-counting crates by ten.
The `compare` scene adds more/fewer. **None of that needs new engine code.**

### Art brief
Warm late-afternoon orchard on a hill, wooden crates, the pizzeria roof visible
below. Fruit is *stylised, not photographic* — the research is explicit that
objects children already know as toys hurt learning, while unfamiliar-but-appealing
objects do not. Ten-Melon is a golden fruit with a visible **ten-frame pattern in
its skin**, so the crate structure is legible before any number is read.

---

## 2. TEN TOWER — Grade 2

### The game it comes from
**Tetris.** The most famous video game ever made, and its central rule is already
the maths: **fill ten across and the row collapses into one.**

### The reverse-engineering
In Tetris a full row vanishes and scores points. Here, **a full row of ten
collapses into a single ten-bar that slides into the tens column.** Ten ones
*become* one ten, on screen, as the win condition.

That is **unitizing** — the exact concept 47% of Grade 2 children fail (Ross 1986)
and the National Math Advisory Panel's Critical Foundation #1. It is also the one
thing physical base-ten blocks cannot enforce: with wooden blocks a child can
always count by ones, and their teacher usually cannot tell. Here they cannot.

### World & story
**The Tower Crew.** The city is building upward and the child runs the supply
hoist. Bricks arrive loose. The hoist only lifts **bundles of ten** — loose bricks
are too slow, and the tower has to reach the top before the whistle.

The story reason for bundling is the maths reason for place value.

### Maths delivered
| Scene | The action | Standard |
|---|---|---|
| `bundle` | Drop loose bricks into a ten-wide shelf; at ten it snaps into a rod | 2.NBT.A.1 ten ones = a "ten" |
| `build` | Build a target number (e.g. 47) as rods and loose bricks | 2.NBT.A.3 place value · A.1a |
| `regroup` | Add two numbers; when ones hit ten you **must trade** | 2.NBT.B.5 · B.7 — the bottleneck |
| *(headroom)* `unbuild` | Subtraction: break a rod to get ten ones | 2.NBT.B.7 borrowing — designed, not built |

### Forcing by construction — the missing API
`towerSim` exposes:
- `dropOne()` — add one brick to the ones shelf.
- `bundle()` — **only legal when the ones shelf holds exactly 10.** Converts to one rod.
- `placeRod()` — add a ten directly.

**The critical missing piece: the ones shelf has exactly ten slots.** An eleventh
brick has nowhere to go — `dropOne()` refuses when full. So "13 in the ones place"
is not a wrong answer to be marked; **it is a physical impossibility.** To keep
going the child must bundle. That is carrying, discovered rather than taught as a
rule about moving a little 1.

There is no `setDigit()`, no keyboard entry, and no way to make a rod from
anything except exactly ten bricks.

### Lesson arc (11 steps, ~40 min)
1. **story** The whistle and the hoist. *Prove-it MCQ:* "What does the 4 in 47 mean?" (distractor: "four") — the Ross place-value probe.
2. **bundle** Ten loose bricks → one rod. The first collapse, and it should feel great.
3. **concept** *A rod is not ten things any more. It is one ten.* Rod beside ten bricks beside the numeral.
4. **build** Build 34. Three rods, four bricks.
5. **build** Build 60. Six rods, **zero** bricks — the zero-as-placeholder case.
6. **story** Word problem: 28 bricks arrive, then 15 more. Child predicts the trade *before* the board.
7. **regroup** 28 + 15. The ones shelf fills at ten and forces the bundle.
8. **regroup** 47 + 26. Bigger, same move.
9. **create** Build the tower's showpiece floor to a stated total.
10. **checkpoint** Five MCQs including the prove-it retest and one "what does this digit mean".
11. **celebrate** The tower tops out. Callback to step 1.

### Headroom for paid Grade 2 classes
Config-only: comparing numbers (two towers side by side), counting to 1000 (a
tenth rod bundles into a flat), skip counting, and money as a place-value skin.
The `unbuild` scene adds subtraction with borrowing — the natural lesson 2.

### Art brief
A bright construction site at golden hour, hoist and scaffold, a crew of small
robots. Bricks are plain and identical — deliberately *not* characters, so nothing
competes with the quantity. The rod must read unmistakably as **ten bricks fused**,
with the seams still visible: the child must see the ten inside the one.

---

## 3. Shared prerequisites (both worlds need these)

1. **A math concept strand.** `client/src/data/concepts/registry.json` holds 218
   concepts across `python | gen-ai | design | engineering` — **all programming.**
   Without a `maths` category, both lessons are invisible to the Concepts page and
   to progress tracking, exactly as `pizza-fractions` is today. Add ~10 concepts:
   counting, cardinality, one-to-one, number bond, make-ten, missing addend, place
   value, unitising, regrouping, equal groups.
2. **Lift the one-math-world gate.** The workspace hardcodes
   `lesson.stage === "pizza"` in three places, and `SproutSidebar` picks scenery by
   **substring-matching task ids** (`twins`, `family`, `birthday`…). A second math
   world cannot render until that is config, not string matching.
3. **A playtest harness each** — `scripts/merge-playtest.mjs` and
   `scripts/tower-playtest.mjs`, mirroring the shootout/maze harnesses, proving
   every level is solvable and every forcing rule holds. Pizza never got one.

## 4. Build order

1. Concept strand + gate lift (shared prerequisites).
2. `mergeSim.ts` + harness → `TowerSim.ts` + harness. **Pure logic first, proven headless before any pixel.**
3. `MergeOrchardStage.tsx`, then `TenTowerStage.tsx` (~350-550 LOC each, sized on Turtle 351 / Sky 311 / Sink 339 — pizza's 2,608 was eight scenes).
4. Lesson JSON for each, then art.
5. Register, validate, walk both end to end in the browser.

## 5. Honest risks

- **Merge Orchard's `bond` scene is the hardest step for a five-year-old.** If
  playtesting shows it stalls, it becomes the stretch step and `pair` closes the
  lesson.
- **Ten Tower must not become a reflex game.** No falling timer, no speed. The
  bricks wait. Tetris supplies the *collapse*, not the pressure — pressure would
  crowd out the thinking, which is exactly the trap ST Math's designers warn about.
- **Both need the crate/shelf size visible at all times**, or the ten-structure
  becomes a rule to memorise rather than a thing to see.
