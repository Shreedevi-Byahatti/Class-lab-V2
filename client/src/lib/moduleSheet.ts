/**
 * The data the CodeAI Studio design sheet needs on the paid child's `/home`
 * and `/modules/:id` that `lib/modules.ts` does not already give (Suneet,
 * 2026-10-29: "match the design exactly, restore everything"; SYNC.md). Pure:
 * no glob, no store, no fetch, so `node --import tsx --test` runs it headless.
 * The browser binding (capstone lookup through the portfolio's `pieceOf`) is
 * `studentTrackViewFor` in `lib/moduleData.ts`.
 *
 * ADDITIVE ONLY. Nothing in `lib/modules.ts` changes meaning: `studentScope()`
 * still lists only modules with an open lesson, `moduleCounts()` is still the
 * lesson denominator. The track's placeholder modules ("Directing AI", ...)
 * live only in the track view below, never in `studentScope().modules`.
 *
 * Sources and definitions (each one documented where it is computed):
 *   minutes        the lesson JSON's `estimatedMinutes`, via the catalog;
 *   class numbers  `data/tracks/*.json` `classes` ranges (1 class = 1 lesson);
 *   Ships lines    `data/tracks/*.json` `ships`, verbatim;
 *   stars          the mastery stars a won step records (`starsByTask`, written
 *                  by the store's `recordTaskStars` from AppLabPanel's
 *                  `masteryStars` through `onWin(stars)`), shown on the
 *                  sheet's 5-star scale, see `lessonStars`;
 *   module states  the track overlay, including modules not in the catalog;
 *   products       a module's capstone slot (`finalLessonOf`) that is ready
 *                  and done, see `studentTrackView`;
 *   Module Quiz    NO source exists (no manifest row, no lesson file, no quiz
 *                  lesson in the catalog; the "Quick check" beats live inside
 *                  lessons). The sheet's row is `DEMO_QUIZ_ROW`, flagged
 *                  `demo: true`, and is never counted.
 */
import { getCurriculum, getLesson, getModule, getModules } from "./catalog";
import {
  moduleCounts,
  pad2,
  type FinalLesson,
  type LessonProgress,
  type ModuleView,
  type StudentScope,
} from "./modules";
import { pickCurrent } from "./studentProgress";
import { LESSON_STAR_SCALE, lessonStars, type StarsByTask } from "./lessonStars";
import { trackOfCurriculum, trackOfModule } from "../data/tracks";
import type { Track, TrackModule } from "../data/tracks/schema";

export {
  LESSON_STAR_SCALE,
  MASTERY_STAR_MAX,
  bestStars,
  lessonStars,
  readStarsByTask,
  type StarsByTask,
} from "./lessonStars";

// ── minutes ───────────────────────────────────────────────────────────────

/** The lesson JSON's `estimatedMinutes` (through the catalog), or null when
 *  the lesson is unknown or has none. Every paid lesson says 45 today. */
export function lessonMinutes(projectId: string): number | null {
  const m = getLesson(projectId)?.estimatedMinutes;
  return typeof m === "number" && Number.isFinite(m) && m > 0 ? m : null;
}

export type ModuleMinutes = {
  /** Sum of `estimatedMinutes` over the module's published lessons. */
  total: number;
  /** Published lessons that have a minutes value (the ones in `total`). */
  counted: number;
  /** Published lessons with no minutes value (not in `total`). */
  missing: string[];
};

/** The module's minutes over the SAME lessons `moduleCounts` counts
 *  (published only). Placeholder rows and the demo quiz row never count. */
export function moduleMinutes(moduleId: string): ModuleMinutes {
  const { published } = moduleCounts(moduleId, () => false);
  let total = 0;
  let counted = 0;
  const missing: string[] = [];
  for (const id of published) {
    const m = lessonMinutes(id);
    if (m == null) missing.push(id);
    else {
      total += m;
      counted += 1;
    }
  }
  return { total, counted, missing };
}

/** "45 mins", "1 min"; `approx` adds the sheet's "~" ("~405 mins"). null in, null out. */
export function minutesLabel(mins: number | null | undefined, o: { approx?: boolean } = {}): string | null {
  if (mins == null || !Number.isFinite(mins) || mins <= 0) return null;
  const n = Math.round(mins);
  return `${o.approx ? "~" : ""}${n} ${n === 1 ? "min" : "mins"}`;
}

