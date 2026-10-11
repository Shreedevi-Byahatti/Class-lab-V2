/**
 * Onboarding for "The Hatch" (blip-l1-hatch), Module 7 lesson 1: the three
 * painted slides of the My Hatch rebuild (setting, the learner's role, the
 * mission question). These three are the lesson's story budget; nothing that
 * teaches hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * It is the FIRST AI in the programme and assumes no prior coding. It never
 * promises a working sorter: it invites the child to find out.
 *
 * Art (existing stills, checked against the words on 2026-10-12):
 *   crate-found       dry golden hour, crate in long grass, light in the slats.
 *                     The old deck said "still wet from the sea" and "rainy
 *                     dusk"; the picture shows neither, so the words changed.
 *   blip-asleep       Hatch in straw, eyes dark: the "needs attention" slide.
 *   blip-first-light  a child's hands hold a blank card up to Hatch: show it.
 * Gaps (brief A in the handoff: crew at the crate) are documented, not painted.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L1_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/crate-found.jpg",
    caption: "A crate turned up behind the school.",
    narration: "Light leaks out between the slats. An old book sits on the lid. The crew asks you to help find out what is inside.",
    emoji: "📦",
    bg: "linear-gradient(180deg, #2a1c0d 0%, #5a3d1a 55%, #b9822e 110%)",
    cta: "Open it →",
  },
  {
    image: "/tiny/blip/blip-asleep.jpg",
    caption: "Inside: Hatch. Its Eye is dark.",
    sub: "You are its trainer.",
    narration: "Hatch knows nothing yet. Its Eye needs examples before it can name anything. Your job: choose what it learns from, and check what it does.",
    emoji: "😴",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/blip-first-light.jpg",
    caption: "How can we teach it without writing a shape rule?",
    narration: "Nobody can type every way a rocket might look. So how do you teach Hatch at all? That is today's question.",
    emoji: "🔍",
    bg: "linear-gradient(180deg, #171225 0%, #4b3a1d 55%, #b98a2e 110%)",
    cta: "Find out 📦",
  },
];

/** The four outcomes, in the same words the lesson's outcomes use. */
export const BLIP_L1_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🃏", label: "Make a teaching example: a drawing and its name" },
  { icon: "🔍", label: "Predict, then read the closest example" },
  { icon: "🛠️", label: "Fix a wrong name and recheck with a control" },
  { icon: "🤖", label: "Begin My Hatch and check one prediction" },
];
