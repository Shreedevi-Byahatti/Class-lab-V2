# Execution plan — "World Cup: Penalty Shootout" (football redesign, G3–5)

**Status:** DRAFT — awaiting approval before any build. Local-only work (no PR).
**Supersedes the surface of:** `client/src/data/projects/football-cup.json` ("Football Score Challenge").
**Teaches:** variables (headline), events, conditionals/operators — for Grades 3–5.
**Author context:** grounded in a two-agent code exploration (Jul 2026); every engine
claim below cites the file it reuses, to re-verify at build time.

---

## 1. Why we're changing it

The current "Football Score Challenge" is thin — *"apart from the topic, there's no
difference"* from other projects, and the audit backs that up:

- **The playable program never changes.** All 6 playable pitch steps are the identical
  `repeat N [ ⚽ change score by 1 ]` (± one guarding `if`). Only the number and the
  goal's side differ (`football-cup.json`).
- **"Operators" ≡ "conditionals again."** `signature-move` reuses the same `if score ≥ target →
  win` as two earlier steps; the real bonus/operator mechanic was deleted as unforceable.
- **No opponent, no rounds, no misses, no keeper.** The goalie and clock are decoration
  (`PitchStage.tsx` — a `Math.sin` wiggle that blocks nothing).
- **Only 5 blocks exist**, all amber, all about one number (`blocks-football.ts`). No
  events of its own — it borrows a green-flag hat and a repeat.

**What we keep (proven, reused as-is):** score-as-variable accumulation with airtight
goal-by-goal forcing; the hidden-target "claim" win mode (`winMode:"claim"` +
`winTargetChoices`); the `GoalCount`-typed reporters that make loop-count/hardcode cheats
*unbuildable* (`blocks-football.ts:57`); `requireBlockType` + `forcingHint`; the 4-side
goal geometry; per-task fresh-sim remount; the `football-playtest.mjs` proof-harness
pattern.

---

## 2. Locked design decisions

| # | Decision | Source |
|---|----------|--------|
| D1 | **Core mechanic = "aim & power shooter."** The child codes each penalty: pick a direction and set the power, then shoot. | User choice (Q1) |
| D2 | **Aim & power are VARIABLES.** `set power to 8`, `change power by 2`, `set aim to left` — so the shooter *is* the variables lesson, plus `myScore` / `rivalScore` / `round`. This reconciles "aim & power shooter" with "we're teaching variables." | Design (reconciles Q1 + the teach-variables mandate) |
| D3 | **Fidelity = "Scratch-look, ClassLab-native engine."** The child SEES rich Scratch-style event + variable blocks (when-whistle, when-I-receive, broadcast, named variables); under the hood the shootout sim drives them, so the existing forcing guarantees survive. No multi-sprite message-bus rewrite. | User delegated (Q2: "decide for me, good project, storyline") |
| D4 | **AI "design your kit" = earned reward.** Unlocked *after* the child qualifies out of the group stage; keeps early steps AI-free and paces the fal.ai spend to an earned beat. | User choice (Q3) |
| D5 | **Storyline-driven.** A World Cup run: group stage → knockouts → the Final decided on penalties. | User steer (Q2) |
| D6 | **Grade band 3–5, standalone demo project** (not a G1–2 module lesson), same as today. | Existing |

---

## 3. The concept — a World Cup run that ends on penalties

The child is a young striker on a run to the World Cup Final. The **variable finally
matters**: in the shootout there are *two* scores and you *compare* them to lift the cup.

**The kick model (the heart of it).** Each penalty, the child sets two variables and
shoots:

```
when the ref blows the whistle 🕭
   set aim to  [ left ▾ ]        ← a variable (left / centre / right)
   set power to 7                ← a variable (1–10)
   shoot!                        ← fires the kick using aim + power
```

The keeper dives; a too-soft or dead-centre kick is saved, a well-placed kick scores.
Because *aim* and *power* are variables the child holds and changes between kicks
("the keeper guessed left last time — `change aim`… nudge `power` up"), the shooter
teaches **set / change / read a variable** authentically, not as a contrived counter.

**Events drive the flow (the "detailed event blocks" ask).** Modelled on the Scratch
Events palette the user referenced — multiple *when-* triggers **plus broadcast /
when-I-receive**:

```
when 🏁 whistle          when I score ⚽        broadcast "shoot"
when I kick              when keeper saves 🧤    when I receive "goal"
when the round ends      when it's sudden death
```

e.g. `shoot!` broadcasts `"shoot"` → the keeper reacts → the result broadcasts `"goal"`
or `"save"` → the scoreboard's `when I receive "goal" → change myScore by 1` fires. The
child wires the reactions; the sim fires the beats.

---

## 4. The new block set

Grouped into Scratch-like coloured categories (pre-readers/early-readers navigate by
colour + glyph, per `toolbox.ts:9`). New blocks clone existing patterns — no new engine
primitives:

