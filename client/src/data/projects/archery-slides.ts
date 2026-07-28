/**
 * Onboarding storyboard for "Hawkeye: The Origin" (archery-game).
 *
 * Illustrated painterly deck (fal-generated, ref-chained off the Cole hero sheet)
 * telling the runaway -> Comet Carnival -> Coach Vega -> marksman hook, then the
 * five concepts as image chips. Art lives in client/public/demo/archery/onb-*.png
 * (+ webp twins); concept-chip icons are /demo/archery/chip-*.png. Emoji-free by
 * design (RoboSlide.emoji is only a 404 fallback and stays empty).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const ARCHERY_SLIDES: RoboSlide[] = [
  {
    image: "/demo/archery/onb-1-runaway.png",
    caption: "Meet **Cole**, a runaway with sharp eyes",
    sub: "A grey hoodie, a backpack, and the glow of a carnival on the horizon.",
    narration:
      "This is Cole. A kid with nothing but sharp eyes, who runs off and follows the glow of a traveling carnival.",
    emoji: "",
    bg: "linear-gradient(180deg, #22263f 0%, #6b5b7a 55%, #e8a86b 100%)",
  },
  {
    image: "/demo/archery/onb-2-lights.png",
    caption: "Welcome to the **Comet Carnival**",
    sub: "Big top, string lights, a shooting gallery. A whole new world.",
    narration:
      "He arrives wide-eyed at the Comet Carnival. Lights, music, and one act he cannot look away from.",
    emoji: "",
    bg: "linear-gradient(180deg, #2f2a55 0%, #c85a54 50%, #f2b46b 100%)",
  },
  {
    image: "/demo/archery/onb-3-the-act.png",
    caption: "The **archery act**",
    sub: "Coach Vega never misses. The crowd gasps at every arrow.",
    narration:
      "Coach Vega hits every ring. The crowd gasps. And Cole watches every single arrow fly.",
    emoji: "",
    bg: "linear-gradient(180deg, #1b1e4b 0%, #7a3b6a 55%, #ffc46b 100%)",
  },
  {
    image: "/demo/archery/onb-4-the-coach.png",
    caption: "You have got the **eye**, kid",
    sub: "Coach Vega hands Cole his first bow. Watch closely.",
    narration:
      "Coach Vega kneels down and hands Cole his first bow. You have got the eye, he says. Stick around, and I will teach you.",
    emoji: "",
    bg: "linear-gradient(180deg, #262a45 0%, #8a5a2b 60%, #ffd88a 100%)",
  },
  {
    image: "/demo/archery/onb-5-become.png",
    caption: "Become the **marksman**",
    sub: "Five marksman skills that are five real coding powers.",
    narration:
      "Aim, score, timing, reading the target, and the signature trick. Five skills that are five real coding powers. Let's pick up the bow.",
    emoji: "",
    bg: "linear-gradient(180deg, #bfe1f6 0%, #ffd43b 60%, #00a852 100%)",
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
