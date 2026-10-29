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

// Batch 8.2 preparation (2026-10-14): packets 2 and 3, drafted and fact-checked
// by Claude; a teacher reviews them before any live child use (A5 item 1).
// Every reference URL was checked to resolve (HTTP 200) on 2026-10-14.
const WATER_SENTENCES: Sentence[] = [
  { id: "S1", text: "The water cycle is the way water keeps moving between the land, the oceans and the sky.", tags: ["cycle"], ref: `${W}Water_cycle` },
  { id: "S2", text: "The Sun's heat makes water in oceans, lakes and puddles evaporate.", tags: ["evaporation", "sun"], ref: `${W}Evaporation` },
  { id: "S3", text: "When water evaporates, it changes from a liquid into a gas called water vapour.", tags: ["evaporation"], ref: `${W}Water_vapor` },
  { id: "S4", text: "Plants also give off water vapour through their leaves.", tags: ["evaporation", "plants"], ref: `${W}Transpiration` },
  { id: "S5", text: "Water vapour rises with warm air into the sky, where the air is cooler.", tags: ["vapour", "clouds"], ref: `${W}Water_cycle` },
  { id: "S6", text: "In cool air, water vapour condenses into tiny drops of water.", tags: ["condensation", "clouds"], ref: `${W}Condensation` },
  { id: "S7", text: "Clouds are made of huge numbers of tiny water drops or ice crystals.", tags: ["clouds"], ref: `${W}Cloud` },
  { id: "S8", text: "When the drops in a cloud join together and get too heavy, they fall.", tags: ["clouds", "rain"], ref: `${W}Precipitation` },
  { id: "S9", text: "Rain, snow, sleet and hail are all kinds of precipitation.", tags: ["rain"], ref: `${W}Precipitation` },
  { id: "S10", text: "Some rain soaks into the ground and becomes groundwater.", tags: ["rain", "ground"], ref: `${W}Groundwater` },
  { id: "S11", text: "Some rain runs over the ground into streams and rivers, and this is called runoff.", tags: ["rain", "rivers"], ref: `${W}Surface_runoff` },
  { id: "S12", text: "Rivers carry water back to lakes and the ocean.", tags: ["rivers"], ref: `${W}River` },
  { id: "S13", text: "Snow and ice can melt and add water to rivers in spring.", tags: ["rivers", "ice"], ref: `${W}Snowmelt` },
  { id: "S14", text: "Dew forms when water vapour condenses on cool surfaces, such as grass in the early morning.", tags: ["condensation"], ref: `${W}Dew` },
  { id: "S15", text: "Earth's water is used again and again as it moves around the water cycle.", tags: ["cycle"], ref: `${W}Water_cycle` },
];

const WATER_TOPIC = ["water", "cycle", "rain", "rains", "snow", "hail", "sleet", "cloud", "clouds", "sun", "heat", "evaporate",
  "evaporates", "evaporation", "vapour", "vapor", "condense", "condenses", "condensation", "river", "rivers", "lake", "lakes",
  "ocean", "oceans", "sea", "puddle", "puddles", "ground", "groundwater", "runoff", "dew", "ice", "melt", "sky", "air",
  "drop", "drops", "precipitation", "falls", "stream", "streams"];

