# Football Demo — Build Plan (LOCAL ONLY)

> **Status:** Planning. **Not for production.** Everything in this track lives on a
> local branch and is tested on localhost only; it is NEVER merged to the deploy
> branch (`claude/relaxed-galileo-vspgn`) until explicitly approved for classrooms.
> Gate for now = local `pnpm typecheck` + `build` + `validate:lessons` + visual check.

## 1. What we're building

A **Grade 3–5 demo project** — *"Football Score Challenge"* (voted winner, 6–4 over
Animal Rescue) — that is a **real, playable game the child builds**, on the caliber of
the Scratch plane-game reference (multi-sprite, game loop, collision, win/lose state,
~30–60 blocks), NOT a 5-block maze. It is the first project of a **new "game" project
type** that the whole G3–5 track (and beyond) will be built on. ClassLab's move-by-move
maze/sink stages "won't cover even 5%" of this — so this plan's first job is a **new,
focused game-stage engine.**

**Headline concept:** variables (the live scoreboard). **Full toolkit experienced:**
events, motion, loops, conditionals, sensing, operators, looks, sound — because you
can't build a real game without them.

**Three pillars that make it convert (US kids 8–11):**
1. **Ownable & alive** — name your striker, pick jersey + celebration; an AI commentator
   calls the game by your player's name.
2. **AI everywhere** — Commentator (ambient) + Coach (every step) + Genie (per tier),
   governed by *"AI runs the broadcast & suggests rules; the KID writes the code."*
3. **Tiered so every grade wins** — Bronze/Silver/Gold; a G3 finishes a complete game at
   ~55%, G4 ~80%, G5 ~100%; each tier boundary is a *satisfying trophy*, and the stop
   point is the **at-home / demo→paid** hook.

## 2. Core design decisions (locked in brainstorm)

- **Experience shift:** puzzle-you-solve → **game-you-build-and-own**. Reward = "I built
  a real game with my name on it and I'm beating a high score," not "the sprite reached
  the goal."
- **Tiering:** Bronze/Silver/Gold is an **authoring convention** (recon: `track` is only
  `core|bonus` and read by no engine code) mapped onto `stepType` + `difficulty` + the live
  2★/3★ mastery star — see §7.4. The **last core step is a checkpoint celebration** so stopping
  is a win, never a failure. Difficulty + scaffolding-fade (not grade-gating) lands each grade in
  its zone; a bright G3 can push further.
