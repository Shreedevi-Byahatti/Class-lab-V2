/**
 * The student data core for paid modules (SPEC §9.1, WP2). Pure.
 *
 * Everything here is derived, never stored: the catalog (`./catalog`) says
 * what a lesson IS (publish status, task count, memberships), the module
 * manifest (`data/modules/*.json`, parsed by `data/modules/schema.ts`) says
 * what a module PROMISES (rows, titles, skills, the capstone slot), the room
 * says what is OPEN (`unlocked[]` from /hello), and progress comes from
 * `lib/studentProgress.ts`.
 *
 * Import rules (SPEC §9 freeze protocol): no `import.meta.glob`, no runtime
 * import of the store or the api client, so `node --import tsx --test` runs it
 * headless. The browser bindings over the globbed manifests live in
 * `lib/moduleData.ts`.
 *
 * Contents
 *   paidModuleOf / paidCurriculumOf   the lesson's PAID membership (never memberships[0])
 *   gradeVoice / bandVoice            copy voice
 *   studentScope                      which curriculum + modules a child sees, and isOpen
 *   moduleCounts                      THE lesson denominator, everywhere
 *   moduleView                        one module page, student or teacher audience
 *   finalLessonOfManifest,
 *   finalModuleOfManifests            the capstone slot's state (pure; bound in moduleData.ts)
 *   cleanSummary, pad2, classesLabel  small display helpers
 *   legacy*, trackView, homeView      the teacher Modules home's old view model (kept
 *                                     compiling for ModulesHomePage until WP3's teacher fixes)
 */
import type { ProjectStateLocal } from "../store";
import type { Track, TrackModule } from "../data/tracks/schema";
import type { ManifestLesson, ManifestSkill, ModuleManifest } from "../data/modules/schema";
import {
  canonicalId,
  getCurricula,
  getCurriculum,
  getLesson,
  getModule,
  getModules,
  isStudentVisible,
} from "./catalog";
import { gradeToBand, type GradeBand } from "./grade";
import { NO_PROGRESS, pickCurrent, type LessonProgress } from "./studentProgress";

export type { ManifestLesson, ManifestSkill, ModuleManifest } from "../data/modules/schema";
export type { LessonProgress } from "./studentProgress";

// ── memberships ───────────────────────────────────────────────────────────

/** The module of the lesson's `audience === "paid"` membership, or null.
 *  Never memberships[0]: tiny-l1-signal's first membership is the DEMO
 *  coding-taster module. */
export function paidModuleOf(projectId: string): string | null {
  return getLesson(projectId)?.memberships.find((m) => m.audience === "paid")?.module ?? null;
}

/** The curriculum of the lesson's paid membership, or null. */
export function paidCurriculumOf(projectId: string): string | null {
  return getLesson(projectId)?.memberships.find((m) => m.audience === "paid")?.curriculum ?? null;
}

// ── voice ─────────────────────────────────────────────────────────────────

/** How the copy reads: young (Grades K-2), middle (3-5), older (6+). */
export type Voice = "young" | "middle" | "older";

/** The grade decides the voice: 0-2 young, 3-5 middle, 6 or above older. */
export function gradeVoice(grade: number | null | undefined): Voice | null {
  if (grade == null || !Number.isFinite(grade) || grade < 0) return null;
  if (grade <= 2) return "young";
  if (grade <= 5) return "middle";
  return "older";
}

/** The band decides the voice only when the grade is null. */
export function bandVoice(band: GradeBand | null | undefined): Voice | null {
  if (band === "1-2") return "young";
  if (band === "3-5") return "middle";
  if (band === "6-8") return "older";
  return null;
}

// ── scope ─────────────────────────────────────────────────────────────────

export type StudentScope = {
  /** The paid curriculum the child is in, or null (nothing open and no usable grade). */
  curriculumId: string | null;
  /** That curriculum's grade band, or null. */
  band: GradeBand | null;
  voice: Voice;
  /** Ordered; every entry holds >= 1 open lesson (D12). The resolved
   *  curriculum's modules first (curricula.json order), then any other paid
   *  module with an open lesson, in catalog order. */
  modules: string[];
  /** In unlocked[] AND catalog "published" AND has a paid membership. Aliases
   *  resolve through canonicalId; unknown ids are false, silently. */
  isOpen(projectId: string): boolean;
};

