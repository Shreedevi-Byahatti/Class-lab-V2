import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { createPitchSim, type PitchConfig, type PitchSim } from "./pitchSim";

/**
 * PitchStage — the G3-5 Football "pitch" stage (Bronze slice, Option 1).
 *
 * The kid codes the RULES ("⚽ set score to 0", "⚽ change score by 1"); the
 * stage owns the game. Scoring + the win live in `pitchSim` (the SINGLE source
 * of truth, shared with the headless harness) — this component only drives the
 * sim and paints it: a soccer pitch + goal, a PLACEHOLDER striker (emoji; real
 * pixel-art is a later human-approved step), a LIVE scoreboard bound to the sim
 * score, and a GOOOAL flash each time a genuine goal (+1) is scored.
 *
 * FORCING IS THE ONLY WIN. Every VICTORY celebration — the goal-net glow, the
 * per-goal GOOOAL flash, the "Full time" banner — is gated on the sim's forcing
 * gate, NEVER on the raw board win (`sim.won`). This is deliberate: `sim.won`
 * goes true even on the documented commonError paths (`set score to 3`, one big
 * `change score by 3`), and getResult() correctly withholds "win" for those
 * (AppLabPanel then shows the forcingHint and leaves the task incomplete). If
 * the celebration keyed off `sim.won` the kid would see a full-victory party AND
 * a "not there yet" nudge at once — contradicting the completion contract. So a
 * cheat run produces ZERO celebration on the pitch; only a goal-by-goal win does.
 *
 * getResult() reports "win" only once the sim's forcing gate is satisfied (the
 * score accumulated goal-by-goal to the target), "unforced" if the board hit
 * the target the wrong way, else "running" — so the AppLabRun completion loop
 * marks the task done exactly when the concept was actually used.
 *
 * Sizing note: this scene uses plain flex + measured-px sizing (NOT container-
 * query units). cq units collapse to 0 on Safari/Firefox when an ancestor's
 * height is indefinite (the repo's paid-for blank-stage gotcha), so we measure
 * a real pixel height off the parent and derive every sprite size from it.
 */
export type PitchStageRef = MazeStageRef;

type Props = {
  config: PitchConfig;
};

