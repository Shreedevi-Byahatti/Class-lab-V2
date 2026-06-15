// Rooms — the teacher's classroom container. A room has a name, picks
// one project, and mints permanent play-link tokens for each student on
// its roster. Teacher progress *inside* a room lives in
// room_teacher_progress (separate from her sandbox state in
// project_states), so rehearsing the project doesn't leak into the live
// class and vice versa.
import { Router } from "express";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { requireAuth } from "../_utils/auth.js";
import { canonicalProjectId } from "../_utils/projectAlias.js";
import { supabaseAdmin } from "../_utils/supabase.js";

const router = Router();
router.use(requireAuth);

/** 128-bit URL-safe token — the student's permanent credential. */
function mintToken(): string {
  return randomBytes(16).toString("base64url");
}

async function ownedRoom(roomId: string, teacherId: string) {
  const { data } = await supabaseAdmin
    .from("classes")
    .select("id, name, kind, project_id, created_at, archived_at")
    .eq("id", roomId)
    .eq("teacher_id", teacherId)
    .maybeSingle();
  return data;
}

// ── GET /api/rooms ────────────────────────────────────────────────────
// Returns rooms + per-student overview rows so the home page can show
// "Mansi 6/12 · Arjun 3/12 · …" without a second roundtrip per room.
router.get("/", async (req, res) => {
  const { data: rooms, error } = await supabaseAdmin
    .from("classes")
    .select("id, name, project_id, created_at, archived_at, students ( id, name, grade )")
    .eq("teacher_id", req.userId!)
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });

  const allStudentIds = (rooms ?? []).flatMap((r) =>
    Array.isArray(r.students) ? r.students.map((s) => s.id) : [],
  );
  const { data: progress } = allStudentIds.length
    ? await supabaseAdmin
        .from("student_progress")
        .select("student_id, current_task_id, completed_task_ids, total_elapsed_ms, updated_at")
        .in("student_id", allStudentIds)
    : { data: [] as never[] };

  const byStudent = new Map(
    (progress ?? []).map((p) => [p.student_id, p]),
  );

  res.json({
    rooms: (rooms ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      projectId: canonicalProjectId(r.project_id),
      createdAt: r.created_at,
      students: (Array.isArray(r.students) ? r.students : []).map((s) => {
        const p = byStudent.get(s.id);
        return {
          id: s.id,
          name: s.name,
          grade: s.grade ?? null,
          currentTaskId: p?.current_task_id ?? null,
          completedCount: Array.isArray(p?.completed_task_ids) ? p!.completed_task_ids.length : 0,
          lastActive: p?.updated_at ?? null,
        };
      }),
    })),
  });
});

// ── POST /api/rooms { name, projectId, students[] } ──────────────────
// Atomic create: room row + student rows (each with grade + minted
// token) come back in one response so the dialog can show shareable
// links the moment "Create room" is clicked.
const CreateRoomBody = z.object({
  name: z.string().min(1).max(120),
  projectId: z.string().min(1).max(120),
  students: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        grade: z.number().int().min(0).max(12).nullable().optional(),
      }),
    )
    .min(1)
    .max(60),
});

router.post("/", async (req, res) => {
  const body = CreateRoomBody.parse(req.body);
  const { data: room, error: rErr } = await supabaseAdmin
    .from("classes")
    .insert({
      teacher_id: req.userId!,
      name: body.name,
      kind: "group",
      project_id: body.projectId,
    })
    .select("id, name, project_id, created_at")
    .single();
  if (rErr || !room) return res.status(500).json({ error: rErr?.message ?? "create failed" });

  const rows = body.students.map((s) => ({
    class_id: room.id,
    name: s.name.trim(),
    grade: s.grade ?? null,
    token: mintToken(),
  }));
  const { data: students, error: sErr } = await supabaseAdmin
    .from("students")
    .insert(rows)
    .select("id, name, grade, token, created_at");
  if (sErr) return res.status(500).json({ error: sErr.message });

  res.json({
    room: { id: room.id, name: room.name, projectId: room.project_id, createdAt: room.created_at },
    students: students ?? [],
  });
});

// ── GET /api/rooms/:id — full detail incl. live blocks_json ──────────
router.get("/:id", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data: students, error } = await supabaseAdmin
    .from("students")
    .select("id, name, grade, token, created_at, last_seen_at")
    .eq("class_id", room.id)
    .order("created_at", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  const ids = (students ?? []).map((s) => s.id);
  const { data: progress } = ids.length
    ? await supabaseAdmin
        .from("student_progress")
        .select("student_id, project_id, current_task_id, completed_task_ids, total_elapsed_ms, blocks_json, updated_at")
        .in("student_id", ids)
    : { data: [] as never[] };

  res.json({
    room: {
      id: room.id,
      name: room.name,
      projectId: canonicalProjectId(room.project_id),
      createdAt: room.created_at,
    },
    students: students ?? [],
    progress: progress ?? [],
  });
});

