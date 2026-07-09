# Nonna's Pizzeria — End-to-End Production Plan (G3–4 Intro to Fractions)
### Companion to LESSON-DESIGN.md · everything to build: steps, quizzes, content design, layout, art

> Pedagogy + story + the locked decisions live in **LESSON-DESIGN.md**. This doc is the **production blueprint** —
> the step-by-step lesson with all three step types, the quizzes, the "Nonna's Recipe Cards" content-design
> system, the layout per type, and the full art manifest. Build only after this is signed off.

---

## 1. The three step types (the building blocks)

| Type | `stageType` | CENTER (big board) | RIGHT rail |
|---|---|---|---|
| **Teach** — story **and/or** concept | `teach` | `ConceptBeats`: a **story beat** (cinematic AI image + Nonna's voice/caption) *and/or* a **concept beat** = a **Nonna's Recipe Card** (themed explainer + a **crisp coded fraction diagram**) | zoomed story scene (Nonna at the counter) |
| **Puzzle / activity** — hands-on | `pizza` | the game board (slice / top / compare / fix-it / serve) + the **fraction bar** + dashboard + station tracker | reacting scene (customers, SliceBot) |
| **Quiz** — check (≠ puzzle) | `teach` w/ question beats (or a `quiz`) | a **recipe-card quiz**: question + tappable options + **per-answer teaching feedback** + progress dots (3 or 5) | light "Nonna's waiting" scene |

**Rules:** a Teach step may combine a story beat + a concept card. A **Quiz is its own step** (not mixed into a
puzzle). A Puzzle is the hands-on game. The **fraction bar** and the **fraction-diagram kit** are the SAME
components across all three types (one visual language).

---

## 2. The full lesson map (~14 steps, quizzes woven in)

Quiz pattern: **3-Q mid-quiz** after the first learning block; **5-Q end-quiz** before the celebration.

| # | Type | Title | Story beat | Concept / activity / quiz | Skill (std) |
|---|---|---|---|---|---|
| 1 | Teach | The apron | Nonna hands over the shop; Rossi twins want a fair share | concept: *fair = **equal** parts* (light) | equal parts |
| 2 | Teach | Nonna's secret ½ | Nonna makes one cut → two equal halves | **Recipe Card:** unit fraction **½** (pizza + word + ½ + bar) | 1/b (3.NF.1) |
| 3 | Puzzle | Serve the twins | — | **Slice** the whole into 2 equal parts | partition |
| 4 | Teach | One fourth | the Chen family of 4 | **Recipe Card:** **¼** | 1/b |
| 5 | Puzzle | Fair fourths | — | **Slice** into 4 equal parts | partition |
| 6 | Teach | SliceBot's lie | SliceBot: "1/8 beats 1/4 — 8>4!" | **Recipe Card:** more cuts → **smaller** pieces | compare setup |
| 7 | Puzzle | Which is bigger? | — | **Compare** ¼ vs 1/8 on the bar | compare (3.NF.3d) |
| 8 | **Quiz** | Nonna's quick check | — | **MID-QUIZ (3 Q):** equal parts · name 1/b · compare | — |
| 9 | Teach + Puzzle | Extra cheese | "3 of the 4 slices!" | concept **3/4 = three ¼'s** + mark 3 of 4 | a/b (3.NF.1) |
| 10 | Teach + Puzzle | Half pepperoni | picky brother | concept **fraction of a set** + **Toppings** (½ of 8 = 4) | set (informal) |
| 11 | Puzzle | The crooked fourths | SliceBot's unequal "fourths" | **SliceBot fix-it:** spot + re-cut fair | equal parts |
| 12 | Puzzle | Lunch rush! | the shop is packed | 3–4 fast mixed orders | mixed reps |
| 13 | Teach + Puzzle | The birthday trick | "cut 4, cover 2 = a half!" | concept + **2/4 = 1/2** (same length on bar) | equivalence (3.NF.3a) |
| 14 | Puzzle | The Festival Cook-Off | SliceBot's last stand | **chained full order** (top → slice → serve) | everything |
| 15 | **Quiz** | The Fraction Cup test | — | **END-QUIZ (5 Q):** the whole ladder | — |
| 16 | Teach | Town comes home | town saved; signature pizza; cliffhanger | **name it 3 ways** + parent card | consolidation |

*(16 rows; "Teach+Puzzle" rows are two beats in one step — a concept card then "Let's try!". Trim to ~12–14 if
we want it tighter; the two quizzes + cook-off + fix-it are the must-keeps.)*

---

## 3. The quizzes (real questions + teaching feedback)

**MID-QUIZ (step 8, 3 Q)** — checks the first block (equal parts · unit fraction · compare):
1. **Equal parts.** "Which pizza is cut into **fair** (equal) parts?" *(3 pictures: equal-4 ✓, unequal ✗, equal-2 ✓)* → the equal ones. *Miss → "Fair means EQUAL — every piece the same size."*
2. **Name 1/b.** "This pizza is cut into **4 equal** parts. What is **one** part?" → **1/4** *(distractors: 4, 1/2, 4/1)*. *Pick "4" → "That's how many pieces — one piece is **1/4** (one fourth)."*
3. **Compare.** "Which is **bigger**, **1/4** or **1/8**?" → **1/4**. *Pick 1/8 → "More cuts = smaller pieces. Look at the bar: **1/4** is longer."*

**END-QUIZ (step 15, 5 Q)** — the whole ladder:
1. **Equal-parts definition.** "SliceBot cut 4 pieces, all different sizes. Are they **fourths**?" → **No**. *"Fourths must be **equal** parts."*
2. **Unit fraction.** "A pizza is cut into **3 equal** parts. Each part is ___" → **1/3**.
3. **Non-unit a/b.** "You ate **3 of the 4** equal slices. How much did you eat?" → **3/4**. *"3 of the 4 fourths = **3/4**."*
4. **Fraction of a set.** "There are **8** mushrooms. **Half** go on the pizza. How many?" → **4**. *"Half of 8: split 8 into 2, take 1 group = **4**."*
5. **Equivalence.** "Which is the **same amount** as **1/2**?" → **2/4** *(distractors 1/4, 2/3, 3/4)*. *"2 of 4 equal parts = the same as **1/2** — same length on the bar."*

All options carry Shute-style feedback (name the specific error, point back to the bar, re-try before reveal).

---

## 4. Content-design system — "Nonna's Recipe Cards"

The **constant theme** for every theory/quiz surface. Warm, personal, on-brand with the kitchen; the math is
always **crisp and coded** (never AI).

**Palette (tokens):** cream paper `#fff7e6` / `#fdf4dd`; warm ink `#3a2417`; crust `#7a3b12`/`#c9772f`;
tomato `#c0392b`; basil `#3e7a3a`; accent amber `#ea7a2a`; success `#16a34a`.

**Recipe-card anatomy (concept beat):**
- a torn/rounded **cream card** with a soft shadow + a thin **red-white checkered** strip and a small tomato/
  slice motif; eyebrow **"Nonna's Secret #N"**; a warm **heading** (the concept name, e.g. "One Half").
- the **crisp coded diagram** (below), then **2–3 "recipe-step" bullets**, and the **triple co-present**:
  the **pizza** (area) · the **word** ("one half") · the **symbol** (½) · the **fraction bar** — all lit together.

**Concept-diagram kit — CODED SVG, accurate, shared everywhere (puzzle/quiz/concept):**
- `EqualPartsPizza(n, shaded?)` — a pizza in exactly `n` equal wedges, optional shaded/labeled.
- `FractionBar(n, m)` — a 0→1 bar in `n` equal segments, `m` shaded, labeled `m/n` (this is the number-line/
  linear model; the highest-leverage rep).
- `CompareRow(a, b)` — two bars (and/or pizzas) side by side for "which is bigger".
- All use the same colors/stroke so the child sees ONE representation system across the whole class.

**Quiz card:** the same recipe-card frame; the question at top; options as tappable recipe-card buttons;
correct → green stamp + "Nonna's proud"; wrong → the diagnostic feedback + re-try; a row of **progress dots**
(3 or 5); a light rail scene.

---

## 5. Layout per type (center + rail)

- **Teach:** CENTER = a beat sequence — story beats (full cinematic image + caption) and concept beats
  (the recipe card). Board size stays the standard LabConcepts size. RAIL = the zoomed story scene (Nonna acts).
- **Puzzle:** CENTER = game board + fraction bar + dashboard (fraction chip · instruction · Confirm) + station
  tracker (built). RAIL = reacting scene (customer/SliceBot). 
- **Quiz:** CENTER = recipe-card quiz (question + options + feedback + progress dots). RAIL = "Nonna's waiting"
  light scene.

---

## 6. Art / image manifest (what to produce, and how)

| Asset | Type | How produced | Status |
|---|---|---|---|
| Story beats: apron-handover, twins, chen-family, slicebot-lie, extra-cheese, picky-brother, crooked-fourths, lunch-rush, birthday, cook-off, town-saved, signature (~12) | cinematic | **AI** (`gen-tiny-art.mjs` STYLE_PIZZA) | some exist; regen/extend |
| Concept diagrams: equal-parts, ½/⅓/¼, fraction bar, ¼-vs-⅛, 3/4, set-of-8, 2/4=1/2 | math diagram | **CODED SVG** (accurate) | to build (the diagram kit) |
| Rail sprites: Nonna, Chef-Kid (4-dir), SliceBot, townsfolk (+ reactions: Nonna cut/top, SliceBot smug/glitch, customer cheer) | game sprite | AI green-screen → keyed sheets (`pizzasheet`) | Chef-Kid/Nonna/SliceBot/town done; add reactions |
| Theme/UI: recipe-card frame, checkered motif, station icons, badges, confetti | UI | **CODED** (CSS/SVG) | to build |
| Fraction chip, dashboard, station tracker, kitchen backdrop | UI | CODED | **done** |

**Principle:** AI = story/emotion; CODE = every math diagram + UI. Keeps fractions exact and the theme tight.

---

## 7. Build order (production sequence)

1. **Content-design foundation:** the **Recipe-Card** concept renderer (themed skin, gated to the pizza project)
   + the **fraction-diagram kit** (`EqualPartsPizza`, `FractionBar`, `CompareRow`) as shared components.
2. **Fraction bar / number line** wired into the Slice + Compare puzzles (co-present).
3. **New stations:** Compare ("which is bigger"), SliceBot fix-it (spot + re-cut), Serve/distribute.
4. **Re-sequence `pizza-fractions.json`** to the §2 map — write ALL copy, concept cards, and the two quizzes
   (§3), recast the story to the "fill every order right" + SliceBot-as-misconception spine.
5. **Sequence engine + shared PizzaModel** → the **cook-off** chained order (top → slice → serve) + rail reactions.
6. **Art:** generate/extend the ~12 story images; add the few sprite reactions; wire the coded diagrams.
7. **Register fraction concepts** (a `math` category → 3.NF) so outcomes link to standards.
8. Gates each step: `typecheck` + `build` + `validate:lessons`; screenshot review at 1, 4, 5. Commit LOCAL.

---

## 8. Technical mapping (how it lands in code)

- **Teach/concept** → `ConceptBeats` beats; add a `diagram: "<id>"` beat field that renders a coded diagram, and
  a **recipe-card skin** for `ExplainerSlide` gated to the pizza project (don't restyle other projects).
- **Quiz** → beats with `options[]` (existing MCQ path) in dedicated quiz steps, skinned as recipe cards;
  per-option `feedback`.
- **Puzzle** → the `pizza` stage (built); new scenes (`compare`, `fixit`, `serve`) + the sequence engine for
  the cook-off.
- **Fraction diagram kit + fraction bar** → new shared SVG components reused by concept, quiz, and puzzle.
- **Story scene reactivity** → `pizzaScene` per-step focus + reaction channel.

Files: `PizzaStage.tsx` (+ new scenes, fraction bar), new `FractionDiagrams.tsx`, `ConceptBeats.tsx`
(diagram field + recipe-card skin), `pizza-fractions.json` (full rewrite), `pizzaScene.tsx` (reactions),
`gen-tiny-art.mjs` (story images), `concepts/registry.json` (math category).

---

## 9. Image consistency (Nonna + every element looks the same across the whole class)

The risk: Nonna in a cinematic story image vs Nonna as a rail sprite vs Nonna on a recipe card could all look
like different people. Plan to prevent it:

1. **Lock a canonical CHARACTER SHEET** (once, approved up front) for **Nonna, Chef-Kid, SliceBot**: a clean
   reference portrait + the fixed rules — Nonna (silver bun, rosy cheeks, white apron over blue dress, floury
   hands); Chef-Kid (too-big white hat, red-white checkered apron, dark hair); SliceBot (pale-blue boxy body,
   glowing cyan screen-face, pincer arms). The bibles already exist in `gen-tiny-art.mjs:30-33`; we freeze a
   reference image for each.
2. **Reference-conditioned generation.** Every story image is generated with the character's approved
   reference passed as `image_urls` to `nano-banana/edit`, so the face/outfit/colours stay fixed across all
   ~12 story beats (and the sprites already share the bible). Upload the reference to fal storage once.
3. **One palette + one identity across both fidelities.** Cinematic (STYLE_PIZZA) and flat-vector
   (STYLE_SPRITE) differ in *render*, but the character IDENTITY + colours are the same, defined in a short
   **style guide** (this doc's palette + the character sheet).
4. **Coded diagrams are consistent by construction** (shared components, same colours).
5. **A consistency REVIEW pass** (agent): lay all generated images in a grid, flag any Nonna/Chef-Kid/SliceBot
   that drifted (hair, outfit, colour), regenerate the outliers before wiring.

---

## 10. Multi-agent build + multi-lens review (how the work is divided)

**Build (dependency-ordered).** The code is concentrated in a few shared files (`PizzaStage.tsx`,
`pizza-fractions.json`, `ConceptBeats.tsx`), so the *coupled code* is built sequentially (one writer at a time
to avoid conflicts). The **parallelizable** work fans out to agents:
- **Art fan-out** — one agent per story image (generate → key/crop → consistency-check), run in parallel.
- **Review fan-out** — the review panel below runs in parallel (read-only, different lenses).
- Isolated new files (e.g. `FractionDiagrams.tsx`) can be built by a dedicated agent while the main thread
  works elsewhere; anything that would touch the same file is serialized (or uses worktree isolation).

**Review panel — run at every milestone (adversarial, parallel):**
| Lens | Reviews for |
|---|---|
| **Math / pedagogy** | fraction accuracy, standards alignment (3.NF), misconception handling, un-cheatable mechanic |
| **Content / copy** | clarity, warmth, **G3–4 reading level**, on-theme (recipe cards), no blank/weak text |
| **Design / layout** | clean + consistent theme, readable, no clipping, responsive, contrast |
| **Gamification / engagement** | fun, feedback that teaches, juice, flow, agency, "I made it" |
| **Image consistency** | Nonna/Chef-Kid/SliceBot identical across all assets |
| **Kid usability / a11y** | tap targets, reading load, colour contrast |

Each panel returns findings → fix → re-check → proceed. (This is the "review from design, content,
gamification" you asked for, made concrete.)

---

## 11. Progress tracking — you're never blank

- **`BUILD-TRACKER.md`** (living checklist) — milestones M1…M7, each with tasks + status (☐ / ⏳ / ✅) and which
  review lenses passed. I **update + commit it at every milestone**.
- **Milestone reports** — at each milestone I post a short summary in chat + a **screenshot** (for visual
  milestones) + what the review panel found/fixed. You watch the tracker + these posts.
- **Cadence** — a milestone ≈ each build-order step (~7 milestones). Screenshot checkpoints at M1 (recipe card
  + diagrams), M4 (JSON + quizzes), M5 (cook-off).
- Optional: a scheduled check-in loop if you want time-based pings as well as milestone-based.
