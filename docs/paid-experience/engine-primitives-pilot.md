# Engine primitives — "concept-forced" pilot (L5 + L6)

**Why:** the 1–10 teardown proved the engine judges only final position, so no concept
except L4's real-time tap is *required* to win. This pilot adds two self-forcing
primitives and rebuilds the two worst lessons (L5 conditionals 3/10, L6 variables 2.5/10)
onto them, as the proof before rollout.

## New contract (additive, backward-compatible)

### 1. A real VARIABLE the child authors + a count-gated door (L6)
- **Block** `var_change_crumbs` — "🍞 add 1 to Crumbs" (Blockly, `blocks.ts`). Generates
  `await rt.changeVar(1);`.
- **RPC** `changeVar(n)` — `worker-runtime.ts` rt → `worker.ts` dispatch → `StageHandlers.changeVar?`.
- **Stage** (`MazeStage`) tracks `varRef`/`varValue` (reset to 0). Handler adds `n`.
- **Win gate** `stageConfig.gateCount?: number` — when set, the win requires
  `atTarget && varValue >= gateCount` (the home door stays **locked 🔒** until then).
  Display: `stageConfig.varLabel` (default "Crumbs") shows `value / gateCount`.
- **Forced?** YES. The count is produced ONLY by the child's `add 1` block; forget it and
  the door never opens. The variable's *value* gates the outcome — the concept is
  load-bearing, not decorative.

### 2. Non-deterministic gaze — sensor-only (L5)
- `stageConfig.stealth.random?: boolean` (+ `lookProbability?: number`, default 0.5). When
  set, MazeStage generates a FRESH random gaze schedule on every reset/run; `gazeAt` reads
  it instead of the static `pattern[]`. The sequence is exposed ONLY through the
  `cat looking` sensor + the eye/danger telegraph.
- **Forced?** YES. A hardcoded move/hold sequence can't survive a rhythm that changes each
  run; only `repeat [ if cat looking → hold, else → move ]` wins. (Same anti-hardcode idea
  the engine already uses for `fogOfWar`.)
- **Legibility:** board-level danger tint + bigger eyes when looking, and the existing
  crash overlay reads as "Caught!" — fixes the "it's always the same" complaint.

## Already present (reused, not built)
- `stageConfig.crashOnWall` — a wall hit ends the run as a loss (fixes silent bonk-continue
  where wrong/overshoot programs still won). Used to harden debug/ordering levels.

## Out of scope for the pilot (rollout)
`maxBlocks`/`requireBlockType` budget (forces loops/nesting in L3/L7), grid de-duplication,
L8–L10 real synthesis, directional dodge. Pilot proves the pattern on L5/L6 first.
