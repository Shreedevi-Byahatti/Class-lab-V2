/**
 * Onboarding storyboard for "Ravi's Shop Counter" (shop-counter, Grade-5 decimals).
 * TITLE-ONLY slides (no description line): each slide is one short caption over
 * full-bleed story art. `narration` is empty on purpose, the overlay shows
 * `sub ?? narration` under the caption, so empty = title only, auto-advance on a
 * fixed dwell (SLIDE_MS).
 *
 * Arc (the MISSION that connects every step): it's your first day helping at
 * Ravi's little shop -> every snack has a price tag written with a decimal point
 * -> the counter gets busy, so you add two prices for a total -> customers pay
 * with a note, so you hand back the change -> close up a full day at the counter.
 * The lesson reads tags, rings up totals (adding), and makes change (subtracting),
 * all by lining up the decimal point; the new helper's "lined up wrong" receipt is
 * the catch-the-mistake step inside the lesson.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const SHOP_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/shop/shop-open.jpg",
    caption: "It's your first day helping at Ravi's corner store. Welcome to the counter!",
    narration: "",
    emoji: "🛍️",
    bg: "linear-gradient(180deg, #2a1607 0%, #a5631a 50%, #f3c17a 115%)",
  },
  {
    image: "/tiny/shop/price-tags.jpg",
    caption: "First, see what a decimal really is. One grid, cut into a hundred squares.",
    narration: "",
    emoji: "🔟",
    bg: "linear-gradient(180deg, #201a33 0%, #6b4a8f 48%, #e9b04e 115%)",
  },
  {
    image: "/tiny/shop/busy-counter.jpg",
    caption: "The counter gets busy! Add two prices to ring up the total.",
    narration: "",
    emoji: "🧾",
    bg: "linear-gradient(180deg, #101f2a 0%, #2f6076 48%, #f5c26a 115%)",
  },
  {
    image: "/tiny/shop/make-change.jpg",
    caption: "Customers pay with a bill. Line up the point and hand back the change.",
    narration: "",
    emoji: "🪙",
    bg: "linear-gradient(180deg, #12241f 0%, #1f9e86 52%, #f4b52a 118%)",
  },
  {
    image: "/tiny/shop/shop-closed.jpg",
    caption: "Ready to run the counter? Let's open the store!",
    narration: "",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #201033 0%, #7c4a1e 45%, #f5a623 110%)",
  },
];

/** "What you'll learn" chips for the intro card, the lesson's taught ideas,
 *  matching outcomes.concepts and the recap journey. */
export const SHOP_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔟", label: "See on a grid" },
  { icon: "🔢", label: "Tenths & hundredths" },
  { icon: "⚖️", label: "Compare decimals" },
  { icon: "➕", label: "Add totals" },
  { icon: "➖", label: "Make change" },
];
