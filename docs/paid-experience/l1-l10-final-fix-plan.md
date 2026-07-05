# Tiny L1–L10 — Final Fix Plan

## 1. Confirmed / Refuted

| Key | Verdict |
|---|---|
| `engine-seed` | **CONFIRMED P0.** `SEED_BY_PROJECT` (magic-pet.seed.ts:141-149) has no tiny-* key; first-open + Reset go blank for ~40 build tasks; strict hat semantics make a hatless canvas un-winnable. Verified against live code. |
| `engine-forcing` | **CONFIRMED P1.** `masteryStars` (AppLabPanel.tsx:103-106) still uses `getAllBlocks` → loose required block earns the star; stray block over-counts. Run vs star check disagree. |
| `l6-geometry` | **CONFIRMED P1 (effectively P0 for the 2 loop steps).** loop-to-gather cols=7/target.x=6/gateCount=5 verified — instructed `repeat 5` lands on x=5, door at x=6 → loses. 4 of 6 steps broken. |
| `l7-debug-wins` | **CONFIRMED P1.** fix-the-nest omits `crashOnWall`; the buggy inner=3 starter bonks-and-continues to the target → wins unfixed. |
| `l5-debug-autopass` | **CONFIRMED P1.** fix-the-rule random gaze (p=0.5, 4 tiles) → 0.5⁴ = 6.25% of runs auto-pass the backwards starter. |
| `l8-sneak-static` | **CONFIRMED P1.** sneak-landing has no `requireBlockType`; `repeat 5 [tiptoe]` wins with no if/else; static pattern also replay-able. |
| `l3-count-scene` | **CONFIRMED P1.** count-it board needs `repeat 7`; CountYourTurn scene + big-check q3 teach `6` → child under-counts and loses. |
| `l4-reset-overlay` | **CONFIRMED P1 — copy portion ALREADY APPLIED in tree** (AppLabPanel.tsx:532 + SinkStage.tsx:263 already say "Press ▶"). Remaining destructive-Reset half = `engine-seed` Fix 2. |
| `l8l9l10-forcing` | **CONFIRMED P2.** L8/L9/L10 review tasks name a power (loop/nest/if-else) but declare no forcing → flat stack scores 3★. Contains a product-decision on the L10 capstone. |
| `l2-scene` | **CONFIRMED P2.** long-counter CrossTrail paints the (4,0) bread as walkable path; CrossYourTurn chips walk into it instead of jumping. |
| `l9-cant-count` | **CONFIRMED P2.** plan-then-loop claims "variables" but toolbox `robot-home-loops` has no count block and no `gateCount` → count is decorative. Fix is blast-radius B (product decision). |
| `l10-palette` | **CONFIRMED P2.** L10 copy/outcomes promise Events/Conditionals/Variables the loops-only palette can't author. Product decision: truthful copy vs palette+stage redesign. |
| `l5-gaze-reroll` | **CONFIRMED P2.** `rollGaze()` fires only on mount (675), not in `reset()` → identical gaze replays across re-runs in a visit, contradicting shipped copy "random every run." |
| `l4-not-blank` | **CONFIRMED P2.** make-your-own-sink copy says "blank canvas / from scratch" but the per-project persisted canvas inherits the prior step's `flag→walk + when_drip→hop`. |
| `l1-jump-call` | **CONFIRMED P2.** Jump + Call sit in the shared `robot-home` Move category and are draggable from L1's first coding step, before their "new command" reveal. |

**None refuted.** Severity notes: `l6-geometry` treat as **P0** for the two loop steps if L6 is on the deploy branch; `l4-reset-overlay` is now half-done (only the engine hardening remains).

---

## 2. Ordered fix plan (worst-first; shared-root-cause engine fixes first)

### GROUP A — Engine (shared root cause; do these first)

