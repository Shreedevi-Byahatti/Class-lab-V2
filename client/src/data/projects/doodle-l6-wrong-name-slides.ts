/**
 * Onboarding storyboard for "Can an Example Mislead It?" (doodle-l6-wrong-name), Teach the Machine Lesson 6, Grades 1–2.
 * Last time we taught it the kind it was missing; now a triangle wears a circle sticker, and we find out which drawings a
 * wrong name changes. Captions set the scene and the question; they never state an AI result. No narrator: the live
 * teacher reads them.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L6_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l6/recall.jpg",
    caption: "Last time, we taught it the kind it was missing.",
    narration: "Same drawings. Only its examples changed.",
    emoji: "📚",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l6/wrong-sticker.jpg",
    caption: "Look! This triangle has a circle sticker.",
    narration: "Its name says Circle.",
    emoji: "🏷️",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l6/mislead.jpg",
    caption: "Can one wrong example mislead our picture AI?",
    narration: "Mislead means lead the wrong way.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #2a1436 0%, #6b2a6b 55%, #c75ca7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l6/find-out.jpg",
    caption: "Let's find out which drawings it changes.",
    narration: "We predict first. Then we run them.",
    emoji: "🔍",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "〰️", label: "Wobbly Is OK" },
  { icon: "🏷️", label: "Find the Wrong Name" },
  { icon: "🎯", label: "Fools Only Some Drawings" },
];
