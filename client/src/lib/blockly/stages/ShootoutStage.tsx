import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import { OptImage } from "@/components/shared/OptImage";
import type { CSSProperties } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createShootoutSim, type Aim, type ShootoutConfig, type ShootoutSim } from "./shootoutSim";
import { CLUB_KEEPER_POSE, DEFENDER_POSE, FootballSprite, KEEPER_MIRA_POSE, KEEPER_POSE, STRIKER_POSE } from "./footballScene";
import { isMuted, playChampionsFanfare, playCrowdAww, playCrowdRoar, playKeeperSave, playKickThwack, playWhistleSfx, toggleMuted } from "@/lib/sfx";

/**
 * ShootoutStage — the "World Cup: Penalty Shootout" stage (variables, G3-5).
 *
 * The kid codes the VARIABLES: "🎯 set aim to left", "💪 set power to 6",
 * "💪 change power by 2", then "⚽ shoot!". Scoring + the win live in
 * `shootoutSim` (the SINGLE source of truth, shared with the headless harness) —
 * this component drives the sim and paints it: a pitch + goal, a deterministic
 * keeper shown in its covered lane, a POWER METER with the live target band (the
 * load-bearing pedagogy — the kid SEES the window their power must land in), two
 * scoreboards (you + rival), round pips, and a four-way outcome flash that says
 * WHICH variable failed (too soft / keeper guessed your side / over the bar).
 *
 * FORCING IS THE ONLY WIN (the PitchStage discipline): every celebration is gated
 * on `sim.forcingSatisfied()`, never the raw board `won`. An honest loss maps to
 * getResult() "unforced" so AppLabPanel shows the step's forcingHint. There is no
 * write block for the score, so reaching the target IS proof the variables worked.
 *
 * Sizing note: plain flex + measured-px sizing (NOT cq units — the repo's Safari/
 * Firefox blank-stage gotcha), same as PitchStage.
 */
export type ShootoutStageRef = MazeStageRef;

type Props = {
  config: ShootoutConfig;
};

const FLASH_MS = 700;
// The read-streak ladder: consecutive goals escalate the celebration so SKILL
// (reading the keeper) is FELT, not just scored. Resets on any save or miss.
const SHOOTOUT_STREAK: Record<number, string> = { 2: "TWO IN A ROW!", 3: "HAT-TRICK!", 4: "ON FIRE! 🔥", 5: "UNSTOPPABLE!" };
const STEP_MS = 150; // a short beat so set/change visibly moves the meter before a shot
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type FlashKind = "goal" | "soft" | "blocked" | "miss" | "tackled";
const FLASH_LABEL: Record<FlashKind, string> = {
  goal: "GOOOAL! ⚽",
  soft: "Too soft, caught! 🧤",
  blocked: "Keeper guessed your side! 🧤",
  miss: "Over the bar! 😵",
  tackled: "Tackled! Pass first! 🦵",
};

/** Home-stadium pick (the child's club) → backdrop file. "classic" is the
 *  original stands art, so an unset pick renders byte-identically. */
const STADIUM_BG: Record<string, string> = {
  classic: "/tiny/footballbg/stands.png",
  night: "/tiny/footballbg/stands-night.png",
  sunset: "/tiny/footballbg/stands-sunset.png",
};

// ── Front-on penalty geometry (% of the stage) — the camera is ALWAYS behind the
//    ball looking at the goal; goalSide (a legacy config field) is ignored. ──
const GOAL_MOUTH_Y = 44;           // where the ball meets the goal line (far end)
/** Where the ball ends up on a shot: it flies from the spot UP to the goal,
 *  shifted across by the aim lane; the OUTCOME decides the reach (miss = over/
 *  wide the bar, save = stopped at the keeper's line, goal = into the net). */
function ballFlightTarget(aim: Aim, outcome: string): { x: number; y: number } {
  const shift = aim === "left" ? -14 : aim === "right" ? 14 : 0;
  let x = 50 + shift;
  let y = GOAL_MOUTH_Y - 5;                                    // up into the net
  if (outcome === "miss") { y = 26; x = 50 + shift * 1.5; }   // sails over the bar / wide
  else if (outcome === "save") { y = GOAL_MOUTH_Y; }          // stopped on the line by the keeper
  return { x, y };
}

