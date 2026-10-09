/**
 * Onboarding for M7 L1 "Ask It, Then Check It" (Grades 6-8, Quiz Master).
 *
 * Two story scenes then the mission. Art is PLACEHOLDER (labelled SVGs in
 * /demo/qm/) until the 3-image style sample is approved; the complete lesson
 * needs O1, O2, S and R painted (spec §10). No mascot; no legible text in art.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const AGENT_L1_SLIDES: RoboSlide[] = [
  {
    image: "/demo/qm/m7-l1-o1.svg",
    caption: "Every Thursday, Mrs. Iyer writes Friday's quiz by hand.",
    sub: "It takes her the whole evening.",
    narration: "Every Thursday, Mrs. Iyer writes Friday's quiz by hand. It takes her the whole evening.",
    emoji: "",
    bg: "linear-gradient(180deg, #1b1626 0%, #2a2238 100%)",
    cta: "Next",
  },
  {
    image: "/demo/qm/m7-l1-o2.svg",
    caption: "Could your code help?",
    sub: "Build Quiz Master, an AI helper for Friday's quiz.",
    narration: "Could your code help? You are going to build Quiz Master, an AI helper for Friday's quiz.",
    emoji: "",
    bg: "linear-gradient(180deg, #121b26 0%, #1f2b3a 100%)",
  },
];

export const AGENT_L1_CHIPS: OnboardingChip[] = [
  { icon: "🐍", label: "A request from Python" },
  { icon: "⏳", label: "await" },
  { icon: "📖", label: "Check against a source" },
];
