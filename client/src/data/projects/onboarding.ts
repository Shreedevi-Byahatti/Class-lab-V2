/**
 * Per-project onboarding registry. Maps a projectId to the data the shared
 * onboarding overlay needs (slides + chips + lesson-specific labels). Adding a
 * lesson's onboarding is now just a registry entry, no overlay code changes.
 */
import { ROBO_SLIDES, ROBO_CONCEPT_CHIPS, type RoboSlide } from "./robo-big-day-out-slides";
import { TINY_SLIDES, TINY_CONCEPT_CHIPS } from "./tiny-l1-signal-slides";
import { TINY_L2_SLIDES, TINY_L2_CONCEPT_CHIPS } from "./tiny-l2-kitchen-slides";
import { TINY_L3_SLIDES, TINY_L3_CONCEPT_CHIPS } from "./tiny-l3-loops-slides";
import { TINY_L4_SLIDES, TINY_L4_CONCEPT_CHIPS } from "./tiny-l4-events-slides";
import { TINY_L5_SLIDES, TINY_L5_CONCEPT_CHIPS } from "./tiny-l5-conditionals-slides";
import { TINY_L6_SLIDES, TINY_L6_CONCEPT_CHIPS } from "./tiny-l6-variables-slides";
import { TINY_L7_SLIDES, TINY_L7_CONCEPT_CHIPS } from "./tiny-l7-nested-slides";
import { TINY_L8_SLIDES, TINY_L8_CONCEPT_CHIPS } from "./tiny-l8-combine-slides";
import { TINY_L9_SLIDES, TINY_L9_CONCEPT_CHIPS } from "./tiny-l9-synthesis-slides";
import { PIZZA_SLIDES, PIZZA_CONCEPT_CHIPS } from "./pizza-fractions-slides";
import { BLIP_L1_SLIDES, BLIP_L1_CONCEPT_CHIPS } from "./blip-l1-hatch-slides";
import { DOODLE_L1_SLIDES, DOODLE_L1_CONCEPT_CHIPS } from "./doodle-l1-two-jobs-slides";
import { DOODLE_M8L1_SLIDES, DOODLE_M8L1_CONCEPT_CHIPS } from "./doodle-l1-meet-ai-slides";
import { DOODLE_M8L2_SLIDES, DOODLE_M8L2_CONCEPT_CHIPS } from "./doodle-l2-make-examples-slides";
import { DOODLE_M8L3_SLIDES, DOODLE_M8L3_CONCEPT_CHIPS } from "./doodle-l3-how-it-answers-slides";
import { DOODLE_M8L4_SLIDES, DOODLE_M8L4_CONCEPT_CHIPS } from "./doodle-l4-find-where-slides";
import { DOODLE_M8L5_SLIDES, DOODLE_M8L5_CONCEPT_CHIPS } from "./doodle-l5-make-better-slides";
import { DOODLE_L2_SLIDES, DOODLE_L2_CONCEPT_CHIPS } from "./doodle-l2-teach-it-slides";
import { DOODLE_L3_SLIDES, DOODLE_L3_CONCEPT_CHIPS, DOODLE_L4_SLIDES, DOODLE_L4_CONCEPT_CHIPS, DOODLE_L5_SLIDES, DOODLE_L5_CONCEPT_CHIPS, DOODLE_L6_SLIDES, DOODLE_L6_CONCEPT_CHIPS, DOODLE_L7_SLIDES, DOODLE_L7_CONCEPT_CHIPS, DOODLE_L8_SLIDES, DOODLE_L8_CONCEPT_CHIPS, DOODLE_L9_SLIDES, DOODLE_L9_CONCEPT_CHIPS, DOODLE_L10_SLIDES, DOODLE_L10_CONCEPT_CHIPS } from "./doodle-l3-l6-slides";
import { BLIP_L2_SLIDES, BLIP_L2_CONCEPT_CHIPS } from "./blip-l2-feed-it-slides";
import { BLIP_L3_SLIDES, BLIP_L3_CONCEPT_CHIPS } from "./blip-l3-train-test-slides";
import { BLIP_L4_SLIDES, BLIP_L4_CONCEPT_CHIPS } from "./blip-l4-new-eyes-slides";
import { BLIP_L5_SLIDES, BLIP_L5_CONCEPT_CHIPS } from "./blip-l5-break-it-slides";
import { BLIP_L6_SLIDES, BLIP_L6_CONCEPT_CHIPS } from "./blip-l6-unfair-slides";
import { BLIP_L7_SLIDES, BLIP_L7_CONCEPT_CHIPS } from "./blip-l7-ghosts-slides";
import { BLIP_L8_SLIDES, BLIP_L8_CONCEPT_CHIPS } from "./blip-l8-ghost-map-slides";
import { BLIP_L9_SLIDES, BLIP_L9_CONCEPT_CHIPS } from "./blip-l9-drop-day-slides";
import { VOICE_L1_SLIDES, VOICE_L1_CONCEPT_CHIPS } from "./voice-l1-hatchs-voice-slides";
import { VOICE_L2_SLIDES, VOICE_L2_CONCEPT_CHIPS } from "./voice-l2-say-what-slides";
import { VOICE_L3_SLIDES, VOICE_L3_CONCEPT_CHIPS } from "./voice-l3-context-slides";
import { VOICE_L4_SLIDES, VOICE_L4_CONCEPT_CHIPS } from "./voice-l4-check-slides";
import { VOICE_L5_SLIDES, VOICE_L5_CONCEPT_CHIPS } from "./voice-l5-sounds-right-slides";
import { VOICE_L6_SLIDES, VOICE_L6_CONCEPT_CHIPS } from "./voice-l6-rules-slides";
import { VOICE_L7_SLIDES, VOICE_L7_CONCEPT_CHIPS } from "./voice-l7-break-repair-slides";
import { VOICE_L8_SLIDES, VOICE_L8_CONCEPT_CHIPS } from "./voice-l8-learner-slides";
import { CANDY_SLIDES, CANDY_CONCEPT_CHIPS } from "./candy-shop-combos-slides";
import { WORLDCUP_SLIDES, WORLDCUP_CONCEPT_CHIPS } from "./world-cup-penalties-slides";
import { ARCHERY_SLIDES, ARCHERY_CHIPS } from "./archery-slides";
import { TTM_SLIDES, TTM_CHIPS } from "./times-table-machine-slides";
import { AGENT_L1_SLIDES, AGENT_L1_CHIPS } from "./agent-l1-slides";
import { AGENT_L2_SLIDES, AGENT_L2_CHIPS } from "./agent-l2-slides";
import { ROBO_JR_SLIDES, ROBO_JR_CONCEPT_CHIPS } from "./robo-junior-slides";
import { TOWER_SLIDES, TOWER_CONCEPT_CHIPS } from "./maya-tower-crew-slides";
import { BRIDGE_SLIDES, BRIDGE_CONCEPT_CHIPS } from "./bridge-builder-slides";
import { COORD_G5_SLIDES, COORD_G5_CONCEPT_CHIPS } from "./coord-city-g5-slides";
import { COORD_G6_SLIDES, COORD_G6_CONCEPT_CHIPS } from "./coord-city-g6-slides";
import { PROB_SLIDES, PROB_CONCEPT_CHIPS } from "./probability-claims-g7-slides";
import { LINEAR_SLIDES, LINEAR_CONCEPT_CHIPS } from "./linear-plans-g8-slides";
import type { OnboardingChip } from "@/components/workspace/RoboOnboardingOverlay";

