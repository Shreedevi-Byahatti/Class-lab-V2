/**
 * Module + track progress, derived, never stored.
 *
 * The Modules home and the module page both read the child's real store rows
 * (`projects[projectId]`) and the catalog, and say each state exactly ONCE:
 * a lesson is done, in progress, up next, not started, or not written yet.
 * Everything here is pure so the rules can be exercised headless.
 */
import type { ProjectStateLocal } from "@/store";
import { getLesson } from "@/lib/catalog";
import type { Track, TrackModule } from "@/data/tracks/schema";

export type ManifestLesson = {
  n: number;
  title: string;
  concept: string;
  wing?: string;
  summary: string;
  objectives?: string[];
  status: string; // "open" | "placeholder"
  projectId?: string;
};

export type ModuleManifest = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  courseTitle: string;
  curriculumTitle: string;
  world: string;
  hero: string;
  emoji: string;
  estimatedWeeks: number;
  lessons: ManifestLesson[];
};

export type ProjectsMap = Record<string, ProjectStateLocal>;

/** done: finished · inprogress: opened, not finished · next: the ONE lesson
 *  to do next · todo: open, untouched, after `next` · coming: not written yet. */
export type LessonState = "done" | "inprogress" | "next" | "todo" | "coming";

export type LessonView = ManifestLesson & {
  state: LessonState;
  /** The row the page highlights and the resume block points at: the most
   *  recently touched in-progress lesson, else the next one. At most one. */
  current: boolean;
  taskCount: number | null;
  tasksDone: number;
  /** 1-based step the child is on ("Step 4 of 12"), in-progress lessons only. */
  step: number | null;
  minutes: number | null;
  thumbnail: string | null;
  lastActivity: number;
};

export type ModuleView = {
  manifest: ModuleManifest;
  lessons: LessonView[];
  /** Lessons that exist (open + a project id). */
  open: number;
  done: number;
  /** Every lesson the module promises, written or not. */
  total: number;
  stepsDone: number;
  stepsTotal: number;
  current: LessonView | null;
  lastActivity: number;
  /** done / total (every lesson the module promises), 0..1. */
  pct: number;
};

const lastTouch = (entry: ProjectStateLocal | undefined): number => {
  if (!entry) return 0;
  let t = Math.max(entry.startedAt ?? 0, entry.completedAt ?? 0);
  for (const timing of Object.values(entry.taskTimings ?? {})) {
    t = Math.max(t, timing.startedAt ?? 0, timing.completedAt ?? 0);
  }
  return t;
};

/** Progress of one lesson from its store row + catalog record. */
function lessonProgress(lesson: ManifestLesson, projects: ProjectsMap) {
  const record = lesson.projectId ? getLesson(lesson.projectId) : undefined;
  const entry = lesson.projectId ? projects[lesson.projectId] : undefined;
  const taskCount = record?.taskCount ?? null;
  const rawDone = entry?.completedTaskIds?.length ?? 0;
  const tasksDone = taskCount ? Math.min(rawDone, taskCount) : rawDone;
  const done = !!entry?.completedAt || (!!taskCount && tasksDone >= taskCount);
  const started = !!entry && (entry.startedAt > 0 || tasksDone > 0 || !!entry.currentTaskId);
  return {
    record,
    entry,
    taskCount,
    tasksDone,
    done,
    started,
    lastActivity: lastTouch(entry),
  };
}

export function moduleView(manifest: ModuleManifest, projects: ProjectsMap): ModuleView {
  const views: LessonView[] = manifest.lessons.map((lesson) => {
    const exists = lesson.status === "open" && !!lesson.projectId;
    const p = lessonProgress(lesson, projects);
    const state: LessonState = !exists ? "coming" : p.done ? "done" : p.started ? "inprogress" : "todo";
    return {
      ...lesson,
      state,
      current: false,
      taskCount: p.taskCount,
      tasksDone: p.tasksDone,
      step: state === "inprogress" && p.taskCount ? Math.min(p.tasksDone + 1, p.taskCount) : null,
      minutes: p.record?.estimatedMinutes ?? null,
      thumbnail: p.record?.thumbnail ?? null,
      lastActivity: p.lastActivity,
    };
  });

  // Exactly one "next": the first open lesson that is neither done nor started.
  const next = views.find((v) => v.state === "todo");
  if (next) next.state = "next";

  // Exactly one "current": the most recently touched in-progress lesson, else next.
  const inProgress = views.filter((v) => v.state === "inprogress");
  const current =
    inProgress.length > 0
      ? inProgress.reduce((a, b) => (b.lastActivity > a.lastActivity ? b : a))
      : (next ?? null);
  if (current) current.current = true;

  const openLessons = views.filter((v) => v.state !== "coming");
  const done = openLessons.filter((v) => v.state === "done").length;
  const stepsTotal = openLessons.reduce((s, v) => s + (v.taskCount ?? 0), 0);
  const stepsDone = openLessons.reduce((s, v) => s + v.tasksDone, 0);
  return {
    manifest,
    lessons: views,
    open: openLessons.length,
    done,
    total: views.length,
    stepsDone,
    stepsTotal,
    current,
    lastActivity: views.reduce((t, v) => Math.max(t, v.lastActivity), 0),
    pct: views.length ? done / views.length : 0,
  };
}

