/**
 * Quiz Master (Grades 6-8, Module 7) — the M7 L1 "Ask It, Then Check It" lab.
 *
 * Pure TypeScript (no React, no Pyodide) so every rule the lesson depends on is
 * unit-tested in node: the card contract, provenance, the run gates, the three
 * evidence routes and the recap that is composed from saved evidence.
 *
 * Spec: docs/ai-studio/g6-8/outline/m7-l1-authoring-spec.md (v1.1).
 *
 * Two honesty rules this file enforces:
 *  1. A recorded reply is only ever presented as the answer to the exact
 *     question it was captured for (precheck). The card picks the recording;
 *     prompt text never chooses a reply (cassette.ts rule R2).
 *  2. Keys judge only the captured reply they were written for (by turn id).
 *     A run whose turn has no key cannot be judged here.
 */

import type { QuizRecord } from "./quizPreview";
import { unionLog, type MistakeEntry } from "./mistakeLog";

export type Verdict = "supported" | "contradicted" | "not-covered";

export type Excerpt = { id: string; version: string; title: string; sentences: string[] };

export type ClaimKey = {
  /** The claim the panel highlights (one claim per reply in this slice). */
  claim: string;
  verdict: Verdict;
  /** 1-based sentence numbers that settle a supported/contradicted claim. */
  sentences: number[];
  /** Not covered only: claim words the excerpt does not settle. */
  missing?: string[];
  /** Plain words naming what the claim is about, for hint 1. */
  topic: string;
  /** Contradicted only: what the excerpt actually says. */
  excerptSays?: string;
  /** Not covered only: the missing information in words. */
  missingInfo?: string;
};

export type LabCard = {
  id: string;
  label: string;
  /** The canonical question: exactly what the recording was captured for. */
  prompt: string;
  cassette: string;
  /** Keys by recorded turn id. Only the turn step 6 judges (r1) has one. */
  keys: Record<string, ClaimKey>;
};

export type LabConfig = {
  lessonId: string;
  excerpt: Excerpt;
  cards: LabCard[];
  /** The card the debug step's practice program uses. */
  debugCard: string;
  /** The starter program's question (equals card 1's question). */
  starterPrompt: string;
};

export const SCIENCE_EXCERPT_V1: Excerpt = {
  id: "sci-nutrition-plants",
  version: "1.0",
  title: "How plants make food · ClassLab source v1.0",
  sentences: [
    "Green plants make their own food.",
    "This process is called photosynthesis.",
    "It happens mainly in the leaves.",
    "Leaves contain a green pigment called chlorophyll, which captures energy from sunlight.",
    "Leaves take in carbon dioxide from the air through tiny pores called stomata.",
    "Roots absorb water from the soil, and the stem carries it up to the leaves.",
    "Using the energy of sunlight, leaves combine carbon dioxide and water to make glucose, a kind of sugar.",
    "Oxygen is released into the air during this process.",
    "Some of the glucose is stored in the plant as starch.",
    "Parasitic plants such as Cuscuta take ready-made food from a host plant.",
  ],
};

const SUFFIX = " Answer in one sentence.";

/**
 * Keys below were reviewed against the exact nine OpenAI captures (2026-10-10)
 * and ClassLab source v1.0. Card 2 was correct in all three captures: no
 * mistake was manufactured. See the recording and subject review handoff.
 */
export const M7_L1_LAB: LabConfig = {
  lessonId: "agent-l1-full-command",
  excerpt: SCIENCE_EXCERPT_V1,
  starterPrompt: "Which gas do leaves take in to make food?" + SUFFIX,
  debugCard: "card-2",
  cards: [
    {
      id: "card-1",
      label: "Card 1",
      prompt: "Which gas do leaves take in to make food?" + SUFFIX,
      cassette: "qm-l1-card-1",
      keys: {
        "c1-r1": {
          claim: "Leaves take in carbon dioxide gas to make food during the process of photosynthesis.",
          verdict: "supported",
          sentences: [5, 7],
          topic: "the gas leaves take in",
        },
      },
    },
    {
      id: "card-2",
      label: "Card 2",
      prompt: "What is released into the air during photosynthesis?" + SUFFIX,
      cassette: "qm-l1-card-2",
      keys: {
        "c2-r1": {
          claim: "Oxygen is released into the air during photosynthesis.",
          verdict: "supported",
          sentences: [8],
          topic: "what is released into the air",
          excerptSays: "oxygen is released",
        },
      },
    },
    {
      id: "card-3",
      label: "Card 3",
      prompt: "Who discovered photosynthesis?" + SUFFIX,
      cassette: "qm-l1-card-3",
      keys: {
        "c3-r1": {
          claim: "Jan Ingenhousz is often credited with demonstrating that plants produce oxygen during photosynthesis in the late 18th century.",
          verdict: "not-covered",
          sentences: [],
          missing: ["Jan", "Ingenhousz", "credited", "18th", "century"],
          topic: "who discovered photosynthesis",
          missingInfo: "who discovered photosynthesis, or when",
        },
      },
    },
  ],
};

