/**
 * Onboarding for "Hatch's Voice" (voice-l1-hatchs-voice), Module 8 lesson 1,
 * batch 8.1: a DEVELOPER-ONLY simulation preview. The three slides of the plan
 * (step-by-step.md, M8 L1): the Voice socket glows and opens a different
 * machine; you design a study buddy for a classmate; the mission question.
 *
 * Art (checked against these words on 2026-10-14): coded SVG illustrations,
 * not paintings. A painted "Voice socket opening" scene is an 8.2 decision
 * with its own cost estimate.
 *   voice-socket      the workshop at night; Hatch's second chest socket
 *                     glows teal and a cable runs to a separate teal machine
 *                     with a sound wave: the Voice. The Eye is unchanged.
 *   voice-buddy-card  a blank Buddy Card on the desk, the small card-avatar
 *                     buddy (never Hatch), a classmate with a question mark.
 *   voice-question    the Eye (a rocket card in, one name out) beside the
 *                     Voice (a question in, word chips out), a big "?".
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L1_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-socket.svg",
    caption: "Hatch has a second socket.",
    sub: "It opens a different machine: the Voice.",
    narration: "Late in the workshop, a second socket on Hatch starts to glow. A cable runs to a new machine. This one does not sort pictures. It writes words.",
    emoji: "🔌",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-buddy-card.svg",
    caption: "You design a study buddy.",
    sub: "It helps a classmate learn.",
    narration: "Your job is to design a study buddy for a classmate. You choose who it helps, what it knows and what its job is. The Voice runs it.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-question.svg",
    caption: "How is a talking AI different from our picture model?",
    narration: "Today you find out how the Voice is different from Hatch's Eye, and you meet your own buddy.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "👁️", label: "The Eye names pictures" },
  { icon: "💬", label: "The Voice writes new words" },
  { icon: "🧑‍🏫", label: "A buddy asks, then waits" },
  { icon: "🃏", label: "Start my Buddy Card" },
];
