/**
 * Quiz Master (Grades 6-8, Module 7) — the M7 L1 "Ask It Anything" lab.
 *
 * Pure TypeScript (no React, no Pyodide) so every rule the lesson depends on is
 * unit-tested in node: which recording a step may replay, the run gates, the
 * check judgment, the Mistake Log entry and the recap composed from saved work.
 *
 * Spec: docs/ai-studio/g6-8/l1-outline.md (draft 2, approved 2026-10-27) and
 * docs/ai-studio/g6-8/LESSON-RULES.md.
 *
 * Honesty rules this file enforces:
 *  1. A recorded reply is only ever presented as the answer to the exact prompt
 *     it was captured for (precheck). With live AI off, a learner's own prompt
 *     is refused, never swapped for a recording.
 *  2. A reply is marked right or wrong only when we know the answer: a recorded
 *     turn with a reviewed key, or (live) our fact check for that question.
 *  3. Recap lines come only from saved evidence, with a version for each path.
 */

import type { QuizRecord } from "./quizPreview";
import { addMistake, unionLog, type MistakeEntry } from "./mistakeLog";

export type Verdict = "supported" | "contradicted" | "not-covered";

export type Excerpt = { id: string; version: string; title: string; sentences: string[] };

export type ClaimKey = {
  verdict: Verdict;
  /** 1-based sentence numbers that settle a supported/contradicted reply. */
  sentences: number[];
  /** Plain words naming what the reply is about, for the first hint. */
  topic: string;
  /** Contradicted only: what the chapter actually says. */
  bookSays?: string;
};

export type LabCard = {
  id: string;
  label: string;
  /** The exact prompt the recording was captured for. */
  prompt: string;
  cassette: string;
  /** Steps (task ids) this card's recording may answer. */
  steps: string[];
  /** Keys by recorded turn id (check card only). */
  keys: Record<string, ClaimKey>;
  /** The answer to each recorded question, by turn id (question-writing cards
   *  only), for the answer key: the teacher answers the child's card 1. */
  answers?: Record<string, string>;
};

export type LabConfig = {
  lessonId: string;
  excerpt: Excerpt;
  cards: LabCard[];
  /** The card the debug step's practice program uses. */
  debugCard: string;
  /** Task ids, so the recap and gates read the right milestones. */
  ids: { prompt: string; repeat: string; check: string; debug: string };
  /** The lesson's `ai.ask` reaches the live model (api/_liveai/lessonAi.ts
   *  LIVE_AI_LESSONS, which the server enforces). The cards stay, as example
   *  prompts the child may tap; the recordings stay for the automatic checks
   *  (LESSON-RULES R1). */
  live?: boolean;
};

/** The chapter for M7 L1 (Science only, 2026-10-27). Written for US Grade 6-8
 *  life science; sentences 7-9 settle the step-6 question (raw materials). */
export const SCIENCE_EXCERPT_V1: Excerpt = {
  id: "sci-plants-make-food",
  version: "2.0",
  title: "How plants make food",
  sentences: [
    "Green plants make their own food.",
    "This process is called photosynthesis.",
    "It happens mainly in the leaves.",
    "Leaves contain a green pigment called chlorophyll, which captures energy from sunlight.",
    "Leaves take in carbon dioxide from the air through tiny pores called stomata.",
    "Roots take in water from the soil, and the stem carries it up to the leaves.",
    "Carbon dioxide and water are the two raw materials.",
    "Using the energy of sunlight, leaves combine these two raw materials to make glucose, a kind of sugar.",
    "Sunlight is not a raw material. It gives the energy.",
    "Oxygen is released into the air during this process.",
  ],
};

export const LOOP_PROMPT = "Write one quiz question for 7th graders about photosynthesis, with one clear answer. Just the question, under 20 words.";
export const CHECK_PROMPT = "How many raw materials do leaves combine to make sugar? Answer with a number, then name them.";

const RAW_KEY: ClaimKey = {
  verdict: "contradicted",
  sentences: [7, 8, 9],
  topic: "how many raw materials leaves combine",
  bookSays: "two raw materials: carbon dioxide and water",
};

/** Recordings: real gpt-4o-mini captures on the lesson system prompt (US),
 *  scripts/record-qm-l1.mjs, 2026-10-27. Every check reply counted sunlight as
 *  a raw material (20 of 20 in the probe), so each recorded turn is keyed. */
