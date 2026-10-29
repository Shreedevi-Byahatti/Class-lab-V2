/**
 * A child's lesson progress: the LOCAL store row merged with the SERVER summary
 * row (`GET /api/play/progress/all`). SPEC §9.2, WP2.
 *
 * Pure. No store, no fetch, no glob: `import type` only, so it runs headless
 * under `node --import tsx --test`. The React bindings are
 * `hooks/useStudentProgress.ts` (merged progress) and `hooks/useStudentInfo.ts`
 * (the /play session).
 *
 * The rules here were extracted VERBATIM from the closures LandingPage used to
 * define inline (`hasProgress`, `statusOf`, `progressOf`, the demo
 * `localStarted` / `serverStarted`). LandingPage now calls these functions, and
 * `studentProgress.test.ts` keeps frozen copies of the old closures as a parity
 * oracle, so /projects cannot drift from /home.
 *
 * Two deliberate rules, both inherited from LandingPage:
 *   - "started" never reads `startedAt`: newProject() stamps it on every row and
 *     resetProject() replaces the row, so it means "a row exists", not "the
 *     child did something".
 *   - "done" is `completedAt` (local) OR `completed_at` (server). Having every
 *     task in completedTaskIds is NOT done: a tab closed before the completion
 *     write is still in progress. (The done-by-count rule the old
 *     lib/modules.ts used is dropped, SPEC §9.2.)
 */
import type { ProjectStateLocal } from "../store";

/** One `/api/play/progress/all` row (= PlayProgressSummary, lib/api.ts). */
export type ServerRow = {
  project_id: string;
  current_task_id: string | null;
  completed_task_ids: string[];
  total_elapsed_ms: number;
  completed_at: string | null;
  updated_at: string;
};

/** The local store fields progress reads. Every field is optional because
 *  persisted rows from older builds can lack any of them. */
export type LocalRow = Partial<
  Pick<
    ProjectStateLocal,
    "completedTaskIds" | "wonTaskIds" | "currentTaskId" | "totalElapsedMs" | "completedAt" | "startedAt" | "taskTimings"
  >
>;

/** The server signals "started" reads. `PlayProgress` (the /hello row) fits too. */
export type ServerStartSignals = {
  completed_task_ids?: string[] | null;
  current_task_id?: string | null;
  total_elapsed_ms?: number | null;
};

export type LessonProgress = {
  /** Any finished or won task, a current task, or time spent: local OR server. */
  started: boolean;
  /** completedAt (local) OR completed_at (server). */
  done: boolean;
  /** max(local, server) completed tasks, clamped to taskCount. */
  stepsDone: number;
  taskCount: number;
  /** 1-based step the child is on: min(stepsDone + 1, taskCount). */
  step: number;
  /** Newest of the local touch (row/task timestamps) and the server updated_at, ms since epoch; 0 = never. */
  lastTouch: number;
};

/** LandingPage's three-way status, kept for /projects. */
export type LegacyStatus = "done" | "in-progress" | "new";

// ── started ───────────────────────────────────────────────────────────────

/** The local half of LandingPage's `hasProgress` (also its demo `localStarted`). */
export function localStarted(local: LocalRow | null | undefined): boolean {
  return Boolean(
    local &&
      ((local.completedTaskIds?.length ?? 0) > 0 ||
        (local.wonTaskIds?.length ?? 0) > 0 ||
        local.currentTaskId != null ||
        (local.totalElapsedMs ?? 0) > 0),
  );
}

/** The server half of LandingPage's `hasProgress` (also its demo `serverStarted`). */
export function serverStarted(server: ServerStartSignals | null | undefined): boolean {
  return Boolean(
    server &&
      ((server.completed_task_ids?.length ?? 0) > 0 ||
        server.current_task_id != null ||
        (server.total_elapsed_ms ?? 0) > 0),
  );
}

