import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../utils/auth.js";
import { expandImagePrompt, generateCode, explainError, chat } from "../generation/aiAssist.js";

const router = Router();

// POST /api/ai/prompt — expand a short description into a rich image/video prompt
const PromptBody = z.object({
  shortDesc: z.string().min(1).max(500),
  modality: z.enum(["image", "video"]).default("image"),
  styleHint: z.string().optional(),
});
router.post("/prompt", requireAuth, async (req, res) => {
  try {
    const body = PromptBody.parse(req.body);
    const r = await expandImagePrompt(body);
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
  try {
    const body = CodeBody.parse(req.body);
    const r = await generateCode(body);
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
  try {
    const body = ExplainBody.parse(req.body);
    const r = await explainError(body);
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
    })
    .optional(),
});
router.post("/chat", requireAuth, async (req, res) => {
  try {
    const body = ChatBody.parse(req.body);
    const r = await chat(body);
    res.json(r);
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
