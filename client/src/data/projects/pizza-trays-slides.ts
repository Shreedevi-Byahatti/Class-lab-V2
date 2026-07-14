/**
 * Onboarding storyboard for "Nonna's Pizza Trays" (nonnas-pizza-trays, G3-4 ×/÷),
 * mirrors the PIZZA_SLIDES / ROBO_SLIDES shape so the shared onboarding overlay
 * renders it. Reuses the pizzeria's existing warm story art (/tiny/pizza/*.png),
 * so it ships with real images (not the gradient fallback).
 *
 * Story arc (hero + villain + the kid's role): Nonna's shop is famous again -> a
 * GIANT catering order lands -> SliceBot brags he's faster but makes lopsided
 * trays -> Nonna's secret is equal rows & equal boxes (multiply + divide!) ->
 * she hands YOU the apron -> let's go.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TRAYS_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/pizza/trays-nonna-order.png",
    caption: "Nonna's is famous again!",
    narration:
      "Nonna's cozy little shop is the busiest in town. The oven never stops. And today, something HUGE just came in: a giant catering order, trays and trays of pizzas for the whole street.",
    emoji: "👵",
    bg: "linear-gradient(180deg, #2a1608 0%, #7c3a12 45%, #d97706 90%, #fbbf24 120%)",
  },
  {
    image: "/tiny/pizza/trays-slicebot-lopsided.png",
    caption: "SliceBot brags he's faster.",
    narration:
      "Across the street, SliceBot 3000 buzzes: 'I'll do the big orders! Five boxes of two beats two boxes of five!' But its trays come out lopsided, and it short-changes everyone.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #0a1024 0%, #16233f 45%, #2563eb 100%)",
  },
  {
    image: "/tiny/pizza/trays-nonna-rows.png",
    caption: "Nonna's new secret.",
    narration:
      "Nonna just smiles. 'The secret to a big order, chef? Equal rows, and equal boxes. Never count one by one.' Equal rows let you MULTIPLY, a super-fast count, and DIVIDE to share it back.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #1f1206 0%, #7c3a12 40%, #f59e0b 85%, #fde68a 120%)",
  },
  {
    image: "/tiny/pizza/trays-family-tray.png",
    caption: "Neat trays win them back!",
    narration:
      "Word spreads fast. Nonna's trays come out perfect: neat equal rows, boxes packed fair. The twins, the Chen family, the whole town lines up. SliceBot's lopsided trays sit cold.",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #3b1508 0%, #9a3412 45%, #ea580c 100%)",
  },
  {
    image: "/tiny/pizza/trays-your-turn.png",
    caption: "Nonna hands YOU the apron.",
    narration:
      "Now Nonna needs a fast chef. She holds out her flour-dusted apron for YOU. Lay the rows, pack the boxes, share it fair. Every tray is up to you now.",
    emoji: "🧑‍🍳",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #d97706 110%)",
  },
  {
    image: "/tiny/pizza/trays-town-saved.png",
    caption: "Ready for the big order?",
    narration:
      "Picture it: trays and trays going out the door, every row equal, every box fair, and the whole town cheering. You're the chef now. Ready to count like a pro? Let's go!",
    emoji: "🍕",
    bg: "linear-gradient(180deg, #4a1d0a 0%, #b45309 45%, #f59e0b 100%)",
  },
];

/** "What you'll learn" chips for the intro card — the lesson's core ideas. */
export const TRAYS_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🍕", label: "Arrays" },
  { icon: "✖️", label: "Multiply" },
  { icon: "🍽️", label: "Equal groups" },
  { icon: "➗", label: "Divide" },
];
