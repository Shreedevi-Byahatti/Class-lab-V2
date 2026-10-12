/**
 * Onboarding for "Build My Dataset" (blip-l2-feed-it), Module 7 lesson 2: the
 * three painted slides of the My Hatch rebuild (setting, role, mission).
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-drop-yard   painted for My Hatch: tipped crates and drawing cards
 *                     spilled across the schoolyard, Hatch looking at one.
 *   l6-census         a corkboard of rocket, robot and donut drawings, a child
 *                     pointing at one: the curator choosing. Reused from L6.
 *   hatch-cards-sort  painted for My Hatch: two of the crew sort rocket, robot
 *                     and donut piles; one holds up an unclear scribble.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-drop-yard.jpg",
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
    image: "/tiny/blip/hatch-cards-sort.jpg",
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
