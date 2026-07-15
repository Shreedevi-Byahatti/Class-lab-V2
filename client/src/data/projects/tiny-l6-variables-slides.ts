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
 * Images: drop the 5 frames into `client/public/tiny/l6/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l6/slide-1.png",
    caption: "Into the giant garden! 🌙",
    narration:
      "Tiny and Pib slip out the door at last. The moon is up, and the garden is HUGE, with home far, far across the grass.",
    emoji: "🌙",
    bg: "linear-gradient(180deg, #0d1330 0%, #1a2350 55%, #24304f 100%)",
  },
  {
    image: "/tiny/l6/slide-2.png",
    caption: "The hungry gate-keeper! 🦔",
    narration:
      "A garden gate blocks the way, and curled up against it is a sleepy HEDGEHOG, the gate-keeper. It is HUNGRY and will not budge without crumbs. Pib chirps a plan: gather crumbs to feed it!",
    emoji: "🔒",
    bg: "linear-gradient(180deg, #101838 0%, #24304f 50%, #3a3320 110%)",
  },
  {
    image: "/tiny/l6/slide-3.png",
    caption: "Gather the crumbs 🍞",
    narration:
      "Crumbs are scattered across the grass. Tiny gathers them into a Crumbs box to feed the hungry gate-keeper, and the box keeps count.",
    emoji: "🍞",
    bg: "linear-gradient(180deg, #131b34 0%, #2a3350 55%, #4a3a22 110%)",
  },
  {
    image: "/tiny/l6/slide-4.png",
    caption: "A box that remembers 📦",
    narration:
      "Tiny gets a Crumbs box, a VARIABLE. It counts the crumbs he has gathered for the hedgehog. Every crumb, add 1, and it climbs: 1, 2, 3.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #141d36 0%, #2d2a54 55%, #5a3aa0 120%)",
  },
  {
    image: "/tiny/l6/slide-5.png",
    caption: "Fill the box, feed the keeper! 🦔",
    narration:
      "Fill the box to just the right number, feed the hedgehog, and the happy gate-keeper trundles aside! A box that holds and grows a number is a variable. Let's count some crumbs!",
    emoji: "🔓",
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
