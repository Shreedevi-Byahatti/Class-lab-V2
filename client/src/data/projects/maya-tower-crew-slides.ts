/**
 * Onboarding storyboard for "Maya's Tower Crew" (maya-tower-crew, Grade-2 place value).
 * TITLE-ONLY slides (no description line): each slide is one short caption over
 * full-bleed story art. `narration` is left empty on purpose — the overlay shows
 * `sub ?? narration` under the caption, so empty = title only, and auto-advance is a
 * fixed dwell (SLIDE_MS), NOT narration-timed. Reuses the lesson's warm story art.
 *
 * Arc (the MISSION that connects every step): opening day -> meet Bo the crane-pup who
 * is learning numbers too -> the big rule (10 makes 1) -> today the crew builds a whole
 * STREET of numbers -> you drive the crane, let's build. The lesson then builds that
 * street number by number and lights it up at night in the finale.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const TOWER_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/tower/maya-hello.jpg",
    caption: "It's opening day at Maya's building site!",
    cta: "Next →",
    narration: "",
    emoji: "🏗️",
    bg: "linear-gradient(180deg, #0e2a24 0%, #1f6f5f 46%, #7fd3c8 92%, #d3ecdd 120%)",
  },
  {
    image: "/tiny/tower/catch-mistake-bo.jpg",
    caption: "Meet Bo, the crane-pup. He's learning numbers too!",
    cta: "Say hi to Bo →",
    narration: "",
    emoji: "🐶",
    bg: "linear-gradient(180deg, #2a1607 0%, #7c3a12 50%, #f4b942 115%)",
  },
  {
    image: "/tiny/tower/trade-floor.jpg",
    caption: "The big rule: 10 rooms make a floor, 10 floors make a tower.",
    cta: "Got it! →",
    narration: "",
    emoji: "🏢",
    bg: "linear-gradient(180deg, #2a0f07 0%, #a5361a 48%, #e8512a 100%)",
  },
  {
    image: "/tiny/tower/build-tall.jpg",
    caption: "Today the crew builds a whole street of numbers!",
    cta: "Next →",
    narration: "",
    emoji: "🏙️",
    bg: "linear-gradient(180deg, #10241f 0%, #1f6f5f 45%, #f5a623 115%)",
  },
  {
    // The finale art was ALSO the onboarding's closing slide, so the child met the
    // fireworks before doing any work and again after — spending the reward early
    // and blunting the ending. build-order is the launch image, which is what this
    // beat is. It was REDRAWN: the old one was Maya pointing up at a crane on a
    // wide site -- almost the same picture as slide 1 and slide 4, three near-twins
    // in a five-slide deck. It is now the HAND-OVER the caption promises: a close
    // shot, the crane controls held out to the viewer, Bo back from slide 2, and an
    // empty plot with an idle crane behind (about to begin, nothing built yet).
    image: "/tiny/tower/build-order.jpg",
    caption: "You drive the crane. Ready, crew? Let's build!",
    narration: "",
    emoji: "🌟",
    bg: "linear-gradient(180deg, #0b1636 0%, #3b2a6a 45%, #f5a623 110%)",
  },
];

/** "What you'll learn" chips for the intro card — the lesson's THREE core ideas,
 *  the same three shown on the objective/recap journey + outcomes.concepts. */
export const TOWER_CONCEPT_CHIPS: OnboardingChip[] = [
  // Each objective carries its MATHS term, with the story anchor in brackets — a
  // teacher scanning this screen saw only metaphor before, and "Zero holds a
  // place" has no referent a 7-year-old can point at. `OnboardingChip` is
  // {icon,label} only (RoboOnboardingOverlay.tsx:7), so the story words fold into
  // the label rather than a second line. "Trade 10 up" is GONE: that is
  // regrouping (2.NBT.B.7), which this lesson deliberately defers to the
  // cliffhanger, so promising it here and never teaching it was a false objective.
  { icon: "🧱", label: "Ones, Tens, Hundreds (rooms, floors, towers)" },
  { icon: "🔟", label: "10 ones make 1 ten" },
  { icon: "0️⃣", label: "Zero shows an empty place" },
];
