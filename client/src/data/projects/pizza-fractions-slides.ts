/**
 * Onboarding storyboard for "Nonna's Fraction Pizzeria" (pizza-fractions, G3-4),
 * mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it. It reuses the lesson's existing warm story art (/tiny/pizza/*.png),
 * so it ships today with real images (not just the gradient fallback).
 *
 * Story arc (hero + villain + the kid's role, per the studio voice recipe):
 * meet Nonna -> a cold robot rival steals the town -> Nonna's fair-share secret
 * (fractions!) -> it wins the town back -> she hands YOU the apron -> let's go.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const PIZZA_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/pizza/nonna-cut.png",
    caption: "Meet Nonna's Pizzeria.",
    narration:
      "Meet Nonna. For fifty warm years, she has baked the coziest pizza in town. The oven crackles. The cheese bubbles. The whole street smells like home.",
    emoji: "👵",
    bg: "linear-gradient(180deg, #2a1608 0%, #7c3a12 45%, #d97706 90%, #fbbf24 120%)",
  },
  {
    image: "/tiny/pizza/slicebot-crooked.png",
    caption: "A cold robot moved in!",
    narration:
      "Uh oh. Across the street a robot buzzes to life: SliceBot 3000. Its slices come out fast, cold, and crooked. Some are huge, some are tiny. One by one, Nonna's customers wander off.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #0a1024 0%, #16233f 45%, #2563eb 100%)",
  },
  {
    image: "/tiny/pizza/nonna-secret.png",
    caption: "Nonna knows a secret.",
    narration:
      "But wait. Nonna just smiles, because she knows a secret the robot never learned. She cuts every pizza into fair, equal parts, so everyone gets exactly the same share.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #1f1206 0%, #7c3a12 40%, #f59e0b 85%, #fde68a 120%)",
  },
  {
    image: "/tiny/pizza/twins-order.png",
    caption: "Fair slices win them back!",
    narration:
      "Word spreads far across town! Equal slices for everyone, no fighting, no frowns. The twins race back. The whole town lines up. This is how Nonna wins them home.",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #3b1508 0%, #9a3412 45%, #ea580c 100%)",
  },
  {
    image: "/tiny/pizza/nonna-apron.png",
    caption: "Nonna hands YOU the apron.",
    narration:
      "Now Nonna needs a hero. She holds out her flour-dusted apron for YOU. From today, you are the chef, and every fair slice is up to you.",
    emoji: "🧑‍🍳",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #d97706 110%)",
  },
  {
    image: "/tiny/pizza/town-saved.png",
    caption: "Ready to save the day?",
    narration:
      "Picture it. The whole town cheering, every friend holding a fair, equal slice, and SliceBot left out in the cold. You're the chef now. Ready to cut it fair? Let's go!",
    emoji: "🍕",
    bg: "linear-gradient(180deg, #4a1d0a 0%, #b45309 45%, #f59e0b 100%)",
  },
];

/** "What you'll learn" chips for the intro card — mirror the lesson's core ideas
 *  (equal parts, halves, fourths, fair share). */
export const PIZZA_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🍕", label: "Equal parts" },
  { icon: "🌗", label: "Halves" },
  { icon: "🍕", label: "Fourths" },
  { icon: "⚖️", label: "Fair share" },
];
