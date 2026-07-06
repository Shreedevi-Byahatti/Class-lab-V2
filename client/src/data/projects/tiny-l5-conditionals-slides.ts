/**
 * Lesson 5 (Conditionals) onboarding — same shape as TINY_SLIDES so the shared
 * onboarding overlay renders it. Images live at client/public/tiny/l5/onb-*.png
 * (generated, Pixar-style, consistent with the L5 "past the cat" story art).
 * Until an image lands the overlay falls back to the emoji + gradient.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l5/onb-1.png",
    caption: "There's Pib, across the room!",
    narration:
      "Back in the giant living room, Tiny spots Pib at last — stuck under a big rug across the floor!",
    emoji: "🐭",
    bg: "linear-gradient(180deg, #0a0a2e 0%, #1a2044 45%, #3a2a6e 110%)",
  },
  {
    image: "/tiny/l5/onb-2.png",
    caption: "A cat in the way!",
    narration:
      "Uh oh! A big cat is dozing right between Tiny and Pib. One wrong step and it wakes, and they are both caught. Tiny has to sneak past to save his friend.",
    emoji: "🐱",
    bg: "linear-gradient(180deg, #10102e 0%, #1e2748 45%, #4a3a5e 110%)",
  },
  {
    image: "/tiny/l5/onb-3.png",
    caption: "Watch the cat's eyes.",
    narration:
      "The cat's eyes blink open and shut, and nobody can guess when! Tiny has to LOOK at the cat every single step.",
    emoji: "👀",
    bg: "linear-gradient(180deg, #12122e 0%, #26305a 45%, #6d5acc 110%)",
  },
  {
    image: "/tiny/l5/onb-4.png",
    caption: "Look, then decide. Let's go!",
    narration:
      "If the cat's eyes are peeking, wait, then tiptoe a step. If its eyes are shut, move! You are the coder. Ready to help Tiny sneak past and rescue Pib? Let's go!",
    emoji: "✨",
    bg: "linear-gradient(180deg, #1a1140 0%, #3a2a6e 45%, #f59e0b 130%)",
  },
];

export const TINY_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔀", label: "If / Else" },
  { icon: "📚", label: "Block coding" },
  { icon: "👀", label: "Look, then decide" },
  { icon: "🤫", label: "Sneak" },
];
