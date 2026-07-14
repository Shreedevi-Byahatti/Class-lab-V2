/**
 * shootoutSim — the PURE game logic for the "World Cup: Penalty Shootout" stage
 * (variables, G3-5). A sibling of `pitchSim.ts`, same discipline.
 *
 * SINGLE SOURCE OF TRUTH for the shot outcome + the score/win state. Imported by
 * BOTH the on-screen stage (`ShootoutStage.tsx`) AND the headless harness
 * (`scripts/shootout-playtest.mjs`, via Node's native TS type stripping) so the
 * number a kid sees and the number the harness proves-forcing against come from
 * the exact same code. No React, no DOM, no timers — a plain deterministic value
 * object. Deliberately NO TS-only runtime syntax (no enums / namespaces) — only
 * erasable type annotations — so Node can strip the types and import it directly.
 *
 * ── THE LESSON: aim + power are VARIABLES the kid writes ───────────────────────
 * Each penalty the kid SETs a direction (`aim`, a choice box) and a number
 * (`power`), can CHANGE the number between kicks, then `shoot`. The keeper is
 * DETERMINISTIC (no RNG in P1): a shot scores only when the power is inside the
 * scoring band AND the aim beats the keeper's covered lane. So "reach the target"
 * is genuine proof the aim + power variables did the work.
 *
 * ── THE STRUCTURAL ANTI-CHEAT (why this gate is airtight) ──────────────────────
 * The ONLY path that raises `myScore` is a real goal inside `shoot()`. There is
 * NO absolute-write block (`set myScore` does not exist), so — unlike pitch, which
 * needs `singleGoalChanges` to reject `set score to N` — a shortcut is unbuildable
 * by construction. The deterministic keeper makes each specific cheat LOSE by
 * enumeration (an un-aimed / soft / too-hard kick is saved or missed). The
 * `genuineGoals === myScore` clause in `forcingSatisfied()` is a forward-compat
 * brace that keeps the gate honest the day P2/P3 adds any `myScore` mutator.
 *
 * ── TWO WIN MODES ─────────────────────────────────────────────────────────────
 * "tally" (L1-L3): the board win fires the instant `myScore >= goalTarget`.
 * "shootout" (L4): a real best-of-`totalRounds` vs a deterministic rival, with
 * early-clinch, regulation decision, and sudden death.
 */

/** Aim lane the kid picks (a "choice box"). */
export type Aim = "left" | "centre" | "right";
/** The resolved result of one kick. */
export type Outcome = "goal" | "save" | "miss" | "none";
/** Why a shot was saved — lets the stage tell the kid WHICH variable to fix. */
export type SaveReason = "soft" | "blocked" | null;

/** The deterministic keeper (the forcing knob). */
export type ShootoutKeeper = {
  /** Which lane is defended. "none" = open goal (only power matters). "mirror"
   *  is defined for P2 (copies the kid's previous aim) — unused by any P1 lesson. */
  cover?: "none" | "left" | "centre" | "right" | "mirror";
  /** Scoring band floor (default 4). A power below `lo` is caught ("too soft"). */
  minPower?: number;
  /** Scoring band ceiling (default 9). A power above `hi` sails over ("miss"). */
  maxPower?: number;
  /** How much the band rises each kick (default 0). Makes L3's target move. */
  climb?: number;
};

/** The `shootout` stage config, kept in lockstep with `ShootoutConfig` in
 *  `client/src/data/projects/schema.ts`. */
