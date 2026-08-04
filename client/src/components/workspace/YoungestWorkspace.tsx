import type { ReactNode } from "react";
import { MazeStage, type MazeStageRef, type MazeConfig } from "@/lib/blockly/stages/MazeStage";

/**
 * Stage-first layout for the YOUNGEST learners (`experience: "youngest"`).
 *
 * The default workspace puts a big Blockly canvas in the center and crams the
 * game into a side rail — wrong for a 5-year-old who taps a few blocks and wants
 * to WATCH Robo. Here the STAGE is the hero: it fills the whole top; the built
 * program + the tap tray live in a short bottom strip (the AppLabPanel, which
 * runs with `embeddedStage` so it drives THIS MazeStage via the shared
 * mazeStageRef — no re-implementing the run pipeline).
 */
export function YoungestWorkspace({
  mazeStageRef,
  task,
  isDone,
  appLab,
}: {
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  task?: { title?: string; instructions?: string; stageConfig?: unknown } | undefined;
  isDone: boolean;
  appLab: ReactNode;
}) {
  return (
    <div className="flex-1 min-w-0 flex flex-col" style={{ background: "#0e1428" }}>
      {/* Instruction, one short line the teacher reads aloud. */}
      {task && (
        <div
          className="shrink-0 px-5 py-2.5 text-center"
          style={{ background: "#151d38", color: "#eef2ff", borderBottom: "1px solid rgba(255,255,255,0.08)" }}
        >
          <span className="text-[16px] font-extrabold">{task.title}</span>
          {task.instructions && (
            <span className="text-[14px] opacity-90"> — {task.instructions}</span>
          )}
        </div>
      )}

      {/* THE HERO: the maze fills the top. MazeStage self-sizes to the box, so a
       *  tiny 3x3 grid renders BIG here (big Robo, big friend). */}
      <div className="flex-1 min-h-0 relative">
        <MazeStage ref={mazeStageRef} config={task?.stageConfig as unknown as MazeConfig} solved={isDone} />
      </div>

      {/* The program + tap tray, a short strip. AppLabPanel (embeddedStage) owns
       *  the Blockly model, the tap tray, and Play; its run drives the maze above. */}
      <div className="shrink-0 relative" style={{ height: 250, borderTop: "1px solid rgba(255,255,255,0.10)" }}>
        {appLab}
      </div>
    </div>
  );
}