// ── classes ───────────────────────────────────────────────────────────────

export type ClassRange = readonly [number, number];

/** How many classes a range spans (66-74 is 9). */
export const classSpan = (r: ClassRange): number => r[1] - r[0] + 1;

/** The track overlay entry of a catalog module, if any track lists it. */
export const overlayOf = (moduleId: string): TrackModule | undefined =>
  trackOfModule(moduleId)?.modules.find((m) => m.moduleId === moduleId);

/** The programme module number from the overlay ("MODULE 7"), or null. */
export const trackModuleNumber = (moduleId: string): number | null => overlayOf(moduleId)?.n ?? null;

/** The module's class range from the overlay ("Classes 66-74"), or null
 *  (coding-fundamentals has none: no source gives its classes). */
export const moduleClassRange = (moduleId: string): ClassRange | null => overlayOf(moduleId)?.classes ?? null;

/** The class number of manifest row `n` (1-based): `classes[0] + n - 1`, or
 *  null when the module has no range or the row falls past it. how-ai-works
 *  has 10 manifest rows but spans classes 66-74 (9): its row 10 (the
 *  placeholder capstone slot) has no class number until the overlay says so. */
export function lessonClassNumber(moduleId: string, n: number): number | null {
  const r = moduleClassRange(moduleId);
  if (!r || !Number.isInteger(n) || n < 1) return null;
  const c = r[0] + n - 1;
  return c <= r[1] ? c : null;
}

/** "Class 68". */
export const classLabel = (c: number | null | undefined): string | null => (c == null ? null : `Class ${c}`);

/** "Classes 66-74" (child-facing too, now; the teacher-only `classesLabel` in
 *  lib/modules.ts takes a TrackModule and is unchanged). */
export const classRangeLabel = (r: ClassRange | null | undefined): string | null =>
  r ? `Classes ${r[0]}-${r[1]}` : null;

// ── stars ─────────────────────────────────────────────────────────────────
// The star primitives (scale, best-run rule, lessonStars) live in
// ./lessonStars so the store can import them without the catalog.

/** "★ 11 of 40 stars": earned = sum of `lessonStars` over the module's
 *  published lessons; of = 5 x published lessons (the demo quiz row is not
 *  one). `starsOf(projectId)` is the lesson's 0..5 value. */
export function moduleStars(moduleId: string, starsOf: (projectId: string) => number): { earned: number; of: number } {
  const { published } = moduleCounts(moduleId, () => false);
  return {
    earned: published.reduce((t, id) => t + Math.max(0, Math.min(LESSON_STAR_SCALE, starsOf(id))), 0),
    of: LESSON_STAR_SCALE * published.length,
  };
}

// ── the Module Quiz row (DEMO) ────────────────────────────────────────────

/** The sheet's "Module Quiz" row. DEMO: no module quiz exists anywhere (no
 *  manifest row, no lesson file, no catalog lesson); each lesson's quiz is a
 *  "Quick check" beat inside it. Render it with a visible "demo" tag, never
 *  link it, and never count it in lessons, minutes, stars or classes. Copy and
 *  minutes are the sheet's (sheet-text.txt, frame 02 row 8). */
export const DEMO_QUIZ_ROW = {
  demo: true,
  title: "Module Quiz",
  concept: "Review",
  summary: "Check what you learned and earn your badge.",
  minutes: 10,
} as const;

// ── skills ────────────────────────────────────────────────────────────────

export type SkillCheck = {
  text: string;
  /** Manifest row n where the skill is tried. */
  lesson: number;
  /** Ticked: the skill's lesson is done (moduleView's `tried`). */
  done: boolean;
  /** The skill's lesson is locked or coming. */
  dim: boolean;
};

/** "Skills you'll build" with ticks: a skill is ticked when its lesson is done. */
export const skillChecklist = (view: ModuleView): SkillCheck[] =>
  view.skills.map((s) => ({ text: s.text, lesson: s.lesson, done: s.tried, dim: s.dim }));

// ── one module page (frame 02) ────────────────────────────────────────────

