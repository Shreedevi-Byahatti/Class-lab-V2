/**
 * Onboarding storyboard for "Drop Day" (blip-l9-drop-day), Module 7 lesson 9,
 * the ship day. Same shape as blip-l8-ghost-map-slides.ts.
 *
 * The one idea: the demo cannot fail, because the trainer holds the Ghost
 * Map. If a visitor fools Hatch, the trainer explains why, and that is the
 * show. Built-in visitor drawings make it playable alone (eval-trainer L9).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L9_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l9-doors-open.jpg",
    caption: "Drop Day. The doors open.",
    narration: "Families and friends crowd round the stand. Hatch is on the big screen. Across the street, the SlopWorks booth is silent.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #16203a 0%, #2c3f6b 55%, #5a78a8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l9-doors-open.jpg",
    caption: "Visitors try to fool it.",
    sub: "And you explain every mistake.",
    narration: "Visitors draw things to fool Hatch. When it gets one wrong, you explain why from your Ghost Map. That is the show.",
    emoji: "✍️",
    bg: "linear-gradient(180deg, #1c1830 0%, #3b3160 55%, #6c5aa0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l8-mapmaker.jpg",
    caption: "Knowing where it fails is the expertise.",
    sub: "SlopWorks says it is never wrong.",
    narration: "SlopWorks says its machine never makes mistakes. You will show exactly where yours does, and that is why people can trust it.",
    emoji: "🗺️",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Start the show →",
  },
  {
    image: "/tiny/blip/l9-showrunner.jpg",
    caption: "Run the show. Light the Eye.",
    narration: "Check Hatch, run the show, answer the visitors, and present your map. Earn Showrunner.",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Doors open 🎪",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L9_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✅", label: "Check it before the show" },
  { icon: "🎪", label: "Run the show and explain every mistake" },
  { icon: "🎤", label: "Answer the questions visitors ask" },
  { icon: "🗺️", label: "Present my Ghost Map" },
];
