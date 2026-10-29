/**
 * Onboarding for "Set the Rules" (voice-l6-rules), Module 8 lesson 6, batch
 * 8.5: a DEVELOPER-ONLY simulation preview. Five story slides (the lesson
 * rule: problem, idea, today's job, twist, mission), from the plan's three
 * (step-by-step.md, M8 L6): the buddy keeps answering before the classmate
 * can think; you design how it tutors; how do we make it help without taking
 * over?
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l6-takeover.jpg",
    caption: "The buddy keeps answering before the classmate can think.",
    sub: "It takes over.",
    narration: "The buddy is helpful, maybe too helpful. It keeps answering before the classmate has a chance to think.",
    emoji: "💬",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l6-design.jpg",
    caption: "You design how it tutors.",
    sub: "A rule card.",
    narration: "So you design how it tutors, with a rule card: rules it is told to follow.",
    emoji: "📏",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l6-test.jpg",
    caption: "Write the rules, then test them in real chats.",
    sub: "The chat is the evidence.",
    narration: "Today you write the rules, then test them in real chats, to see what the buddy really does.",
    emoji: "🧪",
    bg: "linear-gradient(180deg, #0f1f2e 0%, #1e3a4a 60%, #2c5364 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l6-pull.jpg",
    caption: "But two rules can pull in different directions.",
    sub: "And a rule is not a promise.",
    narration: "But watch out. Two rules can pull in different directions, and a rule on a card is not a promise.",
    emoji: "🪢",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l6-question.jpg",
    caption: "How do we make the buddy help without taking over?",
    narration: "How do we make the buddy help without taking over? Today you find out.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⏸️", label: "One question, then wait" },
  { icon: "📏", label: "My rule card" },
  { icon: "🪢", label: "Fix rules that clash" },
  { icon: "🧪", label: "Test it in a real chat" },
];
