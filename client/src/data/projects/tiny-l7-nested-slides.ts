/**
 * Onboarding storyboard for "Through the Leaves" (Lesson 7, nested loops).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l7-nested.json): a top-down forest
 * trail winds through the trees to a wooden gate, with leaves lying in rows
 * across the path. Tiny clears one row, steps over, and does it again, a loop
 * INSIDE a loop carries him along the trail to the gate.
 *
 * Images: drop the 5 frames into `client/public/tiny/l7/slide-1.jpg … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L7_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l7/slide-1.jpg",
    caption: "Leaves on the trail! 🌿",
    narration:
      "Up ahead, a wooden gate stands at the end of the trail. But leaves cover the path, so Tiny cannot get by!",
    emoji: "🌿",
    bg: "linear-gradient(180deg, #0c1f14 0%, #143421 55%, #1e4a2e 110%)",
  },
  {
    image: "/tiny/l7/slide-2.jpg",
    caption: "Rows and rows and rows",
    narration:
      "The leaves lie in rows across the trail. Clearing them one at a time with a block for each would take forever!",
    emoji: "🍂",
    bg: "linear-gradient(180deg, #0e2417 0%, #1a3d27 55%, #245234 110%)",
  },
  {
    image: "/tiny/l7/slide-3.jpg",
    caption: "Clear a row, step over",
    narration:
      "Here is the trick: clear one row of leaves, then step over, then do it all over again. The same little pattern, row after row.",
    emoji: "🌱",
    bg: "linear-gradient(180deg, #102a1b 0%, #1e442c 55%, #2c5a3a 110%)",
  },
  {
    image: "/tiny/l7/slide-4.jpg",
    caption: "A loop inside a loop 🌀",
    narration:
      "A small loop clears one row of leaves. A big loop repeats that whole row, again and again. A loop INSIDE a loop is called a nested loop.",
    emoji: "🌀",
    bg: "linear-gradient(180deg, #122e1e 0%, #24503a 50%, #2f6a48 110%)",
  },
  {
    image: "/tiny/l7/slide-5.jpg",
    caption: "Nested loops clear it all!",
    narration:
      "The inside loop finishes each row, then the outside loop starts the next. Two little loops carry Tiny along the whole leafy trail to the gate. Let's go!",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #163a26 0%, #2c6048 45%, #7bd4a0 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 7's tracked concepts. */
export const TINY_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🌀", label: "Nested loops" },
  { icon: "🔁", label: "Loop a loop" },
  { icon: "🍂", label: "Rows" },
  { icon: "🌿", label: "Climb" },
];