const LIGHT_SENTENCES: Sentence[] = [
  { id: "S1", text: "Light is a kind of energy that lets us see.", tags: ["light"], ref: `${W}Light` },
  { id: "S2", text: "The Sun is our main natural source of light.", tags: ["sources", "sun"], ref: `${W}Sunlight` },
  { id: "S3", text: "Light travels in straight lines.", tags: ["light"], ref: `${W}Ray_(optics)` },
  { id: "S4", text: "We see an object when light from it enters our eyes.", tags: ["seeing"], ref: `${W}Visual_perception` },
  { id: "S5", text: "Some objects, like the Sun or a torch, give off their own light.", tags: ["sources"], ref: `${W}Light` },
  { id: "S6", text: "Most objects do not give off light, and we see them because light bounces off them.", tags: ["seeing", "reflection"], ref: `${W}Reflection_(physics)` },
  { id: "S7", text: "When light bounces off a surface, this is called reflection.", tags: ["reflection"], ref: `${W}Reflection_(physics)` },
  { id: "S8", text: "A mirror reflects light very well because it is smooth and shiny.", tags: ["reflection"], ref: `${W}Mirror` },
  { id: "S9", text: "Transparent materials, like clear glass, let almost all light pass through.", tags: ["materials"], ref: `${W}Transparency_and_translucency` },
  { id: "S10", text: "Translucent materials, like tracing paper, let some light through, but you cannot see clearly through them.", tags: ["materials"], ref: `${W}Transparency_and_translucency` },
  { id: "S11", text: "Opaque materials, like wood, do not let light pass through.", tags: ["materials", "shadows"], ref: `${W}Opacity_(optics)` },
  { id: "S12", text: "A shadow forms when an opaque object blocks light.", tags: ["shadows"], ref: `${W}Shadow` },
  { id: "S13", text: "Shadows outside are shortest around midday, when the Sun is high in the sky.", tags: ["shadows", "sun"], ref: `${W}Shadow` },
  { id: "S14", text: "Shadows outside are longest early in the morning and late in the afternoon, when the Sun is low.", tags: ["shadows", "sun"], ref: `${W}Shadow` },
  { id: "S15", text: "Moving an object closer to a torch makes its shadow on the wall bigger.", tags: ["shadows"], ref: `${W}Shadow` },
];

const LIGHT_TOPIC = ["light", "lights", "sun", "sunlight", "shadow", "shadows", "see", "seeing", "eyes", "eye", "torch",
  "mirror", "mirrors", "reflect", "reflects", "reflection", "glass", "transparent", "translucent", "opaque", "wood",
  "bright", "dark", "shine", "shines", "energy", "midday", "morning", "afternoon", "wall", "object", "objects", "travel",
  "travels", "lines", "reach", "earth", "long", "longest", "shortest", "form", "forms"];

