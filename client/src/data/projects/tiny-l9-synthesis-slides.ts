/**
 * Onboarding storyboard for "The Last Stretch" (Lesson 9, synthesis).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l9-synthesis.json): first light
 * breaks and home is in sight across the town rooftops. The last path crosses a
 * rooftop gap, climbs chimney stacks and sneaks past a sleepy owl, and every
 * part needs powers working together. This time the child CHOOSES which tools
 * to use, all on their own. Reuses the dawn-rooftop story art (tiny/l9/*.jpg).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L9_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l9/hook.jpg",
    caption: "First light, home in sight 🌅",
    narration:
      "The sky turns pink. Across the rooftops of the sleeping town, Tiny can finally SEE home, one last stretch away.",
    emoji: "🌅",
    bg: "linear-gradient(180deg, #241a2e 0%, #4a3050 50%, #e8956a 120%)",
  },
  {
    image: "/tiny/l9/obstacles.jpg",
    caption: "A gap and a watchful owl",
    narration:
      "But the last path is tricky: a gap between roofs to cross, an owl watching close by, and tall chimney stacks to climb.",
    emoji: "🌉",
    bg: "linear-gradient(180deg, #1a2438 0%, #2c4058 50%, #3a6070 110%)",
  },
  {
    image: "/tiny/l9/create.jpg",
    caption: "Powers working together",
    narration:
      "Every part needs more than one power at once: loop and count, sneak and climb. This is the real test.",
    emoji: "⭐",
    bg: "linear-gradient(180deg, #1e2440 0%, #384060 50%, #5a5a80 110%)",
  },
  {
    image: "/tiny/l9/choose.jpg",
    caption: "You choose the tools 🧠",
    narration:
      "Fewer hints now. YOU look at each part and pick the right blocks. You are the coder! A hint is there if you get stuck.",
    emoji: "🧠",
    bg: "linear-gradient(180deg, #222848 0%, #414a70 50%, #6a5a90 110%)",
  },
  {
    image: "/tiny/l9/almost.jpg",
    caption: "One last stretch, then home!",
    narration:
      "Cross the gap, sneak past the owl, climb the stacks. Put all your powers together and finish the last stretch. Let's go!",
    emoji: "🏡",
    bg: "linear-gradient(180deg, #262c4a 0%, #4a4a78 45%, #f5c07a 135%)",
  },
];

/** "What you'll learn" chips — the powers L9 mixes (mirrors the tracked concepts). */
export const TINY_L9_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "⭐", label: "Put it together" },
  { icon: "🔁", label: "Loops" },
  { icon: "🍞", label: "Count" },
  { icon: "🦉", label: "Sneak" },
];
