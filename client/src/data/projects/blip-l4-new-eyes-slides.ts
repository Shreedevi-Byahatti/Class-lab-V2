/**
 * Onboarding storyboard for "The New-Eyes Test" (blip-l4-new-eyes), Module 7
 * lesson 4. Same shape as blip-l1-hatch-slides.ts.
 *
 * The one idea: every card Hatch was ever tested on came out of the child's own
 * crate. Today it meets drawings by people who draw nothing like them, and the
 * child finds out whether it learned rockets or memorised their hand. Art: the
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
    caption: "Hatch has only ever seen your hand.",
    sub: "Your rockets. Your robots. Your donuts.",
    narration: "Every card it was ever tested on came out of your crate. Make your call: how many of the twelve will it get right?",
    emoji: "✋",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Make my call →",
  },
  {
    image: "/tiny/blip/l4-crew-ready.jpg",
    caption: "Remembering is not learning.",
    sub: "Strangers' drawings are the real test.",
    narration: "A Hatch that gets every one of your cards right may only have memorised your hand. Cards drawn by other people show what it really learned.",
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
  { icon: "🔮", label: "Predict its score on strangers' drawings" },
  { icon: "🧠", label: "Tell a memoriser from a learner" },
  { icon: "🎨", label: "Fix it with variety, not more of the same" },
  { icon: "❓", label: "Ask: tested on what, drawn by who?" },
];
