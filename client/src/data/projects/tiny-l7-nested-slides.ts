/**
 * Onboarding storyboard for "Through the Leaves" (Lesson 7, nested loops).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l7-nested.json): a giant wall of
 * leaves blocks the path home, rows and rows of them. Tiny climbs one leaf,
 * steps across, and does it again, a loop INSIDE a loop carries him through.
 *
 * Images: drop the 5 frames into `client/public/tiny/l7/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L7_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l7/slide-1.png",
    caption: "A wall of leaves! 🌿",
    narration:
      "Just past the gate, a giant wall of leaves blocks the whole path home. It is taller than a hundred mice!",
    emoji: "🌿",
    bg: "linear-gradient(180deg, #0c1f14 0%, #143421 55%, #1e4a2e 110%)",
  },
  {
    image: "/tiny/l7/slide-2.png",
    caption: "Rows and rows and rows",
    narration:
      "The leaves grow in rows, up and up and up. Climbing one at a time with a block for each would take forever!",
    emoji: "🪜",
    bg: "linear-gradient(180deg, #0e2417 0%, #1a3d27 55%, #245234 110%)",
  },
  {
    image: "/tiny/l7/slide-3.png",
    caption: "Climb one, step across",
    narration:
      "Here is the trick: climb up one leafy step, then step across, then do it all over again. The same little pattern, row after row.",
    emoji: "🌱",
    bg: "linear-gradient(180deg, #102a1b 0%, #1e442c 55%, #2c5a3a 110%)",
  },
  {
    image: "/tiny/l7/slide-4.png",
    caption: "A loop inside a loop 🌀",
    narration:
      "A small loop climbs one leaf. A big loop repeats that whole climb, again and again. A loop INSIDE a loop is called a nested loop.",
    emoji: "🌀",
    bg: "linear-gradient(180deg, #122e1e 0%, #24503a 50%, #2f6a48 110%)",
  },
  {
    image: "/tiny/l7/slide-5.png",
    caption: "Nested loops climb it all!",
    narration:
      "The inside loop finishes each row, then the outside loop starts the next. Two little loops carry Tiny over the whole wall. Let's climb!",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #163a26 0%, #2c6048 45%, #7bd4a0 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 7's tracked concepts. */
export const TINY_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🌀", label: "Nested loops" },
  { icon: "🔁", label: "Loop a loop" },
  { icon: "🪜", label: "Rows" },
  { icon: "🌿", label: "Climb" },
];
