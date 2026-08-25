/**
 * Standalone LOCAL preview of the BridgeStage (Grade-4 fractions, "Bridge-Builder").
 * No auth/DB — open /preview-bridge.html and play each scene.
 */
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { BridgeStage, type BridgeConfig } from "@/lib/blockly/stages/BridgeStage";

function Box({ title, w, h, config }: { title: string; w: number; h: number; config: BridgeConfig }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", margin: "0 0 6px" }}>{title}</div>
      <div style={{ width: w, height: h, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 24px rgba(40,80,60,.22)" }}>
        <BridgeStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Bridge-Builder — BridgeStage preview (G4 fractions)</h1>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Box title="CUT — into 4 equal parts" w={560} h={320} config={{ scene: "cut", parts: 4 }} />
        <Box title="COMPARE — 1/2 vs 2/4 (equal)" w={560} h={320} config={{ scene: "compare", a: { n: 2, m: 1 }, b: { n: 4, m: 2 } }} />
        <Box title="COMPARE — 2/3 vs 2/5 (longer?)" w={560} h={320} config={{ scene: "compare", a: { n: 3, m: 2 }, b: { n: 5, m: 2 } }} />
        <Box title="SPAN — reach 5/8 with 1/8 planks" w={560} h={320} config={{ scene: "span", num: 5, den: 8 }} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
