/**
 * Standalone LOCAL preview of the number-bonds CandyStage (no auth/DB).
 * Open /preview-candy.html and play each step of the maths lesson.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { CandyStage, type CandyConfig } from "@/lib/blockly/stages/CandyStage";

function Cell({ title, config }: { title: string; config: CandyConfig }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#6b4a34", margin: "0 0 6px", maxWidth: 340 }}>{title}</div>
      <div style={{ width: 960, height: 560, borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(120,80,40,.25)" }}>
        <CandyStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function Box({ title, w, h, config }: { title: string; w: number; h: number; config: CandyConfig }) {
  const ref = useRef(null);
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#6b4a34", margin: "0 0 6px" }}>{title} — {w}×{h}</div>
      <div style={{ width: w, height: h, borderRadius: 12, overflow: "hidden", boxShadow: "0 8px 24px rgba(120,80,40,.25)" }}>
        <CandyStage ref={ref} config={config} />
      </div>
    </div>
  );
}

function App() {
  const bella: CandyConfig = { customer: "bella", target: 5, phases: 1, frame: 5 };
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#4a2f22" }}>RAIL (ambient) — portrait</h1>
      <div style={{ display: "flex", gap: 22, marginBottom: 30, alignItems: "flex-start" }}>
        <Box title="rail REAL wide-portrait idle" w={1000} h={1280} config={{ ambient: true, customer: "bella", target: 5, served: 2, totalOrders: 6, reaction: "idle" }} />
        <Box title="rail REAL cheer" w={1000} h={1280} config={{ ambient: true, customer: "bella", target: 5, served: 4, totalOrders: 6, reaction: "cheer" }} />
        <Box title="rail tall-narrow" w={640} h={1080} config={{ ambient: true, customer: "finn", target: 10, served: 3, totalOrders: 6, reaction: "idle" }} />
      </div>
      <h1 style={{ fontSize: 18, color: "#4a2f22" }}>CandyStage — responsive board at 3 container sizes</h1>
      <div style={{ display: "flex", flexDirection: "column", gap: 22, marginBottom: 30 }}>
        <Box title="wide desktop / board panel" w={1360} h={720} config={bella} />
        <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
          <Box title="tablet landscape" w={880} h={620} config={bella} />
          <Box title="small" w={620} h={480} config={bella} />
        </div>
      </div>
      <h1 style={{ fontSize: 18, color: "#4a2f22" }}>All modes (wide)</h1>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap" }}>
        <Cell title="Step 3 · Bella needs 5 (fast first win, any bond of 5)"
          config={{ customer: "bella", target: 5, phases: 1, frame: 5 }} />
        <Cell title="Step 4 · make 5 a DIFFERENT way (rejects a repeated bond + its flip)"
          config={{ customer: "bella", target: 5, phases: 2, requireDistinctSplits: true, frame: 5 }} />
        <Cell title="Step 6 · Remy needs 10 — bonds of ten, two ways"
          config={{ customer: "remy", target: 10, phases: 2, requireDistinctSplits: true, frame: 10 }} />
        <Cell title="Step 7 · MISSING PART — 7 already in Tray 1, fill 🫐 to make 10"
          config={{ customer: "finn", target: 10, phases: 1, frame: 10, prefill: { tray: 1, count: 7 } }} />
        <Cell title="Step 8 · CREATE — pick your number, build its whole bond family"
          config={{ customer: "olive", mode: "create", chooseFrom: [5, 6, 7, 8, 9, 10] }} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
