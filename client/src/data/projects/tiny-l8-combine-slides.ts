/**
 * Onboarding storyboard for "The Great Stairs" (Lesson 8, synthesis / combine).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l8-combine.json): a giant flight of
 * mossy stone garden steps rises ahead, and every landing needs a different
 * PAIR of the powers Tiny has learned, loops, counting, and sneaking. The child
 * picks the right two for each step. (No new concept, this lesson COMBINES.)
 *
 * Images: drop the 5 frames into `client/public/tiny/l8/slide-1.jpg … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L8_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l8/slide-1.jpg",
    caption: "The Great Stairs 🪜",
    narration:
      "Past the leaves, a giant flight of mossy stone steps climbs up and up. Home is somewhere over the top.",
    emoji: "🪜",
    bg: "linear-gradient(180deg, #1a1c22 0%, #2c2f38 55%, #3d4250 110%)",
  },
  {
    image: "/tiny/l8/slide-2.jpg",
    caption: "Every landing is different",
    narration:
      "Each landing needs a different plan. One is a long climb, one is a crumb count, one is guarded by a sleepy owl.",
    emoji: "🦉",
    bg: "linear-gradient(180deg, #1c1e26 0%, #33333f 55%, #46414f 110%)",
  },
  {
    image: "/tiny/l8/slide-3.jpg",
    caption: "All your powers 🎒",
    narration:
      "Tiny has learned so much: loops, nested loops, counting boxes, and sneaking. Every power is in the toolbox now.",
    emoji: "🎒",
    bg: "linear-gradient(180deg, #1e2028 0%, #363845 55%, #4a4658 110%)",
  },
  {
    image: "/tiny/l8/slide-4.jpg",
    caption: "Pick the right TWO ✌️",
    narration:
      "Each landing needs just two powers working together. Look, think, then snap the right two blocks for that step.",
    emoji: "✌️",
    bg: "linear-gradient(180deg, #202230 0%, #3a3a52 50%, #514a6a 110%)",
  },
  {
    image: "/tiny/l8/slide-5.jpg",
    caption: "Climb to the top!",
    narration:
      "Landing by landing, power by power, Tiny climbs the Great Stairs. Combine your powers and reach the top. Let's climb!",
    emoji: "⭐",
    bg: "linear-gradient(180deg, #232538 0%, #45416a 45%, #f0b429 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 8's tracked concepts. */
export const TINY_L8_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎒", label: "All powers" },
  { icon: "🔁", label: "Loops" },
  { icon: "📦", label: "Count" },
  { icon: "🦉", label: "Sneak" },
];
