# Module 7 (G3-5) · Lessons 6-9 build plan · 2026-09-24

> **BUILT 2026-09-24** on `agent/blip-l6-l9`. What shipped differs from the plan below where the
> engine said so; §5 lists every change. The proofs live in `scripts/eval-trainer.ts` (L6-L9).

Closes *How AI Actually Works*: L6-L9 plus the promised **"where it gets confused"
report** (the Ghost Map). Specs: [`module-7-lessons.md`](./module-7-lessons.md) §L6-L9.
Blockers: [`engineering-track.md`](./engineering-track.md) E1a, E9.

**Decisions (Suneet, 2026-09-24):**
- A new PR, separate from #143 (G1-2).
- Published straight to paid students on merge, like L1-L5.
- In-lesson art approved, with the same review process as G1-2 (every image checked by eye).
- Drop Day is playable solo with a built-in visitor pack. A family member can join if present.

## 1. Pre-authoring proofs (run on the REAL engine, before any lesson JSON)

Measured 2026-09-24 through `lib/trainer/engine.ts` at k=1. These become
`scripts/eval-trainer.ts` assertions alongside the packs that produce them.

| Set-piece | Result |
|---|---|
| **L6** one-kind robots (all boxy) → round-headed robots | **0/6** (all read rocket) |
| **L6** + 4 robots of the missing kind | **6/6** |
| **L6** + 4 MORE boxy robots | **0/6** (count alone does nothing) |
| **L7** a mailbox drawn in the same hand as a pack robot | **ROBOT, very close (0.90)**: a real ghost |
| **L7** Something Else (10 varied junk) → 6 bait cards | ghosts drop 6 → 4; real classes hold 12/12 |
| **L7 debug** Something Else polluted with robots | real classes fall to 10/12; robots swallowed |
| **L8** 24-card grid on a 4-class model | a real off-diagonal pattern; a targeted repair moves the robot row 3/6 → 4/6 |

## 2. Where the specs change, and why (engine truth wins)

1. **L6: size is invisible to Hatch.** `embed()` crops to the ink's bounding box and
   rescales, so "every robot is tiny" cannot be the bias. The missing kind is a
   **shape** kind: every shelf robot is boxy, and a round-headed robot reads rocket.
2. **L6: the miss is not confident.** Those misses read "not close" on the wall. L6
   copy says Hatch picked the wrong shelf; confidence is L7's story, not L6's.
3. **L7's 3★ bar is too high.** Spec: bait lands in Something Else ≥4/6. Measured with
   10 varied junk examples: 2/6. The bar is set from the proof, never above it.
4. **L8's worst pair is not guaranteed to be rocket↔robot.** On a 4-class model the
   darkest cell came from Something Else. The lesson lets the child FIND the worst
   pair, and never asserts which one it is.

## 3. New surfaces (E1a / E9), each built BEFORE its lesson

All of these are `TrainerConfig` gates or missions: strict schema, validated, no
fictional knobs. They persist through new per-project slots carried by `blipCarry`
exactly like `trainerBest` and `trainerMisses`. The play save stores the state blob
as-is (`play.routes.ts` `state: z.record(z.unknown())`), so no API route, migration
or deploy-affecting change is needed.

| Surface | Lesson | Shape |
|---|---|---|
| Census panel | L6 | Two panels: **how many** (per-class counts) and **which kinds** (thumbnails grouped by kind). Both must be read before the fix unlocks. Kinds come from pack metadata; the child's own drawings are shown as a shelf for them to read |
| Coverage gate on the fix | L6 | An added example only counts if it is far enough from its class centroid (`engine.centroidDistance`, already used by L4's variety idea) |
| Ghost Journal | L7 | A bait tray played one card at a time. The child marks each call ✓/✗; ≥6 marked before progress. Saved as a carried slot, and it is the Ghost Map's raw feed |
| Something Else class | L7 | Class 4 of the 4-class cap. The existing `minPerClass`/`drawnPerClass` gates apply to it |
| Grid mode | L8 | A 24-card tray charts a confusion grid with a per-ROW gate (≥4 cards per true class). An empty cell is said out loud as "a mistake it never made". The worst pair is highlighted, and a re-grid after repair shows the cell change |
| Watch-out lines | L8 | Three child-written lines, min length, each citing the grid; saved |
| Ghost Map | L8 → L9 | Assembled from census, score history, grid, watch-outs and "trained by": a printable page and a portfolio artefact |
| Visitor pack | L9 | Built-in visitor drawings so Drop Day is playable alone; a family member can join |

## 4. Milestones (each playable locally before the next starts)

1. **L6 complete**: packs + proofs, census panel, coverage gate, lesson, art.
2. **L7**: packs + proofs, Ghost Journal, Something Else, lesson, art.
3. **L8 + Ghost Map**: packs + proofs, grid mode, watch-outs, printable map, lesson, art.
4. **L9 + close**: visitor pack, Drop Day, module registry, the full Module 7 gate
   ladder, a production-build check, then one PR.

Every milestone passes: typecheck · build · validate:lessons · eval:trainer ·
playtest:trainer · playtest:module7 (extended to the new lessons) · check:blipcarry ·
check:blipart · check:hatchgame.

## 5. As built (2026-09-24): what changed, measured

| Plan said | Built | Why (measured) |
|---|---|---|
| L6 coverage gate (centroid distance) | dropped; outcome gates (beforeAfter + trayMin) | distance cannot separate a new KIND from a new HAND (round-head 0.17-0.34 vs tilted boxy 0.20-0.30) |
| L6 boundary tray (practice 2) | replaced by "draw the missing kind" + a round-bodied-robot debug | a fins-only rocket shelf still reads boosters 5/6: only the robot kinds bite |
| L6 draw step gated on the score | gated on the drawing; score is the 3rd star | steady pairs reach 4/6 (10/12), wobbly ones 0-3: a pen cannot be proven |
| L7 Something Else, generic junk | built from the KINDS that ghosted | generic junk caught 0-1 of 6; kind-matched catches 4 of 6 |
| L7 "ghosts drop, not to zero" | proven: the mailbox survives the fix | still "robot, very close" on v4 |
| L7 fix cost | stated on screen | one real L5-tray robot reads Something Else (9 -> 8) |
| L8 worst pair "not guaranteed" | found by the child, one clear answer | robot -> rocket x3, next biggest 1 |
| L8 repair | taught with its side effect | robot -> rocket 3 -> 0, Something Else -> robot 1 -> 3 |
| L8 Drop Sorter step | moved to L9 | L9 runs the sorter for an audience; building it twice teaches nothing new |
| L8 "too good" debug | a reading step (two grids + diagnosis) | a near-perfect grid has no worst pair to tap, so no honest bench gate exists |
| L9 live new class | dropped (spec already struck it) | class cap is 4 and L7 spends the last slot |

New surfaces: `gates.census` · `journal` (Ghost Journal) + `ghostJournal` slot · `gates.showMin` ·
`grid` + `gates.gridRead` / `gridImprove` + `ghostGrid` slot · `cta.action: "ghost-map"` (GhostMapModal).
