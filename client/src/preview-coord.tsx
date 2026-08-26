/**
 * Playable harness for the coord stage, wired with the REAL stageConfigs from
 * coord-city-g5.json. Exists to prove every board is winnable and every coach
 * line fires BEFORE the lesson is called done.
 *   open /preview-coord.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { CoordStage } from "@/lib/blockly/stages/CoordStage";
import g5 from "@/data/projects/coord-city-g5.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const boards = (g5 as any).tasks.filter((t: any) => t.stageConfig).map((t: any) => ({ id: t.id, cfg: t.stageConfig }));

function Board({ title, config }: { title: string; config: any }) {
  const ref = useRef(null);
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ color: "#fff", fontSize: 12, fontWeight: 800, margin: "6px 0" }}>{title}</div>
      <div style={{ position: "relative", width: 620, height: 400, overflow: "hidden", borderRadius: 12, background: "#fff" }}>
        <CoordStage ref={ref} config={config} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 14, background: "#111", display: "flex", gap: 16, flexWrap: "wrap" }}>
    {boards.map((b: any) => <Board key={b.id} title={b.id} config={b.cfg} />)}
  </div>,
);