export type Onboarding = {
  slides: RoboSlide[];
  chips: OnboardingChip[];
  titleEmoji: string;
  kicker: string;
  storyLabel: string;
  ctaLabel: string;
  /** Optional narrated intro video (public path). When set, it REPLACES the
   *  storyboard slides in the onboarding — one consistent explainer instead of
   *  a teacher-narrated slide deck. Falls back to slides if the video fails. */
  introVideo?: string;
};

const ROBO: Onboarding = {
  slides: ROBO_SLIDES,
  chips: ROBO_CONCEPT_CHIPS,
  titleEmoji: "🚀",
  kicker: "New Project",
  storyLabel: "Robo's Story",
  ctaLabel: "Let's go save Robo! 🚀",
  // introVideo intentionally NOT set here yet: the robo intro video is a
  // separate change (own PR + review) — comic work must not alter live robo.
};

const TINY: Onboarding = {
  slides: TINY_SLIDES,
  chips: TINY_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Tiny's Story",
  ctaLabel: "Let's help Tiny! 🐭",
};

const TINY_L2: Onboarding = {
  slides: TINY_L2_SLIDES,
  chips: TINY_L2_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Kitchen Floor",
  ctaLabel: "Let's make a plan! 🐭",
};

const TINY_L3: Onboarding = {
  slides: TINY_L3_SLIDES,
  chips: TINY_L3_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Across the Living Room",
  ctaLabel: "Let's make a loop! 🐭",
};