const BANDS: readonly string[] = ["1-2", "3-5", "6-8"];
const asBand = (b: string | undefined | null): GradeBand | null => (b && BANDS.includes(b) ? (b as GradeBand) : null);

/** Which paid curriculum and modules this child sees (SPEC §9.1, D5, D12).
 *
 *  Curriculum: the paid curriculum of `activeProjectId` if it is open; else of
 *  the LAST open entry of `unlocked[]` (append order, rooms.routes.ts); else
 *  the paid curriculum of `gradeToBand(grade)`; else null. The room's opened
 *  lessons decide what a child sees, never the grade: a Grade 4 child in a
 *  Grades 1-2 room sees Coding Fundamentals.
 *
 *  voice = gradeVoice(grade) ?? bandVoice(band) ?? "middle". */
export function studentScope(i: {
  grade: number | null;
  activeProjectId: string | null;
  unlocked: readonly string[];
}): StudentScope {
  const unlocked = new Set(i.unlocked.map(canonicalId));
  const isOpen = (projectId: string): boolean => {
    const id = canonicalId(projectId);
    return unlocked.has(id) && isStudentVisible(id) && paidModuleOf(id) !== null;
  };

  let curriculumId: string | null = null;
  if (i.activeProjectId && isOpen(i.activeProjectId)) curriculumId = paidCurriculumOf(i.activeProjectId);
  if (!curriculumId) {
    for (let k = i.unlocked.length - 1; k >= 0; k--) {
      if (isOpen(i.unlocked[k])) {
        curriculumId = paidCurriculumOf(i.unlocked[k]);
        break;
      }
    }
  }
  if (!curriculumId) {
    const band = gradeToBand(i.grade);
    if (band) curriculumId = getCurricula().find((c) => c.audience === "paid" && c.gradeBand === band)?.id ?? null;
  }

  const curriculum = curriculumId ? getCurriculum(curriculumId) : undefined;
  const band = asBand(curriculum?.gradeBand);
  const paidModules = getModules().filter((m) => m.audience === "paid").map((m) => m.id);
  const ordered = [...(curriculum?.moduleIds ?? []), ...paidModules].filter((id, k, all) => all.indexOf(id) === k);
  const modules = ordered.filter((id) => (getModule(id)?.lessonIds ?? []).some(isOpen));

  return {
    curriculumId: curriculum?.id ?? null,
    band,
    voice: gradeVoice(i.grade) ?? bandVoice(band) ?? "middle",
    modules,
    isOpen,
  };
}

// ── counts ────────────────────────────────────────────────────────────────

/** THE lesson denominator, used on every surface (home band, cards, module
 *  rail, completion card). total = the catalog module's lessonIds that are
 *  student-visible (published): 9/9/9/10/10 for coding-fundamentals,
 *  teach-the-machine, how-ai-works, build-an-ai-agent, ai-inside-your-product
 *  today. done = those `isDone`. Placeholders and teacher-preview lessons never
 *  count. Unknown module: 0 of 0. */
export function moduleCounts(
  moduleId: string,
  isDone: (projectId: string) => boolean,
): { done: number; total: number; published: string[] } {
  const published = (getModule(moduleId)?.lessonIds ?? []).filter(isStudentVisible);
  return { done: published.filter(isDone).length, total: published.length, published };
}

// ── the capstone slot ─────────────────────────────────────────────────────

/** What `pieceOf(projectId)` returns: the lesson's portfolio marker
 *  (PIECE-CONTRACT.md), structurally. The real type is portfolio-owned
 *  (`lib/portfolio/types.ts` PortfolioMarker); this is the subset layout reads,
 *  so this file does not import the portfolio module. */
