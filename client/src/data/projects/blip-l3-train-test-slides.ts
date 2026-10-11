/**
 * Onboarding for "A Fair Test" (blip-l3-train-test), Module 7 lesson 3: the
 * three painted slides of the My Hatch rebuild (setting, role, mission).
 *
 * Art (existing stills, checked against the words on 2026-10-12):
 *   l3-shift-opens  Hatch beside a long table of drawings: the delivery.
 *   l3-tested       Hatch beside a chalkboard of ticks: checking results.
 *                   Off-model (a mouth, inconsistent tallies); no number is
 *                   read from it.
 *   l8-map-eve      Hatch thinking at a desk with a chart and drawings.
 * Gap (brief F in the handoff: a sealed tray beside the teaching collection)
 * is documented, not painted.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L3_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l3-shift-opens.jpg",
    caption: "The first delivery needs a check.",
    narration: "The drawings are ready to go out. Before they do, someone has to check how well My Hatch sorts. Some drawings stay sealed away for that.",
    emoji: "🚚",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l3-tested.jpg",
    caption: "You are the checker.",
    sub: "Every answer gets checked.",
    narration: "You keep test drawings out of teaching, count every answer, and never hide a wrong one.",
    emoji: "✔️",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l8-map-eve.jpg",
    caption: "What can a test tell us about our model?",
    narration: "A test result is a count. Today you find out what that count can tell you, and what it cannot.",
    emoji: "🧪",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Start the test 🧪",
  },
];

export const BLIP_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✉️", label: "Reserve test drawings outside teaching" },
  { icon: "🔢", label: "Report matched out of tested, every row" },
  { icon: "🔁", label: "Compare two versions on the same drawings" },
  { icon: "🌱", label: "Keep repair checks and fresh checks apart" },
];
