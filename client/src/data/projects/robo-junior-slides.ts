/**
 * Story slides for "Robo's Trip Home" (robo-junior) onboarding. 5 landscape
 * panels, each with a caption + read-aloud narration, auto-advancing. Art in
 * client/public/robo/jr2/slide-*.webp; falls back to gradient + emoji if missing.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const ROBO_JR_SLIDES: RoboSlide[] = [
  {
    image: "/robo/jr2/slide-1.webp",
    caption: "Robo's rocket crashed!",
    narration:
      "Meet Robo. His rocket crashed! Right here in the grass. It broke apart. Robo needs YOU.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #7dd3fc 0%, #bbf7d0 100%)",
  },
  {
    image: "/robo/jr2/slide-2.webp",
    caption: "The parts flew everywhere!",
    narration:
      "The parts flew everywhere. A bolt. A gear. A window. All lost in the grass.",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #86efac 0%, #fde68a 100%)",
  },
  {
    image: "/robo/jr2/slide-3.webp",
    caption: "Find every part!",
    narration:
      "You'll help Robo. Walk around. Find every part. Bring them back to the rocket.",
    emoji: "🔩",
    bg: "linear-gradient(180deg, #a7f3d0 0%, #93c5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-4.webp",
    caption: "One part is stuck up high!",
    narration:
      "One part is stuck up high! Way up on a cliff. Robo must climb. You'll find a clever way!",
    emoji: "🪟",
    bg: "linear-gradient(180deg, #93c5fd 0%, #c4b5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-5.webp",
    caption: "Fix the rocket!",
    narration:
      "Put the parts back. FIX the rocket! It powers up. It roars to life. Ready? Tap to start!",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #60a5fa 0%, #fbbf24 100%)",
  },
];

export const ROBO_JR_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⚡", label: "Events" },
  { icon: "📋", label: "Sequencing" },
  { icon: "🔁", label: "Loops" },
];
