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
/**
 * `key` is the lesson's art prefix. Every slide's image path is DERIVED from it
 * and the slide's position — `/tiny/doodle/<key>-<n>.jpg` — the exact name
 * scripts/generate-doodle-art.ts writes, so art and copy can never drift apart
 * and there is no per-slide path to mistype. A missing file falls back to the
 * gradient placeholder (RoboOnboardingOverlay's onError), so this is safe to
 * land before the art does.
 */
const deck = (key: string, rows: [string, string, string][], cta: string): RoboSlide[] =>
  rows.map(([emoji, caption, narration], i) => ({
    image: `/tiny/doodle/${key}-${i + 1}.jpg`,
    emoji, caption, narration, bg: BG[i % BG.length],
    cta: i === rows.length - 1 ? cta : "Next →",
  }));

// Redesign Part B, Lesson 3 opening: three slides with chosen pictures.
export const DOODLE_L3_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/l3-5.jpg", emoji: "🎪", bg: BG[0], cta: "Next →",
    caption: "Guests draw new pictures.", narration: "Guests at the Expo will draw NEW pictures. Is your AI ready?" },
  { image: "/tiny/doodle/beats/l3-become-the-tester.jpg", emoji: "✨", bg: BG[1], cta: "Next →",
    caption: "A new drawing is a real test.", narration: "A card from the tray is not a test. It has seen that one!" },
  { image: "/tiny/doodle/l3-4.jpg", emoji: "📓", bg: BG[3], cta: "Open the test pad 🧪",
    caption: "Write down what really happens.", narration: "You taught your AI with your cards. Now test it with new ones." },
];
export const DOODLE_L3_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✨", label: "A New Test" }, { icon: "📓", label: "Say What Happened" }, { icon: "🤔", label: "The Tricky List" },
];

// Redesign Part B, Lesson 4 opening: three slides with chosen pictures.
export const DOODLE_L4_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/l4-3.jpg", emoji: "🙃", bg: BG[0], cta: "Next →",
    caption: "It said circle!", narration: "Oh no! A guest drew a triangle upside down. My AI said CIRCLE!" },
  { image: "/tiny/doodle/beats/l4-the-guest-draws-differently.jpg", emoji: "🔺", bg: BG[1], cta: "Next →",
    caption: "Same shape, new way.", narration: "A triangle upside down is still a triangle." },
  { image: "/tiny/doodle/beats/l4-changed-for-a-reason.jpg", emoji: "🤔", bg: BG[3], cta: "Try to fool it 🃏",
    caption: "Did your AI ever see one upside down?", narration: "Your AI passed your fair test. But guests draw in many ways." },
];
export const DOODLE_L4_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔺", label: "Same Shape, New Way" }, { icon: "🃏", label: "Try to Fool It" }, { icon: "🤔", label: "The Tricky List" },
];

// Redesign Part B, Lesson 5 "Fix It!" opening: three slides with chosen pictures.
// (The old "mixed-up tray" deck moves to Lesson 6 with that lesson's rewrite.)
export const DOODLE_L5_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/beats/l3-confusion-card.jpg", emoji: "🤔", bg: BG[0], cta: "Next →",
    caption: "Let's fix one!", narration: "Look at your Tricky List. Can we fix the upside-down triangles?" },
  { image: "/tiny/doodle/beats/l4-add-with-a-purpose.jpg", emoji: "🔺", bg: BG[1], cta: "Next →",
    caption: "Teach it a new kind.", narration: "Last time your AI was fooled. It never saw one upside down." },
  { image: "/tiny/doodle/l4-5.jpg", emoji: "✅", bg: BG[3], cta: "Let's fix it ✅",
    caption: "Then test it again.", narration: "If it gets them right, you stamp it fixed!" },
];
export const DOODLE_L5_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔺", label: "A New Kind" }, { icon: "⚡", label: "Teach Again" }, { icon: "✅", label: "Fixed!" },
];

// Redesign Part B, Lesson 6 "The Sneaky Wrong Card": three slides with chosen
// pictures (two painted for it, one from the old mixed-up-tray art).
export const DOODLE_L6_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/beats/l6-silly-guesses.jpg", emoji: "🤪", bg: BG[0], cta: "Next →",
    caption: "Silly guesses!", narration: "My AI says circle to my triangles! Silly!" },
  { image: "/tiny/doodle/beats/l5-inspect-before-repair.jpg", emoji: "🔎", bg: BG[1], cta: "Next →",
    caption: "One card is in the wrong tray.", narration: "Look! A triangle is in the circle tray." },
  { image: "/tiny/doodle/beats/l6-wobbly-is-ok.jpg", emoji: "✅", bg: BG[3], cta: "Find the sneaky card 🔎",
    caption: "Wobbly is OK. Wrong tray is not.", narration: "You fixed your AI with good cards. What if a card is wrong?" },
];
export const DOODLE_L6_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🔎", label: "The Wrong Tray" }, { icon: "🔺", label: "Wobbly Is OK" }, { icon: "⚡", label: "Teach Again" },
];

