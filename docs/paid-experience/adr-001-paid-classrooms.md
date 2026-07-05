# ADR-001 — Paid Classrooms (demo vs paid, student type, per-lesson progress)

**Status:** Proposed (awaiting sign-off before any SQL is applied)
**Date:** 2026-07-06
**Blast radius:** C (schema migration + auth/access-control + API contracts)
**Applies by hand** to prod Supabase — there is no staging DB.

---

## 1. Context

Today every room is the same shape: one `classes` row, one `project_id`, students
with a `/play/<token>` link, all pointed at Robo. We are adding a second, parallel
track — **paid Classrooms** — without disturbing the demo track.

Grounded current state (verified):
- `classes(id, teacher_id, name, kind['group'|'one_on_one'], project_id, created_at, archived_at, status…)` — **no** `type`, `unlocked`, or `module` column.
- `students(id, class_id, name, grade, token, token_hash, status, last_active_at…)` — **no** `type` column.
- `student_progress(student_id PK, project_id, current_task_id, completed_task_ids, total_elapsed_ms, blocks_json, blocks_by_task, extra, completed_at…)` — **one row per student** (single active lesson).
- The four `*_project_fk` constraints are **NOT applied** in prod (verified), so lessons need no `projects` row.
- Client types (`api.ts`) already declare `type`/`unlocked`/`modules`/`scheduledAt`; only the dev mock populates them. UI (toggle + lesson picker) is built against these types.

## 2. Decision — the model

A clean parallel, **no mixing**:

| | Demo room | Classroom (paid) |
|---|---|---|
| `classes.type` | `demo` | `classroom` |
| Students | `type='demo'` | `type='paid'` |
| Curriculum | Robo (single project) | the mapped module (Tiny · coding-fundamentals) |
| Active lesson | `classes.project_id` (fixed) | `classes.project_id` (teacher-switchable) |
| Unlocked lessons | n/a | `classes.unlocked_projects[]` (one-way, permanent) |
| Roster | teacher adds students | **backend-managed** — teacher cannot add |
| Play link | always shown | always shown (same as demo) |

Rules:
1. **A student's `type` equals its room's `type`** — set at creation, never mixed within a room.
2. **A paid student SEES the whole curriculum** for its group, but may only PLAY lessons the teacher has unlocked — locked lessons are visible-but-inaccessible until unlocked. Default open lesson = the active `project_id`. A demo student sees its room's single project.
3. **Unlocking is one-way + permanent.** First time a lesson is taught → confirm → unlock + activate. After that, the teacher switches freely among unlocked lessons (no re-confirm).
4. **Progress is kept per-lesson** (per Suneet: "keep per-lesson history") so a paused lesson retains its state when the class moves on and back.
5. **Classroom rosters are backend-managed.** The teacher CANNOT add students to a classroom (they are provisioned by the school/backend); the teacher UI hides "Add student" for `type='classroom'`. Demo rooms mint their own students as today.
6. **Play links are always available** for a room's students — same as demo, no extra gating.

## 3. Schema migration (expand-only, additive, backward-compatible)

Every column defaults to the demo behavior, so **existing rooms/students/robo progress are unchanged** the moment this runs.

```sql
-- (A) Room type + paid-classroom fields
alter table public.classes
  add column if not exists type text not null default 'demo'
    check (type in ('demo','classroom')),
  add column if not exists unlocked_projects text[] not null default '{}',
  add column if not exists module_id text;              -- curriculum module for classrooms

-- (B) Student type — inherited from the room, no mixing. Existing = demo.
alter table public.students
  add column if not exists type text not null default 'demo'
    check (type in ('demo','paid'));

-- (C) Per-lesson progress history: one row per (student, lesson).
--     Existing rows already carry a project_id, so they slot in unchanged
--     (each becomes the (student_id, project_id) row). project_id is NOT NULL.
--     ⚠️ EXPAND step — do (C) only after the server upsert is updated to
--     onConflict (student_id, project_id) — see §4/§5.
alter table public.student_progress drop constraint if exists student_progress_pkey;
alter table public.student_progress add primary key (student_id, project_id);
```

Note: this is **not** re-adding the `*_project_fk` constraints (they stay off).

## 4. API surface

- `POST /api/rooms/:id/lesson  { projectId }` → set active lesson (`classes.project_id`) **and** unlock it one-way (`unlocked_projects`). *(client `apiSetRoomLesson` + mock already exist.)*
- `POST /api/rooms/:id/unlock  { projectId }` → unlock only (kept for completeness).
- `POST /api/rooms  { …, type, students[] }` → create a classroom (`type='classroom'`, students created `type='paid'`, `module_id` set).
- `GET /api/rooms` / `GET /api/rooms/:id` → include `type`, `unlocked_projects`, `completed`, `scheduledAt`, `module_id`.
- **Play flow (`play.routes` / `playAuth`)** — the security-critical change:
  - Resolve the student's `type` + `class_id`.
  - A **paid** student's dashboard lists the WHOLE curriculum, but may only GET/PUT progress for a `projectId` in its classroom's `unlocked_projects` (else 403); locked lessons render locked. Default open lesson = the classroom's active `project_id`.
  - A **demo** student is unchanged (its room's project).
  - Roster is backend-managed — no teacher add-student path for classrooms.
  - The progress upsert must set `onConflict: "student_id,project_id"` (required by the §3-C PK change) so a new lesson creates a new row instead of overwriting.

## 5. Blast radius, risk, rollback

- **Backward-compatible:** all new columns default to `demo`/empty → every existing room, student, and the 213 robo progress rows behave exactly as today. The demo track is untouched.
- **Riskiest step is the `student_progress` PK change (§3-C).** After it, any server read that did `.eq("student_id", id).single()` expecting ONE row will see one-per-lesson. Audit + fix these to scope by `project_id` (or `order().limit(1)`) **before** applying (C). Known write path: `play.routes` upsert → add explicit `onConflict`.
- **Hand-applied, no staging:** run (A)+(B) first (pure additive, zero-risk), ship the server that tolerates both PK shapes, then run (C). Take a backup before (C).
- **Rollback:** (A)/(B) — drop the columns (data loss only in the new columns). (C) — `drop constraint … ; add primary key (student_id)` **only works if** no student has >1 progress row yet; once paid students accrue multiple lessons, reverting (C) is lossy → treat (C) as a one-way door and gate it behind a backup.

## 6. Build sequence

1. **Now (done):** UI (toggle + lesson picker + confirm-on-first-unlock) against the dev mock.
2. Server: routes read/write the new `classes`/`students` columns; `GET` includes them; create-classroom path; `set-lesson`/`unlock` endpoints. *(No PK dependency yet — can ship on the current single-row progress.)*
3. Apply migration **(A)+(B)** by hand → classrooms become real in prod (single active lesson, no history yet).
4. Update the play flow for the paid-student access rule (§4) + the upsert `onConflict`.
5. Apply migration **(C)** (backup first) → per-lesson history + the dropdown's real "N/M" counts.

## 7. Open items (not blocking sign-off)

- Recurring **schedule** (days/time) — deferred (v1 scope).
- Teacher **reassignment** + **move student** between classrooms — deferred.
- The dropdown's **"N/M" per-lesson counts** — land with step 5 (needs per-lesson aggregation).
- Who provisions classrooms (self-serve teacher toggle vs admin/backend) — currently the create dialog can set `type`; confirm.
