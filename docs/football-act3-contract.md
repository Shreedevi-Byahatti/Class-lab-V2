# ACT 3 BUILD CONTRACT — "World Cup: Penalty Shootout" · The Mind-Reader (read-and-react conditionals, G3–5) — LOCKED

**Status:** FINAL, implementable. Branch `agent/football-shootout`, local-only. **Blast radius
B** (NOT purely additive — the P0 fix edits the sim's `shoot()` path). Produced by an 8-agent
design→verify workflow; **1 P0 (caught + fixed + proven headless) + 9 findings resolved.**
P1 (L1–L4) + P2 (L5–L8) proven byte-identical against the patched sim. NOT the AI kit (P4-later).

## The P0 the adversarial pass caught (do not skip)
The naive "stateless-handler theorem" was FALSE: a kid can UNROLL multiple shoots in ONE
`when-whistle` handler (`set aim left; shoot; set aim right; shoot; set aim left; shoot`) and beat
the mirror keeper **reading nothing, no conditional** — because nothing bounds a handler to one
shot/round (`roundActive` stays true until `endRound`). **Proven against the real sim** (L9 unroll
WINS pre-fix; 348/363 non-reading handlers win). **Fix:** one boolean of sim state
`shotThisRound` — one resolving shot per world-opened round; a 2nd+ shoot before the next
`beginRound` is a silent no-op. Then to score N rounds the handler must fire N times, each aim a
pure function of what it reads → reading is the ONLY buildable win. **Proven post-fix:** all 363
non-reading handlers LOSE; the if/else solve WINS; L1–L8 regression green.

## Frame
**Keeper Mira the Mind-Reader** has studied your footage — she dives to *the corner you just
used*. A fixed aim scores kick 0, then Mira copies it and saves the rest. Read her lane, decide
with an `if`, aim away.

---

## (A) MECHANIC + RUNTIME

**A.1 The read (mirror keeper reused).** `keeperZone(round)` for `cover:"mirror"` = "centre" on
round 0, else `aimHistory[round-1]`, read BEFORE `aimHistory.push(aim)` → no off-by-one. Two pure
reads on the sim:
```ts
// ShootoutSim type: add
readonly nextKeeperLane: "none" | "left" | "centre" | "right"; // STAGE legibility only
keeperDiving(lane: string): boolean;                           // the sensor read
// returned object (beside get lastCommit()):
get nextKeeperLane() { return keeperZone(round); },
keeperDiving(lane: string) { return keeperZone(round) === toAim(lane); },
```
`nextKeeperLane` is read directly by the stage (no rt verb). Only `keeperDiving` takes the lockstep.

**A.2 THE P0 FIX — `shootoutSim.ts`:**
```ts
// beside roundActive: let shotThisRound = false;
// in shoot(), immediately AFTER the `if (worldDriven && !roundActive) {…}` block:
if (worldDriven && shotThisRound) { lastOutcome = "none"; saveReason = null; return; }
shotThisRound = true;   // then the existing: const kickIndex = round;
// in beginRound() (beside roundActive = true): shotThisRound = false;
// in reset()      (beside the P2 clears):      shotThisRound = false;
```
Gated on `worldDriven` → P1 flat mode + P2 one-shot-per-round intended solves untouched (proven).

**A.3 The react — reused `event_when_whistle` + `controls_if`.** Intended (a single binary sensor +
if/else is a COMPLETE solve):
```
🕭 when the whistle blows:
    🧩 if  🧤 is the keeper on the ◀ left ?   then  🎯 set aim right ▶
                                             else  🎯 set aim ◀ left
    💪 set power 6
    ⚽ shoot!
⚡ when green flag clicked:  ⚽ take your penalties
```
Compiles to `registerWhen("whistle", async () => { if (await rt.keeperDiving("left")) { await rt.setAim("right"); } else { await rt.setAim("left"); } await rt.setPower(6); await rt.shoot(); });`

**A.3b The rt verb — 3-file lockstep (reporter-shaped, never halts; clones `myScore`):**
1. `worker-runtime.ts`: `keeperDiving: (lane: string) => rpc<boolean>("keeperDiving", { lane }),`
2. `worker.ts`: `StageHandlers` member `keeperDiving?(lane: string): boolean;` + dispatch case (clones `case "power"`, returns a value, **never posts stop**): `case "keeperDiving": { const v = typeof stage.keeperDiving === "function" ? stage.keeperDiving(String(msg.lane ?? "left")) : false; return reply(v); }`
3. `ShootoutStage.tsx`: `keeperDiving: (lane: string) => simRef.current.keeperDiving(lane),`
No `runCode.ts`/`AppLabPanel.tsx` change (`event_when_whistle` already in both lists).

**A.4 Legibility — REQUIRED.** In `beginRound` handler, replace `setKeeperLane("none")` with:
```ts
setKeeperLane(config.keeper?.cover === "mirror" ? simRef.current.nextKeeperLane : "none");
```
So Mira pre-positions onto the kid's last lane as the whistle blows (the copy-beat the child needs
to SEE). Renders (`cover:"mirror" !== "none"`), animates (`keeperReacts`). "Done" is gated on a
visual confirm of this.

