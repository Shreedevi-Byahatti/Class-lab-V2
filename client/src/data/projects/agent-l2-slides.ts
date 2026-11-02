/**
 * Onboarding for M7 L2 "Who Is Quiz Master For?" (Grades 6-8, Quiz Master).
 *
 * Two story scenes then the mission. Art is a labelled PLACEHOLDER SVG until
 * the painted scenes are made (Suneet, 2026-10-27). No mascot.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const AGENT_L2_SLIDES: RoboSlide[] = [
  {
    image: "/demo/qm/m7-l2-o1.svg",
    caption: "We guessed what a good quiz is.",
    sub: "Then we asked Mrs. Iyer.",
    narration: "We guessed what a good quiz is. Then we asked Mrs. Iyer.",
    emoji: "",
    bg: "linear-gradient(180deg, #1b1626 0%, #2a2238 100%)",
    cta: "Next",
  },
  {
    image: "/demo/qm/m7-l2-o2.svg",
    caption: "Whose hour are you giving back?",
    sub: "Find out what she needs before you build.",
    narration: "Whose hour are you giving back? Find out what she needs before you build.",
    emoji: "",
    bg: "linear-gradient(180deg, #121b26 0%, #1f2b3a 100%)",
  },
];

export const AGENT_L2_CHIPS: OnboardingChip[] = [
  { icon: "📝", label: "Guess first" },
  { icon: "🗣️", label: "Ask the person" },
  { icon: "💾", label: "Rules in quiz_master.json" },
];
