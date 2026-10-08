/**
 * Onboarding storyboard for "Teach With Your Drawings" (doodle-l2-teach-it),
 * Teach the Machine lesson 2, Grades 1–2. Gradient + emoji placeholders until
 * the studio art lands.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_L2_SLIDES: RoboSlide[] = [
  // Redesign Part B, Lesson 2 opening: three slides, Concy speaking.
  {
    image: "/tiny/doodle/beats/l2-your-examples.jpg",
    caption: "Your own AI!",
    narration: "My AI only remembers MY drawings. Make your own AI! It is empty now.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-3.jpg",
    caption: "Draw. Then tell it the name.",
    narration: "A picture plus its name is a teaching card.",
    emoji: "✏️",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l2-5.jpg",
    caption: "Press Teach. Watch it wake up!",
    narration: "Last time you checked my AI. Today you teach your own!",
    emoji: "⚡",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Into the studio 🎨",
  },
];

export const DOODLE_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🃏", label: "Teaching Cards" },
  { icon: "⚡", label: "Teach Makes It Learn" },
  { icon: "👀", label: "Guess, Then Check" },
];
