import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createShootoutSim, type Aim, type ShootoutConfig, type ShootoutSim } from "./shootoutSim";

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
const STEP_MS = 150; // a short beat so set/change visibly moves the meter before a shot
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

type FlashKind = "goal" | "soft" | "blocked" | "miss" | "tackled";
const FLASH_LABEL: Record<FlashKind, string> = {
  goal: "GOOOAL! ⚽",
  soft: "Too soft — caught! 🧤",
  blocked: "Keeper guessed your side! 🧤",
  miss: "Over the bar! 😵",
  tackled: "Tackled! Pass first! 🦵",
};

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
  ]);

  const shootoutMode = config.winMode === "shootout";
  const powerMax = Math.max(1, Math.floor(config.powerMax ?? 10));
  const totalRounds = Math.max(1, Math.floor(config.totalRounds ?? 5));
  const goalTarget = Math.max(1, Math.floor(config.goalTarget ?? 3));

  const [myScore, setMyScore] = useState(0);
  const [rivalScore, setRivalScore] = useState(0);
  const [roundNum, setRoundNum] = useState(0);
  const [power, setPower] = useState(0);
  const [aim, setAim] = useState<Aim>("centre");
  const [band, setBand] = useState<{ lo: number; hi: number }>(() => simRef.current.currentBand);
  const [won, setWon] = useState(false);
  const [flash, setFlash] = useState<FlashKind | null>(null);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // (P2) the lane the keeper dove to (for the reactive dive) + a brief whistle beat.
  const [keeperLane, setKeeperLane] = useState<"none" | "left" | "centre" | "right">("none");
  const [whistle, setWhistle] = useState(false);
  const whistleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Push the sim's state into React (no flash) — used by set/change so the meter
  // + aim marker move as the kid's program runs.
  const syncQuiet = () => {
    const sim = simRef.current;
    setPower(sim.power);
    setAim(sim.aim);
    setBand(sim.currentBand);
  };
  // Push everything AND flash the outcome of a shot.
  const syncFromShot = async () => {
    const sim = simRef.current;
    setMyScore(sim.myScore);
    setRivalScore(sim.rivalScore);
    setRoundNum(sim.round);
    setPower(sim.power);
    setBand(sim.currentBand);
    setWon(sim.forcingSatisfied());
    setKeeperLane(sim.lastKeeperLane); // the reactive keeper dove here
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
    await sleep(FLASH_MS);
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
        await sleep(STEP_MS);
      },
      changePower: async (n: number) => {
        simRef.current.changePower(n);
        syncQuiet();
        await sleep(STEP_MS);
      },
      // The action — resolve the penalty (+ rival) and flash the outcome.
      shoot: async () => {
        simRef.current.shoot();
        await syncFromShot();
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
        setKeeperLane("none"); // keeper resets to centre before the kid's routine
        if (whistleTimer.current) clearTimeout(whistleTimer.current);
        setWhistle(true); // the ref blows the whistle + the striker steps to the spot
        whistleTimer.current = setTimeout(() => setWhistle(false), 450);
        return r;
      },
      endRound: () => {
        const r = simRef.current.endRound();
        setWon(simRef.current.forcingSatisfied());
        return r;
      },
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
        setMyScore(0);
        setRivalScore(0);
        setRoundNum(0);
        setPower(0);
        setAim("centre");
        setBand(simRef.current.currentBand);
        setWon(false);
        setFlash(null);
        setKeeperLane("none");
        setWhistle(false);
      },
      getResult() {
        // Forcing is the only win. An honest loss (matchOver && !won) → "unforced"
        // so AppLabPanel shows the step's forcingHint (keep switching your aim /
        // kick firmer), leaving the task incomplete — never celebrating a cheat.
        const sim = simRef.current;
        if (sim.forcingSatisfied()) return "win";
        if (sim.won || sim.matchOver) return "unforced";
        return "running";
      },
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }),
    [handlers],
  );

  // ── Cross-browser sizing (measure a real px height; see header note) ──────
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [boxH, setBoxH] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const parent = el.parentElement;
    let raf = 0,
      tries = 0;
    const measure = (): boolean => {
      const selfH = el.getBoundingClientRect().height;
      const h = selfH > 0 ? selfH : (parent?.getBoundingClientRect().height ?? 0);
      if (h > 0) {
        setBoxH(h);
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

  // ── Goal orientation (purely visual) — reused from PitchStage ─────────────
  const side = config.goalSide ?? "right";
  const horizontal = side === "right" || side === "left";
  const cover = config.keeper?.cover ?? "none";
  const keeperName = config.keeperName ?? "Keeper";

  const h = boxH > 0 ? boxH : 320;
  const strikerSize = Math.max(28, Math.round(h * 0.16));
  const goalW = Math.max(48, Math.round(h * 0.3));
  const goalH = Math.max(36, Math.round(h * 0.22));
  const ballSize = Math.max(16, Math.round(h * 0.09));
  const goalMouth = horizontal ? goalH : Math.max(72, Math.round(h * 0.42));
  const goalDepth = horizontal ? goalW : Math.max(28, Math.round(h * 0.18));

  const goalPlacement: Record<typeof side, CSSProperties> = {
    right: { right: "3%", top: "50%", transform: "translateY(-50%)", width: goalW, height: goalH, borderRight: "none", borderRadius: "6px 0 0 6px" },
    left: { left: "3%", top: "50%", transform: "translateY(-50%)", width: goalW, height: goalH, borderLeft: "none", borderRadius: "0 6px 6px 0" },
    top: { top: "3%", left: "50%", transform: "translateX(-50%)", width: goalMouth, height: goalDepth, borderTop: "none", borderRadius: "0 0 6px 6px" },
    bottom: { bottom: "3%", left: "50%", transform: "translateX(-50%)", width: goalMouth, height: goalDepth, borderBottom: "none", borderRadius: "6px 6px 0 0" },
  };
  const strikerPlacement: Record<typeof side, CSSProperties> = {
    right: { left: "18%", top: "50%", transform: "translateY(-50%)", flexDirection: "row" },
    left: { right: "18%", top: "50%", transform: "translateY(-50%)", flexDirection: "row-reverse" },
    top: { bottom: "18%", left: "50%", transform: "translateX(-50%)", flexDirection: "column-reverse" },
    bottom: { top: "18%", left: "50%", transform: "translateX(-50%)", flexDirection: "column" },
  };
  const kickVec: Record<typeof side, string> = {
    right: "translate(40%, -20%)",
    left: "translate(-40%, -20%)",
    top: "translate(0, -50%)",
    bottom: "translate(0, 50%)",
  };
  // Keeper sits in its COVERED lane along the goal mouth (deterministic — the kid
  // can see which lane is guarded). "none" hides it (open goal).
  // A static-cover keeper holds its lane; a reactive keeper (P2) stands centre and
  // DIVES to the lane it committed to this shot (keeperLane) — wrong way on a feint.
  const staticLane = cover === "left" ? 0.24 : cover === "right" ? 0.76 : 0.5;
  const diveFrac = keeperLane === "left" ? 0.24 : keeperLane === "right" ? 0.76 : 0.5;
  const laneFrac = config.keeperReacts ? diveFrac : staticLane;
  const keeperPlacement: CSSProperties = horizontal
    ? ({ [side]: "9%", top: `${laneFrac * 100}%`, transform: "translateY(-50%)", transition: "top 220ms ease-out" } as CSSProperties)
    : ({ [side]: "9%", left: `${laneFrac * 100}%`, transform: "translateX(-50%)", transition: "left 220ms ease-out" } as CSSProperties);
  // Scoreboard sits opposite a top goal so the two never overlap.
  const scoreboardStyle: CSSProperties =
    side === "top" ? { left: "50%", bottom: 10, transform: "translateX(-50%)" } : { left: "50%", top: 10, transform: "translateX(-50%)" };

  // Power meter geometry (a vertical gauge on the left; the load-bearing visual).
  const meterH = Math.round(h * 0.6);
  const meterW = Math.max(14, Math.round(h * 0.05));
  const pct = (v: number) => Math.max(0, Math.min(1, v / powerMax));
  const roundsToShow = shootoutMode ? totalRounds : goalTarget;
  // Pips track GOALS in tally mode (a saved kick shouldn't light a pip) and
  // KICKS in shootout mode (best-of-5 counts kicks taken).
  const pipsLit = shootoutMode ? roundNum : myScore;

  return (
    <div
      ref={rootRef}
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        height: boxH > 0 ? `${boxH}px` : undefined,
        background: "linear-gradient(180deg,#2f9e44 0%,#37b24d 45%,#2b8a3e 100%)",
      }}
    >
      {/* mown-grass stripes */}
      <div
        aria-hidden
        className="absolute inset-0"
        style={{ backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 8%, rgba(0,0,0,0.05) 8% 16%)" }}
      />
      {/* halfway line + centre circle */}
      {horizontal ? (
        <div aria-hidden className="absolute" style={{ left: "50%", top: 0, bottom: 0, width: 2, transform: "translateX(-50%)", background: "rgba(255,255,255,0.45)" }} />
      ) : (
        <div aria-hidden className="absolute" style={{ top: "50%", left: 0, right: 0, height: 2, transform: "translateY(-50%)", background: "rgba(255,255,255,0.45)" }} />
      )}
      <div aria-hidden className="absolute rounded-full" style={{ left: "50%", top: "50%", width: h * 0.34, height: h * 0.34, transform: "translate(-50%,-50%)", border: "2px solid rgba(255,255,255,0.45)" }} />

      {/* Scoreboard(s) + round pips */}
      <div className="absolute z-30 flex flex-col items-center gap-1" style={scoreboardStyle}>
        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-full font-extrabold tabular-nums"
          style={{
            background: "rgba(17,17,27,0.82)",
            color: "#ffe066",
            boxShadow: "0 3px 10px rgba(0,0,0,0.35)",
            fontSize: Math.max(13, Math.round(h * 0.055)),
          }}
        >
          <span aria-hidden>⚽</span>
          <span>You {myScore}</span>
          {shootoutMode && (
            <>
              <span style={{ opacity: 0.5 }}>·</span>
              <span aria-hidden>🧤</span>
              <span>Rival {rivalScore}</span>
            </>
          )}
        </div>
        {/* round pips */}
        <div className="flex items-center gap-1" aria-hidden>
          {Array.from({ length: roundsToShow }, (_, i) => (
            <span
              key={i}
              style={{
                width: Math.max(6, Math.round(h * 0.022)),
                height: Math.max(6, Math.round(h * 0.022)),
                borderRadius: "50%",
                background: i < pipsLit ? "#ffe066" : "rgba(255,255,255,0.35)",
              }}
            />
          ))}
        </div>
      </div>

      {/* POWER METER (the load-bearing pedagogy) — current power vs the live band */}
      <div className="absolute z-30 flex flex-col items-center gap-1" style={{ left: 12, top: "50%", transform: "translateY(-50%)" }}>
        <span aria-hidden style={{ fontSize: Math.max(12, Math.round(h * 0.05)) }}>💪</span>
        <div
          className="relative rounded-full overflow-hidden"
          style={{ width: meterW, height: meterH, background: "rgba(17,17,27,0.5)", border: "2px solid rgba(255,255,255,0.5)" }}
        >
          {/* the scoring band (green target window) */}
          <div
            aria-hidden
            className="absolute left-0 right-0"
            style={{
              bottom: `${pct(band.lo) * 100}%`,
              height: `${(pct(band.hi) - pct(band.lo)) * 100}%`,
              background: "rgba(64,192,87,0.65)",
              boxShadow: "inset 0 0 0 1px rgba(255,255,255,0.4)",
            }}
          />
          {/* current power fill */}
          <div
            aria-hidden
            className="absolute left-0 right-0 bottom-0"
            style={{ height: `${pct(power) * 100}%`, background: "rgba(255,224,102,0.5)", transition: "height 120ms" }}
          />
          {/* current power marker line */}
          <div
            aria-hidden
            className="absolute left-0 right-0"
            style={{ bottom: `${pct(power) * 100}%`, height: 2, background: "#ffe066", transition: "bottom 120ms" }}
          />
        </div>
        <span className="font-extrabold tabular-nums" style={{ color: "#fff", fontSize: Math.max(11, Math.round(h * 0.045)) }}>{power}</span>
      </div>

      {/* Goal net (configured side) */}
      <div
        aria-hidden
        className="absolute"
        style={{
          ...goalPlacement[side],
          border: "4px solid #ffffff",
          background:
            "repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px)",
          boxShadow: won ? "0 0 22px rgba(255,224,102,0.9)" : "none",
          transition: "box-shadow 200ms",
        }}
      />

      {/* Keeper — deterministic, shown in its covered lane (hidden if open goal) */}
      {cover !== "none" && (
        <span
          aria-hidden
          className="absolute z-10"
          style={{ ...keeperPlacement, fontSize: Math.max(22, Math.round(h * 0.12)), lineHeight: 1, filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))" }}
        >
          🧤
        </span>
      )}

      {/* (P2) Whistle beat — the referee fires the kid's handler each round, so
          even an empty handler shows the round happening (legibility, W5). */}
      {whistle && (
        <div
          className="absolute z-30 left-1/2 -translate-x-1/2 flex items-center gap-1 px-2.5 py-1 rounded-full font-extrabold animate-fab-pop"
          style={{ top: side === "top" ? "38%" : "30%", background: "rgba(17,17,27,0.82)", color: "#ffe066", fontSize: Math.max(12, Math.round(h * 0.05)) }}
        >
          <span aria-hidden>🕭</span>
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

      {/* Striker (placeholder emoji) + ball, tilted toward the chosen aim lane */}
      <div className="absolute" style={{ ...strikerPlacement[side], display: "flex", alignItems: "center", gap: Math.round(strikerSize * 0.2) }}>
        <span style={{ fontSize: strikerSize, lineHeight: 1, filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>🧍</span>
        <span
          style={{
            fontSize: ballSize,
            lineHeight: 1,
            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
            animation: flash === "goal" ? "shootout-kick 0.5s ease-out" : "none",
          }}
        >
          ⚽
        </span>
      </div>

      {/* aim hint chip (which lane you'll shoot at) */}
      <div
        className="absolute z-20 px-2 py-0.5 rounded-full font-bold"
        style={{ left: "50%", bottom: side === "top" ? undefined : 8, top: side === "top" ? 8 : undefined, transform: "translateX(-50%)", background: "rgba(17,17,27,0.55)", color: "#fff", fontSize: Math.max(10, Math.round(h * 0.04)) }}
      >
        🎯 {aim === "left" ? "◀ left" : aim === "right" ? "right ▶" : "⏺ centre"}
      </div>

      {/* Outcome flash (four-way — says WHICH variable failed) */}
      {flash && (
        <div className="absolute inset-0 z-20 flex items-center justify-center animate-fade-in" style={{ background: flash === "goal" ? "rgba(255,224,102,0.18)" : "rgba(17,17,27,0.12)", pointerEvents: "none" }}>
          <div
            className="px-4 py-2 rounded-full font-extrabold animate-fab-pop"
            style={{ background: "rgba(17,17,27,0.9)", color: flash === "goal" ? "#ffe066" : "#ffa8a8", fontSize: Math.max(15, Math.round(h * 0.07)) }}
          >
            {FLASH_LABEL[flash]}
          </div>
        </div>
      )}

      {won && (
        <div className="absolute z-30" style={{ left: "50%", bottom: side === "top" ? undefined : "8%", top: side === "top" ? "8%" : undefined, transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2b8a3e" }}>
            {shootoutMode ? `Shootout won — you beat ${keeperName}! 🏆` : "You scored the goals! 🏆"}
          </div>
        </div>
      )}

      <style>{`
        @keyframes shootout-kick { 0% { transform: translate(0,0); } 50% { transform: ${kickVec[side]}; } 100% { transform: translate(0,0); } }
      `}</style>
    </div>
  );
});
