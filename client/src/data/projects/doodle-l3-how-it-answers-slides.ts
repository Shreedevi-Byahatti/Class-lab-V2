/**
 * Onboarding storyboard for "How Does It Answer?" (doodle-l3-how-it-answers), Teach the Machine
 * Lesson 3, Grades 1–2. The Doodle Expo thread: each of us has a picture AI now; before visitors
 * try it, we find out how it answers and how to test it fairly. Captions set the scene and the
 * goal; they never state an AI result. No narrator: the live teacher reads them.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L3_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l3/we-have-ours.jpg",
    caption: "We each have our own picture AI now!",
    narration: "We taught them last time.",
    emoji: "🧰",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l3/expo-soon.jpg",
    caption: "The Expo is almost here.",
    narration: "Visitors will try our picture AIs.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #2a1436 0%, #6b2a6b 55%, #c75ca7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l3/how-does-it-choose.jpg",
    caption: "How does it pick a name?",
    narration: "Let’s find out.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l3/my-old-one.jpg",
    caption: "And how do we test it fairly?",
    narration: "Today we become fair testers.",
    emoji: "🔍",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⭐", label: "Most Alike" },
  { icon: "🆕", label: "Fair Tests" },
  { icon: "🧠", label: "I Thought · It Said · I Checked" },
];
