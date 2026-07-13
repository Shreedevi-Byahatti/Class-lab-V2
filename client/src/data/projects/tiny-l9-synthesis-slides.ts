/**
 * Onboarding storyboard for "The Last Stretch" (Lesson 9, synthesis).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l9-synthesis.json): first light
 * breaks and home is in sight. The final path crosses a stream and ducks under
 * a fence, and every part needs powers working together. This time the child
 * CHOOSES which tools to use, all on their own.
 *
 * Images: drop the 5 frames into `client/public/tiny/l9/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L9_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l9/slide-1.png",
    caption: "First light, home in sight 🌅",
    narration:
      "The sky turns pink. Over the top of the stairs, Tiny can finally SEE home, one last stretch of garden away.",
    emoji: "🌅",
    bg: "linear-gradient(180deg, #241a2e 0%, #4a3050 50%, #e8956a 120%)",
  },
  {
    image: "/tiny/l9/slide-2.png",
    caption: "A stream and a fence",
    narration:
      "But the last path is tricky: a little stream to cross, and a fence to duck under, with an owl watching close by.",
    emoji: "🌊",
    bg: "linear-gradient(180deg, #1a2438 0%, #2c4058 50%, #3a6070 110%)",
  },
  {
    image: "/tiny/l9/slide-3.png",
    caption: "Powers working together",
    narration:
      "Every part needs more than one power at once: loop and count, sneak and climb. This is the real test.",
    emoji: "⭐",
    bg: "linear-gradient(180deg, #1e2440 0%, #384060 50%, #5a5a80 110%)",
  },
  {
    image: "/tiny/l9/slide-4.png",
    caption: "You choose the tools 🧠",
    narration:
      "No hints tell you which power to use now. YOU look at each part, and YOU pick the right blocks. You are the coder!",
    emoji: "🧠",
    bg: "linear-gradient(180deg, #222848 0%, #414a70 50%, #6a5a90 110%)",
  },
  {
    image: "/tiny/l9/slide-5.png",
    caption: "One last stretch, then home!",
    narration:
      "Cross the stream, duck the fence, sneak past the owl. Put all your powers together and finish the last stretch. Let's go!",
    emoji: "🏡",
    bg: "linear-gradient(180deg, #262c4a 0%, #4a4a78 45%, #f5c07a 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 9's tracked concepts. */
export const TINY_L9_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⭐", label: "Put it together" },
  { icon: "🌊", label: "Cross" },
  { icon: "🦉", label: "Sneak" },
  { icon: "🏡", label: "Almost home" },
];