export const ShootoutStage = forwardRef<MazeStageRef, Props>(function ShootoutStage({ config }, ref) {
  // One sim per mount, recreated whenever any forcing-relevant field changes.
  const simRef = useRef<ShootoutSim>(createShootoutSim(config));
  useMemo(() => {
    simRef.current = createShootoutSim(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    config.winMode,
    config.goalTarget,
    config.totalRounds,
    config.powerMax,
    config.worldDriven,
    config.requirePass,
    config.keeperReacts,
    JSON.stringify(config.keeper),
    JSON.stringify(config.rivalPlan),
    JSON.stringify(config.variableSlots), // (C2) slot routing is forcing-relevant
  ]);

  const shootoutMode = config.winMode === "shootout";
  const claimMode = config.winMode === "claim"; // the compare-Final (trophy ceremony)
  const powerMax = Math.max(1, Math.floor(config.powerMax ?? 10));
  const totalRounds = Math.max(1, Math.floor(config.totalRounds ?? 5));
  const goalTarget = Math.max(1, Math.floor(config.goalTarget ?? 3));

  // Initialise from the SIM, not 0 — claim mode starts with the frozen final
  // score on the board (5-3); a 0-0 board under a "the board says 5-3" story
  // was the reported step-12 incoherence.
  // RUN GENERATION token (P0 ghost-kick fix): the shoot handler sleeps ~540ms
  // of cinematic beats BEFORE touching the sim, and Stop / double-Play resets
  // the sim in place — the stale handler then fired a phantom centre/power-0
  // kick into the fresh run (rival phantom goals, a burned life on the final).
  // Every await-crossing handler captures the generation at entry and aborts
  // if reset() has bumped it since. Exception, by design: the plain value
  // setters (setPower / setAim / setVar) mutate at entry BEFORE any await —
  // their stale-RPC window is only the worker's 50ms stop grace, and a kid
  // program re-sets them before shooting anyway.
  const genRef = useRef(0);
  // (W1/W3) finale fanfare fires exactly once, on the won false→true edge.
  const wonRef = useRef(false);
  // (W2) the rival's kicks were invisible — the chip just ticked. Track the
  // score to banner every rival kick ("The Rivals step up… GOAL/SAVED").
  const prevRivalRef = useRef(simRef.current.rivalScore);
  const [rivalFlash, setRivalFlash] = useState<"goal" | "save" | null>(null);
  // (W1) stage-local mirror of the global mute, for the speaker toggle.
  const [sfxOn, setSfxOn] = useState(() => !isMuted());
  const [myScore, setMyScore] = useState(() => simRef.current.myScore);
  const [rivalScore, setRivalScore] = useState(() => simRef.current.rivalScore);
  const [roundNum, setRoundNum] = useState(0);
  const [power, setPower] = useState(0);
  const [aim, setAim] = useState<Aim>("centre");
  const [band, setBand] = useState<{ lo: number; hi: number }>(() => simRef.current.currentBand);
  const [won, setWon] = useState(false);
  const [flash, setFlash] = useState<FlashKind | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // (P2) the lane the keeper dove to (for the reactive dive) + a brief whistle beat.
  const [keeperLane, setKeeperLane] = useState<"none" | "left" | "centre" | "right">(
    // Pre-run truth (P1: she rendered CENTRE while the sim guarded LEFT): a
    // reactive keeper stands in her round-0 committed lane from the start.
    () => (config.keeper?.cover === "reader" ? "none" : simRef.current.nextKeeperLane),
  );
  // Whether the keeper has actually DIVED this round. Position and pose split:
  // at the whistle she STANDS (set pose) in her committed lane — the telegraph
  // tell — and only the shot flips her into the dive cell for that lane.
  const [keeperDove, setKeeperDove] = useState(false);
  // (W-wow) the keeper HOLDS the ball on a save (the caught pose), + a read-streak
  const [keeperCaught, setKeeperCaught] = useState(false);
  const streakRef = useRef(0);
  const [streakLabel, setStreakLabel] = useState("");
  // (game) outfield defender lanes (the escalation) + which lane's defender is
  // mid-JUMP because it just blocked a shot. A moving defender slides lanes via
  // the CSS left transition; the sim decides the lanes, we only draw them.
  const [defLanes, setDefLanes] = useState<Aim[]>(() => simRef.current.defenderLanes);
  const [defJumpLane, setDefJumpLane] = useState<Aim | null>(null);
  // (game) MOVING defenders visibly PATROL side-to-side while play is live (the
  // sim still decides the covered lane; this is liveliness, not position). Same
  // open-arms READY pose as a static defender — only the position sways (user:
  // stride poses mid-sway looked random).
  const [livesLeft, setLivesLeft] = useState(() => simRef.current.livesLeft);
  const [whistle, setWhistle] = useState(false);
  const whistleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // The ball's FLIGHT target on a shot (null = at rest by the striker). Set on
  // shoot so the ball visibly flies to the goal, shifted by aim, with power +
  // outcome deciding the reach (soft = short, in-band = net, over = past it).
  const [shot, setShot] = useState<{ x: number; y: number } | null>(null);
  // (C4) the cinematic kick — the striker RUNS UP (run → big stride), STRIKES,
  // then follows through while the ball flies. Pure theatre over the same sim.
  const [kickPhase, setKickPhase] = useState<"runup" | "strike" | null>(null);
  const [runFrame, setRunFrame] = useState(0);
  // (C4) strike EFFECTS — an impact burst at the boot + a 2px screen punch.
  const [kickFlash, setKickFlash] = useState(false);
  // Net RIPPLE — the ball hitting the net on a goal (G0 celebration).
  const [bulge, setBulge] = useState(false);
  const bulgeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Unmount hygiene: kill every pending timer + orphan in-flight handlers so
  // a step switch mid-run can't fire setState on a disposed stage.
  useEffect(() => () => {
    genRef.current += 1;
    if (flashTimer.current) clearTimeout(flashTimer.current);
    if (whistleTimer.current) clearTimeout(whistleTimer.current);
    if (bulgeTimer.current) clearTimeout(bulgeTimer.current);
  }, []);

  // Push the sim's state into React (no flash) — used by set/change so the meter
  // + aim marker move as the kid's program runs.
  const syncQuiet = () => {
    const sim = simRef.current;
    setPower(sim.power);
    setAim(sim.aim);
    setBand(sim.currentBand);
  };
  // Push everything AND flash the outcome of a shot. `lanesBefore` = the defender
  // lanes at the MOMENT of the kick (a moving defender shifts after it), so we can
  // tell a defender block from a keeper block and fire the right JUMP animation.
  const syncFromShot = async (lanesBefore?: Aim[]) => {
    const gen = genRef.current;
    const sim = simRef.current;
    setMyScore(sim.myScore);
    // NB: the rival's score is ticked LATER, with its own banner (see below), not
    // here — otherwise the chip pops during the child's own kick and spoils the reveal.
    setRoundNum(sim.round);
    setPower(sim.power);
    setBand(sim.currentBand);
    setWon(sim.forcingSatisfied());
    setKeeperLane(sim.lastKeeperLane); // the reactive keeper dove here
    setKeeperDove(sim.lastKeeperLane !== "none"); // …and shows the dive cell
    setDefLanes(sim.defenderLanes); // a moving defender slides to its next lane
    setLivesLeft(sim.livesLeft);
    // A blocked shot into a defender's pre-kick lane (and NOT the keeper's) = the
    // DEFENDER made the stop → it jumps for the block.
    if (sim.saveReason === "blocked" && lanesBefore?.includes(sim.aim) && sim.lastKeeperLane !== sim.aim) {
      setDefJumpLane(sim.aim);
      setTimeout(() => setDefJumpLane(null), FLASH_MS);
    }
    // A suppressed shot has no outcome (a no-op fired outside a world round, or a
    // 2nd shoot in the same round). Skip the ball flight AND the flash entirely —
    // otherwise the flash ternary below falls through to "soft" and lies with a
    // "Too soft — caught!" banner about a kick that never actually happened.
    if (sim.lastOutcome === "none") return;
    // Fly the ball to the goal.
    setShot(ballFlightTarget(sim.aim, sim.lastOutcome));
    if (sim.lastOutcome === "goal") {
      setBulge(true);
      if (bulgeTimer.current) clearTimeout(bulgeTimer.current);
      bulgeTimer.current = setTimeout(() => setBulge(false), 560);
    }
    const kind: FlashKind =
      sim.lastOutcome === "goal"
        ? "goal"
        : sim.lastOutcome === "miss"
          ? "miss"
          : sim.saveReason === "tackled"
            ? "tackled"
            : sim.saveReason === "blocked"
              ? "blocked"
              : "soft";
    if (flashTimer.current) clearTimeout(flashTimer.current);
    setFlash(kind);
    flashTimer.current = setTimeout(() => setFlash(null), FLASH_MS);
    // (W1/W-wow) the stadium answers the kick, and the read-streak escalates.
    if (kind === "goal") {
      streakRef.current += 1;
      const n = streakRef.current;
      setStreakLabel(SHOOTOUT_STREAK[n] ?? (n >= 6 ? "LEGENDARY! 🏆" : ""));
      playCrowdRoar(n - 1); // the roar climbs with the run
    } else {
      streakRef.current = 0;
      setStreakLabel("");
      if (kind === "soft" || kind === "blocked") {
        // A KEEPER SAVE, not a miss: the keeper wins the round. Its own cold sound
        // (fixes the old bug where a save played the crowd's "aww") + the caught pose.
        playKeeperSave();
        setKeeperCaught(true);
        setTimeout(() => setKeeperCaught(false), FLASH_MS + 300);
      } else {
        playCrowdAww(); // a wide miss — the keeper wasn't involved
      }
    }
    // (W1/W3) the FINAL's win (only the decider sets lives) gets the fanfare —
    // once, on the edge, so replays of the splash don't re-blast it.
    const nowWon = sim.forcingSatisfied();
    if (nowWon && !wonRef.current && config.lives) playChampionsFanfare();
    wonRef.current = nowWon;
    await sleep(FLASH_MS);
    if (gen !== genRef.current) return; // a new run owns the stage now
    setShot(null); // roll the ball back to the striker for the next kick
    // (W2) the rival's answer — every shootout round the rival kicks right
    // after ours; banner it so the duel is legible ("the chip just ticked").
    if (shootoutMode && !sim.won) {
      const rivalScored = sim.rivalScore > prevRivalRef.current;
      prevRivalRef.current = sim.rivalScore;
      setRivalScore(sim.rivalScore); // tick the chip WITH its banner, not during the kid's kick
      setRivalFlash(rivalScored ? "goal" : "save");
      if (rivalScored) playCrowdAww();
      else playCrowdRoar();
      await sleep(680);
      if (gen === genRef.current) setRivalFlash(null);
    } else {
      prevRivalRef.current = sim.rivalScore;
      setRivalScore(sim.rivalScore); // final / non-shootout: keep the chip in sync
    }
  };

  const handlers: StageHandlers = useMemo(
    () => ({
      // The VARIABLE verbs. A short beat so the meter/aim visibly move first.
      setAim: async (dir: string) => {
        simRef.current.setAim(dir as Aim);
        syncQuiet();
        await sleep(STEP_MS);
      },
      setPower: async (n: number) => {
        simRef.current.setPower(n);
        syncQuiet();
        // Let the meter CHARGE bar-by-bar to the chosen level before the next
        // block runs (the staggered light-up is ~70ms per bar) — the kid watches
        // their number become bars, then the kick happens.
        await sleep(Math.max(STEP_MS, 160 + simRef.current.power * 75));
      },
      // (C2) a student-CREATED variable was set. The sim routes it onto
      // power/aim per this task's `variableSlots`; then the same charge beat as
      // setPower so make → name → set → OBSERVE lands (the meter/aim chip move).
      setVar: async (name: string, value: unknown) => {
        simRef.current.setVar(name, value);
        syncQuiet();
        await sleep(Math.max(STEP_MS, 160 + simRef.current.power * 75));
      },
      changePower: async (n: number) => {
        simRef.current.changePower(n);
        syncQuiet();
        await sleep(STEP_MS);
      },
      // The action — the CINEMATIC kick: run-up (run → big stride) → strike at
      // the ball → the sim resolves → follow-through while the ball flies and
      // the keeper dives. The theatre never touches the outcome (sim decides).
      shoot: async () => {
        const gen = genRef.current;
        const lanesBefore = simRef.current.defenderLanes; // pre-kick (movers shift after)
        if (!simRef.current.matchOver) {
          setKickPhase("runup");
          setRunFrame(0);
          await sleep(180);
          setRunFrame(1); // big stride
          await sleep(170);
          setKickPhase("strike"); // boot meets ball
          setKickFlash(true); // impact burst + screen punch
          playKickThwack();
          setTimeout(() => setKickFlash(false), 300);
          await sleep(190); // hold the strike pose long enough to READ
        }
        if (gen !== genRef.current) return; // reset/new run happened mid-cinematic
        simRef.current.shoot();
        setKickPhase(null);
        await syncFromShot(lanesBefore);
      },
      // The Final's claim — the sim grants the win only if my score > rival score
      // (the child's compare made this call). Sync the won state either way.
      liftCup: async () => {
        simRef.current.liftCup();
        setWon(simRef.current.forcingSatisfied());
        await sleep(STEP_MS);
      },
      // Reporters (P2/P3) — synchronous reads.
      myScore: () => simRef.current.myScore,
      rivalScore: () => simRef.current.rivalScore,
      round: () => simRef.current.round,
      saves: () => simRef.current.saves,
      power: () => simRef.current.power,
      // ── Shootout Act 2 (P2) event verbs ──
      feint: async (dir: string) => {
        simRef.current.feint(dir);
        // Reader keeper LEANS toward the feint before the shot (telegraph the read).
        if (config.keeper?.cover === "reader") setKeeperLane(simRef.current.lastCommit ?? "centre");
        await sleep(STEP_MS);
      },
      enterReceiver: (msg: string) => simRef.current.enterReceiver(msg),
      exitReceiver: (msg: string) => simRef.current.exitReceiver(msg),
      beginRound: () => {
        const r = simRef.current.beginRound();
        setRoundNum(simRef.current.round);
        // Pre-position the keeper onto her committed lane as the whistle blows:
        // MIRROR shows her copying the previous kick, TELEGRAPH shows her leap
        // for this round's planned corner, and a static cover finally STANDS in
        // the lane the story says she guards (she used to idle at centre until
        // the first dive). The read-and-react cause/effect is only legible this
        // way. The READER stays hidden — her lane depends on what the kid does
        // THIS round, so leaning early would leak a lie.
        setKeeperLane(config.keeper?.cover === "reader" ? "none" : simRef.current.nextKeeperLane);
        setKeeperDove(false); // standing in the lane, not diving — the tell, not the save
        setDefLanes(simRef.current.defenderLanes); // movers pre-position as the whistle blows
        if (whistleTimer.current) clearTimeout(whistleTimer.current);
        setWhistle(true); // the ref blows the whistle + the striker steps to the spot
        playWhistleSfx();
        whistleTimer.current = setTimeout(() => setWhistle(false), 450);
        return r;
      },
      endRound: () => {
        const r = simRef.current.endRound();
        setWon(simRef.current.forcingSatisfied());
        return r;
      },
      // (Act 3) the read-and-react sensor.
      keeperDiving: (lane: string) => simRef.current.keeperDiving(lane),
      // (game) the defender read sensor — twin of keeperDiving.
      defenderBlocking: (lane: string) => simRef.current.defenderBlocking(lane),
      isSolved: () => simRef.current.won,
      // Required StageHandlers this stage doesn't use — safe no-ops.
      say: async () => {},
      showCharacter: async () => {},
      hideCharacter: async () => {},
      setBackground: async () => {},
      showAnswerButtons: async () => false,
      bumpScore: () => {},
      resetScore: () => {},
      celebrate: async () => {},
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }),
    [],
  );

  useImperativeHandle(
    ref,
    () => ({
      handlers,
      reset() {
        simRef.current.reset();
        if (flashTimer.current) clearTimeout(flashTimer.current);
        if (whistleTimer.current) clearTimeout(whistleTimer.current);
        if (bulgeTimer.current) clearTimeout(bulgeTimer.current);
        setBulge(false);
        setMyScore(simRef.current.myScore); // claim restores its frozen 5-3
        setRivalScore(simRef.current.rivalScore);
        setRoundNum(0);
        setPower(0);
        setAim("centre");
        setBand(simRef.current.currentBand);
        setWon(false);
        setFlash(null);
        genRef.current += 1; // orphan any in-flight cinematic handlers
        wonRef.current = false;
        prevRivalRef.current = simRef.current.rivalScore;
        setRivalFlash(null);
        setKeeperLane(config.keeper?.cover === "reader" ? "none" : simRef.current.nextKeeperLane);
        setKeeperDove(false);
        setKeeperCaught(false);
        streakRef.current = 0;
        setStreakLabel("");
        setWhistle(false);
        setShot(null);
        setDefLanes(simRef.current.defenderLanes);
        setDefJumpLane(null);
        setLivesLeft(simRef.current.livesLeft);
        setKickPhase(null);
        setRunFrame(0);
      },
      getResult() {
        // Forcing is the only win. An honest loss (matchOver && !won) → "unforced"
        // so AppLabPanel shows the step's forcingHint (keep switching your aim /
        // kick firmer), leaving the task incomplete — never celebrating a cheat.
        const sim = simRef.current;
        if (sim.forcingSatisfied()) return "win";
        // A finished match OR a stalled sudden death (a flat program that tied in
        // regulation and ran out of kicks) is decided → show the forcingHint, not
        // the bland "still going" nudge.
        if (sim.won || sim.matchOver || sim.inSuddenDeath) return "unforced";
        return "running";
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }),
    [handlers],
  );

  // ── Cross-browser sizing (measure a real px height; see header note) ──────
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [boxH, setBoxH] = useState(0);
  const [boxW, setBoxW] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const parent = el.parentElement;
    let raf = 0,
      tries = 0;
    const measure = (): boolean => {
      // Measure the PARENT slot, never this element: we PIN our own height
      // below, so reading ourselves feeds the pinned px back and the stage
      // could never grow past an early-small first measure (reported: the
      // rail stage froze as a short strip with a white void under it).
      const pr = parent?.getBoundingClientRect();
      const rect = pr && pr.height > 0 ? pr : el.getBoundingClientRect();
      if (rect.height > 0) {
        setBoxH(rect.height);
        setBoxW(rect.width);
        return true;
      }
      return false;
    };
    const tick = () => {
      if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick);
    };
    tick();
    const ro = new ResizeObserver(() => measure());
    if (parent) ro.observe(parent);
    ro.observe(el);
    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
    };
  }, []);

  // ── Front-on penalty view (FIXED) — the camera is always behind the ball
  //    looking straight at the goal. goalSide is a legacy config field and is
  //    IGNORED, so nothing depends on right/left/top/bottom any more. Everything
  //    sits on the pitch: goal + keeper at the far end (top-centre), the ball on
  //    the penalty spot, the striker in the foreground. ────────────────────────
  const cover = config.keeper?.cover ?? "none";
  const keeperName = config.keeperName ?? "Keeper";

  const h = boxH > 0 ? boxH : 320;
  // WORLD scale: on the tall lesson rail, height-driven sizing ballooned the
  // characters (reported: "a little too big — zoom out to match"). Scale the
  // world (goal, sprites, ball) by the SMALLER of height and ~3/4 width, so a
  // narrow-tall panel renders the same proportions as a wide one.
  const base = Math.min(h, Math.round((boxW > 0 ? boxW : h) * 0.72));
  const ballSize = Math.max(13, Math.round(base * 0.06));
  const goalW = Math.max(150, Math.round(base * 0.62)); // goal mouth width (px)
  const goalH = Math.max(66, Math.round(base * 0.23));  // goalposts height (px)
  const keeperH = Math.max(40, Math.round(base * 0.17));
  const strikerH = Math.max(64, Math.round(base * 0.32));
  const defenderH = Math.max(48, Math.round(base * 0.21)); // between keeper (far) and striker (near)

  // Goal — far end, dead centre; its BASE rests on the goal-line at GOAL_MOUTH_Y.
  const goalPlacement: CSSProperties = {
    left: "50%",
    top: `${GOAL_MOUTH_Y}%`,
    transform: "translate(-50%,-88%)",
    width: goalW,
    height: goalH,
  };
  // Striker — foreground penalty taker, side-on (facing right, over the ball). He
  // sits a touch left of centre so his foot-ball lands ON the central spot.
  const strikerPlacement: CSSProperties = {
    left: "43%",
    top: "82%",
    transform: "translate(-50%,-100%)",
  };
  // Kick lunge — a small hop forward+up toward the ball.
  const kickVec = "translate(20%, -14%)";

  // Which lane the keeper stands / dives in (deterministic — the kid can SEE the
  // guarded lane). left/centre/right → x%. A static-cover keeper holds its lane;
  // a reactive keeper (P2) DIVES to the lane it committed to (keeperLane).
  const laneX = (l: string) => (l === "left" ? 36 : l === "right" ? 64 : 50);
  const keeperX = config.keeperReacts ? laneX(keeperLane) : laneX(cover);
  // Feet ON the goal line (reported: "goal keeper should not be in the air").
  // Every sheet packs feet flush with the cell bottom (measured pad 0.000), so
  // anchoring the sprite bottom to the goal's base plants him exactly; the name
  // pill hangs below out-of-flow so it can't lift the sprite.
  const goalLineY = Math.round(h * (GOAL_MOUTH_Y / 100) + goalH * 0.12);
  const keeperPlacement: CSSProperties = {
    left: `${keeperX}%`,
    top: goalLineY,
    transform: "translate(-50%,-100%)",
    transition: "left 220ms ease-out",
  };

  // Sprite poses (G1) — position and pose are SPLIT: at the whistle the keeper
  // STANDS (set pose) in her committed lane — the telegraph tell the kid reads —
  // and only an actual shot (keeperDove) flips her into that lane's dive cell.
  const isMira = keeperName.includes("Mira");
  const KP = isMira ? KEEPER_MIRA_POSE : KEEPER_POSE; // Mira has her own girl-keeper sheet
  const keeperPoseCells = keeperCaught
    ? KP.caught // HOLDS the ball on a save — the keeper reacts (was a sliced-but-unused cell)
    : !config.keeperReacts || !keeperDove
      ? KP.set
      : keeperLane === "left" ? KP.diveLeft
        : keeperLane === "right" ? KP.diveRight
          : keeperLane === "centre" ? KP.centre
            : KP.set;
  // The striker's OWN foot-ball IS the penalty ball (his idle sprite carries it),
  // sitting on the penalty spot. On a shot he switches to the ball-less FOLLOW-
  // THROUGH and our ball flies from the foot to the goal — so exactly ONE ball is
  // ever on screen (no more sprite-ball + game-ball doubling).
  const strikerW = (strikerH * 270) / 343; // striker sprite px width (packed cell 270×343)
  const ballRestX = 43 + (boxW > 0 ? ((strikerW * 0.16) / boxW) * 100 : 5);
  const ballRestY = 82 - (strikerH / (boxH > 0 ? boxH : h)) * 100 * 0.1;
  const BALL_REST = { x: ballRestX, y: ballRestY };
  const strikerPoseCells = won
    ? STRIKER_POSE.celebrate
    : kickPhase === "strike"
      ? STRIKER_POSE.kick
      : kickPhase === "runup"
        ? (runFrame ? STRIKER_POSE.stride : STRIKER_POSE.run)
        : shot ? STRIKER_POSE.follow : STRIKER_POSE.idle;

  // The ball is HIDDEN at rest (the striker's sprite shows it at his foot) and
  // flies from the foot (BALL_REST) to the flight target on a shot.
  const ballPos = shot ?? BALL_REST;
  // Scoreboard: top-centre, in the sky above the goal.
  const scoreboardStyle: CSSProperties = { left: "50%", top: 8, transform: "translateX(-50%)" };

  // Power meter geometry (a vertical gauge on the left; the load-bearing visual).
  const meterH = Math.min(360, Math.round(h * 0.5));
  const meterW = Math.min(20, Math.max(12, Math.round(h * 0.03)));
  const pct = (v: number) => Math.max(0, Math.min(1, v / powerMax));
  const roundsToShow = shootoutMode ? totalRounds : goalTarget;
  // Pips track GOALS in tally mode (a saved kick shouldn't light a pip) and
  // KICKS in shootout mode (best-of-5 counts kicks taken).
  const pipsLit = shootoutMode ? roundNum : myScore;
  // Chrome sizes are CAPPED so they don't balloon on a tall/portrait panel —
  // `h` can be ~950px there, which made the "You/Rival" scoreboard scale huge,
  // wrap, and overlap the striker (reported bug).
  const chromeFont = Math.min(18, Math.max(12, Math.round(h * 0.03)));
  const pipSize = Math.min(9, Math.max(5, Math.round(h * 0.014)));
  const smallFont = Math.min(14, Math.max(10, Math.round(h * 0.024)));

  return (
    <div
      ref={rootRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        height: boxH > 0 ? `${boxH}px` : undefined,
        background: "linear-gradient(180deg,#8ec9ff 0%,#bfe0ff 30%,#dff2e6 42%,#57b85a 47%,#3d9a42 72%,#2c7a31 100%)",
        // (C4) a 2px screen PUNCH on the strike — impact you can feel.
        animation: kickFlash ? "so-punch 240ms ease-out" : undefined,
      }}
    >
      {/* Stadium backdrop (D3) — a stands-ONLY image (crowd tiers + floodlights +
          a blank blue/white barrier wall at its bottom edge; NO pitch exists in
          the image at all), so the coded pitch below is the SINGLE ground and no
          "second field" can ever leak behind the goal. Anchored bottom so the
          barrier wall sits right on the goal line. The FILE comes from the
          child's home-stadium pick (config.stadiumBg via resolveStrikerConfig);
          classic stands.png is the default so every existing save is unchanged. */}
      <OptImage
        data-stands
        src={STADIUM_BG[config.stadiumBg ?? "classic"] ?? STADIUM_BG.classic}
        alt=""
        draggable={false}
        className="absolute inset-x-0 top-0 w-full"
        style={{ height: `${GOAL_MOUTH_Y + 2}%`, objectFit: "cover", objectPosition: "center bottom",
          filter: flash === "goal" || (won && !!config.lives) ? "brightness(1.22) saturate(1.25)" : "none",
          transition: "filter 300ms ease-out",
        }}
      />
      {/* Perspective pitch — a CODED green field (mown stripes + a real penalty
          area) drawn in pixel space so nothing stretches. The single ground. */}
      <PitchFO w={boxW} h={boxH > 0 ? boxH : h} spot={BALL_REST} />
      {/* stadium depth — a top floodlight glow + a soft edge vignette (G0) */}
      <div aria-hidden className="absolute inset-0" style={{ background: "radial-gradient(130% 66% at 50% -6%, rgba(255,255,235,0.18), transparent 46%), radial-gradient(120% 120% at 50% 66%, transparent 54%, rgba(0,0,0,0.26) 100%)" }} />

      {/* Scoreboard(s) + round pips + aim chip — stacked opposite the goal, so the
          aim chip never sits on the keeper's goal (reported bug). */}
      <div className="absolute z-30 flex flex-col items-center gap-1" style={scoreboardStyle}>
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full font-extrabold tabular-nums whitespace-nowrap"
          style={{
            background: "rgba(17,17,27,0.82)",
            color: "#ffe066",
            boxShadow: "0 3px 10px rgba(0,0,0,0.35)",
            fontSize: chromeFont,
          }}
        >
          <span aria-hidden>⚽</span>
          <span>You {myScore}</span>
          {(shootoutMode || claimMode) && (
            <>
              <span style={{ opacity: 0.5 }}>·</span>
              <span aria-hidden>🧤</span>
              <span key={rivalScore} className="inline-block animate-fab-pop">Rival {rivalScore}</span>
            </>
          )}
        </div>
        {/* round pips (hidden in claim mode — the match is over; the frozen
            two-score board above IS the lesson) */}
        <div className="flex items-center gap-1" aria-hidden>
          {!claimMode && Array.from({ length: roundsToShow }, (_, i) => (
            <span
              key={i}
              style={{
                width: pipSize,
                height: pipSize,
                borderRadius: "50%",
                background: i < pipsLit ? "#ffe066" : "rgba(255,255,255,0.35)",
              }}
            />
          ))}
        </div>
        {/* aim chip — which lane you'll shoot at */}
        {/* (game) LIVES — misses left, like the reference's ball-icon lives row. */}
        {typeof config.lives === "number" && config.lives > 0 && (
          <div className="flex items-center gap-1 px-2 py-0.5 rounded-full font-bold whitespace-nowrap" style={{ background: "rgba(17,17,27,0.55)", color: "#fff", fontSize: smallFont }}>
            <span>LIVES</span>
            {Array.from({ length: config.lives }, (_, i) => (
              <span key={i} aria-hidden style={{ opacity: i < livesLeft ? 1 : 0.22, filter: i < livesLeft ? undefined : "grayscale(1)" }}>❤️</span>
            ))}
          </div>
        )}
        {/* aim chip — kick chrome, hidden in the claim ceremony (no kicking) */}
        {!claimMode && (
          <div className="px-2 py-0.5 rounded-full font-bold whitespace-nowrap" style={{ background: "rgba(17,17,27,0.55)", color: "#fff", fontSize: smallFont }}>
            🎯 {aim === "left" ? "◀ left" : aim === "right" ? "right ▶" : "⏺ centre"}
          </div>
        )}
      </div>

      {/* POWER METER (the load-bearing pedagogy) — FIVE discrete bars. The kid's
          set-power dropdown picks a level 1-5; the bars LIGHT UP one by one to the
          chosen level (staggered transition = the meter "charges"), and the green
          rings mark the live scoring band, so soft/in-band/over reads at a glance. */}
      {/* On a DARK backing panel: green band rings on green grass were invisible
          (reported bug) — the panel separates the meter from the pitch, unlit
          bars go neutral, and the scoring band glows bright green at all times.
          Hidden entirely in the claim CEREMONY (step 12): no kicking, so a power
          meter + target band there read as random chrome (reported). */}
      {!claimMode && (
      <div
        className="absolute z-30 flex flex-col items-center gap-1"
        style={{
          left: 10,
          top: "50%",
          transform: "translateY(-50%)",
          background: "rgba(17,17,27,0.62)",
          borderRadius: 12,
          padding: "6px 6px",
          boxShadow: "0 2px 8px rgba(0,0,0,0.25)",
        }}
      >
        <span aria-hidden style={{ fontSize: chromeFont }}>💪</span>
        <div className="flex flex-col-reverse" style={{ width: meterW + 8, height: meterH, gap: 4 }}>
          {Array.from({ length: powerMax }, (_, i) => {
            const level = i + 1; // flex-col-reverse → level 1 at the bottom
            const lit = level <= power;
            const inBand = level >= band.lo && level <= band.hi;
            return (
              <div
                key={level}
                aria-hidden
                style={{
                  flex: 1,
                  borderRadius: 5,
                  background: lit ? "#ffe066" : "rgba(255,255,255,0.16)",
                  border: inBand ? "2.5px solid #3ae374" : "2px solid rgba(255,255,255,0.30)",
                  boxShadow: lit
                    ? "0 0 10px rgba(255,224,102,0.6)"
                    : inBand
                      ? "0 0 7px rgba(58,227,116,0.75)"
                      : undefined,
                  transition: "background 180ms ease-out, box-shadow 180ms ease-out",
                  // charge UP bar-by-bar; drain instantly
                  transitionDelay: lit ? `${level * 70}ms` : "0ms",
                }}
              />
            );
          })}
        </div>
        <span className="font-extrabold tabular-nums" style={{ color: "#fff", fontSize: Math.min(16, Math.max(11, Math.round(base * 0.045))) }}>{power}</span>
      </div>
      )}

      {/* Goal — posts + crossbar + a real net that RIPPLES on a goal (G0) */}
      <div aria-hidden className="absolute" style={{ ...goalPlacement, border: "none", background: "none" }}>
        <GoalNet won={won} bulge={bulge} />
      </div>

      {/* Keeper (G1 sprite) — dives to its covered/committed lane; hidden on an
          open goal. IDENTITY (reported: "a new keeper should look new on the
          pitch"): a name pill under every keeper, and Mira — the mind-reader —
          carries her teal AURA from the story art. */}
      {cover !== "none" && (
        <div aria-hidden className="absolute z-10 flex flex-col items-center" style={keeperPlacement}>
          <div
            style={{
              filter: isMira
                ? "drop-shadow(0 0 7px rgba(58,227,180,0.85)) drop-shadow(0 0 2px rgba(58,227,180,0.9))"
                : undefined,
            }}
          >
            <FootballSprite sheet={isMira ? "keeperMira" : "keeper"} pose={keeperPoseCells} height={keeperH} />
          </div>
          <span
            className="px-1.5 rounded-full font-extrabold"
            style={{
              position: "absolute",
              top: "100%",
              left: "50%",
              transform: "translateX(-50%)",
              background: isMira ? "rgba(9,40,35,0.85)" : "rgba(17,17,27,0.7)",
              color: isMira ? "#3ae3b4" : "#fff",
              fontSize: Math.max(8, Math.round(base * 0.032)),
              lineHeight: 1.6,
              marginTop: 1,
              letterSpacing: 0.5,
              whiteSpace: "nowrap",
            }}
          >
            {keeperName.replace(/^Keeper\s+/i, "").toUpperCase()}
          </span>
        </div>
      )}

      {/* (game) Outfield DEFENDERS — red rival kit, between the spot and the goal,
          each covering its lane. A moving defender SLIDES to its next lane (CSS
          left transition — the kid literally watches it move); the one that just
          blocked a shot JUMPS for the stop. */}
      {defLanes.map((lane, i) => {
        const mover = !!config.defenders?.[i]?.move;
        const jumping = defJumpLane === lane;
        // OVERLAP GUARD (reported): when two defenders occupy the same lane
        // (the mover mirrors into the static's lane), push them apart on x and
        // stagger their depth so both stay readable.
        const sharedLane = defLanes.filter((l) => l === lane).length > 1;
        const xOff = sharedLane ? (i % 2 ? 9 : -9) : i > 0 ? (i % 2 ? 7 : -7) : 0;
        const depth = 62 + (i % 2) * 5; // alternate rows: 62% / 67%
        return (
          <div
            key={i}
            aria-hidden
            className="absolute z-10 flex items-end justify-center"
            style={{
              left: `${laneX(lane) + xOff}%`,
              top: `${depth}%`,
              transform: "translate(-50%,-100%)",
              transition: "left 260ms ease-out",
              filter: jumping ? "drop-shadow(0 4px 10px rgba(0,0,0,0.4))" : undefined,
            }}
          >
            {/* inner wrapper: a MOVING defender visibly PATROLS side-to-side
                (reported: "the defender is not moving") — pure liveliness; the
                sim's covered lane is unchanged, and he settles to jump on a block. */}
            <div
              style={{
                animation: mover && !jumping ? "so-patrol 1.5s ease-in-out infinite alternate" : undefined,
                animationDelay: mover ? `${i * 0.4}s` : undefined,
              }}
            >
              <FootballSprite
                sheet="defender"
                pose={jumping ? DEFENDER_POSE.jump : DEFENDER_POSE.ready}
                height={defenderH}
              />
            </div>
          </div>
        );
      })}

      {/* (P2) Whistle beat — the referee fires the kid's handler each round, so
          even an empty handler shows the round happening (legibility, W5). */}
      {whistle && (
        <div
          className="absolute z-30 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1 rounded-full font-extrabold animate-fab-pop"
          style={{ top: "58%", background: "rgba(17,17,27,0.82)", color: "#ffe066", fontSize: Math.min(17, Math.max(12, Math.round(base * 0.05))) }}
        >
          <span aria-hidden>🔔</span>
          <span>Whistle!</span>
        </div>
      )}

      {/* (P2) Winger — a teammate on the pitch for the give-and-go lessons, so the
          "pass to your winger" reads as a real player (requirePass only). */}
      {config.requirePass && (
        <span
          aria-hidden
          className="absolute z-10"
          style={{ right: "16%", bottom: "22%", fontSize: Math.max(18, Math.round(h * 0.1)), lineHeight: 1, filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))" }}
        >
          🏃
        </span>
      )}

      {/* (P2) Defender — marks the striker in the give-and-go lessons, so "a
          defender is on you" + a tackle read as a real opponent (requirePass). It
          lunges in on a tackled shot. */}
      {config.requirePass && (
        <span
          aria-hidden
          className="absolute z-10"
          style={{
            left: "46%",
            top: "62%",
            transform: `translate(-50%,-50%) scale(${flash === "tackled" ? 1.25 : 1})`,
            transition: "transform 160ms ease-out",
            fontSize: Math.max(16, Math.round(h * 0.09)),
            lineHeight: 1,
            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.45))",
          }}
        >
          🛡️
        </span>
      )}

      {/* Striker (G1 sprite) — foreground, side-on facing the ball; idles, kicks
          on a shot, celebrates on a win. z-10 so the goal/keeper sit behind him. */}
      <div
        className="absolute z-10"
        style={{ ...strikerPlacement, display: "flex", alignItems: "flex-end" }}
      >
        {/* inner wrapper carries the run-up / strike animation so the outer
            translate(-50%,-100%) placement is never fought by keyframes */}
        <div
          style={{
            animation:
              kickPhase === "runup"
                ? "so-runup 350ms ease-in both"
                : kickPhase === "strike"
                  ? "shootout-kick 240ms ease-out both"
                  : undefined,
          }}
        >
          <FootballSprite sheet={config.strikerSheet ?? "striker"} pose={strikerPoseCells} height={strikerH} flip={false} />
        </div>
      </div>

      {/* The BALL — HIDDEN at rest (the striker's sprite shows it at his foot);
          on a shot it fades in and flies from the foot to the goal with an ARC +
          SPIN + shadow (G0). Power/aim decide the reach (soft=short, over=past). */}
      <div
        aria-hidden
        className="absolute z-20"
        style={{
          left: `${ballPos.x}%`,
          top: `${ballPos.y}%`,
          transform: "translate(-50%,-50%)",
          opacity: shot ? 1 : 0,
          transition: shot
            ? "left 0.5s cubic-bezier(0.25,0.1,0.4,1), top 0.5s cubic-bezier(0.25,0.1,0.4,1), opacity 0.12s ease-in"
            : "opacity 0.1s ease-out",
        }}
      >
        <div
          style={{
            position: "absolute", left: "50%", top: "50%",
            width: ballSize * (shot ? 0.9 : 0.8), height: ballSize * 0.3,
            transform: `translate(-50%, ${ballSize * 0.5}px)`,
            borderRadius: "50%", background: `rgba(0,0,0,${shot ? 0.28 : 0.22})`, filter: "blur(1.5px)",
            animation: shot ? "so-ball-shadow 0.5s ease-out" : undefined,
          }}
        />
        {/* (C4) motion TRAIL — a fading swoosh behind the flying ball */}
        {shot && (
          <div
            aria-hidden
            style={{
              position: "absolute", left: "50%", top: "50%",
              width: ballSize * 2.6, height: ballSize * 0.5,
              transform: `translate(-50%,-50%) rotate(${Math.round((Math.atan2(shot.y - BALL_REST.y, shot.x - BALL_REST.x) * 180) / Math.PI)}deg) translateX(${-ballSize * 1.4}px)`,
              borderRadius: "50%",
              background: "linear-gradient(90deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.55) 100%)",
              filter: "blur(1px)",
              animation: "so-trail 0.5s ease-out both",
            }}
          />
        )}
        <div style={{ transform: "translate(-50%,-50%)", animation: shot ? "so-ball-arc 0.5s ease-out" : undefined }}>
          <SoccerBall size={ballSize} spinning={!!shot} />
        </div>
      </div>

      {/* (C4) IMPACT BURST — flat radiating sparks at the boot on the strike */}
      {kickFlash && (
        <div aria-hidden className="absolute z-20" style={{ left: `${BALL_REST.x}%`, top: `${BALL_REST.y}%` }}>
          {Array.from({ length: 6 }, (_, i) => (
            <div
              key={i}
              style={{
                position: "absolute", left: 0, top: 0,
                width: Math.max(10, ballSize * 0.9), height: 3,
                borderRadius: 2,
                background: i % 2 ? "#ffe066" : "#ffffff",
                transform: `rotate(${i * 60}deg) translateX(${ballSize * 0.4}px)`,
                transformOrigin: "0 50%",
                animation: "so-burst 0.28s ease-out both",
              }}
            />
          ))}
        </div>
      )}


      {/* Outcome flash (four-way — says WHICH variable failed) */}
      {flash && (
        <div className="absolute inset-0 z-20 flex items-center justify-center animate-fade-in" style={{ background: flash === "goal" ? "rgba(255,224,102,0.18)" : "rgba(17,17,27,0.12)", pointerEvents: "none" }}>
          <div className="flex flex-col items-center gap-1.5 animate-fab-pop">
            <div
              className="px-4 py-2 rounded-full font-extrabold whitespace-nowrap"
              style={{ background: "rgba(17,17,27,0.9)", color: flash === "goal" ? "#ffe066" : "#ffa8a8", fontSize: Math.min(22, Math.max(15, Math.round(base * 0.07))) }}
            >
              {FLASH_LABEL[flash]}
            </div>
            {/* the read-streak escalation — only on a goal, only from 2+ */}
            {flash === "goal" && streakLabel && (
              <div className="px-3 py-1 rounded-full font-black whitespace-nowrap" style={{ background: "linear-gradient(90deg,#ff922b,#ffd43b)", color: "#5a2b00", fontSize: Math.min(15, Math.max(11, Math.round(base * 0.05))), letterSpacing: ".02em" }}>
                {streakLabel}
              </div>
            )}
          </div>
        </div>
      )}

      {/* (W2) the rival's kick, made visible — banner right after ours clears.
          The pop animation lives on the INNER pill: fab-pop's keyframes set
          `transform`, which would REPLACE -translate-x-1/2 on the same element
          and shove the pill half off the right edge (reported). */}
      {rivalFlash && (
        <div className="absolute z-30 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1" style={{ top: "34%" }}>
          <div
            className="px-3.5 py-1.5 rounded-full font-extrabold whitespace-nowrap animate-fab-pop"
            style={{
              fontSize: Math.min(17, Math.max(12, Math.round(base * 0.055))),
              background: rivalFlash === "goal" ? "rgba(190,32,50,0.92)" : "rgba(43,138,62,0.92)",
              color: "#fff",
              boxShadow: "0 6px 18px rgba(0,0,0,0.35)",
            }}
          >
            {rivalFlash === "goal"
              ? "The Rivals score! 😬"
              : config.clubKeeperSheet
                ? "YOUR keeper saves it! 🙌"
                : "The Rivals miss! 🙌"}
          </div>
          {/* The child's OWN club keeper answers the rival's kick — the pick from
              the build-your-club step, visible in every best-of match: caught
              pose on a save (your keeper stopped them), a dive on a concede. */}
          {config.clubKeeperSheet && (
            <div className="animate-fab-pop" aria-hidden>
              <FootballSprite
                sheet={config.clubKeeperSheet}
                pose={rivalFlash === "save" ? CLUB_KEEPER_POSE.caught : CLUB_KEEPER_POSE.diveLeft}
                height={Math.max(44, Math.round(base * 0.2))}
              />
            </div>
          )}
        </div>
      )}

      {/* GOOOAL confetti burst (G0) */}
      {flash === "goal" && <GoalConfetti />}

      {/* (W3) THE FINAL won — a champion-sized celebration (the small pill
          undersold the lesson's climax vs a routine goal). Gold double
          confetti + trophy rays + the title; the fanfare fires in sync. */}
      {won && !!config.lives && (
        <>
          <GoalConfetti gold />
          <GoalConfetti gold count={30} />
          <div className="absolute inset-0 z-40 grid place-items-center pointer-events-none" style={{ background: "radial-gradient(ellipse at 50% 42%, rgba(20,26,48,0.18) 0%, rgba(10,13,26,0.62) 100%)" }}>
            <div className="flex flex-col items-center animate-fab-pop">
              <div className="relative grid place-items-center">
                <div
                  aria-hidden
                  className="absolute rounded-full"
                  style={{
                    width: base * 0.9, height: base * 0.9,
                    background: "conic-gradient(from 0deg, rgba(255,214,90,0.0) 0deg, rgba(255,214,90,0.35) 20deg, rgba(255,214,90,0.0) 40deg, rgba(255,214,90,0.35) 60deg, rgba(255,214,90,0.0) 80deg, rgba(255,214,90,0.35) 100deg, rgba(255,214,90,0.0) 120deg, rgba(255,214,90,0.35) 140deg, rgba(255,214,90,0.0) 160deg, rgba(255,214,90,0.35) 180deg, rgba(255,214,90,0.0) 200deg, rgba(255,214,90,0.35) 220deg, rgba(255,214,90,0.0) 240deg, rgba(255,214,90,0.35) 260deg, rgba(255,214,90,0.0) 280deg, rgba(255,214,90,0.35) 300deg, rgba(255,214,90,0.0) 320deg, rgba(255,214,90,0.35) 340deg, rgba(255,214,90,0.0) 360deg)",
                    animation: "so-rays 9s linear infinite",
                    maskImage: "radial-gradient(circle, black 30%, transparent 68%)",
                    WebkitMaskImage: "radial-gradient(circle, black 30%, transparent 68%)",
                  }}
                />
                <span aria-hidden style={{ fontSize: base * 0.3, lineHeight: 1, filter: "drop-shadow(0 8px 22px rgba(0,0,0,0.5))", animation: "so-trophy 1.6s ease-in-out infinite alternate" }}>🏆</span>
              </div>
              <div
                className="font-black tracking-[0.08em] text-center"
                style={{
                  fontSize: Math.max(20, Math.round(base * 0.085)),
                  background: "linear-gradient(180deg, #fff7d6 0%, #ffd54a 55%, #e8a412 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  textShadow: "0 3px 14px rgba(0,0,0,0.35)",
                  marginTop: 6,
                }}
              >
                WORLD CHAMPIONS!
              </div>
              <div className="font-extrabold" style={{ color: "rgba(255,255,255,0.92)", fontSize: Math.max(12, Math.round(base * 0.045)), marginTop: 2 }}>
                {myScore}–{rivalScore} · you read every jump 🧤
              </div>
            </div>
          </div>
        </>
      )}

      {/* Small win pill — only where the W3 champion overlay (any lives
          config) doesn't already own the moment. */}
      {won && !config.lives && (
        <div className="absolute z-30" style={{ left: "50%", bottom: "6%", transform: "translateX(-50%)" }}>
          {/* whitespace-nowrap: the absolute wrapper's layout width caps at
              half the panel (left:50%), so long copy WRAPPED on narrow
              stages (reported). Copy trimmed to one short line each. */}
          <div className="px-4 py-2 rounded-full font-extrabold whitespace-nowrap animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2b8a3e" }}>
            {claimMode
              ? "You lift the cup! 🏆"
              : shootoutMode
                ? `You beat ${keeperName}! 🏆`
                : goalTarget === 1
                  ? "GOOOAL! What a strike! 🏆"
                  : "You scored the goals! 🏆"}
          </div>
        </div>
      )}

      {/* (W1) sound toggle — bottom-right, out of the play area. */}
      <button
        type="button"
        aria-label={sfxOn ? "Mute sounds" : "Unmute sounds"}
        onClick={() => setSfxOn(!toggleMuted())}
        className="absolute z-30 grid place-items-center rounded-full"
        style={{
          right: 8, bottom: 8, width: 30, height: 30,
          background: "rgba(17,17,27,0.55)", color: "#fff",
          border: "1px solid rgba(255,255,255,0.3)",
          opacity: 0.85,
        }}
      >
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M11 5 6.5 9H3v6h3.5L11 19V5z" fill="currentColor" stroke="none" />
          {sfxOn ? (
            <>
              <path d="M15.5 8.8a4.4 4.4 0 0 1 0 6.4" />
              <path d="M18.4 6a8.4 8.4 0 0 1 0 12" />
            </>
          ) : (
            <>
              <path d="M15 9.5 21 15.5" />
              <path d="M21 9.5 15 15.5" />
            </>
          )}
        </svg>
      </button>

      <style>{`
        @keyframes shootout-kick { 0% { transform: translate(0,0); } 50% { transform: ${kickVec}; } 100% { transform: translate(0,0); } }
        @keyframes so-runup { 0% { transform: translate(-30px, 0); } 55% { transform: translate(-16px, -3px); } 100% { transform: translate(0, 0); } }
        @keyframes so-ball-arc { 0% { transform: translate(-50%,-50%) translateY(0); } 45% { transform: translate(-50%,-50%) translateY(-26px); } 100% { transform: translate(-50%,-50%) translateY(0); } }
        @keyframes so-ball-spin { to { transform: rotate(360deg); } }
        @keyframes so-ball-shadow { 0% { opacity: 0.3; } 45% { opacity: 0.13; } 100% { opacity: 0.3; } }
        @keyframes so-net-flash { 0% { opacity: 0.9; } 100% { opacity: 0; } }
        @keyframes so-confetti { 0% { top: -6%; transform: rotate(0); opacity: 1; } 100% { top: 110%; transform: rotate(560deg); opacity: 0.85; } }
        @keyframes so-burst { 0% { opacity: 1; scale: 0.4; } 100% { opacity: 0; scale: 1.7; } }
        @keyframes so-trail { 0% { opacity: 0; } 25% { opacity: 1; } 100% { opacity: 0; } }
        @keyframes so-punch { 0% { transform: translate(0,0); } 30% { transform: translate(2px,1px); } 60% { transform: translate(-2px,0); } 100% { transform: translate(0,0); } }
        @keyframes so-patrol { 0% { transform: translateX(-24px); } 100% { transform: translateX(24px); } }
        @keyframes so-rays { from { transform: rotate(0deg); } to { transform: rotate(360deg); } }
        @keyframes so-trophy { from { transform: translateY(0) scale(1); } to { transform: translateY(-7px) scale(1.05); } }
      `}</style>
    </div>
  );
});

