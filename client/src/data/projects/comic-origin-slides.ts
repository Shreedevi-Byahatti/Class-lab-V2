/**
 * Onboarding storyboard for comic-origin ("The Origin of YOU"). Same shape as
 * the other lessons' slides (RoboSlide) → getOnboarding → RoboOnboardingOverlay.
 *
 * The COMPLETE origin story of an example hero, Kai, who becomes NOVA, and the
 * glitch-villain STATIC, so the student sees the whole arc (and meets the villain
 * they'll defeat with code) before making their OWN hero. Art is fal.ai comic
 * illustration (client/public/demo/comic/story-1..6.png); emoji is the fallback.
 * This is the full-screen intro shown on first entry (and replayed via the 🎬
 * button next to the lesson title).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";

export const COMIC_DEMO_SLIDES: RoboSlide[] = [
  {
    image: "/demo/comic/story-1.png",
    caption: "Meet Kai. Ordinary… for one more day 🛹",
    sub: "Grey hoodie, skateboard, rainy street. But that golden spark in the sky? It's coming for her.",
    narration:
      "This is Kai. Grey hoodie, skateboard, rainy street. A completely ordinary kid. But look up. See that golden spark in the sky? It's getting closer. And tomorrow, nothing about Kai's life will be ordinary again.",
    emoji: "🛹",
    bg: "linear-gradient(180deg, #1f2937 0%, #374151 60%, #6b7280 100%)",
  },
  {
    image: "/demo/comic/story-2.png",
    caption: "The spark hits. Kai becomes NOVA ⚡",
    sub: "Cape. Mask. A lightning bolt burning on her chest. A story this good needs its own comic.",
    narration:
      "The spark comes down like a freight train of light. And when the dust clears, Kai is floating. Cape. Mask. A lightning bolt burning on her chest. Kai has become NOVA, and a story this good deserves its own comic book.",
    emoji: "⚡",
    bg: "linear-gradient(180deg, #1a0f2e 0%, #4c1d95 45%, #f59e0b 100%)",
  },
  {
    image: "/demo/comic/story-3.png",
    caption: "Every hero gets a nemesis: STATIC 👾",
    sub: "A glitch monster crawls out of the broken signals. It scrambles everything it touches.",
    narration:
      "But powers attract trouble. Out of the broken TV signals crawls STATIC, a glitch monster that scrambles everything it touches. It hates neat things. Tidy panels. Finished stories. And it has just found NOVA's.",
    emoji: "👾",
    bg: "linear-gradient(180deg, #0b1020 0%, #4338ca 45%, #db2777 100%)",
  },
  {
    image: "/demo/comic/story-4.png",
    caption: "STATIC glues her comic into ONE frame 🌀",
    sub: "Four beautiful panels, smashed into one scrambled square. Her story, trapped. No undo button.",
    narration:
      "STATIC strikes where it hurts most: NOVA's own comic. Four beautiful panels, smashed and glued into one scrambled square. Her whole story, trapped in a single frame. And there is no undo button.",
    emoji: "🌀",
    bg: "linear-gradient(180deg, #111827 0%, #6d28d9 50%, #db2777 100%)",
  },
  {
    image: "/demo/comic/story-5.png",
    caption: "NOVA fights back with CODE 💻⚡",
    sub: "Crop by crop, her Python cuts the mess into four clean panels. You can't punch a glitch. You out-code it.",
    narration:
      "So NOVA does the one thing STATIC never expected. She opens a code editor. Crop by crop, coordinate by coordinate, her Python slices the glued mess back into four clean panels. You can't punch a glitch. But you can out-code one.",
    emoji: "💻",
    bg: "linear-gradient(180deg, #06121f 0%, #0e7490 50%, #22d3ee 100%)",
  },
  {
    image: "/demo/comic/story-6.png",
    caption: "Issue #1 ships. Now it's YOUR turn 📕🔥",
    sub: "Her name on the cover, bound by one last line of code. Next: YOUR hero. YOUR origin. YOUR code.",
    narration:
      "NOVA signs her name on the cover, binds the pages with one last line of code, and ships Issue Number One, a real book, while STATIC dissolves into harmless sparks. Now the pen passes to you. YOUR hero. YOUR origin. YOUR code. Let's make your comic.",
    emoji: "📕",
    bg: "linear-gradient(180deg, #1a0f2e 0%, #7c3aed 45%, #f59e0b 100%)",
  },
];

export const COMIC_DEMO_CONCEPT_CHIPS = [
  { icon: "🔀", label: "Input vs Output" },
  { icon: "✍️", label: "AI Prompts" },
  { icon: "📦", label: "One Call, Four Panels" },
  { icon: "📁", label: "Open & Save Files" },
  { icon: "📐", label: "Pixel Coordinates" },
  { icon: "🔁", label: "For Loops" },
  { icon: "🔤", label: "Draw Text" },
  { icon: "📕", label: "Build a PDF" },
];