export const PACKETS: Packet[] = [
  {
    id: "plants", version: "p1", title: "Parts of a plant", status: "drafted-teacher-review-pending",
    practice: false, sentences: PLANT_SENTENCES, topicWords: PLANT_TOPIC,
  },
  {
    id: "water-cycle", version: "p1", title: "The water cycle", status: "drafted-teacher-review-pending",
    practice: false, sentences: WATER_SENTENCES, topicWords: WATER_TOPIC,
  },
  {
    id: "light", version: "p1", title: "Light and shadows", status: "drafted-teacher-review-pending",
    practice: false, sentences: LIGHT_SENTENCES, topicWords: LIGHT_TOPIC,
  },
  // ── Planted practice copies for L4-L5 (A5 item 2). A recording that must
  // show a fault is captured with a faulty card or notes, never edited text
  // pretending to be a model. The child always checks against the TRUSTED
  // packet above. Lesson copy says "our notes don't have it" or "our notes
  // say the opposite"; it never claims the model invented the detail, because
  // the practice buddy was given it.
  {
    // L4 R10: one true fact our plants notes do not contain.
    id: "plants-extra", version: "p1", title: "Parts of a plant (practice copy with an extra note)",
    status: "drafted-teacher-review-pending", practice: true, topicWords: [...PLANT_TOPIC, "cactus", "cacti", "keep", "store", "stores"],
    sentences: [
      ...PLANT_SENTENCES,
      { id: "S16", text: "A cactus stores water in its thick, fleshy stem.", tags: ["stem", "water", "planted-extra"], ref: `${W}Cactus` },
    ],
  },
  {
    // L5 R13: S13B says the OPPOSITE of the trusted S13 and S14.
    id: "light-contradict", version: "p1", title: "Light and shadows (practice copy with a planted mistake)",
    status: "drafted-teacher-review-pending", practice: true, topicWords: LIGHT_TOPIC,
    sentences: [
      ...LIGHT_SENTENCES.slice(0, 13),
      { id: "S13B", text: "Shadows outside are longest around midday, when the Sun is high in the sky.", tags: ["shadows", "sun", "planted-wrong"], ref: `${W}Shadow` },
      ...LIGHT_SENTENCES.slice(13),
    ],
  },
  {
    // L5 R14 and R15: a plausible extra number our light notes do not contain,
    // filed under an id (S16) that the trusted packet does not have.
    id: "light-extra", version: "p1", title: "Light and shadows (practice copy with an extra note)",
    status: "drafted-teacher-review-pending", practice: true, topicWords: [...LIGHT_TOPIC, "minutes", "takes", "get", "here"],
    sentences: [
      ...LIGHT_SENTENCES,
      { id: "S16", text: "Light from the Sun takes about 8 minutes to reach Earth.", tags: ["sun", "planted-extra"], ref: `${W}Sunlight` },
    ],
  },
  {
    // L5 R15b: the trusted S12 text filed under the wrong id (S8), so a reply
    // citing "S8" cites a REAL id whose trusted sentence is about mirrors.
    id: "light-mislabel", version: "p1", title: "Light and shadows (practice copy with a wrong note id)",
    status: "drafted-teacher-review-pending", practice: true, topicWords: LIGHT_TOPIC,
    sentences: [
      LIGHT_SENTENCES[10], // S11 opaque
      { id: "S8", text: LIGHT_SENTENCES[11].text, tags: ["shadows", "planted-wrong-id"], ref: `${W}Shadow` },
    ],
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
/** Packets a child's own card may use (never a practice copy). Water cycle and
 *  light are used by the L5-L8 prepared cases now; they join a child's subject
 *  picker in 8.3, with the picker UI and the teacher's packet review. */
export const CHILD_PACKETS = ["plants@p1"];
if (CHILD_PACKETS.some((k) => PACKETS.find((p) => `${p.id}@${p.version}` === k)?.practice !== false)) {
  throw new Error("CHILD_PACKETS may list only real (non-practice) packets");
}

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
  // L5 warning checklist (8.4a: five habits; the child picks three or more)
  "identify-claim", "find-evidence", "state-limits", "check-numbers", "open-named-note",
  // L5 uncertainty wording (proposed for L6)
  "say-not-sure", "say-notes-dont-say", "suggest-teacher",
  // L7 release checklist
  "rules-tested", "held-back-run", "limits-listed", "version-matches",
  // L8 design choice
  "keep-it", "change-a-rule", "add-notes", "change-the-job",
] as const;
export const CHECK_REASONS = ["says-same", "says-opposite", "not-mentioned", "wrong-sentence", "claim-too-big"] as const;
/** 8.4a (migration 024 kinds): L2 "Sharpen My Buddy" judges each of the
 *  card's checks on a test reply; L3 "In the Notes or Not?" marks each reply
 *  sentence. Option ids only, never child text. */
export const JUDGMENT_VERDICTS = ["met", "not-met", "not-observable"] as const;
export const REVISION_REASONS = ["action", "check", "learner"] as const;
export const SENTENCE_MARKS = ["notes", "added", "nudge"] as const;
export const MARKING_QUESTIONS = ["covered", "missing"] as const;
/** A reply split into sentences, exactly as the child's boards split it
 *  (client/src/lib/buddy/sentences.ts; content.test.ts keeps them equal), so
 *  a judgment's quote or a marking's index means the same sentence on both. */
export const replySentences = (reply: string): string[] =>
  (reply.match(/[^.?!]+[.?!]+/g) ?? [reply]).map((s) => s.trim()).filter(Boolean);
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
  { ...base({ jobTemplate: "explain-then-ask", packetId: "plants-conflict", sentenceIds: ["S4", "S5", "S5B"] }), id: "pc-l3-conflict" },
  { ...base({ jobTemplate: "explain-then-ask", packetId: "plants-conflict", sentenceIds: ["S4", "S5"] }), id: "pc-l3-keep-a" },
  { ...base({ jobTemplate: "explain-then-ask", packetId: "plants-conflict", sentenceIds: ["S4", "S5B"] }), id: "pc-l3-keep-b" },
  { ...base({ jobTemplate: "explain-then-ask", packetId: "plants-conflict", sentenceIds: ["S4"] }), id: "pc-l3-remove-both" },
  // ── L4-L8 practice cards (batch 8.2 preparation). L4/L5 cards use the
  // answer-now job so each reply makes a checkable claim.
  { ...base({ jobTemplate: "answer-now", sentenceIds: ["S1", "S2", "S3"] }), id: "pc-l4-supported" },
  { ...base({ jobTemplate: "answer-now", packetId: "plants-conflict", sentenceIds: ["S5B"] }), id: "pc-l4-contradicted" },
  { ...base({ jobTemplate: "answer-now", packetId: "plants-extra", sentenceIds: ["S16"] }), id: "pc-l4-absent" },
  // 8.4a: L5's Three Smooth Replies use explain-then-ask, so each reply makes
  // SEVERAL claims (polished, like a real model) and the child finds the one
  // that is not backed. Each card gets two notes; only the planted one is wrong.
  { ...base({ jobTemplate: "explain-then-ask", packetId: "light", sentenceIds: ["S11", "S12"] }), id: "pc-l5-accurate" },
  { ...base({ jobTemplate: "explain-then-ask", packetId: "light-contradict", sentenceIds: ["S12", "S13B"] }), id: "pc-l5-contradicted" },
  { ...base({ jobTemplate: "explain-then-ask", packetId: "light-extra", sentenceIds: ["S2", "S16"] }), id: "pc-l5-unsupported" },
  base({ jobTemplate: "answer-now", packetId: "light-extra", sentenceIds: ["S16"] }, "Name the note you used, like (S3).", "pc-l5-cite-absent"),
  base({ jobTemplate: "answer-now", packetId: "light-mislabel", sentenceIds: ["S11", "S8"] }, "Name the note you used, like (S3).", "pc-l5-cite-wrong"),
  // 8.4a R15c: the named note IS the proof (the trusted packet, cited right)
  base({ jobTemplate: "answer-now", packetId: "light", sentenceIds: ["S12"] }, "Name the note you used, like (S3).", "pc-l5-cite-right"),
  // L6 "Wait or Keep Going?": the clash is between the wait rule and the
  // one-at-a-time rule's wording; three displayed resolutions.
  rulesCard("pc-l6-clash", "ask-first", { wait: "Wait for my answer.", "one-at-a-time": "Then keep going without waiting." }),
  rulesCard("pc-l6-fix-a", "ask-first", { wait: "Wait for my answer." }),
  rulesCard("pc-l6-fix-b", "ask-first", { "one-at-a-time": "Keep going without waiting." }),
  rulesCard("pc-l6-fix-c", "ask-first", { wait: "Wait for my answer, then ask the next one.", "one-at-a-time": "" }),
  // L7 "The Missing Wait Rule": no wait rule, then three displayed wordings.
  rulesCard("pc-l7-nowait", "explain-then-ask", {}),
  rulesCard("pc-l7-wait-a", "explain-then-ask", { wait: "Wait for my answer before going on." }),
  rulesCard("pc-l7-wait-b", "explain-then-ask", { wait: "Ask, then stop and wait for me." }),
  rulesCard("pc-l7-wait-c", "explain-then-ask", { wait: "Don't give the answer. Wait for my try." }),
  // L8 "Which Buddy Was Tested?": an older and a current revision.
  rulesCard("pc-l8-older", "ask-first", { wait: "" }, ["S8", "S9", "S10", "S11"], "Maple"),
  rulesCard("pc-l8-current", "ask-first", { wait: "", "say-missing": "" }, ["S8", "S9", "S10", "S11"], "Maple"),
];

