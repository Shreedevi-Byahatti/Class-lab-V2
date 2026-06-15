// Student authentication for /api/play/* — NO Supabase account involved.
// The student's permanent play-link token (X-Student-Token header) is the
// credential; we resolve it to a students row via the service-role client.
//
// Lookup path (dual-read for the 006a→006c transition):
//   1. Hash the incoming plaintext token (sha256 hex).
//   2. SELECT from students WHERE token_hash = $hash.
//   3. Fallback: SELECT WHERE token = $plaintext (rows the 006b backfill
//      missed, or pre-006a deploys). Removed once 006c lands.
import type { Request, Response, NextFunction } from "express";
import { supabaseAdmin } from "./supabase.js";
import { hashToken } from "./tokens.js";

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
  const select = "id, name, class_id, deleted_at, token_expires_at, classes ( teacher_id, project_id, archived_at )";

  // (1) Preferred path: lookup by sha256(token).
  const tokenHash = hashToken(token);
  let { data } = await supabaseAdmin
    .from("students")
    .select(select)
    .eq("token_hash", tokenHash)
    .maybeSingle();

  // (2) Fallback for any row 006b didn't reach yet — removed when 006c lands.
  if (!data) {
    const fb = await supabaseAdmin
      .from("students")
      .select(select)
      .eq("token", token)
      .maybeSingle();
    data = fb.data;
  }

  if (!data) return null;

  // Soft-delete + expiry checks: a revoked or expired token must NOT log in.
  const deletedAt = (data as { deleted_at?: string | null }).deleted_at;
  if (deletedAt) return null;
  const expiresAt = (data as { token_expires_at?: string | null }).token_expires_at;
  if (expiresAt && new Date(expiresAt).getTime() < Date.now()) return null;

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
