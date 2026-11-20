/**
 * Onboarding storyboard for "Home at Last" (Lesson 10, the capstone).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Tiny and Pib finally step through the little round door, HOME at last after
 * the whole long, dark journey. The child (who guided them the whole way) throws
 * them a bright welcome-home party: string the lights (the L1 signal, now a
 * garland), lay a cheese feast (the crumb trail they followed), deck the home
 * with lanterns, and let it all go off at once. Celebratory and BRIGHT from the first
 * frame, the dark was the journey; home is the warm payoff. Uses placeholder
 * l10 art (copied from l9) pending the gated art-gen pass.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L10_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l10/home.jpg",
    caption: "Home at last! 🏡",
    narration:
      "Tiny and Pib step through the little round door as the sun comes up. HOME! After the whole long journey, they made it, together and safe.",
    emoji: "🏡",
    bg: "linear-gradient(180deg, #f5c07a 0%, #f7d79a 50%, #fff2cf 120%)",
  },
  {
    image: "/tiny/l10/lights.jpg",
    caption: "String the party lights 💡",
    narration:
      "You guided them the whole way, so YOU get to throw the party! First, string the lights, the same glowing signal Tiny made for Pib, now a bright garland.",
    emoji: "💡",
    bg: "linear-gradient(180deg, #ffb86c 0%, #ffd18a 50%, #fff0c8 120%)",
  },
  {
    image: "/tiny/l10/feast.jpg",
    caption: "A cheese feast 🧀",
    narration:
      "Remember the crumb trail you followed all the way home? Now it is a real feast, a wheel of cheese on every spot. Count them out for the party!",
    emoji: "🧀",
    bg: "linear-gradient(180deg, #f6b45e 0%, #f9cf83 50%, #fff2cf 120%)",
  },
  {
    image: "/tiny/l10/banner.jpg",
    caption: "Deck the home with lanterns 🏮",
    narration:
      "Set the plates, deck the walls, and hang your own string of lanterns across the home. Every piece takes a power YOU learned along the way.",
    emoji: "🏮",
    bg: "linear-gradient(180deg, #f5b063 0%, #fbd489 50%, #fff4d4 120%)",
  },
  {
    image: "/tiny/l10/party.jpg",
    caption: "Welcome home! 🎉",
    narration:
      "Then let it all go off at once, lights, music, feast, lanterns, and confetti! Tiny and Pib dance together, home at last. Let's build the party!",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #ffab5e 0%, #ffcf80 45%, #fff2cf 130%)",
  },
];

/** "What you'll learn" chips, the powers L10 brings together for the party. */
export const TINY_L10_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "💡", label: "Loops" },
  { icon: "🧀", label: "Count" },
  { icon: "🍽️", label: "If-else" },
  { icon: "🎵", label: "Events" },
];
