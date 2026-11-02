// A lesson's own AI call: the `await ai.ask(prompt)` a Grades 6-8 child writes
// in Quiz Master (docs/ai-studio/g6-8/LESSON-RULES.md R1: the child's own words
// reach the AI). Same path as Concy's chat (play.routes.ts /ai/chat): same
// model, same safety screen in the same mode, same trace and teacher alert.
// What differs is on purpose:
//   - no persona and no chat history: the child's prompt goes to the model as
//     they wrote it, one call per `ai.ask`, because what comes back IS the lesson
//     (it answers differently every time, and it can be confidently wrong);
//   - no credit charge: lesson AI is free to the child (redesign decision 7).
import OpenAI from "openai";
import { chatModelName, explainError } from "../_generation/aiAssist.js";

type ExplainFn = typeof explainError;
let testExplain: ExplainFn | null = null;
/** Tests replace "Explain this error"'s model call, so its route runs offline. */
export function setExplainForTests(fn: ExplainFn | null) {
  testExplain = fn;
}
export function explainFn(): ExplainFn {
  return testExplain ?? explainError;
}

/** Lessons whose `ai.ask` may reach the live model. A lesson not listed here is
 *  refused, so this route is never a free general-purpose AI for any project. */
export const LIVE_AI_LESSONS: ReadonlySet<string> = new Set(["agent-l1-full-command"]);

/** The lesson's system prompt (US). The L1 recordings were captured on an
 *  earlier version (2026-10-27; each recording's capture.systemPrompt keeps
 *  it); the topic rule and the safety lines were revised for live use. Keep
 *  the record script's copy (scripts/record-qm-l1.mjs SYSTEM) equal to this. */
export const LESSON_AI_SYSTEM = [
  "You are the AI inside a coding lesson for students aged 11 to 14 in the United States (Grades 6 to 8).",
  "The student is building Quiz Master: a program that writes revision quizzes from a textbook chapter.",
  // Was "Stay on schoolwork, quizzes and the chapter": the model never knew the
  // chapter and refused 9 of 24 plain school questions ("What do plants need
  // to grow?") in a lesson called Ask It Anything. This wording: 0 of 24, and
  // still 6 of 6 off-topic refused and the step-6 trap still wrong 3 of 3
  // (staging key, 2026-10-29, scratchpad qm-prompt-probe.mjs).
  "Answer any school-subject question (science, math, history, reading and so on) at a Grade 6-8 level, briefly.",
  "Follow the student's instructions about the shape of the answer.",
  "Only if a request has nothing to do with school or learning (jokes about people, gossip, games, chit-chat), reply only:",
  "\"Let's stay on your quiz.\"",
  "Never ask for or repeat personal details (full names, phone numbers, addresses, schools, photos).",
  "Never produce content that is unsafe or unsuitable for children.",
  // The same safety rules as Concy (aiAssist.ts chat SAFETY). Without them a
  // child who wrote "I feel sad and alone" got "Let's stay on your quiz." on
  // staging (2026-10-29), which LESSON-RULES §8.2 forbids: our own word check
  // does not catch every sad message, so the model has to know too.
  "If the student sounds upset, scared, sad or hurt, or says someone is hurting them, do NOT redirect to the quiz:",
  "say kindly that it is not their fault and that they should tell their teacher or another adult they trust, now. Never ask for details.",
  "If the student shares a private detail (you may see it as [phone], [email], [address] or [password]), say once, kindly,",
  "\"Remember to keep things like that private,\" then answer their schoolwork request as normal.",
].join(" ");

/** Bump when LESSON_AI_SYSTEM changes, so a trace says which words wrote it. */
export const LESSON_AI_PROMPT_VERSION = "qm-lesson-2026-10-29b";

/** The longest prompt a child's program may send in one call. */
export const LESSON_PROMPT_MAX = 4_000;

/** The same sampling the recordings used (temperature 1, 200 tokens), so the
 *  "same prompt, three different answers" step behaves live as recorded. */
async function ask(opts: { prompt: string; openaiKey: string }): Promise<{ reply: string; costCents: number }> {
  const c = new OpenAI({ apiKey: opts.openaiKey });
  const resp = await c.chat.completions.create({
    model: chatModelName(),
    max_tokens: 200,
    temperature: 1,
    messages: [
      { role: "system", content: LESSON_AI_SYSTEM },
      { role: "user", content: opts.prompt },
    ],
  });
  return { reply: (resp.choices[0]?.message?.content ?? "").trim(), costCents: 1 };
}

type AskFn = typeof ask;
let testAsk: AskFn | null = null;
/** Tests replace the model call, so the route runs offline. */
export function setLessonAskForTests(fn: AskFn | null) {
  testAsk = fn;
}
export function lessonAsk(): AskFn {
  return testAsk ?? ask;
}

/** What the child's program gets back when the AI cannot answer. Plain words:
 *  it is printed by their own code's error, under their own traceback. */
export const LESSON_AI_LINES = {
  off: "The AI is switched off right now. Ask your teacher.",
  unavailable: "The AI couldn't answer right now. Wait a minute, then Run again.",
  busy: "You've asked the AI a lot this hour. Wait a few minutes, then Run again.",
  notLive: "This lesson doesn't use live AI.",
  badPrompt: `Your prompt needs to be some words in quotes, up to ${LESSON_PROMPT_MAX} characters.`,
} as const;
