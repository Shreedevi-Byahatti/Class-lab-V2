/**
 * Onboarding storyboard for "Tiny's Signal" (Lesson 1), a SEPARATE project
 * from Robo. Same shape as ROBO_SLIDES so the shared onboarding overlay can
 * render it; only the content (images, captions, narration, palette) differs.
 *
 * Images: drop the 5 generated frames into `client/public/tiny/slide-1.png …
 * slide-5.webp`. Until they land, the overlay falls back to the emoji +
 * gradient on each slide, so the flow ships today.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/slide-1.png",
    caption: "Meet Tiny, alone in a giant garden.",
    narration:
      "This is Tiny, a brave little mouse. To Tiny, the garden is a giant, giant world. And tonight… it's dark, and just a little bit scary.",
    emoji: "🐭",
    bg: "linear-gradient(180deg, #140a2e 0%, #1e2748 45%, #3a2a6e 100%)",
  },
  {
    image: "/tiny/slide-2.png",
    caption: "Tiny's friend Pib is lost!",
    narration:
      "Tiny's best friend, Pib the little bird, wandered off and got lost. Far across the dark garden, Tiny can just barely see Pib!",
    emoji: "🐦",
    bg: "linear-gradient(180deg, #0a0a2e 0%, #1e2748 40%, #6d5acc 100%)",
  },
  {
    image: "/tiny/slide-3.png",
    caption: "Tiny sets out to find Pib.",
    narration:
      "Tiny isn't giving up. 'I'm coming, Pib!' Tiny looks for a path through the giant garden.",
    emoji: "🔭",
    bg: "linear-gradient(180deg, #16143a 0%, #26305a 50%, #4a3f8c 100%)",
  },
  {
    image: "/tiny/slide-4.png",
    caption: "Giant things block the way!",
    narration:
      "But the way is full of giant things, tall hedges, a big rock, a fallen twig. Tiny will have to move and jump past them all.",
    emoji: "🌿",
    bg: "linear-gradient(180deg, #101a2e 0%, #1e2748 40%, #2f6f5a 110%)",
  },
  {
    image: "/tiny/slide-5.png",
    caption: "Light a signal, let's help Tiny!",
    narration:
      "It's too dark for Pib to see Tiny. So Tiny will draw a glowing signal to light the way home. You're the coder, ready? Let's help Tiny!",
    emoji: "✨",
    bg: "linear-gradient(180deg, #1a1140 0%, #3a2a6e 45%, #f59e0b 130%)",
  },
];

/** "What you'll learn" chips for the intro card, MUST mirror the lesson's 4
 *  tracked concepts so the chips match the "Concepts unlocked: 4/4" count and
 *  each has a real, registered concept slide. (Jump and Call are commands the
 *  lesson teaches, not standalone concepts, so they are NOT chips.) */
export const TINY_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎯", label: "Commands" },
  { icon: "📚", label: "Block coding" },
  { icon: "🔢", label: "In order" },
  { icon: "🎨", label: "Draw" },
];
