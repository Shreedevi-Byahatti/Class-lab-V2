import type { ReactNode } from "react";
import { MazeStage, type MazeStageRef, type MazeConfig } from "@/lib/blockly/stages/MazeStage";

/**
 * Stage-first "Play" view for the youngest tier (experience:"youngest").
 *
 * A teardown of the flat first cut found the killer problems: the maze was a
 * tiny square marooned in a pale-blue void (~72% empty), everything was
 * near-white on near-white (no figure/ground), and there was no world at all.
 * This view fixes the STRUCTURE:
 *   • a warm full-bleed SCENE (sky → grass, clouds, trees) fills the screen — no
 *     dead margins; the empty sides become scenery.
 *   • the maze is a FRAMED board sitting IN that world (not floating in a void).
 *   • the tap controls + GO live in a compact dock at the bottom.
 * Real character art (Robo + friends) drops in via the maze's `assets`; until
 * then the board renders its emoji cast on a saturated field.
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
  const navBtn = "shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-[20px] font-black transition disabled:opacity-25 pointer-events-auto";
  return (
    <div className="h-full w-full flex flex-col relative overflow-hidden" style={{ background: "linear-gradient(180deg,#8fd0ff 0%,#c8ecff 46%,#8ccf4e 46%,#6fb63a 100%)" }}>
      {/* ── scene decoration (behind everything) ── */}
      <div aria-hidden className="absolute inset-0 pointer-events-none select-none">
        <div style={cloud(64, "auto", 120, 120)} /><div style={cloud(120, 180, "auto", 90, 0.75)} />
        <div style={hill(-60, "#9ad257", 0.6)} /><div style={hill(null, "#8ac84a", 0.6)} />
        <span style={bush("6%", 42)}>🌳</span><span style={bush("92%", 42)}>🌳</span>
        <span style={bush("13%", 26, true)}>🌷</span><span style={bush("85%", 26, true)}>🍄</span>
      </div>

      {/* ── instruction speech bubble + step nav ── */}
      <div className="shrink-0 relative z-10 flex items-center gap-2 px-3 pt-3">
        <button className={navBtn} onClick={onPrev} disabled={stepIndex <= 0} aria-label="Previous step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>←</button>
        <div className="flex-1 flex justify-center">
          <div className="max-w-[92%] rounded-2xl px-4 py-2 text-center" style={{ background: "#fff", border: "2px solid #ffe1a6", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
            <span className="text-[16px] font-extrabold" style={{ color: "#22314f" }}>{task?.title}</span>
            {task?.instructions && <span className="text-[14px] ml-2" style={{ color: "#5a6a95" }}>{task.instructions}</span>}
          </div>
        </div>
        <button className={navBtn} onClick={onNext} disabled={stepIndex >= stepCount - 1} aria-label="Next step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>→</button>
      </div>

      {/* ── THE HERO: the framed maze board sits IN the world ── */}
      <div className="flex-1 min-h-0 relative z-10 flex items-center justify-center p-3">
        <div className="relative" style={{ height: "100%", aspectRatio: "1/1", maxWidth: "100%", borderRadius: 24, border: "6px solid #ffffff", boxShadow: "0 18px 44px -12px rgba(20,60,10,0.5)", overflow: "hidden" }}>
          <MazeStage ref={mazeStageRef} config={task?.stageConfig as unknown as MazeConfig} solved={isDone} />
        </div>
      </div>

      {/* ── the control dock: tap tray + program + GO. SOLID white so the buttons
       *  read clearly, and short so it always fits above the fold on a laptop. ── */}
      <div className="shrink-0 relative z-10" style={{ height: 172, borderTop: "1px solid #dfe4f0", background: "#ffffff", boxShadow: "0 -6px 16px rgba(0,0,0,0.06)" }}>
        {appLab}
      </div>
    </div>
  );
}

// ── scene-decoration style helpers (kept tiny; the real art replaces these) ──
function cloud(top: number, topAuto: number | "auto" | null, right: number | "auto", w: number, op = 0.9): React.CSSProperties {
  return { position: "absolute", top, right: right === "auto" ? undefined : right, left: right === "auto" ? 180 : undefined, width: w, height: w * 0.28, background: "#fff", borderRadius: 999, opacity: op };
}
function hill(left: number | null, bg: string, op: number): React.CSSProperties {
  return { position: "absolute", bottom: "44%", left: left ?? undefined, right: left === null ? -40 : undefined, width: 340, height: 120, borderRadius: "50% / 100% 100% 0 0", background: bg, opacity: op, transform: "translateY(60px)" };
}
function bush(left: string, size: number, low = false): React.CSSProperties {
  return { position: "absolute", left, bottom: low ? "6%" : "9%", fontSize: size, opacity: 0.92 };
}
