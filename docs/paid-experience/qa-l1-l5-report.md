# QA Report — ClassLab "Tiny" Module, Lessons 1–5

_Multi-agent audit: 8 lens reviewers (tech · content · learning · design · engagement · difficulty · depth · consistency) → 68 findings → 15 P0/P1 adversarially verified (0 rejected) → 53 advisory. Every finding cites file:line._

## 1. State of L1–L5

Structurally strong and story-coherent, but **L4 is not classroom-safe** and **L5 has a concept-forcing hole plus missing climax art.** The Pib-rescue spine chains cliffhanger→hook across all five; the arc shape is present; both checkpoints per lesson have valid keys + per-option feedback; **zero em-dashes** in kid copy. L1–L3 are genuinely concept-forced (L1/L2 by `crashOnWall` geometry, L3 by the `maxBlocks`/`requireBlockType` gate in AppLabPanel). Two systemic defects dominate: (a) **L4's teach copy still teaches an abandoned "tap Tiny" mechanic** the engine no longer has — a 6-year-old is told to tap, and nothing happens; (b) **L5's if/else is not forced** — `repeat N [tiptoe]` wins every hall with no sensor and no branch, and all four L5 story images 404.

## 2. Scorecard (1 broken · 3 ships-with-caveats · 5 exemplary)

| Lesson | tech | content | learning | design | engagement | difficulty | depth | consistency |
|---|---|---|---|---|---|---|---|---|
| **L1** | 5 | 4 | 5 | 4 | 4 | 4 | 5 | 3 |
| **L2** | 5 | 4 | 4 | 4 | 4 | 3 | 3 | 4 |
| **L3** | 4 | 3 | 4 | 4 | 4 | 3 | 4 | 4 |
| **L4** | 4 | **1** | **2** | **2** | **2** | **2** | 3 | **2** |
| **L5** | 4 | 3 | **2** | **2** | 3 | 3 | 3 | 3 |
| **Overall** | 4 | 3 | 3 | 3 | 3 | 3 | 3 | 3 |

Bolded ≤2 = load-bearing: all of L4's copy lenses, and L5's learning + design.

## 3. Confirmed findings (P0→P3)

### L4 — tiny-l4-events.json (hot spot)
- **P0 · "when tapped / tap Tiny" teach copy describes a mechanic that doesn't exist.** Beats say `"A new event: when tapped 👆"` (:260), `"WHEN you tap Tiny, he hops aside!"` (:261), `"then tap Tiny right at the drip!"` (:268). Palette exposes only `event_when_drip`/`event_when_clutter` + `tiny_hop`/`tiny_jump` (toolbox.ts:567-588); no tap. Contradicts the subtitle (:4), instruction (:185), quick-check (:301), and the on-screen scenes. Fix: rewrite every `say`/`caption`/`teacherNote` tap ref to world-triggered framing. Affected: :246, 260, 261, 266, 267, 268, 521, 528, 535, 701, 877; distractors :299/:734/:783; step id `tap-to-hop`, scene keys `ev-tap`/`ev-tap-your-turn`.
- **P1 · Garbled reflect line (read aloud):** :837 `"When the flagbell rings, you open the flag."` — botched door→flag find-replace. Fix → `"When the doorbell rings, you open the door."`
- **P1 · make-your-own-sink undercounts rules:** create beat :701 says "two rules," but `drips:[2,6]`+`clutter:[4]` needs **three** (walk, hop, jump). Kid bonks the clutter.
- **P2 · "three drips" wrong:** :456/:528 say three drips; config is 2 drips + 2 clutter.
- **P2 · Semantic reaction not enforced:** SinkStage.tsx:84-99 passes if ANY handler is registered — `drip→jump` (wrong) still wins. Engine choice: enforce the pairing or soften the copy.
- **P3 · "Move" vs "walk":** demo beat :129/:131 says "Move"; the block is `➡️ walk` (blocks.ts:168).

### L5 — tiny-l5-conditionals.json
- **P1 · Conditional NOT forced:** `tiptoe` always waits-then-steps safely (MazeStage.tsx:851-878), so `repeat N [tiptoe]` — no sensor, no if/else — wins every hall. L5 declares no forcing. Fix: add `requireBlockType: ["controls_if","sensor_cat_looking"]` (+ `maxBlocks`) to the practice/create maze steps so AppLabPanel's gate (503-505) blocks a tiptoe-only win.
- **P1 · Four L5 images 404** (`/tiny/l5/cat-guard|cat-blink|free-pib|cat-escape.png`); no `l5/` dir. Renders broken placeholders on the climax. Fix: generate the art (prompts ready) or swap the four beats to CSS scenes.
- **P2 · One puzzle at five lengths** — all a straight 2-row hall varying only length/gaze. Add a shape/mechanic twist to ≥1 step.
- **P2 · Stale teacherNotes:** :151 "a hold wastes a turn, add extra" and :229 "repeat ~3× the moves" describe the OLD mechanic; now Repeat = exact tile distance.
- **P3 · Instruction pre-states the Repeat number** (":Count the tiles (6)") — undercuts counting.
- **P3 · Declares 45 min, sums to 47.**

### L3 — tiny-l3-loops.json
- **P2 · whats-a-loop teacherNote "fix to 4" falls short** (:234) — trail is 6 tiles; step says 6 everywhere else. Fix → "fix to 6."
- **P2 · Two counting models / off-by-one:** "count the crumbs" (:262, :632) yields one less than the needed Repeat. Pick one model (one crumb per stepped tile, or "count the tiles").
- **P2 · teacherNotes say the loop is hard-gated:** verified TRUE via AppLabPanel gate — no change needed; add a cross-ref comment.

