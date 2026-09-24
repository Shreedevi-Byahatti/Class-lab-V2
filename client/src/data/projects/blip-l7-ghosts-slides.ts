/**
 * Onboarding storyboard for "Ghosts in Its Eyes" (blip-l7-ghosts), Module 7
 * lesson 7. Same shape as blip-l6-unfair-slides.ts.
 *
 * The one idea: Hatch must answer from its bins, so it answers even about a
 * thing it never learned, and it can sound very sure while it is wrong. The
 * mailbox ghost is real (eval-trainer L7: robot, very close on Model v3).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L7_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l7-ghost.jpg",
    caption: "A mailbox on the belt.",
    narration: "Somebody drew the school mailbox for fun and left it on the belt. Hatch has never learned mailboxes. Its eyes lit up anyway.",
    emoji: "📮",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l7-always-answer.jpg",
    caption: "It has to answer.",
    sub: "Three bins, and no bin for anything else.",
    narration: "Hatch only has bins for rockets, robots and donuts. Every card has to go in one of them, whatever it really is.",
    emoji: "📥",
    bg: "linear-gradient(180deg, #1a1224 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "Robot. Very close.",
    sub: "Sure, and wrong.",
    narration: "Its word said very close, and it was completely wrong. A wrong answer that sounds sure has a name: a ghost.",
    emoji: "👻",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "So what do I do? →",
  },
  {
    image: "/tiny/blip/l7-ghost-hunter.jpg",
    caption: "Catch the ghost. Then keep checking.",
    narration: "Hunt the ghosts, give Hatch a Something Else bin, and find out why checking never stops. Earn Ghost-Hunter.",
    emoji: "🔦",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Meet the ghost 👻",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "👻", label: "Tell sure apart from right" },
  { icon: "📓", label: "Keep a Ghost Journal" },
  { icon: "🧺", label: "Give Hatch a Something Else bin" },
  { icon: "💬", label: "Check a chatbot's sure answers too" },
];