export type CapstoneMarker = {
  role: string; // "capstone" | "demo"
  piece: string; // PieceKind
  title: string;
  fixStep: string;
  summary?: string;
};
export type PieceOf = (projectId: string) => CapstoneMarker | null;

export type FinalComingReason =
  /** the slot row is a placeholder, or names no projectId */
  | "placeholder"
  /** the slot row is open but no lesson file exists (not in the catalog) */
  | "missing-file"
  /** the lesson exists but is not catalog "published" (e.g. teacher-preview) */
  | "not-published"
  /** published, but the lesson carries no `portfolio.role: "capstone"` marker */
  | "no-piece-spec";

export type FinalLesson =
  | { status: "ready"; moduleId: string; projectId: string; n: number; title: string; piece: CapstoneMarker }
  | { status: "coming"; moduleId: string; projectId: string | null; n: number; title: string; reason: FinalComingReason };

/** The module's paid capstone, read from the manifest's ONE `kind: "project"`
 *  row (the slot). Never from position, and never from catalog lessonIds
 *  alone: blip-l9-drop-day (How AI Works' last published lesson) and
 *  tiny-l9-synthesis are not finals.
 *
 *  ready only if: the slot row is "open", its lesson file exists (getLesson),
 *  catalog status is "published", and pieceOf(id)?.role === "capstone".
 *  Otherwise coming, with the FIRST failing reason in that order.
 *  null: the manifest has no slot row (not a paid module with a capstone). */
export function finalLessonOfManifest(manifest: ModuleManifest, pieceOf: PieceOf): FinalLesson | null {
  const row = manifest.lessons.find((l) => l.kind === "project");
  if (!row) return null;
  const base = { moduleId: manifest.id, projectId: row.projectId ?? null, n: row.n, title: row.title };
  if (row.status !== "open" || !row.projectId) return { ...base, status: "coming", reason: "placeholder" };
  const lesson = getLesson(row.projectId);
  if (!lesson) return { ...base, status: "coming", reason: "missing-file" };
  if (lesson.status !== "published") return { ...base, status: "coming", reason: "not-published" };
  const marker = pieceOf(lesson.id);
  if (!marker || marker.role !== "capstone") return { ...base, status: "coming", reason: "no-piece-spec" };
  return { ...base, projectId: lesson.id, status: "ready", piece: marker };
}

/** The module whose READY final is `projectId`, searching the given
 *  manifests; null when none (pure core of moduleData.finalModuleOf). */
export function finalModuleOfManifests(
  manifests: Iterable<ModuleManifest>,
  projectId: string,
  pieceOf: PieceOf,
): string | null {
  const id = canonicalId(projectId);
  for (const manifest of manifests) {
    const f = finalLessonOfManifest(manifest, pieceOf);
    if (f?.status === "ready" && f.projectId === id) return manifest.id;
  }
  return null;
}

// ── one module page ───────────────────────────────────────────────────────

/** Row states. Student: done · inprogress · next (the ONE open, unstarted
 *  lesson to do next) · todo · locked (published, not opened by the teacher) ·
 *  coming (placeholder, no file, or not published). Teacher: ready
 *  (published) · teacher-preview · coming. */
export type LessonState = "done" | "inprogress" | "next" | "todo" | "locked" | "coming" | "ready" | "teacher-preview";

export type LessonRowView = {
  n: number;
  title: string;
  /** The manifest concept, shown as the row's one chip. */
  concept: string;
  /** Manifest summary with the PLACEHOLDER marker and any trailing pictograph stripped. */
  summary: string;
  objectives: string[];
  projectId: string | null;
  /** The capstone slot row ("Project" chip). */
  isProjectSlot: boolean;
  state: LessonState;
  /** Student only: the row the page highlights and the resume block points at
   *  (pickCurrent). At most one per module. Always false for a teacher. */
  current: boolean;
  /** The row links somewhere: `/projects/:id`. Student: open rows only
   *  (scope.isOpen). Teacher: ready and teacher-preview rows. Locked and coming
   *  rows never link. */
  href: string | null;
  /** Catalog task count, null when the lesson has no catalog record. */
  taskCount: number | null;
  /** Merged steps done (student); 0 for a teacher. */
  stepsDone: number;
  /** 1-based step, in-progress rows only ("Step 4 of 12"). */
  step: number | null;
  thumbnail: string | null;
  /** Catalog status ("published", "teacher-preview", ...), null when no lesson file. */
  catalogStatus: string | null;
  lastTouch: number;
};

