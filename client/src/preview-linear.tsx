/**
 * Standalone LOCAL preview for the G8 Line Lab board. No auth, no DB, no API.
 *   open /preview-linear.html
 *
 * Mounts LinearStage with the REAL stageConfig from linear-plans-g8.json (never
 * a hand-typed copy — a drifted config here would "verify" a board the lesson
 * doesn't ship), plus a win banner and a reset button so the full playthrough
 * (rounds 1-3, all four challenges, every wrong-parameter path) can be driven
 * headless.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { LinearStage, type LinearConfig } from "@/lib/blockly/stages/LinearStage";
import type { MazeStageRef } from "@/lib/blockly/stages/MazeStage";
import lesson from "@/data/projects/linear-plans-g8.json";

const labTask = (lesson.tasks as { id: string; stageConfig?: unknown }[]).find((t) => t.id === "the-lab");
const config = labTask?.stageConfig as LinearConfig;

function App() {
  const ref = useRef<MazeStageRef | null>(null);
  const [wins, setWins] = useState(0);
  return (
    <div style={{ height: "100vh", display: "flex", flexDirection: "column" }}>
      <div style={{ padding: "8px 16px", display: "flex", gap: 16, alignItems: "center", fontFamily: "system-ui", fontSize: 14 }}>
        <b>the-lab · scene {config.scene}</b>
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