export type ShootoutConfig = {
  /** "tally" (reach N goals) or "shootout" (best-of-N vs a rival). Default "tally". */
  winMode?: "tally" | "shootout";
  /** ("tally") goals needed to win. Default 3. */
  goalTarget?: number;
  /** ("shootout") regulation length. Default 5. */
  totalRounds?: number;
  /** The deterministic keeper. */
  keeper?: ShootoutKeeper;
  /** ("shootout") the deterministic opponent — one boolean per regulation kick. */
  rivalPlan?: boolean[];
  /** ("shootout") whether the rival scores in sudden death. Default false (winnable). */
  rivalSuddenDeathScores?: boolean;
  /** ("shootout") whether a regulation tie goes to sudden death. Default true. */
  suddenDeath?: boolean;
  /** Slider/clamp cap for `power`. Default 10. */
  powerMax?: number;
  /** RESERVED — P2 random keeper seed. Unused in P1. */
  seed?: number;
  /** Which side the goal sits on (PURELY VISUAL — read only by the stage). */
  goalSide?: "right" | "top" | "left" | "bottom";
  /** Flavor name shown on the keeper. */
  keeperName?: string;
  /** Static forcing twins (identical trio to PitchConfig). */
  maxBlocks?: number;
  requireBlockType?: string[];
  forcingHint?: string;
};

/** A running shootout. All mutation goes through the mutators + `shoot()` so the
 *  score, the win, and the forcing check stay consistent. */
export type ShootoutSim = {
  // kid-WRITTEN variables (the lesson):
  readonly aim: Aim;
  readonly power: number;
  // sim-OWNED variables (READ-only; surfaced in P3, never a P1 gate):
  readonly myScore: number;
  readonly rivalScore: number;
  readonly round: number;
  readonly saves: number;
  // match flow:
  readonly won: boolean;
  readonly matchOver: boolean;
  readonly lastOutcome: Outcome;
  readonly saveReason: SaveReason;
  /** === myScore by construction (the forward-compat brace). */
  readonly genuineGoals: number;
  /** The active scoring band for the CURRENT kick — the stage paints this. */
  readonly currentBand: { lo: number; hi: number };
  // action + mutators (the rt.* verbs route here):
  setAim(dir: Aim): void;
  setPower(n: number): void;
  changePower(n: number): void;
  shoot(): void;
  reset(): void;
  isSolved(): boolean;
  forcingSatisfied(): boolean;
};

/** Coerce any block input to a whole, finite number (Blockly shadows emit
 *  floats/strings). */
function toInt(n: number): number {
  const v = Math.floor(Number(n));
  return Number.isFinite(v) ? v : 0;
}

/** Normalise an aim string to a valid lane (defaults to "centre"). */
function toAim(dir: string): Aim {
  return dir === "left" || dir === "right" ? dir : "centre";
}

/**
 * Create a fresh shootout. `goalTarget`/`totalRounds` are clamped to at least 1
 * so a mis-authored `0` can never make the match start already decided.
 */
