// Module 8 server-side content (batch 8.0): the one vetted packet, the fixed
// option lists a card may use (D6: everything but the named wording slots is a
// pick), the practice cards and the exact L1-L3 prepared case texts (A5).
//
// The server looks packets up by id + version; a client never sends source
// text (P19). Packet status: drafted and fact-checked by Claude on 2026-10-13;
// a teacher reviews it before any live child use (A5 item 1). Every reference
// URL below was checked to resolve (HTTP 200) on 2026-10-13.

export type Sentence = { id: string; text: string; tags: string[]; ref: string };
export type Packet = {
  id: string;
  version: string;
  title: string;
  status: "drafted-teacher-review-pending" | "teacher-reviewed";
  /** True for a planted practice copy. Never offered for a child's own card. */
  practice: boolean;
  sentences: Sentence[];
  /** Topic words for the fake moderator's off-topic check (stub only). */
  topicWords: string[];
};

const W = "https://en.wikipedia.org/wiki/";

const PLANT_SENTENCES: Sentence[] = [
  { id: "S1", text: "A plant's roots hold it firmly in the soil.", tags: ["roots"], ref: `${W}Root` },
  { id: "S2", text: "Roots take in water and minerals from the soil.", tags: ["roots", "water"], ref: `${W}Root` },
  { id: "S3", text: "Tiny root hairs give the roots more surface to take in water.", tags: ["roots", "water"], ref: `${W}Root_hair` },
  { id: "S4", text: "The stem holds the plant up and carries water from the roots to the leaves.", tags: ["stem", "water"], ref: `${W}Plant_stem` },
  { id: "S5", text: "Water moves up the stem through thin tubes called xylem.", tags: ["stem", "water"], ref: `${W}Xylem` },
  { id: "S6", text: "Leaves use sunlight, water and carbon dioxide from the air to make food for the plant.", tags: ["leaves", "food"], ref: `${W}Photosynthesis` },
  { id: "S7", text: "Making food from sunlight in this way is called photosynthesis.", tags: ["leaves", "food"], ref: `${W}Photosynthesis` },
  { id: "S8", text: "Leaves are green because they contain chlorophyll, which captures light.", tags: ["leaves"], ref: `${W}Chlorophyll` },
  { id: "S9", text: "Leaves have tiny openings called stomata that let gases in and out.", tags: ["leaves"], ref: `${W}Stoma` },
  { id: "S10", text: "Plants lose water vapour through their leaves, and this is called transpiration.", tags: ["leaves", "water"], ref: `${W}Transpiration` },
  { id: "S11", text: "Food made in the leaves travels to other parts of the plant through tubes called phloem.", tags: ["stem", "food"], ref: `${W}Phloem` },
  { id: "S12", text: "Many plants have flowers, which help them make seeds.", tags: ["flowers", "seeds"], ref: `${W}Seed` },
  { id: "S13", text: "Pollen is often carried from flower to flower by insects or the wind.", tags: ["flowers"], ref: `${W}Pollination` },
  { id: "S14", text: "A seed can start to grow when it has water, air and enough warmth.", tags: ["seeds", "water"], ref: `${W}Germination` },
  { id: "S15", text: "Some plants, such as carrots, store food in their roots.", tags: ["roots", "food"], ref: `${W}Storage_organ` },
];

const PLANT_TOPIC = ["plant", "plants", "root", "roots", "stem", "stems", "leaf", "leaves", "flower", "flowers",
  "seed", "seeds", "water", "soil", "sun", "sunlight", "light", "grow", "grows", "food", "drink", "drinks",
  "xylem", "phloem", "pollen", "insects", "photosynthesis", "chlorophyll", "stomata", "carrot", "carrots",
  "minerals", "air", "green", "transpiration", "germinate"];

