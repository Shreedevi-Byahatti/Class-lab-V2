/**
 * Onboarding storyboard for "The Cluttered Kitchen" (Lesson 2), mirrors the
 * ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay renders it;
 * only the content (images, captions, narration, palette) differs.
 *
 * Images: drop the 5 generated frames into `client/public/tiny/l2/slide-1.png …
 * slide-5.png`. Until they land, the overlay falls back to the emoji + gradient
 * on each slide, so the flow ships today.
 *
 * Story note: the kitchen is ONE leg of the journey home, not home itself. The
 * local goal here is to CROSS the giant floor to the doorway onward; "home" is
 * the far meta-goal, named lightly. (See docs/paid-experience/tiny-module-story-bible.md.)
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l2/slide-1.png",
    caption: "A giant, dark kitchen!",
    narration:
      "Tiny and Pib slip into a giant, dark kitchen. To a little mouse, it is HUGE. And far across it, a tiny door glows, the way onward.",
    emoji: "🐭",
    bg: "linear-gradient(180deg, #0f1830 0%, #1e2748 55%, #2a2140 100%)",
  },
  {
    image: "/tiny/l2/slide-2.png",
    caption: "Giant food everywhere!",
    narration:
      "Uh oh. The floor is covered in giant things. A huge fork. A mug like a boulder. Cookies taller than Tiny!",
    emoji: "🍴",
    bg: "linear-gradient(180deg, #131b34 0%, #24304f 50%, #3a2e44 100%)",
  },
  {
    image: "/tiny/l2/slide-3.png",
    caption: "The way out is far across.",
    narration:
      "Far, far across the messy floor, that little door glows. It leads on toward home. But it is a long, long way.",
    emoji: "🚪",
    bg: "linear-gradient(180deg, #0e1730 0%, #1e2748 45%, #6b4a2a 120%)",
  },
  {
    image: "/tiny/l2/slide-4.png",
    caption: "So much in the way!",
    narration:
      "Bread, mugs, a big soda can, crumbs everywhere. Tiny cannot fly over it, and Pib is too little to fly. They must find a path around it all.",
    emoji: "🍞",
    bg: "linear-gradient(180deg, #141d36 0%, #283354 55%, #4a3a2e 110%)",
  },
  {
    image: "/tiny/l2/slide-5.png",
    caption: "Time to make a plan!",
    narration:
      "But Tiny is brave and clever. Step by step, Tiny will make a plan to cross. You're the coder, ready to help? Let's go!",
    emoji: "🗺️",
    bg: "linear-gradient(180deg, #1a2240 0%, #3a2e5a 45%, #f59e0b 135%)",
  },
];

/** "What you'll learn" chips for the intro card, MUST mirror the lesson's 4
 *  tracked concepts so the chips match the "Concepts unlocked: 4/4" count and
 *  each has a real, registered concept slide. */
export const TINY_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔢", label: "In order" },
  { icon: "🎯", label: "Commands" },
  { icon: "⚡", label: "Short way" },
  { icon: "🔧", label: "Fix bugs" },
];
