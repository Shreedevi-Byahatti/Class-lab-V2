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
    caption: "Robo crash-landed!",
    narration:
      "Meet Robo. Robo's little rocket crashed right here in a sunny meadow. Robo is far from home and needs YOUR help.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #7dd3fc 0%, #bbf7d0 100%)",
  },
  {
    image: "/robo/jr2/slide-2.webp",
    caption: "The rocket parts flew everywhere.",
    narration:
      "When the rocket crashed, its parts flew across the meadow. A bolt, a fin, a window — all scattered in the grass.",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #86efac 0%, #fde68a 100%)",
  },
  {
    image: "/robo/jr2/slide-3.webp",
    caption: "Help Robo gather them all!",
    narration:
      "You'll help Robo walk around and gather every part, then bring them back to fix the rocket.",
    emoji: "🔩",
    bg: "linear-gradient(180deg, #a7f3d0 0%, #93c5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-4.webp",
    caption: "Climb aboard the rocket!",
    narration:
      "Once the rocket is fixed, Robo climbs way up inside. That's a big climb — you'll find a clever way to do it!",
    emoji: "🚀",
    bg: "linear-gradient(180deg, #93c5fd 0%, #c4b5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-5.webp",
    caption: "Then blast off home!",
    narration:
      "Then buckle up and BLAST OFF — all the way home! Ready to be the hero who gets Robo home? Tap to start!",
    emoji: "⭐",
    bg: "linear-gradient(180deg, #60a5fa 0%, #fbbf24 100%)",
  },
];

export const ROBO_JR_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⚡", label: "Events" },
  { icon: "📋", label: "Sequencing" },
  { icon: "🔁", label: "Loops" },
];
