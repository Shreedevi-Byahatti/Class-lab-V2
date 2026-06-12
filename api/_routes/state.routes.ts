import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import supabase from "../_utils/supabase.js";

const router = Router();

// GET /api/state — list this user's project states (one row per project)
router.get("/", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("project_states")
    .select("*")
    .eq("user_id", req.userId!)
    .order("started_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({ projectStates: data });
});

// GET /api/state/:projectId — single project state
router.get("/:projectId", requireAuth, async (req, res) => {
  const { data, error } = await supabase
    .from("project_states")
    .select("*")
    .eq("user_id", req.userId!)
    .eq("project_id", req.params.projectId)
    .maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ projectState: data });
});

// PUT /api/state/:projectId — upsert the state blob for this project
const UpsertBody = z.object({
  state: z.record(z.string(), z.any()),
  totalCostCents: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
});
router.put("/:projectId", requireAuth, async (req, res) => {
  try {
    const body = UpsertBody.parse(req.body);
    const upsert: Record<string, unknown> = {
      user_id: req.userId,
      project_id: req.params.projectId,
      state: body.state,
    };
    if (typeof body.totalCostCents === "number") upsert.total_cost_cents = body.totalCostCents;
    if (body.completed === true) upsert.completed_at = new Date().toISOString();

    const { data, error } = await supabase
      .from("project_states")
      .upsert(upsert, { onConflict: "user_id,project_id" })
      .select()
      .single();
    if (error) throw new Error(error.message);
    res.json({ projectState: data });
  } catch (e: any) {
    res.status(400).json({ error: e?.message ?? "failed" });
  }
});

export default router;
