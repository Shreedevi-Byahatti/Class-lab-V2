/**
 * Onboarding storyboard for "Hawkeye: The Origin" (archery-game).
 *
 * Illustrated comic deck (fal-generated, ref-chained off the Cole hero sheet)
 * telling the city-kid -> neon rooftops -> veteran archer Vega -> masked marksman
 * hook, then the five concepts as image chips. Art in client/public/demo/archery/onb-*.png
 * (+ webp twins); concept-chip icons are /demo/archery/chip-*.png. Emoji-free by
 * design (RoboSlide.emoji is only a 404 fallback and stays empty).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const ARCHERY_SLIDES: RoboSlide[] = [
  {
    image: "/demo/archery/onb-1-runaway.png",
    caption: "Meet **Cole**, a city kid with sharp eyes",
    sub: "A grey hoodie, a backpack, and his eyes fixed on the rooftops high above.",
    narration:
      "This is Cole. An ordinary city kid with nothing but sharp eyes, who dreams of the rooftops where a masked archer never misses.",
    emoji: "",
    bg: "linear-gradient(180deg, #14142a 0%, #3a2a5a 55%, #e8703a 100%)",
  },
  {
    image: "/demo/archery/onb-2-lights.png",
    caption: "The **rooftop hero**",
    sub: "High above the neon streets, a masked archer lands a perfect shot.",
    narration:
      "High above the neon city, a masked archer hero lands the perfect shot. And Cole cannot look away.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #4a2a6a 50%, #e0457a 100%)",
  },
  {
    image: "/demo/archery/onb-3-the-act.png",
    caption: "The **veteran** archer",
    sub: "Vega hits every ring. The city has never seen shooting like it.",
    narration:
      "The veteran archer, Vega, hits every ring against the skyline. Cole watches every glowing arrow fly.",
    emoji: "",
    bg: "linear-gradient(180deg, #101335 0%, #5a2a6a 55%, #ffb04b 100%)",
  },
  {
    image: "/demo/archery/onb-4-the-coach.png",
    caption: "You have got the **eye**, kid",
    sub: "Vega hands Cole his first bow on the rooftop. Watch closely.",
    narration:
      "Vega hands Cole his first bow up on the rooftop. You have got the eye, he says. Meet me here, and I will train you.",
    emoji: "",
    bg: "linear-gradient(180deg, #1a1636 0%, #6a3a4a 60%, #ffd06b 100%)",
  },
  {
    image: "/demo/archery/onb-5-become.png",
    caption: "Become the **marksman**",
    sub: "Five marksman skills that are five real coding powers.",
    narration:
      "Aim, score, timing, reading the target, and the signature shot. Five skills that are five real coding powers. Let's get on the roof.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #e0457a 55%, #ffb04b 100%)",
  },
];

/** Concept chips (image icons, no emoji) — mirror archery-game.json outcomes.concepts. */
export const ARCHERY_CHIPS = [
  { icon: "/demo/archery/chip-aim.webp", label: "Coordinates" },
  { icon: "/demo/archery/chip-score.webp", label: "Variables" },
  { icon: "/demo/archery/chip-events.webp", label: "Events" },
  { icon: "/demo/archery/chip-read.webp", label: "If / Else" },
  { icon: "/demo/archery/chip-call.webp", label: "Broadcasts" },
];
