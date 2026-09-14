/**
 * Onboarding storyboard for "The Hatch" (blip-l1-hatch), Module 7 lesson 1.
 * Mirrors the ROBO_SLIDES / PROB_SLIDES shape so the shared overlay renders it.
 *
 * This deck carries a job no other lesson's deck has: it is the FIRST AI in
 * the programme. It never assumes children have already coded. The one thing
 * this deck has to land is that the machine in the crate cannot be told what
 * every shape looks like; it has to be shown labelled examples. So the turn is deliberately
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
    caption: "Something washed up behind the school.",
    narration: "A wooden crate, still wet from the sea. One battered old book on the lid. Nothing else.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Open it →",
  },
  {
    image: "/tiny/blip/blip-asleep.jpg",
    caption: "Inside: something switched off.",
    sub: "Its name is Hatch. It knows nothing at all.",
    narration: "Not broken. Just empty. Nobody has taught it one single thing yet.",
    emoji: "😴",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/cards-table.jpg",
    caption: "There is nowhere to type what a star must look like.",
    sub: "Hatch learns from labelled cards.",
    narration: "Some computer programs follow rules people type. Hatch has no place to type every possible star shape. It has labelled cards to save as memories.",
    emoji: "🃏",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "So how do I teach it? →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "You show it labelled cards. It compares later.",
    narration: "Show Hatch stars and hearts with their names. It saves those pictures as memories. For this tiny AI, the closest memory helps it choose a name for a new card. You can test what happens.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #171225 0%, #4b3a1d 55%, #b98a2e 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/eye-lit.jpg",
    caption: "Teach it. Test it. Watch it get things wrong.",
    narration: "By the end of today Hatch is yours, and it can sort a pile of cards it has never seen. Getting it wrong is part of the job.",
    emoji: "👁️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Open the crate 📦",
  },
];

/** The four outcomes, in the same words the lesson's report card uses. */
export const BLIP_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🃏", label: "Teach a machine by showing it examples" },
  { icon: "📊", label: "Read its closest-memory match, not just what it said" },
  { icon: "🔍", label: "Find the example that caused a wrong answer" },
  { icon: "🧹", label: "Fix a machine by fixing what you fed it" },
];
