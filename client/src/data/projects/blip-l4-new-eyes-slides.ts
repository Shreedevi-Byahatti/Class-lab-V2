/**
 * Onboarding storyboard for "The New-Eyes Test" (blip-l4-new-eyes), Module 7
 * lesson 4. Same shape as blip-l1-hatch-slides.ts.
 *
 * The one idea: every early check used an authored starter set. Today Hatch
 * meets drawings in more styles, and the child finds out whether it learned
 * rockets or memorised those examples. Art: the
 * lesson's own fal stills, plus the lit-eye still from lesson one.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l4-swap-day.jpg",
    caption: "Today's drop is from the whole town.",
    narration: "Twelve cards, sent in by three trainers across town: Vik, Juno and Bo. Hatch has never seen a card drawn by any of them.",
    emoji: "🏘️",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/eye-lit.jpg",
    caption: "Hatch has only seen one starter set.",
    sub: "Starter rockets, robots and donuts. How many of the crew's twelve will it get right?",
    narration: "Every early check used cards close to the starter set. Make your call: how many of the twelve crew cards will it get right?",
    emoji: "✋",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l4-crew-ready.jpg",
    caption: "Remembering is not learning.",
    sub: "More drawing styles make a tougher check.",
    narration: "A Hatch that gets every starter card right may only have memorised those examples. Crew cards show whether it can handle more ways of drawing the same things.",
    emoji: "🧠",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l4-badge-eyes.jpg",
    caption: "Give it new eyes. Earn Explorer.",
    narration: "By the end of today Hatch works for strangers, because you fed it variety instead of more of the same.",
    emoji: "🎖️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Make your call 👀",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔮", label: "Predict its score on new drawing styles" },
  { icon: "🧠", label: "Tell a memoriser from a learner" },
  { icon: "🎨", label: "Fix it with variety, not more of the same" },
  { icon: "❓", label: "Ask: tested on what examples and styles?" },
];
