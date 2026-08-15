-- ════════════════════════════════════════════════════════════════════
-- 018 — post_reads.answers (What's New: 3-question read-check answers)
--
-- WHY: after a teacher clicks "I've read this" on a What's New post, she is
-- asked 3 quick comprehension questions she could only answer if she actually
-- read the article. Her answers are captured so admins can see whether the
-- briefing truly landed (not just that the ack button was clicked). This adds
-- one column to the existing post_reads table (migration 014) to hold them.
--
-- EXPAND/CONTRACT — pure EXPAND, backward-compatible:
--   • Adds one NULLABLE jsonb column to an existing table. Existing rows,
--     reads, and the /track write path are completely unaffected.
--   • The API write path (POST /api/whats-new/answers) starts populating it
--     AFTER this is applied + deployed (api/_routes/whatsnew.routes.ts).
--   • Apply this BEFORE (or with) deploying that code. If the code ships
--     first, the /answers write fails and the CLIENT swallows it
--     (fire-and-forget, keepalive) — marking-as-read is a SEPARATE write and
--     still succeeds, so there is no user-facing breakage either ordering.
--
-- ROLLBACK:  alter table public.post_reads drop column if exists answers;
--   Loses only captured answers; the read/ack funnel is untouched.
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- ════════════════════════════════════════════════════════════════════

-- answers: { at, total, score, items: [{ i, picked, correctIndex, correct }] } — the
-- teacher's read-check submission for this (teacher, post). NULL until she
-- answers (she can skip; the read status does not depend on this).
alter table public.post_reads
  add column if not exists answers jsonb;