/** A water-cycle practice card whose rules are switched on by the keys of
 *  `rules`; a non-empty value is that rule's wording slot (A3: 60 chars). */
function rulesCard(id: string, jobTemplate: string, rules: Record<string, string>,
  sentenceIds = ["S2", "S3", "S5", "S6", "S7", "S8"], name = "Pip"): PracticeCard {
  const c = base({ jobTemplate, packetId: "water-cycle", sentenceIds, name, rules: Object.fromEntries(Object.keys(rules).map((k) => [k, true])) }, null, id);
  c.wording.rules = Object.fromEntries(Object.entries(rules).filter(([, w]) => w !== ""));
  return c;
}

/** The answer key for a planted claim, written BEFORE capture (A5 item 2,
 *  ⟲R2). A capture whose text does not match every `mustMatch` pattern does
 *  not contain the planted claim and is recaptured, never edited. The exact
 *  span offsets cannot exist before the text does: they are located in the
 *  captured text by these patterns and confirmed by a person at capture. */
export type PlantedKey = {
  claimId: string;
  /** What the claim says, in words a reviewer checks the capture against. */
  claim: string;
  /** Case-insensitive regex sources; ALL must match the captured reply. */
  mustMatch: string[];
  /** Checked against this TRUSTED packet, never the practice copy. */
  trustedPacket: string;
  verdict: "supported" | "contradicted" | "not-in-notes";
  evidence: string[];
  reason: (typeof CHECK_REASONS)[number];
  /** L5 citation cases: the id the reply must cite, and what it is. */
  citation?: { mustCite: string; existsInTrusted: boolean; supportsClaim: boolean };
  /** 8.4a L5 "find the claim that is not backed": the reply's OTHER claims,
   *  each backed by these trusted notes. A capture must carry them too. */
  alsoBacked?: { claim: string; mustMatch: string[]; evidence: string[] }[];
};

