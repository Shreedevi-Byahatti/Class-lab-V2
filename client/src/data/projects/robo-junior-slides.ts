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
      "Meet Robo. Robo's rocket crashed right here in a sunny meadow, and it broke apart! Robo needs YOUR help to fix it.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #7dd3fc 0%, #bbf7d0 100%)",
  },
  {
    image: "/robo/jr2/slide-2.webp",
    caption: "The parts flew everywhere!",
    narration:
      "When the rocket crashed, its parts flew across the meadow. A bolt, a fin, and a window, all scattered in the grass.",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #86efac 0%, #fde68a 100%)",
  },
  {
    image: "/robo/jr2/slide-3.webp",
    caption: "Find every part!",
    narration:
      "You'll help Robo walk around the crash and find every part, then bring them to the broken rocket.",
    emoji: "🔩",
    bg: "linear-gradient(180deg, #a7f3d0 0%, #93c5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-4.webp",
    caption: "One part is stuck up high!",
    narration:
      "The last part, the window, is stuck way up on a tall cliff. Robo has to climb up to reach it, and you'll find a clever way to do it!",
    emoji: "🪟",
    bg: "linear-gradient(180deg, #93c5fd 0%, #c4b5fd 100%)",
  },
  {
    image: "/robo/jr2/slide-5.webp",
    caption: "Fix the rocket!",
    narration:
      "Put every part back and FIX the rocket. When it's whole again, it powers up and roars to life! Ready to fix Robo's rocket? Tap to start!",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #60a5fa 0%, #fbbf24 100%)",
  },
];

export const ROBO_JR_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⚡", label: "Events" },
  { icon: "📋", label: "Sequencing" },
  { icon: "🔁", label: "Loops" },
];
