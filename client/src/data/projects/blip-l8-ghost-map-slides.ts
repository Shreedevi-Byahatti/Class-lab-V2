/**
 * Onboarding for "The Ghost Map" (blip-l8-ghost-map), Module 7 lesson 8: the
 * three painted slides of the My Hatch rebuild (setting, the learner's role,
 * the mission question). These three are the story budget; nothing that
 * teaches hides in here. Mirrors the ROBO_SLIDES shape for the shared overlay.
 *
 * No painted scores: exact counts live in the coded grid (M7 plan, L8 art
 * brief). The rival is a stand, never a named person.
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-l8-eve      painted for My Hatch: the evening before the fair, a
 *                     blank sheet pinned up, a glowing rival stand with a
 *                     trophy and no words. Only two children appear.
 *   hatch-l8-role     painted for My Hatch: the crew places drawing cards on
 *                     a chalk grid on the floor, Hatch watching.
 *   hatch-l8-mission  painted for My Hatch: Hatch in front of an empty 3 by 3
 *                     grid pinned to a board.
 * Not reused: l8-map-eve paints a grid with digits.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L8_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-l8-eve.jpg",
    caption: "Drop Day is tomorrow.",
    narration: "Families come to see Hatch tomorrow. Across the yard, a rival stand promises its machine never makes mistakes. The crew wants a report people can actually trust.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l8-role.jpg",
    caption: "You are the mapmaker.",
    sub: "Every result goes on one grid.",
    narration: "You will run My Hatch on a named tray, put every result on one grid, and open each mistake to see the real drawings.",
    emoji: "🗺️",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l8-mission.jpg",
    caption: "How can a report show where My Hatch needs care?",
    narration: "Today you find where it gets confused, decide whether to repair it, and save a report for the version you have now.",
    emoji: "📝",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out 🗺️",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L8_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🗺️", label: "Read a grid from your own run" },
  { icon: "🔎", label: "Trace a mistake to its drawings" },
  { icon: "📝", label: "Report one version, tray and run" },
  { icon: "⚠️", label: "Write watch-outs from evidence" },
];