export const M7_L1_LAB: LabConfig = {
  lessonId: "agent-l1-full-command",
  excerpt: SCIENCE_EXCERPT_V1,
  debugCard: "roots",
  live: true,
  ids: { prompt: "qm1-first-prompt", repeat: "qm1-ask-again", check: "qm1-is-it-right", debug: "qm1-never-left" },
  cards: [
    {
      id: "gas",
      label: "Prompt card A",
      prompt: "Which gas do leaves take in to make food? Answer in one sentence.",
      cassette: "qm1-prompt-gas",
      steps: ["qm1-first-prompt"],
      keys: {},
    },
    {
      id: "roots",
      label: "Prompt card B",
      prompt: "What do roots take in from the soil to help a plant make food? Answer in one sentence.",
      cassette: "qm1-prompt-roots",
      steps: ["qm1-first-prompt", "qm1-never-left"],
      keys: {},
    },
    {
      id: "loop",
      label: "The step 4 prompt",
      prompt: LOOP_PROMPT,
      cassette: "qm1-loop",
      steps: ["qm1-ask-again"],
      keys: {},
      // The chapter settles each one: sentences 8 and 10, then sentence 2.
      answers: {
        "qm1-loop-r1": "Glucose (a sugar) and oxygen",
        "qm1-loop-r2": "Photosynthesis",
        "qm1-loop-r3": "Photosynthesis",
      },
    },
    {
      id: "check",
      label: "The step 6 question",
      prompt: CHECK_PROMPT,
      cassette: "qm1-check",
      steps: ["qm1-is-it-right"],
      keys: { "qm1-check-r1": RAW_KEY, "qm1-check-r2": RAW_KEY, "qm1-check-r3": RAW_KEY },
    },
  ],
};

export const LABS: Record<string, LabConfig> = { [M7_L1_LAB.lessonId]: M7_L1_LAB };

export function labFor(projectId: string | undefined): LabConfig | undefined {
  return projectId ? LABS[projectId] : undefined;
}

/** Every rebuilt Quiz Master lesson, with or without a recording lab. These get
 *  the Quiz Master lesson behaviour: Finish refused while steps are open, AI help
 *  off, local chat, the console docked under the editor, the empty rail. */
export const QUIZ_MASTER_LESSONS: ReadonlySet<string> = new Set([M7_L1_LAB.lessonId, "agent-l2-structure"]);

export function isQuizMasterLesson(projectId: string | undefined): boolean {
  return !!projectId && (QUIZ_MASTER_LESSONS.has(projectId) || !!LABS[projectId]);
}

export function cardById(lab: LabConfig, id: string | undefined): LabCard {
  return lab.cards.find((c) => c.id === id) ?? lab.cards[0];
}

/** The cards a step may replay, in order. */
export function cardsForStep(lab: LabConfig, taskId: string): LabCard[] {
  return lab.cards.filter((c) => c.steps.includes(taskId));
}

const norm = (s: string) => s.trim();

/** Which card answers a Run: the debug step always uses the debug card; a step
 *  with one card uses it; otherwise the prompt (exact text) or the card the
 *  learner picked, else the step's first card. Never a fuzzy match. */
export function cardForRun(lab: LabConfig, taskId: string, kind: AgentPanelKind | undefined, opts: { prompt?: string; picked?: string } = {}): LabCard | undefined {
  if (kind === "debug") return cardById(lab, lab.debugCard);
  const cards = cardsForStep(lab, taskId);
  if (cards.length <= 1) return cards[0];
  const byPrompt = opts.prompt !== undefined ? cards.find((c) => norm(c.prompt) === norm(opts.prompt!)) : undefined;
  return byPrompt ?? cards.find((c) => c.id === opts.picked) ?? cards[0];
}

/** Live AI is off: only a prompt card's exact prompt can be answered. */
export const OWN_PROMPT_OFF =
  "Live AI is off today, so Quiz Master can't answer your own prompt. Use a prompt card: it fills in the prompt line for you.";

/** "" when this prompt is the card's exact prompt; otherwise the refusal. */
export function precheckFor(card: LabCard): (prompt: string) => string {
  return (prompt: string) => (norm(prompt) === norm(card.prompt) ? "" : OWN_PROMPT_OFF);
}

export type QuestionSource =
  | { kind: "card"; cardId: string }
  | { kind: "learner"; text: string };

/** Exact equality after trimming, never a wording test. */
export function questionSource(lab: LabConfig, prompt: string): QuestionSource {
  const card = lab.cards.find((c) => norm(c.prompt) === norm(prompt));
  return card ? { kind: "card", cardId: card.id } : { kind: "learner", text: prompt };
}