---

## (B) THE BLOCK SET

**B.1 New block `shootout_keeper_diving`** (Boolean sensor), append to `blocks-shootout-events.ts`.
Binary left/right dropdown. `const COLOR_DECISIONS = "#FF6680";`
```ts
Blockly.Blocks["shootout_keeper_diving"] = {
  init(this: Blockly.Block) {
    this.appendDummyInput()
      .appendField("🧤  is the keeper on the")
      .appendField(new Blockly.FieldDropdown([["◀ left","left"],["right ▶","right"]]), "LANE")
      .appendField("?");
    this.setOutput(true, "Boolean");   // ← the whole anti-bypass argument
    this.setColour(COLOR_DECISIONS);
    this.setTooltip("She's standing where you kicked last time. Kick the OTHER way.");
  },
};
javascriptGenerator.forBlock["shootout_keeper_diving"] = function (block) {
  const lane = block.getFieldValue("LANE") || "left";
  return [`(await rt.keeperDiving("${lane}"))`, 1 /* Order.ATOMIC */];
};
```
`blockLabels.ts`: `shootout_keeper_diving: "🧤  is the keeper on the left?",`

**B.2 Why it only feeds the `if`:** `setOutput(true,"Boolean")` → `controls_if` IF0 is
`check:"Boolean"` (verified) so it snaps in; rejected by `set_power` NUM/`Number` + loop TIMES. The
Act-3 palette surfaces NO other Boolean producer + NO per-round reporter → the only per-round-varying
input is `keeper_diving`. **The SIM forces reading (A.2), not the presence-only star gate.**

**B.3 Palette.** Act-3 forced toolboxes `shootout-9`, `shootout-10` — 4 categories:
- ⚡ Start `#FFAB19` (`event_when_flag_clicked`)
- 🕭 Match `#4EA1FF` (`shootout_play`, `event_when_whistle`)
- 🧩 Decide `#FF6680` (`shootout_keeper_diving`, `controls_if` with `extraState:{hasElse:true}` — **if/else only**)
- 🎯 Shoot `#2f9e44` (`shootout_set_aim`, `shootout_set_power` shadow 6, `shootout_shoot`)

**OUT of the forced puzzles:** `logic_compare`/`logic_*`, all `shootout_*` reporters (round-index
bypass the fix does NOT close), `shootout_feint` (inert vs mirror), `shootout_change_power`.
**Optional ungated Explore step** after champions (curated kit, no forcing) — OPTIONAL in the build.

---

## (C) ACT-3 LESSONS — append after `champions` (tasks 20–25). Keeper "Keeper Mira." Add `"Conditionals"` to `outcomes.concepts`.

