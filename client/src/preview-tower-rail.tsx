/**
 * Standalone LOCAL preview of the TowerRail (the RIGHT-RAIL living story scene) — the
 * distinct storyline layer that sits beside the interactive board. No auth/DB.
 * Open /preview-tower-rail.html.
 */
import "./index.css";
import { createRoot } from "react-dom/client";
import { TowerRail, type TowerRailConfig } from "@/lib/blockly/stages/TowerStage";

function Rail({ title, config }: { title: string; config: TowerRailConfig }) {
  return (
    <div>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", margin: "0 0 6px" }}>{title}</div>
      <div style={{ width: 340, height: 720, borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(40,80,60,.25)" }}>
        <TowerRail config={config} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#f4efe6", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Maya's Tower Crew — right-rail story scene</h1>
      <div style={{ display: "flex", gap: 22, flexWrap: "wrap", alignItems: "flex-start" }}>
        <Rail title="Start — order 14, none built" config={{ target: 14, served: 0, totalOrders: 5 }} />
        <Rail title="Mid — order 130, 2 built" config={{ target: 130, served: 2, totalOrders: 5 }} />
        <Rail title="Order 406, 3 built" config={{ target: 406, served: 3, totalOrders: 5 }} />
        <Rail title="WIN — built it, cheering" config={{ target: 406, served: 3, totalOrders: 5, reaction: "cheer" }} />
        <Rail title="No target (celebrate)" config={{ served: 5, totalOrders: 5, reaction: "cheer" }} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