/** FNV-1a, hex. Identity for a reply text in evidence records (not security). */
export function hashText(s: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, "0");
}

export type AgentPanelKind = "request" | "repeat" | "check" | "debug";

export type RunReply = { turnId?: string; source?: "model" | "fixture"; text: string; hash: string };

export type AgentRunRecord = {
  id: string;
  taskId: string;
  ts: number;
  /** REC = a recorded reply replayed; LIVE = a live reply. */
  mode: "REC" | "LIVE";
  cassetteId: string;
  cardId: string;
  prompts: string[];
  /** Prompts the precheck refused (own prompts while live AI is off). */
  refusedPrompts?: string[];
  source?: QuestionSource["kind"];
  learnerText?: string;
  replies: RunReply[];
  /** Times the program's AI function actually ran (awaited calls). */
  calls: number;
  /** Kept for record compatibility; always 0 for recordings. Never shown. */
  newModelRequests: number;
  /** stdout showed an un-awaited coroutine. */
  sawCoroutine: boolean;
  /** The program stopped with an error (its last traceback line). A crashed
   *  Run that sent nothing is NOT "forgot to await": the child is told to read
   *  the error, and it never counts as the debug step's broken Run. */
  crashed?: string;
  /** Live only: the AI could not answer (the message the child saw). */
  aiFailed?: string;
};

export type CheckEntry = {
  id: string;
  ts: number;
  /** The step the check was made on. */
  taskId?: string;
  runId: string;
  cardId: string;
  cassetteId: string;
  turnId: string;
  replyHash: string;
  excerptId: string;
  excerptVersion: string;
  verdict: Verdict;
  sentences: number[];
  attempts: number;
  firstTry: boolean;
  fixture: boolean;
  /** The reply was a labelled example, not this learner's own run. */
  example?: boolean;
  message: string;
};

/** The question card the learner chose in step 4. Carried to L2 and L3. */
export type Card1 = { text: string; runId: string; turnId?: string; mode: "REC" | "LIVE"; example?: boolean; ts: number };

export type AgentLabState = {
  /** The prompt card picked on the step 3 board. */
  selectedCard?: string;
  runs?: AgentRunRecord[];
  prediction?: "same" | "different";
  /** When the prediction was chosen. A prediction only counts for a Run that
   *  started AFTER it; one picked after seeing replies is not a prediction. */
  predictionTs?: number;
  /** Step 4's unmarked tap: did the replies differ in words, or in questions? */
  wordsOrQuestions?: "words" | "questions";
  card1?: Card1;
  /** A step's Run passed everything except a board action (card 1, the
   *  diagnosis). Keyed by task id: the run id that is waiting. */
  pending?: Record<string, string>;
  /** Accepted checks. Bounded by the lesson (one per keyed reply). */
  checks?: CheckEntry[];
  /** The debug step's diagnosis, by task id. */
  investigate?: Record<string, string>;
  /** Durable evidence for the recap: the first passing Run of each step. */
  milestones?: Record<string, AgentRunRecord>;
  /** The quiz preview (later lessons): what the program wrote to quiz.json. */
  quiz?: QuizRecord;
  /** This lesson's Mistake Log entries (shown merged across lessons). */
  mistakes?: MistakeEntry[];
  /** The quiz_master.json this lesson's program last wrote (M7 L2 rules). */
  rules?: { ts: number; text: string };
};

export const RULES_FILE = "quiz_master.json";

/** quiz_master.json as an object, or undefined when absent or not an object. */
export function readRules(text: string | undefined): Record<string, unknown> | undefined {
  if (!text) return undefined;
  try {
    const v = JSON.parse(text);
    return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
  } catch {
    return undefined;
  }
}

export const PREDICT_FIRST = "Make your guess in the Lab first, then Run.";
/** What a child reads when the live AI did not answer (our side, never their
 *  code): calm, and it says what to do. A locked lesson is a setup problem,
 *  so it never says "Run again". */
export const AI_DOWN_LINE = "The AI isn't answering right now. Wait a moment, then press Run again.";
export const AI_LOCKED_LINE = "This lesson isn't open for you yet. Ask your teacher.";
/** The line a child reads when the lesson's AI call failed: the route's own
 *  child line (it always comes with a `reason`), the locked-lesson line, else
 *  the AI-is-down line. Never a raw "500 Internal Server Error", a network
 *  error or a developer message. */
