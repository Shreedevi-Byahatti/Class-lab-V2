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
/** Why a shot was saved — lets the stage tell the kid WHICH variable to fix.
 *  "tackled" (P2) = a give-and-go shot fired with no live pass (no receiver window). */
export type SaveReason = "soft" | "blocked" | "tackled" | null;

/** The deterministic keeper (the forcing knob). */
export type ShootoutKeeper = {
  /** Which lane is defended. "none" = open goal (only power matters). "mirror"
   *  copies the kid's previous aim. "reader" (P2) dives to the kid's feint (or aim
   *  if no feint). "telegraph" commits to `plan[round]` as the whistle blows — the
   *  kid SEES the lean, reads it with the 🧤 sensor, and aims away. */
  cover?: "none" | "left" | "centre" | "right" | "mirror" | "reader" | "telegraph";
  /** ("telegraph") the per-round committed lanes, cycled past the end. Authored
   *  per step and harness-proven: under the one-shot-per-round rule a sensor-less
   *  whistle handler aims the SAME lane every round, so a plan only has to cover
   *  each constant lane often enough that no constant reaches the win threshold.
   *  (Without a plan, telegraph falls back to the seeded parity lane — which
   *  ALTERNATES, is blind-beatable, and must never ship in a lesson.) */
  plan?: Aim[];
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
  /** "tally" (reach N goals), "shootout" (best-of-N vs a rival), or "claim" (the
   *  compare-Final: the board shows a finished tally and the child lifts the cup
   *  only if `my score > rival score`). Default "tally". */
  winMode?: "tally" | "shootout" | "claim";
  /** ("tally") goals needed to win. Default 3. */
  goalTarget?: number;
  /** ("claim") the finished shootout tally shown on the board for the compare-
   *  Final. The child compares these two and lifts the cup only if ahead. */
  startMyScore?: number;
  startRivalScore?: number;
  /** ("shootout") regulation length. Default 5. */
  totalRounds?: number;
  /** The deterministic keeper. */
  keeper?: ShootoutKeeper;
  /** (game mode) outfield defenders that ALSO block a lane — the escalation
   *  (0 → 1 static → 1 moving → 2 moving). `move:true` patrols a shifting lane the
   *  kid must READ via the defenderBlocking sensor; static holds `lane`. */
  defenders?: Array<{ lane?: Aim; move?: boolean }>;
  /** (game mode) misses allowed before game over (e.g. 5). Unset = unlimited (the
   *  teaching steps stay retry-friendly); set on the arcade/challenge endgame where
   *  the score is the payoff. */
  lives?: number;
  /** ("shootout") the deterministic opponent — one boolean per regulation kick. */
  rivalPlan?: boolean[];
  /** ("shootout") whether the rival scores in sudden death. Default false (winnable). */
  rivalSuddenDeathScores?: boolean;
  /** ("shootout") whether a regulation tie goes to sudden death. Default true. */
  suddenDeath?: boolean;
  /** Slider/clamp cap for `power`. Default 10. */
  powerMax?: number;
  /** Seed for the (reserved) telegraph keeper. */
  seed?: number;
  /** (P2) the world driver runs the rounds and fires the kid's registered event
   *  handlers (when-whistle / when-I-receive), instead of the kid's flat program. */
  worldDriven?: boolean;
  /** (P2) a shot only scores while inside a broadcast's receiver window — forces
   *  the give-and-go (broadcast "pass" → when I get the pass → shoot). */
  requirePass?: boolean;
  /** (P2, visual only) the keeper animates a dive/lean reaction (read by the stage). */
  keeperReacts?: boolean;
  /** Which side the goal sits on (PURELY VISUAL — read only by the stage). */
  goalSide?: "right" | "top" | "left" | "bottom";
  /** Flavor name shown on the keeper. */
  keeperName?: string;
  /** (PURELY VISUAL — read only by the stage) which striker sprite sheet to
   *  render. Defaults to the blue kit; the final swaps in the gold champion kit.
   *  `strikerGirlChampion` is the girl-picker's gold kit, resolved at runtime by
   *  resolveStrikerConfig (never authored in JSON). */
  strikerSheet?: "striker" | "strikerChampion" | "strikerGirl" | "strikerGirlChampion";
  /** (PURELY VISUAL — resolved at runtime from the child's club picks, never
   *  authored in JSON.) `clubKeeperSheet` is the child's own club keeper — shown
   *  making the stop/concede on the RIVAL's kicks; `stadiumBg` is the child's
   *  home stadium backdrop key. Both flow through resolveStrikerConfig. */
  clubKeeperSheet?: "keeperFox" | "keeperBolt";
  stadiumBg?: "classic" | "night" | "sunset";
  /** Which sim slots a student-CREATED Blockly variable may drive in this task
   *  (the C2 true-variables step config). Unset/empty = variables have no sim
   *  effect (every pre-existing lesson is byte-identical). L2 authors ["power"],
   *  L3 authors ["aim","power"]. */
  variableSlots?: Array<"power" | "aim">;
  /** Static forcing twins (identical trio to PitchConfig). */
  maxBlocks?: number;
  requireBlockType?: string[];
  forcingHint?: string;
};