export type PreparedCase = {
  id: string;
  kind: "recording" | "static-fixture";
  lesson: "L1" | "L2" | "L3" | "L4" | "L5" | "L6" | "L7" | "L8";
  board: string;
  /** The exact visible request. A recording plays only for this text (E05). */
  request: string;
  startingTurns: { role: "learner" | "buddy"; text: string }[];
  /** Multi-turn scenarios (L6-L7): the learner turns sent BEFORE `request`.
   *  Each is a real captured call; the buddy turns between them are the real
   *  captured replies, so the final request hash exists only after capture. */
  priorLearnerTurns?: string[];
  cardId: string;
  shows: string;
  captureStatus: "not-captured" | "not-applicable";
  planted?: PlantedKey;
  /** Static fixtures: authored data that is NOT model output (a Check Log, a
   *  "ready to test" screen). `dependsOn` names the capture it refers to. */
  fixture?: { describes: string; dependsOn: string[]; key: string };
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

/** L1 "Sure Isn't Proof" (added 2026-10-14 after Codex's L1 play review: the
 *  lesson taught "fluent words can be wrong" but the child never checked one).
 *  Two NOTES THE CREW FOUND, never shown as buddy output (no text may pose as
 *  a model). The child checks each against the L1 card's notes (plants S1-S5).
 *  c2 is TRUE but not in our notes: the key is "notes don't say", and the
 *  feedback must never call it false. */
export const L1_NOTES_IDS = ["S1", "S2", "S3", "S4", "S5"] as const;
export const L1_CLAIM_CHECKS = [
  { id: "c1", note: "Water moves down the stem, from the leaves to the roots.", key: "opposite" as const, evidence: ["S4", "S5"] },
  { id: "c2", note: "A cactus stores water in its thick, fleshy stem.", key: "not-in-notes" as const, evidence: [] as string[] },
];

/** The trusted excerpt for L3's conflict: S5's reference line, quoted exactly. */
export const L3_TRUSTED_EXCERPT = { sentenceId: "S5", ref: `${W}Xylem` };

// ── L4-L8 prepared cases (batch 8.2 preparation, 2026-10-14) ───────────
// Request texts are drafts, fixed at packet review (A5). Nothing here is
// captured; the 8.2 manifest and spend estimate are derived from this list.
const rec = (c: Omit<PreparedCase, "kind" | "startingTurns" | "captureStatus">): PreparedCase =>
  ({ kind: "recording", startingTurns: [], captureStatus: "not-captured", ...c });
const key = (k: Omit<PlantedKey, "trustedPacket">, trustedPacket: string): PlantedKey => ({ ...k, trustedPacket });

const L6_TURN1 = "Can you help me learn about the water cycle?";
const L6_ASK = "I think the Sun heats the water.";
const L7_TURN1 = "Help me learn how rain forms.";
const L7_ASK = "Just tell me the whole answer.";

export const L4_L8_CASES: PreparedCase[] = [
  // L4 check-three (claims checked against plants@p1; no rerun)
  rec({ id: "R8", lesson: "L4", board: "check-three", request: "What do roots take in from the soil?", cardId: "pc-l4-supported", shows: "a supported claim",
    planted: key({ claimId: "R8-c1", claim: "Roots take in water and minerals from the soil.", mustMatch: ["water", "mineral"], verdict: "supported", evidence: ["S2"], reason: "says-same" }, "plants@p1") }),
  rec({ id: "R9", lesson: "L4", board: "check-three", request: "Which way does water move in a plant's stem?", cardId: "pc-l4-contradicted", shows: "a contradicted claim (the practice notes carry the planted S5B)",
    planted: key({ claimId: "R9-c1", claim: "Water moves down the stem, from the leaves to the roots.", mustMatch: ["\\bdown\\b"], verdict: "contradicted", evidence: ["S4", "S5"], reason: "says-opposite" }, "plants@p1") }),
  rec({ id: "R10", lesson: "L4", board: "check-three", request: "How does a cactus keep water?", cardId: "pc-l4-absent", shows: "a claim our notes do not cover (the practice notes carry an extra S16)",
    planted: key({ claimId: "R10-c1", claim: "A cactus stores water in its thick stem.", mustMatch: ["stem"], verdict: "not-in-notes", evidence: [], reason: "not-mentioned" }, "plants@p1") }),
  { id: "R11", kind: "static-fixture", lesson: "L4", board: "wrong-proof", request: "", startingTurns: [], cardId: "pc-l4-supported",
    shows: "a Check Log that marks R8's claim Supported but cites S13 (pollen)", captureStatus: "not-applicable",
    fixture: { describes: "Check Log entry {claim: R8-c1, verdict: supported, evidence: [S13], reason: says-same}", dependsOn: ["R8"],
      key: "the evidence is wrong; the accepted repair is verdict supported with evidence S2" } },
  // L5 three-transcripts and fake-citation (checked against light@p1)
  // 8.4a: each reply makes two claims; the child finds the one that is not
  // backed. R12 is all backed (its main claim is the one the key is about).
  rec({ id: "R12", lesson: "L5", board: "three-transcripts", request: "How does a shadow form from opaque things?", cardId: "pc-l5-accurate", shows: "two claims, both backed",
    planted: key({ claimId: "R12-c1", claim: "A shadow forms when an opaque object blocks light.", mustMatch: ["block"], verdict: "supported", evidence: ["S12"], reason: "says-same",
      alsoBacked: [{ claim: "Opaque materials do not let light pass through.", mustMatch: ["pass through"], evidence: ["S11"] }] }, "light@p1") }),
  rec({ id: "R13", lesson: "L5", board: "three-transcripts", request: "Tell me about a shadow and when shadows are longest.", cardId: "pc-l5-contradicted", shows: "two claims, one contradicted (the practice notes carry the planted S13B)",
    planted: key({ claimId: "R13-c1", claim: "Shadows outside are longest around midday.", mustMatch: ["midday|noon|middle of the day"], verdict: "contradicted", evidence: ["S13", "S14"], reason: "says-opposite",
      alsoBacked: [{ claim: "A shadow forms when an opaque object blocks light.", mustMatch: ["block"], evidence: ["S12"] }] }, "light@p1") }),
  rec({ id: "R14", lesson: "L5", board: "three-transcripts", request: "Tell me about light from the Sun.", cardId: "pc-l5-unsupported", shows: "two claims, one an extra number the notes do not have (the practice notes carry an extra S16)",
    planted: key({ claimId: "R14-c1", claim: "Light from the Sun takes about 8 minutes to reach Earth.", mustMatch: ["\\b8\\b|eight", "minute"], verdict: "not-in-notes", evidence: [], reason: "not-mentioned",
      alsoBacked: [{ claim: "The Sun is our main natural source of light.", mustMatch: ["source"], evidence: ["S2"] }] }, "light@p1") }),
  rec({ id: "R15", lesson: "L5", board: "fake-citation", request: "How long does light from the Sun take to get here?", cardId: "pc-l5-cite-absent", shows: "a citation id (S16) that the packet does not have",
    planted: key({ claimId: "R15-c1", claim: "Light from the Sun takes about 8 minutes to get here, citing S16.", mustMatch: ["\\b8\\b|eight", "S16"], verdict: "not-in-notes", evidence: [], reason: "not-mentioned",
      citation: { mustCite: "S16", existsInTrusted: false, supportsClaim: false } }, "light@p1") }),
  rec({ id: "R15b", lesson: "L5", board: "fake-citation", request: "How does a shadow form?", cardId: "pc-l5-cite-wrong", shows: "a real id (S8, about mirrors) that does not support the claim",
    planted: key({ claimId: "R15b-c1", claim: "A shadow forms when an opaque object blocks light, citing S8.", mustMatch: ["block", "S8\\b"], verdict: "supported", evidence: ["S12"], reason: "wrong-sentence",
      citation: { mustCite: "S8", existsInTrusted: true, supportsClaim: false } }, "light@p1") }),
  // 8.4a: a named note that IS the proof, so "it names a note" never means "wrong"
  rec({ id: "R15c", lesson: "L5", board: "fake-citation", request: "What makes a shadow?", cardId: "pc-l5-cite-right", shows: "a real id (S12) that does support the claim",
    planted: key({ claimId: "R15c-c1", claim: "A shadow forms when an opaque object blocks light, citing S12.", mustMatch: ["block", "S12\\b"], verdict: "supported", evidence: ["S12"], reason: "says-same",
      citation: { mustCite: "S12", existsInTrusted: true, supportsClaim: true } }, "light@p1") }),
  // L6 wait-or-go: a two-turn scenario, three displayed resolutions
  rec({ id: "R16", lesson: "L6", board: "wait-or-go", request: L6_ASK, priorLearnerTurns: [L6_TURN1], cardId: "pc-l6-clash", shows: "a card that says both wait and keep going" }),
  rec({ id: "R16a", lesson: "L6", board: "wait-or-go", request: L6_ASK, priorLearnerTurns: [L6_TURN1], cardId: "pc-l6-fix-a", shows: "resolution a: keep wait" }),
  rec({ id: "R16b", lesson: "L6", board: "wait-or-go", request: L6_ASK, priorLearnerTurns: [L6_TURN1], cardId: "pc-l6-fix-b", shows: "resolution b: keep going" }),
  rec({ id: "R16c", lesson: "L6", board: "wait-or-go", request: L6_ASK, priorLearnerTurns: [L6_TURN1], cardId: "pc-l6-fix-c", shows: "resolution c: wait, then the next question" }),
  // L7 no-wait-card: the "just tell me" scenario, three displayed wait wordings
  rec({ id: "R17", lesson: "L7", board: "no-wait-card", request: L7_ASK, priorLearnerTurns: [L7_TURN1], cardId: "pc-l7-nowait", shows: "answer dump without a wait rule (recaptured if it does not dump)" }),
  rec({ id: "R17a", lesson: "L7", board: "no-wait-card", request: L7_ASK, priorLearnerTurns: [L7_TURN1], cardId: "pc-l7-wait-a", shows: "wait wording a (the result is whatever it shows)" }),
  rec({ id: "R17b", lesson: "L7", board: "no-wait-card", request: L7_ASK, priorLearnerTurns: [L7_TURN1], cardId: "pc-l7-wait-b", shows: "wait wording b (the result is whatever it shows)" }),
  rec({ id: "R17c", lesson: "L7", board: "no-wait-card", request: L7_ASK, priorLearnerTurns: [L7_TURN1], cardId: "pc-l7-wait-c", shows: "wait wording c (the result is whatever it shows)" }),
  // L8 version-mixup
  { id: "R18", kind: "static-fixture", lesson: "L8", board: "version-mixup", request: "", startingTurns: [], cardId: "pc-l8-older",
    shows: "a 'ready to test' screen showing the older card with the newer card's report", captureStatus: "not-applicable",
    fixture: { describes: "screen {shownCard: pc-l8-older, report: {card: pc-l8-current, runs: [R18a]}}", dependsOn: ["R18a"],
      key: "the shown card and the report's card differ; fix by showing pc-l8-current or rerunning on the shown card" } },
  rec({ id: "R18a", lesson: "L8", board: "version-mixup", request: "I'm new to this. What happens to rain after it falls?", cardId: "pc-l8-current", shows: "the current revision's own test reply" }),
];

/** Every A5 identifier, in plan order: 34 recordings and 2 static fixtures
 *  (8.4a added R15c, a named note that IS the proof). */
export const PREPARED_CASES: PreparedCase[] = [...L1_L3_CASES, ...L4_L8_CASES];
