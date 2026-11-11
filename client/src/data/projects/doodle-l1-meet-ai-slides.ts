/**
 * Onboarding storyboard for "What Is AI?" (doodle-l1-meet-ai), Teach the Machine
 * Lesson 1, Grades 1–2. Story pass draft 2 (docs/ai-studio/g1-2/
 * teach-the-machine-decks/STORY-OUTLINE.md): our class, the Doodle Expo, the
 * Expo's practice picture AI. Captions set the scene and the goal; they never
 * state an AI result. No narrator: the live teacher reads them. Concy is not in
 * these pictures (Concy lives in the LabChat screen).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L1_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l1/expo-poster.jpg",
    caption: "The Doodle Expo is coming!",
    narration: "A school fair for things kids make.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l1/box-arrives.jpg",
    caption: "The Expo sent us something new!",
    narration: "What is inside the box?",
    emoji: "📦",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l1/set-it-up.jpg",
    caption: "We set it up in our class.",
    narration: "It has a screen. What does it do?",
    emoji: "🔌",
    bg: "linear-gradient(180deg, #1f1a3a 0%, #4a3a7a 55%, #9a7cd8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l1/new-drawing.jpg",
    caption: "What will it say? Let’s find out!",
    narration: "Before the Expo, we find out what it is.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🖼️", label: "Learns From Examples" },
  { icon: "🔍", label: "AI Can Be Wrong" },
  { icon: "✋", label: "People Check" },
];
