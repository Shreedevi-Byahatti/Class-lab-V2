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
import { TINY_L6_SLIDES, TINY_L6_CONCEPT_CHIPS } from "./tiny-l6-variables-slides";
import { TINY_L7_SLIDES, TINY_L7_CONCEPT_CHIPS } from "./tiny-l7-nested-slides";
import { TINY_L8_SLIDES, TINY_L8_CONCEPT_CHIPS } from "./tiny-l8-combine-slides";
import { TINY_L9_SLIDES, TINY_L9_CONCEPT_CHIPS } from "./tiny-l9-synthesis-slides";
import { TINY_L10_SLIDES, TINY_L10_CONCEPT_CHIPS } from "./tiny-l10-capstone-slides";
import { PIZZA_SLIDES, PIZZA_CONCEPT_CHIPS } from "./pizza-fractions-slides";
import { TRAYS_SLIDES, TRAYS_CONCEPT_CHIPS } from "./pizza-trays-slides";
import { WORLDCUP_SLIDES, WORLDCUP_CONCEPT_CHIPS } from "./world-cup-penalties-slides";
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

const TINY_L6: Onboarding = {
  slides: TINY_L6_SLIDES,
  chips: TINY_L6_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Crumbs for the Road",
  ctaLabel: "Let's count some crumbs! 🐭",
};

const TINY_L7: Onboarding = {
  slides: TINY_L7_SLIDES,
  chips: TINY_L7_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Through the Leaves",
  ctaLabel: "Let's climb the leaves! 🐭",
};

const TINY_L8: Onboarding = {
  slides: TINY_L8_SLIDES,
  chips: TINY_L8_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Great Stairs",
  ctaLabel: "Let's combine our powers! 🐭",
};

const TINY_L9: Onboarding = {
  slides: TINY_L9_SLIDES,
  chips: TINY_L9_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Last Stretch",
  ctaLabel: "Let's finish the journey! 🐭",
};

const TINY_L10: Onboarding = {
  slides: TINY_L10_SLIDES,
  chips: TINY_L10_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "Capstone Lesson",
  storyLabel: "Home at Last",
  ctaLabel: "Let's make our creation! 🎨",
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

const WORLDCUP: Onboarding = {
  slides: WORLDCUP_SLIDES,
  chips: WORLDCUP_CONCEPT_CHIPS,
  titleEmoji: "⚽",
  kicker: "Code every kick, win the World Cup",
  storyLabel: "World Cup Shootout",
  ctaLabel: "Take the first kick! ⚽",
};

/** Returns the onboarding for a project, or null if it has none. */
export function getOnboarding(projectId: string): Onboarding | null {
  if (projectId.startsWith("robo-big-day-out")) return ROBO; // incl. the test copy
  if (projectId === "pizza-fractions") return PIZZA;
  if (projectId === "world-cup-penalties") return WORLDCUP;
  if (projectId === "nonnas-pizza-trays") return TRAYS;
  if (projectId === "tiny-l1-signal") return TINY;
  if (projectId === "tiny-l2-kitchen") return TINY_L2;
  if (projectId === "tiny-l3-loops") return TINY_L3;
  if (projectId === "tiny-l4-events") return TINY_L4;
  if (projectId === "tiny-l5-conditionals") return TINY_L5;
  if (projectId === "tiny-l6-variables") return TINY_L6;
  if (projectId === "tiny-l7-nested") return TINY_L7;
  if (projectId === "tiny-l8-combine") return TINY_L8;
  if (projectId === "tiny-l9-synthesis") return TINY_L9;
  if (projectId === "tiny-l10-capstone") return TINY_L10;
  return null;
}