export type SkillView = ManifestSkill & {
  /** Student: the skill's lesson is done ("Tried in Lesson {n}"). Never a tick (X3). */
  tried: boolean;
  /** The skill's lesson is locked or coming: the whole line is dim. */
  dim: boolean;
};

export type ModuleView = {
  audience: "student" | "teacher";
  moduleId: string;
  manifest: ModuleManifest;
  lessons: LessonRowView[];
  /** moduleCounts over the published lessons ("N of M lessons"). Teacher: done is 0. */
  counts: { done: number; total: number };
  /** Steps across the published lessons ("X of Y steps"). Teacher: done is 0. */
  steps: { done: number; total: number };
  /** Student: the row pickCurrent chose, else null ("Done for now"). Teacher: null. */
  current: LessonRowView | null;
  /** Student: every published lesson done (counts.total > 0). */
  finished: boolean;
  /** Authored skills ([] when none: the card is hidden). */
  skills: SkillView[];
  lastTouch: number;
};

const PLACEHOLDER_MARK = /^PLACEHOLDER\s*[,:]?\s*/;
const TRAILING_PICTOGRAPH = /\s*\p{Extended_Pictographic}[️‍\p{Extended_Pictographic}]*\s*$/u;

/** A manifest summary as a reader sees it: no author draft marker, no trailing emoji. */
export const cleanSummary = (s: string): string => s.replace(PLACEHOLDER_MARK, "").replace(TRAILING_PICTOGRAPH, "").trim();

export type ModuleViewOptions =
  | { audience: "student"; scope: StudentScope; progress: (projectId: string) => LessonProgress }
  | { audience: "teacher" };

/** One module page's rows, counts, current lesson and skills (SPEC §3.2). */
export function moduleView(manifest: ModuleManifest, o: ModuleViewOptions): ModuleView {
  const rows: LessonRowView[] = manifest.lessons.map((row) => {
    const lesson = row.projectId ? getLesson(row.projectId) : undefined;
    const pid = lesson?.id ?? row.projectId ?? null;
    const base: LessonRowView = {
      n: row.n,
      title: row.title,
      concept: row.concept,
      summary: cleanSummary(row.summary),
      objectives: row.objectives ?? [],
      projectId: pid,
      isProjectSlot: row.kind === "project",
      state: "coming",
      current: false,
      href: null,
      taskCount: lesson?.taskCount ?? null,
      stepsDone: 0,
      step: null,
      thumbnail: lesson?.thumbnail ?? null,
      catalogStatus: lesson?.status ?? null,
      lastTouch: 0,
    };
    if (!lesson) return base;

    if (o.audience === "teacher") {
      // The catalog decides for a teacher: a teacher-preview file opens even
      // while its manifest row is still a placeholder (doodle-l10-expo).
      if (lesson.status === "published") return { ...base, state: "ready", href: `/projects/${lesson.id}` };
      if (lesson.status === "teacher-preview") return { ...base, state: "teacher-preview", href: `/projects/${lesson.id}` };
      return base;
    }

    // Student: only an "open" row whose lesson is published is ever real.
    if (row.status !== "open" || lesson.status !== "published") return base;
    const open = o.scope.isOpen(lesson.id);
    const p = o.progress(lesson.id);
    const state: LessonState = p.done ? "done" : !open ? "locked" : p.started ? "inprogress" : "todo";
    return {
      ...base,
      state,
      href: open ? `/projects/${lesson.id}` : null,
      stepsDone: p.stepsDone,
      step: state === "inprogress" ? p.step : null,
      lastTouch: p.lastTouch,
    };
  });

  const byId = new Map(rows.filter((r) => r.projectId).map((r) => [r.projectId as string, r]));
  let current: LessonRowView | null = null;
  let done = 0;
  let total = 0;
  let stepsDone = 0;
  let stepsTotal = 0;
  const published = (getModule(manifest.id)?.lessonIds ?? []).filter(isStudentVisible);

  if (o.audience === "student") {
    const next = rows.find((r) => r.state === "todo");
    if (next) next.state = "next";
    const ids = rows.filter((r) => r.state !== "coming" && r.projectId).map((r) => r.projectId as string);
    const pick = pickCurrent(ids, o.progress, o.scope.isOpen);
    current = pick ? (byId.get(pick) ?? null) : null;
    if (current) current.current = true;
    const counts = moduleCounts(manifest.id, (id) => o.progress(id).done);
    done = counts.done;
    total = counts.total;
    for (const id of published) {
      const p = o.progress(id);
      stepsDone += Math.min(p.stepsDone, getLesson(id)?.taskCount ?? p.stepsDone);
    }
  } else {
    total = published.length;
  }
  for (const id of published) stepsTotal += getLesson(id)?.taskCount ?? 0;

  const rowByN = new Map(rows.map((r) => [r.n, r]));
  const skills: SkillView[] = (manifest.skills ?? []).map((s) => {
    const r = rowByN.get(s.lesson);
    return {
      ...s,
      tried: o.audience === "student" && r?.state === "done",
      dim: !r || r.state === "locked" || r.state === "coming",
    };
  });

  return {
    audience: o.audience,
    moduleId: manifest.id,
    manifest,
    lessons: rows,
    counts: { done, total },
    steps: { done: stepsDone, total: stepsTotal },
    current,
    finished: o.audience === "student" && total > 0 && done === total,
    skills,
    lastTouch: rows.reduce((t, r) => Math.max(t, r.lastTouch), 0),
  };
}

