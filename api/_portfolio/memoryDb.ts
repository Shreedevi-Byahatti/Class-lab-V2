// An in-memory PortfolioDb for the route tests. Its commit() keeps the same
// promises as portfolio_commit (docs/portfolio/drafts/NNN_portfolio.sql): the
// rev check (CommitConflict), one child's rows only, a unique wall name per
// class (NameTaken), one pending and one live version per piece. The SQL side
// of those promises is proven by scripts/portfolio-migration-dryrun.sh.
import { CommitConflict, NameTaken, type FileBytes, type PortfolioDb, type ProgressRow, type StudentRef } from "./db.js";
import type { Commit, PieceRow, ReportRow, RetiredRow, Rows, VersionRow, WallRow } from "./rows.js";

export interface MemoryFixture {
  rooms: { id: string; teacherId: string; archived?: boolean }[];
  students: (StudentRef & { deleted?: boolean })[];
  teachers?: Record<string, string>;
}

export class MemoryDb implements PortfolioDb {
  walls = new Map<string, WallRow & { rev: number }>();
  pieces = new Map<string, PieceRow>();
  versions = new Map<string, VersionRow>();
  reports = new Map<string, ReportRow>();
  retired = new Map<string, RetiredRow>();
  progressRows = new Map<string, ProgressRow>();
  outputs = new Map<string, FileBytes>();
  frozen = new Map<string, FileBytes>();
  commits = 0;
  /** Make the next N commits fail as if another save landed first. */
  failNextCommits = 0;

  constructor(public fx: MemoryFixture) {}

  setProgress(studentId: string, projectId: string, row: ProgressRow) { this.progressRows.set(`${studentId}:${projectId}`, row); }
  setOutput(studentId: string, projectId: string, filename: string, file: FileBytes) { this.outputs.set(`${studentId}:${projectId}:${filename}`, file); }

  async rowsFor(ids: readonly string[]): Promise<Rows> {
    const has = (id: string) => ids.includes(id);
    return structuredClone({
      walls: [...this.walls.values()].filter((w) => has(w.student_id)),
      pieces: [...this.pieces.values()].filter((p) => has(p.student_id)),
      versions: [...this.versions.values()].filter((v) => has(v.student_id)),
      reports: [...this.reports.values()].filter((r) => has(r.student_id)),
      retired: [...this.retired.values()].filter((r) => has(r.student_id)),
    });
  }
  async wallsOfClass(classId: string) { return structuredClone([...this.walls.values()].filter((w) => w.class_id === classId)); }
  async studentByLink(linkId: string) { return [...this.walls.values()].find((w) => w.link_id === linkId)?.student_id ?? null; }
  async studentByParentHash(hash: string) { return [...this.walls.values()].find((w) => w.parent_token_hash === hash)?.student_id ?? null; }
  async student(id: string) {
    const s = this.fx.students.find((x) => x.id === id && !x.deleted);
    return s ? { id: s.id, classId: s.classId, name: s.name, grade: s.grade } : null;
  }
  async roster(classId: string) {
    return this.fx.students.filter((s) => s.classId === classId && !s.deleted).map((s) => ({ id: s.id, classId: s.classId, name: s.name, grade: s.grade }));
  }
  async ownRoom(teacherId: string, roomId: string) { return this.fx.rooms.some((r) => r.id === roomId && r.teacherId === teacherId && !r.archived); }
  async activeRoomsOf(teacherId: string) { return this.fx.rooms.filter((r) => r.teacherId === teacherId && !r.archived).map((r) => r.id); }
  async roomActive(classId: string) { return this.fx.rooms.some((r) => r.id === classId && !r.archived); }
  async teacherName(teacherId: string) { return this.fx.teachers?.[teacherId] ?? ""; }
  async progress(studentId: string, projectId: string) { return structuredClone(this.progressRows.get(`${studentId}:${projectId}`) ?? null); }
  async readOutput(studentId: string, projectId: string, filename: string) { return this.outputs.get(`${studentId}:${projectId}:${filename}`) ?? null; }
  async putFrozen(studentId: string, ref: string, file: FileBytes) { this.frozen.set(`${studentId}/${ref}`, file); }
  async readFrozen(studentId: string, ref: string) { return this.frozen.get(`${studentId}/${ref}`) ?? null; }

  async commit(c: Commit): Promise<number> {
    if (this.failNextCommits > 0) {
      this.failNextCommits--;
      throw new CommitConflict("simulated: another save landed first");
    }
    const sid = c.studentId;
    const foreign = [c.wall, ...c.pieces, ...c.versions, ...c.reports].some((r) => r.student_id !== sid);
    if (foreign) throw new Error("portfolio_foreign_row");
    const cur = this.walls.get(sid);
    if ((cur?.rev ?? 0) !== c.expectedRev) throw new CommitConflict("rev moved");
    if (c.wall.wall_name && [...this.walls.values()].some((w) => w.class_id === c.wall.class_id && w.student_id !== sid && w.wall_name === c.wall.wall_name)) {
      throw new NameTaken("portfolio_walls_name_per_class");
    }
    // Apply on copies, check the backstops, then swap in (all or nothing).
    const versions = new Map(this.versions);
    for (const v of c.versions) versions.set(v.id, structuredClone(v));
    for (const key of new Set([...versions.values()].filter((v) => v.student_id === sid).map((v) => v.project_id))) {
      const mine = [...versions.values()].filter((v) => v.student_id === sid && v.project_id === key);
      if (mine.filter((v) => ["with_teacher", "sent_back", "teacher_approved"].includes(v.status)).length > 1) throw new Error("23505 one_pending");
      if (mine.filter((v) => v.status === "published").length > 1) throw new Error("23505 one_live");
    }
    this.versions = versions;
    const rev = (cur?.rev ?? 0) + 1;
    this.walls.set(sid, { ...structuredClone(c.wall), rev });
    for (const p of c.pieces) this.pieces.set(`${p.student_id}:${p.project_id}`, structuredClone(p));
    for (const r of c.reports) this.reports.set(r.id, structuredClone(r));
    for (const l of c.retired) this.retired.set(l, { link_id: l, student_id: sid });
    this.commits++;
    return rev;
  }
}
