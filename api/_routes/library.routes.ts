import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import supabase from "../_utils/supabase.js";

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

// PATCH /api/library/:id — rename an asset (metadata only; storage_path stays)
const PatchBody = z.object({ filename: z.string().min(1).max(120) });
router.patch("/:id", requireAuth, async (req, res) => {
  try {
    const body = PatchBody.parse(req.body);
    const { data, error } = await supabase
      .from("library_assets")
      .update({ filename: body.filename.trim() })
      .eq("user_id", req.userId!)
      .eq("id", req.params.id)
      .select()
      .single();
    if (error) return res.status(500).json({ error: error.message });
    if (!data) return res.status(404).json({ error: "asset not found" });
    res.json({ asset: data });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

// DELETE /api/library/:id — remove an asset row AND its underlying storage object
router.delete("/:id", requireAuth, async (req, res) => {
  // Look up the row first so we know the storage path
  const { data: row, error: getErr } = await supabase
    .from("library_assets")
    .select("storage_path")
    .eq("user_id", req.userId!)
    .eq("id", req.params.id)
    .maybeSingle();
  if (getErr) return res.status(500).json({ error: getErr.message });
  if (!row) return res.status(404).json({ error: "asset not found" });

  // Delete the storage object (best-effort — don't block on storage errors)
  if (row.storage_path) {
    try {
      await supabase.storage.from("class-lab").remove([row.storage_path]);
    } catch (e) {
      // log but continue — orphan storage is recoverable, orphan row is not
      console.warn("[library] storage delete failed:", e);
    }
  }

  const { error } = await supabase
    .from("library_assets")
    .delete()
    .eq("user_id", req.userId!)
    .eq("id", req.params.id);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

export default router;
