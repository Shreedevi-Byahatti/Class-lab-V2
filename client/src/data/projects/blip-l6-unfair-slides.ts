/**
 * Onboarding storyboard for "The Unfair Machine" (blip-l6-unfair), Module 7
 * lesson 6. Same shape as blip-l5-break-it-slides.ts.
 *
 * The one idea: nobody did anything wrong, every shelf holds the same number
 * of cards, and it is still unfair to one kind. The fix is the kind that is
 * missing, never more of the same. Every claim here is proven in
 * scripts/eval-trainer.ts (L6 section).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l6-wrong-bin.jpg",
    caption: "Juno's robot keeps going to Rockets.",
    narration: "Juno drew a robot for the drop. Hatch put it with the rockets. She drew another. Rockets again. Nobody poisoned anything this time.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #16203a 0%, #2c3f6b 55%, #5a78a8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l6-census.jpg",
    caption: "The same number on every shelf.",
    sub: "The counts are fair.",
    narration: "Count the shelves and nothing looks wrong. Every shelf has the same number of cards. So why does Juno keep losing?",
    emoji: "🧮",
    bg: "linear-gradient(180deg, #1c1830 0%, #3b3160 55%, #6c5aa0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "Hatch can only match what it has seen.",
    sub: "Which kinds are on the shelf?",
    narration: "Hatch finds the one memory that looks most like a new card. If a kind of robot was never on the shelf, Hatch has nothing close to match.",
    emoji: "🔎",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Who is missing? →",
  },
  {
    image: "/tiny/blip/l6-fair-shelves.jpg",
    caption: "Find who is missing. Then put them on the shelf.",
    narration: "Read the census, find the kind nobody drew, and add it. Then learn to spot it before anyone is sorted wrong. Earn Balancer.",
    emoji: "⚖️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Read the census 📋",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📋", label: "Read a census: how many, then which kinds" },
  { icon: "🔮", label: "Predict who it will get wrong, before training" },
  { icon: "➕", label: "Fix it by adding the kind that is missing" },
  { icon: "🔎", label: "Follow the misses to a kind nobody drew" },
];
