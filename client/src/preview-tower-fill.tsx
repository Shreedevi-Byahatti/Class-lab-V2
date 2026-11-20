/**
 * LOCAL preview: does the tower CANVAS now render as a flat-vector game that FILLS the
 * panel (no cream pillarbox), at real center-panel aspect ratios? open /preview-tower-fill.html
 */
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { TowerStage, type TowerStageConfig } from "@/lib/blockly/stages/TowerStage";

function Box({ title, w, h, config }: { title: string; w: number; h: number; config: TowerStageConfig }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", margin: "0 0 6px" }}>{title} — {w}×{h}</div>
      <div style={{ width: w, height: h, borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 24px rgba(40,80,60,.25)" }}>
        <TowerStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#20242b", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 18, color: "#fff" }}>Tower CANVAS — flat-vector game, responsive fill (no cream bars)</h1>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Box title="WIDE panel (fills width?)" w={1120} h={620} config={{ mode: "build", target: 32 }} />
        <Box title="Tall-ish panel" w={760} h={780} config={{ mode: "build", target: 14, preload: 7 }} />
        <Box title="406 (zero placeholder)" w={900} h={640} config={{ mode: "build", target: 406 }} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
