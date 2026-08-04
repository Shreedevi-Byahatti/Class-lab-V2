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
  celebrate = false,
  onFinish,
}: {
  mazeStageRef: React.MutableRefObject<MazeStageRef | null>;
  task?: { title?: string; instructions?: string; stageConfig?: unknown } | undefined;
  isDone: boolean;
  appLab: ReactNode;
  celebrate?: boolean;
  onFinish?: () => void;
}) {
  // The glow-party finale: everyone is home. A full-bleed celebration scene + a
  // proud button, instead of a maze.
  if (celebrate) {
    return (
      <div className="flex-1 min-w-0 relative overflow-hidden" style={{ background: "#0e1428" }} aria-label="Glow party">
        <img src="/robo/world/party.png" alt="" draggable={false} className="absolute inset-0 w-full h-full object-cover" style={{ animation: "rlf-partyzoom 18s ease-in-out infinite alternate" }} />
        <style>{"@keyframes rlf-partyzoom{from{transform:scale(1)}to{transform:scale(1.06)}}"}</style>
        <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(14,20,40,0) 45%, rgba(14,20,40,0.55) 72%, rgba(14,20,40,0.92) 100%)" }} />
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-4 pb-12 px-6">
          <div style={{ fontSize: 34, fontWeight: 900, color: "#fff", textAlign: "center", textShadow: "0 3px 16px rgba(0,0,0,0.75)" }}>
            You brought everyone home! 🎉
          </div>
          <div style={{ fontSize: 16, fontWeight: 700, color: "rgba(255,255,255,0.92)", textShadow: "0 2px 10px rgba(0,0,0,0.7)" }}>
            Robo and all the friends are safe. You're a coder!
          </div>
          <button
            onClick={onFinish}
            className="press-bounce"
            style={{ marginTop: 6, fontSize: 19, fontWeight: 900, color: "#3a2a00", padding: "14px 30px", borderRadius: 999, background: "linear-gradient(135deg, #ffe27a, #ffc23c)", border: "3px solid #fff", boxShadow: "0 8px 22px rgba(255,196,60,0.55)" }}
          >
            Save my adventure ✨
          </button>
        </div>
      </div>
    );
  }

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