#### A1 — `engine-seed` (P0). Seed the hat + make Reset restore the task's starting state.
Resolves: L1–L10 first-open blank canvas AND Reset-to-blank on every build task; the destructive-Reset half of **`l4-reset-overlay`**; the Reset-wipes-the-broken-plan problem on all debug tasks in L2/L3/L4/L5/L6/L7.

- **File 1 — `client/src/lib/blockly/seedProjects/magic-pet.seed.ts`**, inside `SEED_BY_PROJECT`, before the closing brace at line 149, add all ten tiny keys mapped to the existing `ROBOT_HOME_SEED` (lone green-flag hat):
  ```
  "tiny-l1-signal": ROBOT_HOME_SEED,
  "tiny-l2-kitchen": ROBOT_HOME_SEED,
  "tiny-l3-loops": ROBOT_HOME_SEED,
  "tiny-l4-events": ROBOT_HOME_SEED,
  "tiny-l5-conditionals": ROBOT_HOME_SEED,
  "tiny-l6-variables": ROBOT_HOME_SEED,
  "tiny-l7-nested": ROBOT_HOME_SEED,
  "tiny-l8-combine": ROBOT_HOME_SEED,
  "tiny-l9-synthesis": ROBOT_HOME_SEED,
  "tiny-l10-capstone": ROBOT_HOME_SEED,
  ```
- **File 2 — `client/src/components/workspace/AppLabPanel.tsx`**, `onReset` (lines 562-569): source the restore from the task's `starterBlocks` first, else the project seed; add `starterBlocks` to the deps.
  - Line 562 `const seed = SEED_BY_PROJECT[projectId];` → `const restore = starterBlocks ?? SEED_BY_PROJECT[projectId];`
  - Lines 563-569: replace `seed`→`restore` in the `if`/`load`.
  - Line 572 deps `}, [projectId, stageType]);` → `}, [projectId, stageType, starterBlocks]);` (`starterBlocks` is an in-scope prop).

- **Why safe / must-not-break:** robot-home/robo-big-day-out keys unchanged; those tasks have no `starterBlocks` so `restore` falls back to `SEED_BY_PROJECT` — identical to today. First-open debug tasks are unaffected (mount seeds the hat, then the starterBlocks effect at 668-681 clears + loads the starter → single hat). `restore as object` matches `Blockly.serialization.workspaces.load` signature. eval harness never imports the seed. **Blast radius B** (client logic).

#### A2 — `engine-forcing` (P1). Scope `masteryStars` to the run program (hat descendants).
Resolves: L3/L5/L7 loose-required-block bypass and stray-block over-count; hardens every `requireBlockType` check that B4 and C2 rely on.

- **File — `client/src/components/workspace/AppLabPanel.tsx`**, `masteryStars`, replace lines 103-106:
  ```
  const hats = (ws?.getTopBlocks(false) ?? []).filter((b) => HAT_TYPES.has(b.type));
  const inProgram = hats.flatMap((h) => h.getDescendants(false));
  const meaningful = inProgram.filter((b) => !b.isShadow() && !HAT_TYPES.has(b.type));
  const withinBudget = maxBlocks == null || meaningful.length <= maxBlocks;
  const hasRequired = require.every((t) => inProgram.some((b) => b.type === t));
  ```
- **Why safe / must-not-break:** `HAT_TYPES` (line 88) already includes `event_when_flag_clicked` (the hat every forced maze uses). For a clean solution the descendant set = `getAllBlocks` minus the already-filtered hat, so 3★ counts are byte-identical to today — no budget tightening. No-forcing levels short-circuit at line 102 and never reach the change. Single caller (line 502). Do A2 **before** B4/C2 so their added forcing is robust. **Blast radius B.** (Residual, out of scope: a required block connected-but-empty still passes — same limitation across the repo.)

### GROUP B — P1 per-lesson defects (un-winnable / actively mis-teaching)