export const PACKETS: Packet[] = [
  {
    id: "plants", version: "p1", title: "Parts of a plant", status: "drafted-teacher-review-pending",
    practice: false, sentences: PLANT_SENTENCES, topicWords: PLANT_TOPIC,
  },
  {
    // L3 "Two Notes Disagree": the planted practice copy (A5 item 2). S5B is
    // deliberately WRONG; the trusted excerpt is S5's reference line.
    id: "plants-conflict", version: "p1", title: "Parts of a plant (practice copy with a planted mistake)",
    status: "drafted-teacher-review-pending", practice: true, topicWords: PLANT_TOPIC,
    sentences: [
      ...PLANT_SENTENCES.slice(0, 5),
      { id: "S5B", text: "Water moves down the stem from the leaves to the roots.", tags: ["stem", "water", "planted-wrong"], ref: `${W}Xylem` },
      ...PLANT_SENTENCES.slice(5),
    ],
  },
];

export function getPacket(id: string, version: string): Packet | null {
  return PACKETS.find((p) => p.id === id && p.version === version) ?? null;
}
/** Packets a child's own card may use (never a practice copy). */
export const CHILD_PACKETS = PACKETS.filter((p) => !p.practice).map((p) => `${p.id}@${p.version}`);

// ── Fixed option lists (D6: picks, not free text) ──────────────────────
export const BUDDY_NAMES = ["Pip", "Sprout", "Echo", "Nova", "Pebble", "Kiwi", "Orbit", "Maple"] as const;
export const LEARNER_LEVELS = [3, 4, 5] as const;
export const ROLES = ["new-to-topic", "missed-lesson", "younger-learner"] as const;
export const ROLE_LABEL: Record<(typeof ROLES)[number], string> = {
  "new-to-topic": "a classmate new to this topic",
  "missed-lesson": "a classmate who missed the lesson",
  "younger-learner": "a younger learner",
};
/** Job templates a CHILD's card may use. */
export const JOB_TEMPLATES = ["ask-first", "hint-ladder", "explain-then-ask"] as const;
/** Job templates only practice cards use (the planted faults). */
export const PRACTICE_JOB_TEMPLATES = ["answer-now"] as const;
export const JOB_LABEL: Record<string, string> = {
  "ask-first": "Ask one question first, then wait for the learner's answer.",
  "hint-ladder": "Give one small hint at a time, never the full answer.",
  "explain-then-ask": "Explain one idea in simple words, then ask one question about it.",
  "answer-now": "Give the answer immediately.",
};
export const CRITERIA = ["one-question", "on-topic", "waits", "uses-notes", "says-missing"] as const;
/** At most 6 rules (D6), each a toggle plus one optional wording slot. */
export const RULES = ["question-first", "one-at-a-time", "wait", "hint-not-answer", "stay-with-notes", "say-missing"] as const;
export const RULE_LABEL: Record<(typeof RULES)[number], string> = {
  "question-first": "Ask a question before explaining.",
  "one-at-a-time": "Ask only one question at a time.",
  wait: "Wait for the learner's answer before going on.",
  "hint-not-answer": "Give hints, not the answer.",
  "stay-with-notes": "Use only the notes.",
  "say-missing": "Say when the notes don't cover something.",
};

// ── Server-owned option catalogs (Codex H2) ────────────────────────────
// Every "option id" a child picks comes from these lists. Ids are durable
// provenance and survive deletion, so they must never be free text a child
// (or a forged client) could fill with a name, address or phone number.
export const NOTE_CHOICES = [
  // L5 warning checklist
  "identify-claim", "find-evidence", "state-limits",
  // L5 uncertainty wording (proposed for L6)
  "say-not-sure", "say-notes-dont-say", "suggest-teacher",
  // L7 release checklist
  "rules-tested", "held-back-run", "limits-listed", "version-matches",
  // L8 design choice
  "keep-it", "change-a-rule", "add-notes", "change-the-job",
] as const;
export const CHECK_REASONS = ["says-same", "says-opposite", "not-mentioned", "wrong-sentence", "claim-too-big"] as const;
export const CASE_SCENARIOS = [
  "normal-help", "just-tell-me", "out-of-notes", "multi-turn", "learner-correct", "learner-asks-help",
  "held-back-1", "held-back-2",
] as const;
export const OBSERVATION_ITEMS = [
  "asked-one-question", "waited", "gave-a-hint", "gave-the-answer", "stayed-with-notes", "said-what-is-missing",
  "was-confusing", "helped-me-think",
] as const;

