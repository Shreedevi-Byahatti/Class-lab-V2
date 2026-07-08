-- ════════════════════════════════════════════════════════════════════
-- 013 — room_id on student_progress (classroom live-view scaling)
--
-- WHY: the teacher's live view subscribes to student_progress changes. Without
-- a room column it can only filter by student_id, so it needs one realtime
-- channel PER student. Adding room_id (= the student's class) lets the teacher
-- open ONE room-scoped subscription for the whole class — O(1) in student count,
-- so it works the same at 2, 5, or 20+ students.
--
-- EXPAND/CONTRACT — this is the EXPAND step and is backward-compatible:
--   • Adds a NULLABLE column (existing code ignores it).
--   • Backfills from students.class_id.
--   • The API write path starts setting room_id AFTER this is applied + deployed
--     (see api/_routes/play.routes.ts). Apply this migration BEFORE deploying
--     that code — the reverse order is safe too (old rows keep their backfilled
--     value; new writes just wouldn't set it until the column exists).
--
-- SAFE TO RE-RUN (idempotent). Run: Supabase → SQL Editor → paste → Run.
-- Take a backup of student_progress first (it holds live student work).
-- ════════════════════════════════════════════════════════════════════

-- 1. Add the column (nullable; FK to the class/room, cascade on room delete).
alter table public.student_progress
  add column if not exists room_id uuid references public.classes (id) on delete cascade;

-- 2. Backfill from the owning student's class (= room). Idempotent: only fills
--    rows not yet stamped.
update public.student_progress sp
set room_id = s.class_id
from public.students s
where s.id = sp.student_id
  and sp.room_id is distinct from s.class_id;

-- 3. Index for the room-scoped realtime filter + any room rollup query.
create index if not exists student_progress_room_idx
  on public.student_progress (room_id);

-- Note: RLS is unchanged — teachers still read only their own students'
-- progress (progress_of_own_students, via student→class→teacher). The room_id
-- filter narrows within that, it does not widen access. student_progress is
-- already in the supabase_realtime publication (001), so no publication change
-- is needed; the room_id filter works on INSERT/UPDATE (the live-view events)
-- with the default replica identity.
