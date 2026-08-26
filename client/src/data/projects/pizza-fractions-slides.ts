/**
 * Onboarding storyboard for "Nonna's Fraction Pizzeria" (pizza-fractions, G3-4),
 * mirrors the ROBO_SLIDES / TINY_SLIDES shape so the shared onboarding overlay
 * renders it. It reuses the lesson's existing warm story art (/tiny/pizza/*.png),
 * so it ships today with real images (not just the gradient fallback).
 *
 * Story arc (hero + villain + the kid's role, per the studio voice recipe):
 * meet Nonna -> a cold robot rival steals the town -> Nonna's equal-parts secret
 * (fractions!) -> a PROMISE, not a win -> she hands you the apron -> let's go.
 *
 * The last slide deliberately does NOT reuse /tiny/pizza/town-saved.jpg: that is
 * the image the LESSON closes on, and spending the celebration before the child
 * has cut a single pizza empties the ending. It opens on the anticipation shot
 * (/tiny/pizza/ready-to-cut.jpg) instead.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const PIZZA_SLIDES: RoboSlide[] = [
  {
    image: "/tiny/pizza/nonna-cut.jpg",
    caption: "Nonna's Pizzeria.",
    cta: "Next →",
    narration:
      "Meet Nonna. For fifty years she has baked the best pizza in town. The whole street smells like home.",
    emoji: "👵",
    bg: "linear-gradient(180deg, #2a1608 0%, #7c3a12 45%, #d97706 90%, #fbbf24 120%)",
  },
  {
    image: "/tiny/pizza/slicebot-crooked.jpg",
    caption: "A cold robot moved in!",
    cta: "Help Nonna! →",
    narration:
      "Uh oh. Across the street a robot buzzes to life: SliceBot 3000. Its slices come out fast, cold, and crooked. Some are huge, some are tiny. One by one, Nonna's customers wander off.",
    emoji: "🤖",
    bg: "linear-gradient(180deg, #0a1024 0%, #16233f 45%, #2563eb 100%)",
  },
  {
    image: "/tiny/pizza/nonna-secret.jpg",
    caption: "Nonna knows a secret.",
    cta: "Next →",
    narration:
      "She cuts every pizza into equal parts, parts exactly the same size. That is what makes it fair.",
    emoji: "✨",
    bg: "linear-gradient(180deg, #1f1206 0%, #7c3a12 40%, #f59e0b 85%, #fde68a 120%)",
  },
  {
    image: "/tiny/pizza/twins-order.jpg",
    caption: "Can equal slices win them back?",
    cta: "Next →",
    narration:
      "Equal slices for everyone, no fighting, no frowns. But Nonna cannot cut them all alone. Will you help?",
    emoji: "🎉",
    bg: "linear-gradient(180deg, #3b1508 0%, #9a3412 45%, #ea580c 100%)",
  },
  {
    image: "/tiny/pizza/nonna-apron.jpg",
    caption: "Nonna hands you the apron.",
    cta: "I'll take it! →",
    narration:
      "Now Nonna needs a hero. She holds out her flour-dusted apron for you. From today, you are the chef, and every equal slice is up to you.",
    emoji: "🧑‍🍳",
    bg: "linear-gradient(180deg, #241207 0%, #7c3a12 50%, #d97706 110%)",
  },
  {
    image: "/tiny/pizza/ready-to-cut.jpg",
    caption: "Ready to save the day?",
    narration: "You're the chef now. Ready to cut it fair? Let's go!",
    emoji: "🍕",
    bg: "linear-gradient(180deg, #4a1d0a 0%, #b45309 45%, #f59e0b 100%)",
  },
];

/** "What you'll learn" chips for the intro card. Stated as ACTIONS ("I can…"),
 *  not topic labels: a topic label tells a child what the lesson is about, an
 *  action tells them what success looks like. "Fair share" is gone — it was
 *  story motivation duplicating "Equal parts", and it cost the chip the NUMBER
 *  LINE, which the lesson actually teaches on four screens. */
/*  VOICE: these chips sit under a hardcoded header, "🎯 What you'll learn today",
 *  and they are read out by the TEACHER to the class. They were phrased "I can
 *  cut a whole into equal parts", which left nobody with a line to say: the
 *  teacher cannot say "I can" about herself, and the child has not learnt it yet.
 *  The review's requirement is that a chip "state ... an action" rather than a
 *  topic; "I can" was its example wording, not the requirement. Dropping the
 *  prefix keeps the action, agrees with the header, and matches the other 18
 *  decks. The "I can" self-check now lives on the RECAP, where the child has
 *  actually done the work and can answer it. */
export const PIZZA_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🍕", label: "Cut a whole into equal parts" },
  { icon: "🌗", label: "Name one half and one fourth" },
  { icon: "📏", label: "Show a fraction on a number line" },
  { icon: "⚖️", label: "Tell which share is bigger" },
];
