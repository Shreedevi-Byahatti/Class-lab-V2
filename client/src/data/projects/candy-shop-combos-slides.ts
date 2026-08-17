/**
 * Onboarding storyboard for "Tiny's Candy Festival" (candy-shop-combos, G1-2),
 * mirrors the ROBO_SLIDES shape + VOICE: short single-line story captions and
 * punchy read-aloud narration (short sentences, dramatic pauses), NOT long prose.
 * Reuses the lesson's warm story art (/tiny/candy/*.jpg, all with .webp twins);
 * slides 3 & 4 use bespoke landscape onboarding art (onboard-flavors / onboard-
 * apron) generated to keep Tiny consistent — see api/_scripts/gen-candy-art.mjs.
 *
 * Arc: festival night at Tiny's shop -> the whole forest lines up -> the secret
 * is TWO flavours in every box (a number bond) -> Tiny hands YOU the apron ->
 * let's fill every box.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const CANDY_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/candy/grand-opening.jpg",
    caption: "It's Candy Festival night!",
    narration:
      "Meet Tiny. The smallest mouse in Berry Woods. Tonight is the big Candy Festival. The whole forest is coming!",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #2a0d1a 0%, #7c2d52 45%, #f5588f 92%, #ffd0e0 120%)",
  },
  {
    image: "/tiny/candy/bella-order.jpg",
    caption: "Everyone wants a candy box!",
    narration:
      "Ding! The bell rings. Bella Bear is first in line. And the whole forest waits behind her.",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #241017 0%, #8a3a2a 45%, #f4a259 100%)",
  },
  {
    image: "/tiny/candy/onboard-flavors.jpg",
    caption: "Every box mixes two flavors.",
    narration:
      "Here is the secret. Some pink candies. Some blue candies. Two parts make one box. That is a number bond!",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #0e1430 0%, #3b2a6a 45%, #5b8def 100%)",
  },
  {
    image: "/tiny/candy/onboard-apron.jpg",
    caption: "Tiny hands YOU the apron.",
    narration:
      "But Tiny is so small. And the line is so long. So Tiny gives the apron to YOU. Tonight, you are the candy chef!",
    emoji: "🧑‍🍳",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #f4b942 115%)",
  },
  {
    image: "/tiny/candy/famous-finale.jpg",
    caption: "Let's fill every box!",
    narration:
      "Mix the flavors. Fill every box. Be the star of the festival. Ready? Let's go!",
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
