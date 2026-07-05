/**
 * Onboarding storyboard for "Across the Living Room" (Lesson 3, loops).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration is drawn 1:1 from the real lesson beats (tiny-l3-loops.json):
 * Tiny follows Pib's cheese-crumb trail through a giant, furniture-packed living
 * room, weaving PAST A SLEEPING CAT, all the way to the staircase up toward home
 * — and one loop, repeating a whole up/right pattern, carries him through and
 * even builds the "stairs of light."
 *
 * Images: drop the 5 frames into `client/public/tiny/l3/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L3_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l3/slide-1.png",
    caption: "The giant living room!",
    narration:
      "Tiny slips into a huge, dark living room, packed with giant furniture. Far across, a staircase climbs up toward home.",
    emoji: "🛋️",
    bg: "linear-gradient(180deg, #0f1830 0%, #1e2748 55%, #2a2140 100%)",
  },
  {
    image: "/tiny/l3/slide-2.png",
    caption: "Follow Pib's crumbs!",
    narration:
      "Pib's cheese crumbs trail all the way across, weaving between the sofas and tables, pointing the way to the stairs.",
    emoji: "🧀",
    bg: "linear-gradient(180deg, #0e1730 0%, #1e2748 45%, #6b4a2a 120%)",
  },
  {
    image: "/tiny/l3/slide-3.png",
    caption: "Shhh… a cat asleep! 🐱",
    narration:
      "But a big cat is fast asleep in the way. One clumsy bump and it WAKES! Tiny must weave past, quiet as a mouse.",
    emoji: "🐱",
    bg: "linear-gradient(180deg, #131b34 0%, #24304f 50%, #3a2e44 100%)",
  },
  {
    image: "/tiny/l3/slide-4.png",
    caption: "The same little pattern, again and again",
    narration:
      "The crumb trail is the same little step over and over, and it zig-zags: up, right, up, right. Stacking one block for each is a LOT of work!",
    emoji: "👣",
    bg: "linear-gradient(180deg, #141d36 0%, #283354 55%, #3a2e50 110%)",
  },
  {
    image: "/tiny/l3/slide-5.png",
    caption: "One loop does it all!",
    narration:
      "A loop repeats a move OR a whole pattern, so one little loop weaves Tiny along the whole crumb trail, through the furniture, all the way to the stairs. Let's loop!",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #1a2240 0%, #3a2e5a 45%, #f59e0b 135%)",
  },
];

/** "What you'll learn" chips — mirror Lesson 3's tracked concepts. */
export const TINY_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔁", label: "Loops" },
  { icon: "🧮", label: "Counting" },
  { icon: "➡️", label: "In order" },
  { icon: "🔧", label: "Fix bugs" },
];
