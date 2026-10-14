/** Module 8 batch 8.1: the PREPARED boards' outcomes, kept on this device only
 *  (like saved quiz answers). Option ids only, never child text. In 8.2 they
 *  move to server facts when completion becomes real. */
import { getStudentToken } from "@/lib/studentSession";
import { getRoomContext } from "@/lib/roomContext";

export type TwoBuddiesLab = { pick?: "a" | "b"; reason?: string; wrong: string[]; packet?: string; level?: 3 | 4 | 5; role?: string };
export type FixJobLab = {
  firstVerdict?: string; wrong: string[];
  /** Each repair tried, in order, with the child's verdict on its rerun. */
  runs: { fixId: string; verdict?: string; correct?: boolean }[];
};
/** "Sure Isn't Proof": per crew note, the child's verdict and the note they
 *  picked as proof. Option ids only. */
export type CheckClaimLab = {
  verdicts: Record<string, string>; proofs: Record<string, string>; wrong: string[];
};
type Store = { [key: string]: unknown };

/** Scoped per student / room like saved quiz answers (lib/quizProgress.ts), so
 *  one child's practice record never shows for another on a shared device.
 *  Captured once at module load, the same discipline as the quiz key. */
const KEY: string = ((): string => {
  if (typeof window === "undefined") return "classlab.voice.v1";
  const stu = getStudentToken();
  if (stu) return `classlab.voice.v1:stu-${stu}`;
  const room = getRoomContext();
  if (room) return `classlab.voice.v1:room-${room}`;
  return "classlab.voice.v1";
})();
function readAll(): Store {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") as Store; } catch { return {}; }
}
export function readLab<T>(projectId: string, taskId: string, fallback: T): T {
  const v = readAll()[`${projectId}::${taskId}`];
  return v && typeof v === "object" ? ({ ...fallback, ...(v as object) } as T) : fallback;
}
export function writeLab<T>(projectId: string, taskId: string, value: T): void {
  try {
    const all = readAll();
    all[`${projectId}::${taskId}`] = value;
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch { /* private mode / quota: the board still works, it just won't survive a reload */ }
}
