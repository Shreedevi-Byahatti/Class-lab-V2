// Engine state <-> table rows (docs/portfolio/drafts/NNN_portfolio.sql), and
// one save per child (P-26). Pure: no database, no Express.
//
// A request loads the rows it needs into a PortfolioState, the engine applies
// its rules to that state, and `changes()` turns the difference into what
// portfolio_commit saves: the child's wall row plus every piece, version and
// report row that changed, with the wall's `rev` as read (0: no wall yet).
import type { PortfolioState, WallRecord, PieceRecord, VersionRecord, ReportRecord } from "./core/engine.js";
import type { WallLook } from "./core/types.js";

export interface WallRow {
  student_id: string;
  class_id: string;
  wall_name: string | null;
  look: WallLook | null;
  link_id: string;
  parent_token_hash: string | null;
  favourite_project_id: string | null;
  rev?: number;
}
export interface PieceRow {
  student_id: string;
  project_id: string;
  role: PieceRecord["role"];
  module_id: string;
  title: string;
  hidden: boolean;
  live_version_id: string | null;
  pending_version_id: string | null;
}
export interface VersionRow {
  id: string;
  student_id: string;
  class_id: string;
  project_id: string;
  n: number;
  caption: string;
  frozen: VersionRecord["frozen"];
  frozen_sha: string;
  status: VersionRecord["status"];
  return_note: string | null;
  wall_note: string | null;
  take_down: VersionRecord["takeDown"];
  hidden_fields: string[];
  sent_at: string;
  teacher_approved_at: string | null;
  published_at: string | null;
  parent_not_now_at: string | null;
}
export interface ReportRow {
  id: string;
  student_id: string;
  project_id: string | null;
  reason: ReportRecord["reason"];
  note: string | null;
  status: ReportRecord["status"];
  created_at: string;
}
export interface RetiredRow {
  link_id: string;
  student_id: string;
}

export interface Rows {
  walls: WallRow[];
  pieces: PieceRow[];
  versions: VersionRow[];
  reports: ReportRow[];
  retired: RetiredRow[];
}

/** What portfolio_commit takes for one child. */
export interface Commit {
  studentId: string;
  classId: string;
  /** The wall's rev when read; 0 when the child had no wall row. */
  expectedRev: number;
  wall: WallRow;
  pieces: PieceRow[];
  versions: VersionRow[];
  reports: ReportRow[];
  retired: string[];
}

// ── rows -> state ────────────────────────────────────────────────────────────

const wallOf = (r: WallRow): WallRecord => ({
  studentId: r.student_id, classId: r.class_id, wallName: r.wall_name, look: r.look, linkId: r.link_id,
  parentTokenHash: r.parent_token_hash, favourite: r.favourite_project_id,
});
const pieceOf = (r: PieceRow): PieceRecord => ({
  studentId: r.student_id, projectId: r.project_id, role: r.role, moduleId: r.module_id, title: r.title,
  hidden: r.hidden, liveVersionId: r.live_version_id, pendingVersionId: r.pending_version_id,
});
const versionOf = (r: VersionRow): VersionRecord => ({
  id: r.id, studentId: r.student_id, classId: r.class_id, projectId: r.project_id, n: r.n, caption: r.caption,
  frozen: r.frozen, frozenSha: r.frozen_sha, status: r.status, returnNote: r.return_note, wallNote: r.wall_note,
  takeDown: r.take_down, hiddenFields: r.hidden_fields ?? [], sentAt: iso(r.sent_at),
  teacherApprovedAt: isoOrNull(r.teacher_approved_at), publishedAt: isoOrNull(r.published_at),
  parentNotNowAt: isoOrNull(r.parent_not_now_at),
});
const reportOf = (r: ReportRow): ReportRecord => ({
  id: r.id, studentId: r.student_id, projectId: r.project_id, reason: r.reason, note: r.note, status: r.status,
  createdAt: iso(r.created_at),
});
// Postgres returns "2026-10-29 12:00:00+00"; the engine compares ISO strings.
const iso = (t: string) => new Date(t).toISOString();
const isoOrNull = (t: string | null) => (t ? iso(t) : null);

