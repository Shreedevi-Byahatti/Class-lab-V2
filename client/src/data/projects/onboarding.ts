/**
 * Per-project onboarding registry. Maps a projectId to the data the shared
 * onboarding overlay needs (slides + chips + lesson-specific labels). Adding a
 * lesson's onboarding is now just a registry entry — no overlay code changes.
 */
import { ROBO_SLIDES, ROBO_CONCEPT_CHIPS, type RoboSlide } from "./robo-big-day-out-slides";
import { TINY_SLIDES, TINY_CONCEPT_CHIPS } from "./tiny-l1-signal-slides";
import { TINY_L2_SLIDES, TINY_L2_CONCEPT_CHIPS } from "./tiny-l2-kitchen-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export type Onboarding = {
  slides: RoboSlide[];
  chips: OnboardingChip[];
  titleEmoji: string;
  kicker: string;
  storyLabel: string;
  ctaLabel: string;
};

const ROBO: Onboarding = {
  slides: ROBO_SLIDES,
  chips: ROBO_CONCEPT_CHIPS,
  titleEmoji: "🚀",
  kicker: "New Project",
  storyLabel: "Robo's Story",
  ctaLabel: "Let's go save Robo! 🚀",
};

const TINY: Onboarding = {
  slides: TINY_SLIDES,
  chips: TINY_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Tiny's Story",
  ctaLabel: "Let's help Tiny! 🐭",
};

const TINY_L2: Onboarding = {
  slides: TINY_L2_SLIDES,
  chips: TINY_L2_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Kitchen Floor",
  ctaLabel: "Let's make a plan! 🐭",
};

/** Returns the onboarding for a project, or null if it has none. */
export function getOnboarding(projectId: string): Onboarding | null {
  if (projectId.startsWith("robo-big-day-out")) return ROBO; // incl. the test copy
  if (projectId === "tiny-l1-signal") return TINY;
  if (projectId === "tiny-l2-kitchen") return TINY_L2;
  return null;
}
