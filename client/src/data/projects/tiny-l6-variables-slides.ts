/**
 * Onboarding storyboard for "Crumbs for the Road" (Lesson 6, variables).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration is drawn 1:1 from the real lesson beats (tiny-l6-variables.json):
 * Tiny and Pib step out into a giant moonlit garden. A hungry hedgehog gate-keeper blocks the
 * way home, so they gather crumbs, and Tiny learns a VARIABLE: a box that
 * remembers a number. Add 1 for each crumb, fill the box, feed the hedgehog, and it trundles aside.
 *
 * Images: drop the 5 frames into `client/public/tiny/l6/slide-1.jpg … slide-5.jpg`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l6/slide-1.jpg",
    caption: "Out into the giant garden! 🌙",
    narration:
      "Tiny and Pib are out the door at last, into the huge moonlit garden. But home is far, far across the grass, and Tiny's little tummy is rumbling.",
    emoji: "🌙",
    bg: "linear-gradient(180deg, #0d1330 0%, #1a2350 55%, #24304f 100%)",
  },
  {
    image: "/tiny/l6/slide-2.jpg",
    caption: "A sleepy gate-keeper! 🦔",
    narration:
      "A garden gate blocks the way home, and curled up against it is a big, sleepy hedgehog. It is hungry, and it will not budge, not one bit, until its tummy is full!",
    emoji: "🦔",
    bg: "linear-gradient(180deg, #101838 0%, #24304f 50%, #3a3320 110%)",
  },
  {
    image: "/tiny/l6/slide-3.jpg",
    caption: "Pib has a plan! 🍞",
    narration:
      "Pib chirps a plan, crumbs! The grass is dotted with tasty crumbs. Gather enough of them, and the hungry hedgehog will happily let Tiny through.",
    emoji: "🍞",
    bg: "linear-gradient(180deg, #131b34 0%, #2a3350 55%, #4a3a22 110%)",
  },
  {
    image: "/tiny/l6/slide-4.jpg",
    caption: "A little box that counts 📦",
    narration:
      "Tiny carries a little Crumbs box to hold them. Each crumb he picks up, the box remembers, one more, then one more, so Tiny always knows how many he has gathered.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #141d36 0%, #2d2a54 55%, #5a3aa0 120%)",
  },
  {
    image: "/tiny/l6/slide-5.jpg",
    caption: "Feed the gate-keeper! 🦔",
    narration:
      "Fill the box with just enough crumbs, feed the sleepy hedgehog, and it trundles aside with a happy smile. You are the coder, ready? Let's gather some crumbs!",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #1a2240 0%, #3a2e5a 45%, #f59e0b 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 6's tracked concepts. */
export const TINY_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📦", label: "Variables" },
  { icon: "➕", label: "Add 1" },
  { icon: "🔢", label: "Count" },
  { icon: "🔧", label: "Fix bugs" },
];
