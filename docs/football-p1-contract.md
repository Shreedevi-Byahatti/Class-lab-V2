# P1 BUILD CONTRACT — "World Cup: Penalty Shootout" (variables, G3–5) — LOCKED

**Status:** FINAL. Implement verbatim. Local-only, branch `agent/*`, no PR to the deploy
branch. Blast radius **B** (new stage type + logic + lessons). Produced by an 8-agent
design→synthesize→adversarial-verify→finalize workflow; **21 findings resolved, 0 P0**.
Every engine claim cites a `file:line` verified during design.

**Locked spine (do not relitigate):** deterministic keepers (no RNG in P1; `seed` reserved
for P2); reporters reuse `GOAL_COUNT="GoalCount"` (`blocks-football.ts:57`); there is **no
`set myScore`/`set rivalScore`/`set round` block** (the whole write-cheat class is
unbuildable by construction); **4 playable lessons, L4 is a real best-of-5**; verb/opcode
prefix `shootout_`/`rt.*`; reading reporters is P3, never a P1 forcing gate.

---

## (A) `shootoutSim.ts` — pure logic (CLONE of `pitchSim.ts`)

No React/DOM/timers, **erasable type annotations only** (no enums/namespaces) so
`scripts/shootout-playtest.mjs` can type-strip and import the real file (`football-playtest.mjs:52`).
`toInt` reused verbatim (`pitchSim.ts:181-184`). `createShootoutSim(config)` clamps
`goalTarget≥1`, `totalRounds≥1` (mirrors `pitchSim.ts:190-191`), keeps private `aimHistory:Aim[]`.

**Structural anti-cheat:** the ONLY path that raises `myScore` is a genuine goal inside
`shoot()`. No absolute-write block → pitch's `singleGoalChanges` detector (`pitchSim.ts:211,251`)
is unnecessary — "reach the target" IS proof the aim+power variables did the work, and the
deterministic keeper makes each cheat lose by enumeration.

### State + type
```ts
export type Aim = "left" | "centre" | "right";
export type Outcome = "goal" | "save" | "miss" | "none";
export type SaveReason = "soft" | "blocked" | null;   // (finding #8) which variable failed

export type ShootoutSim = {
  readonly aim: Aim;              // default "centre"  (un-aimed ⇒ dead centre)
  readonly power: number;         // default 0, clamped [0, powerMax]  (un-powered ⇒ soft)
  readonly myScore: number;       // GENUINE goals; only shoot() raises it
  readonly rivalScore: number;    // 0 in tally mode
  readonly round: number;         // kicks taken (0-based; board shows round+1)
  readonly saves: number;         // keeper stops (P2 hook; tracked now)
  readonly won: boolean;          // BOARD win = worker halt signal (=== isSolved())
  readonly matchOver: boolean;    // won OR lost OR regulation decided — shoot() no-ops after
  readonly lastOutcome: Outcome;  // stage flash + P2 event hook
  readonly saveReason: SaveReason;// set on a save; null otherwise
  readonly genuineGoals: number;  // === myScore by construction (forward-compat brace)
  setAim(dir: Aim): void; setPower(n: number): void; changePower(n: number): void;
  shoot(): void; reset(): void; isSolved(): boolean; forcingSatisfied(): boolean;
};
```

