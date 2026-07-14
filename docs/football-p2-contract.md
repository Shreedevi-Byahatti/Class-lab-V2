# P2 BUILD CONTRACT — "World Cup: Penalty Shootout" · Act 2: Rich Events + Knockouts (events, G3–5) — LOCKED

**Status:** FINAL. Implement verbatim. Builds ON the shipped P1 shootout stage
(`agent/football-shootout`). Blast radius **B** (new event runtime + blocks + Act-2 lessons;
additive to an existing stage type). Local-only. NOT P3 (no AI kit). Produced by an 8-agent
design→synthesize→adversarial-verify→finalize workflow; **16 findings resolved (4 P0 + 6 P1
folded into the model so the cheat is unbuildable; 6 P2 as build-time fixes).**

## Two load-bearing decisions (both P0 reversals of the draft)
1. **`requirePass` gates the shot on a TRANSIENT receiver-dispatch window (`receiverDepth > 0`),
   never a persistent `passed` boolean.** A persistent flag let a kid `broadcast pass` + `shoot`
   inside the *whistle* handler and drop an empty decoy `when I receive` hat — the static gate
   passes it because `getDescendants(false)` includes the hat itself (`AppLabPanel.tsx:128-131`),
   so a bare hat satisfies its own `requireBlockType`. Fix: a shot scores only while a broadcast
   is dispatching its receivers → the shot must **physically sit inside the receiver body**.
2. **Broadcast/receive is ONE matched pair the kid owns end-to-end (`📣 pass` ↔ `📨 when I get the
   pass`); the keeper-feint is a SEPARATE block (`shootout_feint`), not a broadcast.** Every
   message the kid can send is receivable by a block they can place.

**No score mutator, ever.** `myScore` rises only via a genuine goal in `shoot()`;
`forcingSatisfied()` byte-unchanged (`genuineGoals === myScore` stays structurally true).

---

## (A) EVENT RUNTIME MODEL

**A.0 What it is:** a NEW worker-side dispatch pattern — a per-run `registerWhen` Map of kid
handler closures, fired by a worker-side driver loop (`rt.playShootout`) that paces rounds via
thin RPC reads to the sim. Closest to the tap bus (`registerTap`→`onTap`), NOT the Sink
`registerHazard` shape (Sink passes a static string; P2 captures live closures). **In Act 2 the
kid's kick moves out from under the green flag into handlers the WORLD fires.** Act-2 toolboxes
have no bare `shoot`-under-flag win path — a shot outside a world-opened round is a silent no-op.

**A.1 The message bus — module-level, cleared each run** (`rt` is a module `const`, can't see a
run-local var; mirror the `let onTap` shape):
```ts
// worker-runtime.ts — MODULE LEVEL, beside `let onTap` (:28)
const whenHandlers = new Map<string, Array<() => Promise<void>>>();
const registerWhen = (msg, fn) => { const a = whenHandlers.get(msg) ?? []; a.push(fn); whenHandlers.set(msg, a); };
```
- Injection: Function factory (`:191-195`) → `new Function("rt","registerTap","registerWhen", "return (async () => {\n"+code+"\n})();")`; pass `registerWhen` 3rd arg.
- **Per-run reset (mandatory):** `whenHandlers.clear();` in the `{type:"run"}` handler beside `stopped=false` (`:156`).
- when-* hats REGISTER (compile to `registerWhen("<msg>", async () => {<body>})`), like `event_when_toy_tapped`→`registerTap` (`blocks.ts:106-110`).
- `runCode.ts` compiles the driver LAST: add the 4 hats to `HAT_BLOCKS` (`:7-17`); flag hat already sorts last.

