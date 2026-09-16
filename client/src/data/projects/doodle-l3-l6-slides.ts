/**
 * Onboarding storyboards for Teach the Machine lessons 3–6 (Grades 1–2).
 * Gradient + emoji placeholders until the studio art lands. Same RoboSlide
 * shape as every other deck; the mentor is named through ONE constant.
 */
import type { RoboSlide } from "./robo-big-day-out-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";
import { MENTOR_NAME } from "@/lib/doodleWorld";

const BG = [
  "linear-gradient(180deg, #1b1436 0%, #3a2a6b 55%, #7a5cc7 110%)",
  "linear-gradient(180deg, #102a3a 0%, #1e6f8a 55%, #5cc7d8 110%)",
  "linear-gradient(180deg, #2a1f10 0%, #7a4d1a 55%, #e0a33a 110%)",
  "linear-gradient(180deg, #14202a 0%, #2b5c6a 55%, #6fc0b0 110%)",
  "linear-gradient(180deg, #2b1030 0%, #7a2d6a 55%, #e07ab5 110%)",
];
const deck = (rows: [string, string, string][], cta: string): RoboSlide[] =>
  rows.map(([emoji, caption, narration], i) => ({ emoji, caption, narration, bg: BG[i % BG.length], cta: i === rows.length - 1 ? cta : "Next →" }));

export const DOODLE_L3_SLIDES = deck([
  ["🔍", "You taught it. Now test it.", `${MENTOR_NAME} has a question. What really happens with a drawing it has never seen?`],
  ["♻️", "A copy is not a new test.", "A card from the tray, with a new name, is still the same picture. A new drawing is new."],
  ["🧪", "Four fair tries.", "Two new circles. Two new triangles. The same learner for all four."],
  ["📓", "Keep the picture, not just a score.", "Some guesses match. Some may not. We keep what happened, and what we noticed."],
  ["🕵️", "Be a kind detective.", "We do not blame the person drawing. We say: I noticed. I wonder. What next?"],
], "Open the test pad 🧪");
export const DOODLE_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✨", label: "A New Test" }, { icon: "📓", label: "Say What Happened" }, { icon: "👀", label: "Guess, Then Check" },
];

export const DOODLE_L4_SLIDES = deck([
  ["🙃", "A triangle upside down.", "People do not draw everything the same way. Upside down is still a triangle."],
  ["🔄", "More copies, or more kinds?", "Two trays, same number of cards. One shows more ways up. Does that prove anything yet?"],
  ["🧪", "Test before you change.", "Draw a triangle upside down. See what the learner says NOW. That is your before."],
  ["➕", "Add one example with a reason.", "One upside-down triangle into the tray. One new circle. Then Teach a new version."],
  ["🔁", "Same drawings again. Then new ones.", "Did it change? Did it stay? Your record decides, not your hope."],
], "Start the investigation 🔎");
export const DOODLE_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔄", label: "Different Ways, Same Group" }, { icon: "✨", label: "A New Test" }, { icon: "📓", label: "Say What Happened" },
];

export const DOODLE_L5_SLIDES = deck([
  ["🕵️", "A card in the wrong tray.", "A label can be wrong. That is different from a wobbly drawing."],
  ["🏷️", "Find the misplaced cards.", "Two cards sit in the wrong tray. Move only those two."],
  ["🧰", "Practice on a spare copy first.", "A spare collection with one wrong label. Fix it. Your own learner is safe."],
  ["〰️", "Wobbly is not wrong.", "A wobbly triangle labelled TRIANGLE is right. A neat triangle labelled CIRCLE is wrong."],
  ["🔎", "Now check your own tray.", "Every card. Does the label say what you meant? Fix only what needs fixing."],
], "Open my tray 🔎");
export const DOODLE_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🕵️", label: "A Label Is a Choice" }, { icon: "⚡", label: "Saving Is Not Teaching" }, { icon: "📓", label: "Say What Happened" },
];

export const DOODLE_L6_SLIDES = deck([
  ["🚫", "Only two names.", "Your learner knows circle and triangle. What does it say to a cloud?"],
  ["🗄️", "Two drawers and a human tray.", "The tool has two drawers. You have a third choice the tool does not: neither."],
  ["☁️", "Try a cloud. Try a zigzag.", "Read what it really says. Does that name fit what you meant?"],
  ["🛑", "A guess is not a command.", "Nothing happens until a person checks. Use it, correct it, or choose neither."],
  ["🪧", "Tell a guest the limit.", "Two supported drawings. Other pictures may get a wrong guess. You can choose neither."],
], "Draw the mystery ☁️");
export const DOODLE_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🚫", label: "Two Names Cannot Name Everything" }, { icon: "👀", label: "Guess, Then Check" },
];
