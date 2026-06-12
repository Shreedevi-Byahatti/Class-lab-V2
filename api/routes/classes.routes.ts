// Teacher class management: create classes, add students (mints their
// permanent play-link tokens), list rosters. JWT-authenticated; every
// query is scoped to the calling teacher.
import { Router } from "express";
import { z } from "zod";
import { randomBytes } from "node:crypto";
import { requireAuth } from "../utils/auth.js";
import { supabaseAdmin } from "../utils/supabase.js";

const router = Router();
router.use(requireAuth);

/** 128-bit URL-safe token — the student's permanent credential. */
function mintToken(): string {
  return randomBytes(16).toString("base64url");
}

/** Loads a class iff it belongs to the calling teacher. */
async function ownedClass(classId: string, teacherId: string) {
  const { data } = await supabaseAdmin
    .from("classes")
    .select("id, name, kind, project_id, created_at, archived_at")
    .eq("id", classId)
    .eq("teacher_id", teacherId)
    .maybeSingle();
  return data;
}

// ── GET /api/classes ──────────────────────────────────────────────────
router.get("/", async (req, res) => {
  const { data: classes, error } = await supabaseAdmin
    .from("classes")
    .select("id, name, kind, project_id, created_at, archived_at, students ( id )")
    .eq("teacher_id", req.userId!)
    .is("archived_at", null)
    .order("created_at", { ascending: false });
  if (error) return res.status(500).json({ error: error.message });
  res.json({
    classes: (classes ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      kind: c.kind,
      projectId: c.project_id,
      createdAt: c.created_at,
      studentCount: Array.isArray(c.students) ? c.students.length : 0,
    })),
  });
});

// ── POST /api/classes { name, kind } ──────────────────────────────────
const CreateClassBody = z.object({
  name: z.string().min(1).max(120),
  kind: z.enum(["group", "one_on_one"]).default("group"),
});

router.post("/", async (req, res) => {
  const body = CreateClassBody.parse(req.body);
  const { data, error } = await supabaseAdmin
    .from("classes")
    .insert({ teacher_id: req.userId!, name: body.name, kind: body.kind })
    .select("id, name, kind, project_id, created_at")
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ class: data });
});

// ── GET /api/classes/:id — detail + roster (tokens included: the
// teacher owns these links; they're what she shares in chat) ───────────
router.get("/:id", async (req, res) => {
  const cls = await ownedClass(req.params.id, req.userId!);
  if (!cls) return res.status(404).json({ error: "class not found" });

  const { data: students, error } = await supabaseAdmin
    .from("students")
    .select("id, name, token, created_at, last_seen_at")
    .eq("class_id", cls.id)
    .order("created_at", { ascending: true });
  if (error) return res.status(500).json({ error: error.message });

  const ids = (students ?? []).map((s) => s.id);
  const { data: progress } = ids.length
    ? await supabaseAdmin
        .from("student_progress")
        .select("student_id, project_id, current_task_id, completed_task_ids, total_elapsed_ms, updated_at")
        .in("student_id", ids)
    : { data: [] as never[] };

  res.json({
    class: cls,
    students: students ?? [],
    progress: progress ?? [],
  });
});

// ── POST /api/classes/:id/students { names: string[] } ───────────────
const AddStudentsBody = z.object({
  names: z.array(z.string().min(1).max(80)).min(1).max(60),
});

router.post("/:id/students", async (req, res) => {
  const cls = await ownedClass(req.params.id, req.userId!);
  if (!cls) return res.status(404).json({ error: "class not found" });

  const { names } = AddStudentsBody.parse(req.body);
  const rows = names.map((name) => ({
    class_id: cls.id,
    name: name.trim(),
    token: mintToken(),
  }));
  const { data, error } = await supabaseAdmin
    .from("students")
    .insert(rows)
    .select("id, name, token, created_at");
  if (error) return res.status(500).json({ error: error.message });
  res.json({ students: data ?? [] });
});

// ── POST /api/classes/:id/students/:studentId/regenerate ─────────────
// Escape hatch for leaked links: old token dies instantly, progress and
// identity survive — only the URL changes.
router.post("/:id/students/:studentId/regenerate", async (req, res) => {
  const cls = await ownedClass(req.params.id, req.userId!);
  if (!cls) return res.status(404).json({ error: "class not found" });

  const { data, error } = await supabaseAdmin
    .from("students")
    .update({ token: mintToken() })
    .eq("id", req.params.studentId)
    .eq("class_id", cls.id)
    .select("id, name, token")
    .single();
  if (error) return res.status(500).json({ error: error.message });
  res.json({ student: data });
});

export default router;
