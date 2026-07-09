import { forwardRef, useImperativeHandle, useLayoutEffect, useMemo, useRef, useState } from "react";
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
  // One sim instance per mount; recreated only if the target changes.
  const simRef = useRef<PitchSim>(createPitchSim(config));
  useMemo(() => {
    simRef.current = createPitchSim(config);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config.scoreTarget]);

  const scoreTarget = simRef.current.scoreTarget;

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
      if (sim.won) return "unforced";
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
      const selfH = el.getBoundingClientRect().height;
      const h = selfH > 0 ? selfH : (parent?.getBoundingClientRect().height ?? 0);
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

  // Sprite / chrome sizes derived from the measured height (px, not cq units).
  const h = boxH > 0 ? boxH : 320;
  const strikerSize = Math.max(28, Math.round(h * 0.16));
  const goalW = Math.max(48, Math.round(h * 0.30));
  const goalH = Math.max(36, Math.round(h * 0.22));
  const ballSize = Math.max(16, Math.round(h * 0.09));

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
      {/* centre line + circle */}
      <div aria-hidden className="absolute" style={{ left: "50%", top: 0, bottom: 0, width: 2, transform: "translateX(-50%)", background: "rgba(255,255,255,0.45)" }} />
      <div aria-hidden className="absolute rounded-full" style={{ left: "50%", top: "50%", width: h * 0.34, height: h * 0.34, transform: "translate(-50%,-50%)", border: "2px solid rgba(255,255,255,0.45)" }} />

      {/* LIVE scoreboard — bound to the sim score */}
      <div
        className="absolute z-30 flex items-center gap-2 px-3 py-1.5 rounded-full font-extrabold tabular-nums"
        style={{
          left: "50%", top: 10, transform: "translateX(-50%)",
          background: "rgba(17,17,27,0.82)", color: "#ffe066",
          boxShadow: "0 3px 10px rgba(0,0,0,0.35)", fontSize: Math.max(13, Math.round(h * 0.055)),
          outline: flash ? "3px solid #ffd43b" : "3px solid transparent", transition: "outline-color 120ms",
        }}
      >
        <span aria-hidden>⚽</span>
        <span>{score}</span>
        <span style={{ opacity: 0.6 }}>/ {scoreTarget}</span>
      </div>

      {/* Goal net (right side) */}
      <div
        aria-hidden
        className="absolute"
        style={{
          right: "3%", top: "50%", transform: "translateY(-50%)",
          width: goalW, height: goalH,
          border: "4px solid #ffffff", borderRight: "none",
          borderRadius: "6px 0 0 6px",
          background: "repeating-linear-gradient(45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px), repeating-linear-gradient(-45deg, rgba(255,255,255,0.12) 0 6px, transparent 6px 12px)",
          boxShadow: won ? "0 0 22px rgba(255,224,102,0.9)" : "none",
          transition: "box-shadow 200ms",
        }}
      />

      {/* Placeholder striker (emoji — real pixel-art is a later step) + ball */}
      <div className="absolute" style={{ left: "18%", top: "50%", transform: "translateY(-50%)", display: "flex", alignItems: "center", gap: Math.round(strikerSize * 0.2) }}>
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
        <div className="absolute z-30" style={{ left: "50%", bottom: "8%", transform: "translateX(-50%)" }}>
          <div className="px-4 py-2 rounded-full font-extrabold animate-fab-pop" style={{ background: "rgba(255,255,255,0.94)", color: "#2b8a3e" }}>
            Full time — you win! 🏆
          </div>
        </div>
      )}

      <style>{`
        @keyframes pitch-kick { 0% { transform: translateX(0); } 50% { transform: translateX(40%) translateY(-20%); } 100% { transform: translateX(0); } }
      `}</style>
    </div>
  );
});
