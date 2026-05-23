import { Router } from "express";
import { requireAuth } from "../utils/auth.js";
import supabase from "../utils/supabase.js";

const router = Router();

// GET /api/library?kind=image&source=ai-image&projectId=...
router.get("/", requireAuth, async (req, res) => {
  const q = supabase
    .from("library_assets")
    .select("*")
    .eq("user_id", req.userId!)
    .order("created_at", { ascending: false });

  if (req.query.kind) q.eq("kind", String(req.query.kind));
  if (req.query.source) q.eq("source", String(req.query.source));
  if (req.query.projectId) q.eq("source_project_id", String(req.query.projectId));

  const { data, error } = await q;
  if (error) return res.status(500).json({ error: error.message });
  res.json({ assets: data });
});

// DELETE /api/library/:id — remove an asset (does NOT delete the storage object yet; v2)
router.delete("/:id", requireAuth, async (req, res) => {
  const { error } = await supabase
    .from("library_assets")
    .delete()
    .eq("user_id", req.userId!)
    .eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

export default router;
