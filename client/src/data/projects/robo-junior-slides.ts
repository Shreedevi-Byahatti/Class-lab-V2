/**
 * Intro trailer for `robo-junior` ("Robo's Play Day") — a short, 3-slide
 * storyboard for the youngest tier (K/G1). Purpose-built and SEPARATE from
 * robo-big-day-out's slides (which are a 6-panel crash/rescue arc with a
 * Decisions/AI/Shipping chip set that this lesson never teaches).
 *
 * Slide art reuses the lesson's own teaching PNGs, so the trailer needs no
 * extra renders; until those land, the overlay falls back to a gradient + emoji.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const ROBO_JUNIOR_SLIDES: RoboSlide[] = [
  {
    image: "/robo/junior/teach/power-hook.webp",
    caption: "This is Robo.",
    sub: "A cheerful little robot on a sunny planet.",
    narration: "Meet Robo! A cheerful little robot who lives on a bright, sunny planet far across the stars.",
    emoji: "🤖",
    bg: "linear-gradient(180deg,#9fdcff 0%,#cdeeff 46%,#8fce4e 46%,#6fb63a 100%)",
  },
  {
    image: "/robo/junior/teach/roll-hook.webp",
    caption: "It's Play Day!",
    sub: "Two suns are up — time to roll around and play.",
    narration: "The two suns are up, so it's PLAY DAY! Time to roll around the planet, meet friends, and have fun.",
    emoji: "☀️",
    bg: "linear-gradient(180deg,#ffe9a6 0%,#ffd36b 40%,#8fce4e 46%,#6fb63a 100%)",
  },
  {
    image: "/robo/junior/teach/power-your-turn.webp",
    caption: "You write Robo's plan!",
    sub: "Tap the arrows, then press GO. Ready?",
    narration: "You're the coder! Tap the arrows to build Robo's plan, then press the big green GO. Let's play!",
    emoji: "👉",
    bg: "linear-gradient(180deg,#c8ecff 0%,#eafaff 46%,#8fce4e 46%,#6fb63a 100%)",
  },
];

// The THREE concepts this lesson actually teaches — no Decisions/AI/Shipping.
export const ROBO_JUNIOR_CONCEPT_CHIPS = [
  { icon: "⚡", label: "Events" },
  { icon: "📋", label: "Order" },
  { icon: "🔁", label: "Loops" },
];
