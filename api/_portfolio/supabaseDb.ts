// PortfolioDb on Supabase (service role, which bypasses RLS: every query here
// filters by the child, the class or the teacher it was asked for). Tables and
// portfolio_commit: docs/portfolio/drafts/NNN_portfolio.sql.
import { supabaseAdmin } from "../_utils/supabase.js";
import { downloadFromStorage } from "../_utils/storage.js";
import { canonicalProjectId } from "../_utils/projectAlias.js";
import { CommitConflict, NameTaken, type FileBytes, type PortfolioDb, type ProgressRow, type StudentRef } from "./db.js";
import type { Commit, PieceRow, ReportRow, RetiredRow, Rows, VersionRow, WallRow } from "./rows.js";

/** Frozen images: a PRIVATE bucket (the migration creates it), never listed. */
const FROZEN_BUCKET = "portfolio-frozen";
const WALL_COLS = "student_id, class_id, wall_name, look, link_id, parent_token_hash, favourite_project_id, rev";

const MIME: Record<string, string> = {
  png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp", gif: "image/gif", json: "application/json",
};

function fail(what: string, e: { message?: string } | null): never {
  throw new Error(`portfolio ${what}: ${e?.message ?? "unknown error"}`);
}

const studentRef = (r: { id: string; class_id: string; name: string; grade: number | null }): StudentRef =>
  ({ id: r.id, classId: r.class_id, name: r.name, grade: r.grade ?? null });

