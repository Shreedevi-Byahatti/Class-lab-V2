/**
 * Onboarding storyboard for "Welcome to the Doodle Studio" (doodle-l1-two-jobs),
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
  {
    image: "/tiny/doodle/l1-1.jpg",
    caption: "The Doodle Expo is coming.",
    narration: `Hello, maker. I am ${MENTOR_NAME}. People will come to try things at the Doodle Expo. What will you make?`,
    emoji: "🎪",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l1-2.jpg",
    caption: "Could a drawing make a world react?",
    narration: "You draw a circle. A bubble grows. You draw a triangle. A rocket goes up. That is the dream.",
    emoji: "✏️",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l1-3.jpg",
    caption: "Two jobs. Steps, or examples.",
    sub: "Some things follow steps. Some learn from pictures with names.",
    narration: "A character follows arrow steps. A picture learner looks at pictures with their names on. Two different jobs.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #2a1f10 0%, #7a4d1a 55%, #e0a33a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l1-4.jpg",
    caption: "It guesses. You check.",
    narration: "The picture learner gives a guess. A guess is not a fact. You look, and you check.",
    emoji: "👀",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/l1-5.jpg",
    caption: "Make it. Test it. Show it.",
    narration: "Today your studio begins. Draw your idea, and show it to a guest.",
    emoji: "🛠️",
    bg: "linear-gradient(180deg, #2b1030 0%, #7a2d6a 55%, #e07ab5 110%)",
    cta: "Into the studio 🎨",
  },
];

export const DOODLE_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🃏", label: "Steps or Examples" },
  { icon: "👀", label: "Guess, Then Check" },
];