### Deterministic keeper
```
keeper = { cover, minPower, maxPower, climb }
//  cover:  "none"|"left"|"centre"|"right"|"mirror"  (which lane is defended)
//  minPower (default 4), maxPower (default 9)        (the scoring band)
//  climb (default 0)                                 (band rises each kick)
```
`"mirror"` is DEFINED but used by NO P1 lesson (L4 uses `"centre"` per finding #7); kept for P2/harness.

### `resolveShot(aim, power, kickIndex)` → `{outcome, saveReason}`
```
lo = minPower + climb*kickIndex ;  hi = maxPower + climb*kickIndex
if (power < lo) return {outcome:"save", saveReason:"soft"};    // too soft — gathered
if (power > hi) return {outcome:"miss", saveReason:null};      // skied / wide
zone = keeperZone(kickIndex)
if (zone !== "none" && aim === zone) return {outcome:"save", saveReason:"blocked"}; // guessed lane
return {outcome:"goal", saveReason:null};                      // in-band AND out-aimed

keeperZone(kickIndex):
  if (cover === "mirror") return kickIndex === 0 ? "centre" : aimHistory[kickIndex-1];  // (P2)
  return cover;
```
Defaults load-bearing: `power:0 < minPower` and `aim:"centre"` ⇒ a kid who never sets a
variable shoots a save. `saveReason` tells the stage WHICH variable to change (finding #8).

### `shoot()` (best-of-5 + sudden death)
```
if (matchOver) return;                        // over-long loops = safe no-ops
kickIndex = round
r = resolveShot(aim, power, kickIndex); aimHistory.push(aim)
lastOutcome = r.outcome; saveReason = r.saveReason
if (r.outcome === "goal") { myScore++; genuineGoals++; } else if (r.outcome === "save") saves++
round++
if (winMode === "tally") { if (myScore >= goalTarget) won = matchOver = true; return; }
// shootout mode: rival kicks this round (deterministic)
rivalGoal = inSuddenDeath ? rivalSuddenDeathScores : !!(rivalPlan?.[kickIndex])
if (rivalGoal) rivalScore++
if (inSuddenDeath) {
  if (r.outcome === "goal" && !rivalGoal) won = matchOver = true       // kid wins SD
  else if (rivalGoal && r.outcome !== "goal") matchOver = true          // kid loses SD
  return                                                                // else tied → continue
}
left = totalRounds - Math.min(round, totalRounds)
if (myScore > rivalScore + left) won = matchOver = true                 // clinched
else if (rivalScore > myScore + left) matchOver = true                  // lost early
else if (round >= totalRounds) {
  if (myScore > rivalScore) won = matchOver = true
  else if (myScore < rivalScore) matchOver = true
  else if (suddenDeath) inSuddenDeath = true                            // tie → SD
  else matchOver = true
}
```
`rivalSuddenDeathScores` defaults **false** (winnable SD). SD is sim-only / forward-compat in
P1 (finding #18): no live L4 solution reaches it; the harness proves the branch via a tie config.

### `forcingSatisfied()`
```ts
forcingSatisfied() {
  if (winMode === "shootout") return won && genuineGoals === myScore;
  return myScore >= goalTarget && genuineGoals === myScore;   // tally
}
```
`genuineGoals === myScore` is structurally always true in P1 — the forward-compat brace for the
day P2/P3 adds any `myScore` mutator. No `set score` hole, no loop-count residual → airtight.

### `getResult()` in the stage — NEW mapping (NOT byte-for-byte pitch; finding #17)
```
if (sim.forcingSatisfied()) return "win";
if (sim.won || sim.matchOver) return "unforced";   // won-wrong-way OR genuine LOSS → same UX
return "running";
```
An honest loss (`matchOver && !won`) maps to `"unforced"` → `AppLabPanel.tsx:584-595` shows the
step's `forcingHint`, task incomplete. Celebration gated on `forcingSatisfied()`, never `won`
(pitch discipline `PitchStage.tsx:77-87,151`).

### `ShootoutStage.tsx` paint beyond `PitchStage.tsx`
- **Two scoreboards** (`myScore`, `rivalScore` — latter only in shootout mode) + a round pip row (paints `round+1`).
- **A POWER METER** (finding #5): gauge showing current `power` + the active band `[lo,hi]` for the current kick as a green zone; in L3 it visibly climbs each kick.
- **Four-way outcome flash** off `lastOutcome`+`saveReason` (finding #8): goal→"GOOOAL!"; save/soft→"Too soft — caught!"; save/blocked→"Keeper guessed your side!"; miss→"Over the bar!".
- Reuse measured-px 4-side geometry (`PitchStage.tsx:162-254`), fresh-sim-per-config remount (`:53-57`), COLOR green (`:262`).

---

## (B) `blocks-shootout.ts` — every P1 block (CLONE `blocks-football.ts`)

Side-effect module (`export {}`). `COLOR_SHOOT="#2f9e44"`. Reuse `GOAL_COUNT="GoalCount"`
(`blocks-football.ts:57`) for reporters. Number inputs `.setCheck("Number")` + `math_number` shadow.

| opcode | label | kind | inputs / shadow | generator emits | output |
|---|---|---|---|---|---|
| `shootout_set_aim` | `🎯 set aim to [◀ left/⏺ centre/right ▶ ▾]` | statement | `FieldDropdown AIM=[["◀ left","left"],["⏺ centre","centre"],["right ▶","right"]]` | `await rt.setAim("<AIM>");\n` | — |
| `shootout_set_power` | `💪 set power to [N]` | statement | value NUM check "Number", shadow **5** | `await rt.setPower(${N\|\|"0"});\n` | — |
| `shootout_change_power` | `💪 change power by [N]` | statement | value NUM check "Number", shadow **1** | `await rt.changePower(${N\|\|"0"});\n` | — |
| `shootout_shoot` | `⚽ shoot!` | statement | dummy | `await rt.shoot();\n` | — |
| `shootout_my_score` | `⚽ my score` | reporter | dummy | `[(await rt.myScore()), 1]` | **GoalCount** |
| `shootout_rival_score` | `🧤 rival score` | reporter | dummy | `[(await rt.rivalScore()), 1]` | **GoalCount** |
| `shootout_round` | `🔢 round` | reporter | dummy | `[(await rt.round()), 1]` | **GoalCount** |
| `shootout_saves` | `🧤 saves` | reporter | dummy | `[(await rt.saves()), 1]` | **GoalCount** |
| `shootout_power` | `💪 power` | reporter | dummy | `[(await rt.power()), 1]` | **GoalCount** |

Statement blocks clone `football_change_score` (`blocks-football.ts:74-83`); reporters clone
`football_score` (`:103-114`, `Order.ATOMIC=1`). Reporters are `GoalCount` (not `Number`) so
Blockly's checker physically bars them from a loop `TIMES` or power `NUM` input, while
`logic_compare` still lets `my score` compare vs `rival score` (`blocks-football.ts:29-56`).
**Reporters + `change_power` are defined but reporters are NOT surfaced in any P1 toolbox** (P2/P3).
**No `set myScore`/`set rivalScore`/`set round` opcode exists.** Hat: P1 reuses
`event_when_flag_clicked` (`toolbox.ts:676`); rich event hats are P2.

---

## (C) `ShootoutConfig` — EXTEND `schema.ts`

Append `"shootout"` to `STAGE_TYPES` (`:60`), add `shootout: ShootoutConfig` to
`STAGE_CONFIG_SCHEMAS` (`:444-457`), `.strict()`. Task validation routes through the existing
`.superRefine` (`:617-636`).

| field : type | default | forcing |
|---|---|---|
| `winMode: z.enum(["tally","shootout"]).optional()` | "tally" | ✔ |
| `goalTarget: z.number().int().positive().optional()` | 3 | ✔ |
| `totalRounds: z.number().int().positive().optional()` | 5 | ✔ |
| `keeper: z.object({ cover: z.enum(["none","left","centre","right","mirror"]).optional(), minPower: z.number().int().optional(), maxPower: z.number().int().optional(), climb: z.number().int().nonnegative().optional() }).strict().optional()` | — | ✔ |
| `rivalPlan: z.array(z.boolean()).optional()` | — | ✔ |
| `rivalSuddenDeathScores: z.boolean().optional()` · `suddenDeath: z.boolean().optional()` | false · true | ✔ |
| `powerMax: z.number().int().positive().optional()` | 10 | ○ |
| `seed: z.number().int().optional()` | — RESERVED P2 | (P2) |
| `goalSide: z.enum(["right","top","left","bottom"]).optional()` · `keeperName: z.string().optional()` | — | ○ |
| `maxBlocks` / `requireBlockType` / `forcingHint` (identical trio to `PitchConfig` `:368-370`) | — | ✔ |

**`.superRefine` guards (apply the SAME defaults the sim uses, then):**
```
mp = keeper?.minPower ?? 4;  MP = keeper?.maxPower ?? 9;  clb = keeper?.climb ?? 0;  cap = powerMax ?? 10
kicks = winMode === "shootout" ? (totalRounds ?? 5) : (goalTarget ?? 3)
1. winMode "shootout" ⇒ rivalPlan present AND rivalPlan.length === (totalRounds ?? 5)   // ["rivalPlan"]
2. winMode "tally"    ⇒ goalTarget present                                              // ["goalTarget"]
3. mp <= MP                                                                              // ["keeper","minPower"]
4. if (clb > 0)  mp + clb*(kicks-1) <= cap                                               // ["keeper"]
```
Guard #4 only runs when `climb>0` and keys on `totalRounds` in shootout mode → no NaN false-reject
of L4. Modeled on the pizza refines (`schema.ts:408-441`).

---

## (D) Act-1 arc — 11 steps in `world-cup-penalties.json` (finding #9)

Project header: `"stage":"shootout"`, `"sidebarMode":"stepFocus"` (routes via `SproutSidebar`).
Every coding step names its required block in the instruction (strict-forcing rule); G3 captions
≤14 words; every coding step carries `hints/success/intendedSolution/difficulty/teacherNote/toolbox`.

| # | id | stepType | stageType | toolbox | teaches |
|---|---|---|---|---|---|
| 1 | `kickoff` | story | teach | — | Hook: your run ends on penalties |
| 2 | `learn-aim-power` | teach | teach | — | aim = **choice box**, power = **number box** |
| 3 | `first-firm-shot` (L1) | practice | shootout | shootout-1 | SET a number (`power`) |
| 4 | `place-it-past-the-keeper` (L2) | practice | shootout | shootout-2 | SET an enum (`aim`) |
| 5 | `group-check` | checkpoint | teach | — | MCQ: set-vs-change, aim-vs-power |
| 6 | `learn-change` | teach | teach | — | power box **remembers** 3→5→7 |
| 7 | `raise-your-game` (L3) | practice | shootout | shootout-3 | CHANGE a number |
| 8 | `learn-shootout` | teach | teach | — | best-of-5, two scoreboards, SD |
| 9 | `qualify` (L4) | guided | shootout | shootout-4 | COMBINE aim+power, best-of-5 |
| 10 | `qualified` | celebrate | teach | — | Act-1 win + cliffhanger |

Teach beats (2,6,8) use `stageType:"teach"` + `theory.beats` `type:"concept"` (like `football-cup.json`
`learn-variable`). Frame explicitly: "🎯 aim is a **choice box**; 💪 power is a **number box** you set AND change."
Step 6 shows the meter climbing **3→5→7** (persistence before L3). `group-check` MCQ: one `correct:true`,
`feedback` on every option; distractors test set-vs-change and aim-vs-power.

### L1 · `first-firm-shot` — SET a number — shootout-1
```json
{ "winMode":"tally", "goalTarget":3,
  "keeper":{"cover":"none","minPower":4,"maxPower":10},
  "goalSide":"right", "keeperName":"Keeper Kova",
  "requireBlockType":["shootout_set_power","shootout_shoot"],
  "forcingHint":"A soft tap gets caught! Use 💪 set power to 5, then ⚽ shoot 3 times." }
```
Intended: `set power to 6` → `repeat 3 [shoot!]`. `maxPower:10` = no miss ceiling in lesson 1
(any power∈[4,10] scores). Cheats: no power → 0<4 → 3 saves → 0; power 2 → save. `cover:"none"` so
aim irrelevant (and absent from shootout-1).

### L2 · `place-it-past-the-keeper` — SET an enum — shootout-2
```json
{ "winMode":"tally", "goalTarget":3,
  "keeper":{"cover":"centre","minPower":4,"maxPower":9},
  "goalSide":"top", "keeperName":"Keeper Kova",
  "requireBlockType":["shootout_set_aim","shootout_set_power","shootout_shoot"],
  "forcingHint":"Keeper Kova guards the middle! Use 🎯 set aim to left AND 💪 set power to 5, then shoot." }
```
Intended: `set power 6` → `set aim left` → `repeat 3 [shoot!]`. Cheats: centre/unset aim → `blocked`
save; off-centre but unset power → `soft` save. Only off-centre ∧ in-band scores.

### L3 · `raise-your-game` — CHANGE a number — shootout-3 (NO `maxBlocks`)
```json
{ "winMode":"tally", "goalTarget":3,
  "keeper":{"cover":"centre","minPower":3,"maxPower":5,"climb":2},
  "goalSide":"left", "keeperName":"Keeper Kova",
  "requireBlockType":["shootout_change_power","shootout_shoot"],
  "forcingHint":"The keeper jumps higher each kick! Start 💪 set power to 3, then 💪 change power by 2 before each ⚽ shoot." }
```
`starterBlocks`: `set aim left` + `set power to 3` pre-placed above an empty `repeat 3`. Bands (climb 2):
kick0 `[3,5]`, kick1 `[5,7]`, kick2 `[7,9]`. Intended: `repeat 3 [shoot!; change power by 2]` → powers
3,5,7 all in-band → 3 goals. No fixed power clears all three (`[3,5]∩[5,7]∩[7,9]=∅`). Unrolled distinct
`set power` (3,5,7) would score at the sim → blocked STATICALLY by `requireBlockType:["shootout_change_power"]`
(no change → 2★ → `forced&&stars<3` incomplete, `AppLabPanel.tsx:128-129,563-571`). `maxBlocks` **absent**.

### L4 · `qualify` — COMBINE + best-of-5 — shootout-4 (fixed-centre keeper; loop is the tool)
```json
{ "winMode":"shootout", "totalRounds":5,
  "keeper":{"cover":"centre","minPower":4,"maxPower":9},
  "rivalPlan":[true,true,true,false,false],
  "rivalSuddenDeathScores":false, "suddenDeath":true,
  "goalSide":"bottom", "keeperName":"Keeper Kova",
  "requireBlockType":["shootout_set_aim","shootout_set_power","shootout_shoot"],
  "forcingHint":"Beat the rival! Keeper Kova guards the middle — 🎯 aim to a side, 💪 set a firm power, and ⚽ shoot all 5." }
```
Rival 3/5. Intended: `set aim left` + `set power 6` + `repeat 5 [shoot!]` → kid 5, rival 3 → win
(clinches kick 5; even dropping one wins 4–3). The loop from L3 is **rewarded**. NO `maxBlocks` (both loop
and unrolled 5-kick solves must complete). Cheats: centre/unset aim → 5 blocked saves → loss → `unforced`;
soft/`power 10` → loss. No Decide/Scoreboard preview (P3). SD is harness-only.

---

## (E) Toolboxes `shootout-1..4` — EXTEND `toolbox.ts` (+ `TOOLBOXES_BY_NAME:898,912`)

Byte-pattern-identical to `TOOLBOX_FOOTBALL_1` (`:669-708`). Progressive reveal, one new block per step,
no inert blocks.
- **SHOOTOUT_1** (L1): `⚡ Start` `#FFAB19` (`event_when_flag_clicked`) · `🎯 Shoot` `#2f9e44` (`shootout_set_power` shadow 5, `shootout_shoot`) · `🔁 Loops` `#0FBD8C` (`controls_repeat_ext` shadow TIMES 3). *(No set_aim.)*
- **SHOOTOUT_2** (L2) = 1 **+ `shootout_set_aim`**.
- **SHOOTOUT_3** (L3) = 2 **+ `shootout_change_power`** shadow 1. No 🧮 Math.
- **SHOOTOUT_4** (L4) = 2's blocks + `🔁 Loops` shadow TIMES 5. *(No change_power; no Scoreboard/Decide.)*

Register `"shootout-1".."shootout-4"` in `TOOLBOXES_BY_NAME` (`:912-914`).

---

## (F) Forcing-proof plan — the headless gate

`eval-lesson.mjs:43` only asserts a forcing FIELD is present; it never simulates a cheat (why mazes
needed `nest-check.mjs`). Two parts:

### Part 1 — `scripts/shootout-playtest.mjs` (dynamic; CLONE `football-playtest.mjs`)
Imports the REAL `shootoutSim.ts` (type-strip, `:52`). `runProgram` wires a mock `rt` to a fresh sim,
replicates halt-on-win: `shoot` calls `sim.shoot()` **then** `if (sim.won) throw STOP` (mutation before
check, `:83`). `setAim/setPower/changePower` do NOT halt; reporters sync reads. Non-zero exit on failure.

| puzzle | intended → assert | cheat battery → each FAIL |
|---|---|---|
| L1 (enumerate aim×power 0..10) | `set power 6; ×3 shoot` → `myScore===3 ∧ forced` | `forced===true` for EXACTLY power∈[4,10] (any aim); false for [0,3] |
| L2 | `power 6; aim left; ×3 shoot` → `myScore===3` | every cell not (aim≠centre ∧ power∈[4,9]) → `myScore<3 ∧ !forced` |
| L3 (climb; sweep OFF-CENTRE) | `power 3; ×3 (shoot; change +2)` → `myScore===3` | `aim left; power k; ×3 shoot` ∀k∈0..10 → `myScore<3 ∧ !forced` |
| L4 (shootout) | `aim left; power 6; ×5 shoot` → `won ∧ forced` | centre aim → loss; soft/power10 → loss; **+ a tie config** → SD engages, varied SD goal → `won===true` |

### Part 2 — `scripts/shootout-toolbox-check.mjs` (static source-grep + JSON audit — finding #16)
NOT Blockly introspection. 1) no `shootout_set_my_score/…_rival_score/…_round` opcode registered;
2) every reporter `setOutput(true, GOAL_COUNT)`, no reporter `"Number"`; 3) `set_power`/`change_power`
NUM inputs `.setCheck("Number")`; 4) every playable task's `requireBlockType` names a block present in
that task's toolbox contents.

### Gates before "done" (blast radius B)
`pnpm typecheck` + `pnpm build` + `pnpm validate:lessons` + `node scripts/shootout-playtest.mjs` +
`node scripts/shootout-toolbox-check.mjs`. **`eval-lesson.mjs` is advisory** (finding #21): it emits the
SAME empty-rail/no-scene-demo FAILs the shipped `football-cup` already does (11 FAILs — those rules
target Tiny ConceptBeats). Run for completeness signal; NOT a blocker.

---

## Wiring ledger — every verb touches 3 files in lockstep

**9 rt verbs:** `setAim, setPower, changePower, shoot` (action) · `myScore, rivalScore, round, saves,
power` (reporters — defined, not surfaced in P1).

- **EXTEND `worker-runtime.ts`** (after `:108`): 9 `rt` verbs (clone `setScore`/`score` `:96-108`). Mutators/`shoot`: `rpc(...)`; reporters: `rpc<number>(...)`.
- **EXTEND `worker.ts`**: 9 optional `StageHandlers` members (after `:97`); 9 dispatch cases (after `:465`). `shoot` posts `{type:"stop"}` when `stage.isSolved?.()` AFTER the mutation (clone `changeScore` `:439-443`); `setAim/setPower/changePower` just `reply()`; reporters `reply(sync read)`.
- **NEW `ShootoutStage.tsx`** (CLONE `PitchStage.tsx`): 9 handlers (`:89-130`), NEW `getResult`, fresh-sim-per-config remount (`:53-57`), 4-side geometry (`:162-254`); two scoreboards + power meter + four-way flash.
- **NEW files:** `shootoutSim.ts`, `blocks-shootout.ts`, `scripts/shootout-playtest.mjs`, `scripts/shootout-toolbox-check.mjs`, `data/projects/world-cup-penalties.json`.
- **EXTEND:** `schema.ts` (ShootoutConfig + `"shootout"` in `STAGE_TYPES:60` + `STAGE_CONFIG_SCHEMAS:444`); `registry.tsx` (`StageType:23`, `KNOWN_STAGES:35`, `hasGetResult:66`); `toolbox.ts` (4 toolboxes + `:912`); `AppLabPanel.tsx` (import + `stageType==="shootout"` mount beside pitch `:1101`); `SproutSidebar.tsx` (branch beside pitch `:565` + `"shootout"` in padding-exempt list `:463`); **`LessonSidebar.tsx` (`"shootout"` in BOTH unions `:154` and `:216`** — finding #14, else `SproutSidebar:565` fails TS2367); `index.json`.
- **NOT `ShellSidebar.tsx`** — verified: only `scavenge`/`workshop`/`cockpit` (`:78-80`), no pitch branch.

Net new: 1 stage type, 4 clone files + 1 static-audit script, 9 rt verbs, 9 blocks, 1 schema config, 4 toolboxes. No new engine mechanism.

---

## (G) Implementation order (dependency-sequenced) — `pnpm typecheck` after each engine step

1. `shootoutSim.ts` (NEW, no deps). Erasable-types-only.
2. `scripts/shootout-playtest.mjs` (NEW, imports #1). **Run now** — validate the sim before any UI. Iterate band/rival knobs here.
3. `schema.ts` (EXTEND): ShootoutConfig + STAGE_TYPES + STAGE_CONFIG_SCHEMAS + corrected `.superRefine`.
4. `blocks-shootout.ts` (NEW): 9 blocks + generators + GOAL_COUNT.
5. `scripts/shootout-toolbox-check.mjs` (NEW): Part-2 checks (run last / skip-if-absent for JSON checks).
6. `worker-runtime.ts` (EXTEND): 9 rt verbs.
7. `worker.ts` (EXTEND): 9 StageHandlers members + 9 dispatch cases (halt-on-win on `shoot` only).
8. `ShootoutStage.tsx` (NEW, CLONE `PitchStage.tsx`): handlers + getResult + power meter + two scoreboards + four-way flash.
9. `registry.tsx` (EXTEND): StageType, KNOWN_STAGES, hasGetResult.
10. `toolbox.ts` (EXTEND): TOOLBOX_SHOOTOUT_1..4 + TOOLBOXES_BY_NAME.
11. `AppLabPanel.tsx` (EXTEND): import + `stageType==="shootout"` mount branch (`:1101`).
12. `SproutSidebar.tsx` (EXTEND): shootout mount branch (`:565`) + padding-exempt (`:463`).
13. `LessonSidebar.tsx` (EXTEND): `"shootout"` into both unions (`:154`,`:216`) — before the first full typecheck.
14. `world-cup-penalties.json` (NEW): the 11-step arc (§D) + all completeness fields + L3 `starterBlocks`.
15. `index.json` (EXTEND): append `"world-cup-penalties"`.
16. Gates (§F).

---

## (H) Residual risks / build-time watchpoints
- **W1** SD is sim-only in P1 (finding #18) — don't market it as a live L4 beat.
- **W2** Variable lifecycle: P1 = SET (L1 power/L2 aim) + CHANGE (L3 power); READ = P3. Teach copy MUST frame "aim = choice box, power = number box".
- **W3** `eval-lesson` advisory FAILs (finding #21) — don't chase into the P1 gate. Optional: register facets in `concept-facets.json` to quiet WARNs.
- **W4** Loss vs wrong-way both → `unforced` — confirm each `forcingHint` reads sensibly for a loss.
- **W5** Power meter is load-bearing pedagogy (finding #5) — band must render per-kick incl. L3 climb; verify in the user's visual playtest (auth-gated, no headless screenshot).
- **W6** CSS `zoom`↔Blockly drag (CLAUDE.md §7) — sanity-check BlockLab drag.
- **W7** Emoji glyphs (🎯💪⚽🧤🔢) are OS-native — do NOT bundle an emoji font (CLAUDE.md §7).
- **Tunable knobs (harness-confirm before ship):** L1–L3 bands + L4 rivalPlan are hand-traced; the empty-intersection (L3) and 5–3 clinch (L4) are what the sweep verifies. L4 keeper `centre` (sim-forces aim) vs a side keeper (only static-forces aim, weaker) — keep `centre`.
</content>
