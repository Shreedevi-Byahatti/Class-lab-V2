/**
 * Onboarding for "Sounds Right?" (voice-l5-sounds-right), Module 8 lesson 5,
 * batch 8.4: a DEVELOPER-ONLY simulation preview. The plan's three slides
 * (step-by-step.md, M8 L5): a confident reply has a detail nobody can find (a
 * word-ghost); you investigate; how can convincing words hide an unsupported
 * claim?
 *
 * Art: painted stills (scripts/generate-voice-art.ts, inside the approved
 * Module 8 art budget), each viewed against these words before wiring.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const VOICE_L5_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/voice/voice-l5-ghost.jpg",
    caption: "A confident reply has a detail nobody can find.",
    sub: "A word-ghost.",
    narration: "The buddy gives a confident reply. But one detail in it is like a ghost: nobody can find it in the notes.",
    emoji: "👻",
    bg: "linear-gradient(180deg, #101828 0%, #1e2b45 60%, #2c3d5c 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l5-hunch.jpg",
    caption: "A sure voice gives you a hunch, not proof.",
    sub: "A hunch tells you where to look.",
    narration: "A reply can sound very sure. That gives you a hunch: a feeling that something is right or wrong. A hunch tells you where to look. It is not proof.",
    emoji: "🔍",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l5-investigate.jpg",
    caption: "You investigate.",
    sub: "Sure is not the same as right.",
    narration: "So you investigate. Sounding sure is not the same as being right.",
    emoji: "🔦",
    bg: "linear-gradient(180deg, #101828 0%, #2a2145 60%, #4c3a7a 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l5-empty.jpg",
    caption: "But a reply can name a note that is not there.",
    sub: "Open the note it names.",
    narration: "But watch out. A reply can name a note to sound sure, and the note may not be there at all. So you open the note it names and look.",
    emoji: "👻",
    bg: "linear-gradient(180deg, #1f1033 0%, #3b1f4f 60%, #5b2c6f 110%)",
    cta: "Next →",
  },
  {
    image: "/tiny/voice/voice-l5-question.jpg",
    caption: "How can convincing words hide an unsupported claim?",
    narration: "How can words that sound so sure hide a claim with no proof? Today you find out.",
    emoji: "❓",
    bg: "linear-gradient(135deg, #1e1b4b 0%, #1e2b45 50%, #134e4a 110%)",
    cta: "Find out 🔍",
  },
];

/** The lesson's outcomes, in its own words. */
export const VOICE_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🎭", label: "Sure is not the same as right" },
  { icon: "🤔", label: "A hunch is not proof" },
  { icon: "🔖", label: "Is the named note really there?" },
  { icon: "📋", label: "My warning list" },
];