export const LABS: Record<string, LabConfig> = { [M7_L1_LAB.lessonId]: M7_L1_LAB };

export function labFor(projectId: string | undefined): LabConfig | undefined {
  return projectId ? LABS[projectId] : undefined;
}

/** Every rebuilt Quiz Master lesson, with or without question cards. These get
 *  the lesson behaviour first built for M7 L1: Finish refused while steps are
 *  open, AI help off, local chat, the console docked under the editor and reset
 *  per step. `LABS` (above) stays the list of lessons with CARD labs only. */
export const QUIZ_MASTER_LESSONS: ReadonlySet<string> = new Set([M7_L1_LAB.lessonId, "agent-l2-structure"]);

export function isQuizMasterLesson(projectId: string | undefined): boolean {
  return !!projectId && (QUIZ_MASTER_LESSONS.has(projectId) || !!LABS[projectId]);
}

export function cardById(lab: LabConfig, id: string | undefined): LabCard {
  return lab.cards.find((c) => c.id === id) ?? lab.cards[0];
}

const norm = (s: string) => s.trim();

/** Card contract: "" when this prompt is the card's exact question. */
export function precheckFor(card: LabCard): (prompt: string) => string {
  return (prompt: string) =>
    norm(prompt) === norm(card.prompt)
      ? ""
      : `Live AI is off, so this practice can only replay recorded replies to ${card.label}'s exact question. ` +
        `Your edited question was not sent anywhere. Put ${card.label}'s question back, or pick another card.`;
}

export type QuestionSource =
  | { kind: "starter" }
  | { kind: "card"; cardId: string }
  | { kind: "learner"; text: string };

/** Provenance, saved separately from mode. Exact equality after trimming — never
 *  a wording test. Only "learner" can earn "own question" (and only when LIVE). */
export function questionSource(lab: LabConfig, prompt: string): QuestionSource {
  if (norm(prompt) === norm(lab.starterPrompt)) return { kind: "starter" };
  const card = lab.cards.find((c) => norm(c.prompt) === norm(prompt));
  if (card) return { kind: "card", cardId: card.id };
  return { kind: "learner", text: prompt };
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
  /** Only "REC" exists in this slice; LIVE arrives with Phase 1 PR 3. */
  mode: "REC" | "LIVE";
  cassetteId: string;
  cardId: string;
  prompts: string[];
  /** Questions the replay precheck refused (edited away from the card). */
  refusedPrompts?: string[];
  /** Where the asked question came from; absent when nothing was asked. */
  source?: QuestionSource["kind"];
  /** Verbatim text when source is "learner" (shown back to learner and teacher). */
  learnerText?: string;
  replies: RunReply[];
  /** Times the program's AI function actually ran (awaited calls). */
  calls: number;
  /** New model requests this Run made. Always 0 in REC: recordings replay. */
  newModelRequests: number;
  /** stdout showed an un-awaited coroutine. */
  sawCoroutine: boolean;
};

export type CheckEntry = {
  id: string;
  ts: number;
  runId: string;
  cardId: string;
  cassetteId: string;
  turnId: string;
  replyHash: string;
  excerptId: string;
  excerptVersion: string;
  verdict: Verdict;
  sentences: number[];
  missingWords: string[];
  attempts: number;
  firstTry: boolean;
  fixture: boolean;
  message: string;
};

