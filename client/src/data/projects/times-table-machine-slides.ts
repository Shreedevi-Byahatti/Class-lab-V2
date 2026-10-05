/**
 * Onboarding storyboard for "The Times-Table Machine" (times-table-machine).
 *
 * Same shape as Hawkeye's (archery-slides.ts): five illustrated story slides
 * that seed the mission, then the lesson's ideas as image chips. Anya drowning
 * in times tables -> the pile keeps growing -> you, Arjun, have an idea ->
 * blocks become real Python -> the Machine, and the six ideas that build it.
 * Art is fal-generated, ref-chained off one character sheet (see
 * docs/times-table-machine-v2.md); chip icons are /demo/ttm/chip-*.png.
 * Emoji-free by design (RoboSlide.emoji is only a 404 fallback and stays empty).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const TTM_SLIDES: RoboSlide[] = [
  {
    image: "/demo/ttm/onb-1-homework.png",
    caption: "Meet Anya",
    sub: "Every night, a whole times table. By hand.",
    narration:
      "This is Anya, your little cousin. Every night her teacher sets a whole times table to write out by hand, all ten lines. Tonight it is the sevens, and her pencil is only on line four.",
    emoji: "",
    bg: "linear-gradient(180deg, #0b0b1e 0%, #1f2a4a 55%, #2a3a55 100%)",
  },
  {
    image: "/demo/ttm/onb-2-tower.png",
    caption: "The pile keeps growing",
    sub: "The eights tomorrow. Then the nines.",
    narration:
      "Tomorrow the eights. Then the nines, then the twelves. The worksheets pile up faster than she can write, and it is already past midnight.",
    emoji: "",
    bg: "linear-gradient(180deg, #05060f 0%, #14142e 55%, #241a3a 100%)",
  },
  {
    image: "/demo/ttm/onb-3-idea.png",
    caption: "Then you have an idea",
    sub: "You are Arjun, and computers never get tired.",
    narration:
      "You are Arjun, her big cousin. You lean in the doorway with your laptop and say what every programmer says: I could make the computer do that.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #1a3a4a 55%, #2a4a5a 100%)",
  },
  {
    image: "/demo/ttm/onb-4-blocks.png",
    caption: "Blocks become real Python",
    sub: "Snap blocks together. Each one is a real line of code.",
    narration:
      "You will not type a single line. You will snap coloured blocks together, and every block you drop becomes one real line of Python, the same language real engineers use.",
    emoji: "",
    bg: "linear-gradient(180deg, #0f1030 0%, #3a2a6a 55%, #4a2a6a 100%)",
  },
  {
    image: "/demo/ttm/onb-5-machine.png",
    caption: "Build the Times-Table Machine",
    sub: "Any table, any rows, before Anya can blink.",
    narration:
      "Anya types a number, and the Machine prints the whole table before she can blink. Six real Python ideas, one working machine. Let's switch it on.",
    emoji: "",
    bg: "linear-gradient(180deg, #0b0b20 0%, #1a3a5a 55%, #0ea5a5 100%)",
  },
];

/** Concept chips (image icons, no emoji) — the six ideas the Machine is built from. */
export const TTM_CHIPS = [
  { icon: "/demo/ttm/chip-print.webp", label: "print" },
  { icon: "/demo/ttm/chip-input.webp", label: "input & variables" },
  { icon: "/demo/ttm/chip-loop.webp", label: "for loops" },
  { icon: "/demo/ttm/chip-def.webp", label: "Functions" },
  { icon: "/demo/ttm/chip-range.webp", label: "range" },
  { icon: "/demo/ttm/chip-list.webp", label: "Lists" },
];
