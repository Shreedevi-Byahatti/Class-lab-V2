/**
 * Onboarding storyboard for "Robo & the Lost Friends" (`robo-lost-friends`),
 * the youngest-learner (Kindergarten & Grade 1) Robo variant. Same shape as
 * ROBO_SLIDES so the shared onboarding overlay renders it; only content differs.
 *
 * This is a teacher-narrated trailer. The first four slides intentionally omit
 * `image`, so the overlay renders each as its emoji over a twilight gradient
 * (the documented art-less mode). Real storyboard frames are a clean fast-follow
 * — add an `image` path per slide once generated. The finale slide already uses
 * the generated party scene (`/robo/world/party.png`).
 *
 * Story: five little glow-friends drifted off across the twilight meadow. The
 * child taps to walk Robo to each one and bring them home, then throws a glow
 * party. Warm, tiny, tap-only — no reading required, the teacher reads aloud.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const ROBO_LOST_FRIENDS_SLIDES: RoboSlide[] = [
  {
    caption: "Meet Robo, in the twilight meadow.",
    narration:
      "This is Robo. Tonight the meadow is soft and blue, and the first stars are coming out. Robo loves this quiet time.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #0b1030 0%, #151d38 45%, #2a3566 100%)",
  },
  {
    caption: "Robo's little friends drifted away!",
    narration:
      "But Robo's five little glow-friends floated off across the meadow — a star, a firefly, a moon, a cloud, and a zooming comet. They're lost in the dark!",
    emoji: "⭐",
    bg: "linear-gradient(180deg, #0a0a2e 0%, #1e2748 40%, #6d5acc 100%)",
  },
  {
    caption: "You tell Robo where to go.",
    narration:
      "Robo needs YOU. Tap the arrow buttons to build a little plan — a step for each way to move. Then press the big green GO and watch Robo follow it!",
    emoji: "⬆️",
    bg: "linear-gradient(180deg, #16143a 0%, #26305a 50%, #4a3f8c 100%)",
  },
  {
    caption: "If Robo bonks, just fix it!",
    narration:
      "Sometimes a plan goes the wrong way and Robo bumps a crystal. That's okay! You tap 'Oops' to take a step back, fix it, and try again. That's what coders do.",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #101a2e 0%, #1e2748 40%, #2f6f5a 110%)",
  },
  {
    image: "/robo/world/party.png",
    caption: "Bring everyone home for a glow party!",
    narration:
      "Rescue all five friends, one by one, and the whole meadow lights up for a glow party. You're the coder — ready? Let's help Robo!",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #1a1140 0%, #3a2a6e 45%, #ffc23c 130%)",
  },
];

/** "What you'll learn" chips for the intro card. Mirror the lesson's tracked
 *  concepts (events, sequencing, debugging, loops) so the "Concepts" count and
 *  each chip line up with a real registered concept. */
export const ROBO_LOST_FRIENDS_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "▶️", label: "Press GO" },
  { icon: "🔢", label: "In order" },
  { icon: "🔧", label: "Fix it" },
  { icon: "🔁", label: "Repeat" },
];
