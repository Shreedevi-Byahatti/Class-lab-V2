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

  // Rows can ALIAS one storage object: a code output saved before replacement
  // existed left several rows on the same storage_path. Removing the object and
  // then only the selected row left every sibling pointing at bytes that no
  // longer exist -- a broken preview, and a reference the client still treats as
  // stored. Gather the whole alias set first, keyed on the storage path.
  const aliasIds: string[] = [req.params.id];
  if (row.storage_path) {
    const { data: siblings, error: sibErr } = await supabase
      .from("library_assets")
      .select("id")
      .eq("user_id", req.userId!)
      .eq("storage_path", row.storage_path);
    // A FAILED lookup is not an empty alias set. Ignoring this error meant a
    // query failure read as "no siblings", after which the object was removed
    // and one row deleted -- recreating the orphaned-sibling defect precisely
    // under the failure conditions this route is meant to survive. Refuse
    // before anything destructive happens; the caller can retry.
    if (sibErr) {
      return res.status(500).json({ error: "could not resolve related files; nothing was deleted" });
    }
    for (const sib of siblings ?? []) {
      if (sib.id && !aliasIds.includes(sib.id)) aliasIds.push(sib.id);
    }
  }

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
    .in("id", aliasIds);
  if (error) return res.status(500).json({ error: error.message });
  // The caller has to forget every alias, not just the one that was clicked.
  res.json({ ok: true, deletedIds: aliasIds });
});

export default router;
