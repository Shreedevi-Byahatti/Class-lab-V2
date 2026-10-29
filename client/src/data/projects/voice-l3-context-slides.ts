/**
 * Onboarding for "Give It Context" (voice-l3-context), Module 8 lesson 3,
 * batch 8.3: a DEVELOPER-ONLY simulation preview. The plan's three slides
 * (step-by-step.md, M8 L3): a classmate asks about the chapter but the buddy
 * was never given it; you pack its notes; what helps, and what stays private?
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L3_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l3-not-given.jpg",
    caption: "A classmate asks about the chapter.",
    sub: "But the buddy was never given it.",
    narration: "A classmate asks the buddy about today's chapter. The buddy has never seen that chapter. It can only use what it was given.",
    emoji: "📖",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l3-context.jpg",
    caption: "Context is what you give it to work with.",
    sub: "Its notes for the job.",
    narration: "The notes you give your buddy are its context. It is what the buddy has to work with. If something is not in its context, the buddy does not know it.",
    emoji: "🗂️",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l3-pack.jpg",
    caption: "You pack its notes.",
    sub: "Only what its job needs.",
    narration: "Your job today is to pack your buddy's notes: the notes its job needs, and nothing private.",
    emoji: "🎒",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l3-disagree.jpg",
    caption: "But two notes can disagree.",
    sub: "Which one is right?",
    narration: "But watch out. Two notes can say different things. Then you check a trusted source to find out which one is right.",
    emoji: "⚡",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l3-question.jpg",
    caption: "What helps, and what stays private?",
    narration: "Today you find out which information helps a buddy, which must stay private, and what to do when two notes disagree.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎒", label: "Pack the notes" },
  { icon: "🔒", label: "Keep private things out" },
  { icon: "🔍", label: "From the notes, or added?" },
  { icon: "⚖️", label: "Fix notes that disagree" },
];
