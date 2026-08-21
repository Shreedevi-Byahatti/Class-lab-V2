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
    const solve = useCallback(() => { if (wonRef.current) return; wonRef.current = true; onWin?.(); }, [onWin]);
    const reset = useCallback(() => { wonRef.current = false; setResetKey((k) => k + 1); }, []);
    useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }), [reset]);

    return (
      <div className="relative w-full h-full overflow-hidden">
        <BridgeGameScene key={resetKey} {...config} onWin={solve} />
      </div>
    );
  },
);
