/**
 * Per-project onboarding registry. Maps a projectId to the data the shared
 * onboarding overlay needs (slides + chips + lesson-specific labels). Adding a
 * lesson's onboarding is now just a registry entry — no overlay code changes.
 */
import { ROBO_SLIDES, ROBO_CONCEPT_CHIPS, type RoboSlide } from "./robo-big-day-out-slides";
import { TINY_SLIDES, TINY_CONCEPT_CHIPS } from "./tiny-l1-signal-slides";
import { TINY_L2_SLIDES, TINY_L2_CONCEPT_CHIPS } from "./tiny-l2-kitchen-slides";
import { TINY_L3_SLIDES, TINY_L3_CONCEPT_CHIPS } from "./tiny-l3-loops-slides";
import { TINY_L4_SLIDES, TINY_L4_CONCEPT_CHIPS } from "./tiny-l4-events-slides";
import { TINY_L5_SLIDES, TINY_L5_CONCEPT_CHIPS } from "./tiny-l5-conditionals-slides";
import { PIZZA_SLIDES, PIZZA_CONCEPT_CHIPS } from "./pizza-fractions-slides";
import { TRAYS_SLIDES, TRAYS_CONCEPT_CHIPS } from "./pizza-trays-slides";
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

const TINY_L3: Onboarding = {
  slides: TINY_L3_SLIDES,
  chips: TINY_L3_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Across the Living Room",
  ctaLabel: "Let's make a loop! 🐭",
};

const TINY_L4: Onboarding = {
  slides: TINY_L4_SLIDES,
  chips: TINY_L4_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Dripping Sink",
  ctaLabel: "Let's dodge the drips! 🐭",
};

const TINY_L5: Onboarding = {
  slides: TINY_L5_SLIDES,
  chips: TINY_L5_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Past the Cat",
  ctaLabel: "Let's sneak past! 🐭",
};

const PIZZA: Onboarding = {
  slides: PIZZA_SLIDES,
  chips: PIZZA_CONCEPT_CHIPS,
  titleEmoji: "🍕",
  kicker: "A warm, cheesy fraction adventure",
  storyLabel: "Nonna's Fraction Pizzeria",
  ctaLabel: "Put on the apron! 🧑‍🍳",
};

const TRAYS: Onboarding = {
  slides: TRAYS_SLIDES,
  chips: TRAYS_CONCEPT_CHIPS,
  titleEmoji: "🍕",
  kicker: "A warm, cheesy multiplication adventure",
  storyLabel: "Nonna's Pizza Trays",
  ctaLabel: "Put on the apron! 🧑‍🍳",
};

/** Returns the onboarding for a project, or null if it has none. */
export function getOnboarding(projectId: string): Onboarding | null {
  if (projectId.startsWith("robo-big-day-out")) return ROBO; // incl. the test copy
  if (projectId === "pizza-fractions") return PIZZA;
  if (projectId === "nonnas-pizza-trays") return TRAYS;
  if (projectId === "tiny-l1-signal") return TINY;
  if (projectId === "tiny-l2-kitchen") return TINY_L2;
  if (projectId === "tiny-l3-loops") return TINY_L3;
  if (projectId === "tiny-l4-events") return TINY_L4;
  if (projectId === "tiny-l5-conditionals") return TINY_L5;
  return null;
}
