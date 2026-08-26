/**
 * Onboarding storyboard for "Tiny's Candy Festival" (candy-shop-combos, G1-2).
 * TITLE-ONLY slides (no description line): each slide is one short creative
 * caption over full-bleed art. `narration` is left empty on purpose — the overlay
 * shows `sub ?? narration` under the caption, so empty = title only, and the
 * auto-advance is a fixed dwell (SLIDE_MS), NOT narration-timed, so nothing breaks.
 * Reuses the lesson's warm story art; slides 3 & 4 use bespoke landscape onboarding
 * art (onboard-flavors / onboard-help) generated to keep Tiny consistent — see
 * api/_scripts/gen-candy-art.mjs. No apron-handoff beat (that is Nonna's Pizzeria).
 *
 * Arc: festival night -> the whole forest lines up -> the secret is TWO PARTS
 * in every box (a number bond) -> one tiny mouse, a mountain of orders -> help
 * Tiny fill every box and start the party.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const CANDY_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/candy/grand-opening.jpg",
    caption: "It's Candy Festival night in Berry Woods!",
    cta: "Next →",
    narration: "",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #2a0d1a 0%, #7c2d52 45%, #f5588f 92%, #ffd0e0 120%)",
  },
  {
    image: "/tiny/candy/bella-order.jpg",
    caption: "The whole forest lines up for a candy box!",
    cta: "Next →",
    narration: "",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #241017 0%, #8a3a2a 45%, #f4a259 100%)",
  },
  {
    image: "/tiny/candy/onboard-flavors.jpg",
    caption: "Two parts come together to make one whole!",
    cta: "Got it! →",
    narration: "",
    emoji: "🍬",
    bg: "linear-gradient(180deg, #0e1430 0%, #3b2a6a 45%, #5b8def 100%)",
  },
  {
    image: "/tiny/candy/onboard-help.jpg",
    caption: "So many orders, and one very tiny mouse!",
    cta: "Let's help Tiny →",
    narration: "",
    emoji: "🐭",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #f4b942 115%)",
  },
  {
    // The finale art was ALSO this deck's closing slide, so the child met the
    // celebration before doing any work and again at the end -- spending the reward
    // early and blunting the ending. (Same fix already made on tower and pizza;
    // this lesson was missed.) This is the LAUNCH image: Tiny in the apron, scoop in
    // hand, empty box and both jars ready, about to start.
    // NOT tiny-apron -- that is the 1:1 CHARACTER ANCHOR every other image is
    // generated from, and the slide canvas is 16:9 object-cover, so a square source
    // crops ~44% of its height and lands on screen hugely zoomed in. Every slide
    // image in this deck must be 16:9 (1376x768).
    image: "/tiny/candy/onboard-launch.jpg",
    caption: "Help Tiny fill every box and start the party!",
    narration: "",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #2a0d1a 0%, #b3357a 45%, #f5588f 100%)",
  },
];

/** "What you'll learn" chips for the intro card — the lesson's THREE core concepts,
 *  the same three shown on the illustrated learn board + outcomes.concepts.
 *  Each chip names its MATHEMATICS, not just its topic: "Number bonds" on its own
 *  tells the child (or the grown-up reading it out) nothing about what they will be
 *  able to DO. The goal and its maths share one string because the overlay's chip
 *  renders `label` and nothing else (OnboardingChip, RoboOnboardingOverlay.tsx:7);
 *  the illustrated learn board carries the same three as label + sub
 *  (LearnBoard.tsx:62-66). */
export const CANDY_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🍬", label: "Number bonds: find two parts that make a whole" },
  { icon: "🔟", label: "Friends of ten: find two parts that make 10" },
  { icon: "🦊", label: "Missing part: find the missing part" },
];
