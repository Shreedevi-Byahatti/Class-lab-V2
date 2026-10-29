/**
 * The child's lesson progress, local store merged with the server (SPEC §9.2; WP2).
 *
 *   const progress = useStudentProgress();
 *   progress.of("tiny-l3-loops")     // LessonProgress: started, done, stepsDone, taskCount, step, lastTouch
 *   progress.isDone("tiny-l3-loops")
 *   progress.stars("tiny-l3-loops")  // 0..5, the sheet's star row (lib/lessonStars)
 *   progress.starsByTask("tiny-l3-loops") // this browser's mastery stars per won step
 *   progress.status                  // "loading" | "ready" | "offline"
 *   await progress.refresh()
 *
 * Sources:
 *   - local: the zustand store's `projects[id]` (this browser), reactive;
 *   - server: `GET /api/play/progress/all` summaries (every device), fetched on
 *     mount, when the tab becomes visible again, and on refresh().
 * The merge is `mergeLessonProgress` (lib/studentProgress.ts), the same rules
 * /projects uses. Shared iPads are why the server half matters: a lesson
 * finished on another device reads done here.
 *
 * Renders at once from the local store (status "loading" until the server
 * answers; `of()` already works). A failed fetch keeps whatever server rows were
 * last loaded and sets "offline". No student token (teacher, admin): local only,
 * status "ready", no request (the endpoint would 401 every time).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "@/store";
import { apiPlayProgressAll } from "@/lib/api";
import { canonicalId, getLesson } from "@/lib/catalog";
import { getStudentToken } from "@/lib/studentSession";
import { mergeLessonProgress, type LessonProgress, type ServerRow } from "@/lib/studentProgress";
import { lessonStars, readStarsByTask, type StarsByTask } from "@/lib/lessonStars";

export type { LessonProgress };

export type StudentProgress = {
  status: "loading" | "ready" | "offline";
  of(projectId: string): LessonProgress;
  isDone(projectId: string): boolean;
  /** Mastery stars per won step, from THIS browser's store ({} when none). The
   *  server summary rows carry no stars; lessonStars counts a step with no
   *  record as full marks, so a lesson finished elsewhere still reads right. */
  starsByTask(projectId: string): StarsByTask;
  /** The lesson's 0..5 stars (lib/lessonStars `lessonStars` over `of()`). */
  stars(projectId: string): number;
  refresh(): Promise<void>;
};

export function useStudentProgress(): StudentProgress {
  const projects = useStore((s) => s.projects);
  const hasToken = !!getStudentToken();
  const [server, setServer] = useState<Map<string, ServerRow> | null>(null);
  const [status, setStatus] = useState<StudentProgress["status"]>(hasToken ? "loading" : "ready");
  const alive = useRef(true);
  const inflight = useRef<Promise<void> | null>(null);

  const refresh = useCallback((): Promise<void> => {
    if (!getStudentToken()) {
      setStatus("ready");
      return Promise.resolve();
    }
    if (inflight.current) return inflight.current;
    inflight.current = apiPlayProgressAll()
      .then((r) => {
        if (!alive.current) return;
        const m = new Map<string, ServerRow>();
        for (const row of r.progress) m.set(canonicalId(row.project_id), row);
        setServer(m);
        setStatus("ready");
      })
      .catch(() => {
        if (alive.current) setStatus("offline");
      })
      .finally(() => {
        inflight.current = null;
      });
    return inflight.current;
  }, []);

  useEffect(() => {
    alive.current = true;
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      alive.current = false;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  return useMemo(() => {
    const of = (projectId: string): LessonProgress => {
      const id = canonicalId(projectId);
      const local = projects[projectId] ?? projects[id];
      return mergeLessonProgress(local, server?.get(id), getLesson(id)?.taskCount ?? 0);
    };
    const starsByTask = (projectId: string): StarsByTask => {
      const id = canonicalId(projectId);
      const row = projects[projectId] ?? projects[id];
      const mine = readStarsByTask(row, projectId);
      return Object.keys(mine).length > 0 ? mine : readStarsByTask(row, id);
    };
    return {
      status,
      of,
      isDone: (projectId: string) => of(projectId).done,
      starsByTask,
      stars: (projectId: string) => lessonStars(of(projectId), starsByTask(projectId)),
      refresh,
    };
  }, [projects, server, status, refresh]);
}
