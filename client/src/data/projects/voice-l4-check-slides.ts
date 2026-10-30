/**
 * Onboarding for "Check It" (voice-l4-check), Module 8 lesson 4, batch 8.4:
 * a DEVELOPER-ONLY simulation preview. The plan's three slides (step-by-step.md,
 * M8 L4): the buddy gives a polished answer and the crew opens the reference
 * first; you are the checker; how can I check a claim I can't answer myself?
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l4-polished.jpg",
    caption: "The buddy gives a polished answer.",
    sub: "The crew opens the notes first.",
    narration: "The buddy gives a smooth, polished answer. Before trusting it, the crew opens the notes to check.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l4-point.jpg",
    caption: "Every claim needs proof you can point to.",
    sub: "Point to the note that shows it.",
    narration: "A claim is something a reply says is true. To check it, you find the note that shows it, and you point to it.",
    emoji: "👉",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l4-checker.jpg",
    caption: "You are the checker.",
    sub: "One claim at a time.",
    narration: "Today you are the checker. You take one claim at a time and look for the note that proves it.",
    emoji: "🔎",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l4-echo.jpg",
    caption: "But asking the same AI again is not proof.",
    sub: "Check somewhere else.",
    narration: "But watch out. If you ask the same machine again, it may just say the same thing again. That is not proof. You check the notes instead.",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l4-question.jpg",
    caption: "How can I check a claim I can't answer myself?",
    narration: "How can you check a claim when you don't know the answer yourself? Today you find out.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "☝️", label: "One claim at a time" },
  { icon: "⚖️", label: "Supported, contradicted, or not there" },
  { icon: "✅", label: "Proof that is about the claim" },
  { icon: "👩‍🏫", label: "Send it to my teacher" },
];
