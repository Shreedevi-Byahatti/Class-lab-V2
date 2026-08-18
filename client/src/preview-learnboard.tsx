/**
 * Standalone LOCAL preview of the LearnBoard (Step 1 · Beat 3 objective + Step 10 ·
 * Beat 3 recap) — the REAL component, no auth/DB. Open /preview-learnboard.html.
 * Rendered at several panel widths to confirm the 3-tile row fits (the slide's
 * design width scales with panel aspect ratio, so it must survive a narrow panel).
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { LearnBoard } from "@/components/concepts/LearnBoard";

function Slide({ variant, w, title }: { variant: "objective" | "recap"; w: number; title: string }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{title}</div>
      <div style={{ width: w, height: 300, background: "#F8FAFC", backgroundImage: "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)", backgroundSize: "26px 26px", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <LearnBoard variant={variant} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 20, alignItems: "center", padding: 32, fontFamily: "ui-rounded,system-ui", background: "#e6e8ef", minHeight: "100vh" }}>
    <Slide variant="objective" w={700} title="OBJECTIVE — wide panel (700px)" />
    <Slide variant="objective" w={540} title="OBJECTIVE — medium panel (540px)" />
    <Slide variant="objective" w={440} title="OBJECTIVE — narrow / portrait panel (440px)" />
    <Slide variant="recap" w={700} title="RECAP — wide panel (700px)" />
  </div>,
);
