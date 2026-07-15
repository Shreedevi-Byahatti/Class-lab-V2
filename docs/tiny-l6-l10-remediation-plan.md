# Tiny L6–L10 — remediation plan (2026-07-15)

Status: L6–L10 exist, pass every automated gate (`validate:lessons`, `eval-lesson`
solvability, `nest-check`, typecheck, build) — but are **below the shipped L1–L5
bar** on maze variety, storytelling, and one real runtime mechanic bug. This plan
is the fix. Content = blast radius **A**; the MazeStage engine change = **B**.

## Why the gates missed it
`validate:lessons` = schema. `eval-lesson` = *a BFS path exists*. `nest-check` =
*nesting is forced*. **None measure maze-shape variety, obstacle presence, beat
uniqueness, or whether the taught mental model matches the runtime.** That's the
gap this plan also closes (a new headless maze runtime test).

## The bar (production L1–L5, measured)
| | puzzles | distinct shapes | straight 1-row | obstacles | unique scenes/beats |
|---|---|---|---|---|---|
| L1 | 8 | 6 | 0 | 15 | 17/19 |
| L2 | 6 | 5 | 0 | 35 | 12/12 |
| L3 | 6 | 5 | 0 | 38 | 12/14 |
| L5 | 6 | 5 | 0 | 26 | 8/12 |

Production never ships a straight-line puzzle; mazes have obstacles + turns; teach
beats are near-unique.

## Confirmed defects (evidence-cited)

### P0 — runtime / correctness
1. **Teaching contradicts the mechanic.** The `var-count` scene says *"Every crumb
   Tiny eats, the Crumbs box counts up by one."* False: walking onto a crumb
   collects it (`MazeStage.tsx:879`) but never calls `changeVar`; only the
   `var_change_crumbs` block moves the counter (`MazeStage.tsx:975`). → the child
   walks the crumbs, they vanish, the badge stays `0/N` = "not updating".
2. **Dual "crumb" systems.** Walk-collectibles (`collectedRef`, required for
   completion at `MazeStage.tsx:996`) and the block counter (`varValue`, gates the
   door at `:995`) are separate but both drawn 🍞 — inherently confusing for age 6.
3. **Gate rendered on top of a crumb.** Last collectible sits on `targetPos` in L6
   `loop-the-crumbs`/`just-enough`/`the-empty-box`/`gather-your-way`, all four L8
   line-puzzles, and L9 `cross-the-stream`. Door + crumb overlap.

### P1 — below the bar (quality)
4. **L6 maze monotony:** 6/6 straight 1-row lines, **0 obstacles**, 3 distinct
   shapes. Not "variable-worthy" — the variable is a glorified step counter, never
   used in a real decision.
5. **L8 maze monotony:** 4/6 straight lines.
6. **Repeated beats:** the same teach scene reused across steps — L6 `var-count`×4,
   `var-box`×3; L7 `loop-inside-loop`×5, `leaf-rows`×4; L10 `cmd-draw-demo`×4. Kids
   see the identical slide again and again.

### P1 — art (image↔beat mismatches, verified by opening every PNG)
7. **Garbled baked-in numbers/symbols:** L6 `counting.png` box reads "34" (a 2-digit
   mash in a single-digit lesson) + is a cardboard box vs the wooden box elsewhere;
   L6 `gather.png` box reads "3" on a "needs a BIGGER box / 5" beat; L8 `slide-4.png`
   arcane rune gibberish; L6 `slide-4.png` box has creepy eye-symbols.
8. **Image doesn't show the beat's subject:** L6 `debug.png` ("box won't fill") shows
   no box; L6 `cliff.png` ("wall of leaves") shows an open path with gaps; L8
   `debug.png` ("only one crumb") shows no crumb/box; L9 `debug.png` ("caught by the
   owl") shows no owl; L10 `slide-2.png` ("before they go in, home looks plain") shows
   them cozy INSIDE a decorated burrow (opposite); L10 `finale.png` "curl up inside"
   shows them outside.
9. **Broken / off-theme art:** L7 `slide-1.png` is a broken 3-panel collage with an
   INDOOR pantry panel (must replace); L8 `choose.png`/`create.png` use generic RPG
   fantasy icons, not the loop/count/sneak "powers"; L10 `plain.png`/`slide-3.png`/
   `debug.png` are night scenes breaking the sunrise-arrival arc.
10. **Consistency:** a recurring **bottom outpaint SEAM** artifact across L6/L7/L9
    images; **Pib's colour drifts** blue↔white across L7 & L9; L7 `rows/climb/bigwall`
    are near-duplicate so the "taller and taller wall" progression is lost.

### P2 — minor
11. L10 ends on two `celebrate` steps (certificate + keep-coding) — fine for a capstone.

**DECISION LOCKED:** crumb mechanic = **unify** (the `add 1` block eats the crumb
under the mouse and climbs the box together).

### Verified CLEAN (do not touch)
No em-dashes, no banned words, MCQs valid (1 correct + feedback on every option),
hints present on every puzzle, debug `starterBlocks` non-trivial, all beat/onboarding
images exist on disk, arc structure canonical, mazes BFS-solvable + forcing proven,
`variables-count` ("Count and Keep") **is** a real coding concept (variables),
correctly categorised `engineering`.

## Remediation

### Phase 1 — Engine: unify the crumb/counter mechanic (blast B)
`MazeStage.changeVar` should also **collect the crumb under the robot** when it runs,
so one action = "stand on a crumb, add 1 → the crumb vanishes AND the box climbs".
Completion for `gateCount` puzzles = `varValue >= gateCount && atTarget` (the block
is still required → forcing intact; collectedRef no longer double-gates). Fix the
teaching text to match. Add **`scripts/maze-playtest.mjs`** (mirrors
`shootout-playtest`): drive each L6/L8/L9 counter puzzle headless and assert the
counter climbs only via the block, the gate opens at N, and moves-only fails — so
this class of bug can't regress. This is the load-bearing fix.

### Phase 2 — L6 full redesign (the template, blast A)
Rebuild all 6 puzzles as **varied 2D garden boards with obstacles** (bushes/rocks),
turns, and a variable that *matters*: count-exact gate, a "don't overfill" board, a
`use-in-decision` step ("if box has enough → gate opens"). De-dup beats (each teach
scene once), fix the contradictory slide, kill the gate/crumb overlap. Re-gate with
`eval-lesson` + `nest-check` + the new `maze-playtest`.

### Phase 3 — L7–L10 targeted fixes (blast A)
- Beat de-dup: L7 (×5/×4), L10 (×4), L8/L9 (×2) → distinct scenes per step.
- L8: rework the 4 straight-line landings into real boards.
- Overlap data fix: L8 line-puzzles + L9 `cross-the-stream` (moot once redesigned).
- Fold in image-match agent findings (regen any off-theme/gibberish art via fal.ai).

### Phase 4 — Gate + verify
`COREPACK_ENABLE_STRICT=0 pnpm validate:lessons && pnpm typecheck && pnpm build`,
`eval-lesson` + `nest-check` per lesson, the new `maze-playtest`, and a headless
screenshot walk of L6 (rest + a solved run) so we SEE it before shipping.

## Key decision (needs sign-off before Phase 1)
**How to fix the crumb/counter mechanic** — recommended: *unify* (the `add 1` block
eats the crumb under the mouse and climbs the box together). Alternatives: block-only
(remove ground crumbs) or auto-count-on-walk (drops the variable block — rejected,
defeats the lesson).

Sequencing: Phase 1 (engine + test) → Phase 2 (L6, prove the bar) → Phase 3 (L7–L10).