/** A student moduleView with no progress (for a module card before progress loads). */
export const emptyProgress = (projectId: string): LessonProgress => NO_PROGRESS(getLesson(projectId)?.taskCount ?? 0);

// ── display helpers ───────────────────────────────────────────────────────

/** "07" on cards and badges. */
export const pad2 = (n: number): string => String(n).padStart(2, "0");

/** "Classes 66-74": teacher meta row only (SPEC §3.2), never a child-facing count. */
export const classesLabel = (m: TrackModule): string | null =>
  m.classes ? `Classes ${m.classes[0]}-${m.classes[1]}` : null;

// ══ LEGACY: the teacher Modules home's view model ═════════════════════════
// ModulesHomePage (teacher catalogue, WP3-owned) still renders from these.
// WP3's teacher fixes move it to moduleCounts + moduleView and then delete
// everything below, including classesTotal/classesDone/shipped/unlockAfter
// (SPEC §10.3 WP2 row). Do not build new screens on them.

export type ProjectsMap = Record<string, ProjectStateLocal>;

/** @deprecated legacy row state; new code uses LessonState. */
export type LegacyLessonState = "done" | "inprogress" | "next" | "todo" | "coming";

/** @deprecated */
export type LegacyLessonView = ManifestLesson & {
  state: LegacyLessonState;
  current: boolean;
  taskCount: number | null;
  tasksDone: number;
  step: number | null;
  minutes: number | null;
  thumbnail: string | null;
  lastActivity: number;
};

/** @deprecated new code uses ModuleView (moduleView). */
export type LegacyModuleView = {
  manifest: ModuleManifest;
  lessons: LegacyLessonView[];
  open: number;
  done: number;
  total: number;
  stepsDone: number;
  stepsTotal: number;
  current: LegacyLessonView | null;
  lastActivity: number;
  pct: number;
};

const legacyLastTouch = (entry: ProjectStateLocal | undefined): number => {
  if (!entry) return 0;
  let t = Math.max(entry.startedAt ?? 0, entry.completedAt ?? 0);
  for (const timing of Object.values(entry.taskTimings ?? {})) {
    t = Math.max(t, timing.startedAt ?? 0, timing.completedAt ?? 0);
  }
  return t;
};

