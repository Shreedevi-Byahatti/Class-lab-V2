import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import { getProfile, setUserKey, removeUserKey } from "../_utils/userKeys.js";

const router = Router();

// GET /api/settings/me — auth-aware profile + key-presence flags
router.get("/me", requireAuth, async (req, res) => {
  try {
    const p = await getProfile(req.userId!);
    res.json({
      userId: req.userId,
      email: req.userEmail ?? p.email,
      role: p.role,
      hasFalKey: p.hasFalKey,
      hasOpenAIKey: p.hasOpenAIKey,
    });
  } catch (e: any) {
    res.status(500).json({ error: e?.message ?? "failed" });
  }
});

// POST /api/settings/keys/:provider — body { key: string }
const KeyBody = z.object({ key: z.string().min(8).max(500) });
const COL: Record<string, "fal_key" | "openai_key"> = {
  fal: "fal_key",
  openai: "openai_key",
};

router.post("/keys/:provider", requireAuth, async (req, res) => {
  try {
    const col = COL[req.params.provider];
    if (!col) return res.status(400).json({ error: "unknown provider" });
    const { key } = KeyBody.parse(req.body);
    await setUserKey(req.userId!, col, key.trim());
    res.json({ ok: true });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

router.delete("/keys/:provider", requireAuth, async (req, res) => {
  try {
    const col = COL[req.params.provider];
    if (!col) return res.status(400).json({ error: "unknown provider" });
    await removeUserKey(req.userId!, col);
    res.json({ ok: true });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