const GOAL_FLASH_MS = 650;
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export const PitchStage = forwardRef<MazeStageRef, Props>(function PitchStage({ config }, ref) {
  // One sim instance per mount. Recreated whenever ANY forcing-relevant config
  // field changes — NOT just scoreTarget: winMode + winTargetChoices are baked
  // into the sim at creation, so keying only on scoreTarget let a "claim" step
  // reuse a stale "score"-mode sim when the two steps shared a target (the
  // persist-across-steps bug). SproutSidebar also keys <PitchStage> per task id
  // so each step remounts fresh; this dep list is the belt-and-braces twin.
  const simRef = useRef<PitchSim>(createPitchSim(config));
  useMemo(() => {
    simRef.current = createPitchSim(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.scoreTarget, config.winMode, config.timerSeconds, JSON.stringify(config.winTargetChoices)]);

  const scoreTarget = simRef.current.scoreTarget;
  const claimMode = config.winMode === "claim";

  const [score, setScoreState] = useState(0);
  const [won, setWonState] = useState(false);
  const [flash, setFlash] = useState(false);
  const flashTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Push the sim's state into React. The scoreboard NUMBER always tracks the
  // raw board score (so a `set score to 3` still visibly moves the board), but
  // every CELEBRATION is gated on forcing:
  //   • the win visuals (goal-net glow, "Full time" banner) key off
  //     `forcingSatisfied()`, never `sim.won` — a cheat never triggers them;
  //   • the GOOOAL flash fires only when a GENUINE goal (+1) was just scored,
  //     detected by a rise in the sim's `goals` counter — so `set score to 3`
  //     (no genuine goal) and one big `change score by 3` flash nothing.
  // Awaited (a short beat) on a real goal so a program that scores several times
  // animates goal-by-goal instead of snapping to the final number in one frame.
  const syncFromSim = async (prevGoals: number) => {
    const sim = simRef.current;
    setScoreState(sim.score);
    setWonState(sim.forcingSatisfied());
    if (sim.goals > prevGoals) {
      if (flashTimer.current) clearTimeout(flashTimer.current);
      setFlash(true);
      flashTimer.current = setTimeout(() => setFlash(false), GOAL_FLASH_MS);
      await sleep(GOAL_FLASH_MS);
    }
  };

  const handlers: StageHandlers = useMemo(() => ({
    // ⚽ Score verbs — the whole point of the stage. Route through the sim so
    // the scoreboard, the win, and forcing all read one number. Capture the
    // genuine-goal count BEFORE mutating so syncFromSim can tell whether this
    // block actually scored a goal (+1) vs. merely moved the board.
    setScore: async (n: number) => {
      const prevGoals = simRef.current.goals;
      simRef.current.setScore(n);
      await syncFromSim(prevGoals);
    },
    changeScore: async (n: number) => {
      const prevGoals = simRef.current.goals;
      simRef.current.changeScore(n);
      await syncFromSim(prevGoals);
    },
    // ⚽ score REPORTER — the live scoreboard number, read by the kid's
    // comparison (`if score >= goalsToWin`). Synchronous read of the sim.
    score: () => simRef.current.score,
    // ⚽ goals to win REPORTER — the HIDDEN gaffer's call for this match, so the
    // kid must read + compare it to guard the win (it changes every game).
    goalsToWin: () => simRef.current.winTarget,
    // 🏆 win the match — the "claim" win-mode action. claimWin() only wins if
    // the score already met the target (an early claim doesn't), so the win
    // banner (gated on forcing via syncFromSim) shows only for a valid,
    // goal-by-goal, properly-guarded win. No flash: a claim scores no goal.
    win: async () => {
      simRef.current.claimWin();
      await syncFromSim(simRef.current.goals);
    },
    isSolved: () => simRef.current.won,
    // Required StageHandlers the pitch stage doesn't use — safe no-ops so a
    // stray block from another category never crashes a run.
    say: async () => {},
    showCharacter: async () => {},
    hideCharacter: async () => {},
    setBackground: async () => {},
    showAnswerButtons: async () => false,
    bumpScore: () => {},
    resetScore: () => {},
    celebrate: async () => {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), []);

  useImperativeHandle(ref, () => ({
    handlers,
    reset() {
      simRef.current.reset();
      if (flashTimer.current) clearTimeout(flashTimer.current);
      setScoreState(0);
      setWonState(false);
      setFlash(false);
    },
    getResult() {
      // HARD-FORCE the concept at runtime (not just via the static
      // requireBlockType gate): only report "win" when the score VARIABLE
      // actually accumulated the target goal-by-goal (pitchSim.forcingSatisfied
      // — the same code the headless harness proves against, so the live game
      // and the harness can't diverge). If the board reached the target the
      // wrong way (e.g. `set score to 3`, or a single `change score by 3`),
      // report "unforced" so AppLabPanel shows the step's forcingHint and
      // leaves the task incomplete rather than completing a cheat at 3★.
      const sim = simRef.current;
      if (sim.forcingSatisfied()) return "win";
      // "unforced" (→ the step's forcingHint) when the kid reached a winning-ish
      // state the wrong way: score mode → the board hit the target via a shortcut
      // (`sim.won`); claim mode → the kid ran a 🏆 win block but guarded it wrong
      // (fired at the wrong score → `winTouched`, never a valid forced win).
      if (sim.won || sim.winTouched) return "unforced";
      return "running";
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [handlers]);

  // ── Cross-browser sizing (measure a real px height; see header note) ──────
  const rootRef = useRef<HTMLDivElement | null>(null);
  const [boxH, setBoxH] = useState(0);
  useLayoutEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const parent = el.parentElement;
    let raf = 0, tries = 0;
    const measure = (): boolean => {
      // Parent-first, same fix as ShootoutStage: we pin our own height below,
      // so self-measurement feeds the pinned px back and freezes the stage at
      // an early-small first measure.
      const parentH = parent?.getBoundingClientRect().height ?? 0;
      const h = parentH > 0 ? parentH : el.getBoundingClientRect().height;
      if (h > 0) { setBoxH(h); return true; }
      return false;
    };
    const tick = () => { if (!measure() && tries++ < 180) raf = requestAnimationFrame(tick); };
    tick();
    const ro = new ResizeObserver(() => measure());
    if (parent) ro.observe(parent);
    ro.observe(el);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
  }, []);

  // ── Goal ORIENTATION (TASK 1 — purely visual) ────────────────────────────
  // Which side the goal + net sit on; the striker stands opposite and shoots
  // toward it. Default "right" reproduces the committed Bronze layout exactly.
  const side = config.goalSide ?? "right";
  const horizontal = side === "right" || side === "left";

  // ── Stage FLAVOR (TASK 3 — decorative, stage-driven, NOT kid-coded) ───────
  // A goalie that slides along the goal mouth + a countdown clock, both on the
  // stage's OWN timers (the MazeStage asteroid pattern). They touch NOTHING in
  // the sim — the kid's coded win logic is unaffected. The goalie appears only
  // for "claim"-mode steps (the keeper is introduced narratively in Silver), so
  // the Bronze first-goal step's committed look is unchanged; the clock appears
  // only when the step declares `timerSeconds`.
  const showGoalie = config.winMode === "claim";
  const timerSeconds = config.timerSeconds;
  const [goaliePos, setGoaliePos] = useState(0.5); // 0..1 along the goal mouth
  useEffect(() => {
    if (!showGoalie) return;
    // ~16 fps oscillation on the stage's own interval (decorative only).
    const id = setInterval(() => {
      setGoaliePos(0.5 + 0.32 * Math.sin(performance.now() / 650));
    }, 60);
    return () => clearInterval(id);
  }, [showGoalie]);
  const [clock, setClock] = useState(timerSeconds ?? 0);
  useEffect(() => {
    if (timerSeconds == null) return;
    setClock(timerSeconds);
    const id = setInterval(() => setClock((c) => (c > 0 ? c - 1 : 0)), 1000);
    return () => clearInterval(id);
  }, [timerSeconds]);

  // Sprite / chrome sizes derived from the measured height (px, not cq units).
  const h = boxH > 0 ? boxH : 320;
  const strikerSize = Math.max(28, Math.round(h * 0.16));
  const goalW = Math.max(48, Math.round(h * 0.30));
  const goalH = Math.max(36, Math.round(h * 0.22));
  const ballSize = Math.max(16, Math.round(h * 0.09));
  // Goal box: the MOUTH spans across the shot line, the DEPTH reaches back to
  // the boundary wall. Horizontal (left/right) keeps the Bronze dimensions.
  const goalMouth = horizontal ? goalH : Math.max(72, Math.round(h * 0.42));
  const goalDepth = horizontal ? goalW : Math.max(28, Math.round(h * 0.18));

  // Per-side geometry. Each goal removes the border on its OUTER edge (flush to
  // the boundary) and rounds the inner corners; the striker stands opposite with
  // the ball nearest the goal; the kick nudges the ball toward the goal.
  const goalPlacement: Record<typeof side, CSSProperties> = {
    right:  { right: "3%",  top: "50%", transform: "translateY(-50%)", width: goalW, height: goalH, borderRight: "none",  borderRadius: "6px 0 0 6px" },
    left:   { left: "3%",   top: "50%", transform: "translateY(-50%)", width: goalW, height: goalH, borderLeft: "none",   borderRadius: "0 6px 6px 0" },
    top:    { top: "3%",    left: "50%", transform: "translateX(-50%)", width: goalMouth, height: goalDepth, borderTop: "none",    borderRadius: "0 0 6px 6px" },
    bottom: { bottom: "3%", left: "50%", transform: "translateX(-50%)", width: goalMouth, height: goalDepth, borderBottom: "none", borderRadius: "6px 6px 0 0" },
  };
  const strikerPlacement: Record<typeof side, CSSProperties> = {
    right:  { left: "18%",  top: "50%",  transform: "translateY(-50%)", flexDirection: "row" },
    left:   { right: "18%", top: "50%",  transform: "translateY(-50%)", flexDirection: "row-reverse" },
    top:    { bottom: "18%", left: "50%", transform: "translateX(-50%)", flexDirection: "column-reverse" },
    bottom: { top: "18%",   left: "50%", transform: "translateX(-50%)", flexDirection: "column" },
  };
  // Kick vector (where the ball darts on a goal) — toward the goal side.
  const kickVec: Record<typeof side, string> = {
    right: "translate(40%, -20%)", left: "translate(-40%, -20%)",
    top: "translate(0, -50%)", bottom: "translate(0, 50%)",
  };
  // Goalie slides ALONG the mouth (perpendicular to the shot), just off the goal.
  const goaliePlacement: CSSProperties = horizontal
    ? { [side]: "9%", top: `${goaliePos * 100}%`, transform: "translateY(-50%)" } as CSSProperties
    : { [side]: "9%", left: `${goaliePos * 100}%`, transform: "translateX(-50%)" } as CSSProperties;
  // Scoreboard sits OPPOSITE a top goal so the two never overlap.
  const scoreboardStyle: CSSProperties = side === "top"
    ? { left: "50%", bottom: 10, transform: "translateX(-50%)" }
    : { left: "50%", top: 10, transform: "translateX(-50%)" };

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
      <div aria-hidden className="absolute inset-0" style={{
        backgroundImage: "repeating-linear-gradient(90deg, rgba(255,255,255,0.05) 0 8%, rgba(0,0,0,0.05) 8% 16%)",
      }} />
      {/* halfway line (perpendicular to the shot) + centre circle */}
      {horizontal ? (
        <div aria-hidden className="absolute" style={{ left: "50%", top: 0, bottom: 0, width: 2, transform: "translateX(-50%)", background: "rgba(255,255,255,0.45)" }} />
      ) : (
        <div aria-hidden className="absolute" style={{ top: "50%", left: 0, right: 0, height: 2, transform: "translateY(-50%)", background: "rgba(255,255,255,0.45)" }} />
      )}
      <div aria-hidden className="absolute rounded-full" style={{ left: "50%", top: "50%", width: h * 0.34, height: h * 0.34, transform: "translate(-50%,-50%)", border: "2px solid rgba(255,255,255,0.45)" }} />

      {/* LIVE scoreboard — bound to the sim score */}
      <div
        className="absolute z-30 flex items-center gap-2 px-3 py-1.5 rounded-full font-extrabold tabular-nums"
        style={{
          ...scoreboardStyle,
          background: "rgba(17,17,27,0.82)", color: "#ffe066",
          boxShadow: "0 3px 10px rgba(0,0,0,0.35)", fontSize: Math.max(13, Math.round(h * 0.055)),
          outline: flash ? "3px solid #ffd43b" : "3px solid transparent", transition: "outline-color 120ms",
        }}
      >
        <span aria-hidden>⚽</span>
        <span>{score}</span>
        {/* Claim mode: the gaffer's call is HIDDEN (shown as ?) until the match
            is won, so the kid can't eyeball the number — they must READ it with
            the ⚽ goals to win block and compare. Score mode shows the fixed
            target as before. */}
        <span style={{ opacity: 0.6 }}>
          / {claimMode ? (won ? simRef.current.winTarget : "?") : scoreTarget}
        </span>
      </div>

      {/* Countdown clock (decorative, stage-driven) — only when timerSeconds set */}
      {timerSeconds != null && (
        <div
          className="absolute z-30 flex items-center gap-1 px-2.5 py-1 rounded-full font-extrabold tabular-nums"
          style={{
            left: 10, top: 10,
            background: "rgba(17,17,27,0.7)", color: clock <= 10 ? "#ff8787" : "#e9ecef",
            fontSize: Math.max(12, Math.round(h * 0.05)),
          }}
        >
          <span aria-hidden>⏱️</span>
          <span>{clock}</span>
        </div>
      )}

      {/* Goal net (configured side) */}
      <div
        aria-hidden
        className="absolute"
        style={{
          ...goalPlacement[side],
          border: "4px solid #ffffff",
          background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px)",
          boxShadow: won ? "0 0 22px rgba(255,224,102,0.9)" : "none",
          transition: "box-shadow 200ms",
        }}
      />

      {/* Goalie (decorative, stage-driven) — slides along the goal mouth */}
      {showGoalie && (
        <span
          aria-hidden
          className="absolute z-10"
          style={{
            ...goaliePlacement,
            fontSize: Math.max(22, Math.round(h * 0.12)),
            lineHeight: 1,
            filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.4))",
          }}
        >
          🧤
        </span>
      )}

      {/* Placeholder striker (emoji — real pixel-art is a later step) + ball */}
      <div className="absolute" style={{ ...strikerPlacement[side], display: "flex", alignItems: "center", gap: Math.round(strikerSize * 0.2) }}>
        <span style={{ fontSize: strikerSize, lineHeight: 1, filter: "drop-shadow(0 3px 5px rgba(0,0,0,0.4))" }}>🧍</span>
        <span style={{ fontSize: ballSize, lineHeight: 1, filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))", animation: flash ? "pitch-kick 0.5s ease-out" : "none" }}>⚽</span>
      </div>

      {/* Goal flash overlay */}
      {flash && (
        <div className="absolute inset-0 z-20 flex items-center justify-center animate-fade-in" style={{ background: "rgba(255,224,102,0.18)", pointerEvents: "none" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(17,17,27,0.9)", color: "#ffe066", fontSize: Math.max(16, Math.round(h * 0.08)) }}>
            GOOOAL! ⚽
          </div>
        </div>
      )}

      {won && (
        <div className="absolute z-30" style={{ left: "50%", bottom: side === "top" ? undefined : "8%", top: side === "top" ? "8%" : undefined, transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2b8a3e" }}>
            Full time — you win! 🏆
          </div>
        </div>
      )}

      <style>{`
        @keyframes pitch-kick { 0% { transform: translate(0,0); } 50% { transform: ${kickVec[side]}; } 100% { transform: translate(0,0); } }
      `}</style>
    </div>
  );
});