**⚡ Events (yellow)** — clone the L4 world-event model (`event_when_drip` /
`registerHazard`, `blocks.ts:220-253`; each hat compiles once to
`rt.registerShootoutRule("<event>", <action>)`):
- `event_when_whistle` (start — the green-flag analog)
- `event_when_kick`, `event_when_goal`, `event_when_saved`, `event_when_round_ends`, `event_when_sudden_death`
- `broadcast "<msg>"` + `event_when_receive "<msg>"` (Scratch message-passing, kid-visible)

**📦 Variables (orange)** — reuse `football_change_score`/`set_score`/`football_score`
(`blocks-football.ts:59-114`) for `myScore`; add cloned counters for `rivalScore`,
`round`, and the shooter's `aim` / `power` (clone `var_change_crumbs`, `blocks.ts:259`).
Reporters stay `GoalCount`-typed where a value must NOT feed a loop count (the anti-cheat).

**🎯 Shoot (green)** — the aim & power motion verbs:
- `shoot_set_aim [left/centre/right ▾]`  (or an angle variable, TBD in build)
- `shoot_set_power [1–10]` / `shoot_change_power [n]`
- `shoot_kick` (fires using current aim + power → `rt.takeShot()`, modelled on `walk`, `worker.ts:421`)

**🧩 Decide (blue)** — `controls_if` + a real compare `myScore > rivalScore` (the
Final's win condition — this is where operators finally become *distinct*, not a re-run
of the group stage).

**🔁 Loops** — `repeat 5 [ take a penalty ]` (the five rounds).

**🎨 Kit (pink, Act-2 unlock)** — `kit_paint_part` (clone of `workshop_paint_part`,
`blocks-workshop.ts:35`) for the AI kit designer (see §6).

Every new runtime verb touches exactly three files in lockstep (same as every existing
verb): `worker-runtime.ts` (the `rt.` RPC), `worker.ts` (dispatch + `StageHandlers`
type), and the stage that implements it.

---

## 5. The lesson arc (storyline)

~14 steps, mirroring the current card shape. Only ~6–7 are playable stages; the rest are
teach/story/celebrate.

| Act | Steps | Teaches | New mechanic vs. today |
|-----|-------|---------|------------------------|
| **1 · Group stage** | hook story → teach *variables* → practice: `set aim`, `set power`, `shoot` (score 3) → practice: adjust power/aim between kicks → celebrate "Qualified!" | Variables (aim, power, score as boxes that remember) | a real striker you *aim*, not a counter |
| **⟳ Reward** | **AI: "Design your team's kit"** (earned unlock) | — | creative, shareable kit |
| **2 · Knockouts** | teach *events* → guided: `when whistle → shoot`, `when I score → change myScore` → guided: the **keeper** dives; misses vs. saves; a `saves` variable → checkpoint (MCQ) → celebrate | Events + broadcast/receive | opponent + keeper that actually blocks |
| **3 · The Final (penalties)** | teach *compare two variables* → guided: best-of-5, `if myScore > rivalScore → lift the cup` → practice: **sudden death** → create: "run your own shootout" → celebrate + cliffhanger | Conditionals + operators (finally distinct) | two scores compared; sudden death |

---

## 6. AI "design your kit" (earned reward)

**Reuse the Robo rocket-paint mechanic — do NOT build a new one** (`WorkshopStage.tsx:166-267`
+ `blocks-workshop.ts` + buffer/flush `worker.ts:524-573`). It already gives slot rings, a
"painting…" shimmer, buffer→one-image→one-credit, persistence across navigation, and an
explicit AI-failure banner.

- **Cheapest path:** reuse `stageType:"workshop"`, re-skin the `RocketSilhouette`
  (`WorkshopStage.tsx:737`) to a **jersey** with slots (`crest / sleeves / shorts`)
  collapsing into one `kit` composite.
- **Better results for kids:** image-to-image — pass a base-kit template URL as
  `imageUrls:[templateUrl]` in `flushRocketPaint` (`worker.ts:553`); `generateImage` auto-
  switches to `nano-banana-2-edit` (`imageGenerator.ts:32`), so the AI *decorates a
  consistent jersey shape* instead of inventing a garment.
- **Must-fix before ship (AI blast radius — CLAUDE.md §2):** (a) add a client-side timeout
  on the AI RPC — currently none, a hung call freezes Run (`CLAUDE.md:177`); (b) re-tune
  the style prompt for 6–10-year-olds (current suffixes target grades 9–12,
  `CLAUDE.md:63`) + a light prompt-safety pass; (c) caps in `limits.ts` (30 calls/hr,
  $0.50/student, $6/teacher/day) are already sufficient — no new cost plumbing.

---

## 7. Engine build (honest scope)

