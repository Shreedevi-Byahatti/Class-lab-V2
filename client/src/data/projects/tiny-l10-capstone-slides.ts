/**
 * Onboarding storyboard for "Home at Last" (Lesson 10, capstone / draw with code).
 * Mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it; only the content differs.
 *
 * Narration mirrors the lesson beats (tiny-l10-capstone.json): sunrise, and
 * Tiny and Pib reach the warm mouse-hole home at last. The final adventure is
 * to DECORATE home with code, drawing a "welcome home" picture with loops, and
 * make a creation to keep and share.
 *
 * Images: drop the 5 frames into `client/public/tiny/l10/slide-1.png … slide-5.png`.
 * Until they land, the overlay falls back to the emoji + gradient on each slide.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TINY_L10_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/l10/slide-1.png",
    caption: "Home at last! 🏠",
    narration:
      "The sun comes up, and there it is: the warm little mouse-hole home. Tiny and Pib made it all the way across the giant world!",
    emoji: "🏠",
    bg: "linear-gradient(180deg, #2a1e1a 0%, #5a3a2a 50%, #f0b46a 120%)",
  },
  {
    image: "/tiny/l10/slide-2.png",
    caption: "Home looks a bit plain 🚪",
    narration:
      "Back at the little round door at last! But home looks a bit plain. Before they go in, Tiny wants to make it special for Pib.",
    emoji: "🚪",
    bg: "linear-gradient(180deg, #2c221c 0%, #55402e 50%, #d99a56 115%)",
  },
  {
    image: "/tiny/l10/slide-3.png",
    caption: "Draw with code! 🎨",
    narration:
      "Tiny's tail glows like a pen. Wherever it moves, it draws a line of light. Time to draw a welcome-home picture with code!",
    emoji: "🎨",
    bg: "linear-gradient(180deg, #241c2c 0%, #443454 50%, #9b6dd8 115%)",
  },
  {
    image: "/tiny/l10/slide-4.png",
    caption: "Loop your pen 🔁",
    narration:
      "Loop the pen to draw a flower, a sun, a firework of light. Every power you learned comes together in one picture.",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #201f34 0%, #3a3a5e 50%, #6a5ab0 115%)",
  },
  {
    image: "/tiny/l10/slide-5.png",
    caption: "You are a coder! 🏆",
    narration:
      "Make your very own welcome-home creation and keep it in your portfolio, a picture you can share. You did it, coder. Let's finish!",
    emoji: "🏆",
    bg: "linear-gradient(180deg, #26243c 0%, #46406e 45%, #f5c451 135%)",
  },
];

/** "What you'll learn" chips, mirror Lesson 10's tracked concepts. */
export const TINY_L10_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎨", label: "Draw with code" },
  { icon: "🔁", label: "Loops" },
  { icon: "🏆", label: "Capstone" },
  { icon: "📬", label: "Share it" },
];