export type LessonRowExtras = {
  /** Manifest row n (matches `view.lessons[i].n`). */
  n: number;
  minutes: number | null;
  /** "12 mins". */
  minutesLabel: string | null;
  classNumber: number | null;
  /** "Class 68". */
  classLabel: string | null;
  /** 0..5 (lessonStars). Always 0 for a teacher view and for undone rows. */
  stars: number;
};

/** The track entry after this module (the rail's "Next module" card). */
export type NextModule = {
  n: number | null;
  title: string;
  moduleId: string | null;
  /** In the catalog (has a module page); false for overlay placeholders. */
  inCatalog: boolean;
  /** Published lessons, or the class span for a placeholder, else 0. */
  lessons: number;
  gradeBand: string | null;
  classes: ClassRange | null;
  ships: string | null;
  art: string | null;
};

export type ModuleSheet = {
  moduleId: string;
  /** Overlay module number ("MODULE 7"), null when no track lists it. */
  number: number | null;
  classes: ClassRange | null;
  /** "Classes 66-74". */
  classesLabel: string | null;
  /** = view.counts.total ("8 lessons"); the demo quiz row is not counted. */
  lessonCount: number;
  minutes: ModuleMinutes;
  /** "~405 mins" (approx), null when no lesson has minutes. */
  minutesLabel: string | null;
  /** Catalog grade band ("1-2"). */
  gradeBand: string | null;
  /** "Grade 1-2" (the sheet's meta-row wording). */
  gradeLabel: string | null;
  ships: string | null;
  /** Overlay key art, or null when it is missing or is the same picture as a
   *  lesson row's thumbnail (the hero must never repeat a row: see `sameArt`). */
  art: string | null;
  /** Overlay `story`: the hero's story sentence, or null (the page then falls
   *  back to the manifest subtitle). Added 2026-10-30, additive. */
  story: string | null;
  /** Same order as view.lessons. */
  rows: LessonRowExtras[];
  /** "★ 11 of 40 stars" (student); teacher: earned 0. */
  stars: { earned: number; of: number };
  skills: SkillCheck[];
  /** Published lessons not done yet ("5 more lessons"). Teacher: = lessonCount. */
  remaining: number;
  next: NextModule | null;
  /** The sheet's Module Quiz row, DEMO (see DEMO_QUIZ_ROW). */
  quiz: typeof DEMO_QUIZ_ROW;
};

function trackEntryCard(t: TrackModule, track: Track | undefined): NextModule {
  const inCatalog = t.status === "open" && !!t.moduleId && !!getModule(t.moduleId);
  const lessons = inCatalog
    ? moduleCounts(t.moduleId as string, () => false).total
    : t.classes
      ? classSpan(t.classes)
      : 0;
  return {
    n: t.n,
    title: (inCatalog ? getModule(t.moduleId as string)?.title : undefined) ?? t.title,
    moduleId: inCatalog ? (t.moduleId as string) : null,
    inCatalog,
    lessons,
    gradeBand: (inCatalog ? getModule(t.moduleId as string)?.gradeBand : undefined) ?? track?.gradeBand ?? null,
    classes: t.classes ?? null,
    ships: t.ships ?? null,
    art: t.art ?? null,
  };
}

/** The track entry after `moduleId` in its track, or null (last, or no track). */
export function nextTrackModule(moduleId: string): NextModule | null {
  const track = trackOfModule(moduleId);
  if (!track) return null;
  const k = track.modules.findIndex((m) => m.moduleId === moduleId);
  const next = k >= 0 ? track.modules[k + 1] : undefined;
  return next ? trackEntryCard(next, track) : null;
}

/** Two art paths name the same picture: equal once the extension and a
 *  "-tile" suffix are dropped ("/tiny/l1/hook.webp" = "/tiny/l1/hook-tile.webp"). */
export function sameArt(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const key = (p: string) => p.replace(/\.(webp|jpe?g|png)$/i, "").replace(/-tile$/, "");
  return key(a) === key(b);
}

/** Everything frame 02 shows that `moduleView` does not: per-row minutes,
 *  class numbers and stars; the hero's number, classes, "~N mins" and grade;
 *  the rail's star total, ticked skills and next module; the demo quiz row.
 *  `starsOf(projectId)` is the lesson's local `starsByTask` (useStudentProgress
 *  `starsByTask`); omitted, every done lesson reads by the no-record rule. */
