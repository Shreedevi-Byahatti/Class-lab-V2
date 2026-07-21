/**
 * Durable per-question quiz state for the Quick-check (checkpoint) beats.
 *
 * The beats player is component state — it's wiped whenever the panel
 * remounts (leaving + returning to the step, a reload, or paging back to an
 * answered question via the dots). That made answered state vanish and let
 * the 5-XP-per-question reward be farmed again on every revisit.
 *
 * This is the single source of truth for "has this exact question been
 * answered, with what, and was XP already paid for it" — keyed by
 * project::task::beat and persisted to localStorage. The bucket is namespaced
 * by session (play token / room / default) the SAME way the main store is, so
 * two students on a shared classroom device never share quiz state.
 */
import { getStudentToken } from "./studentSession";
import { getRoomContext } from "./roomContext";

export type QuizAnswer = {
  /** Option index the child finally landed on (their last pick). */
  picked: number;
  /** Did that pick match the correct option? */
  correct: boolean;
  /** How many tries it took (1 = first try, 2 = the one retry). */
  attempts: number;
  /** The retry was spent without a correct pick → answer was revealed. */
  revealed: boolean;
  /** 5 XP has already been awarded for this question — never pay twice. */
  awarded: boolean;
};

// Session-scoped bucket — mirrors the store's persist-key isolation so a
// play-token student's quiz answers never bleed into another student's (or a
// teacher's) on the same device.
function storageKey(): string {
  const stu = getStudentToken();
  if (stu) return `classlab.quiz.v1:stu-${stu}`;
  const room = getRoomContext();
  if (room) return `classlab.quiz.v1:room-${room}`;
  return "classlab.quiz.v1";
}

function readAll(): Record<string, QuizAnswer> {
  if (typeof localStorage === "undefined") return {};
  try {
    return JSON.parse(localStorage.getItem(storageKey()) || "{}") as Record<string, QuizAnswer>;
  } catch {
    return {};
  }
}

function writeAll(map: Record<string, QuizAnswer>): void {
  if (typeof localStorage === "undefined") return;
  try {
    localStorage.setItem(storageKey(), JSON.stringify(map));
  } catch {
    /* quota / private-mode — answered state just won't persist, no crash */
  }
}

export function quizKey(projectId: string | undefined, taskId: string | undefined, beatIndex: number, salt?: string): string {
  // `salt` = a slug of the question text. Without it, editing a step's
  // question LIST (insert/remove/reorder) silently re-attached old saved
  // answers to different questions by index — a stale ✓ on a question the
  // child never saw. With the salt, edited questions simply start fresh.
  const slug = salt ? `::${salt.replace(/[^a-z0-9]/gi, "").slice(0, 24).toLowerCase()}` : "";
  return `${projectId ?? "?"}::${taskId ?? "?"}::${beatIndex}${slug}`;
}

export function getQuizAnswer(key: string): QuizAnswer | null {
  return readAll()[key] ?? null;
}

export function saveQuizAnswer(key: string, answer: QuizAnswer): void {
  const map = readAll();
  map[key] = answer;
  writeAll(map);
}

/** Wipe every saved answer for a project — so Refreshing a lesson replays its
 *  Quick-check from scratch (answers cleared, XP re-earnable). */
export function clearQuizProgress(projectId: string): void {
  const map = readAll();
  const prefix = `${projectId}::`;
  let changed = false;
  for (const k of Object.keys(map)) {
    if (k.startsWith(prefix)) { delete map[k]; changed = true; }
  }
  if (changed) writeAll(map);
}
