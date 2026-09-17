/**
 * Onboarding storyboard for "Teach With Your Drawings" (doodle-l2-teach-it),
 * Teach the Machine lesson 2, Grades 1–2. Gradient + emoji placeholders until
 * the studio art lands.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/l2-1.jpg",
    caption: "Your drawings. Your machine.",
    narration: "Your picture learner needs teaching examples. You will draw every one of them yourself.",
    emoji: "🖍️",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-2.jpg",
    caption: "Big or small, a circle is a circle.",
    narration: "Some pictures are big. Some are small. Check the shape, not the size.",
    emoji: "⭕",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-3.jpg",
    caption: "A drawing and its name, together.",
    sub: "That is one teaching example.",
    narration: "A teaching example is two things stuck together. Your drawing, and the name of its group.",
    emoji: "🏷️",
    bg: "linear-gradient(180deg, #2a1f10 0%, #7a4d1a 55%, #e0a33a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-4.jpg",
    caption: "Saved is not taught yet.",
    narration: "Cards in a tray do nothing yet. Only Teach wakes the learner up.",
    emoji: "💤",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-5.jpg",
    caption: "Press Teach. Then test one new drawing.",
    narration: "Four and four, then Teach. Then one new drawing on the test pad. What will it say?",
    emoji: "🧪",
    bg: "linear-gradient(180deg, #2b1030 0%, #7a2d6a 55%, #e07ab5 110%)",
    cta: "Open the bench ✏️",
  },
];

export const DOODLE_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🏷️", label: "A Teaching Example" },
  { icon: "⚡", label: "Saving Is Not Teaching" },
  { icon: "👀", label: "Guess, Then Check" },
];
