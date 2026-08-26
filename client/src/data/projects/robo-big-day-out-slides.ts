/**
 * Story slides for Robo's Big Day Out onboarding. Replaces the video splash
 * Magic Pet uses, kids see 6 landscape panels, each with a short caption
 * and a "read aloud" narration line. The slider auto-advances; the narration
 * is spoken via voice.ts when each slide appears.
 *
 * Images: drop into `client/public/robo/` (or any CDN path) and reference
 * here. Until real artwork lands, the slider falls back to a layered CSS
 * gradient + the emoji listed on each slide so the mechanics ship today and
 * art swaps in by changing one file.
 */
export type RoboSlide = {
  /** Image URL (public path or absolute URL). When omitted the slider
   *  renders a stylized gradient placeholder + the slide's emoji. */
  image?: string;
  /** Headline drawn over the bottom of the image. Keep it punchy, kids
   *  read it AT A GLANCE while the narration plays. */
  caption: string;
  /** Optional second caption layer: one on-screen STORY sentence rendered
   *  under the headline, so the narrative reads without sound. */
  sub?: string;
  /** Spoken aloud via voice.ts when this slide appears. Written for
   *  read-aloud: short sentences, dramatic pauses with periods. */
  narration: string;
  /** Emoji used in the placeholder + as a focus glyph on top of real art.
   *  Doubles as a quick visual fallback. */
  emoji: string;
  /** Background gradient for placeholder mode (and the soft glow under
   *  real images). */
  bg: string;
  /** OPT-IN per-slide button label. When set (and this is not the last slide) the
   *  button ADVANCES the story with this label instead of starting the lesson, so
   *  the deck's single call to action stays tied to one moment. A reviewer flagged
   *  the alternative: "Put on the apron!" four screens running with no action in
   *  between, by which point it has stopped working. Decks that set nothing behave
   *  exactly as before — every slide starts the lesson. */
  cta?: string;
};

export const ROBO_SLIDES: RoboSlide[] = [
  {
    image: "/robo/slide-1.webp",
    caption: "Robo crashed on Earth.",
    narration:
      "Meet Robo. A little robot from far across the stars. Today… Robo crashed. Right here, on planet Earth.",
    emoji: "🚀",
    bg: "linear-gradient(180deg, #1a0f2e 0%, #5d2e8c 45%, #c47acc 80%, #ffb88a 100%)",
  },
  {
    image: "/robo/slide-2.webp",
    caption: "Home is far, far away.",
    narration:
      "Look up. See that twinkling planet? That's Robo's home. It's very, very far away.",
    emoji: "🌌",
    bg: "linear-gradient(180deg, #0a0a2e 0%, #1e3a8a 40%, #6366f1 100%)",
  },
  {
    image: "/robo/slide-3.webp",
    caption: "The spaceship broke into pieces.",
    narration:
      "When Robo crashed, the spaceship broke. The pieces flew everywhere. Across meadows. Into caves. Past sleeping animals.",
    emoji: "🛠️",
    bg: "linear-gradient(180deg, #fbbf24 0%, #f59e0b 40%, #84cc16 100%)",
  },
  {
    image: "/robo/slide-4.webp",
    caption: "You'll help Robo BUILD it back!",
    narration:
      "You're going to help. You'll find the pieces. You'll build the rocket. You'll even paint it any color you want!",
    emoji: "🔧",
    bg: "linear-gradient(180deg, #f472b6 0%, #ec4899 50%, #a855f7 100%)",
  },
  {
    image: "/robo/slide-5.webp",
    caption: "Then… BLAST OFF through space.",
    narration:
      "And then? Buckle up! You'll fly Robo's rocket through asteroids, past planets, all the way home.",
    emoji: "☄️",
    bg: "linear-gradient(180deg, #020617 0%, #1e293b 30%, #7c3aed 70%, #ec4899 100%)",
  },
  {
    image: "/robo/slide-6.webp",
    caption: "Ready to get Robo home?",
    narration:
      "Robo's family is waiting. Are YOU ready to be the hero who gets Robo home? Let's go!",
    emoji: "🪐",
    bg: "linear-gradient(180deg, #312e81 0%, #be185d 50%, #f59e0b 100%)",
  },
];

/** Concept chips shown above the slider, the teacher/parent talking points
 *  for "what you'll learn today." Mirrors lesson.outcomes.concepts but kept
 *  here so we can tune wording independently for the splash. */
// These MUST mirror the project's actual concepts (the 6 the LabConcepts
// HUD counts): events, sequencing, loops, decisions, ai-as-tool,
// shipping-mindset. Keep them in sync, a chip the project never teaches
// (the old "Math") confuses kids + parents and breaks the count.
export const ROBO_CONCEPT_CHIPS = [
  { icon: "⚡", label: "Events" },
  { icon: "📋", label: "Sequencing" },
  { icon: "🔁", label: "Loops" },
  { icon: "🚦", label: "Decisions" },
  { icon: "🤖", label: "AI as a Tool" },
  { icon: "🚀", label: "Shipping" },
];

/** Per-slide auto-advance interval in ms. Slow enough for the narration to
 *  finish, snappy enough that a kid doesn't lose focus. */
export const SLIDE_INTERVAL_MS = 5200;
