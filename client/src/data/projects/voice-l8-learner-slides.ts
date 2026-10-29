/**
 * Onboarding for "The Learner Test" (voice-l8-learner), Module 8 lesson 8, the
 * capstone, batch 8.6: a DEVELOPER-ONLY simulation preview. Five story slides
 * (the lesson rule: problem, idea, today's job, twist, mission), from the plan's
 * three (step-by-step.md, M8 L8): the buddy is almost ready, so first test it
 * the way a new learner would; you plan the test, then play the learner (your
 * own test, a self-review); what did testing my buddy as a new learner show?
 * D7: single user only; nothing here claims a classmate's test.
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L8_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l8-ready.jpg",
    caption: "The buddy is almost ready.",
    sub: "One last test.",
    narration: "The crew's buddy is almost ready. There is one last test to do.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l8-hat.jpg",
    caption: "Test it the way a new learner would.",
    sub: "Put on the learner's hat.",
    narration: "Test it the way a new learner would. Put on the learner's hat, and ask what someone new would ask.",
    emoji: "🎓",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l8-plan.jpg",
    caption: "Plan the test, then play the learner.",
    sub: "Your own test: a self-review.",
    narration: "Today you plan the test, then play the learner yourself. It is your own test, a self-review.",
    emoji: "📝",
    bg: "linear-gradient(180deg, #0f1f2e 0%, #1e3a4a 60%, #2c5364 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l8-mixup.jpg",
    caption: "But a test belongs to one version of the buddy.",
    sub: "Mix them up and the report is wrong.",
    narration: "But watch out. A test belongs to one version of the buddy. Mix the versions up and the report is wrong.",
    emoji: "🔀",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l8-question.jpg",
    caption: "What did testing my buddy as a new learner show?",
    narration: "What did testing your buddy as a new learner show? Today you find out.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L8_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎓", label: "Test as a new learner" },
  { icon: "👀", label: "What I saw, not what I think" },
  { icon: "🔀", label: "Match a buddy to its test" },
  { icon: "🏁", label: "My final buddy" },
];
