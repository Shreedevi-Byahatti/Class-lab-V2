# Math Worlds — project milestones

**Branch:** `agent/math-worlds` (fresh off production `50f13fc`)
**Deliverable:** two new math demo classes — **Merge Orchard** (KG/Grade 1) and
**Ten Tower** (Grade 2) — each a new world reverse-engineered from a famous game,
each with headroom for that grade's paid classes later.
**Design spec:** [`PLAN.md`](PLAN.md). Read it and `pizzaSim.ts` before any code.

**Sequencing principle:** ship **one world end to end before starting the second.**
The first world pays for the whole pipeline (concept strand, gate lift, sim,
harness, stage, art, lesson, registration); the second then goes fast. Doing both
sims first would defer every integration risk to the end.

---

## M0 · Foundations — unblock a second math world
*Nothing else can render until this lands.*

- [x] **Math concept strand.** Add a `maths` category to
      `client/src/data/concepts/registry.json` with ~10 concepts: counting,
      cardinality, one-to-one, number bond, make-ten, missing addend, place value,
      unitising, regrouping, equal groups. Backfill `conceptIds` onto
      `pizza-fractions` while we're there — it currently teaches zero registered
      concepts and is dropped from the concept index.
- [x] **Lift the one-math-world gate.** *(7 sites, not 3.)* Replace the three hardcoded
      `lesson.stage === "pizza"` checks in `ProjectWorkspacePage.tsx` (`:1117`
      math-board switch, `:1043` CTA label, `:1231` tab label) with a small
      `MATH_STAGES` registry keyed by stage type.
- [x] ~~**De-hardcode the scenery router.**~~ **Not needed — checked and dropped.**
      `SproutSidebar`'s `railCastFor`/`railCustomerFor`/`railChalkFor` feed *only*
      `<PizzaStage>` props (`:503`, `:593-596`), so the substring matching is
      pizza scenery, not a gate. A new math world simply adds its own dispatch
      branch, like every other stage. The earlier note over-read this.

**Done when:** `pnpm typecheck && pnpm build && pnpm validate:lessons` are green,
pizza-fractions is byte-identical in behaviour, and a non-pizza math stage can
mount.

**✅ LANDED.** `lib/mathStages.ts` now owns the chrome for every math world (tab,
CTA, mascot, redo-reset) and the workspace reads it — the 7 hardcoded `"pizza"`
string checks are gone. 10 concepts added under a new `maths` category, and
`pizza-fractions` now carries `conceptIds` for the first time, so it finally
appears in the generated concept index (it had been silently dropped).

---

## M1 · Merge Orchard — pure logic
- [ ] `client/src/lib/blockly/stages/mergeSim.ts` — `pick(i)`, `tryFuse(i,j)`,
      `fillGap(i)`; **no** `setCrate`, no `addOne`, no numeric entry. A crate that
      isn't exactly the target is unconstructable.
- [ ] `scripts/merge-playtest.mjs` — headless proof: every authored level is
      solvable, no level is pre-solved, and `tryFuse` rejects every non-bond pair.
      (Pizza never got one of these; both new worlds ship with it.)

**Done when:** the harness passes on every level in the lesson plan, run from a
clean checkout with no browser.

## M2 · Merge Orchard — the stage
- [ ] `MergeOrchardStage.tsx` (~350-550 LOC) with the three scenes: `pick`,
      `pair`, `bond`. Register in `stages/registry.tsx`.
- [ ] `MergeConfig` in `schema.ts` with refines that make an impossible or
      already-solved level fail validation, mirroring pizza's guards.
- [ ] Crate size visible at all times; a failed fuse bounces (loud failure).

**Done when:** all three scenes playable in-browser, wrong states unreachable by
hand, reduced-motion respected.

## M3 · Merge Orchard — art + lesson
- [ ] Art via fal: orchard backdrop (day + golden hour), crate, ~8 stylised fruit,
      the Ten-Melon with a visible ten-frame in its skin, Nonno, 6-8 story
      illustrations. **Stylised, not photographic** — familiar toys measurably hurt
      learning here; unfamiliar-but-appealing does not.
- [ ] `client/src/data/projects/merge-orchard.json` — the 10-step arc from PLAN §1,
      with `conceptIds`, hints, success criteria, teacher notes, and every wrong
      MCQ option naming its misconception.
- [ ] Register in `index.json`; add to the demo catalogue.

**Done when:** `validate:lessons` green and the lesson reads end to end.

## M4 · Merge Orchard — verify and land
- [ ] Full browser walk of all 10 steps, screenshots.
- [ ] Gates green. Commit, push, PR opened as a draft.

**→ First world is shippable here.**

---

## M5 · Ten Tower — pure logic
- [ ] `towerSim.ts` — `dropOne()`, `bundle()` (legal **only** at exactly ten),
      `placeRod()`. The ones shelf has exactly ten slots, so an eleventh brick has
      nowhere to go and "13 in the ones place" is unrepresentable.
- [ ] `scripts/tower-playtest.mjs` — proves every level solvable, and that no
      sequence of legal moves can produce a rod from anything but exactly ten.

## M6 · Ten Tower — the stage
- [ ] `TenTowerStage.tsx` with `bundle`, `build`, `regroup`. Register + schema +
      refines.
- [ ] **No timer, no falling pressure.** Tetris supplies the collapse, not the
      speed — pressure would crowd out the thinking.

## M7 · Ten Tower — art + lesson
- [ ] Art via fal: construction site at golden hour, hoist, plain identical bricks
      (deliberately not characters), the rod showing its ten seams, robot crew,
      story illustrations.
- [ ] `ten-tower.json` — the 11-step arc from PLAN §2. Register.

## M8 · Land both
- [ ] Both playtest harnesses in CI reach (`package.json` script).
- [ ] Full gates + browser walk of both lessons.
- [ ] PR to `claude/relaxed-galileo-vspgn` with blast radius, reversibility,
      verification and blind spots per CLAUDE.md §2.

---

## Standing constraints
- Production branch is `claude/relaxed-galileo-vspgn`; **only Suneet merges.**
- Class B/C work: schema and workspace changes get preview review before merge.
- No em-dashes in kid- or parent-facing copy.
- US spelling in lesson copy ("Math", not "Maths") — the docs may use either.
- fal spend is authorised for this project; log what was generated and why.
