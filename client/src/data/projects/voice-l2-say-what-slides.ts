/**
 * Onboarding for "Say What You Need" (voice-l2-say-what), Module 8 lesson 2,
 * batch 8.3: a DEVELOPER-ONLY simulation preview. The plan's three slides
 * (step-by-step.md, M8 L2): two classmates both ask for "help" but need
 * different things; you make the request clear; the mission question.
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 *   voice-l2-two-classmates  two different classmates (NOT the crew) at the
 *                            buddy station, each holding the same kind of
 *                            blank speech card; one looks lost, one bored.
 *   voice-l2-make-clear      Juno writes on a card with three colored
 *                            empty boxes (no writing), Hatch and the Voice
 *                            machine beside her.
 *   voice-l2-question        the crew around the Voice machine, one big
 *                            blank speech card held up, wondering.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l2-two-classmates.jpg",
    caption: "Two classmates both ask for help.",
    sub: "But they need different things.",
    narration: "Two classmates come to the buddy station. Both say: help with plants. One has never seen a root. The other just needs one hint. The same words cannot help them both.",
    emoji: "🙋",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l2-foggy.jpg",
    caption: "A buddy only knows what you tell it.",
    sub: "Foggy words get foggy help.",
    narration: "A buddy cannot read minds. It only knows what the request tells it. Foggy words get foggy help. Clear words get clear help.",
    emoji: "🌫️",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l2-make-clear.jpg",
    caption: "You make the request clear.",
    sub: "Who it is for, the topic, and what to do.",
    narration: "Your job today is to make a request clear enough that a buddy can follow it, then check the reply against goals you choose first.",
    emoji: "🎯",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l2-clash.jpg",
    caption: "But two asks can clash.",
    sub: "Ask one question, or ask five?",
    narration: "But watch out. A request can ask for two things that cannot both happen, like one question and five questions at once. Then the buddy has to guess.",
    emoji: "💥",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l2-question.jpg",
    caption: "What makes a request useful?",
    narration: "Today you find out what makes a request useful for a particular learner, and you sharpen your own buddy's task.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🧩", label: "Learner, topic, action" },
  { icon: "✅", label: "Checks before reading" },
  { icon: "🪢", label: "Fix asks that clash" },
  { icon: "🔪", label: "Sharpen my buddy" },
];
