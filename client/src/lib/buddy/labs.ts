/** Module 8 batch 8.1: the PREPARED boards' outcomes, kept on this device only
 *  (like saved quiz answers). Option ids only, never child text. In 8.2 they
 *  move to server facts when completion becomes real. */
export type TwoBuddiesLab = { pick?: "a" | "b"; reason?: string; wrong: string[]; packet?: string; level?: 3 | 4 | 5; role?: string };
export type FixJobLab = {
  firstVerdict?: string; wrong: string[];
  /** Each repair tried, in order, with the child's verdict on its rerun. */
  runs: { fixId: string; verdict?: string; correct?: boolean }[];
};
type Store = { [key: string]: unknown };

const KEY = "classlab.voice.v1";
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