#### B1 — `l6-geometry` (P1, P0-grade for the 2 loop steps). `client/src/data/projects/tiny-l6-variables.json`.
Make `dist == gateCount` on the 4 broken steps by shrinking the grid one tile (cols−1, target.x−1, drop the now-out-of-bounds rightmost top-row obstacle). Keep every gateCount and all kid copy.
- whats-a-variable: cols 3→2 (L112), target.x 2→1 (L120), remove obstacle `{x:2,y:0}` (L132-135).
- gather-a-few: cols 5→4 (L203), target.x 4→3 (L212), remove `{x:4,y:0}` (L230-233).
- loop-to-gather: cols 7→6 (L334), target.x 6→5 (L342), remove `{x:6,y:0}` (L370-373).
- how-many: cols 8→7 (L415), target.x 7→6 (L425), remove `{x:7,y:0}` (L456-459).
- **Why safe:** mirrors the already-correct fix-the-count / make-your-own-gather template (cols=gateCount+1, target.x=gateCount). Bottom row (y=1) stays a clear corridor so BFS still solves; `gateCount` unchanged so a move-only program still fails the gate. **Blast radius A** (content).

#### B2 — `l7-debug-wins` (P1). `client/src/data/projects/tiny-l7-nested.json`, fix-the-nest stageConfig (785-881).
Add `"crashOnWall": true,` (e.g. right after `"theme": "bookshelf",` L876). No other field changes.
- **Why safe:** with it, the buggy inner=3 starter crashes on the first over-climb → "try again"; the intended inner=2 solution has a wall-free path and still wins. `crashOnWall` is in `schema.ts:83` and already used by L1/L2/L3. **Blast radius A.**

#### B3 — `l5-debug-autopass` (P1). `client/src/data/projects/tiny-l5-conditionals.json`, fix-the-rule stealth (652-663).
Replace `"random": true, "lookProbability": 0.5` with `"pattern": [true, false, false]` (keep `guard`). Load-bearing requirement: `pattern[0] === true`.
- **Why safe:** beat 0 = looking → the backwards starter's `move right` is caught on move 1, every run (bug now fails deterministically); the swapped/correct solution advances one tile per loop turn for any pattern, so it still wins. Do **not** touch the other L5 stealth steps (they must keep `random`). `pattern` is `schema.ts:119` optional. **Blast radius A.**

#### B4 — `l8-sneak-static` (P1). `client/src/data/projects/tiny-l8-combine.json`, sneak-landing stageConfig (312-323). *(Depends on A2 for robust enforcement.)*
Replace the `pattern:[false,false,true]` inside `stealth` with `"random": true, "lookProbability": 0.5`, and add two **stageConfig top-level siblings of `stealth`** (not nested):
```
"requireBlockType": ["controls_if", "sensor_cat_looking"],
"forcingHint": "You got there! Now do it the SAFE way: use an if/else that senses the cat 👀",
```
- **Why safe:** mirrors L5's shipped make-your-own-sneak (same grid). `repeat 5 [tiptoe]` now scores 2★ → blocked; intended if/else solution has both blocks (in `robot-home-stealth` toolbox, toolbox.ts:459/464) → 3★. All fields in schema. **Blast radius A/B.** Optional P3: intendedSolution says "repeat 8" but hall is 5 tiles — correct to "repeat 5".

#### B5 — `l3-count-scene` (P1). Align teaching copy to the steps=7 model. Two files, ship together.
- **`client/src/components/concepts/scenes/tinyScenes.tsx`**, CountYourTurn (2073-2082): change title (L2075) "Count the crumbs" → "Count the steps up"; the visual (L2077) from 6× 🧀 to a 🪜 + 7× ⬆️ column; the repeat badge text (L2078) `6`→`7`; caption (L2080) "Count every crumb (6!)…" → "Count every step up to the stairs (7!)…".
- **`client/src/data/projects/tiny-l3-loops.json`**, big-check q3 (1057-1077): caption (L1060) "6 crumbs" → "7 steps up to the stairs 🪜"; correct label (L1063) `6`→`7`; distractor label (L1068) `3`→`6` with feedback (L1070) rewritten to "Count the steps… it's 7"; feedback (L1075) `"…best answer is "6"."` → `"…"7"."`.
- **Why safe:** board/intendedSolution/hints already say 7 and are untouched; the scene key is used only by count-it (grep-verified); exactly one `correct:true` option preserved. **Blast radius A.**

