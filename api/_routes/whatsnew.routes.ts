// What's New bulletin tracking. One authed teacher endpoint that records the
// read/acknowledge/open-lesson funnel into public.post_reads (migration 014).
// Every write is scoped to req.userId (the teacher) — the service-role client
// bypasses RLS, so owner-filtering here is the only tenancy guard (CLAUDE.md §5).
import { Router } from "express";
import { requireAuth } from "../_utils/auth.js";
import supabase from "../_utils/supabase.js";
import { TrackBody, MILESTONE_COL, AnswersBody, buildAnswersBlob } from "./whatsnew.logic.js";

const router = Router();

// POST /api/whats-new/track — { slug, event } where event ∈ open | ack | open_lesson.
// Idempotent: first_opened_at is stamped once (table default) and never
// overwritten on re-open; ack / open_lesson stamp their own timestamp.
router.post("/track", requireAuth, async (req, res) => {
  try {
    const { slug, event } = TrackBody.parse(req.body);
    const teacherId = req.userId!;

    // 1. Ensure the (teacher, post) row exists WITHOUT clobbering an existing
    //    first_opened_at. ignoreDuplicates → ON CONFLICT DO NOTHING, so a
    //    re-open is a no-op and the original first_opened_at survives.
    const { error: ensureErr } = await supabase
      .from("post_reads")
      .upsert(
        { teacher_id: teacherId, post_slug: slug },
        { onConflict: "teacher_id,post_slug", ignoreDuplicates: true }
      );
    if (ensureErr) throw new Error(ensureErr.message);

    // 2. Stamp the milestone column for ack / open_lesson (open stamps none).
    const col = MILESTONE_COL[event];
    if (col) {
      const { error: stampErr } = await supabase
        .from("post_reads")
        .update({ [col]: new Date().toISOString() })
        .eq("teacher_id", teacherId)
        .eq("post_slug", slug);
      if (stampErr) throw new Error(stampErr.message);
    }

    res.json({ ok: true });
  } catch (e: any) {
    const status = e?.issues ? 400 : 500;
    console.error("[/api/whats-new/track] error:", e?.message ?? e);
    res.status(status).json({ error: e?.message ?? "failed" });
  }
});

// POST /api/whats-new/answers — { slug, answers } from the 3-question read-check.
// A SEPARATE write from /track's "ack", so marking-as-read is never affected by
// this. Stores the answers blob in the post_reads.answers jsonb column (015).
router.post("/answers", requireAuth, async (req, res) => {
  try {
    const { slug, answers } = AnswersBody.parse(req.body);
    const teacherId = req.userId!;

    // Ensure the (teacher, post) row exists without clobbering first_opened_at.
    const { error: ensureErr } = await supabase
      .from("post_reads")
      .upsert(
        { teacher_id: teacherId, post_slug: slug },
        { onConflict: "teacher_id,post_slug", ignoreDuplicates: true }
      );
    if (ensureErr) throw new Error(ensureErr.message);

    const { error: updErr } = await supabase
      .from("post_reads")
      .update({ answers: buildAnswersBlob(answers, new Date().toISOString()) })
      .eq("teacher_id", teacherId)
      .eq("post_slug", slug);
    if (updErr) throw new Error(updErr.message);

    res.json({ ok: true });
  } catch (e: any) {
    const status = e?.issues ? 400 : 500;
    console.error("[/api/whats-new/answers] error:", e?.message ?? e);
    res.status(status).json({ error: e?.message ?? "failed" });
  }
});

export default router;