const TINY_L4: Onboarding = {
  slides: TINY_L4_SLIDES,
  chips: TINY_L4_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Dripping Sink",
  ctaLabel: "Let's dodge the drips! 🐭",
};

const TINY_L5: Onboarding = {
  slides: TINY_L5_SLIDES,
  chips: TINY_L5_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Past the Cat",
  ctaLabel: "Let's sneak past! 🐭",
};

const TINY_L6: Onboarding = {
  slides: TINY_L6_SLIDES,
  chips: TINY_L6_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Crumbs for the Road",
  ctaLabel: "Let's count some crumbs! 🐭",
};

const TINY_L7: Onboarding = {
  slides: TINY_L7_SLIDES,
  chips: TINY_L7_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "Through the Leaves",
  ctaLabel: "Let's climb the leaves! 🐭",
};

const TINY_L8: Onboarding = {
  slides: TINY_L8_SLIDES,
  chips: TINY_L8_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Great Stairs",
  ctaLabel: "Let's combine our powers! 🐭",
};

const TINY_L9: Onboarding = {
  slides: TINY_L9_SLIDES,
  chips: TINY_L9_CONCEPT_CHIPS,
  titleEmoji: "🐭",
  kicker: "New Lesson",
  storyLabel: "The Last Stretch",
  ctaLabel: "Let's finish the journey! 🐭",
};

const PIZZA: Onboarding = {
  slides: PIZZA_SLIDES,
  chips: PIZZA_CONCEPT_CHIPS,
  titleEmoji: "🍕",
  kicker: "A warm, cheesy fraction adventure",
  storyLabel: "Nonna's Fraction Pizzeria",
  ctaLabel: "Put on the apron! 🧑‍🍳",
};

const CANDY: Onboarding = {
  slides: CANDY_SLIDES,
  chips: CANDY_CONCEPT_CHIPS,
  titleEmoji: "🍬",
  kicker: "A sweet number-bond adventure",
  storyLabel: "Tiny's Candy Festival",
  ctaLabel: "Open the shop! 🍬",
};

const WORLDCUP: Onboarding = {
  slides: WORLDCUP_SLIDES,
  chips: WORLDCUP_CONCEPT_CHIPS,
  titleEmoji: "⚽",
  kicker: "Code every kick, win the World Cup",
  storyLabel: "World Cup Shootout",
  ctaLabel: "Take the first kick! ⚽",
};

const ARCHERY: Onboarding = {
  slides: ARCHERY_SLIDES,
  chips: ARCHERY_CHIPS,
  titleEmoji: "",
  kicker: "Train the world's greatest marksman",
  storyLabel: "Hawkeye: One Night to Save the City",
  ctaLabel: "Pick up the bow",
};

// Story-led like Hawkeye: same storyboard shape, CTA in the story's own words.
const TTM: Onboarding = {
  slides: TTM_SLIDES,
  chips: TTM_CHIPS,
  titleEmoji: "",
  kicker: "Code a machine that never gets tired",
  storyLabel: "The Times-Table Machine",
  ctaLabel: "Switch it on",
};

// Quiz Master (Grades 6-8, M7 L1 "Ask It Anything"). Mission is the CTA; painted
// US art (Ms. Carter), 2026-10-27.
const AGENT_L1: Onboarding = {
  slides: AGENT_L1_SLIDES,
  chips: AGENT_L1_CHIPS,
  titleEmoji: "",
  kicker: "Today: your code talks to an AI. Can you trust what it says?",
  storyLabel: "Quiz Master",
  ctaLabel: "Start",
};

// Quiz Master M7 L2. Art is a labelled placeholder until painted.
const AGENT_L2: Onboarding = {
  slides: AGENT_L2_SLIDES,
  chips: AGENT_L2_CHIPS,
  titleEmoji: "",
  kicker: "Today: find out what Mrs. Iyer needs, then save it as Quiz Master's rules",
  storyLabel: "Quiz Master",
  ctaLabel: "Start",
};

