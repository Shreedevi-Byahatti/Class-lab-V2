/**
 * Onboarding storyboard for "Is This Coin Lying to You?" (probability-claims-g7).
 * Mirrors the ROBO_SLIDES / PIZZA_SLIDES shape so the shared overlay renders it.
 *
 * There is no mascot and no villain here. G7 opens on a real problem and a real
 * decision instead of a story: one coin, eight tosses, and a call the student has
 * to make about their own team's match tomorrow. Step 1 then takes that decision
 * and locks it, and the lesson hands it back at minute 44.
 *
 * NO ART YET, DELIBERATELY. `image` is optional, and an omitted image renders the
 * gradient-plus-emoji placeholder. Every shipped lesson's art is the G1-G4 cartoon
 * world, which is wrong for a 12-year-old, and the register for this age band has
 * not been agreed. A visible placeholder is honest; art in the wrong voice would
 * look finished and be worse. Art specs are recorded per slide below so the
 * generation pass is a filling-in and not a re-think.
 *
 * The palette darkens toward the decision and lifts on the last slide, so the
 * deck reads as a question being asked rather than a story being told.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const PROB_SLIDES: RoboSlide[] = [
  {
    // ART: a single coin caught mid-spin, hard side light, dark ground, shallow
    // depth of field. Photographic, not cartoon. No hands, no faces.
    caption: "One coin.",
    narration: "This is a real coin. Somebody tossed it eight times and wrote down what happened.",
    emoji: "🪙",
    bg: "linear-gradient(180deg, #0b1220 0%, #1e293b 55%, #334155 100%)",
  },
  {
    // ART: eight results laid out in a row on a dark table, seven one way and one
    // the other. The lopsidedness has to read instantly.
    caption: "Eight tosses. Seven heads.",
    sub: "One tail.",
    narration: "Seven heads out of eight. Look at that for a moment before you decide anything.",
    emoji: "📋",
    bg: "linear-gradient(180deg, #0b1220 0%, #243044 55%, #475569 100%)",
  },
  {
    // ART: a school football pitch at dusk, two teams lining up for the toss,
    // shot from the halfway line. Ordinary, real, no branding.
    caption: "Tomorrow, your team plays.",
    narration: "Your captain calls the toss. Win it and you choose which way to kick.",
    emoji: "⚽",
    bg: "linear-gradient(180deg, #0f1e14 0%, #14532d 50%, #16a34a 110%)",
  },
  {
    // ART: the referee's hand holding the SAME coin from slide 1, pitch soft
    // behind. The link between the two images has to be unmistakable.
    caption: "With this coin.",
    narration: "The same coin. Seven heads out of eight.",
    emoji: "🤔",
    bg: "linear-gradient(180deg, #1a1206 0%, #78350f 55%, #d97706 110%)",
  },
  {
    // ART: the coin spinning again, brighter now, the pitch out of focus behind.
    // An open question, not a conclusion.
    caption: "Is this coin lying to you?",
    narration: "You have to make a call. There is no right answer yet, and that is exactly the point.",
    emoji: "🎲",
    bg: "linear-gradient(180deg, #10203a 0%, #1d4ed8 55%, #60a5fa 110%)",
  },
];

/** The four objectives, in the same words the report card uses at the end. */
export const PROB_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎯", label: "Work out a probability by counting" },
  { icon: "⚖️", label: "Know when counting is not allowed" },
  { icon: "🔢", label: "Predict how many times in N tries" },
  { icon: "🔍", label: "Judge a claim against its data" },
];
