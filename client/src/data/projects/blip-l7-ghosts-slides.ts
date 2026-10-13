/**
 * Onboarding for "Ghosts in Its Eyes" (blip-l7-ghosts), Module 7 lesson 7:
 * the three painted slides of the My Hatch rebuild (setting, the learner's
 * role, the mission question). These three are the story budget; nothing that
 * teaches hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * The bar is closeness to one example, never "how sure": the words below do
 * not call a wrong answer "sure" (M7 plan, L7 recovery rules).
 *
 * Art (checked against these words on 2026-10-12):
 *   l7-ghost          reused: a mailbox drawing on the belt, Hatch looking at
 *                     it. Hatch has no mouth here.
 *   hatch-l7-role     painted for My Hatch: Vik points at the mailbox card,
 *                     Juno holds a blank notebook, Bo leans in.
 *   hatch-l7-mission  painted for My Hatch: Hatch holds the mailbox card over
 *                     the robot bin of three bins (rocket, robot, donut).
 * Not reused: l7-always-answer and l7-ghost-hunter draw Hatch with a mouth;
 * the second also shows a child who is not in the crew.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L7_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/l7-ghost.jpg",
    caption: "A mailbox comes down the belt.",
    narration: "Somebody drew the school mailbox and left it on the belt. Hatch was never taught mailboxes. It still gave it a name.",
    emoji: "📮",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l7-role.jpg",
    caption: "You are the ghost hunter.",
    sub: "Write down every wrong name.",
    narration: "A close match with the wrong name is a ghost. You will check each answer yourself and keep a Ghost Journal of what went wrong and why.",
    emoji: "📓",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l7-mission.jpg",
    caption: "Can a close match still be the wrong answer?",
    narration: "Hatch only has three names. Today you find out what it does with things it was never taught, and you write down one honest limit.",
    emoji: "👻",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out 👻",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "📏", label: "Tell a close match from a right name" },
  { icon: "📓", label: "Keep a Ghost Journal" },
  { icon: "🧺", label: "Fix wrong Something Else labels" },
  { icon: "🎯", label: "Write an honest limit" },
];
