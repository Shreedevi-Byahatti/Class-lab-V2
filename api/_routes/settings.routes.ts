// Settings — slimmed for the standalone product: per-user API keys
// (the original BrightChamps "bring your own key" feature) are not
// supported here, since the admin pays centrally via the server's env
// vars. /me returns just identity; keys endpoints have been removed.
import { Router } from "express";
import { requireAuth } from "../_utils/auth.js";
import { isAdminEmail, canManageInvites } from "../_utils/auth.js";

const router = Router();

router.get("/me", requireAuth, async (req, res) => {
  res.json({
    userId: req.userId,
    email: req.userEmail,
    role: isAdminEmail(req.userEmail) ? "admin" : "teacher",
    hasFalKey: false,
    hasOpenAIKey: false,
    canManageInvites: await canManageInvites(req.userEmail),
  });
});

export default router;