// Redesign Part B, Lesson 7 "Things It Never Learned": three slides, pictures
// painted for them (scripts/generate-doodle-lesson-art.ts, "redesign").
// The old "make drawings do something" deck becomes Lesson 8's material.
export const DOODLE_L7_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/beats/l7-a-cloud.jpg", emoji: "☁️", bg: BG[0], cta: "Next →",
    caption: "A cloud?!", narration: "A guest drew a cloud. My AI said CIRCLE! A cloud is not a circle!" },
  { image: "/tiny/doodle/beats/l7-three-answers.jpg", emoji: "🚫", bg: BG[1], cta: "Next →",
    caption: "It has two answers. You have three.", narration: "Your AI knows two shapes: ⭕ and 🔺. You know one more answer." },
  { image: "/tiny/doodle/beats/l7-say-neither.jpg", emoji: "🙋", bg: BG[3], cta: "Sort the cards 🚫",
    caption: "You can say: Neither!", narration: "Not a circle. Not a triangle. You say: Neither!" },
];
export const DOODLE_L7_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "🚫", label: "Neither" }, { icon: "🙋", label: "You Decide" }, { icon: "🤔", label: "The Tricky List" },
];

// Redesign Part B, Lesson 8 "Make It Do Something": three slides. Slide 1 is
// the old L7 art (a circle card, a world with a fish); slides 2 and 3 were
// painted for it. The old "studio swap" deck becomes Lesson 9's material.
export const DOODLE_L8_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/beats/l7-signals-need-a-response.jpg", emoji: "🌊", bg: BG[0], cta: "Next →",
    caption: "Draw ⭕ and it moves!", narration: "Guests love it when things move! Let's make your stand react." },
  { image: "/tiny/doodle/beats/l8-first-you-check.jpg", emoji: "✅", bg: BG[1], cta: "Next →",
    caption: "First you check. Then it moves.", narration: "Your AI guesses. You check. Then your blocks make the world move." },
  { image: "/tiny/doodle/beats/l8-catch-a-wrong-guess.jpg", emoji: "❌", bg: BG[3], cta: "Pick your worlds 🌍",
    caption: "Catch a wrong guess. Nothing moves.", narration: "A wrong guess? Tap ❌. Your world stays still." },
];
export const DOODLE_L8_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✅", label: "When I Check, It Moves" }, { icon: "🧩", label: "Your Blocks" }, { icon: "❌", label: "Catch a Wrong Guess" },
];
// Redesign Part B, Lesson 9 "A Friend's Turn": three slides. Slides 1 and 2 are
// the old studio-swap art (a friend's hand drawing; Concy keeping quiet while
// the maker watches); slide 3 was painted for it.
export const DOODLE_L9_SLIDES: RoboSlide[] = [
  { image: "/tiny/doodle/beats/l8-fresh-hand-fresh-test.jpg", emoji: "✏️", bg: BG[0], cta: "Next →",
    caption: "A friend draws in their own way.", narration: "Tomorrow is the Expo! Let a friend try your AI first." },
  { image: "/tiny/doodle/beats/l8-let-another-person-try.jpg", emoji: "🤫", bg: BG[1], cta: "Next →",
    caption: "Watch. Don't help their hand.", narration: "Let your friend draw. You watch, and you check." },
  { image: "/tiny/doodle/beats/l9-star-one-for-the-expo.jpg", emoji: "⭐", bg: BG[3], cta: "See Sam's drawings ✏️",
    caption: "Pick the best one to show the guests!", narration: "Your Tricky List gets a star for the Expo." },
];
export const DOODLE_L9_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✏️", label: "A Friend's Turn" }, { icon: "⚡", label: "Teach It One More" }, { icon: "⭐", label: "Star One" },
];
export const DOODLE_L10_SLIDES = deck("l10", [
  ["🎪", "Expo day.", "Your creation becomes an exhibit. You make one final change and test it."],
  ["✏️", "One change that makes it yours.", "Change an action, move a signal, or swap the two. Keep both signals working."],
  ["🧑‍🤝‍🧑", "A final visitor.", "Each supported shape, then something outside. Keep the real results."],
  ["🎤", "Show, explain, repair.", "One example. One limit. One small code surprise, fixed on a copy."],
  ["🔒", "Approved, then shared.", "An adult approves who can open it. A link only when it really works."],
], "Open the Expo 🎪");
export const DOODLE_L10_CONCEPT_CHIPS: OnboardingChip[] = [
  { icon: "✅", label: "A Checked Signal Is an Event" }, { icon: "🔎", label: "Find the First Mismatch" }, { icon: "🏷️", label: "Say What I Made" },
];
