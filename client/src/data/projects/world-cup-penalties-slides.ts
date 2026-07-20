/**
 * Onboarding storyboard for "World Cup Shootout" (G3-5, variables → events →
 * conditionals → operators). Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the
 * shared onboarding overlay renders it; only the content differs.
 *
 * Narration is drawn 1:1 from the real lesson beats (world-cup-penalties.json):
 * the World Cup is tied and YOUR CODE takes the kicks — first an empty net,
 * then keepers, climbing keepers, the Rivals, keepers who LEAP for a corner as
 * the whistle blows, Mira the mind-reader, and the final with five lives — until
 * the compare block proves the win and the gold cup is yours (plus a champion kit).
 *
 * Images: the lesson's own bespoke teach-beat art — the onboarding is the
 * trailer, so reusing the arc's key frames here is intentional.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const WORLDCUP_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/football/the-final.png",
    caption: "It's going to penalties! ⚽",
    narration:
      "The whole World Cup is tied. It all comes down to a shootout, and YOU take the kicks. But you won't kick with your foot, you'll kick with your CODE.",
    emoji: "⚽",
    bg: "linear-gradient(180deg, #0d1330 0%, #1c2a55 55%, #1f5e33 110%)",
  },
  {
    image: "/tiny/football/first-goal.png",
    caption: "Power and aim are variables 💪🎯",
    narration:
      "Every kick is two little boxes your program remembers: POWER, how hard, and AIM, which side. Set them right and the ball flies past the keeper into the net.",
    emoji: "💪",
    bg: "linear-gradient(180deg, #12203f 0%, #1e4d2f 60%, #2c7a31 110%)",
  },
  {
    image: "/tiny/football/mind-reader.png",
    caption: "The keepers get smarter 🧤✨",
    narration:
      "Then it gets tricky. The keepers LEAP for a corner the moment the whistle blows — a different one every round. Mira, the mind-reader, is the quickest of them all. Your if-else reads every leap and aims where she isn't.",
    emoji: "🧤",
    bg: "linear-gradient(180deg, #101838 0%, #143c3a 55%, #0f5e4a 110%)",
  },
  {
    image: "/tiny/football/the-decider.png",
    caption: "The FINAL, five lives 🏆",
    narration:
      "The final is ALL Mira. Five rounds, five lives, and a tie is a loss. One good rule — read her leap, decide, shoot — beats her every single time.",
    emoji: "🔥",
    bg: "linear-gradient(180deg, #0a0f26 0%, #241a3f 55%, #14532d 110%)",
  },
  {
    image: "/tiny/football/gold-trophy.png",
    caption: "Prove it, lift the cup! 🏆",
    narration:
      "And when the board says five four, your compare block PROVES the win, the gold cup goes up, and champions design their own kit. Ready? The ref is waiting.",
    emoji: "🏆",
    bg: "linear-gradient(180deg, #1a1433 0%, #4a3a12 60%, #8a6d1a 110%)",
  },
];

export const WORLDCUP_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📦", label: "Variables" },
  { icon: "🔔", label: "Events" },
  { icon: "🔁", label: "Loops" },
  { icon: "🧩", label: "If / else" },
  { icon: "▷", label: "Compare" },
];