/** Words a kid might put in a CHOICE variable that mean an aim lane. */
const AIM_WORDS: Record<string, Aim> = {
  left: "left",
  right: "right",
  centre: "centre",
  center: "centre",
  middle: "centre",
};

/**
 * Route a student-created variable write onto a sim slot (the C2 design).
 *
 * WHY THIS SHAPE (kid-proof by construction, no magic-string-only matching):
 *  1. NAME first — a variable the lesson asked them to name ("power"/"aim")
 *     always drives its slot: the taught contract is deterministic.
 *  2. VALUE KIND second — a mis-named variable still visibly works: a box
 *     holding an aim word (left/right/middle…) drives aim, a box holding a
 *     number drives power. The thing they put IN the box decides what it
 *     steers, which matches the lesson's own framing (power holds a NUMBER,
 *     aim holds a CHOICE).
 *  3. SINGLE-SLOT fallback — in L2 there is only one slot (power), so ANY
 *     created variable drives it: make → name → set → observe always observes.
 * Creation order is deliberately NOT used: deleting + re-making a variable
 * would silently rebind it, and order is invisible to the child.
 * Returns the slot written, or null when the write has no sim meaning
 * (multi-slot lesson + unroutable value → it stays a plain variable).
 */
export function routeShootoutVar(
  slots: Array<"power" | "aim">,
  name: string,
  value: unknown,
): { slot: "power" | "aim"; value: number | Aim } | null {
  if (!slots || slots.length === 0) return null;
  const n = String(name ?? "").trim().toLowerCase();
  const strVal = typeof value === "string" ? value.trim().toLowerCase() : null;
  const aimWord = strVal !== null && strVal in AIM_WORDS ? AIM_WORDS[strVal] : null;
  // A number only when the value genuinely is one — NEVER coerce garbage.
  // Number("left") is NaN, and the old blind Number(value) here let an
  // aim-word write zero the power slot (kid loses with no explanation).
  const num =
    typeof value === "number" && Number.isFinite(value)
      ? value
      : strVal !== null && strVal !== "" && Number.isFinite(Number(strVal))
        ? Number(strVal)
        : null;
  const has = (s: "power" | "aim") => slots.includes(s);
  // 1. exact name match (the taught path) — but the VALUE still has to fit;
  //    a misfit value falls through to value-kind rescue instead of lying.
  if (n === "power" && has("power") && num !== null) return { slot: "power", value: num };
  if (n === "aim" && has("aim") && aimWord) return { slot: "aim", value: aimWord };
  // 2. value-kind routing (mis-named variables still visibly work).
  if (aimWord && has("aim")) return { slot: "aim", value: aimWord };
  if (num !== null && has("power")) return { slot: "power", value: num };
  // 3. single-slot lesson: any FITTING set drives the one slot; an unfitting
  //    write stays a plain variable (no-op) rather than corrupting the slot.
  if (slots.length === 1) {
    if (slots[0] === "power" && num !== null) return { slot: "power", value: num };
    if (slots[0] === "aim" && aimWord) return { slot: "aim", value: aimWord };
  }
  return null;
}

