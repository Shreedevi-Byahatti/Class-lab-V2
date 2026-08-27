import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { CoordGameScene } from "./CoordGame";

/**
 * CoordStage — "Treasure Map Builder" (Grade-5 coordinate geometry, CCSS
 * 5.G.A.1 / 5.G.A.2). A thin registry wrapper (MazeStageRef contract) around
 * the coded coordinate-plane game in CoordGame.tsx / coordEngine.ts. Mirrors
 * BridgeStage/ShopStage: `getResult()` returns "win" once the child finishes
 * the round (all treasures found, or their own map drawn). Modeled on bridge
 * so it renders on the big centre board in ProjectWorkspacePage while the rail
 * runs the calm `scene:"ambient"` treasure-islands scene.
 *
 * One engine, two task modes:
 *   - solve:  dig up the listed `targets` in order (the Find rounds); the
 *             reversed-x/y misconception gets the "across first, then up" nudge.
 *   - create: the child buries `count` treasures, each echoed as its (x, y).
 */
export type CoordTarget = { x: number; y: number; key?: string; clue?: string };
export type CoordConfig = {
  mode?: "solve" | "create";
  /** 1 = first quadrant (G5) · 4 = all four (G6). Defaults to 4. */
  quadrants?: 1 | 4;
  /** rail-only decorative scene (not used by JSON stageConfigs) */
  scene?: "ambient";
  ambient?: boolean;
  targets?: CoordTarget[];
  count?: number;
  helperLines?: boolean;
  simpleClues?: boolean;
  finale?: boolean;
};

const NOOP: StageHandlers = {
  say: async () => {},
  showCharacter: async () => {},
  hideCharacter: async () => {},
  setBackground: async () => {},
  showAnswerButtons: async () => false,
  bumpScore: () => {},
  resetScore: () => {},
  celebrate: async () => {},
};

export const CoordStage = forwardRef<MazeStageRef, { config: CoordConfig; onWin?: () => void }>(
  function CoordStage({ config, onWin }, ref) {
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);
    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      onWin?.();
    }, [onWin]);
    const reset = useCallback(() => {
      wonRef.current = false;
      setResetKey((k) => k + 1);
    }, []);
    useImperativeHandle(
      ref,
      () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }),
      [reset],
    );

    return (
      <div className="relative w-full h-full overflow-hidden">
        <CoordGameScene key={resetKey} config={config} onWin={solve} />
      </div>
    );
  },
);