| # | id | stepType | toolbox | teaches |
|---|---|---|---|---|
| 20 | `the-mind-reader` | story | — | hook: a keeper who copies your last kick |
| 21 | `learn-read-react` | teach | — | read the keeper → if → aim the OTHER side (never the middle) |
| 22 | `read-the-keeper` (L9) | shootout-9 | READ + a real conditional (tally, MOST-scaffolded) |
| 23 | `mind-reader-check` | — | MCQ: read cause/effect + aim away |
| 24 | `the-decider` (L10) | shootout-10 | read-and-react best-of-5 (less-scaffolded) |
| 25 | `mind-reader-champions` | — | Act-3 win + P4 cliffhanger |

**Teach 21 (3 concept cards):** (1) "Keeper Mira remembers — kick the same corner twice and she's
already there." (2) "Never the middle — read her SIDE and kick the OTHER side" (un-teaches L6's kick-the-middle).
(3) term "Read, then decide 🧤": "your code CHECKS her every kick: is the keeper on the left? if yes aim right, if no aim left."

**L9 `read-the-keeper` stageConfig:**
```json
{ "worldDriven": true, "keeperReacts": true, "winMode": "tally", "goalTarget": 3, "totalRounds": 5,
  "keeper": { "cover": "mirror", "minPower": 4, "maxPower": 9 },
  "goalSide": "right", "keeperName": "Keeper Mira",
  "requireBlockType": ["shootout_play","event_when_whistle","shootout_keeper_diving","controls_if","shootout_set_aim","shootout_set_power","shootout_shoot"],
  "forcingHint": "Keeper Mira copies your last kick! Inside 🕭 when the whistle: 🧩 if 🧤 keeper on the left? then 🎯 aim right, else 🎯 aim left; then 💪 set power 6 and ⚽ shoot." }
```
**Starter (most-scaffolded):** flag+play; `event_when_whistle` containing a pre-wired **if/else** —
`keeper_diving("left")` plugged into the condition, the **else pre-filled** `set aim left`, and
`set power` (shadow 6) + `shoot` pre-placed after. The kid fills **only the THEN branch** (`set aim right`).
No `maxBlocks`.

**L10 `the-decider` stageConfig:**
```json
{ "worldDriven": true, "keeperReacts": true, "winMode": "shootout", "totalRounds": 5,
  "keeper": { "cover": "mirror", "minPower": 4, "maxPower": 9 },
  "rivalPlan": [true,true,true,false,false], "rivalSuddenDeathScores": false, "suddenDeath": true,
  "goalSide": "bottom", "keeperName": "Keeper Mira",
  "requireBlockType": ["shootout_play","event_when_whistle","shootout_keeper_diving","controls_if","shootout_set_aim","shootout_set_power","shootout_shoot"],
  "forcingHint": "The decider! Keeper Mira reads every kick — 🧩 if 🧤 keeper on the left? aim right, else aim left; 💪 firm power; ⚽ shoot. Out-score the rival over 5." }
```
**Starter (moderate):** flag+play + `event_when_whistle` holding the if/else with `keeper_diving("left")`
pre-plugged but BOTH branches empty; the kid fills both branch aims + set power + shoot. No `maxBlocks`.

**Step 23 MCQ** (one correct + feedback on every option): Q1 "first kick scored, same kick saved next
round, why?" → "Mira copied your corner — CHECK where she is and aim the OTHER way" (distractors: "just
alternate L,R,L" → rejected; "power too soft" → rejected). Q2 "keeper on the left says TRUE, where do you
aim?" → "Aim RIGHT, away from her." Q3 recap.

---

## (D) FORCING
`forcingSatisfied()`: L9 tally `myScore>=3 ∧ genuineGoals===myScore`; L10 shootout `won ∧ genuineGoals===myScore`.
**Theorem (TRUE post-fix):** with `shotThisRound`, a handler resolves exactly one shot/round; the palette
exposes exactly one per-round-varying input (`keeper_diving`). So a handler that never reads emits a
constant aim → the mirror copies it → scores ≤1 → LOSES. To score more the handler MUST branch on
`keeper_diving`. Reading is structurally forced. **Cheats (all proven):** fixed aim (≤1, copied) → LOSE;
unrolled multi-shoot (2nd+ no-op → constant) → LOSE; same-branch if (then==else → constant) → LOSE;
reads-but-aims-into-keeper → LOSE; decoy sensor (not feeding aim → constant) → LOSE; type-bypass → unbuildable.

