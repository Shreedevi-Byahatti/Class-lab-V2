import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import { expandImagePrompt, generateCode, explainError } from "../_generation/aiAssist.js";
import { getEffectiveKey } from "../_utils/userKeys.js";
import { reserveTeacherAi } from "../_utils/limits.js";
import { SafetyUnavailable } from "../_liveai/safety.js";
import { CONCY_LINES, concyAudience, concyChat, concySafety, concySafetyMode, screenReply } from "../_liveai/concy.js";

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
  /** The lesson's grade band ("1-2", "6-8"): Concy speaks to that age. */
  ageBand: z.string().max(16).optional(),
});
router.post("/chat", requireAuth, async (req, res) => {
  if (!(await teacherAiGate(req, res))) return;
  try {
    const body = ChatBody.parse(req.body);
    const openaiKey = await openaiKeyFor(req.userId!);
    const r = await concyChat()({
      messages: body.messages,
      context: body.context,
      openaiKey,
      audience: concyAudience(null, body.ageBand),
    });
    // A teacher's own messages are not screened (an adult, and the help lines
    // are written for children), but the reply is: a teacher previewing a
    // lesson sees exactly what a child would (PHASE-0-CONCY.md).
    // Same rule as the student route: a vendor-flagged reply is withheld in
    // both modes; in monitor mode nothing else is.
    const enforce = concySafetyMode() === "enforce";
    try {
      const { verdict } = await screenReply(concySafety(openaiKey), r.reply, body.messages[body.messages.length - 1]?.content ?? "", !enforce);
      if (!verdict.ok && (enforce || verdict.byVendor)) return res.json({ reply: CONCY_LINES.replyRefused, costCents: r.costCents, safety: "reply" });
    } catch (e) {
      if (!(e instanceof SafetyUnavailable)) throw e;
      if (enforce) return res.status(503).json({ error: CONCY_LINES.unavailable, reason: "concy_unavailable" });
    }
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
