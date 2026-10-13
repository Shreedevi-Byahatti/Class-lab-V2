/**
 * Onboarding for "Drop Day" (blip-l9-drop-day), Module 7 lesson 9, the
 * module's capstone: the three painted slides of the My Hatch rebuild
 * (setting, the learner's role, the mission question). They recap the mission;
 * they do not teach a new AI idea (M7 plan, L9 art brief).
 *
 * Visitors are generic children and families, never the crew. No poster shows
 * a number: exact counts live in the coded grid.
 *
 * Art (checked against these words on 2026-10-12):
 *   hatch-l9-doors    painted for My Hatch: the hall doors open, families come
 *                     in, the crew and Hatch at their table, a poster of pale
 *                     squares with no numbers.
 *   hatch-l9-role     painted for My Hatch: a visitor (a younger boy in a
 *                     yellow raincoat) shows Hatch a rocket drawing; Vik holds
 *                     a clipboard, Bo watches.
 *   hatch-l9-mission  painted for My Hatch: Juno points at the poster for a
 *                     grown-up visitor; Hatch on the table.
 * Not reused: l9-doors-open draws Hatch with a mouth.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const BLIP_L9_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/blip/hatch-l9-doors.jpg",
    caption: "Drop Day. The doors are open.",
    narration: "Families are coming in to meet Hatch. The crew has a report ready, and they will say what Hatch can and cannot do.",
    emoji: "🎪",
    bg: "linear-gradient(180deg, #0d1526 0%, #1e2b45 55%, #3b4d6b 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l9-role.jpg",
    caption: "You are the presenter.",
    sub: "A visitor tests My Hatch.",
    narration: "A visitor names a drawing, draws it, and shows it to Hatch. You predict first, then check every answer, and keep the result honest.",
    emoji: "🎤",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 55%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/blip/hatch-l9-mission.jpg",
    caption: "Can you show what My Hatch does, and explain its limits?",
    narration: "Today you put together My Exhibit: the version on display, a report that matches it, the visitor test, and one honest line about its limits.",
    emoji: "🖼️",
    bg: "linear-gradient(180deg, #14121f 0%, #3d2a4f 55%, #6d4a7a 110%)",
    cta: "Find out 🎪",
  },
];

/** The four outcomes, in the lesson's own words. */
export const BLIP_L9_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎤", label: "Give an honest demo" },
  { icon: "🎪", label: "Test with a visitor, never teach" },
  { icon: "🗂️", label: "Match the report to the version" },
  { icon: "🖼️", label: "Put together My Exhibit" },
];