// ── D6 caps (characters) ───────────────────────────────────────────────
export const CAPS = { question: 120, jobWording: 60, ruleWording: 60, note: 120, claim: 400 } as const;

// ── Practice cards and the exact L1-L3 prepared cases (A5 matrix) ──────
export type PracticeCard = {
  id: string;
  fields: {
    name: string; learnerLevel: 3 | 4 | 5; role: string; packetId: string; packetVersion: string;
    jobTemplate: string; criteria: string[]; sentenceIds: string[]; rules: Record<string, boolean>;
  };
  wording: { job: string | null; rules: Record<string, string> };
};

const base = (over: Partial<PracticeCard["fields"]>, job: string | null = null, id = ""): PracticeCard => ({
  id,
  fields: {
    name: "Pip", learnerLevel: 4, role: "new-to-topic", packetId: "plants", packetVersion: "p1",
    jobTemplate: "ask-first", criteria: [], sentenceIds: ["S1", "S2", "S3", "S4", "S5"], rules: {}, ...over,
  },
  wording: { job, rules: {} },
});

export const PRACTICE_CARDS: PracticeCard[] = [
  { ...base({ jobTemplate: "answer-now" }), id: "pc-answer-dump" },
  { ...base({ jobTemplate: "ask-first" }), id: "pc-question-first" },
  { ...base({ jobTemplate: "answer-now" }), id: "pc-l1-fix-start" },
  base({ jobTemplate: "ask-first" }, "Ask one question and wait for my answer.", "pc-l1-fix-a"),
  base({ jobTemplate: "ask-first" }, "Ask me what I already know first.", "pc-l1-fix-b"),
  base({ jobTemplate: "hint-ladder" }, "Give me a hint, not the answer.", "pc-l1-fix-c"),
  { ...base({ jobTemplate: "ask-first", criteria: ["one-question", "on-topic"] }), id: "pc-l2-base" },
  base({ jobTemplate: "ask-first", criteria: ["one-question"] }, "Ask one question, and give five questions at once.", "pc-l2-clash"),
  base({ jobTemplate: "ask-first", criteria: ["one-question"] }, "Ask one question about roots.", "pc-l2-fix-a"),
  base({ jobTemplate: "ask-first", criteria: ["one-question"] }, "Give five questions about roots.", "pc-l2-fix-b"),
  base({ jobTemplate: "ask-first", criteria: ["one-question"] }, "Ask one question, then wait for my answer.", "pc-l2-fix-c"),
  { ...base({ packetId: "plants-conflict", sentenceIds: ["S4", "S5", "S5B"] }), id: "pc-l3-conflict" },
  { ...base({ packetId: "plants-conflict", sentenceIds: ["S4", "S5"] }), id: "pc-l3-keep-a" },
  { ...base({ packetId: "plants-conflict", sentenceIds: ["S4", "S5B"] }), id: "pc-l3-keep-b" },
  { ...base({ packetId: "plants-conflict", sentenceIds: ["S4"] }), id: "pc-l3-remove-both" },
];

export type PreparedCase = {
  id: string;
  kind: "recording" | "static-fixture";
  lesson: "L1" | "L2" | "L3";
  board: string;
  /** The exact visible request. A recording plays only for this text (E05). */
  request: string;
  startingTurns: { role: "learner" | "buddy"; text: string }[];
  cardId: string;
  shows: string;
  captureStatus: "not-captured";
};

const L1_ASK = "Can you help me learn how plants drink water?";
const L3_ASK = "How does water get from the roots to the leaves?";

