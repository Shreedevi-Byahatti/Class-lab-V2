/**
 * Onboarding storyboard for "Ready the Planks" (bridge-planks, Grade-4 fractions,
 * Lesson 1 of the Bridge Crew pair). TITLE-ONLY slides (no description line):
 * each slide is one short caption over full-bleed story art. `narration` is empty
 * on purpose — the overlay shows `sub ?? narration` under the caption, so empty =
 * title only, auto-advance on a fixed dwell (SLIDE_MS).
 *
 * Arc (the shared Bridge Crew mission, Lesson 1 half): a storm broke the town's
 * bridge -> you're the new Bridge Crew, your helper checks every plank -> the
 * planks come pre-cut, so cut each one into EQUAL parts -> match the planks that
 * are the same length (equivalence) -> get every plank cut and matched, ready for
 * the big build. Lesson 2 ("Build the Bridge") then spans the gaps.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BRIDGE_PLANKS_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/bridge/storm-broke.jpg",
    caption: "A storm broke the town's bridge. Now they're cut off across the gorge!",
    narration: "",
    emoji: "⛈️",
    bg: "linear-gradient(180deg, #10203a 0%, #33506f 48%, #f3a24a 112%)",
  },
  {
    image: "/tiny/bridge/meet-crew.jpg",
    caption: "You're the new Bridge Crew! Your helper checks every plank.",
    narration: "",
    emoji: "👷",
    bg: "linear-gradient(180deg, #2a1607 0%, #7c4a1e 50%, #f3c17a 115%)",
  },
  {
    image: "/tiny/bridge/cut-plank.jpg",
    caption: "The planks come pre-cut. Cut each one into equal parts to get the sizes right.",
    narration: "",
    emoji: "🪚",
    bg: "linear-gradient(180deg, #2a1a07 0%, #a5631a 50%, #e9a94e 115%)",
  },
  {
    image: "/tiny/bridge/match-planks.jpg",
    caption: "Some planks look different but are the same length. Match them up!",
    narration: "",
    emoji: "🟰",
    bg: "linear-gradient(180deg, #10241f 0%, #2f6076 46%, #f5c26a 115%)",
  },
  {
    image: "/tiny/bridge/planks-ready.jpg",
    caption: "Let's get every plank cut and matched, ready for the big build!",
    narration: "",
    emoji: "🪵",
    bg: "linear-gradient(180deg, #201033 0%, #7c4a1e 45%, #f5a623 110%)",
  },
];

/** "What you'll learn" chips for the intro card — Lesson 1's three core ideas,
 *  the same three shown on the recap journey + outcomes.concepts. */
export const BRIDGE_PLANKS_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🪚", label: "Equal parts" },
  { icon: "🟰", label: "Equal fractions" },
  { icon: "📏", label: "Compare lengths" },
];
