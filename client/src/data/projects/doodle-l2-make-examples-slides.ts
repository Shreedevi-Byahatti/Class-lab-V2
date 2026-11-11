/**
 * Onboarding storyboard for "What Do Examples Teach It?" (doodle-l2-make-examples),
 * Teach the Machine Lesson 2, Grades 1–2. Story pass draft 2 (docs/ai-studio/g1-2/
 * teach-the-machine-decks/STORY-OUTLINE.md): each of us makes our own picture AI
 * for the Doodle Expo. Captions set the scene and the goal; they never state an
 * AI result. No narrator: the live teacher reads them. Concy is not in these pictures.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l2/expo-closer.jpg",
    caption: "The Expo is getting closer!",
    narration: "Each of us will show a picture AI we made.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #2a1436 0%, #6b2a6b 55%, #c75ca7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l2/time-to-make.jpg",
    caption: "Time to make my own picture AI!",
    narration: "One for each of us.",
    emoji: "🧰",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l2/empty-ai.jpg",
    caption: "My picture AI is empty. It knows no names yet.",
    narration: "How will it learn?",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l2/we-draw-name.jpg",
    caption: "We draw. We give each one its name.",
    narration: "Today we find out what examples teach it.",
    emoji: "🖍️",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🏷️", label: "Right Names" },
  { icon: "🔍", label: "Check Every Name" },
  { icon: "▶️", label: "Press Teach" },
];