export type ModuleState = "done" | "inprogress" | "next" | "todo" | "coming";

export type TrackModuleView = TrackModule & {
  state: ModuleState;
  current: boolean;
  view: ModuleView | null;
  classesTotal: number;
  classesDone: number;
  /** For a locked module: the module number it waits on. */
  unlockAfter: number | null;
};

export type TrackView = {
  track: Track;
  modules: TrackModuleView[];
  classesTotal: number;
  classesDone: number;
  /** Modules finished end to end. */
  shipped: number;
  current: TrackModuleView | null;
  lastActivity: number;
};

const spanOf = (m: TrackModule): number | null => (m.classes ? m.classes[1] - m.classes[0] + 1 : null);

export function trackView(
  track: Track,
  manifests: Record<string, ModuleManifest>,
  projects: ProjectsMap,
): TrackView {
  const modules: TrackModuleView[] = track.modules.map((m, i) => {
    const manifest = m.moduleId ? manifests[m.moduleId] : undefined;
    const view = m.status === "open" && manifest ? moduleView(manifest, projects) : null;
    const classesTotal = spanOf(m) ?? view?.total ?? manifest?.lessons.length ?? 0;
    let state: ModuleState = "coming";
    if (view) {
      const touched = view.done > 0 || view.lessons.some((l) => l.state === "inprogress");
      state = view.open > 0 && view.done === view.open ? "done" : touched ? "inprogress" : "todo";
    }
    return {
      ...m,
      state,
      current: false,
      view,
      classesTotal,
      classesDone: view?.done ?? 0,
      unlockAfter: i > 0 ? track.modules[i - 1].n : null,
    };
  });

  const next = modules.find((m) => m.state === "todo");
  if (next) next.state = "next";
  const inProgress = modules.filter((m) => m.state === "inprogress");
  const current =
    inProgress.length > 0
      ? inProgress.reduce((a, b) => ((b.view?.lastActivity ?? 0) > (a.view?.lastActivity ?? 0) ? b : a))
      : (next ?? null);
  if (current) current.current = true;

  return {
    track,
    modules,
    classesTotal: modules.reduce((s, m) => s + m.classesTotal, 0),
    classesDone: modules.reduce((s, m) => s + m.classesDone, 0),
    shipped: modules.filter((m) => m.state === "done").length,
    current,
    lastActivity: modules.reduce((t, m) => Math.max(t, m.view?.lastActivity ?? 0), 0),
  };
}

export type HomeView = {
  tracks: TrackView[];
  /** The one module the featured band shows: the most recently touched
   *  in-progress module across tracks, else the first track's next module. */
  featured: TrackModuleView | null;
  classesDone: number;
  classesTotal: number;
  shipped: number;
  modules: number;
};

export function homeView(
  tracks: Track[],
  manifests: Record<string, ModuleManifest>,
  projects: ProjectsMap,
): HomeView {
  const views = tracks.map((t) => trackView(t, manifests, projects));
  const inProgress = views
    .flatMap((t) => t.modules)
    .filter((m) => m.state === "inprogress");
  const featured =
    inProgress.length > 0
      ? inProgress.reduce((a, b) => ((b.view?.lastActivity ?? 0) > (a.view?.lastActivity ?? 0) ? b : a))
      : (views.flatMap((t) => t.modules).find((m) => m.state === "next") ?? null);
  return {
    tracks: views,
    featured,
    classesDone: views.reduce((s, t) => s + t.classesDone, 0),
    classesTotal: views.reduce((s, t) => s + t.classesTotal, 0),
    shipped: views.reduce((s, t) => s + t.shipped, 0),
    modules: views.reduce((s, t) => s + t.modules.length, 0),
  };
}

/** "07" on cards and badges. */
export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** "Classes 66-74". */
export const classesLabel = (m: TrackModule): string | null =>
  m.classes ? `Classes ${m.classes[0]}-${m.classes[1]}` : null;
