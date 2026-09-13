/**
 * Onboarding storyboard for "Two Plans, One Choice" (linear-plans-g8).
 * Mirrors the ROBO_SLIDES / PROB_SLIDES shape so the shared overlay renders it.
 *
 * The frame is a person, not a price sheet: Ria, the student's older cousin,
 * just got her first phone and asks THEM to pick her plan. The choice locks in
 * step 1, the lesson builds the tools, and the final challenge is answering
 * her for real — ask, maths, answer, the coin-fair-coin shape G7 fought for.
 *
 * Art register: the house glossy 3D, aged up for thirteen-year-olds, generated
 * by api/_scripts/gen-linear-art.mjs from real shipped anchors. Nothing
 * countable is drawn: the plan cards on every screen are plain colour blocks,
 * and all real numbers stay coded SVG inside the lesson.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const LINEAR_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/linear/ria-hello.jpg",
    caption: "Your cousin Ria just got her first phone.",
    narration: "One problem left: it needs a plan. And she is not the maths person. You are.",
    emoji: "📱",
    bg: "linear-gradient(180deg, #1a1206 0%, #78350f 55%, #d97706 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/linear/two-plans.jpg",
    caption: "Two plans. That is all the shop offers.",
    narration: "One starts cheap and grows fast. One starts dear and grows slowly. Four numbers decide everything.",
    emoji: "⚖️",
    bg: "linear-gradient(180deg, #14102a 0%, #3730a3 55%, #4f46e5 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/linear/gut-pick.jpg",
    caption: "Right now, you would pick on instinct.",
    narration: "In a minute you will. It gets locked in, and nobody marks it. Remember it.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #0b1220 0%, #1e293b 55%, #334155 100%)",
    cta: "Next →",
  },
  {
    image: "/tiny/linear/line-lab-desk.jpg",
    caption: "Then you learn what a line really says.",
    narration: "A rate. A start. A rule that predicts every month before it happens. Four ways to read one plan.",
    emoji: "📈",
    bg: "linear-gradient(180deg, #10203a 0%, #1d4ed8 55%, #60a5fa 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/linear/ria-waiting.jpg",
    caption: "Ria is waiting for your answer.",
    narration: "At the end you tell her which plan, and you prove it. No guessing allowed by then.",
    emoji: "💬",
    bg: "linear-gradient(180deg, #1a1206 0%, #92400e 55%, #f59e0b 110%)",
    cta: "Pick her plan 📱",
  },
];

/** The six objectives, in the same words the report card uses at the end. */
export const LINEAR_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📊", label: "Find a constant rate in a table" },
  { icon: "📐", label: "Read slope from any two points" },
  { icon: "🏁", label: "Tell m from b, and use both" },
  { icon: "🧱", label: "Build y = mx + b from a real situation" },
  { icon: "🔀", label: "Match a story, a table, a graph and an equation" },
  { icon: "⚖️", label: "Compare two plans over time" },
];