**A.2 Driver + broadcast** (worker-side, added to `rt`):
```ts
feint: (dir) => rpc("feint", { dir }),
broadcast: async (msg) => { await rpc("enterReceiver",{msg}); try { for (const h of whenHandlers.get(msg)??[]) await h(); } finally { await rpc("exitReceiver",{msg}); } },
playShootout: async () => {
  for (let guard=0; guard<64; guard++) {                 // hard cap = safety, never a solution
    const { message, done } = await rpc("beginRound"); if (done) break;
    for (const h of whenHandlers.get(message)??[]) await h();
    const { over } = await rpc("endRound"); if (over) break;
  }
},
```
Halt-on-win untouched (the existing `case "shoot"` posts `{type:"stop"}` on `isSolved()`; STOP
propagates through `broadcast`'s finally out of `playShootout`). Driver loss uses `roundsOpened`
(not `round`, which only bumps on shoot): after `totalRounds` opened-undecided rounds, `endRound`
sets `matchOver=true, won=false` → getResult "unforced" → forcingHint.

**A.3 New sim state (all behind `worldDriven` ⇒ P1 byte-identical):**
```
let roundActive = !worldDriven;   // P1 always live; Act 2 opened per round
let roundsOpened = 0;             // driver budget (the tally-loss trigger)
let receiverDepth = 0;            // >0 only while a broadcast dispatches (the requirePass gate)
let lastCommit: Aim|null = null;  // set by feint(); the reader keeper dives here
let lastKeeperLane = "none";      // the lane the keeper DOVE to (visible)
```
`SaveReason` gains `"tackled"`. **`shoot()` top (two cheat-killers, then FALL THROUGH to the
unchanged resolution — NO early return):**
```
if (matchOver) return;
if (worldDriven && !roundActive) { lastOutcome="none"; saveReason=null; return; }  // shot outside a round
const kickIndex = round;
const rushed = worldDriven && requirePass && receiverDepth===0;                    // no live pass
const r = rushed ? {outcome:"save", saveReason:"tackled"} : resolveShot(aim, power, kickIndex);
lastKeeperLane = rushed ? "none" : keeperZone(kickIndex);
// …EXISTING body runs verbatim (aimHistory.push, lastOutcome/saveReason, myScore/saves bump,
//   round++, tally OR rival/clinch/SD). A rushed shot = a normal save; never early-returns.
```
New methods (no-ops when `worldDriven` false):
- `beginRound(): {message,done}` — matchOver ⇒ `{message:"",done:true}`; else `roundActive=true; roundsOpened+=1; receiverDepth=0; lastCommit=null;` return `{message:roundMessage(),done:false}`.
- `endRound(): {over}` — `roundActive=false`; in worldDriven TALLY, if `!matchOver && roundsOpened>=totalRounds` ⇒ `matchOver=true` (clean loss). Return `{over:matchOver}`.
- `feint(dir)` — `lastCommit = toAim(dir)`.
- `enterReceiver(_msg)` — `receiverDepth+=1`. `exitReceiver(_msg)` — `receiverDepth = Math.max(0, receiverDepth-1)`.
- `roundMessage(): string` — `"whistle"` for every required P2 lesson (telegraph branch reserved P3).
- `keeperZone` extensions: `cover:"reader"` ⇒ `lastCommit ?? aim` (no feint ⇒ dives to your aim ⇒ save; side feint ⇒ dives there, middle opens); `cover:"telegraph"` ⇒ `seededLane(kickIndex)` (reserved).
- `reset()` also clears the 5 new fields.

**Visible dive:** the stage animates the keeper leaping to `lastKeeperLane` (wrong way on a
feinted goal). Purely visual; forcing stays headless-provable. In reader lessons, ALSO lean the
keeper toward `lastCommit` *before* the shot (telegraph the read).

**A.4 New rt verbs / dispatch (3-file lockstep, all `typeof stage.X==="function"` guarded + safe
default):** `feint(dir)`, `enterReceiver(msg)`, `exitReceiver(msg)`, `beginRound()`, `endRound()`
→ 5 optional `StageHandlers` members + 5 guarded dispatch cases (after the P1 shootout cases) →
5 sim methods. `registerWhen`/`broadcast`/`playShootout` are worker-runtime-only (no stage handler).
**ShootoutStage remount deps** += `worldDriven, requirePass, keeperReacts`.

---

## (B) BLOCKS — new file `blocks-shootout-events.ts` (side-effect module)
Hats clone the C-shape body-capture of `event_when_toy_tapped` (`blocks.ts:98-110`).

| opcode | label | kind/color | generator | P2? |
|---|---|---|---|---|
| `shootout_play` | `⚽ take your penalties` | statement, blue #4EA1FF | `await rt.playShootout();` | yes (under flag) |
| `event_when_whistle` | `🕭 when the whistle blows` | hat, amber, input DO | `registerWhen("whistle", async()=>{<DO>});` | yes |
| `shootout_feint` | `👀 sell the dummy — look [left/centre/right ▾]` | statement, green | `await rt.feint("<DIR>");` | yes (L6+) |
| `shootout_broadcast` | `📣 pass to your winger!` | statement, amber | `await rt.broadcast("pass");` | yes (L7+) |
| `event_when_receive` | `📨 when I get the pass` | hat, amber, DO | `registerWhen("pass", async()=>{<DO>});` | yes (L7+) |
| `event_when_saved` | `🧤 when the keeper saves` | hat, amber, DO | `registerWhen("saved", …)` | DEFINED, not surfaced (P3) |
| `event_when_goal` | `⚽ when I score` | hat, amber, DO | `registerWhen("goal", …)` | DEFINED, not surfaced (P3) |

`when-saved`/`when-goal` (both user-named) are defined-but-unsurfaced (no *forced* non-scoring
job without a score mutator; forced debut in P3). Static wiring REQUIRED (the #1 trap, W1):
1. `runCode.ts:7-17 HAT_BLOCKS` += the 4 hats.
2. `AppLabPanel.tsx:94-97 HAT_TYPES` += the 4 hats (`masteryStars` only inspects HAT_TYPES hat descendants → a shoot inside when-whistle is invisible to the static gate otherwise → 3★ unreachable → jam).
3. `blockLabels.ts:14` += 7 labels (4 hats + play + feint + broadcast).

---

## (C) ACT-2 LESSONS — "The Knockouts" (append to `world-cup-penalties.json` after `qualified`)
9 steps (11–19); 4 playables (L5–L8). All Act-2 playables set `worldDriven:true, keeperReacts:true`.
Keeper name "Keeper Vasa". Each names its required block in the instruction; full completeness set.

| # | id | stepType | toolbox | concept | keeper |
|---|---|---|---|---|---|
| 11 | `round-of-16` | story | — | hook: the keeper reacts; you set rules, the ref runs the match | — |
| 12 | `learn-events` | teach | — | the world fires YOUR handler; animate one handler firing 3× | — |
| 13 | `when-the-whistle-blows` (L5) | shootout-5 | `when whistle` + driver, fired ONCE | none |
| 14 | `sell-the-dummy` (L6) | shootout-6 | `feint` (keeper reads your eyes) | reader |
| 15 | `knockout-check` | — | MCQ on visible cause/effect | — |
| 16 | `learn-messages` | — | broadcast/receive = striker shouts, winger runs | — |
| 17 | `the-give-and-go` (L7) | shootout-7 | `broadcast` + `when I get the pass`, `requirePass` | none |
| 18 | `the-final` (L8) | shootout-8 | combine give-and-go + power + best-of-5 + SD | none |
| 19 | `champions` | — | Act-2 win + P3 cliffhanger (AI kit) | — |

**L5 stageConfig:** `{worldDriven,keeperReacts,winMode:"tally",goalTarget:1,totalRounds:1,keeper:{cover:"none",minPower:4,maxPower:10},goalSide:"right",keeperName:"Keeper Vasa",requireBlockType:["shootout_play","event_when_whistle","shootout_set_power","shootout_shoot"],forcingHint:"The referee runs the match now. Put your kick inside 🕭 when the whistle blows, and add ⚽ take your penalties under the green flag."}` — fired ONCE (difficulty-spike fix; N-fire pre-taught in L12). starter: flag+`shootout_play` inside, empty `when whistle`.

**L6:** `{…goalTarget:3,totalRounds:3,keeper:{cover:"reader",minPower:4,maxPower:9},goalSide:"top",…requireBlockType:["shootout_play","event_when_whistle","shootout_feint","shootout_set_power","shootout_shoot"],forcingHint:"Keeper Vasa copies your eyes! Inside 🕭 when the whistle: 👀 look to a side, then 💪 set a firm power, ⚽ shoot — the keeper dives your way and the middle opens."}` — no feint ⇒ dives to your aim ⇒ save; feint centre ⇒ same lane; only a SIDE feint scores. (`set_aim` NOT required.)

**L7 (`requirePass`):** `{…requirePass:true,goalTarget:3,totalRounds:3,keeper:{cover:"none",minPower:4,maxPower:9},goalSide:"left",…requireBlockType:["shootout_play","event_when_whistle","shootout_broadcast","event_when_receive","shootout_set_power","shootout_shoot"],forcingHint:"A defender is on you — you can't shoot yet! 🕭 when whistle → 📣 pass to your winger; and 📨 when I get the pass → 💪 set power, ⚽ shoot."}` — a shot with `receiverDepth===0` is TACKLED. starter: flag+play, empty when-whistle, empty when-receive.

**L8 (`requirePass`, best-of-5, OPEN goal, guided):** `{…winMode:"shootout",totalRounds:5,keeper:{cover:"none",minPower:4,maxPower:9},rivalPlan:[true,true,true,false,false],rivalSuddenDeathScores:false,suddenDeath:true,goalSide:"bottom",…requireBlockType:["shootout_play","event_when_whistle","shootout_broadcast","event_when_receive","shootout_set_power","shootout_shoot"],forcingHint:"The Final! 🕭 when whistle → 📣 pass; 📨 when I get the pass → 💪 firm power, ⚽ shoot — beat the rival over 5 kicks."}` — pre-wire the give-and-go skeleton; kid fills power+shoot. Drops aim contest (open goal).

**L15 MCQ** (visible cause/effect, never "register vs run"): Q1 "You shouted PASS 📣 but nothing happened. What's missing?" → correct "A 📨 when I get the pass handler with your kick inside." Q2 "You looked left 👀 then kicked left — saved! Why?" → correct "The keeper copies your look and dived left — kick where the keeper is NOT."

**Save-feedback (P0):** add `"tackled"` FlashKind + `FLASH_LABEL.tackled="Tackled! Pass first! 🦵"`; map `saveReason==="tackled"` before blocked/soft; show a defender sprite.

---

## (D) FORCING — three sim-verifiable mechanisms
- **M1 (L5):** driver fires only `whenHandlers.get(message)`; empty/unregistered whistle handler wastes rounds → `roundsOpened>=totalRounds` ends the match as a clean loss; a shot outside a round is a no-op.
- **M2 (L6):** `keeperZone(reader)=lastCommit ?? aim`. No feint ⇒ keeper=aim(centre) ⇒ save; feint centre ⇒ save; only a SIDE feint ⇒ goal. Airtight by enumeration.
- **M3 (L7/L8):** a shot with `receiverDepth===0` is tackled; the only scoring path is `broadcast pass` → enterReceiver(1) → `when I get the pass` fires → its shoot lands at depth 1 → exitReceiver. The shot must physically sit inside the receiver body.

The four canonical event cheats all close: skip a handler → M1 loss; hardcode score → no mutator exists; wrong reaction → handler keyed by message, never fires; empty broadcast/decoy receiver/inline shoot → M3 tackled.

---

## (E) FORCING-PROOF PLAN (extend the two P1 scripts; both stay green as regression)
**Part 1 `shootout-playtest.mjs`:** add `makeEventRt(sim)` (a ~25-line mirror of the bus+driver
that drives the REAL sim's new methods). Per-lesson: L5 intended→win + cheats (no handler → `matchOver ∧ !won ∧ myScore===0`; inline shoot; empty handler; soft power); L6 sweep `feint×aim×power` asserting `forced === (power∈[4,9] ∧ lastCommit≠aim)`; **L7 the NAMED decoy** (`when whistle → broadcast pass; power; shoot` + empty `when receive pass`) → `myScore===0 ∧ !forced`, plus broadcast-only/receiver-only/collapsed; L8 intended→`won ∧ 5-3` + rush-all-5 → `!won ∧ matchOver ∧ rivalScore>0` + a worldDriven tie proving SD. Regression: re-run L1–L4 + SD-tie (byte-identical worldDriven-absent path).
**Part 2 `shootout-toolbox-check.mjs`:** (1) no score-mutator opcode added; (2) each Act-2 playable's requireBlockType present in its toolbox; **(3) the silent-jam guard (W1): each of the 4 hats appears in BOTH `runCode.ts HAT_BLOCKS` AND `AppLabPanel.tsx HAT_TYPES`;** (4) `shootout_play` under the flag in every Act-2 starterBlocks.
**Gates:** typecheck + build + validate:lessons + both scripts + BlockLab-drag + the user's visual playtest.

---

## (F) REUSE / (G) IMPLEMENTATION ORDER (typecheck after each engine step)
1. `shootoutSim.ts` EXTEND (flags, state, SaveReason "tackled", kick-window + rushed fall-through, keeperZone reader/telegraph, feint/enterReceiver/exitReceiver/beginRound/endRound/roundMessage, reset). Erasable types only.
2. `scripts/shootout-playtest.mjs` EXTEND (makeEventRt + L5–L8 batteries + tie + L1–L4 regression). **RUN.**
3. `schema.ts` EXTEND (`worldDriven/requirePass/keeperReacts` bool flags + `cover` enum += reader/telegraph + refines: worldDriven⇒totalRounds present, requirePass⇒worldDriven).
4. `blocks-shootout-events.ts` NEW (7 blocks).
5. `runCode.ts` EXTEND (HAT_BLOCKS += 4).
6. `worker-runtime.ts` EXTEND (whenHandlers + registerWhen + clear + factory 3rd param + broadcast/playShootout/feint).
7. `worker.ts` EXTEND (5 StageHandlers members + 5 guarded dispatch cases).
8. `ShootoutStage.tsx` EXTEND (5 handlers, remount deps, tackled flash + defender, keeper-dive animation, winger glyph, L5/L6 legibility beats).
9. `blockLabels.ts` EXTEND (7 labels).
10. `toolbox.ts` EXTEND (TOOLBOX_SHOOTOUT_5..8 + registration; categories ⚡ Start · 🕭 Match(play,when-whistle) · 📨 Team talk(broadcast,when-receive L7+) · 🎯 Shoot(feint L6+, set_power, shoot)).
11. `AppLabPanel.tsx` EXTEND (HAT_TYPES += 4 — do NOT skip; W1).
12. `scripts/shootout-toolbox-check.mjs` EXTEND (4 new checks).
13. `world-cup-penalties.json` EXTEND (9 Act-2 steps).
14. Gates.

## (H) WATCHPOINTS
W1 HAT_TYPES + HAT_BLOCKS lockstep (else forcing silently jams). W2 harness mirror reads the real
sim. W3 the decoy cheat is closed by the RUNTIME window, never a persistent `passed` flag. W5
legibility is load-bearing (L5 shows ref+whistle+step even with empty handler; L6 keeper leans
before diving; winger runs onto the pass; tackled reads "Tackled! Pass first!"). W6
when-saved/when-goal deferred to P3. W8 L5 is 1 round by design (bump to 2 if it reads thin).
W9 OS-native emoji, no bundled font; BlockLab-drag check. W10 with 4 new HAT_TYPES, `ensureHat`
won't restore a deleted flag — Act-2 relies on starterBlocks pre-placing flag+play.
