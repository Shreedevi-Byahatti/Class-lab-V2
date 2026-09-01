/**
 * Standalone LOCAL preview of the candy onboarding storyboard (no auth/DB/API).
 * Open /preview-onboarding.html to click the REAL RoboOnboardingOverlay with the
 * real candy slides — the intro card, the 5-slide storyboard, and the CTA.
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { RoboOnboardingOverlay } from "@/components/workspace/RoboOnboardingOverlay";
import { getOnboarding } from "@/data/projects/onboarding";
import candyProject from "@/data/projects/candy-shop-combos.json";
import type { LessonProject } from "@/components/workspace/LessonSidebar";

const wanted = new URLSearchParams(location.search).get("lesson") ?? "candy-shop-combos";
const ob = getOnboarding(wanted)!;

function App() {
  return (
    <div style={{ position: "fixed", inset: 0, background: "linear-gradient(135deg,#1a0f2e,#3b1a52)" }}>
      <RoboOnboardingOverlay
        project={candyProject as unknown as LessonProject}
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
