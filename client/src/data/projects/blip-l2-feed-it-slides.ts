/**
 * Onboarding storyboard for "Feed It Examples" (blip-l2-feed-it), Module 7
 * lesson 2. Same shape as blip-l1-hatch-slides.ts so the shared overlay
 * renders it, and the same rule: the deck sets up the story and the job, the
 * lesson does the teaching.
 *
 * The one idea this deck has to land: Hatch knows nothing about rockets, robots
 * or donuts, and the pile the child builds today IS everything it will ever
 * know about them. Art: the lesson's own fal stills (pnpm art:optimize).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L2_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l2-drop-arrives.jpg",
    caption: "The whole town sent stickers.",
    narration: "Overnight the crate filled up again. Not from the sea this time. From everyone. Rockets, robots and donuts, hundreds of them, in one big pile.",
    emoji: "📮",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/three-crates.jpg",
    caption: "Three buckets. All empty.",
    sub: "Hatch knows stars and hearts. Nothing else.",
    narration: "Ask Hatch about a rocket and it has nothing. It has never seen one. Not a single example.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "So who fills them? →",
  },
  {
    image: "/tiny/blip/cards-table.jpg",
    caption: "You do. Examples in, names on.",
    sub: "Eight or more of each kind, a name on every one.",
    narration: "Everything Hatch will ever know about rockets comes out of the pile you build today. Choose the cards. Name them. That is the teaching.",
    emoji: "🗂️",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l2-set-built.jpg",
    caption: "Some cards are tricky on purpose.",
    sub: "One wrong name can undo them.",
    narration: "A rocket drawn sideways. A robot with round shoulders. The tricky ones teach it the most. And one card with the wrong name can quietly undo the lot.",
    emoji: "🎯",
    bg: "linear-gradient(180deg, #171225 0%, #4b3a1d 55%, #b98a2e 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l2-badge-set.jpg",
    caption: "Build its whole world. Earn Collector.",
    narration: "By the end of today Hatch sorts three things it had never seen, and every one of them came from you.",
    emoji: "🎖️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Fill the buckets 🗂️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L2_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🗂️", label: "Build a set: examples in, names on" },
  { icon: "🎯", label: "Feed the tricky ones on purpose" },
  { icon: "🔍", label: "Catch the card wearing the wrong name" },
  { icon: "🌍", label: "Its whole world is the pile you built" },
];