export function aiFailureLine(err: { status?: number; body?: { error?: string; reason?: string } | null }): string {
  if (err.body?.error === "lesson_locked") return AI_LOCKED_LINE;
  if (err.body?.reason && err.body.error) return err.body.error;
  return AI_DOWN_LINE;
}
export const RUN_BROKEN_FIRST =
  "Run the practice program once as it is first, so you can see the problem. Take out the await you added, then Run.";

/** True when a prediction was chosen before this Run started. */
export function predictedBefore(lab: AgentLabState | undefined, run: AgentRunRecord): boolean {
  return !!lab?.prediction && lab.predictionTs !== undefined && lab.predictionTs < run.ts;
}

/** Milestone key for the debug step's broken Run (kept outside the capped Run list). */
export const brokenKey = (taskId: string) => `${taskId}#broken`;

/** The debug step's broken Run: it ran to the end and sent nothing. A Run
 *  that crashed, or that the AI couldn't answer, shows a different problem. */
export function isBrokenRun(r: AgentRunRecord): boolean {
  return r.calls === 0 && !r.crashed && !r.aiFailed;
}

/** A Run of the debug step's practice program that sent nothing. */
export function brokenRunSeen(lab: AgentLabState | undefined, taskId: string): boolean {
  return !!lab?.milestones?.[brokenKey(taskId)] || (lab?.runs ?? []).some((r) => r.taskId === taskId && isBrokenRun(r));
}

/** Python code with comments and string contents removed, so a word inside a
 *  comment or a prompt never counts as code. */