*(`l4-reset-overlay`: copy already in tree; its remaining destructive-Reset fix is delivered by **A1 Fix 2**. No separate step.)*

### GROUP C — P2 quality / pedagogy

#### C1 — `l5-gaze-reroll` (P2). `client/src/lib/blockly/stages/MazeStage.tsx`, `reset()` (930-931).
Insert `rollGaze();` between `gazeBeatRef.current = 0;` and `setGazeOpen(gazeAt(0));`.
- **Why safe:** guarded by `stealth?.random` (545) so non-stealth levels and the now-deterministic fix-the-rule (B3) are unaffected; the intended if/else solution wins on any roll. Strengthens anti-memorization for every random-gaze task (including the ones B4/C2 make random). **Blast radius A/B**, one line.

#### C2 — `l8l9l10-forcing` (P2). Add forcing to the REVIEW coding tasks only. *(Depends on A2. See PRODUCT DECISION on the L10 capstone below.)*
Per the census in the finding, into each task's `stageConfig` add `maxBlocks`, `requireBlockType:["controls_repeat_ext"]` (or `["controls_if","sensor_cat_looking"]` for stealth), and the matching forcingHint. Leave every sink task and every "make-your-own"/create task untouched.
- **L8 `tiny-l8-combine.json`:** recall-and-loop-landing `maxBlocks:3`; gather-landing `maxBlocks:3`; the-final-door `maxBlocks:4`; nest-landing `maxBlocks:4`; sneak-landing — **already covered by B4**.
- **L9 `tiny-l9-synthesis.json`:** plan-then-loop `maxBlocks:3` **(see C3 — do the C3 vars change instead/as well)**; weave-and-gather `maxBlocks:4`; nested-climb `maxBlocks:4`; sneak-the-last-hall → swap `pattern` for `random:true,lookProbability:0.5` + stealth requireBlockType + hint.
- **L10 `tiny-l10-capstone.json`:** recap-and-build-a-path `maxBlocks:3`; gather-treasures `maxBlocks:3`. make-your-own-adventure — leave open.
- **Why safe:** every intended solution's block count ≤ its maxBlocks (traced in finding); flat stacks exceed it; all fields already in `schema.ts` (100-102, 120-121). **Blast radius A/B.**

