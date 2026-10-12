/**
 * Onboarding for "New Eyes" (blip-l4-new-eyes), Module 7 lesson 4: the three
 * painted slides of the My Hatch rebuild (setting, the learner's role, the
 * mission question). These three are the story budget; nothing that teaches
 * hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * Crew names, fixed for the module (docs/ai-studio/hatch-m7/batch-3-plan.md):
 * Juno = the girl with straight hair, Vik = the boy with messy hair, Bo = the
 * girl with braids (scripts/art-refs/hatch-crew.jpg).
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-l4-three-styles  painted for My Hatch: Juno, Vik and Bo each hold up
 *                          a robot in a different style (boxy, round, tall and
 *                          thin). Juno's is boxy because L5 and L6 say so.
 *   hatch-l4-swap          painted for My Hatch: Vik draws a round robot, Bo
 *                          holds the sealed cards, Hatch waits. Replaces
 *                          l4-swap-day, whose cards showed animals and whose
 *                          Hatch had a mouth.
 *   hatch-l4-question      painted for My Hatch: Hatch leaning over one loose,
 *                          sketchy round robot it has never seen.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-l4-three-styles.jpg",
    caption: "Juno, Vik and Bo each drew a robot.",
    narration: "Three people, three ways to draw a robot. My Hatch did well on your own drawings. Today the drawings come from other hands.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l4-swap.jpg",
    caption: "You are the tester.",
    sub: "A partner draws. You check My Hatch.",
    narration: "Your partner names each drawing first, then draws it. You seal the drawings before Hatch answers, then check every answer it gives.",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l4-question.jpg",
    caption: "Will Hatch work on somebody else's drawings?",
    narration: "Matching your own drawings is not enough. Today you find out what happens with drawings by other hands, and you claim only what you tested.",
    emoji: "👀",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out 👀",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✍️", label: "Test My Hatch on drawings by other hands" },
  { icon: "🧾", label: "Check where a test drawing came from" },
  { icon: "🧩", label: "Add missing variety and recheck a control" },
  { icon: "🎯", label: "Claim only what was tested" },
];
