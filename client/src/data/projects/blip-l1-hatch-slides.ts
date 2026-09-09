/**
 * Onboarding storyboard for "The Hatch" (blip-l1-hatch), Module 7 lesson 1.
 * Mirrors the ROBO_SLIDES / PROB_SLIDES shape so the shared overlay renders it.
 *
 * This deck carries a job no other lesson's deck has: it is the FIRST AI in
 * the whole 150-class programme. The child arrives after sixty-five classes of
 * telling computers exactly what to do — if/else, variables, a debugger, then
 * JavaScript and Python typed by hand — and the one thing this deck has to land
 * is that the machine in the crate CANNOT BE TOLD. So the turn is deliberately
 * withheld until slide 3: crate, then a thing that knows nothing, and only then
 * the reveal that there is nowhere to type a rule.
 *
 * No AI vocabulary anywhere in these five slides. "AI" is a word this lesson
 * EARNS at the reflect step, once the child has trained something themselves;
 * spending it on slide 1 spends it on a stranger.
 *
 * Art: the six fal-generated crate/Blip stills, optimized to JPEG + webp twins
 * by scripts/optimize-blip-art.mjs (pnpm art:optimize). The palette lifts from
 * a rainy dusk to lit-eye warmth across the deck, so it reads as something
 * waking up rather than a story being told.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L1_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/crate-found.jpg",
    caption: "Something washed up behind school.",
    narration: "A wooden crate, soaked through, wedged against the fence. No name on it. No note.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Open it →",
  },
  {
    image: "/tiny/blip/blip-asleep.jpg",
    caption: "Inside: something switched off.",
    sub: "It knows nothing at all.",
    narration: "Not broken. Just empty. Nobody has taught it one single thing yet.",
    emoji: "😴",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/cards-table.jpg",
    caption: "There is nowhere to type a rule.",
    sub: "You have never met a machine like this.",
    narration: "You have coded for sixty five classes. Every time, you told the computer what to do. This one has no place to put your rule. It only has a slot for cards.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "So how do I teach it? →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "You show it. It works the rest out.",
    narration: "Show it enough stars and enough hearts, and it makes up its own way to tell them apart. You will never get to read that rule. You can only test it.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #171225 0%, #4b3a1d 55%, #b98a2e 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/eye-lit.jpg",
    caption: "Name it. Teach it. Watch it get things wrong.",
    narration: "By the end of today it is yours, it has a name, and it can sort a pile of cards it has never seen. Getting it wrong is part of the job.",
    emoji: "👁️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Open the crate 📦",
  },
];

/** The four outcomes, in the same words the lesson's report card uses. */
export const BLIP_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🃏", label: "Teach a machine by showing it examples" },
  { icon: "📊", label: "Read how sure it is, not just what it said" },
  { icon: "🔍", label: "Find the example that caused a wrong answer" },
  { icon: "🧹", label: "Fix a machine by fixing what you fed it" },
];
