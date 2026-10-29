/**
 * studentProgress: the merge rules /home, the module page and /projects share.
 *
 *   pnpm -F @class-lab/api exec node --import tsx --test ../client/src/lib/studentProgress.test.ts
 *
 * PARITY ORACLE. `oracle` below is a frozen, verbatim copy of the closures
 * LandingPage.tsx defined inline before WP2 (hasProgress, statusOf, progressOf,
 * and the demo localStarted/serverStarted), taken from c72a0f40
 * LandingPage.tsx:387-405, :420-441 and :526-541. LandingPage now calls the
 * extracted functions; these tests prove the two agree on every combination of
 * local and server signals, so extracting them changed no /projects behaviour.
 * Do not "fix" the oracle: it is the old behaviour by definition.
 */
import { test } from "node:test";
import assert from "node:assert/strict";
import {
  hasProgress,
  lessonStatus,
  localStarted,
  mergeLessonProgress,
  pickCurrent,
  serverStarted,
  stepsOf,
  type LessonProgress,
  type LocalRow,
  type ServerRow,
} from "./studentProgress.ts";

// ── the frozen oracle (pre-WP2 LandingPage closures) ──────────────────────
type AnyRow = Record<string, any> | undefined;
const oracle = (projects: Record<string, AnyRow>, serverRow: (id: string) => AnyRow, taskCount: (id: string) => number) => {
  const hasProgress = (id: string) => {
    const st = projects[id];
    if (
      st &&
      ((st.completedTaskIds?.length ?? 0) > 0 ||
        (st.wonTaskIds?.length ?? 0) > 0 ||
        st.currentTaskId != null ||
        (st.totalElapsedMs ?? 0) > 0)
    ) {
      return true;
    }
    const sv = serverRow(id);
    return Boolean(
      sv && ((sv.completed_task_ids?.length ?? 0) > 0 || sv.current_task_id != null || sv.total_elapsed_ms > 0),
    );
  };
  const statusOf = (id: string) =>
    projects[id]?.completedAt || serverRow(id)?.completed_at ? "done" : hasProgress(id) ? "in-progress" : "new";
  const progressOf = (id: string) => {
    const total = taskCount(id);
    const local = projects[id]?.completedTaskIds?.length ?? 0;
    const server = serverRow(id)?.completed_task_ids?.length ?? 0;
    const done = Math.min(Math.max(local, server), total || Infinity);
    return {
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      step: total ? Math.min(done + 1, total) : done + 1,
    };
  };
  const demoServerStarted = (serverP: AnyRow) => {
    const serverDoneCount = serverP?.completed_task_ids?.length ?? 0;
    return Boolean(serverP && (serverDoneCount > 0 || serverP.current_task_id != null || serverP.total_elapsed_ms > 0));
  };
  const demoLocalStarted = (localDemoState: AnyRow) =>
    Boolean(
      localDemoState &&
        ((localDemoState.completedTaskIds?.length ?? 0) > 0 ||
          (localDemoState.wonTaskIds?.length ?? 0) > 0 ||
          localDemoState.currentTaskId != null ||
          (localDemoState.totalElapsedMs ?? 0) > 0),
    );
  return { hasProgress, statusOf, progressOf, demoServerStarted, demoLocalStarted };
};

// ── fixture matrix: every local × server combination that matters ─────────
const LOCALS: Record<string, AnyRow> = {
  none: undefined,
  freshRow: { startedAt: 1_700_000_000_000, completedTaskIds: [], wonTaskIds: [], totalElapsedMs: 0, completedAt: null, taskTimings: {} },
  emptyLegacy: {},
  oneDone: { startedAt: 1, completedTaskIds: ["a"], wonTaskIds: [], totalElapsedMs: 0, completedAt: null, taskTimings: {} },
  wonOnly: { startedAt: 1, completedTaskIds: [], wonTaskIds: ["a"], totalElapsedMs: 0, completedAt: null },
  currentOnly: { startedAt: 1, completedTaskIds: [], currentTaskId: "b", totalElapsedMs: 0, completedAt: null },
  timeOnly: { startedAt: 1, completedTaskIds: [], totalElapsedMs: 4000, completedAt: null },
  allDoneNoStamp: { startedAt: 1, completedTaskIds: Array.from({ length: 12 }, (_, i) => `t${i}`), totalElapsedMs: 9, completedAt: null },
  thirteenOfTwelve: { startedAt: 1, completedTaskIds: Array.from({ length: 13 }, (_, i) => `t${i}`), totalElapsedMs: 9, completedAt: null },
  completed: { startedAt: 1, completedTaskIds: ["a", "b"], totalElapsedMs: 9, completedAt: 1_700_000_500_000 },
};
const row = (over: Partial<ServerRow>): ServerRow => ({
  project_id: "x",
  current_task_id: null,
  completed_task_ids: [],
  total_elapsed_ms: 0,
  completed_at: null,
  updated_at: "2026-10-01T10:00:00.000Z",
  ...over,
});
const SERVERS: Record<string, ServerRow | undefined> = {
  none: undefined,
  emptyRow: row({}),
  threeDone: row({ completed_task_ids: ["a", "b", "c"] }),
  currentOnly: row({ current_task_id: "c" }),
  timeOnly: row({ total_elapsed_ms: 1200 }),
  completedAt: row({ completed_at: "2026-10-02T10:00:00.000Z", completed_task_ids: ["a"] }),
  fourteen: row({ completed_task_ids: Array.from({ length: 14 }, (_, i) => `s${i}`) }),
};
const TASK_COUNTS = [0, 12];