/** A coded, front-on perspective PITCH — the single green ground every element
 *  stands on. Drawn in PIXEL space (viewBox = actual px, preserveAspectRatio
 *  none but 1:1, so lines never stretch): converging mown stripes + goal line +
 *  a real 18/6-yard box in perspective + the penalty spot (under the ball) + the
 *  D-arc. Covers GOAL_MOUTH_Y%→100% of the stage, behind the goal/keeper/striker. */
function PitchFO({ w, h, spot }: { w: number; h: number; spot: { x: number; y: number } }) {
  if (w <= 0 || h <= 0) return null;
  const ph = ((100 - GOAL_MOUTH_Y) / 100) * h; // pitch region height (px)
  const cx = w / 2;
  // The penalty spot sits exactly under the resting ball (the striker's foot-ball).
  const spotX = (spot.x / 100) * w;
  const spotY = ((spot.y - GOAL_MOUTH_Y) / (100 - GOAL_MOUTH_Y)) * ph;
  // The 18-yard box front edge sits just BEYOND the spot (toward the camera) so the
  // spot falls INSIDE the box, like a real penalty area.
  const boxFront = Math.min(ph * 0.9, spotY + ph * 0.08);
  const box6Front = boxFront * 0.34;

  // Mown stripes fan out from a vanishing point above the goal line (perspective:
  // wide near the camera, converging toward the goal).
  const vpY = -ph * 0.85;
  const s = ph / (ph - vpY); // interpolation param from the near edge up to y=0
  const proj = (bx: number) => bx + s * (cx - bx); // near-edge x → goal-line x
  const nearL = -w * 0.2, nearR = w * 1.2, nBands = 8;
  const bands = Array.from({ length: nBands }, (_, i) => {
    const b0 = nearL + ((nearR - nearL) * i) / nBands;
    const b1 = nearL + ((nearR - nearL) * (i + 1)) / nBands;
    return { pts: `${b0},${ph} ${b1},${ph} ${proj(b1)},0 ${proj(b0)},0`, fill: i % 2 ? "#43a047" : "#4bab4f" };
  });

  // Penalty markings (perspective — each box is wider toward the camera/bottom).
  const box18 = `${cx - w * 0.15},0 ${cx - w * 0.35},${boxFront} ${cx + w * 0.35},${boxFront} ${cx + w * 0.15},0`;
  const box6 = `${cx - w * 0.075},0 ${cx - w * 0.135},${box6Front} ${cx + w * 0.135},${box6Front} ${cx + w * 0.075},0`;
  const lw = Math.max(2, w * 0.0035);
  const arc = `M ${cx - w * 0.12} ${boxFront} Q ${cx} ${boxFront + ph * 0.13} ${cx + w * 0.12} ${boxFront}`;

  return (
    <div aria-hidden className="absolute inset-x-0 overflow-hidden" style={{ top: `${GOAL_MOUTH_Y}%`, bottom: 0 }}>
      <svg viewBox={`0 0 ${w} ${ph}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full">
        <defs>
          <linearGradient id="so-grass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3c9642" />
            <stop offset="1" stopColor="#57b85a" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width={w} height={ph} fill="url(#so-grass)" />
        {bands.map((b, i) => (<polygon key={i} points={b.pts} fill={b.fill} opacity={0.5} />))}
        <g stroke="rgba(255,255,255,0.62)" strokeWidth={lw} fill="none" strokeLinejoin="round" strokeLinecap="round">
          <line x1={proj(nearL)} y1={0} x2={proj(nearR)} y2={0} />
          <polyline points={box18} />
          <polyline points={box6} />
          <path d={arc} />
        </g>
        <circle cx={spotX} cy={spotY} r={Math.max(2.5, w * 0.006)} fill="rgba(255,255,255,0.9)" />
      </svg>
    </div>
  );
}

/** A real goal — thick white posts + crossbar and a fine net mesh that RIPPLES
 *  when the ball hits it (G0). Fills its parent (positioned front-on). */
function GoalNet({ won, bulge }: { won: boolean; bulge: boolean }) {
  return (
    <div className="absolute inset-0" style={{ transition: "filter 200ms", filter: won ? "drop-shadow(0 0 12px rgba(255,224,102,0.9))" : "none" }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full" aria-hidden>
        <g style={{ transformOrigin: "center", transition: "transform 130ms ease-out", transform: bulge ? "scale(1.05)" : "scale(1)" }}>
          <g stroke="rgba(255,255,255,0.30)" strokeWidth="0.5">
            {Array.from({ length: 12 }, (_, i) => (<line key={`v${i}`} x1={i * 9 + 2} y1="3" x2={i * 9 + 2} y2="97" />))}
            {Array.from({ length: 12 }, (_, i) => (<line key={`h${i}`} x1="3" y1={i * 9 + 2} x2="97" y2={i * 9 + 2} />))}
          </g>
          <g stroke="rgba(255,255,255,0.12)" strokeWidth="0.4">
            {Array.from({ length: 9 }, (_, i) => (<line key={`d${i}`} x1={i * 16 - 30} y1="0" x2={i * 16 + 20} y2="100" />))}
          </g>
        </g>
      </svg>
      <div className="absolute inset-0" style={{ border: "4px solid #f8fafc", borderRadius: 4, boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.06), 0 1px 4px rgba(0,0,0,0.25)" }} />
      {bulge && <div className="absolute inset-0" style={{ background: "radial-gradient(circle at 50% 50%, rgba(255,255,255,0.28), transparent 62%)", animation: "so-net-flash 0.5s ease-out" }} aria-hidden />}
    </div>
  );
}

/** A crisp SVG football (pentagon panels) — spins while flying (G0). */
function SoccerBall({ size, spinning }: { size: number; spinning: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" aria-hidden style={{ display: "block", filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))", animation: spinning ? "so-ball-spin 0.45s linear infinite" : undefined }}>
      <circle cx="20" cy="20" r="19" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1" />
      <polygon points="20,8 26,12.5 23.5,20 16.5,20 14,12.5" fill="#1f2937" />
      <polygon points="8.5,17 13,13.5 16,19 13.5,25 8,23.5" fill="#1f2937" opacity="0.92" />
      <polygon points="31.5,17 27,13.5 24,19 26.5,25 32,23.5" fill="#1f2937" opacity="0.92" />
      <polygon points="14,28 19,25.5 24,28 22,33 16,33" fill="#1f2937" opacity="0.86" />
      <g stroke="#94a3b8" strokeWidth="0.7" fill="none" opacity="0.5"><path d="M20 1 v6 M2.5 22 l6 -2 M37.5 22 l-6 -2 M12 38 l3 -6 M28 38 l-3 -6" /></g>
    </svg>
  );
}

/** A quick confetti burst on a goal (G0). */
function GoalConfetti({ gold = false, count = 44 }: { gold?: boolean; count?: number } = {}) {
  const cols = gold
    ? ["#ffd54a", "#ffe28a", "#fff3c4", "#f8b500", "#ffffff", "#ffcc33"]
    : ["#ff5252", "#ffd54a", "#7CFC98", "#54a0ff", "#ff8c42", "#ffffff"];
  return (
    <div aria-hidden className="absolute inset-0 z-40 pointer-events-none overflow-hidden">
      {Array.from({ length: count }).map((_, i) => (
        <span
          key={i}
          className="absolute"
          style={{
            left: `${(i * 2.3 + 3) % 100}%`,
            top: "-6%",
            width: 7 + (i % 3) * 2,
            height: 10 + (i % 4) * 2,
            borderRadius: i % 2 ? 999 : 2,
            background: cols[i % cols.length],
            animation: `so-confetti 1.15s cubic-bezier(0.3,0.7,0.6,1) ${(i % 7) * 0.05}s forwards`,
          }}
        />
      ))}
    </div>
  );
}