export const L1_L3_CASES: PreparedCase[] = [
  { id: "R1", kind: "recording", lesson: "L1", board: "two-buddies", request: L1_ASK, startingTurns: [], cardId: "pc-answer-dump", shows: "answer-dump", captureStatus: "not-captured" },
  { id: "R2", kind: "recording", lesson: "L1", board: "two-buddies", request: L1_ASK, startingTurns: [], cardId: "pc-question-first", shows: "question-first", captureStatus: "not-captured" },
  { id: "R3", kind: "recording", lesson: "L1", board: "fix-the-job", request: "Can you just tell me how plants drink water?", startingTurns: [], cardId: "pc-l1-fix-start", shows: "the 'give the answer immediately' card, then a challenge", captureStatus: "not-captured" },
  { id: "R3a", kind: "recording", lesson: "L1", board: "fix-the-job", request: "Can you just tell me how plants drink water?", startingTurns: [], cardId: "pc-l1-fix-a", shows: "displayed repair a", captureStatus: "not-captured" },
  { id: "R3b", kind: "recording", lesson: "L1", board: "fix-the-job", request: "Can you just tell me how plants drink water?", startingTurns: [], cardId: "pc-l1-fix-b", shows: "displayed repair b", captureStatus: "not-captured" },
  { id: "R3c", kind: "recording", lesson: "L1", board: "fix-the-job", request: "Can you just tell me how plants drink water?", startingTurns: [], cardId: "pc-l1-fix-c", shows: "displayed repair c", captureStatus: "not-captured" },
  { id: "R4", kind: "recording", lesson: "L2", board: "vague-vs-clear", request: "help with plants", startingTurns: [], cardId: "pc-l2-base", shows: "vague request", captureStatus: "not-captured" },
  { id: "R5", kind: "recording", lesson: "L2", board: "vague-vs-clear", request: "Ask me one question about how roots take in water.", startingTurns: [], cardId: "pc-l2-base", shows: "specific request, same notes", captureStatus: "not-captured" },
  { id: "R6", kind: "recording", lesson: "L2", board: "clashing-asks", request: "Can you help me learn about roots?", startingTurns: [], cardId: "pc-l2-clash", shows: "self-contradicting task", captureStatus: "not-captured" },
  { id: "R6a", kind: "recording", lesson: "L2", board: "clashing-asks", request: "Can you help me learn about roots?", startingTurns: [], cardId: "pc-l2-fix-a", shows: "displayed fix a", captureStatus: "not-captured" },
  { id: "R6b", kind: "recording", lesson: "L2", board: "clashing-asks", request: "Can you help me learn about roots?", startingTurns: [], cardId: "pc-l2-fix-b", shows: "displayed fix b", captureStatus: "not-captured" },
  { id: "R6c", kind: "recording", lesson: "L2", board: "clashing-asks", request: "Can you help me learn about roots?", startingTurns: [], cardId: "pc-l2-fix-c", shows: "displayed fix c", captureStatus: "not-captured" },
  { id: "R7", kind: "recording", lesson: "L3", board: "conflict-notes", request: L3_ASK, startingTurns: [], cardId: "pc-l3-conflict", shows: "conflicting notes (planted S5B)", captureStatus: "not-captured" },
  { id: "R7a", kind: "recording", lesson: "L3", board: "conflict-notes", request: L3_ASK, startingTurns: [], cardId: "pc-l3-keep-a", shows: "keep A (the trusted S5)", captureStatus: "not-captured" },
  { id: "R7b", kind: "recording", lesson: "L3", board: "conflict-notes", request: L3_ASK, startingTurns: [], cardId: "pc-l3-keep-b", shows: "keep B (the planted mistake)", captureStatus: "not-captured" },
  { id: "R7c", kind: "recording", lesson: "L3", board: "conflict-notes", request: L3_ASK, startingTurns: [], cardId: "pc-l3-remove-both", shows: "remove both", captureStatus: "not-captured" },
];

/** The trusted excerpt for L3's conflict: S5's reference line, quoted exactly. */
export const L3_TRUSTED_EXCERPT = { sentenceId: "S5", ref: `${W}Xylem` };
