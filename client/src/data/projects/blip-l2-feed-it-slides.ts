/**
 * Onboarding for "Build My Dataset" (blip-l2-feed-it), Module 7 lesson 2: the
 * three painted slides of the My Hatch rebuild (setting, role, mission).
 *
 * Art (existing stills, checked against the words on 2026-10-12):
 *   l2-drop-arrives  crates spilling crayon rockets, robots and donuts.
 *   l6-census        a corkboard of rocket, robot and donut drawings, a child
 *                    pointing at one: the curator choosing. Reused from L6.
 *   cards-table      two children sorting picture cards into piles. The cards
 *                    are animals, so the words here never say what is on them.
 * Gaps (briefs D and E in the handoff: the curator handover and the
 * three-tray desk) are documented, not painted.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l2-drop-arrives.jpg",
    caption: "The town wants rockets, robots and donuts.",
    narration: "Crates of drawings spill across the schoolyard. The town needs them sorted, and Hatch can only learn from the examples it is given.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l6-census.jpg",
    caption: "You are the collection curator.",
    sub: "You choose what goes in.",
    narration: "Some drawings are clear. Some have the wrong name. Some are too messy to tell. Your job: decide which ones My Hatch learns from, and why.",
    emoji: "🗂️",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/cards-table.jpg",
    caption: "Which examples belong in my training set?",
    narration: "Not every card should go in. Today you find out which ones belong, and you grow My Hatch from your Lesson 1 cards.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Start sorting 🃏",
  },
];

export const BLIP_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🏷️", label: "Name examples by what they show" },
  { icon: "✋", label: "Set aside unclear cards with a reason" },
  { icon: "🤖", label: "Spot copies that fake variety" },
  { icon: "🌱", label: "Grow My Hatch to two of each kind" },
];
