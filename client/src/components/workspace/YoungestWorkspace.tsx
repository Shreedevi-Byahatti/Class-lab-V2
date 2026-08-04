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
        <div style={cloud(64, "auto", 120, 120)} /><div style={cloud(120, 180, "auto", 90, 0.75)} /><div style={cloud(150, "auto", 40, 84, 0.7)} />
        <div style={hill(-60, "#9ad257", 0.6)} /><div style={hill(null, "#8ac84a", 0.6)} />
        <span style={bush("5.5%", 44)}>🌳</span><span style={bush("93%", 44)}>🌳</span>
        <span style={bush("12%", 26, true)}>🌷</span><span style={bush("86%", 26, true)}>🍄</span>
        {/* Robo's house — the finale destination — anchors the left gutter so the
         *  empty meadow reads as a place, not dead space. */}
        <span style={bush("7%", 40, true)}>🏠</span><span style={bush("90%", 24, true)}>🌼</span>
      </div>

      {/* ── instruction speech bubble + step nav ── */}
      <div className="shrink-0 relative z-10 flex items-center gap-2 px-3 pt-3">
        <button className={navBtn} onClick={onPrev} disabled={stepIndex <= 0} aria-label="Previous step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>←</button>
        <div className="flex-1 flex justify-center">
          <div className="max-w-[94%] rounded-2xl px-5 py-2.5 text-center" style={{ background: "#fff", border: "2px solid #ffe1a6", boxShadow: "0 6px 18px rgba(0,0,0,0.12)" }}>
            <span className="text-[19px] font-extrabold" style={{ color: "#22314f" }}>{task?.title}</span>
            {task?.instructions && <span className="text-[15px] ml-2" style={{ color: "#5a6a95" }}>{task.instructions}</span>}
          </div>
        </div>
        <button className={navBtn} onClick={onNext} disabled={stepIndex >= stepCount - 1} aria-label="Next step" style={{ background: "rgba(255,255,255,0.85)", color: "#5a6a95" }}>→</button>
      </div>

      {/* ── THE HERO: the framed maze board sits IN the world ── */}
      <div className="flex-1 min-h-0 relative z-10 flex items-center justify-center p-2">
        <div className="relative" style={{ height: "100%", aspectRatio: "1/1", maxWidth: "100%", borderRadius: 24, border: "6px solid #ffffff", boxShadow: "0 18px 44px -12px rgba(20,60,10,0.5)", overflow: "hidden" }}>
          <MazeStage ref={mazeStageRef} config={task?.stageConfig as unknown as MazeConfig} solved={isDone} />
        </div>
      </div>

      {/* ── the control dock: a WARM CONSOLE that rises out of the meadow, not a
       *  flat white slab. A grass "ground-lip" flows the floor into the console;
       *  a warm cream surface makes the coloured tap controls read clearly (no
       *  more white-on-white). Three zones live inside (tray): plan · drive · GO. ── */}
      <div
        className="shrink-0 relative z-10"
        style={{
          height: 188,
          borderTopLeftRadius: 26, borderTopRightRadius: 26,
          background: "linear-gradient(180deg,#FFF7ED 0%,#FFEEDD 100%)",
          boxShadow: "0 -8px 22px rgba(60,40,10,0.12)",
        }}
      >
        {/* grass ground-lip: the meadow floor meets the top edge of the console */}
        <div aria-hidden className="absolute inset-x-0 top-0 pointer-events-none" style={{ height: 10, borderTopLeftRadius: 26, borderTopRightRadius: 26, background: "linear-gradient(180deg,#7CC062,#5FA845)", opacity: 0.9 }} />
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
