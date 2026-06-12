/**
 * Public-share routes for App Lab projects.
 *
 * The Share feature is currently disabled in the client (see
 * [share-ui] markers) and the standalone schema doesn't include the
 * project_states table this depended on, so the route returns a clean
 * 404 instead of throwing 'table not found' on every probe. When
 * Share comes back online, restore the original Supabase lookup here.
 */

import { Router } from "express";

const router = Router();

router.get("/:handle/:projectId", (req, res) => {
  const { handle, projectId } = req.params;
  if (!handle || !projectId) {
    return res.status(400).json({ error: "missing handle or projectId" });
  }
  return res.status(404).json({ error: "share player is not available in this build" });
});

export default router;
