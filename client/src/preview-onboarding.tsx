/**
 * Standalone LOCAL preview of the onboarding storyboards (no auth/DB/API) for ALL
 * THREE maths lessons — the intro card, the slide deck, and the CTA, using the real
 * RoboOnboardingOverlay and the real registered slides.
 * Switch lesson with ?id=<projectId> (default candy).
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { RoboOnboardingOverlay } from "@/components/workspace/RoboOnboardingOverlay";
import { getOnboarding } from "@/data/projects/onboarding";
import candyProject from "@/data/projects/candy-shop-combos.json";
import towerProject from "@/data/projects/maya-tower-crew.json";
import pizzaProject from "@/data/projects/pizza-fractions.json";
import type { LessonProject } from "@/components/workspace/LessonSidebar";

const PROJECTS: Record<string, unknown> = {
  "candy-shop-combos": candyProject,
  "maya-tower-crew": towerProject,
  "pizza-fractions": pizzaProject,
};
const id = new URLSearchParams(location.search).get("id") || "candy-shop-combos";
const ob = getOnboarding(id)!;
const project = PROJECTS[id] as LessonProject;

function App() {
  return (
    <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg,#1a0f2e,#3b1a52)" }}>
      <div style={{ position: "absolute", zIndex: 99, top: 6, left: 8, display: "flex", gap: 6 }}>
        {Object.keys(PROJECTS).map((k) => (
          <a key={k} href={`?id=${k}`} style={{ fontSize: 11, fontWeight: 800, padding: "3px 8px", borderRadius: 6,
            background: k === id ? "#fff" : "rgba(255,255,255,.22)", color: k === id ? "#222" : "#fff", textDecoration: "none" }}>{k}</a>
        ))}
      </div>
      <RoboOnboardingOverlay
        project={project}
        slides={ob.slides}
        chips={ob.chips}
        titleEmoji={ob.titleEmoji}
        kicker={ob.kicker}
        storyLabel={ob.storyLabel}
        ctaLabel={ob.ctaLabel}
        onClose={() => { (window as unknown as { __closed?: boolean }).__closed = true; }}
      />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