/** The engine's state for the rows read, and each wall's rev (absent: 0). */
export function stateFromRows(rows: Rows): { state: PortfolioState; revs: Map<string, number> } {
  const state: PortfolioState = { walls: {}, pieces: {}, versions: {}, reports: {}, retiredLinks: [] };
  const revs = new Map<string, number>();
  for (const r of rows.walls) {
    state.walls[r.student_id] = wallOf(r);
    revs.set(r.student_id, r.rev ?? 0);
  }
  for (const r of rows.pieces) state.pieces[`${r.student_id}:${r.project_id}`] = pieceOf(r);
  for (const r of rows.versions) state.versions[r.id] = versionOf(r);
  for (const r of rows.reports) state.reports[r.id] = reportOf(r);
  state.retiredLinks = rows.retired.map((r) => r.link_id);
  return { state, revs };
}

// ── state -> rows ────────────────────────────────────────────────────────────

export const wallRow = (w: WallRecord): WallRow => ({
  student_id: w.studentId, class_id: w.classId, wall_name: w.wallName, look: w.look, link_id: w.linkId,
  parent_token_hash: w.parentTokenHash, favourite_project_id: w.favourite ?? null,
});
export const pieceRow = (p: PieceRecord): PieceRow => ({
  student_id: p.studentId, project_id: p.projectId, role: p.role, module_id: p.moduleId, title: p.title,
  hidden: p.hidden, live_version_id: p.liveVersionId, pending_version_id: p.pendingVersionId,
});
export const versionRow = (v: VersionRecord): VersionRow => ({
  id: v.id, student_id: v.studentId, class_id: v.classId, project_id: v.projectId, n: v.n, caption: v.caption,
  frozen: v.frozen, frozen_sha: v.frozenSha, status: v.status, return_note: v.returnNote, wall_note: v.wallNote,
  take_down: v.takeDown, hidden_fields: v.hiddenFields, sent_at: v.sentAt, teacher_approved_at: v.teacherApprovedAt,
  published_at: v.publishedAt, parent_not_now_at: v.parentNotNowAt,
});
export const reportRow = (r: ReportRecord): ReportRow => ({
  id: r.id, student_id: r.studentId, project_id: r.projectId, reason: r.reason, note: r.note, status: r.status,
  created_at: r.createdAt,
});

/** A deep copy to diff against (the engine mutates state in place). */
export const snapshot = (st: PortfolioState): PortfolioState => structuredClone(st);

export class MultiChildWrite extends Error {
  constructor(ids: string[]) {
    super(`one request changed ${ids.length} children's rows (${ids.join(", ")}); every portfolio write is one child's`);
  }
}

/** What changed between `before` and `after`, as ONE child's save, or null
 *  when nothing changed. Every portfolio write is one child's (P-26): a
 *  request that changed two children's rows is a bug and throws. */
export function changes(before: PortfolioState, after: PortfolioState, revs: Map<string, number>): Commit | null {
  const touched = new Map<string, Commit>();
  const forChild = (studentId: string): Commit => {
    let c = touched.get(studentId);
    if (!c) {
      const w = after.walls[studentId];
      if (!w) throw new Error(`portfolio rows changed for ${studentId}, who has no wall`);
      c = { studentId, classId: w.classId, expectedRev: revs.get(studentId) ?? 0, wall: wallRow(w), pieces: [], versions: [], reports: [], retired: [] };
      touched.set(studentId, c);
    }
    return c;
  };
  const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

  for (const [id, w] of Object.entries(after.walls)) if (!same(before.walls[id], w)) forChild(id);
  for (const [k, p] of Object.entries(after.pieces)) if (!same(before.pieces[k], p)) forChild(p.studentId).pieces.push(pieceRow(p));
  for (const [id, v] of Object.entries(after.versions)) if (!same(before.versions[id], v)) forChild(v.studentId).versions.push(versionRow(v));
  for (const [id, r] of Object.entries(after.reports)) if (!same(before.reports[id], r)) forChild(r.studentId).reports.push(reportRow(r));
  // A retired link belongs to the wall that used to have it.
  const was = new Set(before.retiredLinks);
  for (const link of after.retiredLinks) {
    if (was.has(link)) continue;
    const owner = Object.values(before.walls).find((w) => w.linkId === link);
    if (!owner) throw new Error(`retired link ${link} has no wall`);
    forChild(owner.studentId).retired.push(link);
  }

  if (touched.size > 1) throw new MultiChildWrite([...touched.keys()]);
  return touched.values().next().value ?? null;
}