export const supabaseDb: PortfolioDb = {
  async rowsFor(ids) {
    if (!ids.length) return { walls: [], pieces: [], versions: [], reports: [], retired: [] };
    const [w, p, v, r, x] = await Promise.all([
      supabaseAdmin.from("portfolio_walls").select(WALL_COLS).in("student_id", ids),
      supabaseAdmin.from("portfolio_pieces").select("*").in("student_id", ids),
      supabaseAdmin.from("portfolio_versions").select("*").in("student_id", ids),
      supabaseAdmin.from("portfolio_reports").select("*").in("student_id", ids),
      supabaseAdmin.from("portfolio_retired_links").select("link_id, student_id").in("student_id", ids),
    ]);
    for (const [what, q] of [["walls", w], ["pieces", p], ["versions", v], ["reports", r], ["retired", x]] as const) {
      if (q.error) fail(`read ${what}`, q.error);
    }
    return {
      walls: (w.data ?? []) as WallRow[],
      pieces: (p.data ?? []) as PieceRow[],
      versions: (v.data ?? []) as VersionRow[],
      reports: (r.data ?? []) as ReportRow[],
      retired: (x.data ?? []) as RetiredRow[],
    } satisfies Rows;
  },

  async wallsOfClass(classId) {
    const { data, error } = await supabaseAdmin.from("portfolio_walls").select(WALL_COLS).eq("class_id", classId);
    if (error) fail("read class walls", error);
    return (data ?? []) as WallRow[];
  },

  async studentByLink(linkId) {
    const { data, error } = await supabaseAdmin.from("portfolio_walls").select("student_id").eq("link_id", linkId).maybeSingle();
    if (error) fail("read link", error);
    return (data as { student_id: string } | null)?.student_id ?? null;
  },

  async studentByParentHash(hash) {
    const { data, error } = await supabaseAdmin.from("portfolio_walls").select("student_id").eq("parent_token_hash", hash).maybeSingle();
    if (error) fail("read parent link", error);
    return (data as { student_id: string } | null)?.student_id ?? null;
  },

  async student(id) {
    const { data, error } = await supabaseAdmin.from("students").select("id, class_id, name, grade, deleted_at").eq("id", id).maybeSingle();
    if (error) fail("read student", error);
    const row = data as { id: string; class_id: string; name: string; grade: number | null; deleted_at: string | null } | null;
    return row && !row.deleted_at ? studentRef(row) : null;
  },

  async roster(classId) {
    const { data, error } = await supabaseAdmin.from("students").select("id, class_id, name, grade").eq("class_id", classId).is("deleted_at", null);
    if (error) fail("read roster", error);
    return ((data ?? []) as { id: string; class_id: string; name: string; grade: number | null }[]).map(studentRef);
  },

  async ownRoom(teacherId, roomId) {
    const { data, error } = await supabaseAdmin.from("classes").select("id").eq("id", roomId).eq("teacher_id", teacherId).is("archived_at", null).maybeSingle();
    if (error) fail("read room", error);
    return !!data;
  },

  async activeRoomsOf(teacherId) {
    const { data, error } = await supabaseAdmin.from("classes").select("id").eq("teacher_id", teacherId).is("archived_at", null);
    if (error) fail("read rooms", error);
    return ((data ?? []) as { id: string }[]).map((r) => r.id);
  },

  async roomActive(classId) {
    if (!classId) return false;
    const { data, error } = await supabaseAdmin.from("classes").select("archived_at").eq("id", classId).maybeSingle();
    if (error) fail("read room", error);
    return !!data && !(data as { archived_at: string | null }).archived_at;
  },

  async teacherName(teacherId) {
    const { data, error } = await supabaseAdmin.from("teachers").select("display_name").eq("id", teacherId).maybeSingle();
    if (error) fail("read teacher", error);
    return (data as { display_name: string } | null)?.display_name ?? "";
  },

  async progress(studentId, projectId) {
    const { data, error } = await supabaseAdmin
      .from("student_progress")
      .select("completed_task_ids, blocks_by_task, extra")
      .eq("student_id", studentId)
      .eq("project_id", canonicalProjectId(projectId))
      .maybeSingle();
    if (error) fail("read progress", error);
    return (data as ProgressRow | null) ?? null;
  },

  // The same path POST /api/play/output writes (play.routes.ts outputsPrefix).
  async readOutput(studentId, projectId, filename) {
    if (!/^[\w.-]+$/.test(filename)) return null;
    try {
      const data = await downloadFromStorage(`students/${studentId}/${canonicalProjectId(projectId)}/outputs/${filename}`);
      return { data, mime: MIME[filename.split(".").pop()?.toLowerCase() ?? ""] ?? "application/octet-stream" };
    } catch {
      return null; // not saved: the freezer refuses with a line the child can act on
    }
  },

  async putFrozen(studentId, ref, file: FileBytes) {
    const { error } = await supabaseAdmin.storage.from(FROZEN_BUCKET)
      .upload(`${studentId}/${ref}`, file.data, { contentType: file.mime, upsert: true, cacheControl: "0" });
    if (error) fail("store frozen image", error);
  },

  async readFrozen(studentId, ref) {
    const { data, error } = await supabaseAdmin.storage.from(FROZEN_BUCKET).download(`${studentId}/${ref}`);
    if (error || !data) return null;
    return { data: Buffer.from(await data.arrayBuffer()), mime: data.type || "application/octet-stream" };
  },

  async commit(c: Commit) {
    const { data, error } = await supabaseAdmin.rpc("portfolio_commit", {
      p_student_id: c.studentId,
      p_class_id: c.classId,
      p_expected_rev: c.expectedRev,
      p_wall: c.wall,
      p_pieces: c.pieces,
      p_versions: c.versions,
      p_reports: c.reports,
      p_retired: c.retired,
    });
    if (error) {
      if (error.code === "40001") throw new CommitConflict(error.message);
      if (error.code === "23505" && /portfolio_walls_name_per_class/.test(`${error.message} ${error.details ?? ""}`)) throw new NameTaken(error.message);
      // A second wall row raced the first one in (both read "no wall").
      if (error.code === "23505" && /portfolio_walls_pkey/.test(`${error.message} ${error.details ?? ""}`)) throw new CommitConflict(error.message);
      fail("save", error);
    }
    return data as number;
  },
};
