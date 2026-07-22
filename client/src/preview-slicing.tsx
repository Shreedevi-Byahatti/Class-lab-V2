/**
 * Standalone LOCAL preview of the Duolingo-style SlicingScene at several states
 * (whole → cut into 2 → cut into 4 → the "served" win), so the flat pizza tiles,
 * the − PIECE / + PIECE controls, and the composition-on-the-backdrop can be
 * eyeballed. No auth/DB. open /preview-slicing.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { SlicingScene } from "@/lib/blockly/stages/PizzaStage";

/* eslint-disable @typescript-eslint/no-explicit-any */
const cfg = (slices: number): any => ({ scene: "slicing", slices, orderText: `Cut ONE pizza into ${slices} fair ${slices === 2 ? "halves" : "slices"} 🍕` });

const STATES: { label: string; slices: number; initialCount: number; won?: boolean }[] = [
  { label: "target 2 · whole (start)", slices: 2, initialCount: 1 },
  { label: "target 2 · cut into 2 (correct)", slices: 2, initialCount: 2 },
  { label: "target 4 · whole (start)", slices: 4, initialCount: 1 },
  { label: "target 4 · cut into 3 (mid)", slices: 4, initialCount: 3 },
  { label: "target 4 · cut into 4 (correct)", slices: 4, initialCount: 4 },
  { label: "target 4 · served (win)", slices: 4, initialCount: 4, won: true },
];

function App() {
  return (
    <div style={{ maxWidth: 1100, margin: "0 auto", padding: 20 }}>
      <h1 style={{ fontSize: 18 }}>SlicingScene — Duolingo flat pizza + PIECE tap controls (on the kitchen backdrop)</h1>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18 }}>
        {STATES.map((s, i) => (
          <div key={i}>
            <div style={{ fontSize: 12, fontWeight: 800, color: "#b6bcc6", marginBottom: 6, textTransform: "uppercase", letterSpacing: ".04em" }}>{s.label}</div>
            <div style={{ width: "100%", height: 460, borderRadius: 14, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.35)" }}>
              <SlicingScene config={cfg(s.slices)} won={!!s.won} onSolved={() => {}} initialCount={s.initialCount} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