export function moduleSheet(view: ModuleView, o: { starsOf?: (projectId: string) => StarsByTask } = {}): ModuleSheet {
  const id = view.moduleId;
  const overlay = overlayOf(id);
  const classes = overlay?.classes ?? null;
  const minutes = moduleMinutes(id);
  const student = view.audience === "student";
  const rows: LessonRowExtras[] = view.lessons.map((r) => {
    const minutes = r.projectId ? lessonMinutes(r.projectId) : null;
    const classNumber = lessonClassNumber(id, r.n);
    const stars =
      student && r.state === "done" && r.projectId
        ? lessonStars({ done: true, taskCount: r.taskCount ?? 0 }, o.starsOf?.(r.projectId))
        : 0;
    return {
      n: r.n,
      minutes,
      minutesLabel: minutesLabel(minutes),
      classNumber,
      classLabel: classLabel(classNumber),
      stars,
    };
  });
  const starsById = new Map<string, number>();
  view.lessons.forEach((r, i) => {
    if (r.projectId) starsById.set(r.projectId, rows[i].stars);
  });
  const band = getModule(id)?.gradeBand ?? null;
  return {
    moduleId: id,
    number: overlay?.n ?? null,
    classes,
    classesLabel: classRangeLabel(classes),
    lessonCount: view.counts.total,
    minutes,
    minutesLabel: minutesLabel(minutes.total, { approx: true }),
    gradeBand: band,
    gradeLabel: band ? `Grade ${band}` : null,
    ships: overlay?.ships ?? null,
    art: overlay?.art && !view.lessons.some((l) => sameArt(l.thumbnail, overlay.art)) ? overlay.art : null,
    story: overlay?.story ?? null,
    rows,
    stars: moduleStars(id, (pid) => starsById.get(pid) ?? 0),
    skills: skillChecklist(view),
    remaining: Math.max(0, view.counts.total - view.counts.done),
    next: nextTrackModule(id),
    quiz: DEMO_QUIZ_ROW,
  };
}

// ── the whole track (frame 01) ────────────────────────────────────────────

/** A track card's one state (sheet "STATES" table):
 *  current    "You are here": the module holding the child's current lesson;
 *  up-next    "Up next": the first module after the current one (track order)
 *             that is not finished; with no current module, the first one not
 *             finished. Exactly one, possibly a placeholder;
 *  shipped    "Shipped": its capstone slot is ready and done;
 *  done       every published lesson done, no shipped capstone (the final is
 *             still coming, or not done);
 *  available  not current or up next, with a lesson the teacher opened and the
 *             child has not finished (the sheet's "Not started" family);
 *  locked     everything else, including every placeholder after the up-next
 *             one. Says "Unlocks after Module {previous n}". */
export type TrackCardState = "current" | "up-next" | "shipped" | "done" | "available" | "locked";

/** The card's one action (sheet "STATES" table): current Continue/Start,
 *  up-next Start (something open) or Preview (nothing open yet), shipped and
 *  done Open, available Continue/Start, locked none. */
export type TrackCardAction = "continue" | "start" | "preview" | "open" | null;

export type TrackCard = {
  /** Stable React key: the module id, or "placeholder-{n}". */
  key: string;
  /** Overlay module number; null for a catalog module no overlay lists. */
  n: number | null;
  /** "07". */
  numberLabel: string | null;
  title: string;
  moduleId: string | null;
  /** A catalog module (has a page); false for overlay placeholders. */
  inCatalog: boolean;
  classes: ClassRange | null;
  /** "Classes 66-74". */
  classesLabel: string | null;
  /** Overlay `ships`, verbatim. */
  ships: string | null;
  art: string | null;
  state: TrackCardState;
  action: TrackCardAction;
  /** done = published lessons done; total = published lessons ("3/9"), or the
   *  class span for a placeholder ("0/8"), else 0. */
  lessons: { done: number; total: number };
  /** Some published lesson is open and not done. */
  hasOpen: boolean;
  /** Some published lesson is started or done. */
  started: boolean;
  /** Every published lesson done (total > 0). */
  finished: boolean;
  /** The lesson Continue/Start points at (pickCurrent within the module). */
  currentLessonId: string | null;
  /** The capstone slot (finalOf), null without a finalOf or a slot. */
  final: FinalLesson | null;
  shipped: boolean;
  /** The previous track entry's n (null for the first). */
  unlockAfter: number | null;
  /** "Unlocks after Module 8", locked cards only. */
  unlockLabel: string | null;
  /** `/modules/:id` for a catalog module, else null. */
  href: string | null;
  lastTouch: number;
};

