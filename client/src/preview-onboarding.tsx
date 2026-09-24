/**
 * Standalone LOCAL preview of an onboarding storyboard (no auth/DB/API).
 * Open /preview-onboarding.html to click the REAL RoboOnboardingOverlay with
 * real slides: the intro card, the storyboard, and the CTA. Defaults to the
 * candy deck; ?lesson=<projectId> shows any lesson that has one, e.g.
 * /preview-onboarding.html?lesson=blip-l3-train-test
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { RoboOnboardingOverlay } from "@/components/workspace/RoboOnboardingOverlay";
import { getOnboarding } from "@/data/projects/onboarding";
import candyProject from "@/data/projects/candy-shop-combos.json";
import blipL1 from "@/data/projects/blip-l1-hatch.json";
import blipL2 from "@/data/projects/blip-l2-feed-it.json";
import blipL3 from "@/data/projects/blip-l3-train-test.json";
import blipL4 from "@/data/projects/blip-l4-new-eyes.json";
import blipL5 from "@/data/projects/blip-l5-break-it.json";
import blipL6 from "@/data/projects/blip-l6-unfair.json";
import blipL7 from "@/data/projects/blip-l7-ghosts.json";
import blipL8 from "@/data/projects/blip-l8-ghost-map.json";
import blipL9 from "@/data/projects/blip-l9-drop-day.json";
import type { LessonProject } from "@/components/workspace/LessonSidebar";

const PROJECTS: Record<string, unknown> = {
  "candy-shop-combos": candyProject,
  "blip-l1-hatch": blipL1,
  "blip-l2-feed-it": blipL2,
  "blip-l3-train-test": blipL3,
  "blip-l4-new-eyes": blipL4,
  "blip-l5-break-it": blipL5,
  "blip-l6-unfair": blipL6,
  "blip-l7-ghosts": blipL7,
  "blip-l8-ghost-map": blipL8,
  "blip-l9-drop-day": blipL9,
};
const lessonId = new URLSearchParams(location.search).get("lesson") ?? "candy-shop-combos";
const project = (PROJECTS[lessonId] ?? candyProject) as unknown as LessonProject;
const ob = getOnboarding(lessonId) ?? getOnboarding("candy-shop-combos")!;

function App() {
  return (
    <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg,#1a0f2e,#3b1a52)" }}>
      <RoboOnboardingOverlay
        project={project}
        slides={ob.slides}
        chips={ob.chips}
        titleEmoji={ob.titleEmoji}
        kicker={ob.kicker}
        storyLabel={ob.storyLabel}
        ctaLabel={ob.ctaLabel}
        onClose={() => location.reload()}
      />
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
