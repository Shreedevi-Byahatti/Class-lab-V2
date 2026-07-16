/**
 * LOCAL look-preview for Lesson 9 "The Last Stretch" — dawn town rooftops.
 * Renders the real <MazeStage> for all 6 authored L9 boards straight from the
 * lesson JSON, so the forcing geometry + rooftop theme + owl/chimney/crumb
 * assets can be eyeballed. Dev-only, client-only (no auth / DB).
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { MazeStage } from "@/lib/blockly/stages/MazeStage";
import L9 from "@/data/projects/tiny-l9-synthesis.json";

type AnyTask = { id: string; title?: string; stageType?: string; stageConfig?: Record<string, unknown> };
const boards = ((L9 as { tasks?: AnyTask[] }).tasks ?? []).filter((t) => t.stageType === "maze" && t.stageConfig);

function Board({ label, cfg }: { label: string; cfg: Record<string, unknown> }) {
  return (
    <div>
      <p className="label">{label}</p>
      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
      <div className="panel"><MazeStage config={cfg as any} /></div>
    </div>
  );
}

function App() {
  return (
    <div className="wrap">
      <h1>ClassLab — L9 "The Last Stretch" · all 6 rooftop boards (from lesson JSON)</h1>
      <p className="sub">Each leg forces a different power: loop · loop+count · owl-conditional · nested loop · debug · synthesis weave. Check forcing geometry reads, chimneys/owl/crumbs/gate sit clean, dashed grid visible.</p>
      <div className="grid">
        {boards.map((t) => (
          <Board key={t.id} label={`${t.title} (${t.id})`} cfg={t.stageConfig as Record<string, unknown>} />
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
