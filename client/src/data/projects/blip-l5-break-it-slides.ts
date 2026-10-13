/**
 * Onboarding for "Break and Repair" (blip-l5-break-it), Module 7 lesson 5: the
 * three painted slides of the My Hatch rebuild (setting, the learner's role,
 * the mission question). These three are the story budget; nothing that
 * teaches hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * The child's own saved crate is never shown destroyed (M7 plan, L5 art
 * brief): the danger is a suspicious card, and every experiment happens on a
 * visibly separate practice copy.
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-l5-suspicious  painted for My Hatch: Juno holds a robot drawing whose
 *                        sticker shows a rocket; the crew is puzzled, Hatch calm.
 *   hatch-l5-copy        painted for My Hatch: a striped-tape practice tray,
 *                        clearly apart from Hatch safe on its shelf.
 *   l5-repaired          reused: a child holds up a scribble that is not a
 *                        rocket, robot or donut; Hatch looks at it.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-l5-suspicious.jpg",
    caption: "A card arrives with the wrong sticker.",
    narration: "The drawing is a robot, but its sticker says rocket. If cards like this got into Hatch's examples, what would happen to its answers?",
    emoji: "🏷️",
    bg: "linear-gradient(180deg, #1a1426 0%, #3a2a52 55%, #6a4f86 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l5-copy.jpg",
    caption: "You test it on a practice copy.",
    sub: "My Hatch stays safe on its shelf.",
    narration: "You will break a COPY on purpose, never My Hatch. Then you find the cause, repair it, and show that My Hatch never changed.",
    emoji: "🧪",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/l5-repaired.jpg",
    caption: "How can bad examples change a model's answers?",
    narration: "A wrong name, or a scribble that is not anything at all. Today you find out what each one does, and how to check a repair.",
    emoji: "🛠️",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out 🛠️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🧪", label: "Experiment on a labelled practice copy" },
  { icon: "🔗", label: "Trace a wrong answer to its closest example" },
  { icon: "🗑️", label: "Remove junk, then check a control" },
  { icon: "📝", label: "Report the same drawings three times" },
];
