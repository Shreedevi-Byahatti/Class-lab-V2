/**
 * Onboarding storyboard for "Dodge the Drips" (Lesson 4, events).
 * Same shape as ROBO_SLIDES / TINY_SLIDES so the shared overlay renders it.
 *
 * Narration is drawn 1:1 from the real lesson beats (tiny-l4-events.json):
 * the top of the stairs is a giant SINK — a slippery obstacle course. Drips fall
 * from a cracked pipe and clutter blocks the wet counter. Tiny can't stop, so he
 * makes RULES (events): WHEN a drip → hop; WHEN clutter → jump. The sink fires
 * each hazard and the rules react on their own, all the way to the flag.
 *
 * Images: drop the 5 frames into `client/public/tiny/l4/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l4/slide-1.png",
    caption: "The dripping sink!",
    narration:
      "At the top of the stairs is a giant sink, a slippery obstacle course. A little flag on the far side points the way on to Pib.",
    emoji: "🚰",
    bg: "linear-gradient(180deg, #0d1a2e 0%, #163049 55%, #1f3a4a 100%)",
  },
  {
    image: "/tiny/l4/slide-2.png",
    caption: "Drips and clutter! 💧🪥",
    narration:
      "Drips fall from a cracked pipe, and clutter is strewn across the wet counter. Step under a drip and SPLASH! Bump the clutter and BONK!",
    emoji: "💧",
    bg: "linear-gradient(180deg, #0e1c33 0%, #17324f 50%, #23485c 105%)",
  },
  {
    image: "/tiny/l4/slide-3.png",
    caption: "Tiny can't stop!",
    narration:
      "Tiny can't plan for every drip in advance. He needs RULES that react to each danger all on their own.",
    emoji: "🛑",
    bg: "linear-gradient(180deg, #101f36 0%, #1b3a52 55%, #2a4a5a 105%)",
  },
  {
    image: "/tiny/l4/slide-4.png",
    caption: "When this → do that",
    narration:
      "Make a rule: WHEN a drip falls, hop aside! WHEN clutter blocks, jump over! A signal, then an action — that's an event.",
    emoji: "🤸",
    bg: "linear-gradient(180deg, #0f1e34 0%, #193650 50%, #274a5a 105%)",
  },
  {
    image: "/tiny/l4/slide-5.png",
    caption: "Two rules, one big dash!",
    narration:
      "Both rules fire on their own, at every drip and every bit of clutter, and Tiny dashes all the way across. Let's make some rules!",
    emoji: "🔔",
    bg: "linear-gradient(180deg, #12233c 0%, #244a5c 45%, #f59e0b 140%)",
  },
];

/** "What you'll learn" chips — led by Lesson 4's tracked concepts. */
export const TINY_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⚡", label: "When…" },
  { icon: "👆", label: "React" },
  { icon: "🔔", label: "Many rules" },
  { icon: "🔧", label: "Fix bugs" },
];