#### C3 — `l9-cant-count` (P2, blast-radius B win-logic). `client/src/data/projects/tiny-l9-synthesis.json`, plan-then-loop only. **PRODUCT DECISION (below).**
Make the "variables" claim real (mirror L6's loop+count): task `toolbox` `robot-home-loops`→`robot-home-vars`; in stageConfig add `"gateCount": 5, "varLabel": "Crumbs"`; instruction names the block ("put 🍞 add 1 to Crumbs INSIDE your loop…the door opens at 5"); intendedSolution → `repeat 5 [ move right, 🍞 add 1 ], then move right`.
- **Why safe:** per-task toolbox override honored (ProjectWorkspacePage.tsx:829-831); other L9 tasks keep their toolbox; gateCount/varLabel in schema (90-91). Sibling weave-and-gather has the same decorative-variables defect — flag, same treatment. **Blast radius B.**

#### C4 — `l2-scene` (P2). `client/src/components/concepts/scenes/tinyScenes.tsx`, long-counter scenes (no JSON change).
- CrossTrail: remove `[4,0]` from `path` (L1953); add `[4,0]` to `bread` (L1957) so the array holds all 16 board obstacles.
- CrossYourTurn: chips (L1973) `["➡️","⬆️","➡️","⬆️","➡️","⬆️","➡️","➡️"]` → `["➡️","⬆️","➡️","⬆️","➡️","⬆️","⤴️"]`, and color the `⤴️` chip purple (`background: a === "⤴️" ? "#9b6bff" : "#4EA1FF"`).
- **Why safe:** presentational only; board/gate/win unchanged; both scene keys referenced only by this task. **Blast radius A.** Verify by screenshot (typecheck won't catch a wrong emoji/coord).

#### C5 — `l1-jump-call` (P2). Progressive disclosure via per-step toolboxes (do NOT mutate `TOOLBOX_ROBOT_HOME`).
- **`client/src/lib/blockly/toolbox.ts`:** add `TOOLBOX_ROBOT_HOME_MOVES` (Start + Move[up,right,down,left]) and `TOOLBOX_ROBOT_HOME_JUMP` (…+movement_jump); register `"robot-home-moves"` and `"robot-home-jump"` in `TOOLBOXES_BY_NAME` (602-613).
- **`tiny-l1-signal.json`:** project default (L9) `robot-home`→`robot-home-moves`; jump-over add `"toolbox":"robot-home-jump"`; **big-crossing add `"toolbox":"robot-home"` (REQUIRED — it needs move+jump+call)**; call-for-pib keeps `robot-home`.
- **Why safe:** `TOOLBOX_ROBOT_HOME` untouched → 5 other lessons unaffected; schema toolbox is `z.string().optional()`. **Load-bearing risk:** if big-crossing's `robot-home` override is omitted it inherits moves-only and loses Jump+Call → step becomes unsolvable. **Blast radius A** (+ additive consts).

#### C6 — `l4-not-blank` (P2). `client/src/data/projects/tiny-l4-events.json`, make-your-own-sink — reword 4 false "blank/from-scratch" phrases (L652, L699, L700, L701) to the "open create / make sure all three rules are there" convention used by the other create steps.
- **Why safe:** copy-only (`z.string()` fields); intended solution + win logic unchanged. Do NOT reintroduce "blank." **Blast radius A.**

#### C7 — `l10-palette` (P2). `client/src/data/projects/tiny-l10-capstone.json` — truthful copy. **PRODUCT DECISION (below).**
outcomes.concepts (17-23) `["Loops","Events","Conditionals","Variables","Nested Loops"]` → `["Loops","Nested Loops"]`; subtitle (L4) drop "everything you learned" → "your moves and loops"; make-your-own-adventure hint (L262) "Use any powers." → "Use your loops."; optionally drop "variables" from gather-treasures conceptIds (L156).
- **Why safe:** do NOT touch `toolbox.ts` (`robot-home-loops` shared by L3/L7/L8/L9). Content-only. **Blast radius A.**

---

## 3. Verify-after checklist (eval alone is INSUFFICIENT — trace by hand)

**Always after any change:** `pnpm typecheck` + `pnpm build`; for any JSON edit `pnpm validate:lessons`. All are static/prod-safe (no DB/AI). `scripts/eval-lesson.mjs` only checks static reachability/forcing fields — it does NOT simulate the stage, gaze, gate, or forcing gate, so it cannot catch B1/B3/B4/l5/l7 defects. Everything below must be **hand-traced against the stage + win logic**, not just eval.

- **A1:** Hand-trace 3 paths in code: (a) first-open tiny-l1 `what-is-a-command` → mount loads ROBOT_HOME_SEED → snap Move-right under hat → `generateRunCode` (strict) finds 1 hat → win. (b) Reset non-debug task → restores lone hat. (c) Reset a debug task (tiny-l2 broken-plan) → restores its starter (own hat), NOT blank, NOT double-hat. Confirm robot-home Reset unchanged.
- **A2:** After edit run `pnpm typecheck` (confirms `getTopBlocks`/`getDescendants` type-check on blockly@12.5.1). Trace L3 build-stairs with a LOOSE `controls_repeat_ext` → `hasRequired=false` → 2★ → win blocked. Trace a CLEAN L5 if/else and L3 `repeat{up,up}` (maxBlocks:3) → still 3★.
- **B1:** For each of the 4 steps, trace start.x=0 → gateCount `move right` → lands on target.x AND varRef≥gateCount → win. Confirm y=1 corridor clear (BFS still solves). `node scripts/eval-lesson.mjs tiny-l6-variables` should still PASS (solvability), then hand-confirm dist==gateCount.
- **B2:** Trace inner=3 starter → crash on first over-climb → "try again". Trace inner=2 fix → wall-free path → win.
- **B3:** Trace `pattern:[true,false,false]`: backwards starter caught on move 1 (deterministic loss); swapped solution wins for the pattern.
- **B4:** Trace `repeat[tiptoe]` → reaches target but 2★ → blocked; intended if/else → 3★. Requires A2 in place for the loose-block edge; confirm `robot-home-stealth` exposes both required blocks.
- **B5:** Read-trace: no artifact now says 6; scene + big-check reward 7; build `repeat 7` mentally against board → win. Screenshot the CountYourTurn scene (visual: ⬆️×7 + 🪜, badge "7").
- **C1:** Manual sanity: run one L5 stealth task twice, confirm gaze differs run-to-run and the tiptoe rhythm isn't visibly disrupted.
- **C2:** For each edited task trace intended block count ≤ maxBlocks (3★) and flat-stack > maxBlocks (2★ → nudge). Confirm sink/create tasks untouched.
- **C3:** Trace `repeat 6 [move right]` (no add) → reaches door but var=0 < gateCount 5 → door LOCKED (no win); intended `repeat 5 [move,add]; move` → win.
- **C4:** Screenshot both long-counter scenes: (4,0) now renders 🍞 bread wall; chips end in a purple ⤴️ jump.
- **C5:** Verify each L1 step's intendedSolution blocks are in its resolved palette. **Double-check big-crossing has `"toolbox":"robot-home"`** (else Jump/Call missing). Confirm 5 other `robot-home` lessons still open.
- **C6 / C7:** Read the reworded copy against the actual runtime canvas / palette — no phrase promises a block/state that isn't there.

---

## 4. Product decisions to flag for the human

1. **L10 capstone forcing (C2 recap-and-build-a-path + gather-treasures) and palette truthfulness (C7).** Two coherent options — pick one intent: **(a) Truthful-copy path (C7, recommended, blast A):** L10 stays a loops-only capstone; trim outcomes/subtitle to Loops + Nested Loops; forcing on the two loop steps is defensible since their instructions say "loop." **(b) True cumulative capstone:** rebuild L10 stages to host a cat/toy/drip/gateCount so Events/Conditionals/Variables blocks are live — a stage + palette redesign, out of scope for a minimal fix. If (b) is chosen, skip C7's copy trim. The two L10 forcing additions in C2 are the most debatable if the capstone is meant to be fully open "make your own" — drop them if that is the intent (their instructions still say "loop," so forcing is the safer default).

2. **L9 `l9-cant-count` (C3) — blast-radius B win-logic change.** Making the count real changes plan-then-loop's win condition (adds a locked door 🔒/🔓 gated on gateCount=5). Confirm that is desired vs the lower-effort alternative (drop "variables" from conceptIds and strip all "count" language), which preserves win logic but guts the loop+count synthesis the step exists to teach. Same call applies to sibling weave-and-gather.

3. **`l4-reset-overlay` Option B is now A1 Fix 2** — already folded in. No separate decision, but note A1 Fix 2 changes shared `onReset` behavior for all tasks that ship `starterBlocks` (the ~10 debug tasks). Confirm "Reset restores the task's starting/broken program" is the intended semantics (it is, per the debug-lesson design).