const ROBO_JR: Onboarding = {
  slides: ROBO_JR_SLIDES,
  chips: ROBO_JR_CONCEPT_CHIPS,
  titleEmoji: "🚀",
  kicker: "New Lesson",
  storyLabel: "Fix Robo's Rocket",
  ctaLabel: "Let's fix the rocket! 🚀",
};

const TOWER: Onboarding = {
  slides: TOWER_SLIDES,
  chips: TOWER_CONCEPT_CHIPS,
  titleEmoji: "🏗️",
  kicker: "Opening day at the building site",
  storyLabel: "Maya's Tower Crew",
  ctaLabel: "Start the crane! 🏗️",
};

const BRIDGE: Onboarding = {
  slides: BRIDGE_SLIDES,
  chips: BRIDGE_CONCEPT_CHIPS,
  titleEmoji: "🌉",
  kicker: "The bridge is out",
  storyLabel: "Bridge-Builder",
  ctaLabel: "Start building! 🌉",
};

const COORD_G5: Onboarding = {
  slides: COORD_G5_SLIDES,
  chips: COORD_G5_CONCEPT_CHIPS,
  titleEmoji: "🗺️",
  kicker: "A parcel to deliver",
  storyLabel: "Meet Me Here",
  ctaLabel: "Let's find it! 🛵",
};

const COORD_G6: Onboarding = {
  slides: COORD_G6_SLIDES,
  chips: COORD_G6_CONCEPT_CHIPS,
  titleEmoji: "🧭",
  kicker: "Every direction now",
  storyLabel: "Every Direction",
  ctaLabel: "Let's explore! 🧭",
};

const PROB: Onboarding = {
  slides: PROB_SLIDES,
  chips: PROB_CONCEPT_CHIPS,
  titleEmoji: "🪙",
  kicker: "Put a number on something that has not happened yet",
  storyLabel: "Is This Coin Lying to You?",
  ctaLabel: "Make the call 🪙",
};

// Module 8 L1 (batch 8.1): a developer-only simulation preview.
const VOICE_L1: Onboarding = {
  slides: VOICE_L1_SLIDES,
  chips: VOICE_L1_CONCEPT_CHIPS,
  titleEmoji: "💬",
  kicker: "A machine that writes words, run by your Buddy Card",
  storyLabel: "Hatch's Voice",
  ctaLabel: "Find out 🔍",
};

// Module 8 L2 (batch 8.3): a developer-only simulation preview.
const VOICE_L2: Onboarding = {
  slides: VOICE_L2_SLIDES,
  chips: VOICE_L2_CONCEPT_CHIPS,
  titleEmoji: "🎯",
  kicker: "A clear request: who it is for, the topic, and what to do",
  storyLabel: "Say What You Need",
  ctaLabel: "Find out 🔍",
};

// Module 8 L3 (batch 8.3): a developer-only simulation preview.
const VOICE_L3: Onboarding = {
  slides: VOICE_L3_SLIDES,
  chips: VOICE_L3_CONCEPT_CHIPS,
  titleEmoji: "🎒",
  kicker: "Give the buddy the notes its job needs, and nothing private",
  storyLabel: "Give It Context",
  ctaLabel: "Find out 🔍",
};

// Module 8 L4 (batch 8.4): a developer-only simulation preview.
const VOICE_L4: Onboarding = {
  slides: VOICE_L4_SLIDES,
  chips: VOICE_L4_CONCEPT_CHIPS,
  titleEmoji: "🔎",
  kicker: "Check one claim at a time, against the notes",
  storyLabel: "Check It",
  ctaLabel: "Find out 🔍",
};

// Module 8 L5 (batch 8.4): a developer-only simulation preview.
const VOICE_L5: Onboarding = {
  slides: VOICE_L5_SLIDES,
  chips: VOICE_L5_CONCEPT_CHIPS,
  titleEmoji: "🎭",
  kicker: "Sure is not the same as right: check what sounds convincing",
  storyLabel: "Sounds Right?",
  ctaLabel: "Find out 🔍",
};

// Module 8 L6 (batch 8.5): a developer-only simulation preview.
const VOICE_L6: Onboarding = {
  slides: VOICE_L6_SLIDES,
  chips: VOICE_L6_CONCEPT_CHIPS,
  titleEmoji: "📏",
  kicker: "Rules are guidance: test them in real chats",
  storyLabel: "Set the Rules",
  ctaLabel: "Find out 🔍",
};

