/**
 * Onboarding for "Who Is Missing?" (blip-l6-unfair), Module 7 lesson 6: the
 * three painted slides of the My Hatch rebuild (setting, the learner's role,
 * the mission question). These three are the story budget; nothing that
 * teaches hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * No villain (M7 plan, L6 art brief): uneven results come from missing
 * examples, and the crew reviews them honestly. Exact quantities live in the
 * coded diagrams, never in the paintings.
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-l6-misdelivery  painted for My Hatch: Juno holds a boxy robot found in
 *                         the rocket tray; the crew is puzzled, nobody blamed.
 *   l6-census             reused: shelves of rocket, robot and donut drawings,
 *                         Hatch beside them, a child pointing.
 *   hatch-l6-review       painted for My Hatch: the crew reviews two equal rows,
 *                         boxy robots above and round robots below.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-l6-misdelivery.jpg",
    caption: "Juno's boxy robots keep going to the wrong tray.",
    narration: "Other robots arrive in the right tray. Juno's do not. Nobody meant this to happen, so what is going on?",
    emoji: "📦",
    bg: "linear-gradient(180deg, #1a1426 0%, #3a2a52 55%, #6a4f86 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l6-census.jpg",
    caption: "You are the auditor.",
    sub: "Score each drawing style on its own.",
    narration: "Full shelves do not prove anything. You will test each style on the same number of drawings and compare what really happened.",
    emoji: "🔎",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l6-review.jpg",
    caption: "Does it work equally well for every drawing style?",
    narration: "Today you find out who is missed, add what is missing, check every style again, and say only what you tested.",
    emoji: "⚖️",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out ⚖️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔢", label: "Score each style as matched out of tested" },
  { icon: "🔎", label: "Find the poorly served style" },
  { icon: "🤖", label: "Add a missing example and check both styles" },
  { icon: "🎯", label: "Claim only what was tested" },
];