export type StudentTrackView = {
  track: Track | null;
  curriculumId: string | null;
  /** Track order: the overlay's entries, then any catalog module of the
   *  curriculum that no overlay lists (n null). */
  modules: TrackCard[];
  current: TrackCard | null;
  upNext: TrackCard | null;
  /** "3 of 35 classes": done = lessons done in the track's catalog modules
   *  (1 class = 1 lesson); total = each card's class span, or its lesson total
   *  when it has no range. */
  classes: { done: number; total: number };
  /** "classes" when every card has a class range, else "lessons" (Grades 1-2:
   *  coding-fundamentals has no range). */
  unit: "classes" | "lessons";
  /** "classes 66-100" (track header), when every card has a range. */
  classRange: ClassRange | null;
  /** "0 of 4 products shipped": shipped = cards whose capstone slot is ready
   *  and done (`shipped`, whatever the card's state); total = every track card
   *  (each module ends in one capstone product, placeholders too). */
  products: { shipped: number; total: number };
  /** "In progress · 1" chip: catalog modules started and not finished. */
  inProgress: number;
};

export type TrackViewOptions = {
  /** The module's capstone slot (moduleData `finalLessonOf`). Omitted: no
   *  module is ever "shipped". */
  finalOf?: (moduleId: string) => FinalLesson | null;
  /** The current module: pass `homeCta(...).moduleId` so the band and the grid
   *  agree, or null when the band has no Continue/Start (nothing current).
   *  A module id that is not a catalog module of this track with a lesson to
   *  go to, or omitted: pickCurrent over the track's published lessons. */
  currentModuleId?: string | null;
};

const EMPTY_VIEW = (curriculumId: string | null): StudentTrackView => ({
  track: null,
  curriculumId,
  modules: [],
  current: null,
  upNext: null,
  classes: { done: 0, total: 0 },
  unit: "lessons",
  classRange: null,
  products: { shipped: 0, total: 0 },
  inProgress: 0,
});

/** The full ordered track for frame 01's grid, header counters and chips.
 *  NOT `trackView` (that name is the teacher home's deprecated view model in
 *  lib/modules.ts, kept unchanged). */
