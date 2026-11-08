/**
 * Durable per-question quiz state for the Quick-check (checkpoint) beats.
 *
 * The beats player is component state, it's wiped whenever the panel
 * remounts (leaving + returning to the step, a reload, or paging back to an
 * answered question via the dots). That made answered state vanish and let
 * the 5-XP-per-question reward be farmed again on every revisit.
 *
 * This is the single source of truth for "has this exact question been
 * answered, with what, and was XP already paid for it", keyed by
 * project::task::beat and persisted to localStorage. The bucket is namespaced
 * by session (play token / room / default) the SAME way the main store is, so
 * two students on a shared classroom device never share quiz state.
 */
import { getStudentToken } from "./studentSession";
import { getRoomContext } from "./roomContext";
import { taskRevisionOf } from "./taskRevision";

export type QuizAnswer = {
  /** Option index the child finally landed on (their last pick). */
  picked: number;
  /** Did that pick match the correct option? */
  correct: boolean;
  /** How many tries it took (1 = first try, 2 = the one retry). */
  attempts: number;
  /** The retry was spent without a correct pick → answer was revealed. */
  revealed: boolean;
  /** 5 XP has already been awarded for this question, never pay twice. */
  awarded: boolean;
  /** The LABEL of the option they picked. `picked` is an index, which is useless
   *  to anything that wants to show the answer back to the child later (the G7
   *  commit beats are quoted verbatim at the callback: "you said one half"), and
   *  resolving an index needs the source lesson JSON in hand. Optional so records
   *  written before this field existed still parse. */
  label?: string;
  /** The child's FIRST submitted answer: the scored attempt. Written once,
   *  never overwritten by the retry (`picked` above is the LAST pick). Absent
   *  on answers saved before this field existed; read that as "first try not
   *  recorded", never guess it from `attempts`. */
  first?: QuizTry & { label?: string };
  /** Every submission in order, oldest first (capped). */
  tries?: QuizTry[];
};

export type QuizTry = { picked: number; correct: boolean; at: number };

/** Kept submissions per question: the one retry, plus room for a commit
 *  re-render or a second device, never an unbounded log. */
export const QUIZ_TRIES_CAP = 6;

/** The saved answer after one more submission: `first` is set only by a
 *  question's first-ever submission and then carried forward unchanged, and
 *  the submission joins `tries`. Pure, so the merge is testable. */
export function withSubmission(prev: QuizAnswer | null, answer: QuizAnswer, at: number): QuizAnswer {
  const t: QuizTry = { picked: answer.picked, correct: answer.correct, at };
  const first = prev ? prev.first : answer.attempts === 1 ? { ...t, label: answer.label } : undefined;
  const tries = [...(prev?.tries ?? []), t].slice(-QUIZ_TRIES_CAP);
  return { ...answer, ...(first ? { first } : {}), tries };
}

// Session-scoped bucket, mirrors the store's persist-key isolation so a
// play-token student's quiz answers never bleed into another student's (or a
// teacher's) on the same device.
//
// CAPTURED ONCE, at module load — the SAME discipline zustand's persist uses for
// the main store's key (store.ts). It was previously recomputed LIVE on every
// read/write, so the bucket could change MID-SESSION: LandingPage.setStudentSession
// sets the student token WITHOUT a reload, so a question answered before that
// call saved into one bucket while the pill/score, read after it, looked in
// another — answered questions silently stopped updating. Real session
// transitions (/play, enter/leave room) hard-reload, which re-runs this module
// and re-captures the correct bucket, so freezing it here stays correct across
// transitions while guaranteeing a session's own save and read always agree.
const SESSION_KEY: string = ((): string => {
  if (typeof window === "undefined") return "classlab.quiz.v1";
  const stu = getStudentToken();
  if (stu) return `classlab.quiz.v1:stu-${stu}`;
  const room = getRoomContext();
  if (room) return `classlab.quiz.v1:room-${room}`;
  return "classlab.quiz.v1";
})();

function storageKey(): string {
  return SESSION_KEY;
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
    /* quota / private-mode, answered state just won't persist, no crash */
  }
}

export function quizKey(projectId: string | undefined, taskId: string | undefined, beatIndex: number): string {
  // A revised step (task.revision, lib/taskRevision) gets its own answers: the
  // old questions' picks stay saved under the plain key as history, and are
  // never shown locked onto the rewritten questions at the same index.
  const rev = projectId && taskId ? taskRevisionOf(projectId, taskId) : undefined;
  if (rev) return `${projectId}::${taskId}@${rev}::${beatIndex}`;
  return `${projectId ?? "?"}::${taskId ?? "?"}::${beatIndex}`;
}

export function getQuizAnswer(key: string): QuizAnswer | null {
  return readAll()[key] ?? null;
}

export function saveQuizAnswer(key: string, answer: QuizAnswer): void {
  const map = readAll();
  map[key] = withSubmission(map[key] ?? null, answer, Date.now());
  writeAll(map);
  // Tell anything that gates on this answer (a quick check's forward
  // controls live in two components) that it changed. This is the single
  // write path, so the event cannot be missed.
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(QUIZ_ANSWER_EVENT, { detail: { key } }));
  }
}

export const QUIZ_ANSWER_EVENT = "classlab:quiz-answer";

/** Subscribe to saved answers; returns the unsubscribe. */
export function onQuizAnswer(cb: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener(QUIZ_ANSWER_EVENT, cb);
  return () => window.removeEventListener(QUIZ_ANSWER_EVENT, cb);
}

/** A learning page's quick check is CLEARED when it was answered correctly,
 *  or when the one retry was spent and the answer revealed. Never "correct
 *  only": a gate a child cannot get past is a dead end, not a check. */
export function isCheckCleared(projectId: string | undefined, taskId: string | undefined): boolean {
  const saved = getQuizAnswer(quizKey(projectId, taskId, 0));
  return !!saved && (saved.correct || saved.revealed);
}

/** Wipe every saved answer for a project, so Refreshing a lesson replays its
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
