/**
 * Onboarding storyboard for "The Ghost Map" (blip-l8-ghost-map), Module 7
 * lesson 8. Same shape as blip-l7-ghosts-slides.ts.
 *
 * The one idea: a score counts mistakes, a grid points at them. Fix the
 * worst pair first, grid it again, and write down what still fails.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L8_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l8-map-eve.jpg",
    caption: "Drop Day is tomorrow.",
    narration: "Families come to play with Hatch tomorrow. SlopWorks will say its machine never makes mistakes. The crew will show exactly where Hatch gets confused.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #16203a 0%, #2c3f6b 55%, #5a78a8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l8-map-eve.jpg",
    caption: "Every mistake, on one grid.",
    sub: "A score counts. A grid points.",
    narration: "Rows are what each card really is. Columns are what Hatch said. The biggest number off the line is the pair it mixes up most.",
    emoji: "🗺️",
    bg: "linear-gradient(180deg, #1c1830 0%, #3b3160 55%, #6c5aa0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "Fix the worst pair. Then check again.",
    sub: "A fix can move a mistake.",
    narration: "Fix the pair it mixes up most, then run the grid again, because a fix can push a mistake somewhere else.",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "So what do I make? →",
  },
  {
    image: "/tiny/blip/l8-mapmaker.jpg",
    caption: "Write it all down.",
    narration: "Your grid, your ghosts and your watch-out lines go on one page: your Ghost Map. Earn Mapmaker.",
    emoji: "📜",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Run the grid 🗺️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L8_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🗺️", label: "Read a confusion grid" },
  { icon: "🎯", label: "Fix the worst pair first" },
  { icon: "🔁", label: "Grid it again after every fix" },
  { icon: "📜", label: "Make my Ghost Map" },
];
