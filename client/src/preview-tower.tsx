/**
 * Standalone LOCAL preview of the TowerStage (Grade-2 place value, "Maya's Tower Crew").
 * No auth/DB — open /preview-tower.html and play each config.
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
      <div style={{ width: w, height: h, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 24px rgba(40,80,60,.25)" }}>
        <TowerStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Maya's Tower Crew — TowerStage preview</h1>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start", marginBottom: 24 }}>
        <Box title="Build 14 (no preload — honest floor)" w={520} h={800} config={{ mode: "build", target: 14 }} />
        <Box title="Make a hundred (earnTopOut — stack 10 floors)" w={520} h={800} config={{ mode: "build", target: 100, earnTopOut: true }} />
        <Box title="Build 251 (top-out to a tower)" w={520} h={800} config={{ mode: "build", target: 251 }} />
        <Box title="Build 406 (zero placeholder)" w={520} h={800} config={{ mode: "build", target: 406 }} />
        <Box title="Compare 340 vs 380" w={520} h={800} config={{ mode: "compare", compareA: 340, compareB: 380 }} />
      </div>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Wide / landscape</h1>
      <Box title="Build 32 (wide)" w={980} h={560} config={{ mode: "build", target: 32 }} />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
