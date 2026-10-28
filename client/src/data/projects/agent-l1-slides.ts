/**
 * Onboarding for M7 L1 "Ask It Anything" (Grades 6-8, Quiz Master).
 *
 * Five story scenes, like the live Blip/G7/G8 onboardings (4-5 is the rule,
 * LESSON-RULES §11): the problem, the idea, today's job, the twist, the mission.
 * US-focused (rule book §5.4): Ms. Carter is an American middle-school teacher.
 * Painted art only, no mascot, no legible text in art.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const AGENT_L1_SLIDES: RoboSlide[] = [
  {
    image: "/demo/qm/m7-l1-o1.webp",
    caption: "Every Thursday, Ms. Carter writes Friday's quiz by hand.",
    sub: "It takes her the whole evening.",
    narration: "Every Thursday, Ms. Carter writes Friday's quiz by hand. It takes her the whole evening.",
    emoji: "",
    bg: "linear-gradient(180deg, #1b1626 0%, #2a2238 100%)",
    cta: "Next →",
  },
  {
    image: "/demo/qm/m7-l1-o3.webp",
    caption: "She wonders: could an AI write the questions?",
    sub: "It would give her the evening back.",
    narration: "This week she puts her pen down and wonders: could an AI write the questions? It would give her the evening back.",
    emoji: "",
    bg: "linear-gradient(180deg, #1d1724 0%, #33263a 100%)",
    cta: "Next →",
  },
  {
    image: "/demo/qm/m7-l1-o2.webp",
    caption: "Today your own code talks to an AI.",
    sub: "Build Quiz Master, an AI helper for Ms. Carter's Friday quiz.",
    narration: "You've written your own code for a long time. Today your own code talks to an AI. Over ten classes you'll build Quiz Master, an AI helper for Ms. Carter's Friday quiz.",
    emoji: "",
    bg: "linear-gradient(180deg, #121b26 0%, #1f2b3a 100%)",
    cta: "Next →",
  },
  {
    image: "/demo/qm/m7-l1-o4.webp",
    caption: "But an AI can sound sure and still be wrong.",
    sub: "It never warns you.",
    narration: "Here is the catch. An AI can sound completely sure and still be wrong. It never warns you when it is.",
    emoji: "",
    bg: "linear-gradient(180deg, #141a24 0%, #2a2a33 100%)",
    cta: "So what do I do? →",
  },
  {
    image: "/demo/qm/m7-l1-o5.webp",
    caption: "Ask it. Ask again. Then check it against the book.",
    sub: "Can you trust what it says?",
    narration: "Today you ask it, ask it again, and then check what it says against your science chapter. By the end you'll know if you can trust it.",
    emoji: "",
    bg: "linear-gradient(180deg, #121b26 0%, #233246 100%)",
  },
];

export const AGENT_L1_CHIPS: OnboardingChip[] = [
  { icon: "💬", label: "A prompt" },
  { icon: "🔁", label: "Same prompt, new reply" },
  { icon: "📖", label: "Check it against the book" },
];
