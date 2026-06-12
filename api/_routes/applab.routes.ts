/**
 * Public-share routes for App Lab projects.
 *
 * Lets anyone (no auth) open `classlab.app/u/{handle}/a/{projectId}` and
 * play the kid's built game read-only. The data flow:
 *
 *   GET /api/applab/:handle/:projectId
 *     → look up the user by their profile handle (which lives in their
 *       project_states.state.profile.handle, denormalized — we store the
 *       profile inside each state row because there's no separate
 *       profiles table yet)
 *     → return only the appLabProjects[projectId] blob + the petSpriteUrl,
 *       NOTHING ELSE about the user's account
 *
 * The kid's other state (chat history, code, completed tasks, XP) is NEVER
 * exposed via this endpoint. Only the public app payload.
 */

import { Router } from "express";
import supabase from "../_utils/supabase.js";

const router = Router();

router.get("/:handle/:projectId", async (req, res) => {
  const { handle, projectId } = req.params;
  if (!handle || !projectId) return res.status(400).json({ error: "missing handle or projectId" });

  // Profile is stored denormalized inside each state row. We need to find
  // the row whose state.profile.handle matches, scoped to projectId.
  // Supabase's PostgREST supports JSON path filters via `state->profile->>handle`.
  const { data, error } = await supabase
    .from("project_states")
    .select("state")
    .eq("project_id", projectId)
    .filter("state->profile->>handle", "eq", handle)
    .maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: "not found" });

  // Defensive read — never expose chat / xp / completed-tasks / code.
  const state = (data.state ?? {}) as Record<string, unknown>;
  const projects = (state.projects ?? {}) as Record<string, Record<string, unknown>>;
  const projectState = projects[projectId];
  if (!projectState) return res.status(404).json({ error: "project not found for this user" });

  const appLab = (projectState.appLabProjects ?? {}) as Record<string, { blocks?: unknown; petSpriteUrl?: string }>;
  const entry = appLab[projectId];
  if (!entry?.blocks) return res.status(404).json({ error: "no app built yet" });

  res.json({
    blocks: entry.blocks,
    petSpriteUrl: entry.petSpriteUrl ?? null,
    title: typeof state.studentName === "string" ? `${state.studentName}'s App` : "Shared App",
  });
});

export default router;
