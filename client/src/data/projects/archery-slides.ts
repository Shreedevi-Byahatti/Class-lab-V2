/**
 * Onboarding storyboard for "Hawkeye: One Night to Save the City" (archery-game).
 *
 * Illustrated comic deck (fal-generated, ref-chained off the Cole hero sheet)
 * seeding the mission: Cole (sharpest eyes in the city) -> Vega the rooftop
 * legend -> the Shadow blacks out the city -> Vega, pinned, picks Cole for one
 * night -> relight it with five coding powers. Then the five concepts as image
 * chips. Art in client/public/demo/archery/*.png (+ webp twins); concept-chip
 * icons are /demo/archery/chip-*.png. Emoji-free by design (RoboSlide.emoji is
 * only a 404 fallback and stays empty).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const ARCHERY_SLIDES: RoboSlide[] = [
  {
    image: "/demo/archery/onb-1-runaway.png",
    caption: "Meet Cole",
    sub: "An ordinary city kid with the sharpest eyes in the city.",
    narration:
      "This is Cole. No home, no team, just the sharpest eyes in the city, and they are always fixed on the rooftops high above.",
    emoji: "",
    bg: "linear-gradient(180deg, #0b0b1e 0%, #2a2a55 55%, #3a2a5a 100%)",
  },
  {
    image: "/demo/archery/onb-2-lights.png",
    caption: "Vega, the rooftop legend",
    sub: "The veteran archer who never misses a shot.",
    narration:
      "High on the rooftops is Vega, the veteran archer. He hits every ring, and the whole city is safe while he watches over it.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #3a2a6a 55%, #4a2a6a 100%)",
  },
  {
    image: "/demo/archery/p-shadow.png",
    caption: "The Shadow strikes",
    sub: "A masked saboteur is snuffing the city's lights, tower by tower.",
    narration:
      "But tonight a masked rival called the Shadow is snuffing the beacons one by one. Tower by tower, the whole city is going dark.",
    emoji: "",
    bg: "linear-gradient(180deg, #05060f 0%, #14142e 55%, #241a3a 100%)",
  },
  {
    image: "/demo/archery/onb-4-the-coach.png",
    caption: "Vega picks you",
    sub: "Pinned down, he presses his bow into your hands.",
    narration:
      "Vega is pinned across the rooftops and cannot make the shots. He has seen your eyes, so he presses his bow into your hands. Tonight the city is yours to save.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #3a2a4a 60%, #6a3a4a 100%)",
  },
  {
    image: "/demo/archery/onb-5-become.png",
    caption: "One night to save the city",
    sub: "Relight every beacon with five real coding powers.",
    narration:
      "Fire the signal-arrows, relight the city district by district, and beat the Shadow to dawn. Five coding powers, one night. Let's get on the roof.",
    emoji: "",
    bg: "linear-gradient(180deg, #0b0b20 0%, #3a2a5a 55%, #e0703a 100%)",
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
