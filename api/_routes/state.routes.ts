// Teacher-sandbox state endpoints.
//
// "Sandbox" = a teacher working on a project OUTSIDE any specific room
// (her own preview / rehearsal namespace). Persisted server-side so it
// survives device switches, browser resets, and private windows — and so
// we can answer analytics questions (started/completed counts, time to
// complete, cost per project).
//
// Other progress contexts have their own tables and are NOT touched here:
//   • Per-(teacher, room) progress  → public.room_teacher_progress
//   • Per-student progress          → public.student_progress
//
// Schema (migration 004_library_and_states.sql):
//   project_states (
//     user_id, project_id, state jsonb,
//     started_at, completed_at, total_cost_cents,
//     unique(user_id, project_id)
//   )
//
// Auth: every handler requires the teacher's Supabase JWT (requireAuth)
// and scopes every read/write by req.userId. The service-role client is
// used for the actual DB hit — same pattern as tools.routes.ts.
import { Router } from "express";
import { z } from "zod";
import { requireAuth } from "../_utils/auth.js";
import supabase from "../_utils/supabase.js";
import { audit } from "../_utils/audit.js";
import { idempotency } from "../_utils/idempotency.js";

const router = Router();

/** Stable row shape the client expects (matches ProjectStateRow in
 *  client/src/lib/api.ts). All callers map these to that exact type. */
type ProjectStateRow = {
  id: string;
  user_id: string;
  project_id: string;
  state: Record<string, unknown>;
  started_at: string;
  completed_at: string | null;
  total_cost_cents: number;
};

/** Path-param validator — guard against garbage / oversize projectId in the URL. */
const ProjectIdParam = z
  .string()
  .min(1)
  .max(128)
  .regex(/^[a-z0-9-]+$/i, "projectId must be url-safe (a-z, 0-9, hyphen)");

// ──────────────────────────────────────────────────────────────────────
// GET /api/state — every project this teacher has touched.
// Used by the dashboard / portfolio to list her work.
// ──────────────────────────────────────────────────────────────────────
router.get("/", requireAuth, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from("project_states")
      .select("id, user_id, project_id, state, started_at, completed_at, total_cost_cents")
      .eq("user_id", req.userId!)
      .order("started_at", { ascending: false });
    if (error) throw new Error(error.message);
    res.json({ projectStates: (data ?? []) as ProjectStateRow[] });
  } catch (e: any) {
    console.error("[/api/state] list error:", e?.message ?? e);
    res.status(500).json({ error: e?.message ?? "failed" });
  }
});

// ──────────────────────────────────────────────────────────────────────
// GET /api/state/:projectId — single row for the workspace-load merge.
// ──────────────────────────────────────────────────────────────────────
router.get("/:projectId", requireAuth, async (req, res) => {
  try {
    const projectId = ProjectIdParam.parse(req.params.projectId);
    const { data, error } = await supabase
      .from("project_states")
      .select("id, user_id, project_id, state, started_at, completed_at, total_cost_cents")
      .eq("user_id", req.userId!)
      .eq("project_id", projectId)
      .maybeSingle();
    if (error) throw new Error(error.message);
    res.json({ projectState: (data as ProjectStateRow | null) ?? null });
  } catch (e: any) {
    const status = e?.issues ? 400 : 500;
    console.error("[/api/state/:projectId] get error:", e?.message ?? e);
    res.status(status).json({ error: e?.message ?? "failed" });
  }
});

// ──────────────────────────────────────────────────────────────────────
// PUT /api/state/:projectId — upsert. Writes the client state blob.
//
// completed_at semantics (load-bearing):
//   • body.completed=false → never touched (stays null until she ships)
//   • body.completed=true  → stamped ONLY on the first completion. If the
//     row already has a completed_at, we leave it alone. This preserves
//     the original "shipped on X" timestamp across subsequent saves and
//     across the per-namespace once-only celebration logic in the store.
// Costs one extra SELECT before the upsert. On the 500ms autosave
// debounce that's nothing.
// ──────────────────────────────────────────────────────────────────────
const UpsertBody = z.object({
  state: z.record(z.string(), z.any()),
  totalCostCents: z.number().int().min(0).optional(),
  completed: z.boolean().optional(),
});

router.put("/:projectId", requireAuth, idempotency(), async (req, res) => {
  try {
    const projectId = ProjectIdParam.parse(req.params.projectId);
    const body = UpsertBody.parse(req.body);

    // Decide completed_at:
    //   • body.completed === true  → stamp ONCE (preserve a prior ship date)
    //   • body.completed === false → CLEAR (a reset/refresh genuinely
    //     un-completes the project; without this the stale timestamp floods
    //     back on the next load → finale re-fires + portfolio stuck "Completed")
    //   • body.completed undefined → leave the column untouched (partial save)
    let stampCompletedAt: string | undefined;
    let clearCompletedAt = false;
    if (body.completed === true) {
      const { data: existing, error: readErr } = await supabase
        .from("project_states")
        .select("completed_at")
        .eq("user_id", req.userId!)
        .eq("project_id", projectId)
        .maybeSingle();
      if (readErr) throw new Error(readErr.message);
      if (!existing?.completed_at) stampCompletedAt = new Date().toISOString();
    } else if (body.completed === false) {
      clearCompletedAt = true;
    }

    const upsertRow: Record<string, unknown> = {
      user_id: req.userId,
      project_id: projectId,
      state: body.state,
    };
    // Only write total_cost_cents if the client provided it. Defaulting to 0
    // on an upsert would silently regress any previously-recorded total if a
    // malformed save (or a typo by a future caller) omitted the field.
    if (body.totalCostCents !== undefined) upsertRow.total_cost_cents = body.totalCostCents;
    if (stampCompletedAt) upsertRow.completed_at = stampCompletedAt;
    else if (clearCompletedAt) upsertRow.completed_at = null;

    const { data, error } = await supabase
      .from("project_states")
      .upsert(upsertRow, { onConflict: "user_id,project_id" })
      .select("id, user_id, project_id, state, started_at, completed_at, total_cost_cents")
      .single();
    if (error) throw new Error(error.message);

    audit({
      actorUserId: req.userId!,
      action: "state.upsert",
      resourceType: "project_states",
      resourceId: `${req.userId!}:${projectId}`,
      after: {
        completed: !!stampCompletedAt,
        totalCostCents: body.totalCostCents,
      },
    });

    res.json({ projectState: data as ProjectStateRow });
  } catch (e: any) {
    const status = e?.issues ? 400 : 500;
    console.error("[/api/state/:projectId] put error:", e?.message ?? e);
    res.status(status).json({ error: e?.message ?? "failed" });
  }
});

export default router;
