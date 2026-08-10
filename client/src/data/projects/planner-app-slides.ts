/**
 * Onboarding storyboard for planner-app ("Build Your Planner"). Same shape as
 * every other lesson's slides (RoboSlide) → getOnboarding → RoboOnboardingOverlay.
 *
 * No bespoke art yet: each slide omits `image`, so the overlay renders its
 * layered-gradient + emoji fallback. The mechanics ship today; real art can swap
 * in later by adding an `image` path per slide (client/public/demo/planner/*).
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export const PLANNER_SLIDES: RoboSlide[] = [
  {
    image: "/demo/planner/ob-apps.png",
    caption: "Someone built every app 📱",
    sub: "Look at your phone. Dozens of apps. A person coded each one.",
    narration:
      "Look at your phone for a second. Dozens of apps, and a real person built every single one of them. Today, that person is you.",
    emoji: "📱",
    bg: "linear-gradient(180deg, #0b1020 0%, #1e293b 55%, #334155 100%)",
  },
  {
    image: "/demo/planner/ob-three-files.png",
    caption: "Every app is three files 🧱",
    sub: "HTML, CSS, JavaScript. A team of three that runs the whole web.",
    narration:
      "Here is the secret. Every website is really just three files working together. HTML, CSS, and JavaScript. Learn these three, and you can build almost anything on the web.",
    emoji: "🧱",
    bg: "linear-gradient(180deg, #111827 0%, #3730a3 55%, #6366f1 100%)",
  },
  {
    image: "/demo/planner/ob-bones-skin-brain.png",
    caption: "Bones. Skin. Brain. 🦴",
    sub: "HTML is the bones. CSS is the skin. JavaScript is the brain.",
    narration:
      "Think of it like a body. HTML is the bones, the structure. CSS is the skin, the colours and style. And JavaScript is the brain, the part that makes things actually happen when you tap.",
    emoji: "🧠",
    bg: "linear-gradient(180deg, #0f172a 0%, #7c3aed 55%, #ec4899 100%)",
  },
  {
    image: "/demo/planner/ob-overwhelmed.png",
    caption: "Too much to remember 😵",
    sub: "Homework, practice, chores. Your brain is juggling ten things.",
    narration:
      "Now, a problem you know well. Homework here, practice there, chores everywhere. Your brain is juggling ten things at once and dropping half of them. What if one app could hold it all?",
    emoji: "😵",
    bg: "linear-gradient(180deg, #1f2937 0%, #b91c1c 60%, #f59e0b 100%)",
  },
  {
    image: "/demo/planner/ob-one-planner.png",
    caption: "One planner fixes it 🗓️",
    sub: "You pick it, build it, and use it. A real app, made by you.",
    narration:
      "That is what you are building today. Your own planner app. You choose which one, you code it step by step, and by the end you have a real, working app that you actually use.",
    emoji: "🗓️",
    bg: "linear-gradient(180deg, #052e2b 0%, #0f766e 55%, #2dd4bf 100%)",
  },
  {
    image: "/demo/planner/ob-your-turn.png",
    caption: "Your turn to build 🚀",
    sub: "Change a little, press Run, watch it come alive in the phone.",
    narration:
      "Every step, you change a little code and press Run, and watch it come alive in the phone on the right. Ready? Let's build your planner.",
    emoji: "🚀",
    bg: "linear-gradient(180deg, #0b1020 0%, #4338ca 50%, #22d3ee 100%)",
  },
];

export const PLANNER_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🏷️", label: "HTML Tags" },
  { icon: "📋", label: "Lists & Rows" },
  { icon: "🎨", label: "CSS Style" },
  { icon: "🔘", label: "Buttons & Events" },
  { icon: "🧩", label: "Build the DOM" },
  { icon: "🧠", label: "Remembering" },
  { icon: "🚀", label: "Ship It" },
];