// Module 8 L7 and L8 (batch 8.6): developer-only simulation previews.
const VOICE_L7: Onboarding = {
  slides: VOICE_L7_SLIDES,
  chips: VOICE_L7_CONCEPT_CHIPS,
  titleEmoji: "🔧",
  kicker: "Test it hard, repair one thing, test again",
  storyLabel: "Break and Repair",
  ctaLabel: "Find out 🔍",
};
const VOICE_L8: Onboarding = {
  slides: VOICE_L8_SLIDES,
  chips: VOICE_L8_CONCEPT_CHIPS,
  titleEmoji: "🎓",
  kicker: "Your own test, as a new learner: a self-review",
  storyLabel: "The Learner Test",
  ctaLabel: "Find out 🔍",
};

const BLIP_L1: Onboarding = {
  slides: BLIP_L1_SLIDES,
  chips: BLIP_L1_CONCEPT_CHIPS,
  titleEmoji: "📦",
  kicker: "A machine you teach with examples, not rules",
  storyLabel: "The Hatch",
  // The last slide asks "How can we teach it…?" after the crate is already
  // open (slide 1 opens it), so the button answers the question instead.
  ctaLabel: "Find out 🔍",
};

// Lessons two to five each open on their own storyboard, the way the tiny
// module does, instead of the generic intro card: a child who arrives at
// "Build My Dataset" should meet the drop, not a bullet list.
const BLIP_L2: Onboarding = {
  slides: BLIP_L2_SLIDES,
  chips: BLIP_L2_CONCEPT_CHIPS,
  titleEmoji: "🗂️",
  kicker: "You choose which examples go in",
  storyLabel: "Build My Dataset",
  ctaLabel: "Start sorting 🗂️",
};

const BLIP_L3: Onboarding = {
  slides: BLIP_L3_SLIDES,
  chips: BLIP_L3_CONCEPT_CHIPS,
  titleEmoji: "🧪",
  kicker: "Keep test drawings apart, then count every row",
  storyLabel: "A Fair Test",
  ctaLabel: "Start the test 🧪",
};

const BLIP_L4: Onboarding = {
  slides: BLIP_L4_SLIDES,
  chips: BLIP_L4_CONCEPT_CHIPS,
  titleEmoji: "👀",
  kicker: "Will it work on somebody else's drawings?",
  storyLabel: "New Eyes",
  ctaLabel: "Find out 👀",
};

const BLIP_L5: Onboarding = {
  slides: BLIP_L5_SLIDES,
  chips: BLIP_L5_CONCEPT_CHIPS,
  titleEmoji: "🕵️",
  kicker: "Break a practice copy, never My Hatch",
  storyLabel: "Break and Repair",
  ctaLabel: "Find out 🛠️",
};

const BLIP_L6: Onboarding = {
  slides: BLIP_L6_SLIDES,
  chips: BLIP_L6_CONCEPT_CHIPS,
  titleEmoji: "⚖️",
  kicker: "Score each style on its own",
  storyLabel: "Who Is Missing?",
  ctaLabel: "Find out ⚖️",
};

const BLIP_L7: Onboarding = {
  slides: BLIP_L7_SLIDES,
  chips: BLIP_L7_CONCEPT_CHIPS,
  titleEmoji: "👻",
  kicker: "A close match can still be the wrong name",
  storyLabel: "Ghosts in Its Eyes",
  ctaLabel: "Find out 👻",
};

const BLIP_L8: Onboarding = {
  slides: BLIP_L8_SLIDES,
  chips: BLIP_L8_CONCEPT_CHIPS,
  titleEmoji: "🗺️",
  kicker: "Map where My Hatch needs care",
  storyLabel: "The Ghost Map",
  ctaLabel: "Find out 🗺️",
};

const BLIP_L9: Onboarding = {
  slides: BLIP_L9_SLIDES,
  chips: BLIP_L9_CONCEPT_CHIPS,
  titleEmoji: "🎪",
  kicker: "Show what it does, and say its limits",
  storyLabel: "Drop Day",
  ctaLabel: "Find out 🎪",
};

const LINEAR: Onboarding = {
  slides: LINEAR_SLIDES,
  chips: LINEAR_CONCEPT_CHIPS,
  titleEmoji: "📱",
  kicker: "Two plans. One cousin waiting on you.",
  storyLabel: "Two Plans, One Choice",
  ctaLabel: "Pick her plan 📱",
};

