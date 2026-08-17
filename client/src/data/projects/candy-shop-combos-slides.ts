/**
 * Onboarding storyboard for "Tiny's Candy Festival" (candy-shop-combos, G1-2),
 * mirrors the PIZZA_SLIDES / ROBO_SLIDES shape so the shared onboarding overlay
 * renders it. Reuses the lesson's existing warm story art (/tiny/candy/*.jpg,
 * all with .webp twins), so it ships today with real images.
 *
 * Story arc (hero + the kid's role, per the studio voice recipe, kept Grade-1
 * plain): meet Tiny on festival night -> the whole forest wants a candy box ->
 * Tiny's secret is TWO flavours in every box (a number bond) -> tiny hands YOU
 * the apron -> picture the festival, let's fill every box.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const CANDY_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/candy/grand-opening.jpg",
    caption: "Meet Tiny's Candy Shop!",
    narration:
      "Meet Tiny, the smallest mouse in all of Berry Woods. Tonight is the big Candy Festival, and Tiny's little shop is glowing with lights.",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #2a0d1a 0%, #7c2d52 45%, #f5588f 92%, #ffd0e0 120%)",
  },
  {
    image: "/tiny/candy/bella-order.jpg",
    caption: "The whole forest is coming!",
    narration:
      "Ding! The bell rings. Bella Bear is first in line, and behind her the whole forest waits. Every friend wants their own festival box of candy.",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #241017 0%, #8a3a2a 45%, #f4a259 100%)",
  },
  {
    image: "/tiny/candy/shop-interior.jpg",
    caption: "Every box mixes TWO flavors.",
    narration:
      "Here is Tiny's secret. Every box has some pink candies and some blue candies. Two flavors join to make one full box. That is a number bond!",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #0e1430 0%, #3b2a6a 45%, #5b8def 100%)",
  },
  {
    image: "/tiny/candy/tiny-apron.jpg",
    caption: "Tiny hands YOU the apron.",
    narration:
      "But Tiny is so small, and the line is so long! Tiny holds out a candy-shop apron, just for you. Tonight, YOU are the candy chef.",
    emoji: "🧑‍🍳",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #f4b942 115%)",
  },
  {
    image: "/tiny/candy/famous-finale.jpg",
    caption: "Let's fill every box!",
    narration:
      "Picture it. Every friend cheering, every box full, and Tiny the star of the festival. Ready to mix the flavors and fill each box? Let's open the shop!",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #2a0d1a 0%, #b3357a 45%, #f5588f 100%)",
  },
];

/** "What you'll learn" chips for the intro card — the lesson's core ideas, in
 *  the same child words as the splash + the illustrated learn board. */
export const CANDY_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🍬", label: "Number bonds" },
  { icon: "🌈", label: "Many ways" },
  { icon: "🔟", label: "Friends of ten" },
  { icon: "🦊", label: "Missing part" },
];
