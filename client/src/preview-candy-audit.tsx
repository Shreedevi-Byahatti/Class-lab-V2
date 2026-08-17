/**
 * VISUAL AUDIT harness — render the candy RAIL (portrait, ambient) and BOARD
 * (landscape, interactive) at the REAL lesson step configs, so every broken
 * element is visible. open /preview-candy-audit.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { CandyStage, type CandyConfig } from "@/lib/blockly/stages/CandyStage";

/* eslint-disable @typescript-eslint/no-explicit-any */
function Panel({ title, w, h, config }: { title: string; w: number; h: number; config: any }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#fff", margin: "0 0 6px" }}>{title} — {w}×{h}</div>
      <div style={{ width: w, height: h, borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.4)", background: "#ffe9dd" }}>
        <CandyStage ref={ref} config={config as CandyConfig} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#20242b", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 18, color: "#fff" }}>Candy audit — RAIL (portrait) + BOARD (landscape)</h1>

      <h2 style={{ fontSize: 14, color: "#ffd7b0", marginTop: 14 }}>RIGHT RAIL (ambient) — real steps</h2>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Panel title="teach step: NO customer (open-the-shop)" w={400} h={820} config={{ ambient: true, served: 0, totalOrders: 5 }} />
        <Panel title="order rail: bella target 5" w={400} h={820} config={{ ambient: true, customer: "bella", target: 5, served: 1, totalOrders: 5 }} />
        <Panel title="create rail: olive (no target)" w={400} h={820} config={{ ambient: true, customer: "olive", served: 3, totalOrders: 5 }} />
        <Panel title="WIN rail: bella cheer" w={400} h={820} config={{ ambient: true, customer: "bella", target: 5, served: 2, totalOrders: 5, reaction: "cheer" }} />
      </div>

      <h2 style={{ fontSize: 14, color: "#ffd7b0", marginTop: 24 }}>LEFT / CENTER BOARD (interactive) — real steps</h2>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Panel title="bellas-order (bella, 5, frame 5)" w={1040} h={640} config={{ customer: "bella", target: 5, phases: 1, frame: 5 }} />
        <Panel title="finns-missing-part (prefill tray1=7)" w={1040} h={640} config={{ customer: "finn", target: 10, phases: 1, frame: 10, prefill: { tray: 1, count: 7 } }} />
        <Panel title="your-bond-family (create, olive)" w={1040} h={640} config={{ customer: "olive", mode: "create", chooseFrom: [5, 6, 7, 8, 9, 10] }} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
