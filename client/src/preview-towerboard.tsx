/**
 * Standalone LOCAL preview of the TowerLearnBoard (place-value objective + recap
 * boards). No auth/DB — open /preview-towerboard.html. Rendered at several panel
 * widths to confirm the 3-tile row + SVG diagrams fit + read clearly.
 */
import "./index.css";
import { createRoot } from "react-dom/client";
import { TowerLearnBoard } from "@/components/concepts/TowerLearnBoard";

function Slide({ variant, w, title }: { variant: "objective" | "recap"; w: number; title: string }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{title}</div>
      <div style={{ width: w, height: 320, background: "#F8FAFC", backgroundImage: "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)", backgroundSize: "26px 26px", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <TowerLearnBoard variant={variant} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 22, alignItems: "center", padding: 32, fontFamily: "ui-rounded,system-ui", background: "#e6e8ef", minHeight: "100vh" }}>
    <Slide variant="objective" w={720} title="OBJECTIVE — wide panel (720px)" />
    <Slide variant="objective" w={480} title="OBJECTIVE — narrow / portrait panel (480px)" />
    <Slide variant="recap" w={720} title="RECAP — wide panel (720px)" />
  </div>,
);
