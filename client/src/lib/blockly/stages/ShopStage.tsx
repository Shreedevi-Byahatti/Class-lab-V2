import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { ShopGameScene } from "./ShopGame";

/**
 * ShopStage — "Shop Counter" (Grade-5 decimals). A thin registry wrapper
 * (MazeStageRef contract) around the coded shop game in ShopGame.tsx. The game
 * IS the math: a place-value receipt on the counter, the decimal point is the
 * thing you line up. One engine, three scenes — build (read a spoken price),
 * register (line up the point, then add), change (subtract with notes & coins).
 * See ShopGame.tsx for the art system.
 */
export type ShopConfig = {
  scene?: "grid" | "build" | "register" | "change";
  /** register: the two prices to add, in cents (e.g. 1250 = $12.50). */
  a?: number;
  b?: number;
  /** build: the price to place, in cents. change: paid & cost, in cents. */
  price?: number;
  paid?: number;
  /** grid: the decimal to shade, in hundredths (0.45 = 45). */
  target?: number;
  orderText?: string;
  sound?: boolean;
  /** Guided-practice sequence: run these back-to-back in ONE step. The child
   *  advances to the next on each win; the step completes after the last. When
   *  present, the top-level scene fields are ignored. */
  puzzles?: Omit<ShopConfig, "puzzles">[];
};

const NOOP: StageHandlers = {
  say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
  setBackground: async () => {}, showAnswerButtons: async () => false,
  bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
};

export const ShopStage = forwardRef<MazeStageRef, { config: ShopConfig; onWin?: () => void }>(
  function ShopStage({ config, onWin }, ref) {
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);
    const [idx, setIdx] = useState(0);
    const seq = config.puzzles && config.puzzles.length ? config.puzzles : null;
    const solve = useCallback(() => { if (wonRef.current) return; wonRef.current = true; onWin?.(); }, [onWin]);
    const reset = useCallback(() => { wonRef.current = false; setIdx(0); setResetKey((k) => k + 1); }, []);
    useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }), [reset]);

    if (!seq) {
      return (
        <div className="relative w-full h-full overflow-hidden">
          <ShopGameScene key={resetKey} {...config} onWin={solve} />
        </div>
      );
    }

    const cur = seq[Math.min(idx, seq.length - 1)];
    const advance = () => { if (idx < seq.length - 1) setIdx((i) => i + 1); else solve(); };
    return (
      <div className="relative w-full h-full overflow-hidden">
        <ShopGameScene key={`${resetKey}-${idx}`} {...cur} onWin={advance} />
        <div className="absolute flex items-center gap-1.5" style={{ top: 10, right: 12, zIndex: 30, background: "rgba(20,20,30,.28)", padding: "5px 8px", borderRadius: 999 }}>
          {seq.map((_, i) => (
            <span key={i} style={{ width: 10, height: 10, borderRadius: 999, background: i < idx ? "#82ba5c" : i === idx ? "#f2a33c" : "rgba(230,225,215,.45)", boxShadow: "0 1px 2px rgba(0,0,0,.25)", transition: "background .3s" }} />
          ))}
        </div>
      </div>
    );
  },
);
