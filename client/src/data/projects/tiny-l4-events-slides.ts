/**
 * Lesson 4 (Events) onboarding — same shape as TINY_SLIDES so the shared
 * onboarding overlay renders it. Images live at client/public/tiny/l4/onb-*.png
 * (generated, Pixar-style, consistent with the L4 story art). Until an image
 * lands the overlay falls back to the emoji + gradient, so the flow ships today.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l4/onb-1.png",
    caption: "Tiny finds a giant sink.",
    narration:
      "That dripping led Tiny into a little washroom, right off the living room. Way up high is a giant sink, and it won't stop dripping!",
    emoji: "🚰",
    bg: "linear-gradient(180deg, #0c1226 0%, #1b2444 45%, #2f4a6e 110%)",
  },
  {
    image: "/tiny/l4/onb-2.png",
    caption: "Drip! Drip! Water falls.",
    narration:
      "Splash! Water drips keep falling from the tap. Tiny has to cross the sink, but the drips are right in the way!",
    emoji: "💧",
    bg: "linear-gradient(180deg, #0a1224 0%, #172440 40%, #275a7a 110%)",
  },
  {
    image: "/tiny/l4/onb-3.png",
    caption: "Watch, then hop!",
    narration:
      "Tiny cannot just walk across. He has to WATCH the drips and hop at exactly the right moment. Look, then go!",
    emoji: "👀",
    bg: "linear-gradient(180deg, #101a2e 0%, #1e2748 45%, #3a5a7e 110%)",
  },
  {
    image: "/tiny/l4/onb-4.png",
    caption: "Let's help Tiny cross!",
    narration:
      "When a drip falls, Tiny must jump! You are the coder. Ready to help Tiny dodge the drips and cross the sink? Let's go!",
    emoji: "✨",
    bg: "linear-gradient(180deg, #14143a 0%, #26305a 45%, #f59e0b 130%)",
  },
];

export const TINY_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⚡", label: "Events" },
  { icon: "📚", label: "Block coding" },
  { icon: "🖐️", label: "When… do" },
  { icon: "🤸", label: "Dodge" },
];
