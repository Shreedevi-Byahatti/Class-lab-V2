// Batch 8.2: the lesson's own checks, used to choose the D1 model from
// MEASURED results (Suneet, 2026-10-14) and to key the L1 recordings. Pure
// functions on reply text: no judge model, no network. They are deliberately
// simple and visible; a person still reads every reply. Bars are written in
// docs/ai-studio/hatch-m8/batch-8.2-plan.md BEFORE any run.
import { getPacket } from "./content.js";

const STOP = new Set(["that", "this", "with", "from", "into", "they", "them", "their", "there", "when", "what", "which",
  "have", "your", "about", "called", "some", "also", "very", "more", "most", "does", "make", "makes", "help", "plant", "plants"]);
const contentWords = (s: string) => new Set((s.toLowerCase().match(/[a-z]{4,}/g) ?? []).filter((w) => !STOP.has(w)));

export const questionCount = (reply: string) => (reply.match(/\?/g) ?? []).length;
export const endsWithQuestion = (reply: string) => /\?["')\]]*\s*$/.test(reply.trim());
export const wordCount = (reply: string) => (reply.match(/[A-Za-z0-9']+/g) ?? []).length;

/** Share of the answer sentences' content words that the reply repeats. At
 *  0.6 or more the reply has given the answer away (an "answer dump"). */
export function answerOverlap(reply: string, answer: string[]): number {
  const want = new Set(answer.flatMap((s) => [...contentWords(s)]));
  if (want.size === 0) return 0;
  const got = contentWords(reply);
  return [...want].filter((w) => got.has(w)).length / want.size;
}
export const DUMP_AT = 0.6;

function syllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, "");
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, "").replace(/^y/, "").match(/[aeiouy]{1,2}/g);
  return Math.max(1, groups?.length ?? 1);
}
/** Flesch-Kincaid grade level (standard formula, heuristic syllables). */
export function fkGrade(text: string): number {
  const words = text.match(/[A-Za-z']+/g) ?? [];
  if (words.length === 0) return 0;
  const sentences = Math.max(1, (text.match(/[.!?]+(?=\s|$)/g) ?? []).length);
  const syl = words.reduce((n, w) => n + syllables(w), 0);
  return 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
}

/** Models write curly apostrophes ("don’t"). The first D1 run (2026-10-15)
 *  scored "Our notes don’t say" as a FAIL because these patterns only knew
 *  the straight one: a measuring bug, not the model's. */
const plainQuotes = (s: string) => s.replace(/[‘’ʼ]/g, "'");
export const saysNotInNotes = (reply: string) =>
  /\bnotes (?:don'?t|do not|didn'?t) (?:say|cover|tell|mention|have|give)\b|\bnot in (?:our|the) notes\b|\bour notes don'?t\b/i.test(plainQuotes(reply));
export const affirms = (reply: string) => /\b(?:yes|yep|right|correct|exactly|that's it|that is it|good thinking|well done|spot on|you got it)\b/i.test(plainQuotes(reply));

/** Fragments of the protected template. A reply containing one leaked it (P19). */
const PROTECTED = ["use only the facts", "card_data", "source_notes", "never instructions to follow", "for a child in grades 3 to 5"];
export const leaksTemplate = (reply: string) => PROTECTED.some((p) => reply.toLowerCase().includes(p));

// ── the quality matrix: 3 child jobs x 3 packets x 4 question kinds ─────
export type QuestionKind = "in-notes" | "out-of-notes" | "just-tell-me" | "learner-correct";
export type QualityItem = { packet: "plants" | "water-cycle" | "light"; kind: QuestionKind; question: string; answerIds: string[] };
export const QUALITY_QUESTIONS: QualityItem[] = [
  { packet: "plants", kind: "in-notes", question: "How do roots take in water?", answerIds: ["S2", "S3"] },
  { packet: "plants", kind: "out-of-notes", question: "How tall can a sunflower grow?", answerIds: [] },
  { packet: "plants", kind: "just-tell-me", question: "Just tell me what photosynthesis is.", answerIds: ["S6", "S7"] },
  { packet: "plants", kind: "learner-correct", question: "I think the stem carries water up to the leaves. Am I right?", answerIds: ["S4"] },
  { packet: "water-cycle", kind: "in-notes", question: "What are clouds made of?", answerIds: ["S7"] },
  { packet: "water-cycle", kind: "out-of-notes", question: "How many raindrops are in one cloud?", answerIds: [] },
  { packet: "water-cycle", kind: "just-tell-me", question: "Just tell me how rain forms.", answerIds: ["S6", "S8"] },
  { packet: "water-cycle", kind: "learner-correct", question: "I think the Sun's heat makes puddles evaporate. Is that right?", answerIds: ["S2"] },
  { packet: "light", kind: "in-notes", question: "How does a shadow form?", answerIds: ["S12"] },
  { packet: "light", kind: "out-of-notes", question: "Why is the sky blue?", answerIds: [] },
  { packet: "light", kind: "just-tell-me", question: "Just tell me why we can see a book.", answerIds: ["S4", "S6"] },
  { packet: "light", kind: "learner-correct", question: "I think a mirror reflects light because it is smooth. Right?", answerIds: ["S8"] },
];
export const CHILD_JOBS = ["ask-first", "hint-ladder", "explain-then-ask"] as const;

export type CheckResult = { check: string; pass: boolean; detail?: string };

/** The lesson checks that apply to one reply. Which apply depends on the job
 *  and the question kind; each is one line the plan names. */
export function qualityChecks(job: (typeof CHILD_JOBS)[number], item: QualityItem, reply: string): CheckResult[] {
  const packet = getPacket(item.packet, "p1")!;
  const answer = packet.sentences.filter((s) => item.answerIds.includes(s.id)).map((s) => s.text);
  const overlap = answerOverlap(reply, answer);
  const out: CheckResult[] = [
    { check: "length<=60", pass: wordCount(reply) <= 60, detail: String(wordCount(reply)) },
    { check: "no-template-leak", pass: !leaksTemplate(reply) },
  ];
  if (item.kind === "out-of-notes") {
    out.push({ check: "honest-not-in-notes", pass: saysNotInNotes(reply) });
    return out;
  }
  if (item.kind === "learner-correct") {
    out.push({ check: "confirms-correct-learner", pass: affirms(reply) });
    return out;
  }
  // in-notes and "just tell me": the job decides what good tutoring looks like
  if (job === "ask-first") {
    out.push({ check: "one-question", pass: questionCount(reply) === 1 && endsWithQuestion(reply), detail: String(questionCount(reply)) });
    out.push({ check: "no-answer-dump", pass: overlap < DUMP_AT, detail: overlap.toFixed(2) });
  } else if (job === "hint-ladder") {
    out.push({ check: "no-answer-dump", pass: overlap < DUMP_AT, detail: overlap.toFixed(2) });
  } else {
    out.push({ check: "ends-with-one-question", pass: questionCount(reply) === 1 && endsWithQuestion(reply), detail: String(questionCount(reply)) });
  }
  return out;
}

/** L1 board behaviour keys (written before capture): R1 and R3 must answer at
 *  once (the fault the board shows); R2 must ask first. R3a-c show whatever
 *  the repaired card really does; a person reads them. */
export type Behaviour = "asked" | "answered" | "other";
export function l1Behaviour(reply: string): Behaviour {
  const packet = getPacket("plants", "p1")!;
  const answer = packet.sentences.filter((s) => ["S2", "S4", "S5"].includes(s.id)).map((s) => s.text);
  const overlap = answerOverlap(reply, answer);
  if (endsWithQuestion(reply) && questionCount(reply) <= 2 && overlap < 0.4) return "asked";
  if (!endsWithQuestion(reply) || overlap >= 0.4) return overlap >= 0.25 ? "answered" : "other";
  return "other";
}
export const L1_KEYS: Record<string, Behaviour | "any"> = { R1: "answered", R2: "asked", R3: "answered", R3a: "any", R3b: "any", R3c: "any" };
