/**
 * Onboarding storyboard for "Past the Cat" (Lesson 5, conditionals/decisions).
 * Same shape as ROBO_SLIDES / TINY_SLIDES so the shared overlay renders it.
 *
 * Narration is drawn 1:1 from the real lesson beats (tiny-l5-conditionals.json):
 * at the top of the stairs Tiny finds Pib, but the cat is WIDE AWAKE and has Pib
 * cornered. Its eyes blink open/shut on a rhythm nobody can guess — move while
 * watched and you're caught. Tiny can't memorise the blinks, so he must SENSE
 * (is the cat looking?) and DECIDE every step with an if…else, checked in a loop.
 *
 * Images: drop the 5 frames into `client/public/tiny/l5/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l5/slide-1.png",
    caption: "The cat is awake! 👀",
    narration:
      "At the top of the stairs, Tiny finds Pib at last — but a big cat is WIDE awake and has Pib backed into the corner!",
    emoji: "🐱",
    bg: "linear-gradient(180deg, #141226 0%, #2a2140 55%, #3a2436 100%)",
  },
  {
    image: "/tiny/l5/slide-2.png",
    caption: "Its eyes open and shut",
    narration:
      "The cat's eyes blink open, then shut, on a rhythm nobody can guess. Move while it is watching and Tiny is caught!",
    emoji: "👀",
    bg: "linear-gradient(180deg, #161329 0%, #2d2447 50%, #402a44 105%)",
  },
  {
    image: "/tiny/l5/slide-3.png",
    caption: "Look, then decide",
    narration:
      "Tiny cannot memorise the blinks. He has to LOOK and DECIDE, every single step, all the way to Pib.",
    emoji: "🖐️",
    bg: "linear-gradient(180deg, #131228 0%, #292142 55%, #3a2640 105%)",
  },
  {
    image: "/tiny/l5/slide-4.png",
    caption: "If watching, freeze. Else, go.",
    narration:
      "IF the cat is looking, tiptoe and wait for the blink. ELSE, the eyes are shut, so move! Two paths, always the safe one. That's an if…else.",
    emoji: "🔀",
    bg: "linear-gradient(180deg, #17132b 0%, #2f2449 50%, #442a48 105%)",
  },
  {
    image: "/tiny/l5/slide-5.png",
    caption: "Sneak all the way to Pib!",
    narration:
      "Check every step, and Tiny slips right up to the cat and frees Pib. Together at last! Let's sneak past!",
    emoji: "🤫",
    bg: "linear-gradient(180deg, #1a152e 0%, #3a2a52 45%, #f59e0b 145%)",
  },
];

/** "What you'll learn" chips — led by Lesson 5's tracked concepts. */
export const TINY_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "👀", label: "Look first" },
  { icon: "🔀", label: "If / else" },
  { icon: "🔁", label: "Loops" },
  { icon: "🔧", label: "Fix bugs" },
];