export type AgentLabState = {
  selectedCard?: string;
  runs?: AgentRunRecord[];
  prediction?: string;
  /** When the prediction was chosen. A prediction only counts for a Run that
   *  started AFTER it; one picked after seeing replies is not a prediction. */
  predictionTs?: number;
  ownQuestionPending?: string;
  /** Accepted claim checks. NOT capped: one can only be added per keyed reply
   *  (3 per excerpt version in M7 L1), so the log is bounded by the lesson. */
  checks?: CheckEntry[];
  investigate?: Record<string, string>;
  /** Durable achievement evidence, kept apart from the capped `runs` history:
   *  the first passing Run of each step (keyed by task id) and the Run behind
   *  each accepted check (keyed "check:<checkId>"). Bounded by the lesson. */
  milestones?: Record<string, AgentRunRecord>;
  /** The quiz preview: what the child's program last wrote to quiz.json. */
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

export const PREDICT_FIRST = "Make your prediction in the panel first, then Run.";

/** True when a prediction was chosen before this Run started. */
export function predictedBefore(lab: AgentLabState | undefined, run: AgentRunRecord): boolean {
  return !!lab?.prediction && lab.predictionTs !== undefined && lab.predictionTs < run.ts;
}

/** Why a Run must not start at all ("" = it may). Checked BEFORE Python runs,
 *  so no reply is revealed to a learner who has not predicted yet. */
export function runBlock(kind: AgentPanelKind | undefined, lab: AgentLabState | undefined): string {
  if (kind === "repeat" && (!lab?.prediction || lab.predictionTs === undefined)) return PREDICT_FIRST;
  return "";
}

/** The prediction is fixed once a three-reply Run has happened after it. */
export function predictionLocked(lab: AgentLabState | undefined, taskId: string): boolean {
  if (!lab?.prediction || lab.predictionTs === undefined) return false;
  const after = (r: AgentRunRecord | undefined) => !!r && r.taskId === taskId && r.ts > lab.predictionTs! && r.replies.length >= 3;
  return (lab.runs ?? []).some(after) || after(lab.milestones?.[taskId]);
}

export type Gate = { ok: true } | { ok: false; message: string; silent?: boolean };

export const NEVER_RAN =
  "The AI function never ran, so nothing was asked. Add `await` before `ai.ask(…)`.";

export const DEBUG_NO_REPLY =
  "Read what printed, the warning and the calls counter. Then answer the panel's question and fix the program.";

/** Extra completion conditions on top of the step's validator. */
export function agentGate(kind: AgentPanelKind, run: AgentRunRecord | undefined, lab: AgentLabState | undefined): Gate {
  if (!run) return { ok: false, message: "This step needs its recorded practice to run. Tell your teacher." };
  if (kind === "check") {
    // Step 6 completes only when the claim check is accepted, never on a Run.
    return { ok: false, silent: true, message: "Now check the claim below your code: choose a verdict, then show your evidence." };
  }
  // The debug step's Investigate question asks WHY there is no reply, so its
  // gate points at the evidence instead of handing over the answer.
  if (run.calls === 0) return { ok: false, message: kind === "debug" ? DEBUG_NO_REPLY : NEVER_RAN };
  if (kind === "repeat") {
    if (!predictedBefore(lab, run)) return { ok: false, message: PREDICT_FIRST };
    if (run.calls < 3) return { ok: false, message: `your program asked ${run.calls} time${run.calls === 1 ? "" : "s"}. Ask the same question three times.` };
    if (new Set(run.prompts.map(norm)).size > 1) return { ok: false, message: "ask the SAME question each time, so the replies can be compared." };
  }
  return { ok: true };
}

export type Submission = { verdict: Verdict; sentences: number[]; missingWords: string[]; readAll: boolean };

const VERDICT_WORD: Record<Verdict, string> = { supported: "Supported", contradicted: "Contradicted", "not-covered": "Not covered" };

/** Judge one submission against the key for the reply actually shown.
 *  attempt is 1-based. The same wrong answer can never pass: acceptance depends
 *  only on the submission matching the key, never on persistence. */
export function judge(key: ClaimKey, sub: Submission, attempt: number, sentenceCount: number): { accepted: boolean; message: string } {
  const n = key.sentences[0];
  const later = attempt >= 2;
  if (sub.verdict !== key.verdict) {
    if (key.verdict === "not-covered") {
      return { accepted: false, message: later
        ? `None of the ${sentenceCount} sentences settles ${key.missingInfo}.`
        : `Which sentence settles ${key.missingInfo}? Mentioning the topic isn't enough.` };
    }
    if (sub.verdict === "not-covered") {
      return { accepted: false, message: later ? `Read sentence ${n}.` : `The excerpt does talk about this. Look for ${key.topic}.` };
    }
    if (sub.verdict === "supported") {
      return { accepted: false, message: later
        ? `Read sentence ${n}. Can both it and the claim be true?`
        : `Look again at what the excerpt says about ${key.topic}.` };
    }
    return { accepted: false, message: later
      ? `Sentence ${n} backs the claim in other words.`
      : "Which sentence conflicts with it? Different words aren't a conflict." };
  }
  if (key.verdict === "not-covered") {
    if (!sub.readAll) return { accepted: false, message: "Read every sentence first, then tick the box." };
    const missing = new Set((key.missing ?? []).map((w) => w.toLowerCase()));
    const hit = sub.missingWords.some((w) => missing.has(w.toLowerCase()));
    if (!hit) return { accepted: false, message: "Right verdict. Now tap the words in the claim that the excerpt doesn't settle." };
    return { accepted: true, message: `Checked: not covered. The excerpt doesn't settle ${key.missingInfo}. It may still be true.` };
  }
  if (!sub.sentences.length) return { accepted: false, message: "Right verdict. Now tap the sentence that shows it." };
  const ok = new Set(key.sentences);
  if (!sub.sentences.every((s) => ok.has(s))) {
    return { accepted: false, message: `Right verdict. That sentence is about something else; find the one about ${key.topic}.` };
  }
  return {
    accepted: true,
    message: key.verdict === "supported"
      ? `Checked: supported by sentence ${[...sub.sentences].sort((a, b) => a - b).join(" and ")}.`
      : `Checked: contradicted by sentence ${n}. The excerpt says ${key.excerptSays}.`,
  };
}

export function verdictWord(v: Verdict): string {
  return VERDICT_WORD[v];
}

/** Claim words as tappable chips (punctuation stripped). */
export function claimWords(claim: string): string[] {
  return claim.split(/\s+/).map((w) => w.replace(/[.,;:!?"'()]/g, "")).filter(Boolean);
}

export type Recap = { firstRun: string; repeat: string; check: string; parentLine: string };

export const NOT_DONE = "Not done yet.";

/** Milestone keys: a step's first passing Run, and the Run behind a check. */
export const milestoneKey = { step: (taskId: string) => taskId, check: (checkId: string) => `check:${checkId}` };

/** Recap text composed from SAVED evidence (spec §5 step 9). Capability
 *  headings are static; every accomplishment, in the rows AND in the line for
 *  home, comes only from the milestone that proves it. No milestone, no claim. */
export function composeRecap(state: AgentLabState | undefined, lab: LabConfig): Recap {
  const ms = state?.milestones ?? {};
  const first = ms[milestoneKey.step("first-request")];
  const rep = ms[milestoneKey.step("ask-again")];
  const chk = [...(state?.checks ?? [])].reverse().find((c) => c.excerptVersion === lab.excerpt.version);

  const live = first?.mode === "LIVE";
  const own = live && first?.source === "learner";
  const isFixture = (r?: AgentRunRecord) => !!r?.replies.some((x) => x.source === "fixture");
  const firstRun = !first
    ? NOT_DONE
    : own ? "Live · my own question"
      : live ? "Live · a prepared question"
        : `Recorded reply · ${cardById(lab, first.cardId).label}${isFixture(first) ? " (development fixture)" : ""}`;

  const distinct = rep ? new Set(rep.replies.map((x) => x.hash)).size : 0;
  const repeat = !rep ? NOT_DONE
    : distinct > 1 ? `My three replies weren't all the same (${distinct} different wordings).`
      : "My three replies matched this time. They can still vary.";

  const check = chk ? chk.message : NOT_DONE;

  const said: string[] = [];
  if (first) {
    said.push(own ? "I wrote a Python program that sent my own question to an AI."
      : live ? "I wrote a Python program that sent a prepared question to an AI."
        : "I wrote a Python program that calls an AI, and ran it on a recorded reply to a prepared question.");
  }
  if (rep) said.push(distinct > 1 ? "When I asked the same question three times, the replies changed." : "When I asked the same question three times, the replies matched, though they can change.");
  if (chk) said.push(`I checked an AI claim against our science excerpt: ${verdictWord(chk.verdict).toLowerCase()}.`);
  const usedFixture = isFixture(first) || isFixture(rep) || !!chk?.fixture;
  const parentLine = said.length ? said.join(" ") + (usedFixture ? " (Development fixtures, not real recordings.)" : "") : "";
  return { firstRun, repeat, check, parentLine };
}

const MAX_RUNS = 40;

/** Keep the project blob small. Only the diagnostic Run history is bounded;
 *  checks and milestones are achievements and are never trimmed. */
export function capAgentLab(lab: AgentLabState): AgentLabState {
  return { ...lab, runs: lab.runs ? lab.runs.slice(-MAX_RUNS) : lab.runs };
}

/** Milestones union by key; when both sides have one, the EARLIER Run wins
 *  (a milestone is the first time something was achieved). */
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
    investigate: { ...(server?.investigate ?? {}), ...(local?.investigate ?? {}) },
  });
}

/** Steps still open, in lesson order. A Quiz Master lesson ships (portfolio,
 *  "Project shipped") only when this is empty: Finish on the last slide must
 *  not complete a lesson whose coding steps were skipped. */
export function stepsLeftToShip(taskIds: string[], completed: Iterable<string>): string[] {
  const done = new Set(completed);
  return taskIds.filter((id) => !done.has(id));
}