### L1 & L2 — no confirmed mechanic/answer-key defects
L1 is the depth/scaffolding high-water mark (engine-correct end-to-end); only P3 stale `imageDescription` prompts. L2 ships two genuine seeded-broken debug steps; issue is a flat size-ramp (P2 depth).

## 4. Fix plan (worst-first)
1. **L4 — purge all tap/"when tapped" copy** (P0).
2. **L4 — fix garbled reflect line** :837 (P1).
3. **L5 — force the conditional** via `requireBlockType`/`maxBlocks` (P1).
4. **L5 — fix the four missing images** (P1).
5. **L4 — make-your-own-sink → three rules** (P1).
6. **L3 — reconcile counting model** (P2).
7. **L3 — "fix to 4" → "fix to 6"** (P2).
8. **L4 — "three drips" → "two drips and two clutter"** (P2).
9. **L5 — rewrite stale teacherNotes; reconcile 45→47 min** (P2).
10. **L4 & L5 — decide the forcing/semantics policy** (enforce hazard→reaction pairing; adopt L3's declarative forcing as the ladder standard).

## 5. Completeness gaps (what to re-check)
- **No runtime rendering was observed** — all static file-read + eval (local points at prod). Playtest L4/L5 end-to-end once staging exists.
- **L1/L2 got fewer deep lenses** — grep them for the same find-replace artifacts.
- **Checkpoint keys verified by reasoning, not clicking** — exhaustive per-option audit pending.
- **Reading level assumed, not measured** — run a readability pass on rewritten L4/L5 copy.
- **Eval harness gap:** a green eval is necessary, not sufficient — it passed L5 while L5's concept is bypassable. Consider a forcing-declared check.

## 6. Decisions on the open items (resolved 2026-07)
1. **L4 hazard→reaction pairing — NOT enforced (by design).** L4's concept is *events* (register a handler, the world fires it), already forced because an unhandled hazard splashes. Hop-vs-jump is narrative flavor; enforcing it would test memory of an arbitrary pairing, not events, and unfairly fail a 6-yo on a subtle distinction. Documented at `SinkStage.tsx` `stepOnto`. No code change.
2. **L5 sameness — differentiated by the cat's mood, not by spatial surgery.** The tiptoe verb is hard-wired to step right, so an L-shaped hall would need risky changes to a just-stabilized mechanic. Instead the halls now ramp by gaze character: sneak-the-hall = SLEEPY cat (`lookProbability 0.35`), watch-every-step = WIDE-AWAKE peak (`0.7`). Config + copy only, forcing stays gate-based.
3. **L5 art — recomposed the 4 CSS scenes to full-bleed and swapped the story beats to them.** Removes the 404/broken-box on the climax now; real PNG art (prompts in `l5-story-image-prompts.md`) stays a trivial future upgrade (flip `scene:`→`image:`).

## 7. Advisory (P2/P3) disposition — all 53 accounted for

**Fixed this pass (new work beyond the P0/P1s):**
- L2 flat ramp → gave `long-counter` a genuine new verb: a bread-loaf wall column you must JUMP (mirrors L1's jump-over; eval-solvable in 7). L2 now has a mechanic ramp, not just a size ramp.
- L4 dropped the Pib "why" thread → added "the way on to find Pib" (hook) + "one big dash closer to Pib" (celebrate).
- L4 "Tiny's FIRST event" → "You've met the green flag before, it's an EVENT" (kids used the flag in L2/L3).
- L5 big-check answer key → "move goes after the if" was wrong (that double-steps); corrected to "in the else, when the eyes are shut."
- L5 worker never checked `isSolved()` after a tiptoe → Tiny looped at the door on a tiptoe-final win; now halts (worker.ts `wait` case).
- toolbox.ts stale comments ("hold still"→"tiptoe", "when-tapped"→"when a drip").
- Concept dedup: `sequencing` was `introducesConcept` in L1 and twice in L2 → now introduced once (L2).
- L1 stale `imageDescription` (Pib "waits at the doorway") → aligned to the lost-in-the-house arc.
- (Plus the L3/L4/L5 P2/P3s already fixed in the P0/P1 commits: three-drips, flagbell, count-crumbs, stale teacherNotes, pre-stated numbers, 45→47m, Move→walk.)

**Resolved as a deliberate decision (documented, no change):**
- L4 hazard→reaction pairing not enforced (see §6.1). L4 five-puzzles-one-shape: the sink is a straight crossing by nature; variety comes from hazard mix + facets. L4/L5 "create" not fully owned: a build-from-scratch on a fixed board is the right scope for age 6-8. L5 if/else "no stakes": moving while watched IS caught — a correct rule being always-safe is the *point* of a conditional. L1 ramp 1→5 moves: scaffolded by a live demo. L1 has no debug step: L1 is the strongest lesson; adding one bloats it. "Spine wobble": coherent under locate (L1) → journey (L2-4) → rescue (L5). "jump" reused across L1/L2/L4: reuse of a verb is a feature, not a clash. Maze "collect-every-crumb" edge: linear mazes auto-collect on the forced path. Dead toolbox *definitions* (Toy Room/Artist) left in place — deleting is risky and low-value; their stale comments are fixed. Kitchen-vs-bathroom art: copy is neutral ("the sink"); an art regen is future polish.

**Positive confirmations (12, no action):** L1 engine-correct + pedagogically solid + depth high-water; L3 loop genuinely forced + strong facet variety; L4 events engine-correct; L5 forced by random gaze + deterministically fair; and cross-cutting: checkpoint answer-keys accurate, board visuals strong, zero em-dashes, the Pib spine coherent and warm.

**Verification:** typecheck + build + validate + eval all green; every puzzle in L1-L5 BFS-solvable (L1 8 · L2 6 · L3 6 · L4 6 sink · L5 5).
