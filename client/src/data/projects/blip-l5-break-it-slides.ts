/**
 * Onboarding storyboard for "Break It on Purpose" (blip-l5-break-it), Module 7
 * lesson 5. Same shape as blip-l1-hatch-slides.ts.
 *
 * The one idea: nobody touched Hatch, they touched what it eats, and it will
 * keep choosing a bucket, even when it is wrong, without ever saying so. The child
 * finds the poison, fixes it, then plants a fake of their own. The SlopWorks
 * slide shows the factory emoji on a gradient until `pnpm art:blip --wire`
 * generates slopworks.png and points the slide at it (generate-blip-art.ts).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l5-overnight.jpg",
    caption: "Somebody has been at the crates.",
    narration: "Cards in the wrong boxes. Pen scribbled through drawings. A delivery slip on the lid says SlopWorks. Nobody touched Hatch. They only changed what it eats.",
    emoji: "🌙",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/slopworks.jpg",
    caption: "Across town: SlopWorks.",
    sub: "A million cards a day. Every one the same.",
    narration: "It does not hack. It floods. Last night some of its cards got into your crates.",
    emoji: "🏭",
    bg: "linear-gradient(180deg, #1a1224 0%, #4a2340 55%, #8a3a4a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "It has no idea anything is wrong.",
    sub: "It will keep choosing a bucket. Even when it is wrong.",
    narration: "Hatch does not know. It will keep choosing a bucket even when it gets things wrong, and it will not tell you. Checking is your job.",
    emoji: "😶",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "So what do I do? →",
  },
  {
    image: "/tiny/blip/l5-repaired.jpg",
    caption: "Find it. Fix it. Then break one yourself.",
    narration: "Follow the mistakes back to the card that caused them. Then plant a fake of your own, watch the score drop, and repair it. Earn Breaker.",
    emoji: "🕵️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Find the poison 🕵️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔍", label: "Trace a wrong answer back to its card" },
  { icon: "💡", label: "Find a wrong card with a strong match word" },
  { icon: "🕵️", label: "Plant a fake and measure the damage" },
  { icon: "🎯", label: "Repair with aim: the card, not the bucket" },
];
