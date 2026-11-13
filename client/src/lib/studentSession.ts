// Student play-link session. A kid who opens /play/<token> gets these two
// localStorage keys; from then on this browser IS that student, no
// Supabase account, no login screen. Clearing them returns the browser
// to normal teacher auth.
export type StudentInfo = {
  id: string;
  name: string;
  classId: string;
  /** The student's own grade (null when unset). Scopes the projects grid to the
   *  paid curriculum for this grade's band. Optional/additive: older cached
   *  sessions predate it and read as undefined. */
  grade?: number | null;
  projectId: string;
  /** Room name + roster for the in-workspace avatar strip. */
  roomName?: string;
  teacher?: { id: string; name: string } | null;
  members?: { id: string; name: string; grade: number | null }[];
  /** Classroom lock state for the projects grid. "paid" students see only their
   *  curriculum (no robo) and only `unlocked` lessons are playable; the rest are
   *  locked. Demo students: type 'demo', unlocked unused. */
  type?: "demo" | "paid";
  unlocked?: string[];
};

const TOKEN_KEY = "classlab_student_token";
const INFO_KEY = "classlab_student_info";

export function getStudentToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStudentInfo(): StudentInfo | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(INFO_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as StudentInfo;
  } catch {
    return null;
  }
}

export function isStudentSession(): boolean {
  return !!getStudentToken() && !!getStudentInfo();
}

/** The lessons this student may play: their class's `unlocked` list plus the
 *  room's own lesson. */
export function studentPlayable(info: StudentInfo): Set<string> {
  return new Set([...(info.unlocked ?? []), info.projectId].filter(Boolean));
}

/** A module page is open to a student only when they are in a PAID class and
 *  the module holds a lesson they may play: it is their module. Demo students
 *  and other modules stay teacher-only. */
export function studentCanOpenModule(info: StudentInfo | null, projectIds: string[]): boolean {
  if (!info || info.type !== "paid") return false;
  const mine = studentPlayable(info);
  return projectIds.some((id) => mine.has(id));
}

export function setStudentSession(token: string, info: StudentInfo): void {
  window.localStorage.setItem(TOKEN_KEY, token);
  window.localStorage.setItem(INFO_KEY, JSON.stringify(info));
}

export function clearStudentSession(): void {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(INFO_KEY);
}

// Dev escape hatch: run `classlabExitStudent()` in the console to leave
// student mode on this browser (e.g. after testing a play link).
if (typeof window !== "undefined") {
  (window as unknown as { classlabExitStudent?: () => void }).classlabExitStudent = () => {
    clearStudentSession();
    window.location.replace("/");
  };
}