- **Concept-forcing stays non-negotiable:** every *build* step must force its concept
  (can't pass step 4 without a `change score` block) and be proven with a headless sim
  before it ships — same discipline as the maze-generator skill.
- **DECIDED (2026-07-09): Option 1 — turn-based `pitch` stage** (kid codes the rules; stage
  runs movement/physics/opponents/clock). Option 2 (concurrent scheduler) deferred to a later
  platform phase. See §7.1.
- **Sport skin:** default **soccer** (goals/score → variable lesson; global + huge US youth).
  Reversible before P1 art/content. Engine kept skin-agnostic where possible.

## Build status
- **P0 — engine spine** (thin vertical slice: a `pitch` stage where `when 🟢`/`change score`
  ticks a live scoreboard, wired end-to-end): **IN PROGRESS.**

## 3. Story bible

**World:** *Cup Season.* A youth football league; the underdog **Comets** need a hero.

**Character — the player (YOU):**
- Fully **customizable**: name (AI Genie suggests options), shirt number, **jersey color**,
  **goal celebration** (backflip / dab / knee-slide). Default identity: *"Leo, the rookie."*
- Sprite needs costumes: **idle, run, kick, celebrate, sad(miss)**.

**Supporting cast:**
- **Coach** — the AI Coach's in-fiction voice (gives hints, celebrates). Sprite: sideline coach (idle/cheer).
- **The Commentator** — heard, not a sprite; the AI Commentator (broadcast voice).
- **The Goalie** — the wall/rival introduced in Silver (idle/dive/celebrate).
- **Rival striker "Vex"** (optional, Silver/Gold flavor) — the team you're racing.
- **The Crowd** — animated stand backdrop (roar on goal).

**Arc:** rookie tryout → first goal → hat-trick → beat the keeper → win a timed match →
invent a signature move → **reach the Semifinal (cliffhanger)** → *"finish the Cup at home;
a whole season awaits."*

## 4. The 11 beats (detailed — each = story + a real block chunk + an AI beat + a payoff)

> Full detail in `02-lesson-arc.md` (to be split out). Summary spine:

| # | Track | Story beat | Block chunk built (gate) | AI mode | Concept |
|---|---|---|---|---|---|
| 1 | core | Debut at the stadium; **name/jersey/celebration** | `when 🟢` + `say` | 🎙️ Commentator greets by name | program starts |
| 2 | core | "Ball's loose — go get it" | arrow-key events → `move`/`change x` | 🎓 Coach | events + motion |
| 3 | core | "You're in range — shoot" | `when space → ball glides to goal` | 🎙️ "He shoots…!" | triggered action |
| 4 | core | **GOOOAL — but the board didn't move** | `set score 0` + `if touches Goal → change score by 1` *(gate)* | 🎙️ "GOOOAL, [name]!" | **VARIABLE** ⭐ |
| **B** | — | 🎉 **BRONZE checkpoint — "Your game works & it's YOURS"** (G3 ~55%) | — | Coach | — |
| 5 | challenge | "Go for the hat-trick" | reuse `change score`, streak combo | 🎙️ "He's ON FIRE!" | accumulation |
| 6 | challenge | "The keeper's on — beat someone" | goalie `forever` tracks ball | 🎓 Coach | **loops** |
| 7 | challenge | "Save or goal?" | `if touches Goalie → save` vs goal | 🎙️ Commentator | conditionals + sensing |
| 8 | challenge | "90s — score 5 to win" | `time` var + `forever` countdown + `if time=0 → OVER`, `if score≥5 → WIN` | 🎓 Coach | **state machine + operators** |
| **S** | — | 🏆 **SILVER checkpoint — "You won a real match"** (G4 ~80%) | — | — | — |
| 9 | mastery | Quick Check, then "invent a signature move" | quiz → **Genie**: type a rule → build `if time<10 → change score by 3` *(gate)* | ✨ Genie | operators + creation |
| 10 | mastery | "The crowd wants a show" | costumes + sounds + custom celebration/catchphrase | ✨ Genie | looks + sound |
| 11 | close | **Semifinal cliffhanger + global leaderboard** | recap | 🎙️ Commentator | conversion |

## 5. AI spec (grounded in recon — `api/` wiring confirmed)

**Three modes, all on the student token path** (`/api/play/ai/*`, `requireStudent`,
server keys — teacher `/api/ai/*` is `requireAuth` and wrong for a kid game):

| Mode | New endpoint | Model | Fires | Notes |
|---|---|---|---|---|
| 🎙️ Commentator | `POST /api/play/ai/commentate` | OpenAI `gpt-4o-mini` | every goal/moment | **high-frequency → own rate key** `commentate:<studentId>` so it can't drain the shared `ai:<studentId>` 30/hr budget the Coach/Genie use |
| 🎓 Coach | reuse/extend `/api/play/ai/chat` | `gpt-4o-mini` | per step (hints) | context override to Grade 3–5 |
| ✨ Genie | `POST /api/play/ai/genie` | `gpt-4o-mini` | ~1–2×/tier | free-text kid input → **MUST run input moderation** first |

**Hard requirements the codebase does NOT yet provide (build them):**
1. **Child-safety moderation** — none exists today. Add an OpenAI moderation pass on any
   kid free-text (Genie) + on the player NAME (Commentator interpolates it) + output
   filtering. This is a **child-safety C-class gate**, not optional.
2. **New Grade 3–5 prompts** — do NOT copy the hardcoded "grades 9–12" system prompts in
   `api/_generation/aiAssist.ts`; write age-appropriate ones.
3. **Client-side timeout on the worker AI RPC** — the codebase still lacks it (known
   gotcha); a hung fal/OpenAI call freezes the kid's Run. Wrap every AI RPC in a
   `Promise.race` timeout with graceful recovery. **Especially critical for a live demo.**
4. **Cost caps** — reuse the `reserveSpend`/`noteSpend` + `student_events(ai_call)` scaffold
   from `play.routes.ts`. Budget per demo = students × AI calls; commentary is the cost
   risk → cap its frequency (debounce, only on goals/wins, cache lines, instant fallback
   lines so a live demo NEVER stalls on a slow model).

**Reliability rule (conversion-critical):** every AI touchpoint has an instant local
fallback (pre-written commentary/hint pool) so a slow/failed model call is invisible in a
live sales class.

## 6. Art asset manifest (WHAT — pipeline `how` pending art recon)

**Gameplay sprites → Pixellab** (procedural pixel-art via the coding-games sibling +
`sync:classlab`); pixel-art, sheet-based for animation:
- **Striker** sheet — idle / run / kick / celebrate / sad, + recolorable jersey.
- **Goalie** sheet — idle / dive-left / dive-right / celebrate.
- **Ball** — with a spin/roll frame or two.
- **Goal net** — empty + ball-in-net (ripple) frame.
- **Coach** — idle / cheer.
- **Rival "Vex"** (optional).
- **Pitch/stadium backdrop** — pitch, goal area, stands; a **crowd** strip that can roar.
- **UI:** scoreboard frame, timer, WIN / GAME OVER cards, celebration confetti/fireworks.

**Story-beat images → fal.ai (`nano-banana-2`)** — the LabConcepts beat art (like Tiny's
`/tiny/l*/*.png`), ~1 per story beat: stadium debut, the loose ball, the shot, the goal
roar, the keeper, the timed final, the trophy/semifinal, the leaderboard.

**Reuse check:** audit existing `pib-*` sprites + `props-catalog.json` for anything
reusable (crowd/props) before generating net-new.

---

## 7. Architecture & build (grounded in recon)

### 7.1 THE decision — how much engine? (turn-based stage vs concurrent scheduler)
The worker execution core is **strictly serial**: all hat-bodies concatenate into ONE async
IIFE, awaited sequentially (`runCode.ts:46-55`, `worker-runtime.ts:156-178`); one block → one
RPC → await. A stage CAN run its own real-time clock via `setInterval` + shared refs (MazeStage
asteroids, `MazeStage.tsx:1058-1081`) — that's how opponents/physics move independently.

**Consequence:** a *true* Scratch game (parallel per-sprite scripts + real `forever` + per-sprite
keys) requires **rewriting the core into a cooperative scheduler** — deep + risky, NOT a per-stage add.

| | **Option 1 — Turn-based `pitch` stage** ✅ *(demo)* | **Option 2 — Concurrent scheduler** *(platform, later)* |
|---|---|---|
| Kid codes | the game's **rules/brain**: setup, shoot, every score/event/conditional/operator/celebration block (~20-30 meaningful blocks) | *everything* incl. each sprite's own script + true `forever` + key handlers (30-60) |
| Stage provides | real-time movement/keyboard/physics/opponents/clock on its own loop | just the world |
| Execution core | **unchanged** | **rewritten** (`worker-runtime.ts` + `runCode.ts`) |
| Size / risk | 4 stage files + ~3 for verbs; days-weeks; low | core rework + all of Opt 1; weeks-months; high |

**Recommendation: Phase 1 = Option 1.** The kid still writes a substantial, concept-DENSE
program (far beyond Tiny — every block is a real variable/event/conditional/operator rule, not
movement plumbing) while the stage makes it a juicy playable game. Only kid-scripting the
opponent's own brain is deferred (the stage animates the goalie). Option 2 = a later platform
investment that unlocks the deeper G3-5 track.
> Adjusts one beat: "code the goalie's `forever`" (step 6) becomes stage-driven; the **loops**
> concept is still taught via bounded `repeat` (a kick-drill / celebration animation), exactly
> as Tiny L3 introduced loops.

### 7.2 The `pitch` stage (Option 1)
New `PitchStage.tsx`, `forwardRef<MazeStageRef>` exposing `{handlers, reset(), getResult()}`.
Wiring per recon: `registry.tsx` (+`"pitch"` to StageType :23 / KNOWN_STAGES :35 / hasGetResult
:63) · `schema.ts` (+`"pitch"` to STAGE_TYPES :60 + strict `PitchConfig` + register in
STAGE_CONFIG_SCHEMAS :335-346) · the component (own the real-time clock for keyboard control +
ball physics + goalie AI + countdown via refs, the MazeStage asteroid pattern; `getResult()` =
win when score-target met before time-out) · `AppLabPanel.tsx:1050-1102` (+ render branch).
New verbs (+`worker.ts` StageHandlers/case, +`worker-runtime.ts` rt stub, +`blocks-football.ts`/
`toolbox.ts`): `setScore/changeScore/score`, `setTimer/timer`, `shoot/kick`, `touchingGoal/
touchingGoalie`, `costume`, `playSound`; a `when goal` hat (add to `HAT_BLOCKS` `runCode.ts:7-17`,
mirror `event_when_toy_tapped`→`registerTap` as a `registerGoal` channel).

### 7.3 Blocks & palette
- **Variable model:** author **bespoke** `score_set/score_change/score_get` + `timer_get` backed
  by stage handlers (recon: NO general variable model exists today — only a hardcoded `+1 crumbs`
  block; bespoke-→-handler matches the grain AND lets the score drive the HUD + win logic).
- **Progressive palette:** data-driven **named toolboxes** growing per tier (`TOOLBOX_FOOTBALL_1..5`),
  set via `task.toolbox`, swapped live by `updateToolbox` (`AppLabPanel.tsx:454-469`). NOT the
  hardcoded Robo gray-out. Loops = bounded stdlib `controls_repeat_ext`.

### 7.4 Content / data model
- 11 tasks in `client/src/data/projects/football-cup.json`; register slug in `index.json` (id==slug).
- **Tiers:** `track` is only `core|bonus` and read by NO engine code today → **Bronze/Silver/Gold is
  an authoring convention** over `stepType` + `difficulty` (easy/medium/hard) + the live **2★/3★ mastery
  star**. (Extend the enum later for visible tier badges — small change.)
- **Forcing per build step:** `requireBlockType` + `maxBlocks` + `forcingHint` on `stageConfig`
  (`masteryStars` gate: step won't complete without the required block; only hat-descendants count)
  AND hard-force in the stage `getResult()` (score can't reach target without the `change score`
  rule). Prove each with a **headless sim** before shipping.
- **Concepts:** add any new conceptIds (variable, loop, sensing, operators…) to
  `client/src/data/concepts/registry.json` FIRST — `validate:lessons` hard-fails on unknown ids.
- Copy the arc from `tiny-l5-conditionals.json` (full 12-task reference).

### 7.5 Art
- **Sprites → coding-games (pixellab MCP):** striker sheet in the **4×7 32px** layout
  (idle/walk/kick/celebrate/sad → reuses the sheet-animation CSS free), + goalie, ball, goal-net,
  stadium backdrop, crowd; add a `stadium` theme to `props-catalog.json`. `npm run export-assets`
  (⚠️ diff `dist/assets` — regenerates ALL) → `npm run sync:classlab` → `client/public/tiny/assets/`.
- **Story beats → `gen-tiny-art.mjs` (fal.ai nano-banana-2):** add a `football` group + striker/coach/
  stadium bibles + ~8 beat images → `client/public/tiny/football/*.png`.
- Gotchas: filenames are the contract (never rename), real art not emoji, no keycap emoji, gates after sync.

### 7.6 AI (student path + the safety we must build)
- 3 endpoints on the **student token path** (`play.routes.ts`, `requireStudent`, server keys):
  `POST /api/play/ai/commentate` (new), extend `/api/play/ai/chat` (Coach), `POST /api/play/ai/genie`
  (new); prompt fns in `aiAssist.ts` with **new Grade 3-5 prompts** (don't copy the grades-9-12 ones).
- **Build the missing child-safety layer** (none exists): OpenAI moderation on kid free-text (Genie)
  + player name (Commentator interpolates it) + output filtering — a **C-class gate**.
- **Cost/reliability:** reuse `reserveSpend`/`noteSpend` caps; Commentator gets its OWN rate key +
  debounce (goals/wins only) + a **pre-written local fallback pool** so a slow model never stalls a
  live class; wrap every AI RPC in a client-side `Promise.race` **timeout** (codebase still lacks it).

### 7.7 Phased build order (vertical slice first)
1. **P0 — Engine spine:** `pitch` stage wired end-to-end; one hardcoded step where `when goal →
   change score` ticks the scoreboard. *Prove the loop before content.*
2. **P1 — Bronze slice:** steps 1-4 + checkpoint, real striker + keyboard + goal juice → a complete
   playable Bronze game. **← first thing to demo/playtest.**
3. **P2 — Silver:** goalie AI + timer + win/lose + conditional/operator blocks + steps 5-8.
4. **P3 — Gold + AI:** Genie/Commentator/Coach + moderation + timeout + steps 9-11 + leaderboard.
5. **P4 — Polish/calibrate:** headless forcing sims, playtest to tune the 55/80/100% lines, art pass.
6. **(Later) Option 2** — cooperative scheduler for kid-scripted concurrent sprites.