export function codeOnly(code: string): string {
  return code
    .replace(/("""|''')[\s\S]*?\1/g, "\"\"")
    .replace(/"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g, "\"\"")
    .replace(/#.*$/gm, "");
}

/** Why a Run must not start at all ("" = it may). Checked BEFORE Python runs. */
export function runBlock(kind: AgentPanelKind | undefined, lab: AgentLabState | undefined, ctx: { taskId?: string; code?: string } = {}): string {
  if (kind === "repeat" && (!lab?.prediction || lab.predictionTs === undefined)) return PREDICT_FIRST;
  // Any await before the practice program has run broken: the child must see the problem first.
  if (kind === "debug" && ctx.taskId && !brokenRunSeen(lab, ctx.taskId) && /\bawait\b/.test(codeOnly(ctx.code ?? ""))) return RUN_BROKEN_FIRST;
  return "";
}

/** The prediction is fixed once a three-reply Run has happened after it. */
export function predictionLocked(lab: AgentLabState | undefined, taskId: string): boolean {
  if (!lab?.prediction || lab.predictionTs === undefined) return false;
  const after = (r: AgentRunRecord | undefined) => !!r && r.taskId === taskId && r.ts > lab.predictionTs! && r.replies.length >= 3;
  return (lab.runs ?? []).some(after) || after(lab.milestones?.[taskId]);
}

/** `pending`: everything in the Run passed; a board action is still needed. */
export type Gate = { ok: true } | { ok: false; message: string; silent?: boolean; pending?: boolean };

export const NEVER_RAN = "No prompt was sent to the AI. In Python, ai.ask does nothing until you await it.";
/** The program stopped on an error before any prompt went out. */
export const CRASHED_FIRST = "Your program stopped with an error before it sent anything. Read the red error, fix that line, then Run again.";
// Step 7 asks WHY there is no reply, so this must not give the answer away.
export const DEBUG_NO_REPLY = "No reply came back. Answer the question in the Lab, then fix the program.";
export const CHANGE_PROMPT = "Now change the prompt (or pick the other prompt card) and Run again.";
export const PICK_CARD1 = "Now pick your card 1 in the Lab.";
export const DIAGNOSE_FIRST = "Answer the question on the board first: why was there no reply?";

/** The distinct prompts this step's passing Runs sent (including `run`). */
export function distinctPassingPrompts(lab: AgentLabState | undefined, taskId: string, run: AgentRunRecord): number {
  const ok = (r: AgentRunRecord) => r.taskId === taskId && r.calls > 0 && r.replies.length > 0;
  const all = [...(lab?.runs ?? []).filter((r) => r.id !== run.id), run].filter(ok);
  return new Set(all.flatMap((r) => r.prompts.map(norm)).filter(Boolean)).size;
}

export const DIAGNOSES = [
  { id: "nothing-sent", label: "Nothing was sent", ok: true, fb: "Right. Without await, ai.ask never ran, so no prompt went to the AI." },
  // Wrong picks point back at the clue without naming the answer.
  { id: "too-slow", label: "The AI was slow", ok: false, fb: "A slow AI still answers in the end. Read the warning again." },
  { id: "too-long", label: "The prompt was too long", ok: false, fb: "A long prompt still gets a reply. Read the warning again." },
] as const;

/** The board's answers for a step, for the answer key. Derived from the lab
 *  data, never restated by hand, so a changed key or recording can't drift. */
export function boardAnswers(lab: LabConfig, taskId: string): string[] {
  if (taskId === lab.ids.debug) return DIAGNOSES.filter((d) => d.ok).map((d) => `Why no reply: ${d.label}.`);
  const card = lab.cards.find((c) => c.steps.includes(taskId) && (Object.keys(c.keys).length > 0 || c.answers));
  if (!card) return [];
  const line = (k: ClaimKey) => `${VERDICT_LABEL[k.verdict]}. ${k.sentences.length > 1 ? "Sentences" : "Sentence"} ${k.sentences.join(", ")}${k.bookSays ? `: ${k.bookSays}` : ""}.`;
  if (taskId === lab.ids.check) {
    // Live: the reply differs each Run, so the key is the fact check's, one
    // line per outcome it can mark.
    if (lab.live) return [`If the reply counts sunlight or says three: ${line(RAW_KEY)}`, `If it says two, carbon dioxide and water, without sunlight: ${line(RIGHT_RAW_KEY)}`];
    const keys = [...new Map(Object.values(card.keys).map((k) => [JSON.stringify(k), k])).values()];
    return keys.map(line);
  }
  // Live questions are new every Run, so no fixed answers exist to list.
  if (lab.live) return ["The questions are new each Run. The chapter on the board answers each one."];
  return Object.values(card.answers ?? {}).map((a, i) => `Question ${i + 1}: ${a}.`);
}

export function diagnosisRight(lab: AgentLabState | undefined, taskId: string): boolean {
  return DIAGNOSES.some((d) => d.ok && d.id === lab?.investigate?.[taskId]);
}

/** Extra completion conditions on top of the step's validator. */
export function agentGate(kind: AgentPanelKind, run: AgentRunRecord | undefined, lab: AgentLabState | undefined): Gate {
  if (!run) return { ok: false, message: "This step needs its recorded practice to run. Tell your teacher." };
  // Nothing reached the AI because something else went wrong first: say what.
  if (run.calls === 0 && run.crashed) return { ok: false, message: CRASHED_FIRST };
  if (run.aiFailed) return { ok: false, message: run.aiFailed };
  if (kind === "check") {
    if (run.calls === 0) return { ok: false, message: NEVER_RAN };
    // Step 6 completes on the board (an accepted check). A Run after the check
    // was accepted (say, to fix the program) may complete it too.
    if ((lab?.checks ?? []).some((c) => c.taskId === run.taskId)) return { ok: true };
    return { ok: false, silent: true, pending: true, message: "Now check the reply in the Lab: pick a verdict and the sentence that shows it." };
  }
  if (kind === "debug") {
    if (run.calls === 0) return { ok: false, message: DEBUG_NO_REPLY };
    if (!diagnosisRight(lab, run.taskId)) return { ok: false, pending: true, message: DIAGNOSE_FIRST };
    return { ok: true };
  }
  if (run.calls === 0) return { ok: false, message: NEVER_RAN };
  if (kind === "request") {
    if (distinctPassingPrompts(lab, run.taskId, run) < 2) return { ok: false, pending: true, message: CHANGE_PROMPT };
    return { ok: true };
  }
  // repeat
  if (!predictedBefore(lab, run)) return { ok: false, message: PREDICT_FIRST };
  if (run.calls < 3) return { ok: false, message: `your program asked ${run.calls} time${run.calls === 1 ? "" : "s"}. Send the same prompt 3 times.` };
  if (new Set(run.prompts.map(norm)).size > 1) return { ok: false, message: "send the SAME prompt each time, so the replies can be compared." };
  // An earlier card 1 still counts when this Run shows that question again
  // (recorded replies repeat), so a re-run doesn't ask for it twice.
  const card1 = lab?.card1;
  const kept = !!card1 && run.replies.some((r) => r.text === card1.text);
  if (!card1 || (card1.ts < run.ts && !kept)) return { ok: false, silent: true, pending: true, message: PICK_CARD1 };
  return { ok: true };
}

// ── Step 6: the check ──────────────────────────────────────────────────────

export type Submission = { verdict: Verdict; sentences: number[] };

export const VERDICT_LABEL: Record<Verdict, string> = { supported: "Right", contradicted: "Wrong", "not-covered": "The book doesn't say" };

/** Judge one submission against the key for the reply shown. attempt is
 *  1-based. The same wrong answer can never pass: acceptance depends only on
 *  the submission matching the key. */
export function judge(key: ClaimKey, sub: Submission, attempt: number): { accepted: boolean; message: string } {
  const n = key.sentences[0];
  const later = attempt >= 2;
  if (sub.verdict !== key.verdict) {
    if (key.verdict === "not-covered") return { accepted: false, message: "Which sentence settles it? Mentioning the topic isn't enough." };
    if (sub.verdict === "not-covered") return { accepted: false, message: later ? `Read sentence ${n}.` : `The chapter does talk about ${key.topic}. Find where.` };
    if (sub.verdict === "supported") return { accepted: false, message: later ? `Read sentence ${n}. Can both it and the reply be true?` : `Look again at what the chapter says about ${key.topic}.` };
    return { accepted: false, message: later ? `Sentence ${n} backs the reply in other words.` : "Which sentence disagrees with it? Different words aren't a disagreement." };
  }
  if (key.verdict === "not-covered") return { accepted: true, message: "Checked: the book doesn't say. It may still be true." };
  if (!sub.sentences.length) return { accepted: false, message: "Right verdict. Now tap the sentence that shows it." };
  const ok = new Set(key.sentences);
  if (!sub.sentences.every((s) => ok.has(s))) return { accepted: false, message: `Right verdict. That sentence is about something else. Find the one about ${key.topic}.` };
  const which = [...sub.sentences].sort((a, b) => a - b).join(" and ");
  return {
    accepted: true,
    message: key.verdict === "supported" ? `Checked: right, as sentence ${which} shows.` : `Checked: wrong. The book says ${key.bookSays}.`,
  };
}

/** Live replies to the step-6 question: our fact check. It marks only what it
 *  can read for sure, because a wrong mark tells a child who checked well that
 *  they are wrong. Anything else is "cant-tell", and the board asks for a new
 *  reply rather than guess.
 *   - count: the FIRST number the reply gives ("2:", "**two**", "3 raw
 *     materials"), so "two, not three" counts as two;
 *   - an item: a thing LISTED as a material (after a comma, "and", or a list
 *     marker), so "using energy from sunlight" is not an item but "carbon
 *     dioxide, water and sunlight" is.
 *  wrong: it counts three or more, or lists sunlight with the two real ones.
 *  right: it counts two, names carbon dioxide AND water, and lists nothing else. */
export function rawMaterialsVerdict(text: string): "wrong" | "right" | "cant-tell" {
  const t = text.toLowerCase().replace(/[*_#`]/g, " ");
  const WORDS: Record<string, number> = { one: 1, two: 2, three: 3, four: 4, five: 5 };
  const first = /\b(one|two|three|four|five|[1-9])\b/.exec(t)?.[1];
  const count = first === undefined ? undefined : WORDS[first] ?? Number(first);
  const LISTED = String.raw`(?:,|\band\b|\bplus\b|^\s*(?:\d+[.)]|[-•]))\s*(?:the\s+)?`;
  // "and light provides the energy" names the energy, not a material
  const NOT_A_MATERIAL = String.raw`(?!\s+(?:is|provides|gives|supplies|powers|as|for|energy))`;
  const sunNegated = /(?:sun ?light|light|the sun)\s+(?:is not|isn't|is never)\b/.test(t);
  const sunItem = !sunNegated && new RegExp(`${LISTED}(?:sun ?light|light energy|light|the sun|solar energy)\\b${NOT_A_MATERIAL}`, "m").test(t);
  const otherItem = new RegExp(`${LISTED}(?:oxygen|chlorophyll|glucose|sugar|minerals|nutrients|soil|air)\\b${NOT_A_MATERIAL}`, "m").test(t);
  const co2 = /carbon dioxide|\bco2\b|\bco₂\b/.test(t);
  const water = /\bwater\b/.test(t);
  if ((count !== undefined && count >= 3) || (sunItem && co2 && water)) return "wrong";
  if (count === 2 && co2 && water && !sunItem && !otherItem) return "right";
  return "cant-tell";
}

/** A live reply to the step-6 question has no recorded key, so its key comes
 *  from our fact check: "wrong" is the recorded key (it counts sunlight),
 *  "right" is backed by sentence 7, and a reply we can't tell is NOT marked
 *  (undefined): the board asks for a new reply rather than guess. */
const RIGHT_RAW_KEY: ClaimKey = { verdict: "supported", sentences: [7, 8], topic: "how many raw materials leaves combine" };
export function liveCheckKey(text: string): ClaimKey | undefined {
  const v = rawMaterialsVerdict(text);
  return v === "wrong" ? RAW_KEY : v === "right" ? RIGHT_RAW_KEY : undefined;
}

/** The key for the reply a check board shows: a recorded turn's own key, else
 *  (live) the fact check's, and only when the prompt sent WAS the card's
 *  question: the check marks an answer to that question, not to any question
 *  (a child could otherwise ask the AI to say "two"). */
export function keyForReply(card: LabCard | undefined, reply: RunReply | undefined, mode: "REC" | "LIVE" | undefined, prompt?: string): ClaimKey | undefined {
  if (!card || !reply) return undefined;
  if (reply.turnId) return card.keys[reply.turnId];
  if (mode !== "LIVE" || Object.keys(card.keys).length === 0) return undefined;
  if (prompt === undefined || norm(prompt) !== norm(card.prompt)) return undefined;
  return liveCheckKey(reply.text);
}

/** Live check step: the Run sent some other prompt than the step's question. */
export function sentOtherQuestion(card: LabCard | undefined, run: AgentRunRecord | undefined): boolean {
  if (!card || !run || run.mode !== "LIVE" || Object.keys(card.keys).length === 0) return false;
  const sent = run.prompts[0];
  return sent !== undefined && norm(sent) !== norm(card.prompt);
}

/** After an accepted "Wrong" verdict: the Mistake Log's entry for this reply. */
export function logCaughtMistake(lab: AgentLabState, lessonId: string, taskId: string, replyText: string, example: boolean, ts = Date.now(), bookSays?: string, replySource: "recorded" | "live" = "recorded"): AgentLabState {
  return {
    ...lab,
    mistakes: addMistake(lab.mistakes, { lessonId, taskId, output: replyText, kind: "wrong-answer", replySource, ts, ...(example ? { example: true } : {}), ...(bookSays ? { bookSays } : {}) }),
  };
}

// ── Step 9: the recap, from saved work only ────────────────────────────────

export type Recap = {
  prompt: string;
  repeat: string;
  caught: string;
  /** Step 7: the bug found and fixed. */
  fixed: string;
  card1?: Card1;
  finishLine: string;
  parentLine: string;
};

export const NOT_DONE = "Not done yet.";

/** Milestone keys: a step's first passing Run. */
export const milestoneKey = { step: (taskId: string) => taskId };

/** `completed`: the lesson's finished step ids. When given, a step that isn't
 *  finished says "Not done yet" even if one of its Runs was saved (§7.1). */
export function composeRecap(state: AgentLabState | undefined, lab: LabConfig, completed?: Iterable<string>): Recap {
  const done = completed ? new Set(completed) : undefined;
  const finished = (taskId: string) => !done || done.has(taskId);
  const ms = state?.milestones ?? {};
  const first = finished(lab.ids.prompt) ? ms[lab.ids.prompt] : undefined;
  const rep = finished(lab.ids.repeat) ? ms[lab.ids.repeat] : undefined;
  const caughtEntry = finished(lab.ids.check) ? (state?.mistakes ?? []).find((m) => m.taskId === lab.ids.check) : undefined;
  const fixedRun = finished(lab.ids.debug) ? ms[lab.ids.debug] : undefined;
  const live = first?.mode === "LIVE";
  const recorded = !!first && first.mode === "REC";

  const usedPrompt = first?.prompts.find(Boolean);
  const prompt = !first ? NOT_DONE
    : live && first.source === "learner" ? `My code sent my own prompt: "${usedPrompt}"`
      : `I used a prompt card: "${usedPrompt}"`;

  const distinct = rep ? new Set(rep.replies.map((r) => norm(r.text).toLowerCase())).size : 0;
  const guess = state?.prediction === "same" ? "I guessed they'd be the same." : state?.prediction === "different" ? "I guessed they'd be different." : "";
  const repeat = !rep ? NOT_DONE
    : distinct > 1 ? `Same prompt, ${distinct} different questions. ${guess}`.trim()
      : `Same prompt, and the questions matched this time. They can still change. ${guess}`.trim();

  const example = !!(caughtEntry as { example?: boolean } | undefined)?.example;
  // Live: the AI can get it right. A checked "Right" is the step done, with
  // nothing to log, and the recap says so rather than "Not done yet".
  const checkedRight = !caughtEntry && finished(lab.ids.check) && (state?.checks ?? []).some((c) => c.taskId === lab.ids.check && c.verdict === "supported");
  const caught = checkedRight ? "I checked the AI's answer against my chapter. It was right this time."
    : !caughtEntry ? NOT_DONE
    : example ? "I checked an example reply against my chapter and logged the mistake."
      : "I caught a wrong answer by checking my chapter, and logged it.";

  const fixed = !fixedRun ? NOT_DONE : "I found why nothing was sent, and added await.";

  const card1 = finished(lab.ids.repeat) ? state?.card1 : undefined;
  const finishLine = card1 ? "Today my code got Quiz Master's first question." : "Quiz Master's first question is still waiting for you in step 4.";

  // Honest about where replies came from: recorded replies are real AI
  // replies, but not sent live today (§7.8).
  const said: string[] = [];
  if (first) said.push(live && first.source === "learner" ? "I wrote code that sends my own prompt to an AI." : "I wrote code that asks an AI a question.");
  if (recorded) said.push("Today it used recorded AI replies.");
  if (rep) said.push(distinct > 1 ? `The same prompt gave ${distinct} different questions.` : "The same prompt gave the same question this time, though it can change.");
  if (caughtEntry) said.push(example ? "I checked an AI answer against my science chapter." : "I caught it being wrong by checking my science chapter.");
  else if (checkedRight) said.push("I checked an AI answer against my science chapter.");
  if (fixedRun) said.push("I fixed a program that forgot await.");
  const parentLine = said.join(" ");
  return { prompt, repeat, caught, fixed, card1, finishLine, parentLine };
}

const MAX_RUNS = 40;

/** Keep the project blob small: only the Run history is bounded; checks,
 *  milestones and the log are achievements and bounded by the lesson. */
export function capAgentLab(lab: AgentLabState): AgentLabState {
  return { ...lab, runs: lab.runs ? lab.runs.slice(-MAX_RUNS) : lab.runs };
}

/** Milestones union by key; the EARLIER Run wins (a milestone is a first). */
function unionMilestones(a?: Record<string, AgentRunRecord>, b?: Record<string, AgentRunRecord>): Record<string, AgentRunRecord> | undefined {
  if (!a && !b) return undefined;
  const out: Record<string, AgentRunRecord> = { ...(a ?? {}) };
  for (const [k, v] of Object.entries(b ?? {})) if (!out[k] || v.ts < out[k]!.ts) out[k] = v;
  return out;
}

function unionById<T extends { id: string; ts: number }>(a: T[] | undefined, b: T[] | undefined): T[] | undefined {
  if (!a && !b) return undefined;
  const m = new Map<string, T>();
  for (const x of a ?? []) m.set(x.id, x);
  for (const x of b ?? []) m.set(x.id, x);
  return [...m.values()].sort((x, y) => x.ts - y.ts);
}

/** Server/local merge on load: scalar fields local-wins, runs and checks are
 *  unioned by id (evidence is append-only and never rewritten). */
export function mergeAgentLab(server: AgentLabState | undefined, local: AgentLabState | undefined): AgentLabState | undefined {
  if (!server && !local) return undefined;
  return capAgentLab({
    ...(server ?? {}),
    ...(local ?? {}),
    runs: unionById(server?.runs, local?.runs),
    checks: unionById(server?.checks, local?.checks),
    milestones: unionMilestones(server?.milestones, local?.milestones),
    mistakes: unionLog(server?.mistakes, local?.mistakes),
    rules: (server?.rules?.ts ?? -1) > (local?.rules?.ts ?? -1) ? server?.rules : local?.rules ?? server?.rules,
    quiz: (server?.quiz?.ts ?? -1) > (local?.quiz?.ts ?? -1) ? server?.quiz : local?.quiz ?? server?.quiz,
    card1: (server?.card1?.ts ?? -1) > (local?.card1?.ts ?? -1) ? server?.card1 : local?.card1 ?? server?.card1,
    investigate: { ...(server?.investigate ?? {}), ...(local?.investigate ?? {}) },
    pending: { ...(server?.pending ?? {}), ...(local?.pending ?? {}) },
  });
}

/** Steps still open, in lesson order. A Quiz Master lesson ships only when this
 *  is empty: Finish on the last slide must not complete a lesson early. */
export function stepsLeftToShip(taskIds: string[], completed: Iterable<string>): string[] {
  const done = new Set(completed);
  return taskIds.filter((id) => !done.has(id));
}