/** LandingPage `hasProgress`: local OR server. */
export function hasProgress(local: LocalRow | null | undefined, server: ServerStartSignals | null | undefined): boolean {
  return localStarted(local) || serverStarted(server);
}

/** LandingPage `statusOf`. */
export function lessonStatus(
  local: LocalRow | null | undefined,
  server: (ServerStartSignals & { completed_at?: string | null }) | null | undefined,
): LegacyStatus {
  if (local?.completedAt || server?.completed_at) return "done";
  return hasProgress(local, server) ? "in-progress" : "new";
}

// ── steps ─────────────────────────────────────────────────────────────────

/** LandingPage `progressOf`: steps done / total, LOCAL ∪ SERVER, whichever saw
 *  more. With taskCount 0 (unknown lesson) nothing is clamped. `pct` is for
 *  /projects' existing bars only; `.sd` pages never show a percentage. */
export function stepsOf(
  local: LocalRow | null | undefined,
  server: Pick<ServerStartSignals, "completed_task_ids"> | null | undefined,
  taskCount: number,
): { done: number; total: number; pct: number; step: number } {
  const total = taskCount;
  const l = local?.completedTaskIds?.length ?? 0;
  const s = server?.completed_task_ids?.length ?? 0;
  const done = Math.min(Math.max(l, s), total || Infinity);
  return {
    done,
    total,
    pct: total ? Math.round((done / total) * 100) : 0,
    // Clamped: every task in completed_task_ids but a null completed_at still
    // reads "step 12 of 12", never "step 13 of 12".
    step: total ? Math.min(done + 1, total) : done + 1,
  };
}

// ── recency ───────────────────────────────────────────────────────────────

/** Newest local timestamp on a row: startedAt, completedAt, or any task timing. */
export function localLastTouch(local: LocalRow | null | undefined): number {
  if (!local) return 0;
  let t = Math.max(local.startedAt ?? 0, local.completedAt ?? 0);
  for (const timing of Object.values(local.taskTimings ?? {})) {
    t = Math.max(t, timing?.startedAt ?? 0, timing?.completedAt ?? 0);
  }
  return t;
}

/** Server `updated_at` as ms, 0 when absent or unparsable. */
export function serverLastTouch(server: Pick<ServerRow, "updated_at"> | null | undefined): number {
  const t = server?.updated_at ? Date.parse(server.updated_at) : NaN;
  return Number.isFinite(t) ? t : 0;
}

// ── the merged view ───────────────────────────────────────────────────────

/** One lesson's progress, local merged with server (SPEC §9.2). */
export function mergeLessonProgress(
  local: LocalRow | null | undefined,
  server: ServerRow | null | undefined,
  taskCount: number,
): LessonProgress {
  const steps = stepsOf(local, server, taskCount);
  return {
    started: hasProgress(local, server),
    done: Boolean(local?.completedAt || server?.completed_at),
    stepsDone: steps.done,
    taskCount,
    step: steps.step,
    lastTouch: Math.max(localLastTouch(local), serverLastTouch(server)),
  };
}

/** A lesson with no progress anywhere. */
export const NO_PROGRESS = (taskCount: number): LessonProgress => mergeLessonProgress(undefined, undefined, taskCount);

/** The lesson the child should be pointed at (SPEC §9.2): the open, started,
 *  not-done lesson with the newest lastTouch; else the first open, not-done
 *  lesson in the order given; else null. Ties on lastTouch keep the earlier id. */
export function pickCurrent(
  ids: readonly string[],
  p: (id: string) => LessonProgress,
  isOpen: (id: string) => boolean,
): string | null {
  let best: string | null = null;
  let bestTouch = -1;
  for (const id of ids) {
    if (!isOpen(id)) continue;
    const pr = p(id);
    if (pr.done || !pr.started) continue;
    if (pr.lastTouch > bestTouch) {
      best = id;
      bestTouch = pr.lastTouch;
    }
  }
  if (best) return best;
  for (const id of ids) {
    if (isOpen(id) && !p(id).done) return id;
  }
  return null;
}
