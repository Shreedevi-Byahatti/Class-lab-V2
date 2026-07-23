/**
 * Onboarding storyboard for "World Cup Shootout" (G3-5, variables → loops →
 * events → conditionals). Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the
 * shared onboarding overlay renders it; only the content differs.
 *
 * Narration mirrors the real lesson arc (world-cup-penalties.json): the child's
 * ROAD to a World Cup shootout, taken entirely in CODE — first an empty net,
 * then keepers, climbing keepers, the Rivals, keepers who jump for a corner as
 * the whistle blows, Mira the mind-reader, designing a champion shirt, and the
 * final with five lives — until the board freezes 5–4 and the gold cup is yours.
 *
 * Images: the lesson's own bespoke teach-beat art — the onboarding is the
 * trailer, so reusing the arc's key frames here is intentional.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const WORLDCUP_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/football/the-final.png",
    caption: "Your road to the World Cup! ⚽",
    narration: "You take every kick, and you win it with code.",
    emoji: "⚽",
    bg: "linear-gradient(180deg, #0d1330 0%, #1c2a55 55%, #1f5e33 110%)",
  },
  {
    image: "/tiny/football/first-goal.png",
    caption: "Score your very first goal! 🥅",
    narration: "The net is wide open. Send the ball in!",
    emoji: "💪",
    bg: "linear-gradient(180deg, #12203f 0%, #1e4d2f 60%, #2c7a31 110%)",
  },
  {
    image: "/tiny/football/mind-reader.png",
    caption: "The keeper reads your mind 🧤",
    narration: "She jumps to guess your side. Aim the other way!",
    emoji: "🧤",
    bg: "linear-gradient(180deg, #101838 0%, #143c3a 55%, #0f5e4a 110%)",
  },
  {
    image: "/tiny/football/the-decider.png",
    caption: "The final: five kicks to win 🔥",
    narration: "Five chances, five lives. Beat her to lift the cup.",
    emoji: "🔥",
    bg: "linear-gradient(180deg, #0a0f26 0%, #241a3f 55%, #14532d 110%)",
  },
  {
    image: "/tiny/football/gold-trophy.png",
    caption: "Lift the World Cup! 🏆",
    narration: "The whole stadium is cheering. Champions!",
    emoji: "🏆",
    bg: "linear-gradient(180deg, #1a1433 0%, #4a3a12 60%, #8a6d1a 110%)",
  },
];

export const WORLDCUP_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📦", label: "Variables" },
  { icon: "🔁", label: "Loops" },
  { icon: "🔔", label: "Events" },
  { icon: "🧩", label: "If / else" },
];
