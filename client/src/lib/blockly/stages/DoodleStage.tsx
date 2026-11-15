/**
 * DoodleStage — the registry wrapper for `stageType: "doodle"` (Teach the
 * Machine, Grades 1–2). Same imperative contract as every board stage
 * (`MazeStageRef`: handlers · reset · getResult); the bench itself is
 * DoodleBench. No Blockly runs on this stage, so `handlers` are no-ops.
 */
import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { MazeStageRef } from "./MazeStage";
import type { StageHandlers } from "../worker";
import type { DoodleConfig } from "@/data/projects/schema";
import type { DoodleLedger } from "@/lib/doodle/types";
import { DoodleBench } from "./DoodleBench";
import { DoodleStudioActivity } from "./DoodleStudioActivity";

const NOOP = {} as StageHandlers;

export type DoodleStageProps = {
  config: DoodleConfig;
  ledger: DoodleLedger;
  siblings?: Record<string, DoodleLedger>;
  onLedger: (next: DoodleLedger) => void;
  taskId: string;
  goal?: string;
  onWin?: () => void;
  onValidityChange?: (valid: boolean) => void;
  onAdvance?: () => void;
};

export const DoodleStage = forwardRef<MazeStageRef, DoodleStageProps>(function DoodleStage(
  { config, ledger, siblings, onLedger, taskId, goal, onWin, onAdvance, onValidityChange },
  ref,
) {
  const wonRef = useRef(false);
  const [resetKey, setResetKey] = useState(0);
  const solve = useCallback(() => {
    if (wonRef.current) return;
    wonRef.current = true;
    onWin?.();
  }, [onWin]);
  const reportValidity = useCallback((valid: boolean) => {
    wonRef.current = valid;
    onValidityChange?.(valid);
  }, [onValidityChange]);
  const reset = useCallback(() => {
    wonRef.current = false;
    setResetKey((k) => k + 1);
  }, []);
  useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }), [reset]);
  return (
    <div className="relative w-full h-full overflow-hidden">
      {config.mode === "activity" && config.activity
        ? <DoodleStudioActivity key={`${taskId}:${resetKey}`} activity={config.activity} projectId={ledger.lessonId} taskId={taskId} onWin={solve} onAdvance={onAdvance} />
        : <DoodleBench key={`${taskId}:${resetKey}`} config={config} ledger={ledger} siblings={siblings} onLedger={onLedger} taskId={taskId} goal={goal} onWin={solve} onValidityChange={reportValidity} onAdvance={onAdvance} />}
    </div>
  );
});
