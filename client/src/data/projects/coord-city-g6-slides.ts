/**
 * Onboarding storyboard for "Every Direction" (coord-city-g6, Grade-6 coordinate
 * geometry, four quadrants). Title-only slides over full-bleed cinematic story
 * art — the overlay auto-advances on a fixed dwell.
 *
 * Arc: Nia returns downtown, where the two main streets CROSS — the centre, zero
 * -> streets run BOTH ways from it, so numbers go negative -> four neighborhoods
 * fan out around the centre (the four quadrants) -> mirror streets match across a
 * line (reflections) -> one city, every direction. The lesson then works
 * negatives, quadrants, reflections and block-distance across zero.
 *
 * Art: /coord/g6-onb-*.jpg (Nia guide character, generated via gen-coord-art.mjs).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const COORD_G6_SLIDES: RoboSlide[] = [
  {
    image: "/coord/g6-onb-1.jpg",
    caption: "Nia's back downtown, where the two main streets cross. This is the centre: (0, 0).",
    narration: "",
    emoji: "🎯",
    bg: "linear-gradient(180deg, #8fcbe6 0%, #f2dca6 55%, #d98a52 115%)",
  },
  {
    image: "/coord/g6-onb-2.jpg",
    caption: "Streets run both ways from the centre. Now numbers go negative too.",
    narration: "",
    emoji: "↔️",
    bg: "linear-gradient(180deg, #86c5e0 0%, #f0d6a0 58%, #e78d55 116%)",
  },
  {
    image: "/coord/g6-onb-3.jpg",
    caption: "Four neighborhoods around the centre: the four quadrants.",
    narration: "",
    emoji: "🧭",
    bg: "linear-gradient(180deg, #f2c98a 0%, #eaa866 55%, #d97b4a 115%)",
  },
  {
    image: "/coord/g6-onb-4.jpg",
    caption: "Mirror streets! Flip a sign and you land at the matching house.",
    narration: "",
    emoji: "🪞",
    bg: "linear-gradient(180deg, #e8b98a 0%, #b98a9a 55%, #7a5a8a 115%)",
  },
  {
    image: "/coord/g6-onb-5.jpg",
    caption: "One city, every direction. Ready to explore all of it?",
    narration: "",
    emoji: "🛵",
    bg: "linear-gradient(180deg, #ffd98a 0%, #f2a24a 52%, #e07a3a 112%)",
  },
];

/** "What you'll learn" chips for the intro card — the five taught ideas. */
export const COORD_G6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎯", label: "The centre (0, 0)" },
  { icon: "↔️", label: "Negatives" },
  { icon: "🧭", label: "Four quadrants" },
  { icon: "🪞", label: "Reflections" },
  { icon: "📏", label: "Block distance" },
];
