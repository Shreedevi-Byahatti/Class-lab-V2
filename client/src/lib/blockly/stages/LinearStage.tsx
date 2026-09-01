/**
 * LinearStage — the G8 "Two Plans, One Choice" Lab board.
 *
 * One scene ("lab"), one persistent line the child pulls apart in rounds:
 *   1 · pick a point pair on Plan A, read the rise/run triangle
 *   2 · pick a second pair, test the prediction (2/1 = 6/3)
 *   3 · take the m and b controls, four challenges
 * Nothing resets between rounds (the source doc's "never a fresh graph"), and
 * every reveal sits behind an in-board Predict button — the deck's beats around
 * this step carry story only, zero results.
 *
 * Direct manipulation, no Blockly, modelled on ProbabilityStage/PizzaStage.
 * Fixed 1200x720 design space scaled uniformly (the CandyStage/TowerCrewGame
 * figure); equal axis scaling is a hard rule wherever a triangle shows
 * (8.EE.B.6), which is why the config's superRefine caps the line's window.
 *
 * THIS FILE IS THE SKELETON. The scene below is a placeholder so the lesson,
 * schema, catalog and workspace wiring can land and gate green first; the Lab
 * itself is the next build phase and replaces LabPlaceholder outright.
 */
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

export type LinearConfig = {
  scene: "lab";
  orderText?: string;
  /** The line the child pulls apart — Plan A, y = mx + b. */
  plan: { m: number; b: number; label: string };
  /** Display window: x runs 0..xMax months. */
  xMax: number;
  /** Round 3's m/b challenges, graded by what the line actually did. */
  challenges: { id: "steeper" | "shift" | "falling" | "flat"; text: string }[];
};

/** All no-ops: a direct-manipulation board, never worker-driven. */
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

/* Fixed design space, scaled uniformly to the slot (never fluid %). */
const DESIGN_W = 1200;
const DESIGN_H = 720;

function LabPlaceholder({ config }: { config: LinearConfig }) {
  return (
    <svg
      viewBox={`0 0 ${DESIGN_W} ${DESIGN_H}`}
      width="100%"
      height="100%"
      preserveAspectRatio="xMidYMid meet"
      role="img"
      aria-label="The Line Lab is being built"
    >
      <rect width={DESIGN_W} height={DESIGN_H} fill="#eef2f9" />
      <text x={600} y={330} textAnchor="middle" fontSize={30} fontWeight={800} fill="#334155">
        The Lab is being built
      </text>
      <text x={600} y={372} textAnchor="middle" fontSize={19} fill="#64748b">
        {config.plan.label}: y = {config.plan.m}x + {config.plan.b}, over 0 to {config.xMax} months
      </text>
    </svg>
  );
}

export const LinearStage = forwardRef<MazeStageRef, { config: LinearConfig; onWin?: () => void }>(
  function LinearStage({ config, onWin }, ref) {
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);

    // solve() is what the finished Lab calls after round 3's last challenge —
    // kept here (unused by the placeholder) so the win path is wired once.
    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      onWin?.();
    }, [onWin]);
    void solve;

    const reset = useCallback(() => {
      wonRef.current = false;
      setResetKey((k) => k + 1);
    }, []);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: "#eef2f9" }}>
        <LabPlaceholder key={resetKey} config={config} />
      </div>
    );
  },
);