1. **ShootoutStage** — extend/clone `PitchStage` + `pitchSim.ts`. New sim state:
   `myScore`, `rivalScore`, `round`, `saves`, `aim`, `power`, alternating kicker/keeper,
   **save/miss outcomes** (today every kick scores), best-of-5 + sudden-death win logic.
   Reuse the claim-mode/hidden-target forcing, `requireBlockType`, `GoalCount` reporters,
   fresh-sim-per-task.
2. **New blocks** (§4) — Events (registerShootoutRule model), Shoot (aim/power/kick),
   Variables (rival/round/aim/power counters), broadcast/receive. Each clones an existing
   block; three-file verb wiring each.
3. **AI kit** (§6) — workshop re-skin + `kit_paint_part` + timeout + kid-tuned prompt.
4. **Toolboxes** — `shootout-1/2/3` in `toolbox.ts` + `TOOLBOXES_BY_NAME`, progressive
   reveal (aim/power → events → decide/sudden-death), plus the Act-2 Kit unlock.
5. **Schema** — a `ShootoutConfig` in `schema.ts` `stageType→schema` map (`schema.ts:443`)
   + `"shootout"` in `STAGE_TYPES` (`schema.ts:60`) + mount branches
   (`AppLabPanel.tsx:1064`, `SproutSidebar.tsx:548`, `ShellSidebar.tsx:79`).
6. **Content** — rewrite `football-cup.json` (or a new `world-cup-penalties.json`) to the
   arc in §5; fix the stale metadata (no `operators` facet; facet ids that don't match;
   the registry `operators` body still describes a deleted bonus).
7. **Proof harness** — adapt `football-playtest.mjs`: correct aim+power scores, a
   too-soft/centre kick is saved, cheats fail, best-of-5 + sudden death resolve.

---

## 8. Phasing (small, reviewable units)

- **P1 — the shootout core (no AI).** ShootoutStage sim (2 scores, rounds, save/miss) +
  aim/power/score variable blocks + Acts 1 & the shootout mechanic; proof harness; gates.
  *This is the demo-able heart.*
- **P2 — rich events.** when-whistle/goal/saved/round + broadcast/receive; keeper
  reactions; Act 2 knockouts.
- **P3 — AI kit + Final polish.** Earned kit designer (workshop re-skin + timeout +
  prompt), sudden death, create step, celebrate/cliffhanger, metadata cleanup.

Each phase is a local commit with gates green before the next.

---

## 9. Blast radius, reversibility, risks

- **Blast radius:** **B** for the stage/blocks/lessons (new logic + a new stage type);
  **AI** for the kit step (quality + child-safety + cost eval required, CLAUDE.md §2).
  Content JSON is **A**.
- **Reversibility:** additive — a new stage type + new blocks + a new/rewritten project
  JSON. Old `football-cup` can stay until the new one is proven. No migrations, no schema
  DB changes. Fully local; revert = drop the commits.
- **Verification each phase:** `validate:lessons` + `eval-lesson` + the shootout
  proof-harness + `typecheck` + `build`. (Can't headless-screenshot — auth-gated; visual
  gate is the user's playtest, as with Tiny.)
- **Risks / open questions for the build:**
  - `aim` as a **dropdown enum** (left/centre/right) vs. a **numeric angle** variable —
    enum is simpler + more forceable for G3–5; angle is richer. *Lean: enum in P1, revisit.*
  - Keeper AI: fixed pattern vs. `random` dive. `random` (like the L8/L9 stealth gaze)
    defeats "just always aim left" hardcoding — *lean: weighted-random, seedable for the
    harness.*
  - Reuse `football-cup.json` id (keeps any existing links) vs. a fresh
    `world-cup-penalties.json` — *lean: fresh id, retire the old.*
  - Branch: build on `agent/football-demo-plan` (the paused football branch) — confirm.

---

## 10. Files (build-time map)

- **New/changed engine:** `lib/blockly/stages/ShootoutStage.tsx` (+ `shootoutSim.ts`),
  `lib/blockly/blocks-football.ts` (+ shootout blocks) / a new `blocks-shootout.ts`,
  `lib/blockly/worker.ts` + `worker-runtime.ts` (new verbs), `data/projects/schema.ts`
  (ShootoutConfig + stageType), mount branches in `AppLabPanel.tsx` / `SproutSidebar.tsx`
  / `ShellSidebar.tsx`, `lib/blockly/toolbox.ts` (shootout toolboxes + Kit unlock).
- **AI kit:** `lib/blockly/stages/WorkshopStage.tsx` (jersey re-skin) or a `KitStage`,
  `lib/blockly/blocks-workshop.ts` (`kit_paint_part`), `worker.ts` (timeout + prompt).
- **Content:** `data/projects/world-cup-penalties.json` + `index.json` +
  `-slides.ts`, `concepts/registry.json` + `concept-facets.json` (operators fix).
- **Proof:** `scripts/football-playtest.mjs` → shootout variant.
```