---

## (E) FORCING-PROOF PLAN
**Part 1 `shootout-playtest.mjs`:** add `keeperDiving: async (lane) => sim.keeperDiving(lane)` to
`makeEventRt`; L9/L10/TIE3 configs; assertions: read-correctness (kick0 keeperDiving('centre')===true;
after aim left, keeperDiving('left')===true; nextKeeperLane); L9 if/else → won+forced; L9 constant sweep +
same-branch → LOSE; **the MULTI-shoot non-reading sweep (k=1..totalRounds hardcoded aim,shoot pairs, no
keeperDiving) → every one !forcingSatisfied** (this FAILS pre-fix, PASSES post-fix — the P0 gate); L10
intended → won 5-3; L10 fixed-left → !won matchOver; TIE3 → SD → won; **L1–L8 regression re-run green.**
**Part 2 `shootout-toolbox-check.mjs`:** (1) `shootout_keeper_diving` has `setOutput(true,"Boolean")` not
GoalCount/Number; (2) 3-file `keeperDiving` lockstep (worker-runtime + worker + ShootoutStage); (3)
**`shotThisRound` present in `shootoutSim.ts`** (grep-guard so a refactor can't silently reopen the hole);
(4) **single-oracle invariant:** TOOLBOX_SHOOTOUT_9/_10 contain `shootout_keeper_diving` + `controls_if`
and NONE of logic_compare/logic_boolean/logic_operation/logic_negate/shootout_my_score/_rival_score/_round/
_saves/_power; (5) requireBlockType coverage (existing loop).
**Gates:** typecheck + build + validate:lessons + both scripts + BlockLab-drag + the visual copy-beat playtest.

## (G) IMPLEMENTATION ORDER (typecheck after each engine step)
1. `shootoutSim.ts` — `shotThisRound` guard FIRST + `nextKeeperLane` + `keeperDiving`.
2. `shootout-playtest.mjs` — keeperDiving in makeEventRt, L9/L10/TIE3, single-shoot marquee + **multi-shoot non-reading sweep** + L1–L8 regression.
3. **RUN the harness** — multi-shoot sweep PASS + L1–L8 green gates everything.
4. `worker.ts` — member + dispatch. 5. `worker-runtime.ts` — rt verb. 6. `ShootoutStage.tsx` — handler + A.4 mirror pre-position.
7. `blocks-shootout-events.ts` — the Boolean block + COLOR_DECISIONS. 8. `blockLabels.ts` — label.
9. `toolbox.ts` — TOOLBOX_SHOOTOUT_9/_10 (if/else-only Decide) + register. 10. `shootout-toolbox-check.mjs` — the 5 checks.
11. `world-cup-penalties.json` — 6 Act-3 steps + MCQ + teach framing + `outcomes.concepts += "Conditionals"`.
12. Gates.

## (H) WATCHPOINTS
H1 the multi-shoot hole is closed by `shotThisRound` + grep-guarded — never delete without re-proving.
H2 the fix touches shared sim core — the regression harness is mandatory on every future edit to this path.
H3 legibility is the lesson (A.4) — confirm the mirror pre-position renders (lengthen the ~450ms whistle window if needed).
H6 single-oracle must stay closed — round/logic_compare/reporters in shootout-9/-10 reopen a round-index bypass. Keep the "surface reporters" ask to the Explore step + P4.
H5 three first-in-product concepts in one step (live read + first conditional + branch-in-handler) — mitigated by teach 21 + the L9→L10 gradient; add a 7th practice step if L10 tests too hard.
H9 OS-native emoji only (🧤🧩🎯💪⚽🕭), BlockLab-drag check, local-only.
