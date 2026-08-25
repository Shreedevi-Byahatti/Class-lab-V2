import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { BridgeGameScene } from "./BridgeGame";

/**
 * BridgeStage — "Bridge-Builder" (Grade-4 fractions). A thin registry wrapper
 * (MazeStageRef contract) around the coded number-line game in BridgeGame.tsx.
 * The game IS the math: a measured 0→1 bed is the hero, planks are the unit
 * fractions. One engine, three scenes — cut (equal parts), compare (equivalence
 * + size), span (adding like fractions). See BridgeGame.tsx for the art system.
 */
export type BridgeConfig = {
  scene?: "ambient" | "cut" | "compare" | "span";
  parts?: number;
  a?: { n: number; m?: number };
  b?: { n: number; m?: number };
  num?: number;
  den?: number;
  /** SPAN prefill (subtraction): planks 0..start are pre-laid; the child lays
   *  only the remaining num-start, and the readout frames it as num/den minus
   *  start/den. Requires num; 0 <= start < num. */
  start?: number;
  /** SPAN "build your own" (create): show 2-3 target buttons; tapping one sets
   *  the goal, then the child spans to it. `num` is not needed (the child picks). */
  pick?: boolean;
  orderText?: string;
  sound?: boolean;
  /** Guided-practice sequence: run these puzzles back-to-back in ONE step. The
   *  child advances to the next on each win; the step completes after the last.
   *  When present, the top-level scene fields are ignored. */
  puzzles?: Omit<BridgeConfig, "puzzles">[];
};

const NOOP: StageHandlers = {
  say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
  setBackground: async () => {}, showAnswerButtons: async () => false,
  bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
};

export const BridgeStage = forwardRef<MazeStageRef, { config: BridgeConfig; onWin?: () => void }>(
  function BridgeStage({ config, onWin }, ref) {
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);
    const [idx, setIdx] = useState(0);
    const seq = config.puzzles && config.puzzles.length ? config.puzzles : null;
    const solve = useCallback(() => { if (wonRef.current) return; wonRef.current = true; onWin?.(); }, [onWin]);
    const reset = useCallback(() => { wonRef.current = false; setIdx(0); setResetKey((k) => k + 1); }, []);
    useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }), [reset]);

    // Single puzzle (unchanged behaviour).
    if (!seq) {
      return (
        <div className="relative w-full h-full overflow-hidden">
          <BridgeGameScene key={resetKey} {...config} onWin={solve} />
        </div>
      );
    }

    // Guided-practice: 3 puzzles back-to-back in one step. Winning a puzzle
    // advances to the next; the step completes (solve) after the last.
    const cur = seq[Math.min(idx, seq.length - 1)];
    const advance = () => { if (idx < seq.length - 1) setIdx((i) => i + 1); else solve(); };
    return (
      <div className="relative w-full h-full overflow-hidden">
        <BridgeGameScene key={`${resetKey}-${idx}`} {...cur} onWin={advance} />
        {/* progress dots: done (green) · current (amber) · to-do (faint). Pinned to
            the top-RIGHT corner (not center) so they never collide with the
            centered game title on short/wide rails. */}
        <div className="absolute flex items-center gap-1.5" style={{ top: 10, right: 12, zIndex: 30, background: "rgba(20,20,30,.28)", padding: "5px 8px", borderRadius: 999 }}>
          {seq.map((_, i) => (
            <span key={i} style={{ width: 10, height: 10, borderRadius: 999, background: i < idx ? "#82ba5c" : i === idx ? "#f2a33c" : "rgba(230,225,215,.45)", boxShadow: "0 1px 2px rgba(0,0,0,.25)", transition: "background .3s" }} />
          ))}
        </div>
      </div>
    );
  },
);
