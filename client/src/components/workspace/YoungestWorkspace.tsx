import type { ReactNode } from "react";
import { MazeStage, type MazeStageRef, type MazeConfig } from "@/lib/blockly/stages/MazeStage";

/**
 * Stage-first "Play" view for the youngest tier (experience:"youngest").
 *
 * The MAZE is the hero — it fills the middle, so a 5-year-old watches Robo, not
 * an empty code canvas. The tap controls + GO live in a compact DOCK at the
 * bottom (the passed AppLabPanel, run in embeddedStage mode, drives the big maze
 * above via the shared mazeStageRef). A slim bar on top carries the one-line
 * instruction + prev/next.
 *
 * This renders as the BlockLab tab's content, so LabConcepts stays a sibling tab
 * (the teacher still teaches) and there is no separate small rail-maze.
 */
export function YoungestWorkspace({
  mazeStageRef,
  task,
  isDone,
  appLab,
  stepIndex = 0,
  stepCount = 1,
  onPrev,
  onNext,
}: {
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  task?: { title?: string; instructions?: string; stageConfig?: unknown } | undefined;
  isDone: boolean;
  appLab: ReactNode;
  stepIndex?: number;
  stepCount?: number;
  onPrev?: () => void;
  onNext?: () => void;
}) {
  const navBtn = "shrink-0 w-9 h-9 rounded-full flex items-center justify-center text-[18px] font-black transition disabled:opacity-30";
  return (
    <div className="h-full w-full flex flex-col" style={{ background: "#eaf0fb" }}>
      {/* Slim instruction + step nav. */}
      <div className="shrink-0 flex items-center gap-2 px-3 py-2" style={{ background: "#ffffff", borderBottom: "1px solid #e6e9f2" }}>
        <button className={navBtn} onClick={onPrev} disabled={stepIndex <= 0} aria-label="Previous step" style={{ background: "#eef1f8", color: "#5a6a95" }}>←</button>
        <div className="flex-1 min-w-0 text-center leading-tight">
          <span className="text-[15px] font-extrabold" style={{ color: "#2a3566" }}>{task?.title}</span>
          {task?.instructions && <span className="text-[13px] ml-2" style={{ color: "#5a6a95" }}>{task.instructions}</span>}
        </div>
        <button className={navBtn} onClick={onNext} disabled={stepIndex >= stepCount - 1} aria-label="Next step" style={{ background: "#eef1f8", color: "#5a6a95" }}>→</button>
      </div>

      {/* THE HERO: the maze fills the middle. MazeStage self-sizes, so a tiny 3x3
       *  grid renders BIG here (big Robo, big target). */}
      <div className="flex-1 min-h-0 relative">
        <MazeStage ref={mazeStageRef} config={task?.stageConfig as unknown as MazeConfig} solved={isDone} />
      </div>

      {/* THE CONTROL DOCK: program chips + tap tray + GO (the AppLabPanel runs in
       *  embeddedStage mode; its Blockly canvas is hidden, its tray + GO show). */}
      <div className="shrink-0 relative" style={{ height: 208, borderTop: "1px solid #dfe4f0", background: "#f4f7fd" }}>
        {appLab}
      </div>
    </div>
  );
}
