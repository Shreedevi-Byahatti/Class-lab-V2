# Plan — "Nonna's Pizza Trays" · G3–4 Multiplication & Division demo

**Status:** BUILD-READY spec. Local-only, branch `agent/math-pizza-demo` (same branch as
`pizza-fractions`). Reuses the pizza world; the only new engine is one scene family.
**Goal:** a second flagship math demo that proves "same pizza world, new math" — the *exact*
objects Fractions used (a pizza, slices, fair-share) now do **multiplication & division** via the
array + equal-groups models, with **structural forcing** (not counting).

Every mechanism below is cited to REAL source (verified this session), not the `docs/pizza-fractions/*.md`
trackers (which may be stale).

---

## Verified refinements (from the 6-agent engine study, folded in)

These override any looser wording later in the doc:

1. **Pure sim = `client/src/lib/blockly/stages/pizzaSim.ts`**, shape-copied from `pitchSim.ts:76-177`
   (config type + value object + readonly `won` + `forcingSatisfied()`). Two factories:
   `createTraySim({rows,cols})` (mutators `placeRow`/`removeRow` **only — NO `placeCell`**; state is a single
   `filledRows` int; `total = filledRows*cols` is always a multiple of `cols`; `orderSatisfied()` =
   `filledRows===rows`) and `createGroupsSim({mode,groups,perGroup,total})` (group-atomic per mode). The
   React scenes import this — win predicates are **not** inline (the pitchSim↔PitchStage discipline).
