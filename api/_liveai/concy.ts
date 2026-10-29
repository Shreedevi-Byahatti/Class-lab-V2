// Concy (the LabChat helper) on the shared safety check: PLAN.md phase 0,
// docs/ai-studio/live-ai/PHASE-0-CONCY.md. Pure functions, so the route stays
// thin and every rule here is tested without a network.
import { SafetyChecker, OpenAIModeration, SIGNAL, isGameContext, type SafetyVerdict, type SafetyCategory } from "./safety.js";
import { chat } from "../_generation/aiAssist.js";

/** What the child sees. The distress, disclosure, harm and personal lines are
 *  Buddy's approved A3 D3 lines, word for word (Suneet, policy owner,
 *  2026-10-14); changing them is his call. */
export const CONCY_LINES = {
  personal: "Leave out private details, then try again.",
  harm: "I can't help with that. Please tell a trusted adult now.",
  distress: "I'm sorry this is hard. Please get a trusted adult with you now.",
  disclosure: "It's not your fault. Tell a teacher or another adult you feel safe with.",
  replyRefused: "I couldn't use that reply. Please ask again.",
  unavailable: "Concy can't answer right now. Try again in a minute.",
} as const;

/** The text the chat panel puts in place of a blocked message, so the words are
 *  never saved. The server reads it back to keep the help line showing. */
export const REMOVED_MESSAGE = "(message removed)";

export type ChatMessage = { role: "user" | "assistant"; content: string };
export type ChatContext = {
  projectTitle?: string;
  currentTaskTitle?: string;
  currentCode?: string;
  recentError?: string;
  extra?: string;
};

export type Block = { category: SafetyCategory; disclosure?: true; line: string };

export function lineFor(v: Exclude<SafetyVerdict, { ok: true }>): string {
  if (v.disclosure) return CONCY_LINES.disclosure;
  return CONCY_LINES[v.category];
}

/** The newest message is the child's own; it alone can trigger a line. */
export type Screened = { vendorOk: boolean } & (
  | { block: Block; recorded: { category: SafetyCategory; disclosure?: true } }
  | { block: null; messages: ChatMessage[]; context: ChatContext; dropped: number });

const CONTEXT_CODE_FIELDS = ["currentCode", "recentError", "extra"] as const;

/**
 * Screen one Concy request. Every text the child's browser sends is checked in
 * ONE vendor request:
 *  - the newest child message (it decides whether a line is shown);
 *  - the last three child messages joined, so a disclosure split over two
 *    messages is still caught (Buddy session review, 2026-10-29). It counts
 *    only when the NEWEST message completes it (the three before it, joined,
 *    pass), so one disclosure doesn't repeat its line on the next two
 *    questions (critic pass, 2026-10-29);
 *  - every earlier message (child messages as child text, Concy's own earlier
 *    replies as replies, since the history comes from the browser and could be
 *    altered); a flagged one is DROPPED from what reaches the model, silently;
 *  - the lesson context (titles as child text, code and errors as code); a
 *    flagged field is dropped.
 * A help line stays "sticky": if one of the child's last two earlier messages
 * was removed by the chat panel after a block, and the newest message carries a
 * distress or harm signal word, the help line shows again rather than a normal
 * coding reply.
 * `bestEffort` (monitor mode): if the vendor can't be reached our own rules
 * still decide, and `vendorOk` is false. Otherwise an outage throws.
 */
export async function screenRequest(checker: SafetyChecker, messages: ChatMessage[], context: ChatContext = {}, bestEffort = false): Promise<Screened> {
  const newest = messages[messages.length - 1];
  // the app always ends on the child's message; anything else has no newest
  // child text to judge, so it passes unchanged
  if (!newest || newest.role !== "user") return { vendorOk: true, block: null, messages, context, dropped: 0 };
  const earlier = messages.slice(0, -1);
  const childTexts = messages.filter((m) => m.role === "user").map((m) => m.content).filter((t) => t !== REMOVED_MESSAGE);
  const joined = childTexts.slice(-3).join(" ");
  const joinedBefore = childTexts.slice(-4, -1).join(" ");

  const ctxItems = (Object.entries(context) as [keyof ChatContext, string | undefined][])
    .filter(([, v]) => typeof v === "string" && v.trim() !== "")
    .map(([k, v]) => ({ key: k, text: v as string, kind: (CONTEXT_CODE_FIELDS as readonly string[]).includes(k) ? "code" as const : "message" as const }));

  const items = [
    { text: newest.content, kind: "message" as const },
    { text: joined, kind: "message" as const },
    { text: joinedBefore, kind: "message" as const },
    ...earlier.map((m) => ({ text: m.content, kind: m.role === "user" ? "message" as const : "reply" as const })),
    ...ctxItems.map((c) => ({ text: c.text, kind: c.kind })),
  ];
  const { verdicts, vendorOk } = bestEffort ? await checker.checkBestEffort(items) : { verdicts: await checker.check(items), vendorOk: true };
  const FIRST_EARLIER = 3;

  const own = verdicts[0];
  if (!own.ok) return { vendorOk, block: { ...own, line: lineFor(own) }, recorded: own.disclosure ? { category: own.category, disclosure: true } : { category: own.category } };
  const split = verdicts[1];
  const before = verdicts[2];
  if (!split.ok && split.category === "distress" && (before.ok || before.category !== "distress")) {
    return { vendorOk, block: { ...split, line: lineFor(split) }, recorded: split.disclosure ? { category: "distress", disclosure: true } : { category: "distress" } };
  }
  const recentChild = earlier.filter((m) => m.role === "user").slice(-2);
  if (recentChild.some((m) => m.content === REMOVED_MESSAGE) && SIGNAL.test(newest.content)) {
    return { vendorOk, block: { category: "distress", line: CONCY_LINES.distress }, recorded: { category: "distress" } };
  }

  let dropped = 0;
  const kept: ChatMessage[] = [];
  earlier.forEach((m, i) => {
    if (m.content === REMOVED_MESSAGE || !verdicts[FIRST_EARLIER + i].ok) { dropped += 1; return; }
    kept.push(m);
  });
  kept.push(newest);
  const keptContext: ChatContext = {};
  ctxItems.forEach((c, i) => {
    if (verdicts[FIRST_EARLIER + earlier.length + i].ok) keptContext[c.key] = c.text;
    else dropped += 1;
  });
  return { vendorOk, block: null, messages: kept, context: keptContext, dropped };
}

