/**
 * Onboarding for "Break and Repair" (voice-l7-break-repair), Module 8 lesson 7,
 * batch 8.6: a DEVELOPER-ONLY simulation preview. Five story slides (the lesson
 * rule: problem, idea, today's job, twist, mission), from the plan's three
 * (step-by-step.md, M8 L7): before anyone uses the buddy, the crew stress-tests
 * it (not fighting it); you run the tests; do our rules hold when requests
 * change?
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L7_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l7-stress.jpg",
    caption: "Before anyone uses the buddy, the crew tests it.",
    sub: "With hard requests.",
    narration: "The buddy is nearly ready. But before anyone uses it, the crew tests it with hard requests.",
    emoji: "🧪",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l7-fair.jpg",
    caption: "A hard test is fair, not a fight.",
    sub: "Harder, never harmful.",
    narration: "A hard test is not a fight with the buddy. It is a fair check of how it tutors, never anything harmful.",
    emoji: "🤝",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l6-test.jpg",
    caption: "Today you run the tests.",
    sub: "Expect first, then run.",
    narration: "Today you run the tests yourself. Write what should happen first, then run it and judge the chat.",
    emoji: "📋",
    bg: "linear-gradient(180deg, #0f1f2e 0%, #1e3a4a 60%, #2c5364 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l7-dump.jpg",
    caption: "But a missing rule can let it hand over the whole answer.",
    sub: "And a fix needs testing too.",
    narration: "But watch out. A missing rule can let the buddy hand over the whole answer. And every fix needs testing too.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l7-question.jpg",
    caption: "Do our rules hold when requests change?",
    narration: "Do our rules hold when the requests change? Today you find out.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✍️", label: "Expect first, then run" },
  { icon: "🧪", label: "Stress-test my buddy" },
  { icon: "🔧", label: "Repair one thing" },
  { icon: "🗝️", label: "A test it never saw" },
];