// ── POST /api/rooms/:id/students { students: [{name, grade}] } ───────
const AddStudentsBody = z.object({
  students: z
    .array(
      z.object({
        name: z.string().min(1).max(80),
        grade: z.number().int().min(0).max(12).nullable().optional(),
      }),
    )
    .min(1)
    .max(60),
});

router.post("/:id/students", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { students } = AddStudentsBody.parse(req.body);
  const rows = students.map((s) => ({
    class_id: room.id,
    name: s.name.trim(),
    grade: s.grade ?? null,
    token: mintToken(),
  }));
  const { data, error } = await supabaseAdmin
    .from("students")
    .insert(rows)
    .select("id, name, grade, token, created_at");
  if (error) return res.status(500).json({ error: error.message });
  res.json({ students: data ?? [] });
});

// ── POST /api/rooms/:id/students/:studentId/regenerate ───────────────
router.post("/:id/students/:studentId/regenerate", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data, error } = await supabaseAdmin
    .from("students")
    .update({ token: mintToken() })
    .eq("id", req.params.studentId)
    .eq("class_id", room.id)
    .select("id, name, token")
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ student: data });
});

// ── POST /api/rooms/:id/archive ──────────────────────────────────────
router.post("/:id/archive", async (req, res) => {
  const { error } = await supabaseAdmin
    .from("classes")
    .update({ archived_at: new Date().toISOString() })
    .eq("id", req.params.id)
    .eq("teacher_id", req.userId!);
  if (error) return res.status(500).json({ error: error.message });
  res.json({ ok: true });
});

// ── GET /api/rooms/:id/students/:studentId — focused progress for the
// teacher peek panel; same shape used by the room detail page. ───────
router.get("/:id/students/:studentId", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data: student } = await supabaseAdmin
    .from("students")
    .select("id, name, grade")
    .eq("id", req.params.studentId)
    .eq("class_id", room.id)
    .maybeSingle();
  if (!student) return res.status(404).json({ error: "student not in this room" });

  const { data: progress } = await supabaseAdmin
    .from("student_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, blocks_json, blocks_by_task, updated_at")
    .eq("student_id", student.id)
    .maybeSingle();
  res.json({ student, progress: progress ?? null });
});

// ── Teacher-in-room progress (separate from sandbox /api/state) ──────
router.get("/:id/me/progress", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { data } = await supabaseAdmin
    .from("room_teacher_progress")
    .select("project_id, current_task_id, completed_task_ids, total_elapsed_ms, extra, updated_at")
    .eq("room_id", room.id)
    .eq("teacher_id", req.userId!)
    .maybeSingle();
  res.json({ progress: data ?? null });
});

const TeacherProgressBody = z.object({
  projectId: z.string().min(1),
  state: z.record(z.unknown()),
});

router.put("/:id/me/progress", async (req, res) => {
  const room = await ownedRoom(req.params.id, req.userId!);
  if (!room) return res.status(404).json({ error: "room not found" });

  const { projectId, state } = TeacherProgressBody.parse(req.body);
  const s = state as {
    currentTaskId?: string;
    completedTaskIds?: string[];
    totalElapsedMs?: number;
    rescuedFriends?: string[];
    appLab?: { blocks?: unknown };
    completedAt?: number | null;
  };

  // Stamp completed_at the FIRST time the client says it's done. Same
  // semantics as student_progress + project_states — read first so we
  // never overwrite a prior "shipped on X" timestamp on later saves.
  let stampCompletedAt: string | undefined;
  if (s.completedAt) {
    const { data: existing, error: cErr } = await supabaseAdmin
      .from("room_teacher_progress")
      .select("completed_at")
      .eq("room_id", room.id)
      .eq("teacher_id", req.userId!)
      .maybeSingle();
    if (cErr) {
      console.warn("[rooms] completed_at read failed, skipping stamp:", cErr.message);
    } else if (!existing?.completed_at) {
      stampCompletedAt = new Date().toISOString();
    }
  }

  const { error } = await supabaseAdmin.from("room_teacher_progress").upsert({
    room_id: room.id,
    teacher_id: req.userId!,
    project_id: projectId,
    current_task_id: s.currentTaskId ?? null,
    completed_task_ids: Array.isArray(s.completedTaskIds) ? s.completedTaskIds : [],
    total_elapsed_ms: typeof s.totalElapsedMs === "number" ? Math.round(s.totalElapsedMs) : 0,
    blocks_json: s.appLab?.blocks ?? null,
    rescued_friends: Array.isArray(s.rescuedFriends) ? s.rescuedFriends : [],
    extra: state,
    ...(stampCompletedAt ? { completed_at: stampCompletedAt } : {}),
  });
  if (error) return res.status(500).json({ error: `save failed: ${error.message}` });
  res.json({ ok: true });
});

export default router;
