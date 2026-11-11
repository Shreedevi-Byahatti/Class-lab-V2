/**
 * Onboarding storyboard for "Can I Make It Better?" (doodle-l5-make-better), Teach the Machine
 * Lesson 5, Grades 1–2. The Doodle Expo thread: last time a drawing fooled our picture AI; before
 * the Expo we try to help it, and check honestly what really changed. Captions set the scene and
 * the goal; they never state an AI result. No narrator: the live teacher reads them.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l5/recall.jpg",
    caption: "Last time, we found drawings that fooled it.",
    narration: "We kept them, for today.",
    emoji: "🕵️",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l5/help-it.jpg",
    caption: "Can we help our picture AI?",
    narration: "The Expo is coming. Let’s try.",
    emoji: "🤝",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l5/teach-new.jpg",
    caption: "We can teach it something new.",
    narration: "A new example, with its right name.",
    emoji: "✏️",
    bg: "linear-gradient(180deg, #2a1436 0%, #6b2a6b 55%, #c75ca7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l5/really-better.jpg",
    caption: "But will it really get better?",
    narration: "We test to find out.",
    emoji: "🔍",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "➕", label: "The Missing Kind" },
  { icon: "🔁", label: "Same Drawings, Before and After" },
  { icon: "⚖️", label: "Changed Is Not Always Better" },
];
