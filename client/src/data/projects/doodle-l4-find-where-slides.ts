/**
 * Onboarding storyboard for "Can I Find Where It Goes Wrong?" (doodle-l4-find-where), Teach the
 * Machine Lesson 4, Grades 1–2. The Doodle Expo thread: the Expo is close; before visitors try our
 * picture AIs, we try to trick them ourselves, as detectives. Captions set the scene and the goal;
 * they never state an AI result. No narrator: the live teacher reads them.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const DOODLE_M8L4_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/doodle/m8l4/expo-close.jpg",
    caption: "The Expo is very close now!",
    narration: "Soon visitors will try our picture AIs.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #2a1436 0%, #6b2a6b 55%, #c75ca7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l4/puzzled.jpg",
    caption: "Can a drawing trick our picture AI?",
    narration: "We want to know before the visitors come.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l4/our-plan.jpg",
    caption: "We have a plan.",
    narration: "We try to trick it ourselves first!",
    emoji: "🤫",
    bg: "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/doodle/m8l4/detective-look.jpg",
    caption: "Today we are AI detectives.",
    narration: "When it goes wrong, we find out why.",
    emoji: "🕵️",
    bg: "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
    cta: "Let’s begin →",
  },
];

export const DOODLE_M8L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🖼️", label: "The Kinds It Was Shown" },
  { icon: "📦", label: "Its Picture Box" },
  { icon: "🕵️", label: "Fooled Is Not Broken" },
];
