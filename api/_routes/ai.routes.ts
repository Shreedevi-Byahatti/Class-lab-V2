import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import { expandImagePrompt, generateCode, explainError, chat } from "../_generation/aiAssist.js";
import { getEffectiveKey } from "../_utils/userKeys.js";
import { reserveTeacherAi } from "../_utils/limits.js";
import { handleLessonAi } from "../_utils/lessonAi.js";
import { serverDeps, logTeacherLessonAi } from "../_utils/lessonAiDeps.js";

const router = Router();

/** Per-hour rate limit + daily-budget block for a teacher AI text call. These
 *  are cheap (sub-cent to 2¢) so we don't $-account them precisely — est 0 just
 *  applies the 60/hr loop-brake and refuses if the account is already over its
 *  daily $ cap. Returns true if the request may proceed (else it has already
 *  sent the 429 response). */
async function teacherAiGate(req: any, res: any): Promise<boolean> {
  const guard = await reserveTeacherAi(req.userId!, 0);
  if (!guard.ok) {
    if (guard.retryAfterSec) res.setHeader("Retry-After", String(guard.retryAfterSec));
    res.status(guard.status).json({ error: guard.error, reason: guard.reason });
    return false;
  }
  return true;
}

async function openaiKeyFor(userId: string): Promise<string> {
  return getEffectiveKey(userId, "openai_key", "OPENAI_API_KEY");
}

// POST /api/ai/lesson — live AI inside a Quiz Master lesson, for teachers and
// the teacher preview. Same handler as /api/play/ai/lesson; not gated by
// LESSON_AI_LIVE (teachers preview before launch), with its own hourly limit.
router.post("/lesson", requireAuth, async (req, res) => {
  // The same gate as every other teacher AI route: the shared hourly brake and
  // the account's daily $ cap (reserveTeacherAi), settled with the real cost.
  const guard = await reserveTeacherAi(req.userId!, 1);
  if (!guard.ok) {
    if (guard.retryAfterSec) res.setHeader("Retry-After", String(guard.retryAfterSec));
    return res.status(guard.status).json({ error: guard.error, reason: guard.reason });
  }
  try {
    let key: string | undefined;
    try { key = (await openaiKeyFor(req.userId!)) || undefined; } catch { key = undefined; }
    const o = await handleLessonAi(req.body, { role: "teacher", userId: req.userId! }, serverDeps(key));
    guard.settle(o.log?.billable ? Math.ceil(o.log.costMicroUsd / 10_000) : 0);
    if (o.log) logTeacherLessonAi(req.userId!, o.log);
    res.status(o.http).json(o.body);
  } catch (e: any) {
    guard.settle(0);
    console.error("[lesson-ai] teacher route failed:", e?.message ?? e);
    res.status(500).json({ error: "lesson AI failed" });
  }
});

// POST /api/ai/prompt — expand a short description into a rich image/video prompt
const PromptBody = z.object({
  shortDesc: z.string().min(1).max(500),
  modality: z.enum(["image", "video"]).default("image"),
  styleHint: z.string().optional(),
  /** Grade band of the current project (e.g. "7-8"); tunes the audience clause
   *  of the expansion prompt. Optional; falls back to a safe middle-school
   *  default in expandImagePrompt. */
  ageBand: z.string().max(16).optional(),
});
router.post("/prompt", requireAuth, async (req, res) => {
  if (!(await teacherAiGate(req, res))) return;
  try {
    const body = PromptBody.parse(req.body);
    const openaiKey = await openaiKeyFor(req.userId!);
    const r = await expandImagePrompt({ ...body, openaiKey });
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// POST /api/ai/code — generate code from a natural-language description
const CodeBody = z.object({
  language: z.enum(["python", "javascript", "html", "p5js"]).default("python"),
  description: z.string().min(1).max(1000),
  existingCode: z.string().optional(),
  contextFiles: z
    .array(
      z.object({
        name: z.string(),
        mime: z.string(),
        widthPx: z.number().optional(),
        heightPx: z.number().optional(),
      }),
    )
    .optional(),
});
router.post("/code", requireAuth, async (req, res) => {
  if (!(await teacherAiGate(req, res))) return;
  try {
    const body = CodeBody.parse(req.body);
    const openaiKey = await openaiKeyFor(req.userId!);
    const r = await generateCode({ ...body, openaiKey });
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// POST /api/ai/explain — explain a traceback in kid-friendly language
const ExplainBody = z.object({
  language: z.string(),
  code: z.string(),
  traceback: z.string(),
});
router.post("/explain", requireAuth, async (req, res) => {
  if (!(await teacherAiGate(req, res))) return;
  try {
    const body = ExplainBody.parse(req.body);
    const openaiKey = await openaiKeyFor(req.userId!);
    const r = await explainError({ ...body, openaiKey });
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// POST /api/ai/chat — context-aware chatbot
const ChatBody = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .min(1)
    .max(20),
  context: z
    .object({
      projectTitle: z.string().optional(),
      currentTaskTitle: z.string().optional(),
      currentCode: z.string().optional(),
      recentError: z.string().optional(),
      /** Free-form additional context lines (completed steps, asset list,
       *  open files, etc.) appended to the system prompt. */
      extra: z.string().optional(),
    })
    .optional(),
});
router.post("/chat", requireAuth, async (req, res) => {
  if (!(await teacherAiGate(req, res))) return;
  try {
    const body = ChatBody.parse(req.body);
    const openaiKey = await openaiKeyFor(req.userId!);
    const r = await chat({ ...body, openaiKey });
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
