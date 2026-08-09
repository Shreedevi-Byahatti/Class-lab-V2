-- 012_paid_classrooms.sql
-- Paid Classrooms — demo/paid split, student type, per-lesson progress.
-- See docs/paid-experience/adr-001-paid-classrooms.md.
--
-- APPLY BY HAND, in Supabase SQL Editor, in the phase order below.
-- Every column defaults to the DEMO behaviour, so running (A)+(B) changes
-- nothing about existing rooms/students/robo progress — the demo track is
-- untouched. (C) is a one-way door: run it LAST, after a backup and after the
-- scoped-read server code is DEPLOYED. The progress upsert is BARE (no explicit
-- onConflict) — it uses the table PRIMARY KEY as its conflict target, so it
-- adapts to the new composite PK automatically once (C) runs. (See Phase C.)
--
-- ⚠️ OPERATIONAL GUARDRAIL — the deploy-ordering window:
--   The DEMO track is safe at every step (a demo student has ONE canonical
--   project, so the single-row PK + scoped read round-trip fine before OR after
--   C). But a PAID classroom stores per-lesson progress ONLY once (C) is live.
--   Between the code deploy and running (C), the PK is still (student_id), so a
--   paid student who plays a 2ND lesson OVERWRITES the first lesson's row.
--   Therefore: apply (C) BEFORE provisioning any paid classroom OR unlocking a
--   2nd lesson in one. Recommended sequence: deploy code → backup → run (C) →
--   only then create/advance paid classrooms.
--
-- Idempotent: safe to re-run (guards on `if not exists` / catalog checks).
--
-- ────────────────────────────────────────────────────────────────────────
-- ⚑ DRIFT NOTE (2026-08-08): FILE vs PROD.
--   Live introspection (docs/platform-foundations/00-db-ground-truth.md, from PF1)
--   recorded the (student_id, project_id) COMPOSITE PK present on prod, and the API
--   writes per-lesson rows (api/_routes/play.routes.ts). So Phase C's EFFECT is
--   ALREADY LIVE on prod, applied out-of-band (migrations here are hand-applied,
--   CLAUDE.md §3). The Phase C block below is kept commented as the historical
--   guard — DO NOT re-run it.
--   ⚠️ Confidence: this rests on the earlier introspection, not a re-check this
--   session. RE-VERIFY the student_progress PK with a scoped DB introspection
--   before P7 builds progress-truth on it.
-- ────────────────────────────────────────────────────────────────────────

-- ════════════════════════════════════════════════════════════════════════
-- PHASE A — room type + paid-classroom fields on classes
-- Additive, zero-risk. Existing classes become type='demo'.
-- ════════════════════════════════════════════════════════════════════════
alter table public.classes
  add column if not exists type text not null default 'demo'
    check (type in ('demo', 'classroom'));

alter table public.classes
  add column if not exists unlocked_projects text[] not null default '{}';

alter table public.classes
  add column if not exists module_id text;   -- curriculum module for classrooms (e.g. 'coding-fundamentals')

-- ════════════════════════════════════════════════════════════════════════
-- PHASE B — student type (inherited from the room; no mixing)
-- Additive, zero-risk. Existing students become type='demo'.
-- ════════════════════════════════════════════════════════════════════════
alter table public.students
  add column if not exists type text not null default 'demo'
    check (type in ('demo', 'paid'));

-- ════════════════════════════════════════════════════════════════════════
-- PHASE C — per-lesson progress history  ⚠️ ONE-WAY DOOR — RUN LAST
-- Change student_progress from one-row-per-student to one-row-per (student,
-- lesson). Existing rows already carry a project_id, so each slots in unchanged
-- as its (student_id, project_id) row — no data migration, no loss.
--
-- PRE-REQUISITES before running (C):
--   1. Take a DB backup / snapshot.
--   2. Ship the server first — DONE on branch agent/paid-classrooms:
--        • Every student_progress READ now scopes by project_id
--          (play.routes: /hello, GET+PUT /progress; rooms.routes: list,
--          detail, peek — all filtered to the relevant lesson).
--        • The progress UPSERT is bare, so it uses the table PRIMARY KEY as its
--          conflict target. No explicit onConflict is needed: the moment the PK
--          below becomes (student_id, project_id), the same upsert writes one
--          row PER LESSON instead of overwriting the student's single row.
--   3. The swap is unconditionally safe: student_progress.project_id is
--      `text not null` (001_classroom.sql:53) and the current PK is student_id,
--      so every existing row is already unique on (student_id, project_id) with
--      no null key — the ALTER cannot collide, and fails atomically if it ever
--      somehow could. (A `having count(*) > 1` check here is tautological —
--      the single-column PK already forbids >1 row per student.)
-- ════════════════════════════════════════════════════════════════════════
-- alter table public.student_progress drop constraint if exists student_progress_pkey;
-- alter table public.student_progress add primary key (student_id, project_id);

-- (Phase C is left commented ON PURPOSE so it is never bulk-applied. The server
--  prerequisite (2) is now met — uncomment + run these two statements by hand,
--  after (1) the backup and (3) the >1-row check. A/B are already applied.)
--
-- NOTE — room_teacher_progress (the teacher's OWN rehearsal, not student data)
-- still has the 002 baseline PK (room_id, teacher_id): single-row, so a teacher
-- previewing multiple lessons in one room overwrites their own rehearsal per
-- lesson. The per-lesson PK for it exists ONLY in 006c_tighten.sql, which is an
-- UNAPPLIED foot-gun (its FK re-adds would break classroom create + progress —
-- do NOT run it). This is out of scope here: it affects only the teacher's
-- personal preview, never a student's tagged attempts. If per-lesson teacher
-- rehearsal is ever wanted, ship a STANDALONE PK swap for it — not 006c.