test("parity: lessonStatus / hasProgress / stepsOf equal the frozen LandingPage closures on every combination", () => {
  let cases = 0;
  for (const [ln, local] of Object.entries(LOCALS)) {
    for (const [sn, server] of Object.entries(SERVERS)) {
      for (const tc of TASK_COUNTS) {
        const o = oracle({ id: local }, () => server, () => tc);
        const at = `local=${ln} server=${sn} taskCount=${tc}`;
        assert.equal(hasProgress(local as LocalRow, server), o.hasProgress("id"), `hasProgress ${at}`);
        assert.equal(lessonStatus(local as LocalRow, server), o.statusOf("id"), `statusOf ${at}`);
        assert.deepEqual(stepsOf(local as LocalRow, server, tc), o.progressOf("id"), `progressOf ${at}`);
        assert.equal(localStarted(local as LocalRow), o.demoLocalStarted(local), `demo localStarted ${at}`);
        assert.equal(serverStarted(server), o.demoServerStarted(server), `demo serverStarted ${at}`);
        cases++;
      }
    }
  }
  assert.equal(cases, Object.keys(LOCALS).length * Object.keys(SERVERS).length * TASK_COUNTS.length);
});

test("serverStarted accepts the /hello progress row (PlayProgress) and null", () => {
  assert.equal(serverStarted(null), false);
  assert.equal(serverStarted({ completed_task_ids: [], current_task_id: null, total_elapsed_ms: 0 }), false);
  assert.equal(serverStarted({ completed_task_ids: [], current_task_id: "t1", total_elapsed_ms: 0 }), true);
});

test("mergeLessonProgress: startedAt alone is not started (a Refreshed lesson reads new)", () => {
  const p = mergeLessonProgress(LOCALS.freshRow as LocalRow, undefined, 12);
  assert.equal(p.started, false);
  assert.equal(p.done, false);
  assert.equal(p.stepsDone, 0);
  assert.equal(p.step, 1);
});

test("mergeLessonProgress: done is completedAt OR completed_at, never 'all tasks listed'", () => {
  assert.equal(mergeLessonProgress(LOCALS.allDoneNoStamp as LocalRow, undefined, 12).done, false);
  assert.equal(mergeLessonProgress(LOCALS.completed as LocalRow, undefined, 12).done, true);
  assert.equal(mergeLessonProgress(undefined, SERVERS.completedAt, 12).done, true, "server-only completion counts (shared iPads)");
});

test("mergeLessonProgress: steps take the larger side and clamp (13 of 12 → 12, step 12)", () => {
  const p = mergeLessonProgress(LOCALS.thirteenOfTwelve as LocalRow, SERVERS.threeDone, 12);
  assert.equal(p.stepsDone, 12);
  assert.equal(p.step, 12);
  const q = mergeLessonProgress(LOCALS.oneDone as LocalRow, SERVERS.threeDone, 12);
  assert.equal(q.stepsDone, 3);
  assert.equal(q.step, 4);
  assert.equal(q.taskCount, 12);
});

test("mergeLessonProgress: lastTouch is the newest of local timestamps and server updated_at", () => {
  const local: LocalRow = { startedAt: 100, completedAt: null, taskTimings: { a: { startedAt: 500, completedAt: 900, elapsedMs: 1 } } };
  assert.equal(mergeLessonProgress(local, undefined, 5).lastTouch, 900);
  const server = row({ updated_at: "2026-10-01T10:00:00.000Z" });
  assert.equal(mergeLessonProgress(local, server, 5).lastTouch, Date.parse("2026-10-01T10:00:00.000Z"));
  assert.equal(mergeLessonProgress(undefined, row({ updated_at: "not a date" }), 5).lastTouch, 0);
});

const P = (over: Partial<LessonProgress>): LessonProgress => ({
  started: false, done: false, stepsDone: 0, taskCount: 10, step: 1, lastTouch: 0, ...over,
});

test("pickCurrent: newest in-progress OPEN lesson wins", () => {
  const map: Record<string, LessonProgress> = {
    a: P({ done: true, started: true, lastTouch: 999 }),
    b: P({ started: true, lastTouch: 10 }),
    c: P({ started: true, lastTouch: 50 }),
    d: P({ started: true, lastTouch: 99 }), // newest, but not open
  };
  const open = new Set(["a", "b", "c"]);
  assert.equal(pickCurrent(["a", "b", "c", "d"], (id) => map[id] ?? P({}), (id) => open.has(id)), "c");
});

test("pickCurrent: else the first open, not-done lesson in order; else null", () => {
  const map: Record<string, LessonProgress> = { a: P({ done: true }), b: P({}), c: P({}) };
  assert.equal(pickCurrent(["a", "b", "c"], (id) => map[id], (id) => id !== "b"), "c");
  assert.equal(pickCurrent(["a"], (id) => map[id], () => true), null);
  assert.equal(pickCurrent([], () => P({}), () => true), null);
});

test("pickCurrent: ties on lastTouch keep the earlier lesson", () => {
  const p = () => P({ started: true, lastTouch: 5 });
  assert.equal(pickCurrent(["x", "y"], p, () => true), "x");
});