/** @deprecated the pre-WP2 module view (local store only, done-by-count). */
export function legacyModuleView(manifest: ModuleManifest, projects: ProjectsMap): LegacyModuleView {
  const views: LegacyLessonView[] = manifest.lessons.map((lesson) => {
    const exists = lesson.status === "open" && !!lesson.projectId;
    const record = lesson.projectId ? getLesson(lesson.projectId) : undefined;
    const entry = lesson.projectId ? projects[lesson.projectId] : undefined;
    const taskCount = record?.taskCount ?? null;
    const rawDone = entry?.completedTaskIds?.length ?? 0;
    const tasksDone = taskCount ? Math.min(rawDone, taskCount) : rawDone;
    const done = !!entry?.completedAt || (!!taskCount && tasksDone >= taskCount);
    const started = !!entry && (entry.startedAt > 0 || tasksDone > 0 || !!entry.currentTaskId);
    const state: LegacyLessonState = !exists ? "coming" : done ? "done" : started ? "inprogress" : "todo";
    return {
      ...lesson,
      state,
      current: false,
      taskCount,
      tasksDone,
      step: state === "inprogress" && taskCount ? Math.min(tasksDone + 1, taskCount) : null,
      minutes: record?.estimatedMinutes ?? null,
      thumbnail: record?.thumbnail ?? null,
      lastActivity: legacyLastTouch(entry),
    };
  });
  const next = views.find((v) => v.state === "todo");
  if (next) next.state = "next";
  const inProgress = views.filter((v) => v.state === "inprogress");
  const current =
    inProgress.length > 0 ? inProgress.reduce((a, b) => (b.lastActivity > a.lastActivity ? b : a)) : (next ?? null);
  if (current) current.current = true;
  const openLessons = views.filter((v) => v.state !== "coming");
  const done = openLessons.filter((v) => v.state === "done").length;
  return {
    manifest,
    lessons: views,
    open: openLessons.length,
    done,
    total: views.length,
    stepsDone: openLessons.reduce((s, v) => s + v.tasksDone, 0),
    stepsTotal: openLessons.reduce((s, v) => s + (v.taskCount ?? 0), 0),
    current,
    lastActivity: views.reduce((t, v) => Math.max(t, v.lastActivity), 0),
    pct: views.length ? done / views.length : 0,
  };
}

/** @deprecated */
export type ModuleState = "done" | "inprogress" | "next" | "todo" | "coming";

/** @deprecated */
export type TrackModuleView = TrackModule & {
  state: ModuleState;
  current: boolean;
  view: LegacyModuleView | null;
  classesTotal: number;
  classesDone: number;
  unlockAfter: number | null;
};

/** @deprecated */
export type TrackView = {
  track: Track;
  modules: TrackModuleView[];
  classesTotal: number;
  classesDone: number;
  shipped: number;
  current: TrackModuleView | null;
  lastActivity: number;
};

const spanOf = (m: TrackModule): number | null => (m.classes ? m.classes[1] - m.classes[0] + 1 : null);

/** @deprecated */
export function trackView(track: Track, manifests: Record<string, ModuleManifest>, projects: ProjectsMap): TrackView {
  const modules: TrackModuleView[] = track.modules.map((m, i) => {
    const manifest = m.moduleId ? manifests[m.moduleId] : undefined;
    const view = m.status === "open" && manifest ? legacyModuleView(manifest, projects) : null;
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

/** @deprecated */
export type HomeView = {
  tracks: TrackView[];
  featured: TrackModuleView | null;
  classesDone: number;
  classesTotal: number;
  shipped: number;
  modules: number;
};

/** @deprecated */
export function homeView(tracks: Track[], manifests: Record<string, ModuleManifest>, projects: ProjectsMap): HomeView {
  const views = tracks.map((t) => trackView(t, manifests, projects));
  const inProgress = views.flatMap((t) => t.modules).filter((m) => m.state === "inprogress");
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