export function createShootoutSim(config: ShootoutConfig): ShootoutSim {
  const winMode = config.winMode === "shootout" ? "shootout" : "tally";
  const goalTarget = Math.max(1, toInt(config.goalTarget ?? 3));
  const totalRounds = Math.max(1, toInt(config.totalRounds ?? 5));
  const powerMax = Math.max(1, toInt(config.powerMax ?? 10));
  const suddenDeath = config.suddenDeath !== false; // default true
  const rivalSuddenDeathScores = config.rivalSuddenDeathScores === true; // default false
  const rivalPlan = config.rivalPlan ?? [];

  const cover = config.keeper?.cover ?? "none";
  const minPower = toInt(config.keeper?.minPower ?? 4);
  const maxPower = toInt(config.keeper?.maxPower ?? 9);
  const climb = Math.max(0, toInt(config.keeper?.climb ?? 0));

  // kid-written state:
  let aim: Aim = "centre"; // un-aimed ⇒ dead centre
  let power = 0; // un-powered ⇒ soft (caught)
  // sim-owned state:
  let myScore = 0;
  let genuineGoals = 0;
  let rivalScore = 0;
  let round = 0; // kicks taken (0-based; the board shows round+1)
  let saves = 0;
  let won = false;
  let matchOver = false;
  let lastOutcome: Outcome = "none";
  let saveReason: SaveReason = null;
  let inSuddenDeath = false;
  const aimHistory: Aim[] = []; // (P2 "mirror" keeper)

  // Which lane the keeper defends on this kick.
  const keeperZone = (kickIndex: number): "none" | "left" | "centre" | "right" => {
    if (cover === "mirror") {
      if (kickIndex === 0) return "centre";
      return aimHistory[kickIndex - 1] ?? "centre";
    }
    return cover;
  };

  // The one source of goal/save/miss truth.
  const resolveShot = (
    a: Aim,
    p: number,
    kickIndex: number,
  ): { outcome: Outcome; saveReason: SaveReason } => {
    const lo = minPower + climb * kickIndex;
    const hi = maxPower + climb * kickIndex;
    if (p < lo) return { outcome: "save", saveReason: "soft" }; // too soft — gathered
    if (p > hi) return { outcome: "miss", saveReason: null }; // skied / wide
    const zone = keeperZone(kickIndex);
    if (zone !== "none" && a === zone) return { outcome: "save", saveReason: "blocked" };
    return { outcome: "goal", saveReason: null }; // in-band AND out-aimed
  };

  return {
    get aim() {
      return aim;
    },
    get power() {
      return power;
    },
    get myScore() {
      return myScore;
    },
    get rivalScore() {
      return rivalScore;
    },
    get round() {
      return round;
    },
    get saves() {
      return saves;
    },
    get won() {
      return won;
    },
    get matchOver() {
      return matchOver;
    },
    get lastOutcome() {
      return lastOutcome;
    },
    get saveReason() {
      return saveReason;
    },
    get genuineGoals() {
      return genuineGoals;
    },
    get currentBand() {
      const kickIndex = round;
      return { lo: minPower + climb * kickIndex, hi: maxPower + climb * kickIndex };
    },
    setAim(dir: Aim) {
      aim = toAim(dir);
    },
    setPower(n: number) {
      power = Math.max(0, Math.min(powerMax, toInt(n)));
    },
    changePower(n: number) {
      power = Math.max(0, Math.min(powerMax, power + toInt(n)));
    },
    shoot() {
      if (matchOver) return; // over-long loops are safe no-ops
      const kickIndex = round;
      const r = resolveShot(aim, power, kickIndex);
      aimHistory.push(aim);
      lastOutcome = r.outcome;
      saveReason = r.saveReason;
      if (r.outcome === "goal") {
        myScore += 1;
        genuineGoals += 1;
      } else if (r.outcome === "save") {
        saves += 1;
      }
      round += 1;

      if (winMode === "tally") {
        if (myScore >= goalTarget) {
          won = true;
          matchOver = true;
        }
        return;
      }

      // ── shootout mode: the rival kicks this round (deterministic) ──
      const rivalGoal = inSuddenDeath ? rivalSuddenDeathScores : !!rivalPlan[kickIndex];
      if (rivalGoal) rivalScore += 1;

      if (inSuddenDeath) {
        if (r.outcome === "goal" && !rivalGoal) {
          won = true;
          matchOver = true; // kid wins sudden death
        } else if (rivalGoal && r.outcome !== "goal") {
          matchOver = true; // kid loses sudden death
        }
        return; // else the SD round is tied → play on
      }

      const left = totalRounds - Math.min(round, totalRounds); // kicks each side has left
      if (myScore > rivalScore + left) {
        won = true;
        matchOver = true; // clinched early
      } else if (rivalScore > myScore + left) {
        matchOver = true; // lost early
      } else if (round >= totalRounds) {
        // regulation complete
        if (myScore > rivalScore) {
          won = true;
          matchOver = true;
        } else if (myScore < rivalScore) {
          matchOver = true;
        } else if (suddenDeath) {
          inSuddenDeath = true; // tie → sudden death
        } else {
          matchOver = true;
        }
      }
    },
    reset() {
      aim = "centre";
      power = 0;
      myScore = 0;
      genuineGoals = 0;
      rivalScore = 0;
      round = 0;
      saves = 0;
      won = false;
      matchOver = false;
      lastOutcome = "none";
      saveReason = null;
      inSuddenDeath = false;
      aimHistory.length = 0;
    },
    isSolved() {
      return won;
    },
    forcingSatisfied() {
      if (winMode === "shootout") return won && genuineGoals === myScore;
      return myScore >= goalTarget && genuineGoals === myScore;
    },
  };
}
