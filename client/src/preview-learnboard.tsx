/**
 * Standalone LOCAL preview of the LearnBoard (Step 1 · Beat 3 objective + Step 10 ·
 * Beat 3 recap) — the REAL component, no auth/DB. Open /preview-learnboard.html.
 * Each board is shown in a slide-sized frame so the fit is honest.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { LearnBoard } from "@/components/concepts/LearnBoard";

function Slide({ variant, title }: { variant: "objective" | "recap"; title: string }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{title}</div>
      <div style={{ width: 680, height: 430, background: "#F8FAFC", backgroundImage: "linear-gradient(to right, rgba(100,116,139,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(100,116,139,0.08) 1px, transparent 1px)", backgroundSize: "26px 26px", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        <LearnBoard variant={variant} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexDirection: "column", gap: 22, alignItems: "center", padding: 32, fontFamily: "ui-rounded,system-ui", background: "#e6e8ef", minHeight: "100vh" }}>
    <Slide variant="objective" title="Step 1 · Beat 3 — OBJECTIVE (real component)" />
    <Slide variant="recap" title="Step 10 · Beat 3 — RECAP (real component)" />
  </div>,
);