export function studentTrackView(
  curriculumId: string | null,
  scope: Pick<StudentScope, "isOpen">,
  progress: (projectId: string) => LessonProgress,
  o: TrackViewOptions = {},
): StudentTrackView {
  if (!curriculumId) return EMPTY_VIEW(null);
  const track = trackOfCurriculum(curriculumId) ?? null;
  const listed = new Set((track?.modules ?? []).map((m) => m.moduleId).filter(Boolean));
  const catalogIds = getCurriculum(curriculumId)?.moduleIds ?? getModules(curriculumId).map((m) => m.id);
  // The overlay's entries, then the curriculum's catalog modules no overlay
  // lists (no module number, never a placeholder).
  const entries: { t: TrackModule; listed: boolean }[] = [
    ...(track?.modules ?? []).map((t) => ({ t, listed: true })),
    ...catalogIds
      .filter((id) => !listed.has(id) && getModule(id))
      .map((id) => ({ t: { n: 0, moduleId: id, title: getModule(id)?.title ?? id, status: "open" } as TrackModule, listed: false })),
  ];
  if (entries.length === 0) return EMPTY_VIEW(curriculumId);

  type Draft = TrackCard & { published: string[] };
  const drafts: Draft[] = entries.map(({ t, listed: isListed }, i) => {
    const inCatalog = t.status === "open" && !!t.moduleId && !!getModule(t.moduleId);
    const moduleId = inCatalog ? (t.moduleId as string) : null;
    const n = isListed ? t.n : null;
    const published = moduleId ? moduleCounts(moduleId, () => false).published : [];
    let done = 0;
    let started = false;
    let hasOpen = false;
    let lastTouch = 0;
    for (const id of published) {
      const p = progress(id);
      if (p.done) done += 1;
      if (p.done || p.started) started = true;
      if (!p.done && scope.isOpen(id)) hasOpen = true;
      lastTouch = Math.max(lastTouch, p.lastTouch);
    }
    const total = moduleId ? published.length : t.classes ? classSpan(t.classes) : 0;
    const final = moduleId && o.finalOf ? o.finalOf(moduleId) : null;
    const shipped = !!final && final.status === "ready" && progress(final.projectId).done;
    const prev = i > 0 ? entries[i - 1] : undefined;
    const unlockAfter = prev?.listed ? prev.t.n : null;
    return {
      key: moduleId ?? t.moduleId ?? `placeholder-${t.n}`,
      n,
      numberLabel: n == null ? null : pad2(n),
      title: (moduleId ? getModule(moduleId)?.title : undefined) ?? t.title,
      moduleId,
      inCatalog,
      classes: t.classes ?? null,
      classesLabel: classRangeLabel(t.classes ?? null),
      ships: t.ships ?? null,
      art: t.art ?? null,
      state: "locked",
      action: null,
      lessons: { done, total },
      hasOpen,
      started,
      finished: total > 0 && moduleId !== null && done === total,
      currentLessonId: moduleId ? pickCurrent(published, progress, scope.isOpen) : null,
      final,
      shipped,
      unlockAfter,
      unlockLabel: null,
      href: moduleId ? `/modules/${moduleId}` : null,
      lastTouch,
      published,
    };
  });

  // The current module: the caller's (the band's) when it is a catalog module
  // of this track with somewhere to go; else pickCurrent over the whole track.
  // null: the caller says there is no current module (the band is "Done for now").
  let currentIdx = -1;
  if (o.currentModuleId) {
    currentIdx = drafts.findIndex((d) => d.moduleId === o.currentModuleId && d.currentLessonId !== null);
  }
  if (currentIdx < 0 && o.currentModuleId !== null) {
    const all = drafts.flatMap((d) => d.published);
    const pick = pickCurrent(all, progress, scope.isOpen);
    currentIdx = pick ? drafts.findIndex((d) => d.published.includes(pick)) : -1;
  }
  const closed = (d: Draft) => d.shipped || d.finished;
  let nextIdx = -1;
  for (let i = currentIdx + 1; i < drafts.length; i++) {
    if (!closed(drafts[i])) {
      nextIdx = i;
      break;
    }
  }

  const cards: TrackCard[] = drafts.map((d, i) => {
    const { published: _published, ...card } = d;
    let state: TrackCardState;
    if (i === currentIdx) state = "current";
    else if (d.shipped) state = "shipped";
    else if (d.finished) state = "done";
    else if (i === nextIdx) state = "up-next";
    else if (d.hasOpen) state = "available";
    else state = "locked";
    const resume = d.currentLessonId ? progress(d.currentLessonId) : null;
    const go: TrackCardAction = resume?.started ? "continue" : "start";
    const action: TrackCardAction =
      state === "current" || state === "available"
        ? go
        : state === "up-next"
          ? d.hasOpen
            ? go
            : "preview"
          : state === "shipped" || state === "done"
            ? "open"
            : null;
    return {
      ...card,
      state,
      action,
      unlockLabel: state === "locked" && d.unlockAfter != null ? `Unlocks after Module ${d.unlockAfter}` : null,
    };
  });

  const everyRange = cards.every((c) => c.classes);
  const firsts = cards.map((c) => c.classes?.[0] ?? Infinity);
  const lasts = cards.map((c) => c.classes?.[1] ?? -Infinity);
  return {
    track,
    curriculumId,
    modules: cards,
    current: currentIdx >= 0 ? cards[currentIdx] : null,
    upNext: nextIdx >= 0 ? cards[nextIdx] : null,
    classes: {
      done: cards.reduce((t, c) => t + c.lessons.done, 0),
      total: cards.reduce((t, c) => t + (c.classes ? classSpan(c.classes) : c.lessons.total), 0),
    },
    unit: everyRange ? "classes" : "lessons",
    classRange: everyRange ? [Math.min(...firsts), Math.max(...lasts)] : null,
    products: { shipped: cards.filter((c) => c.shipped).length, total: cards.length },
    inProgress: cards.filter((c) => c.inCatalog && c.started && !c.finished).length,
  };
}
