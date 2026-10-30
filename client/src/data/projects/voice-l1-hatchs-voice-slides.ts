/**
 * Onboarding for "Hatch's Voice" (voice-l1-hatchs-voice), Module 8 lesson 1,
 * batch 8.1: a DEVELOPER-ONLY simulation preview. The three slides of the plan
 * (step-by-step.md, M8 L1): the Voice socket glows and opens a different
 * machine; you design a study buddy for a classmate; the mission question.
 *
 * Art: painted stills (batch 8.2, scripts/generate-voice-art.ts, approved
 * $1.00 for L1; $0.75 spent). Each was viewed against these words on
 * 2026-10-14. Hatch's eyes and Eye socket are amber; only the second (Voice)
 * socket, its cable and the Voice machine are purple, continuing M7's last
 * painting. No readable text in any of them.
 *   voice-l1-socket    the workshop at night; Hatch's second socket glows
 *                      purple and a cable runs to a separate machine with a
 *                      speaker: the Voice. The boy and the girl with braids
 *                      watch, amazed. (Repainted once: an eye was purple.)
 *   voice-l1-design    a buddy station: the girl with straight hair holds a
 *                      blank card of empty boxes; across the table a
 *                      classmate who is NOT one of the crew (a younger girl,
 *                      green cardigan, a potted plant) looks puzzled.
 *   voice-l1-question  a rocket card faces Hatch's amber eyes on the left,
 *                      the Voice speaker glows on the right; the crew look
 *                      from one to the other. Story only: the Eye/Voice
 *                      comparison itself stays a coded diagram (plan Part C).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L1_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l1-socket.jpg",
    caption: "Hatch has a second socket.",
    sub: "It opens a different machine: the Voice.",
    narration: "Late in the workshop, a second socket on Hatch starts to glow. A cable runs to a new machine. This one does not sort pictures. It writes words.",
    emoji: "🔌",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l1-words.jpg",
    caption: "The Voice writes words, one at a time.",
    sub: "It guesses what comes next.",
    narration: "The Voice works with words. It writes one word, then guesses the next one, and the next. Hatch's Eye sorts pictures. The Voice writes.",
    emoji: "💬",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l1-design.jpg",
    caption: "You design a study buddy.",
    sub: "It helps a classmate learn.",
    narration: "Your job is to design a study buddy for a classmate. You choose who it helps, what it knows and what its job is. The Voice runs it.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l1-twist.jpg",
    caption: "But a buddy that gives every answer stops the thinking.",
    sub: "A good buddy helps you think.",
    narration: "But watch out. A buddy that hands over every answer leaves nothing for the classmate to work out. A good buddy helps them think.",
    emoji: "📚",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l1-question.jpg",
    caption: "How is the Voice different from Hatch's Eye?",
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
