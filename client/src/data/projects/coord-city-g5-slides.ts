/**
 * Onboarding storyboard for "Meet Me Here" (coord-city-g5, Grade-5 coordinate
 * geometry, first quadrant). Title-only slides (no `sub`/`narration`) over
 * full-bleed cinematic story art — the overlay auto-advances on a fixed dwell.
 *
 * Arc (the MISSION that connects every step): Nia the city courier has a parcel
 * and one line of instructions -> the whole city is a GRID where every corner
 * has two numbers -> go ACROSS first, then UP -> swap the two and you knock on
 * the wrong door -> read the grid and reach any address. The lesson then plots,
 * reads and uses points; "getting it wrong" (the x/y swap) is the catch-the-
 * mistake beat inside the lesson.
 *
 * Art: /coord/g5-onb-*.jpg (Nia guide character, generated via gen-coord-art.mjs).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const COORD_G5_SLIDES: RoboSlide[] = [
  {
    image: "/coord/g5-onb-1.jpg",
    caption: "Nia has a parcel to deliver, and one line of instructions to the door.",
    narration: "",
    emoji: "📦",
    bg: "linear-gradient(180deg, #86c5e0 0%, #f0d6a0 58%, #e78d55 116%)",
  },
  {
    image: "/coord/g5-onb-2.jpg",
    caption: "The whole city is a grid. Every corner has its own two numbers.",
    narration: "",
    emoji: "🗺️",
    bg: "linear-gradient(180deg, #8fcbe6 0%, #f2dca6 55%, #d98a52 115%)",
  },
  {
    image: "/coord/g5-onb-3.jpg",
    caption: "Go across first, then up. Two numbers point to one exact place.",
    narration: "",
    emoji: "➡️",
    bg: "linear-gradient(180deg, #f2c98a 0%, #eaa866 55%, #d97b4a 115%)",
  },
  {
    image: "/coord/g5-onb-4.jpg",
    caption: "Swap the two numbers and you knock on the wrong door!",
    narration: "",
    emoji: "🚪",
    bg: "linear-gradient(180deg, #e8b98a 0%, #c98b6a 55%, #8a5a6e 115%)",
  },
  {
    image: "/coord/g5-onb-5.jpg",
    caption: "Read the grid and you can find any place. Let's ride!",
    narration: "",
    emoji: "🛵",
    bg: "linear-gradient(180deg, #ffd98a 0%, #f2a24a 52%, #e07a3a 112%)",
  },
];

/** "What you'll learn" chips for the intro card — the five taught ideas,
 *  matching outcomes and the recap journey. */
export const COORD_G5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📏", label: "Across (x), up (y)" },
  { icon: "🎯", label: "Find the origin (0, 0)" },
  { icon: "📍", label: "Plot a point" },
  { icon: "🔎", label: "Read an ordered pair" },
  { icon: "🗺️", label: "Use coordinates" },
];
