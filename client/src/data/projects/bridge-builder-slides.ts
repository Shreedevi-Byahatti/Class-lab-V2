/**
 * Onboarding storyboard for "Bridge-Builder" (bridge-builder, Grade-4 fractions).
 * TITLE-ONLY slides (no description line): each slide is one short caption over
 * full-bleed story art. `narration` is empty on purpose — the overlay shows
 * `sub ?? narration` under the caption, so empty = title only, auto-advance on a
 * fixed dwell (SLIDE_MS).
 *
 * Arc (the MISSION that connects every step): a storm broke the town's bridge and
 * cut them off across the gorge -> you're the new Bridge Crew, your helper checks
 * every plank -> the planks come cut to FRACTION lengths -> span each gap with the
 * right planks -> reconnect the town before nightfall. The lesson then cuts,
 * matches (equivalence) and spans (adding like fractions) gap by gap; the rival's
 * "fell short" bridge is the catch-the-mistake step inside the lesson.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BRIDGE_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/bridge/storm-broke.jpg",
    caption: "A storm broke the town's bridge. Now they're cut off across the gorge!",
    narration: "",
    emoji: "⛈️",
    bg: "linear-gradient(180deg, #10203a 0%, #33506f 48%, #f3a24a 112%)",
  },
  {
    image: "/tiny/bridge/meet-crew.jpg",
    caption: "You're the new Bridge Crew! Your helper checks every plank.",
    narration: "",
    emoji: "👷",
    bg: "linear-gradient(180deg, #2a1607 0%, #7c4a1e 50%, #f3c17a 115%)",
  },
  {
    image: "/tiny/bridge/plank-fractions.jpg",
    caption: "The planks come cut to fraction lengths. Cut them, match them, lay them.",
    narration: "",
    emoji: "🪵",
    bg: "linear-gradient(180deg, #2a1a07 0%, #a5631a 50%, #e9a94e 115%)",
  },
  {
    image: "/tiny/bridge/span-reach.jpg",
    caption: "Every gap is a different size. Use the right fractions to reach across!",
    narration: "",
    emoji: "🌉",
    bg: "linear-gradient(180deg, #10241f 0%, #2f6076 46%, #f5c26a 115%)",
  },
  {
    image: "/tiny/bridge/mission-sunset.jpg",
    caption: "Join the town back before dark. Ready, crew? Let's build!",
    narration: "",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #201033 0%, #7c4a1e 45%, #f5a623 110%)",
  },
];

/** "What you'll learn" chips for the intro card — the lesson's five taught ideas,
 *  matching outcomes.concepts and the recap journey. */
export const BRIDGE_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🪚", label: "Equal parts" },
  { icon: "🟰", label: "Equivalent fractions" },
  { icon: "📏", label: "Compare fractional lengths" },
  { icon: "➕", label: "Add fractions" },
  { icon: "➖", label: "Subtract fractions" },
];