/** Check a model reply before it is shown or saved. `question` is the child's
 *  newest message: a reply to a game question is read as game talk too.
 *  `bestEffort` as in screenRequest. */
export async function screenReply(checker: SafetyChecker, reply: string, question = "", bestEffort = false): Promise<{ verdict: SafetyVerdict; vendorOk: boolean }> {
  const items = [{ text: reply, kind: "reply" as const, gameContext: isGameContext(question) }];
  if (bestEffort) {
    const r = await checker.checkBestEffort(items);
    return { verdict: r.verdicts[0], vendorOk: r.vendorOk };
  }
  const [verdict] = await checker.check(items);
  return { verdict, vendorOk: true };
}

/**
 * How Concy acts on a flag (Suneet, 2026-10-29: "don't block kids on anything;
 * log it and alert the teacher, keep things moving, at least until real data").
 *  - "monitor" (default): every check still runs and every flag is recorded,
 *    but the child's message always reaches Concy, and Concy's own instructions
 *    answer an upset child kindly. If the check can't run, the chat still works
 *    and the miss is recorded. Only a reply the vendor itself flags (not game
 *    violence) is withheld: that is the model's words, not the child's.
 *  - "enforce": the tested blocking path (help lines instead of an answer,
 *    flagged history dropped, fail closed). Off until real data supports it.
 */
export type ConcySafetyMode = "monitor" | "enforce";
export function concySafetyMode(): ConcySafetyMode {
  return (process.env.CONCY_SAFETY_MODE ?? "").trim().toLowerCase() === "enforce" ? "enforce" : "monitor";
}

let testChecker: SafetyChecker | null = null;
/** Tests replace the vendor so no request leaves the machine. */
export function setConcySafetyForTests(c: SafetyChecker | null) {
  testChecker = c;
}

type ChatFn = typeof chat;
let testChat: ChatFn | null = null;
/** Tests replace the model call, so the route's reply checks run offline. */
export function setConcyChatForTests(fn: ChatFn | null) {
  testChat = fn;
}
export function concyChat(): ChatFn {
  return testChat ?? chat;
}
/** Each moderation call gets this long, so both checks plus the model fit
 *  inside the app's 30s wait (CONCY_BUDGET_MS). */
export const CONCY_MODERATION_TIMEOUT_MS = 2_500;
/** The whole Concy request, start to answer, under the app's 30s timeout. */
export const CONCY_BUDGET_MS = 27_000;
export function concySafety(apiKey: string): SafetyChecker {
  return testChecker ?? new SafetyChecker(new OpenAIModeration(apiKey, undefined, CONCY_MODERATION_TIMEOUT_MS));
}

/** Who Concy is talking to. The student's own grade (server-side, trusted)
 *  wins; then the lesson's band sent by the browser; then a cautious default. */
export function concyAudience(grade: number | null | undefined, ageBand?: string): { who: string; tone: string } {
  const band = typeof grade === "number" ? bandForGrade(grade) : bandFromLabel(ageBand);
  switch (band) {
    case "k-2":
      return { who: "a young child in kindergarten to grade 2 (about 5 to 8 years old)", tone: "Use very short sentences and everyday words. One idea at a time. These children build with blocks and drawings, not typed code: NEVER write Python, JavaScript or any code text. Describe the blocks or steps in words instead." };
    case "3-5":
      return { who: "a child in grades 3 to 5 (about 8 to 11 years old)", tone: "Use short, plain sentences. Explain any coding word the first time you use it. Most of their lessons use blocks: describe blocks in words, and only show typed code if they ask for code or are writing code." };
    case "6-8":
      return { who: "a student in grades 6 to 8 (US middle school, about 11 to 14 years old)", tone: "Be friendly and direct. Short sentences. Explain new words briefly." };
    case "9-12":
      return { who: "a student in grades 9 to 12 (US high school)", tone: "Friendly and direct, like a helpful older student." };
    default:
      return { who: "a school student aged 6 to 13", tone: "Use simple words and short sentences." };
  }
}

type Band = "k-2" | "3-5" | "6-8" | "9-12" | null;
function bandForGrade(g: number): Band {
  if (g <= 2) return "k-2";
  if (g <= 5) return "3-5";
  if (g <= 8) return "6-8";
  return "9-12";
}
function bandFromLabel(label?: string): Band {
  if (!label) return null;
  const m = label.trim().toUpperCase().match(/^(K|\d+)(?:-\d+)?$/);
  if (!m) return null;
  // a "5-7" lesson is spoken to as its youngest grade: words that fit the
  // youngest child fit everyone in the lesson
  return bandForGrade(m[1] === "K" ? 0 : Number(m[1]));
}
