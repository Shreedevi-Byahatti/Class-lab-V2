/**
 * Onboarding storyboard for "Train It, Test It" (blip-l3-train-test), Module 7
 * lesson 3. Same shape as blip-l1-hatch-slides.ts.
 *
 * The one idea: a score on cards Hatch learned from proves nothing. The first
 * honest number is a score on cards it has never seen, and today the child
 * makes that number climb on purpose. Art: the lesson's own fal stills.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L3_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l3-shift-opens.jpg",
    caption: "The drop goes out today.",
    narration: "Real stickers. Real people waiting. Hatch has to sort them, and you have no idea whether it is any good.",
    emoji: "🚚",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "You cannot look inside.",
    sub: "There is no rule to read.",
    narration: "You cannot open its head. The only thing you can do is give it cards it has never seen, and count.",
    emoji: "🔒",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "So how do I know? →",
  },
  {
    image: "/tiny/blip/l3-tested.jpg",
    caption: "Train. Test. Read. Fix. Again.",
    sub: "The score says how much. The cards say what.",
    narration: "Run the tray. Read which cards it missed. Feed that bucket. Run it again. Today you make the number climb on purpose.",
    emoji: "🔁",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l3-badge-score.jpg",
    caption: "Get the first honest number. Earn Tester.",
    narration: "A perfect score on cards it learned from proves nothing. A score on cards it has never seen is the first honest number Hatch has ever had.",
    emoji: "🎖️",
    bg: "linear-gradient(180deg, #12202a 0%, #145c68 55%, #35c2b0 110%)",
    cta: "Run the tray 🧪",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🧪", label: "Score it on cards it has never seen" },
  { icon: "🔍", label: "Read which kind is failing, not just the number" },
  { icon: "🍩", label: "Feed the weak bucket and watch the score climb" },
  { icon: "⛔", label: "Spot a score that is stuck for a data reason" },
];