/**
 * Resolve the striker sprite the stage should render from the raw (authored)
 * config + the child's pick. ONE place so personalization can't depend on which
 * render path (SproutSidebar stepFocus vs AppLabPanel) a project happens to use:
 *  - an authored champion kit (the final) becomes the GIRL champion for a
 *    girl-picker, so the reward matches her player;
 *  - an unset sheet is filled with the child's pick;
 *  - an authored non-champion sheet always wins (the author meant it).
 */
export function resolveStrikerConfig(
  raw: ShootoutConfig,
  characterSheet: Record<string, string> | undefined,
): ShootoutConfig {
  const chosen = characterSheet?.strikerSheet as ShootoutConfig["strikerSheet"] | undefined;
  const patch: Partial<ShootoutConfig> = {};
  if (raw.strikerSheet === "strikerChampion" && chosen === "strikerGirl")
    patch.strikerSheet = "strikerGirlChampion";
  else if (chosen && !raw.strikerSheet) patch.strikerSheet = chosen;
  // The child's CLUB picks (both purely visual, authored config always wins):
  // their keeper look (shown on the rival's kicks) + their home stadium.
  const keeper = characterSheet?.keeperSheet as ShootoutConfig["clubKeeperSheet"] | undefined;
  if ((keeper === "keeperFox" || keeper === "keeperBolt") && !raw.clubKeeperSheet)
    patch.clubKeeperSheet = keeper;
  const bg = characterSheet?.stadiumBg as ShootoutConfig["stadiumBg"] | undefined;
  if ((bg === "classic" || bg === "night" || bg === "sunset") && !raw.stadiumBg)
    patch.stadiumBg = bg;
  return Object.keys(patch).length > 0 ? { ...raw, ...patch } : raw;
}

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
  /** (game mode) misses left before game over; 0 when lives are unset (unlimited). */
  readonly livesLeft: number;
  // match flow:
  readonly won: boolean;
  readonly matchOver: boolean;
  /** (shootout) true once a regulation tie has gone to sudden death. Surfaced so
   *  the stage can treat a stalled SD as match-decided (not "still running"). */
  readonly inSuddenDeath: boolean;
  readonly lastOutcome: Outcome;
  readonly saveReason: SaveReason;
  /** === myScore by construction (the forward-compat brace). */
  readonly genuineGoals: number;
  /** The active scoring band for the CURRENT kick — the stage paints this. */
  readonly currentBand: { lo: number; hi: number };
  /** (P2) the lane the keeper DOVE to on the last shot — for the dive animation. */
  readonly lastKeeperLane: "none" | "left" | "centre" | "right";
  /** (P2) the side the kid feinted this round (the reader keeper leans here). */
  readonly lastCommit: Aim | null;
  /** (Act 3) the lane the mirror keeper will dive to THIS round (= the kid's last
   *  aim) — read directly by the stage to pre-position Mira (legibility). */
  readonly nextKeeperLane: "none" | "left" | "centre" | "right";
  // action + mutators (the rt.* verbs route here):
  setAim(dir: Aim): void;
  setPower(n: number): void;
  changePower(n: number): void;
  /** (C2 true variables) a student-CREATED Blockly variable was set. Routes the
   *  write onto a sim slot per `config.variableSlots` (see routeShootoutVar);
   *  a no-op when the task declares no slots. */
  setVar(name: string, value: unknown): void;
  shoot(): void;
  /** (Final) claim the trophy — wins only if my score > rival score. */
  liftCup(): void;
  reset(): void;
  isSolved(): boolean;
  forcingSatisfied(): boolean;
  // (P2) event-runtime methods — no-ops / trivial when worldDriven is false:
  feint(dir: string): void;
  enterReceiver(msg: string): void;
  exitReceiver(msg: string): void;
  beginRound(): { message: string; done: boolean };
  endRound(): { over: boolean };
  /** (Act 3) the read-and-react sensor: is the (mirror) keeper diving to `lane`
   *  this round? A pure read — never mutates, never halts. */
  keeperDiving(lane: string): boolean;
  /** (game mode) is a defender covering `lane` this round? A pure read for if/else
   *  — the twin of keeperDiving that powers the read-and-react moving defender. */
  defenderBlocking(lane: string): boolean;
  /** (game mode) the lanes defenders cover THIS round — for the stage to place them. */
  readonly defenderLanes: Aim[];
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
  const winMode =
    config.winMode === "shootout" ? "shootout" : config.winMode === "claim" ? "claim" : "tally";
  const goalTarget = Math.max(1, toInt(config.goalTarget ?? 3));
  const startMyScore = Math.max(0, toInt(config.startMyScore ?? 0));
  const startRivalScore = Math.max(0, toInt(config.startRivalScore ?? 0));
  const totalRounds = Math.max(1, toInt(config.totalRounds ?? 5));
  const powerMax = Math.max(1, toInt(config.powerMax ?? 10));
  const suddenDeath = config.suddenDeath !== false; // default true
  const rivalSuddenDeathScores = config.rivalSuddenDeathScores === true; // default false
  const rivalPlan = config.rivalPlan ?? [];

  const cover = config.keeper?.cover ?? "none";
  const minPower = toInt(config.keeper?.minPower ?? 4);
  const maxPower = toInt(config.keeper?.maxPower ?? 9);
  const climb = Math.max(0, toInt(config.keeper?.climb ?? 0));
  // (game mode) outfield defenders that also block a lane (the escalation).
  const defenders = Array.isArray(config.defenders) ? config.defenders : [];
  const livesEnabled = typeof config.lives === "number" && config.lives > 0;
  const startLives = livesEnabled ? toInt(config.lives ?? 0) : 0;
  // (P2) event-runtime flags. When `worldDriven` is false the whole P2 layer is
  // inert and the sim behaves byte-identically to P1.
  const worldDriven = config.worldDriven === true;
  const requirePass = config.requirePass === true;
  const seed = toInt(config.seed ?? 0);
  const seededLane = (i: number): "left" | "right" => ((seed + i * 7) & 1 ? "right" : "left");

  // kid-written state:
  let aim: Aim = "centre"; // un-aimed ⇒ dead centre
  let power = 0; // un-powered ⇒ soft (caught)
  // sim-owned state:
  let myScore = winMode === "claim" ? startMyScore : 0;
  let genuineGoals = winMode === "claim" ? startMyScore : 0;
  let rivalScore = winMode === "claim" ? startRivalScore : 0;
  let round = 0; // kicks taken (0-based; the board shows round+1)
  let saves = 0;
  let livesLeft = startLives;
  let won = false;
  let matchOver = false;
  let lastOutcome: Outcome = "none";
  let saveReason: SaveReason = null;
  let inSuddenDeath = false;
  const aimHistory: Aim[] = []; // (P2 "mirror" keeper)
  // (P2) event-runtime state. All inert unless worldDriven.
  let roundActive = !worldDriven; // P1: always live. Act 2: opened per round by the driver.
  // (Act 3) exactly ONE resolving shot per world-opened round. Without this a kid
  // could unroll several shoots in one when-whistle handler and beat the mirror
  // keeper reading NOTHING — so reading + a conditional would not be forced.
  let shotThisRound = false;
  let roundsOpened = 0; // driver budget — the tally-loss trigger (never `round`).
  let receiverDepth = 0; // >0 ONLY while a broadcast is dispatching (the requirePass gate).
  let lastCommit: Aim | null = null; // set by feint(); the reader keeper dives here.
  let lastKeeperLane: "none" | "left" | "centre" | "right" = "none";

  // Which lane the keeper defends on this kick.
  const keeperZone = (kickIndex: number): "none" | "left" | "centre" | "right" => {
    if (cover === "mirror") {
      if (kickIndex === 0) return "centre";
      return aimHistory[kickIndex - 1] ?? "centre";
    }
    // (P2) the reader keeper dives to the kid's feint if they sold one, else to
    // their aim — so ONLY a side feint (aim stays centre) sends the keeper wrong.
    if (cover === "reader") return lastCommit ?? aim;
    if (cover === "telegraph") {
      const plan = config.keeper?.plan;
      if (plan && plan.length > 0) return toAim(plan[kickIndex % plan.length]);
      return seededLane(kickIndex); // fallback only — alternates, never ship in a lesson
    }
    return cover;
  };

  // Which lanes the outfield defenders cover this kick. Static defenders hold their
  // `lane` (aim to the open lane). A MOVING defender covers where you LAST aimed —
  // airtight read-and-react (a constant aim is always blocked, so you MUST read it via
  // defenderBlocking and aim away), exactly like the mirror keeper. Kick 0 it sits on
  // its start lane.
  const defenderZones = (kickIndex: number): Aim[] =>
    defenders.map((d) => {
      if (!d.move) return d.lane ?? "centre";
      if (kickIndex === 0) return d.lane ?? "centre";
      return aimHistory[kickIndex - 1] ?? "centre";
    });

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
    if (defenderZones(kickIndex).includes(a)) return { outcome: "save", saveReason: "blocked" }; // a defender covers this lane
    return { outcome: "goal", saveReason: null }; // in-band AND out-aimed (keeper + defenders)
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
    get livesLeft() {
      return livesLeft;
    },
    get won() {
      return won;
    },
    get matchOver() {
      return matchOver;
    },
    get inSuddenDeath() {
      return inSuddenDeath;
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
    get lastKeeperLane() {
      return lastKeeperLane;
    },
    get lastCommit() {
      return lastCommit;
    },
    get nextKeeperLane() {
      return keeperZone(round);
    },
    get defenderLanes() {
      return defenderZones(round);
    },
    setAim(dir: Aim) {
      aim = toAim(dir);
    },
    setPower(n: number) {
      power = Math.max(0, Math.min(powerMax, toInt(n)));
    },
    setVar(name: string, value: unknown) {
      const routed = routeShootoutVar(config.variableSlots ?? [], name, value);
      if (!routed) return;
      if (routed.slot === "power") power = Math.max(0, Math.min(powerMax, toInt(routed.value as number)));
      else aim = toAim(String(routed.value));
    },
    changePower(n: number) {
      power = Math.max(0, Math.min(powerMax, power + toInt(n)));
    },
    shoot() {
      if (matchOver) {
        // over-long loops are safe no-ops for the SCORE, but clear the last
        // outcome so the stage doesn't re-flash a phantom GOOOAL / re-roar /
        // inflate the read-streak on kicks fired after the match is decided.
        lastOutcome = "none";
        saveReason = null;
        return;
      }
      if (winMode === "claim") return; // the compare-Final has no kicks
      // (P2) a shot fired outside a world-opened round is a silent no-op — the
      // event hat is load-bearing (a bare `shoot` under the flag cannot win).
      if (worldDriven && !roundActive) {
        lastOutcome = "none";
        saveReason = null;
        return;
      }
      // (Act 3) one resolving shot per world-opened round — a 2nd+ shoot in the
      // same handler is a silent no-op, so a kid can't unroll or alternate to beat
      // the mirror keeper: reading it + a conditional is the only winning path.
      if (worldDriven && shotThisRound) {
        lastOutcome = "none";
        saveReason = null;
        return;
      }
      shotThisRound = true;
      const kickIndex = round;
      // (P2) requirePass: a shot with no live pass window (receiverDepth===0) is
      // TACKLED — forcing the shot to sit INSIDE the `when I get the pass` body.
      // It FALLS THROUGH to the normal resolution (no early return) so shootout
      // mode still runs the rival kick + the clinch/SD decision.
      const rushed = worldDriven && requirePass && receiverDepth === 0;
      const r = rushed
        ? { outcome: "save" as Outcome, saveReason: "tackled" as SaveReason }
        : resolveShot(aim, power, kickIndex);
      lastKeeperLane = rushed ? "none" : keeperZone(kickIndex);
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
      // (game mode) a miss or save costs a life; running out ends the game as a
      // loss (won stays false). A goal never costs a life. Unset lives = unlimited.
      if (livesEnabled && r.outcome !== "goal") {
        livesLeft -= 1;
        if (livesLeft <= 0) matchOver = true;
      }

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
    liftCup() {
      // (Final) the child claims the trophy after comparing the two scores. Wins
      // ONLY if genuinely ahead — an unconditional lift while behind is a clean
      // loss. The COMPARE is forced statically (requireBlockType logic_compare +
      // shootout_lift_cup), the same discipline as change_power in L3.
      if (matchOver) return;
      if (myScore > rivalScore) won = true;
      matchOver = true;
    },
    reset() {
      aim = "centre";
      power = 0;
      myScore = winMode === "claim" ? startMyScore : 0;
      genuineGoals = winMode === "claim" ? startMyScore : 0;
      rivalScore = winMode === "claim" ? startRivalScore : 0;
      round = 0;
      saves = 0;
      livesLeft = startLives;
      won = false;
      matchOver = false;
      lastOutcome = "none";
      saveReason = null;
      inSuddenDeath = false;
      aimHistory.length = 0;
      // (P2)
      roundActive = !worldDriven;
      shotThisRound = false; // (Act 3)
      roundsOpened = 0;
      receiverDepth = 0;
      lastCommit = null;
      lastKeeperLane = "none";
    },
    isSolved() {
      return won;
    },
    forcingSatisfied() {
      if (winMode === "shootout" || winMode === "claim") return won && genuineGoals === myScore;
      return myScore >= goalTarget && genuineGoals === myScore;
    },
    // ── (P2) event-runtime methods — no-ops / trivial when worldDriven is false ──
    feint(dir: string) {
      lastCommit = toAim(dir);
    },
    enterReceiver(_msg: string) {
      receiverDepth += 1;
    },
    exitReceiver(_msg: string) {
      receiverDepth = Math.max(0, receiverDepth - 1);
    },
    beginRound() {
      if (matchOver) return { message: "", done: true };
      roundActive = true;
      shotThisRound = false; // (Act 3) fresh shot budget for the new round
      roundsOpened += 1;
      receiverDepth = 0;
      lastCommit = null;
      // Every required P2 lesson fires the "whistle" message (the telegraph
      // keeper's per-lane message is reserved for P3).
      return { message: "whistle", done: false };
    },
    keeperDiving(lane: string) {
      // (Act 3) the read-and-react sensor: is the keeper's committed lane THIS
      // round `lane`? For the mirror keeper this is the kid's last aim, known at
      // round start (read before aimHistory.push) — so no off-by-one.
      return keeperZone(round) === toAim(lane);
    },
    defenderBlocking(lane: string) {
      // (game mode) the read-and-react sensor for defenders — is any defender in
      // `lane` this round? Pure read (never mutates, never halts), like keeperDiving.
      return defenderZones(round).includes(toAim(lane));
    },
    endRound() {
      roundActive = false;
      // Once the driver's round budget is spent with no win AND we're not in
      // sudden death, the match is a clean loss (won stays false) → getResult
      // "unforced" → the step's forcingHint. Covers BOTH tally and shootout mode:
      // e.g. L8 (worldDriven shootout) with an empty when-I-get-the-pass never
      // shoots, so without this the driver spins to its guard cap and getResult
      // stays "running" (the bland nudge). The !inSuddenDeath guard preserves the
      // SD handoff (SD is set inside shoot() in the SAME driver iteration → play
      // on); in tally mode inSuddenDeath is never set, so tally is byte-identical.
      if (worldDriven && !matchOver && !inSuddenDeath && roundsOpened >= totalRounds) {
        matchOver = true;
      }
      // Sudden-death budget. A deterministic worldDriven handler fires the SAME
      // rule every SD round, so one that never resolves SD (mis-aims every kick,
      // or a config where the rival always ties) would spin the driver to its
      // guard cap with getResult stuck on "running" (the reported bug). SD can
      // only legitimately resolve by the kid scoring (the rival can't out-score a
      // scoring kid mid-SD), so a correct reader wins the FIRST SD round; cap SD
      // at `totalRounds` extra rounds and map any stalemate to a clean loss.
      else if (worldDriven && !matchOver && inSuddenDeath && roundsOpened >= totalRounds * 2) {
        matchOver = true;
      }
      return { over: matchOver };
    },
  };
}
