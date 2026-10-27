/**
 * Onboarding for M7 L1 "Ask It Anything" (Grades 6-8, Quiz Master).
 *
 * Two story scenes. US-focused (rule book §5.4): Ms. Carter is an American
 * middle-school teacher. Painted art only, no mascot, no legible text in art.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const AGENT_L1_SLIDES: RoboSlide[] = [
  {
    image: "/demo/qm/m7-l1-o1.webp",
    caption: "Every Thursday, Ms. Carter writes Friday's quiz by hand.",
    sub: "It takes her the whole evening.",
    narration: "Every Thursday, Ms. Carter writes Friday's quiz by hand. It takes her the whole evening.",
    emoji: "",
    bg: "linear-gradient(180deg, #1b1626 0%, #2a2238 100%)",
    cta: "Next",
  },
  {
    image: "/demo/qm/m7-l1-o2.webp",
    caption: "Today your own code talks to an AI.",
    sub: "50 classes of writing every line yourself. Now build Quiz Master, an AI helper for Friday's quiz.",
    narration: "You've written every line of your code yourself for 50 classes. Today your own code talks to an AI. Over ten classes you'll build Quiz Master, an AI helper for Friday's quiz.",
    emoji: "",
    bg: "linear-gradient(180deg, #121b26 0%, #1f2b3a 100%)",
  },
];

export const AGENT_L1_CHIPS: OnboardingChip[] = [
  { icon: "💬", label: "A prompt" },
  { icon: "🔁", label: "Same prompt, new reply" },
  { icon: "📖", label: "Check it against the book" },
];
