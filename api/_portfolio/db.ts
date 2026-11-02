// What the portfolio routes need from storage, as one interface: the Supabase
// implementation (supabaseDb.ts) in production, an in-memory one in the route
// tests (memoryDb.ts). Every rule stays in the engine; this only reads rows,
// reads a child's saved work, and saves one child's changed rows.
import type { Rows, WallRow, Commit } from "./rows.js";

/** A child, as the roster and the parent/public lookups know them. */
export interface StudentRef {
  id: string;
  classId: string;
  name: string;
  grade: number | null;
}

/** The saved progress row of one child and lesson (student_progress). */
export interface ProgressRow {
  completed_task_ids: string[] | null;
  blocks_by_task: Record<string, unknown> | null;
  extra: Record<string, unknown> | null;
}

export interface FileBytes {
  data: Buffer;
  mime: string;
}

/** Another save landed between this request's read and its save (SQLSTATE
 *  40001 from portfolio_commit). The routes reload and retry once. */
export class CommitConflict extends Error {}
/** The wall name is taken in the class (the unique index, SQLSTATE 23505). */
export class NameTaken extends Error {}

export interface PortfolioDb {
  /** Every portfolio row of these children. */
  rowsFor(studentIds: readonly string[]): Promise<Rows>;
  /** The class's wall rows (so the engine sees taken wall names). */
  wallsOfClass(classId: string): Promise<WallRow[]>;
  /** The child whose live public link this is (retired links never match). */
  studentByLink(linkId: string): Promise<string | null>;
  /** The child whose parent link hashes to this (only the hash is stored). */
  studentByParentHash(hash: string): Promise<string | null>;
  /** A child who is not deleted, or null. */
  student(id: string): Promise<StudentRef | null>;
  /** The class's children who are not deleted. */
  roster(classId: string): Promise<StudentRef[]>;
  /** The teacher owns this room and it is not archived. */
  ownRoom(teacherId: string, roomId: string): Promise<boolean>;
  /** The teacher's rooms that are not archived. */
  activeRoomsOf(teacherId: string): Promise<string[]>;
  /** The room exists and is not archived (an archived room's walls go dark). */
  roomActive(classId: string): Promise<boolean>;
  /** The teacher's display name (a wall note may not contain it). */
  teacherName(teacherId: string): Promise<string>;
  progress(studentId: string, projectId: string): Promise<ProgressRow | null>;
  /** A file the lesson saved for the child (POST /api/play/output). */
  readOutput(studentId: string, projectId: string, filename: string): Promise<FileBytes | null>;
  /** Frozen images, in the PRIVATE bucket, filed under the child. */
  putFrozen(studentId: string, ref: string, file: FileBytes): Promise<void>;
  readFrozen(studentId: string, ref: string): Promise<FileBytes | null>;
  /** One child's changed rows, all or nothing (portfolio_commit). Returns the
   *  wall's new rev; throws CommitConflict or NameTaken. */
  commit(c: Commit): Promise<number>;
}