2. **Headless proof = `scripts/pizza-playtest.mjs`**, mirroring the existing `scripts/football-playtest.mjs`
   (real `.ts` import via Node v24 type-strip; `selfCheck` battery; self-invoke guard). It must assert both
   intended-wins AND **the absence of a cell path** (`typeof sim.placeCell === "undefined"`) + `total % cols === 0`
   after any `placeRow` sequence + `orderSatisfied()` rejects right-total/wrong-shape. **Wire it in:** add
   `"playtest:pizza": "node scripts/pizza-playtest.mjs"` to `package.json` (today only `validate:lessons`
   is scripted; `football-playtest` is unwired → its proof is un-enforced — don't repeat that).
3. **`sequence?: PizzaSceneConfig[]` is declared but NEVER read by the router** — chained multi-station
   steps do **not** work. One task = one scene = one win. (Kills the "sequence of array→share→group" idea.)
4. **Do NOT reuse `CompareScene`/`CapstoneScene` for tasks 6 & 12** — their win logic is reusable but their
   renderers draw **fraction art/labels** (`EqualPartsPizza`/`FractionBar`, `o.label` fraction words). For a
   multiplication demo that reads as wrong. **Resolution:** task 6 (commutativity) = an `array` build of
   `4×3` right after task 5's `3×4`, with the SliceBot "5×2 beats 2×5" misconception in the teach beat + a
   gated MCQ ("same total?"); task 12 (fact-family) = a single `array`/`groups` scene whose completion
   reveals the 4 facts (3×4=12, 4×3=12, 12÷3=4, 12÷4=3) in the readout/chip. No fraction visuals.
5. **`groups` "fix" (debug) ragged start is SCENE-GENERATED** deterministically (pizza has no `starterBlocks`).
   For `{groups:3,perGroup:4,total:12}` start = `[5,4,3]` → the kid moves 1 to reach `[4,4,4]`. Deterministic ⇒ forceable.
6. **Exact zod refines** (after `schema.ts:441`): array `rows*cols<=30`; array `total===undefined || total===rows*cols`;
   groups build `groups*perGroup<=30`; share `total%groups===0`; group `total%perGroup===0`; `scene==="groups"` ⇒ `mode` set.
7. **Scenes insert after `ServeScene` (~`PizzaStage.tsx:1395`)**; router branches at `:152-164`; schema is
   **`.strict()` (`:407`)** — new fields are the **4th lockstep place** (miss it ⇒ `validate:lessons` fails).
8. **Project file = `nonnas-pizza-trays.json`**; **ageBand `"3-4"`**; rail **chalk skipped for v1** (`railChalkFor`
   returns `null` for unknown scenes → blank board, no error).
9. **ConceptBeats coded array-diagram is OPTIONAL v1 polish** — the `recipe`/`DiagramTriple` union is unused
   in every JSON today; prefer story-slide images for teach beats in v1 (add a minimal coded grid only if low-risk).

---

## 0. The load-bearing reuse fact — BlockLab becomes the kitchen (verified)

For **math** lessons the Blockly BlockLab is *replaced* by the direct-manipulation kitchen; for
**coding** lessons BlockLab stays. The switch is a single gate:

- [`ProjectWorkspacePage.tsx:869`](../client/src/pages/ProjectWorkspacePage.tsx#L869) — `const isMathStage = lesson.stage === "pizza";`
- [`:897-898`](../client/src/pages/ProjectWorkspacePage.tsx#L897) — when `isMathStage`, `appLabNode = mathBoardNode` (the `PizzaStage` kitchen) **instead of** `<AppLabPanel/>` (BlockLab).
- [`:874`](../client/src/pages/ProjectWorkspacePage.tsx#L874) — `isMathPuzzle = stageType === "pizza" && !!stageConfig`; a teach/story step shows the "kitchen's quiet" placeholder, a puzzle step mounts the interactive scene.
- [`:970`](../client/src/pages/ProjectWorkspacePage.tsx#L970) — the tab is renamed "🍕 Nonna's Pizza".
- Codeless by construction: [`PizzaStage.tsx:104-114`](../client/src/lib/blockly/stages/PizzaStage.tsx#L104) — all `StageHandlers` are `NOOP` (no worker/RPC; direct manipulation).

**Implication:** by reusing `"stage": "pizza"` (project) + `"stageType": "pizza"` (interactive tasks),
the Trays demo **inherits the codeless kitchen for free** — no BlockLab, exactly like Fractions —
and coding lessons (maze/shootout, `isMathStage` false) are untouched. **No workspace changes needed.**

> **Hardcoding note (future, not this demo):** `isMathStage` is hardcoded to the string `"pizza"`.
> Any future math stage that is NOT `stage:"pizza"` (a hypothetical Money "register" or Area stage
> on a different `stage` value) would fall through to BlockLab. Since our reuse plan keeps all math
> demos on `stage:"pizza"`, this is fine now; generalize to a `codeless`/math-stage set only when a
> non-pizza math stage is introduced. (Aligns with CLAUDE.md's "unwind per-project hardcoding.")

---

## 1. Engine contract we build against (all verified)

- **Scene enum + fields** live in TWO places that must stay in lockstep:
  - Runtime type [`PizzaStage.tsx:27-83`](../client/src/lib/blockly/stages/PizzaStage.tsx#L27) — `PizzaSceneConfig.scene: "ambient"|"slicing"|"topping"|"serving"|"compare"|"capstone"` + per-scene fields; `sequence?: PizzaSceneConfig[]` exists (scenes can chain).
  - Zod [`schema.ts:379-440`](../client/src/data/projects/schema.ts#L379) — `PizzaConfig` enum + `.refine()` guards (e.g. topping `spots % topDenominator === 0`).
- **Router** [`PizzaStage.tsx:118-162`](../client/src/lib/blockly/stages/PizzaStage.tsx#L118) — `const scene = config.scene ?? "ambient"`; a ternary chain mounts each scene; a new scene is a new branch.
- **Win-signal contract** [`PizzaStage.tsx:119-145`](../client/src/lib/blockly/stages/PizzaStage.tsx#L119) — each scene receives `{config, won, onSolved}`; it calls `onSolved()` when its predicate holds; `solve()` flips `wonRef`; `getResult()` returns `"win"` when `wonRef.current`. **The win predicate lives inside the scene — invisible to the JSON reviewer → it needs a headless proof.**
- **Scene component shape** (e.g. [`AssembleScene:1002`](../client/src/lib/blockly/stages/PizzaStage.tsx#L1002)): renders a `<StageShell progress orderText confirmReady={correct && !won} onConfirm={onSolved} readout=...>` wrapping the interactive board.
  - ⚠️ **Anti-pattern to avoid:** `AssembleScene` win is [`count === target`](../client/src/lib/blockly/stages/PizzaStage.tsx#L1021) — free placement + count. The plan's explicit warning: a "place anywhere, count===target" array secretly teaches **counting, not multiplication.** Our scenes are **structural**.
  - ✅ **Structural precedent to mirror:** [`SlicingScene:757`](../client/src/lib/blockly/stages/PizzaStage.tsx#L757) — `equal = pieces.length === target && areas.every(a => |a-ideal| ≤ ideal*0.16)`. Win requires **equal parts**, not just the right count.
- **Concept diagrams** [`ConceptBeats.tsx:558-620`](../client/src/components/concepts/ConceptBeats.tsx#L558) — an explainer beat renders coded diagrams from `model {n,m?,word?}`, `example.steps[{n,shaded,label}]`, `counter {label}`, via [`FractionDiagrams.tsx`](../client/src/lib/fractions/FractionDiagrams.tsx) (`EqualPartsPizza`, `FractionBar`). We add a parallel `array`/`groups` explainer field rendered by a new `ArrayDiagrams.tsx`.
- **Sidebar** [`SproutSidebar.tsx:46-79`](../client/src/components/workspace/SproutSidebar.tsx#L46) — `railCastFor`/`railCustomerFor` auto-wire the customer cast from **task-id substrings**; `railChalkFor` switches on `cfg.scene` → add `array`/`groups` cases.
- **Task template** = [`pizza-fractions.json`](../client/src/data/projects/pizza-fractions.json) (14 tasks). Project keys: `id,title,subtitle,ageBand,estimatedMinutes,stage:"pizza",sidebarMode:"stepFocus",outcomes,tasks[]`. Task keys: `id,title,stepType,stageType,track,estimatedMinutes,instructions,theory{title,body,beats[]}` + `stageConfig{scene,...}` for interactive tasks. Beats: `story|concept|question|recap|celebrate|cliffhanger`.
- **Slides** [`pizza-fractions-slides.ts`](../client/src/data/projects/pizza-fractions-slides.ts) — onboarding; register in the onboarding map.
- **Art** [`gen-tiny-art.mjs`](../api/_scripts/gen-tiny-art.mjs) — `node _scripts/gen-tiny-art.mjs pizza <frameKey>` (from `api/`); reuse `STYLE_PIZZA/NONNA/SLICEBOT/PIZZERIA/CHEF_KID`; prompts are text-free by design.

---

## 2. Story & pedagogy — "Nonna's Pizza Trays"

Same shop, same SliceBot rivalry. Nonna's secret shifts from **"fair every time"** (Fractions) to
**"equal rows, equal boxes — never count one by one."** The motivation is **bulk / catering orders**
(party trays, boxes of pizzas) — a pizzeria's natural home for multiplication & division.

**Villain (SliceBot) misconceptions — genuine G3 errors:**
- Lays out **lopsided trays** (unequal rows) and calls them arrays.
- **Shorts shares** (unequal groups) when sharing.
- Brags "**5 boxes of 2 beats 2 boxes of 5**" (thinks order changes the total → commutativity).

**Concept ladder (one new idea per teach; later apply/spiral):**
1. **Equal groups** — 3 boxes of 4 = 4+4+4 = 12 (repeated addition → ×).
2. **Array** — rows × cols on a tray: 3 rows of 4 = 12.
3. **Commutativity** — 3×4 = 4×3 (SliceBot's brag, disproven).
4. **Division = fair-share (partition)** — 12 slices, 3 friends → 4 each (quotient discovered).
5. **Division = making groups (measurement)** — 12 slices, 4 per box → 3 boxes (count discovered).
6. **Fact family** — 3×4=12, 4×3=12, 12÷3=4, 12÷4=3 on one tray (capstone).

---

## 3. The 14-task arc (mirrors the Fractions PHASE rhythm)

PHASE spine (from Fractions teacherNotes): 1 Hook → 2 Concept demo → 3 Build → 4 Misconception →
5 Upgrade → 6 Capstone → 7 Parent output. Task ids carry cast substrings
(`twins/family/rush/birthday/party/slicebot`) so `railCustomerFor` wires the cast for free.

| # | id | stepType | scene (stageConfig) | teaches |
|---|----|----------|---------------------|---------|
| 1 | `grand-opening-trays` | story | — (teach) | Hook: bulk orders; SliceBot steals catering; new secret = equal rows/boxes |
| 2 | `first-tray-call` (twins) | story + Q | — (teach) | Predict: lay a party order as equal rows |
| 3 | `equal-groups` | teach | — (teach) | Equal groups: 3 boxes of 4 = 12; repeated addition → × (ArrayDiagram) |
| 4 | `tray-for-twins` | practice | `array` rows 2 cols 4 | Build a 2×4 tray (row-atomic); read "2 rows of 4 = 8" |
| 5 | `family-boxes` | practice | `groups` build, groups 3 perGroup 4 | Pack 3 equal boxes of 4 = 12 (box-atomic) |
| 6 | `slicebot-swap` | guided | `groups` compare (commut.) | SliceBot: "5×2 beats 2×5" → prove **same** (commutativity) |
| 7 | `tray-check` | checkpoint | — (teach) | MCQ: equal groups, array, commutativity |
| 8 | `catering-rush` | practice | `array` rows 4 cols 5 | Bigger tray 4×5 = 20 (the rush) |
| 9 | `slicebots-lopsided-boxes` | debug | `groups` fix, groups 3 perGroup 4 | Fix SliceBot's unequal boxes so every box = 4 |
| 10 | `birthday-share` | guided | `groups` share, total 12 groups 3 | Fair-share (partition ÷): 12 among 3 → 4 each (deal-round-atomic) |
| 11 | `pack-the-party-boxes` | practice | `groups` group, total 12 perGroup 4 | Measurement ÷: 12 in boxes of 4 → 3 boxes (box-pack-atomic) |
| 12 | `signature-tray` | create | `array`/`groups` fact-family | Capstone: one tray → 3×4=12, 4×3=12, 12÷3=4, 12÷4=3 |
| 13 | `trays-cup-test` | checkpoint | — (teach) | 5-Q: fact family, both ÷ meanings, commutativity |
| 14 | `town-saved-trays` | celebrate | — (teach) | Report card + cliffhanger (the Trays Cup) |

Interactive (`stage:"pizza"`) steps: 4,5,6,8,9,10,11,12 = 8 playables. Framing: 1,2,3,7,13,14 = 6.
Numbers kept small (products ≤ 20–24) for G3–4 and to fit the tray on-screen (`rows*cols ≤ 30` guard).

---

## 4. Engine build — the ONE new scene family

### 4a. Schema ([schema.ts](../client/src/data/projects/schema.ts) `PizzaConfig`)
- `scene` enum `+= "array", "groups"`.
- New fields: `rows?, cols?` (array); `groups?, perGroup?, total?` (groups); `mode?: "build"|"fix"|"share"|"group"`.
- Refinements (the "unequal soft-lock" footgun guards — mirror the topping/capstone refines):
  - `array`: `rows ≥ 1 && cols ≥ 1 && rows*cols ≤ 30`.
  - `groups` **build/fix**: `groups ≥ 1 && perGroup ≥ 1 && groups*perGroup ≤ 30`.
  - `groups` **share**: `total ≥ 1 && groups ≥ 1 && total % groups === 0` (else a live kid can't finish).
  - `groups` **group**: `total ≥ 1 && perGroup ≥ 1 && total % perGroup === 0`.
  - `scene==="groups"` ⇒ `mode` required.
- Mirror the same fields in the runtime `PizzaSceneConfig` type ([PizzaStage.tsx:27](../client/src/lib/blockly/stages/PizzaStage.tsx#L27)).

### 4b. Pure model — single source of truth + headless-provable
New `client/src/lib/pizza/traysModel.ts` (the shootoutSim analogue): pure, importable, **no React**.
Holds the interaction + win predicate for array & groups. The React scenes call it, and the headless
harness imports the SAME module (so the on-screen board and the proof can never diverge).

```
createArray({rows, cols})   → { addRow(), placed, isSolved() }   // addRow places a full row of `cols`
createGroups({mode, groups, perGroup, total})
    mode build → fillBox(i)          // box-atomic: sets box i to perGroup
    mode fix   → start unequal; move()/even()  // win iff every box === perGroup
    mode share → dealRound()          // deal-round-atomic: +1 to every plate; win iff pile empty
    mode group → packBox()            // box-pack-atomic: take perGroup from pile; win iff pile empty
```
**Forcing invariants the model enforces (no cheat path exists):**
- Array: the only mutator is `addRow` (a whole row of `cols`) → every state has equal rows; caps at `rows`; `isSolved` iff `rows` rows placed. No single-cell op ⇒ unequal rows & one-by-one counting impossible; a `{rows:3,cols:4}` order cannot become 6×2 (row width fixed at `cols`).
- Groups build/fix: `isSolved` iff **every** box `=== perGroup`.
- Share: `dealRound` adds 1 to *every* plate ⇒ plates always equal; `isSolved` iff pile empty (⇒ each = total/groups, discovered).
- Group: `packBox` removes exactly `perGroup` ⇒ boxes always equal; a leftover `< perGroup` is a dead-end that can't win; `isSolved` iff pile empty (⇒ #boxes = total/perGroup, discovered).

### 4c. Scenes ([PizzaStage.tsx](../client/src/lib/blockly/stages/PizzaStage.tsx))
- Add router branches: `scene === "array" ? <ArrayScene…/> : scene === "groups" ? <GroupsScene…/> :`.
- `ArrayScene({config,won,onSolved})` — a `rows×cols` tray frame; tap "＋ add a row of {cols}" (or the next empty row) → `addRow()`; readout builds the fact ("1 row = 4 · 2 rows = 8 · 3 rows = 12"); `confirmReady` when `isSolved()`. Uses `StageShell` like the other scenes; reuses `ToppingIcon`/`CuttingBoard`/SFX.
- `GroupsScene({config,won,onSolved})` — renders `groups` boxes (build/fix) or a pile + plates/boxes (share/group) per `mode`; each action calls the matching model mutator; the quotient/product surfaces in the readout; `confirmReady` when `isSolved()`.
- A **fact chip** ("3 × 4 = 12" / "12 ÷ 3 = 4") in the footer, fed from config (parallels the fraction chip).

### 4d. Commutativity (task 6) — NOT a verbatim `CompareScene`
`CompareScene` is fraction-shaped (`compareA{n,m}` "pick the bigger") and its answer is an inequality —
wrong for commutativity, where the point is **equality**. Design: a `groups`-`compare`-style variant (or
reuse the array scene twice via `sequence`) showing **3 rows of 4** beside **4 rows of 3**; the kid
confirms **same total** (disproving SliceBot's "order changes it"). *Open decision D1 below.*

### 4e. Capstone (task 12) — fact family, not the fraction `CapstoneScene`
`CapstoneScene` is multi-topping-fraction specific. Design: complete ONE tray (array build) and reveal/
confirm the **fact family** (3×4=12, 4×3=12, 12÷3=4, 12÷4=3) via the fact chips; optionally a `sequence`
of [array build → share → group] on the same 12. *Open decision D2 below.*

### 4f. ConceptBeats + ArrayDiagrams
- New `client/src/lib/arrays/ArrayDiagrams.tsx`: `<ArrayGrid rows cols/>` (dot/slice grid) + `<EqualGroups groups per/>` (boxes of dots) + a "rows × cols = total" chip. Mirror `FractionDiagrams` styling.
- Extend the explainer beat: add optional `array?: {rows,cols,label?}` and `groups?: {count,per,label?}` to the beat/explainer schema ([schema.ts](../client/src/data/projects/schema.ts) beat union) and render them in [`ConceptBeats.tsx`](../client/src/components/concepts/ConceptBeats.tsx) beside `model`.

### 4g. Sidebar chalk/cast
- `railChalkFor` ([SproutSidebar.tsx:73](../client/src/components/workspace/SproutSidebar.tsx#L73)): add `array`/`groups` cases (return a fact string/`null`; extend the chalk type if we want "3×4" on the café board — minor polish).
- Cast: name task ids with `twins/family/rush/birthday/party/slicebot` so `railCustomerFor` works with zero new wiring.

---

## 5. Forcing proof (the QA-facing crux)
New `scripts/pizza-trays-playtest.mjs` (mirrors `shootout-playtest.mjs`: import the real TS model via
node type-stripping, assert intended-wins + every cheat-loses). Asserts:
- **Array:** enumerate all tap sequences → **no** reachable solved state has unequal rows or a wrong total; a `{3,4}` order is unsatisfiable as 6×2 (row width fixed).
- **Groups build/fix:** solved **iff** every box `=== perGroup`; any unequal distribution is unsolved.
- **Share:** solved **iff** pile empty; "give one plate extra" is unreachable (deal is round-atomic).
- **Group:** solved **iff** pile empty; leftover `< perGroup` is a losing dead-end.
- **Schema feasibility:** every authored `stageConfig` in `pizza-arrays.json` passes the divisibility refinements (no soft-lock).

---

## 6. Art — 5 story slides, 0 sprites
Add frames to the `pizza:` group in [gen-tiny-art.mjs](../api/_scripts/gen-tiny-art.mjs) and run
`node _scripts/gen-tiny-art.mjs pizza <key>` (from `api/`), reusing existing style constants + the pizza
world/cast art already on disk:
- `nonna-trays` (Nonna with a big rectangular party tray, equal rows), `slicebot-lopsided` (SliceBot's
  uneven tray/boxes, smug), `tray-array` (a neat rows×cols tray), `party-share` (a birthday table, fair
  plates), `trays-cup` (the cliffhanger trophy poster). Text-free; captions added by the app.
Reuse verbatim: `nonna-apron`, `town-saved`, `slicebot-crooked`, the cast sheets, `table.png`.

---

## 7. Wiring & gates
- New `client/src/data/projects/pizza-arrays.json` (14 tasks) + add `"pizza-arrays"` to [`index.json`](../client/src/data/projects/index.json).
- New `pizza-arrays-slides.ts` (mirror the fractions slides) + register in the onboarding map.
- Cast via id substrings (§4g). Sidebar chalk cases (§4g).
- **Gates:** `COREPACK_ENABLE_STRICT=0 pnpm validate:lessons` + `pnpm typecheck` + `pnpm build` +
  `node scripts/pizza-trays-playtest.mjs` (forcing) → all green before commit.
- **Adversarial impl review** (a fresh skeptic loads the real scenes + model, runs the intended solves +
  cheat attempts, checks the schema refines catch soft-locks). Fix confirmed findings.

---

## 8. Open decisions (resolve during build; lean noted)
- **D1 — commutativity scene:** lean = a small `groups`/`array` **equality-compare** variant (kid confirms 3×4 and 4×3 are the same). Alt: MCQ-only task 6 + reuse array scene. *Lean: build the equality-compare (genuine model beats an MCQ).*
- **D2 — capstone:** lean = one array-build tray that reveals the 4-fact family via fact chips. Alt: a `sequence` of [array → share → group] on 12. *Lean: fact-family reveal (simpler, strong payoff).*
- **D3 — ArrayScene interaction:** row-stamp button vs tap-next-empty-row. *Lean: tap the next empty row (most tactile, still row-atomic).*
- **D4 — chalk:** extend the café-chalk type to show a "3×4" fact, or return `null` for the new scenes. *Lean: null now, polish later.*

---

## 9. Phased execution checklist
0. **Contract** — adversarial forcing/design contract (prove row-atomic + the 4 group modes uncheatable BEFORE building). ← de-risks the whole thing.
1. **Schema** — `PizzaConfig` array/groups fields + refinements (+ runtime type). `validate` a throwaway config.
2. **Model** — `lib/pizza/traysModel.ts` (pure) + `scripts/pizza-trays-playtest.mjs` → green on hand-fed configs.
3. **Scenes** — `ArrayScene` + `GroupsScene` + router branches + fact chip; call the model for win.
4. **Diagrams** — `lib/arrays/ArrayDiagrams.tsx` + ConceptBeats explainer field + schema beat.
5. **Art** — 5 slides via gen-tiny-art.
6. **Author** — `pizza-arrays.json` (14 tasks) + `index.json` + slides + cast + sidebar chalk cases.
7. **Gate** — validate + typecheck + build + trays-playtest (paste real output).
8. **Review** — adversarial impl review → fix → done.

---

## 10. Football P4 (AI "design your kit") — separate track (branch `agent/football-shootout`)
Detailed study happens on that branch (its `event_when_goal`/`event_when_saved` hats + AI route are
football-only). Outline:
- **Surface** the defined-but-unsurfaced `event_when_goal`/`event_when_saved` hats (add to the toolbox + the HAT lists that `masteryStars` reads — `runCode.ts` HAT_BLOCKS ↔ `AppLabPanel` HAT_TYPES, the same lockstep the shootout-toolbox-check enforces).
- **Re-skin** `WorkshopStage` as the AI "design your kit" board (reuse the existing `ai_generate_sticker`/fal.ai workshop-fill path + `workshopFills`).
- **Wire** "when I score → design your kit"; spend-capped ([`api/_utils/limits.ts`](../api/_utils/limits.ts)).
- **AI blast radius (CLAUDE.md):** quality + **child-safety** + cost eval; re-tune any grades-9–12 prompt to G3–5.
- **Add** the P4 task(s) to `world-cup-penalties.json`; gate (validate/typecheck/build + shootout gates) + review.