// Teach the Machine (Grades 1-2): the Doodle Studio storyboards.
const DOODLE_L1: Onboarding = {
  slides: DOODLE_L1_SLIDES,
  chips: DOODLE_L1_CONCEPT_CHIPS,
  titleEmoji: "🎨",
  kicker: "My AI learns from pictures",
  storyLabel: "The Doodle Studio",
  ctaLabel: "Let’s begin →",
};
const DOODLE_M8L1: Onboarding = {
  slides: DOODLE_M8L1_SLIDES,
  chips: DOODLE_M8L1_CONCEPT_CHIPS,
  titleEmoji: "🎪",
  kicker: "Meet AI for the first time",
  storyLabel: "The Doodle Expo",
  ctaLabel: "Let’s begin →",
};
const DOODLE_M8L2: Onboarding = {
  slides: DOODLE_M8L2_SLIDES,
  chips: DOODLE_M8L2_CONCEPT_CHIPS,
  titleEmoji: "🖍️",
  kicker: "Make my own picture AI",
  storyLabel: "The Doodle Expo",
  ctaLabel: "Let’s begin →",
};
const DOODLE_M8L3: Onboarding = {
  slides: DOODLE_M8L3_SLIDES,
  chips: DOODLE_M8L3_CONCEPT_CHIPS,
  titleEmoji: "🔍",
  kicker: "Test my picture AI fairly",
  storyLabel: "The Doodle Expo",
  ctaLabel: "Let’s begin →",
};
const DOODLE_M8L4: Onboarding = {
  slides: DOODLE_M8L4_SLIDES,
  chips: DOODLE_M8L4_CONCEPT_CHIPS,
  titleEmoji: "🕵️",
  kicker: "Find where my picture AI goes wrong",
  storyLabel: "The Doodle Expo",
  ctaLabel: "Let’s begin →",
};
const DOODLE_M8L5: Onboarding = {
  slides: DOODLE_M8L5_SLIDES,
  chips: DOODLE_M8L5_CONCEPT_CHIPS,
  titleEmoji: "🛠️",
  kicker: "Help my picture AI, and check",
  storyLabel: "The Doodle Expo",
  ctaLabel: "Let’s begin →",
};
const DOODLE_L2: Onboarding = {
  slides: DOODLE_L2_SLIDES,
  chips: DOODLE_L2_CONCEPT_CHIPS,
  titleEmoji: "✏️",
  kicker: "Your drawings become teaching cards",
  storyLabel: "The Doodle Studio",
  ctaLabel: "Start drawing ✏️",
};

const doodleDeck = (slides: typeof DOODLE_L3_SLIDES, chips: typeof DOODLE_L3_CONCEPT_CHIPS, titleEmoji: string, kicker: string, ctaLabel: string): Onboarding =>
  ({ slides, chips, titleEmoji, kicker, storyLabel: "The Doodle Studio", ctaLabel });
const DOODLE_L3 = doodleDeck(DOODLE_L3_SLIDES, DOODLE_L3_CONCEPT_CHIPS, "🔍", "Test it with new drawings", "Open the test pad 🧪");
const DOODLE_L4 = doodleDeck(DOODLE_L4_SLIDES, DOODLE_L4_CONCEPT_CHIPS, "🙃", "Can a new way fool your AI?", "Try to fool it 🃏");
const DOODLE_L5 = doodleDeck(DOODLE_L5_SLIDES, DOODLE_L5_CONCEPT_CHIPS, "✅", "Fix a tricky one", "Let's fix it ✅");
const DOODLE_L7 = doodleDeck(DOODLE_L7_SLIDES, DOODLE_L7_CONCEPT_CHIPS, "🚫", "Things it never learned", "Sort the cards 🚫");
const DOODLE_L8 = doodleDeck(DOODLE_L8_SLIDES, DOODLE_L8_CONCEPT_CHIPS, "🌍", "Make your stand move", "Pick your worlds 🌍");
const DOODLE_L9 = doodleDeck(DOODLE_L9_SLIDES, DOODLE_L9_CONCEPT_CHIPS, "✏️", "A friend tries your AI", "See Sam's drawings ✏️");
const DOODLE_L10 = doodleDeck(DOODLE_L10_SLIDES, DOODLE_L10_CONCEPT_CHIPS, "🎪", "Expo day", "Open the Expo 🎪");
const DOODLE_L6 = doodleDeck(DOODLE_L6_SLIDES, DOODLE_L6_CONCEPT_CHIPS, "🔎", "Find the card in the wrong tray", "Find the sneaky card 🔎");

