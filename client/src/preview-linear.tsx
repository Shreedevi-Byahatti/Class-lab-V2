/**
 * Standalone LOCAL preview for the G8 Line Lab board. No auth, no DB, no API.
 *   open /preview-linear.html
 *
 * Mounts LinearStage with the REAL stageConfig from linear-plans-g8.json (never
 * a hand-typed copy — a drifted config here would "verify" a board the lesson
 * doesn't ship), plus a win banner and a reset button so every board
 * (?step=watch-it-change | the-triangle | the-handles | the-matcher |
 * build-plan-b) can be driven headless by scripts/linear-playtest.mjs.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { LinearStage, type LinearConfig } from "@/lib/blockly/stages/LinearStage";
import type { MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import lesson from "@/data/projects/linear-plans-g8.json";

/* ?step=<task id> picks the board (default: the-handles). The lesson has five
   linear boards now, not one "the-lab"; the old hard-coded id crashed here. */
const STEP = new URLSearchParams(window.location.search).get("step") ?? "the-handles";
const labTask = (lesson.tasks as { id: string; stageType?: string; stageConfig?: unknown }[]).find((t) => t.id === STEP && t.stageType === "linear")
  ?? (lesson.tasks as { id: string; stageType?: string; stageConfig?: unknown }[]).find((t) => t.stageType === "linear");
const config = labTask?.stageConfig as LinearConfig;

function App() {
  const ref = useRef<MazeStageRef | null>(null);
  const [wins, setWins] = useState(0);
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "8px 16px", display: "flex", gap: 16, alignItems: "center", fontFamily: "system-ui", fontSize: 14 }}>
        <b>{labTask?.id} · scene {config.scene}</b>
        <span data-testid="win-banner">{wins > 0 ? `WIN ✓ (${wins})` : "no win yet"}</span>
        <button type="button" onClick={() => ref.current?.reset()} style={{ padding: "4px 12px" }}>reset board</button>
      </div>
      <div style={{ position: "relative", flex: 1 }}>
        <LinearStage ref={ref} config={config} onWin={() => setWins((w) => w + 1)} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
