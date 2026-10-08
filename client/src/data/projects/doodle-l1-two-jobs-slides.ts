/**
 * Onboarding storyboard for "Meet the Guessing Machine" (doodle-l1-two-jobs),
 * Teach the Machine lesson 1, Grades 1–2. Mirrors the RoboSlide shape so the
 * shared overlay renders it. Slide art at /tiny/doodle/ (scripts/generate-doodle-art.ts); a missing
 * file falls back to the gradient + emoji placeholder.
 *
 * No AI vocabulary. The mentor is named through ONE constant (lib/doodleWorld).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";
import { MENTOR_NAME } from "@/lib/doodleWorld";

export const DOODLE_L1_SLIDES: RoboSlide[] = [
  // Redesign Part B, Lesson 1 opening: three slides, Concy speaking.
  {
    image: "/tiny/doodle/beats/l1-the-invitation.jpg",
    caption: "The Doodle Expo is coming!",
    narration: `Hi, maker! I'm ${MENTOR_NAME}. Will you help me get my stand ready?`,
    emoji: "🎪",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/beats/l1-meet-the-picture-learner.jpg",
    caption: "My AI learns from pictures.",
    narration: "Nobody wrote it steps. It looked at pictures.",
    emoji: "🖼️",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l1-4.jpg",
    caption: "It guesses. You check.",
    narration: "Sometimes it is wrong. Will you be my checker?",
    emoji: "👀",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Into the studio 🎨",
  },
];

export const DOODLE_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🖼️", label: "Learns From Pictures" },
  { icon: "👀", label: "Guess, Then Check" },
];
