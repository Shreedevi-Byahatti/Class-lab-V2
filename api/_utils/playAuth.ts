// Student authentication for /api/play/* — NO Supabase account involved.
// The student's permanent play-link token (X-Student-Token header) is the
// credential; we resolve it to a students row via the service-role client.
import type { Request, Response, NextFunction } from "express";
import { supabaseAdmin } from "./supabase.js";

export type StudentCtx = {
  id: string;
  name: string;
  classId: string;
  teacherId: string;
  projectId: string;
};

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      student?: StudentCtx;
    }
  }
}

/** Resolve a play token to its student (+ class) or null. */
export async function resolveStudentToken(token: string): Promise<StudentCtx | null> {
  if (!token || token.length < 16) return null;
  const { data, error } = await supabaseAdmin
    .from("students")
    .select("id, name, class_id, classes ( teacher_id, project_id, archived_at )")
    .eq("token", token)
    .maybeSingle();
  if (error || !data) return null;
  const cls = (Array.isArray(data.classes) ? data.classes[0] : data.classes) as
    | { teacher_id: string; project_id: string; archived_at: string | null }
    | null;
  if (!cls || cls.archived_at) return null;
  return {
    id: data.id,
    name: data.name,
    classId: data.class_id,
    teacherId: cls.teacher_id,
    projectId: cls.project_id,
  };
}

/** Fire-and-forget activity ping — powers "active 2 min ago" tiles. */
export function touchLastSeen(studentId: string): void {
  void supabaseAdmin
    .from("students")
    .update({ last_seen_at: new Date().toISOString() })
    .eq("id", studentId)
    .then(({ error }) => {
      if (error) console.warn("[play] last_seen update failed:", error.message);
    });
}

export async function requireStudent(req: Request, res: Response, next: NextFunction) {
  const token = String(req.headers["x-student-token"] ?? "");
  const student = await resolveStudentToken(token);
  if (!student) {
    return res.status(401).json({ error: "invalid_student_token" });
  }
  req.student = student;
  touchLastSeen(student.id);
  next();
}