/** Returns the onboarding for a project, or null if it has none. */
export function getOnboarding(projectId: string): Onboarding | null {
  if (projectId === "doodle-l1-two-jobs") return DOODLE_L1;
  if (projectId === "doodle-l1-meet-ai") return DOODLE_M8L1;
  if (projectId === "doodle-l2-make-examples") return DOODLE_M8L2;
  if (projectId === "doodle-l3-how-it-answers") return DOODLE_M8L3;
  if (projectId === "doodle-l4-find-where") return DOODLE_M8L4;
  if (projectId === "doodle-l5-make-better") return DOODLE_M8L5;
  if (projectId === "doodle-l2-teach-it") return DOODLE_L2;
  if (projectId === "doodle-l3-tester") return DOODLE_L3;
  if (projectId === "doodle-l4-which-way-up") return DOODLE_L4;
  if (projectId === "doodle-l5-mixed-up-tray") return DOODLE_L5;
  if (projectId === "doodle-l6-mystery") return DOODLE_L6;
  if (projectId === "doodle-l7-make-it-do") return DOODLE_L7;
  if (projectId === "doodle-l8-studio-swap") return DOODLE_L8;
  if (projectId === "doodle-l9-ready-for-guests") return DOODLE_L9;
  if (projectId === "doodle-l10-expo") return DOODLE_L10;
  if (projectId === "maya-tower-crew") return TOWER;
  if (projectId === "bridge-builder") return BRIDGE;
  if (projectId === "coord-city-g5") return COORD_G5;
  if (projectId === "coord-city-g6") return COORD_G6;
  if (projectId === "robo-junior") return ROBO_JR;
  if (projectId.startsWith("robo-big-day-out")) return ROBO; // incl. the test copy
  if (projectId === "tiny-l1-signal") return TINY;
  if (projectId === "tiny-l2-kitchen") return TINY_L2;
  if (projectId === "tiny-l3-loops") return TINY_L3;
  if (projectId === "tiny-l4-events") return TINY_L4;
  if (projectId === "tiny-l5-conditionals") return TINY_L5;
  if (projectId === "tiny-l6-variables") return TINY_L6;
  if (projectId === "tiny-l7-nested") return TINY_L7;
  if (projectId === "tiny-l8-combine") return TINY_L8;
  if (projectId === "tiny-l9-synthesis") return TINY_L9;
  if (projectId === "pizza-fractions") return PIZZA;
  if (projectId === "candy-shop-combos") return CANDY;
  if (projectId === "world-cup-penalties") return WORLDCUP;
  if (projectId === "archery-game") return ARCHERY;
  if (projectId === "times-table-machine") return TTM;
  if (projectId === "agent-l1-full-command") return AGENT_L1;
  if (projectId === "agent-l2-structure") return AGENT_L2;
  if (projectId === "probability-claims-g7") return PROB;
  if (projectId === "blip-l1-hatch") return BLIP_L1;
  if (projectId === "voice-l1-hatchs-voice") return VOICE_L1;
  if (projectId === "voice-l2-say-what") return VOICE_L2;
  if (projectId === "voice-l3-context") return VOICE_L3;
  if (projectId === "voice-l4-check") return VOICE_L4;
  if (projectId === "voice-l5-sounds-right") return VOICE_L5;
  if (projectId === "voice-l6-rules") return VOICE_L6;
  if (projectId === "voice-l7-break-repair") return VOICE_L7;
  if (projectId === "voice-l8-learner") return VOICE_L8;
  if (projectId === "blip-l2-feed-it") return BLIP_L2;
  if (projectId === "blip-l3-train-test") return BLIP_L3;
  if (projectId === "blip-l4-new-eyes") return BLIP_L4;
  if (projectId === "blip-l5-break-it") return BLIP_L5;
  if (projectId === "blip-l6-unfair") return BLIP_L6;
  if (projectId === "blip-l7-ghosts") return BLIP_L7;
  if (projectId === "blip-l8-ghost-map") return BLIP_L8;
  if (projectId === "blip-l9-drop-day") return BLIP_L9;
  if (projectId === "linear-plans-g8") return LINEAR;
  return null;
}
