import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import {
  canonicalId,
  getCourse,
  getCourses,
  getCurricula,
  getModules,
  getLesson,
  getConcept,
  conceptsOf,
  isStudentVisible,
  type Curriculum,
  type Lesson,
} from "@/lib/catalog";
import { getConcept as getConceptDetail, type Concept } from "@/lib/concepts";
import {
  isStudentSession,
  getStudentInfo,
  getStudentToken,
  setStudentSession,
  type StudentInfo,
} from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import {
  apiPlayHello,
  apiPlayProgressAll,
  apiWhoami,
  type PlayProgress,
  type PlayProgressSummary,
} from "@/lib/api";
import { gradeLabel, GRADE_OPTIONS, gradeToBand } from "@/lib/grade";
// The approved Projects mock (client/public/projects-design.html, dark v4)
// transplanted + scoped under `.pd-root`. All markup below reuses the mock's
// exact class names so the design renders byte-for-byte, driven by REAL
// catalog data + the real session/progress wiring.
import "./projectsDesign.css";

type Status = "new" | "in-progress" | "done";

/** Catalog lesson titles may already carry a "Lesson N ·" prefix (e.g.
 *  "Lesson 1 · Tiny's Signal") — strip it before composing our own numbered
 *  label, so nothing ever reads "Lesson 1 · Lesson 1 · …". */
const bareTitle = (title: string): string => title.replace(/^lesson\s*\d+\s*[·:.\-–—]\s*/i, "");
type ProjectsMap = ReturnType<typeof useStore.getState>["projects"];
type ProjectState = ProjectsMap[string] | undefined;
/** Module-card / detail-list state vocabulary (the mock's status strings). */
type GroupState = "done" | "prog" | "new";
/** Per-lesson row state in the module detail path (the mock's lessonRow). */
type RowKind = "done" | "prog" | "next" | "todo" | "locked";

/** A paid module + its student-visible lessons in authored (lessonIds) order,
 *  tagged with the curriculum's grade band (drives the card's grade chip). */
type ModuleGroup = { id: string; title: string; course: string; gradeBand: string; lessons: Lesson[] };
/** A demo (quick-project) lesson + the demo curriculum it belongs to. */
type QuickEntry = { lesson: Lesson; gradeBand: string; course: string };

/* ------------------------------------------------------------------ *
 *  COMING SOON teasers — editable config. Months are honest per the
 *  roadmap (coding paid batches land ~October, math ~December). They
 *  share the "Your worlds" shelf, render AFTER real modules, respect
 *  the Course/Grade filters, and are never playable.
 * ------------------------------------------------------------------ */
type ComingSoonWorld = {
  id: string;
  title: string;
  gradeBand: string;
  eta: string;
  course: string;
  glyph: string;
  hook: string;
};
const COMING_SOON: ComingSoonWorld[] = [
  {
    id: "make-a-game",
    title: "Make a Game",
    gradeBand: "2-3",
    eta: "October",
    course: "coding",
    glyph: "🕹️",
    hook: "Build your own tap-and-dodge game and share it with your class.",
  },
  {
    id: "create-with-ai",
    title: "Create with AI",
    gradeBand: "2-3",
    eta: "October",
    course: "coding",
    glyph: "🎨",
    hook: "Say it and watch the AI draw it — characters, scenes and art of your own.",
  },
  {
    id: "story-studio",
    title: "Story Studio",
    gradeBand: "1-6",
    eta: "December",
    course: "math",
    glyph: "📖",
    hook: "Direct the AI to paint, animate and voice a storybook that's all yours.",
  },
];

/* ------------------------------------------------------------------ *
 *  Cover art. Lessons carry at most one thumbnail; whenever art is
 *  missing (or 404s mid-load) a DESIGNED cover shows instead — a
 *  course-tinted gradient + a soft concept glyph + a subtle title
 *  lockup. Never a bare gradient, never a broken/blank image.
 * ------------------------------------------------------------------ */
/** Course glyph used when a lesson has no concept icon to borrow
 *  (teasers override per-entry via their config `glyph`). */
const COURSE_GLYPH: Record<string, string> = { coding: "🤖", math: "🧮" };

const courseOfLesson = (lesson?: Lesson): string | undefined => lesson?.memberships[0]?.course;

function conceptTitles(lesson?: Lesson): string[] {
  if (!lesson) return [];
  return conceptsOf(lesson.id)
    .map((id) => getConcept(id)?.title)
    .filter((t): t is string => Boolean(t));
}
function distinctConcepts(lessons: Lesson[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const l of lessons) {
    for (const t of conceptTitles(l)) {
      if (!seen.has(t)) {
        seen.add(t);
        out.push(t);
      }
    }
  }
  return out;
}
/** First concept icon the registry provides for this lesson (`conceptsOf`
 *  is sorted by the catalog generator, so the pick is stable). */
function conceptGlyph(lesson?: Lesson): string | undefined {
  if (!lesson) return undefined;
  for (const cid of conceptsOf(lesson.id)) {
    const icon = getConceptDetail(cid)?.icon;
    if (icon) return icon;
  }
  return undefined;
}

/** The mock's img() helper: covers hide themselves on load error so the
 *  designed fallback layer underneath shows instead of a broken image. */
function ArtImg({ src, alt }: { src?: string | null; alt?: string }) {
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt ?? ""}
      loading="lazy"
      onError={(e) => {
        (e.currentTarget as HTMLImageElement).style.display = "none";
      }}
    />
  );
}

/** Designed cover: the fallback layer always paints UNDER the (optional)
 *  real thumbnail, so a missing file or a mid-load 404 degrades to design.
 *  Used by module banners, quick-project cards, detail thumbs, the demo
 *  stage/banner, the continue/start heroes and the teaser cards. */
function CoverArt({
  lesson,
  course,
  title,
  size,
  glyph,
}: {
  lesson?: Lesson;
  course?: string; // tints the fallback; defaults to the lesson's own course
  title?: string; // lockup override (module/teaser name); defaults to lesson title
  size?: "sm" | "lg"; // sm = tiny path thumbs (glyph only) · lg = stage/hero
  glyph?: string; // override (teasers); defaults to concept icon → course glyph
}) {
  const fam = (course ?? courseOfLesson(lesson)) === "math" ? "math" : "coding";
  const g = glyph ?? conceptGlyph(lesson) ?? COURSE_GLYPH[fam];
  const lockup = title ?? lesson?.title;
  return (
    <>
      <div className={`pdcover ${fam}${size ? ` ${size}` : ""}`} aria-hidden>
        <span className="g">{g}</span>
        {size !== "sm" && lockup ? <span className="t">{lockup}</span> : null}
      </div>
      <ArtImg src={lesson?.thumbnail} alt={lockup} />
    </>
  );
}

/** "1-2" → "Grade 1-2", "K-2" → "Grade K-2" (the mock's gradeLabel strings). */
function bandLabel(band: string): string {
  return `Grade ${band}`;
}
/** Does a numeric grade fall inside a curriculum gradeBand ("K-2", "3-5", "3")? */
function bandIncludesGrade(band: string, grade: number): boolean {
  const parts = band.split("-").map((p) => p.trim());
  const parse = (s: string) => (s.toUpperCase() === "K" ? 0 : Number(s));
  const lo = parse(parts[0]);
  const hi = parts.length > 1 ? parse(parts[parts.length - 1]) : lo;
  if (Number.isNaN(lo) || Number.isNaN(hi)) return false;
  return grade >= lo && grade <= hi;
}

/** A curriculum's modules → their student-visible lessons in authored order,
 *  dropping empty modules. Draft (non-published) lessons never list. */
function moduleGroupsFor(curriculum: Curriculum): ModuleGroup[] {
  return getModules(curriculum.id)
    .map((module) => ({
      id: module.id,
      title: module.title,
      course: module.course,
      gradeBand: module.gradeBand,
      lessons: module.lessonIds
        .map((id) => getLesson(id))
        .filter((l): l is Lesson => Boolean(l))
        .filter((l) => isStudentVisible(l.id)),
    }))
    .filter((g) => g.lessons.length > 0);
}

/** Every student-visible lesson across the DEMO curricula (the quick projects),
 *  deduped, tagged with the demo curriculum's band + course. */
function quickEntries(): QuickEntry[] {
  const seen = new Set<string>();
  const out: QuickEntry[] = [];
  for (const cur of getCurricula()) {
    if (cur.audience !== "demo") continue;
    for (const mod of getModules(cur.id)) {
      for (const id of mod.lessonIds) {
        const lesson = getLesson(id);
        if (!lesson || !isStudentVisible(lesson.id) || seen.has(lesson.id)) continue;
        seen.add(lesson.id);
        out.push({ lesson, gradeBand: cur.gradeBand, course: cur.course });
      }
    }
  }
  return out;
}

function groupState(group: ModuleGroup, statusOf: (id: string) => Status): GroupState {
  const total = group.lessons.length;
  const done = group.lessons.filter((l) => statusOf(l.id) === "done").length;
  if (total > 0 && done === total) return "done";
  if (group.lessons.some((l) => statusOf(l.id) !== "new")) return "prog";
  return "new";
}

/** First (course, grade) combo whose paid curriculum really has modules — the
 *  escape hatch offered when a teacher's filter combo has nothing at all. */
function suggestCombo(): { course: string; courseTitle: string; grade: number } | undefined {
  for (const cur of getCurricula().filter((c) => c.audience === "paid")) {
    if (moduleGroupsFor(cur).length === 0) continue;
    const lo = cur.gradeBand.split("-")[0].trim().toUpperCase();
    const grade = lo === "K" ? 0 : Number(lo);
    if (Number.isNaN(grade)) continue;
    return { course: cur.course, courseTitle: getCourse(cur.course)?.title ?? cur.course, grade };
  }
  return undefined;
}

export function LandingPage() {
  const projects = useStore((s) => s.projects);

  // Reactive student session: a mid-class unlock (teacher unlocks a lesson while
  // the kid's tab is open) only reaches the client via /hello, which is
  // otherwise called once at link-open. Re-hello on landing so a reload / re-nav
  // to the grid refreshes the persisted `unlocked[]` + `type`. On failure we
  // keep the last-known session (already seeded into state), no flicker/lockout.
  const [student, setStudent] = useState<StudentInfo | null>(() =>
    isStudentSession() ? getStudentInfo() : null,
  );
  // The server's progress row for the active project (returned by /hello and
  // previously discarded). Powers the U2 resume state on a fresh device, where
  // the local zustand store knows nothing yet.
  const [helloProgress, setHelloProgress] = useState<PlayProgress>(null);
  useEffect(() => {
    const token = getStudentToken();
    if (!token) return;
    apiPlayHello(token)
      .then((r) => {
        setHelloProgress(r.progress ?? null);
        const info: StudentInfo = {
          id: r.student.id,
          name: r.student.name,
          classId: r.classId,
          grade: r.grade,
          projectId: r.projectId,
          roomName: r.roomName,
          teacher: r.teacher,
          members: r.members,
          type: r.studentType,
          unlocked: r.unlocked,
        };
        setStudentSession(token, info);
        setStudent(info);
      })
      .catch(() => {
        /* offline / transient, keep the last-known session */
      });
  }, []);

  // Three viewer modes, driven off the session:
  //   demo    — a demo student (type !== "paid"): ONE linked project, always open
  //   paid    — a paid classroom student: their grade's curriculum, with locks
  //   teacher — no student session (teacher/admin): the full catalog, no gate
  const mode: "demo" | "paid" | "teacher" =
    student == null ? "teacher" : student.type === "paid" ? "paid" : "demo";

  // Teacher catalog filters — one-tap segmented chips (no selects). Both
  // default to All; they filter the catalog in place — same cards, same CTAs
  // as a student.
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [gradeFilter, setGradeFilter] = useState<string>("all");

  // Teacher identity for the greeting (whoami is auth'd; fails silently —
  // "teacher" is the fallback greeting, never an error state).
  const [teacherName, setTeacherName] = useState<string | null>(null);
  useEffect(() => {
    if (mode !== "teacher") return;
    let alive = true;
    apiWhoami()
      .then((r) => {
        if (alive && r.allowed && r.me.displayName) setTeacherName(r.me.displayName);
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [mode]);
  const teacherFirst = teacherName?.trim().split(/\s+/)[0] ?? null;
  const filterGrade = gradeFilter === "all" ? null : Number(gradeFilter);

  // Catalog ↔ module-detail view (component state only — no router changes).
  const [openModuleId, setOpenModuleId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [openModuleId]);

  // P7-lite: every server progress row for this student (summaries, no blobs)
  // — a classroom is shared iPads, so local-only state reads "new" on the next
  // device. Fetched once for signed-in students; merged below with the local
  // zustand store (local wins ties — it's fresher mid-session).
  const [serverAll, setServerAll] = useState<Map<string, PlayProgressSummary> | null>(null);
  useEffect(() => {
    if (mode === "teacher") return;
    let alive = true;
    apiPlayProgressAll()
      .then((r) => {
        if (!alive) return;
        const m = new Map<string, PlayProgressSummary>();
        for (const row of r.progress) m.set(canonicalId(row.project_id), row);
        setServerAll(m);
      })
      .catch(() => {
        /* offline/older server — local-only behavior, exactly as before */
      });
    return () => {
      alive = false;
    };
  }, [mode]);
  const serverRow = (id: string) => serverAll?.get(canonicalId(id));

  // Per-lesson progress → status: LOCAL store ∪ SERVER summaries.
  const hasProgress = (id: string) => {
    const st = projects[id];
    if (st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0)) return true;
    const sv = serverRow(id);
    return Boolean(
      sv && ((sv.completed_task_ids?.length ?? 0) > 0 || sv.current_task_id != null || sv.total_elapsed_ms > 0),
    );
  };
  const statusOf = (id: string): Status =>
    projects[id]?.completedAt || serverRow(id)?.completed_at
      ? "done"
      : hasProgress(id)
        ? "in-progress"
        : "new";

  // Demo mode: the single project the room's play-link points to.
  const demoLesson = mode === "demo" && student ? getLesson(student.projectId) : undefined;

  // U2 resume state: a returning demo kid must be greeted mid-adventure even on
  // a DIFFERENT device — so merge LOCAL progress (zustand) with the SERVER row
  // /hello already returns (helloProgress). Server signals: any completed task,
  // a current task, or elapsed time; done-ness rides the state blob's
  // completedAt (the column isn't in the payload).
  const serverP = helloProgress && demoLesson && helloProgress.project_id === demoLesson.id ? helloProgress : null;
  const serverDoneCount = serverP?.completed_task_ids?.length ?? 0;
  const serverStarted = Boolean(
    serverP && (serverDoneCount > 0 || serverP.current_task_id != null || serverP.total_elapsed_ms > 0),
  );
  const serverCompleted = Boolean((serverP?.extra as { completedAt?: unknown } | undefined)?.completedAt);
  const localDemoState = demoLesson ? projects[demoLesson.id] : undefined;
  const localStarted = Boolean(
    localDemoState &&
      ((localDemoState.completedTaskIds?.length ?? 0) > 0 || localDemoState.startedAt != null),
  );
  const demoDoneCount = Math.max(localDemoState?.completedTaskIds?.length ?? 0, serverDoneCount);
  // A FINISHED demo (local completedAt) flips the demo surface from the
  // single-project screen to the enroll showcase (DemoDoneView).
  const demoCompleted = Boolean(demoLesson && (localDemoState?.completedAt || serverCompleted));
  const demoStarted = !demoCompleted && (localStarted || serverStarted);

  // "Your worlds": the paid curriculum's modules.
  //   • paid    → the student's own grade via gradeToBand(); today only "1-2"
  //     has a paid curriculum, so any other grade resolves to none → a
  //     grade-specific "coming soon" state. Back-compat: a paid student whose
  //     grade isn't in the session yet (null) still sees the sole paid
  //     curriculum, exactly as before.
  //   • teacher → every paid curriculum, then the Course/Grade dropdowns
  //     narrow it in place.
  const paidCurricula = getCurricula().filter((c) => c.audience === "paid");
  let paidCurriculum: Curriculum | undefined;
  let groups: ModuleGroup[] = [];
  if (mode === "paid") {
    const band = gradeToBand(student?.grade ?? null);
    paidCurriculum = band == null ? undefined : paidCurricula.find((c) => c.gradeBand === band);
    if (!paidCurriculum && (student?.grade ?? null) == null) paidCurriculum = paidCurricula[0];
    groups = paidCurriculum ? moduleGroupsFor(paidCurriculum) : [];
  } else if (mode === "teacher") {
    groups = paidCurricula
      .flatMap(moduleGroupsFor)
      .filter(
        (g) =>
          (courseFilter === "all" || g.course === courseFilter) &&
          (filterGrade == null || bandIncludesGrade(g.gradeBand, filterGrade)),
      );
  }

  // "Quick projects to try": every student-visible demo lesson, minus lessons
  // already shown inside a world above (a lesson can belong to both a demo
  // taster and the paid module). Demo-mode students never see this list.
  const shownInWorlds = new Set(groups.flatMap((g) => g.lessons.map((l) => l.id)));
  let quick: QuickEntry[] = mode === "demo" ? [] : quickEntries().filter((q) => !shownInWorlds.has(q.lesson.id));
  if (mode === "teacher") {
    quick = quick.filter(
      (q) =>
        (courseFilter === "all" || q.course === courseFilter) &&
        (filterGrade == null || bandIncludesGrade(q.gradeBand, filterGrade)),
    );
  }

  // COMING SOON teasers share the "Your worlds" shelf: teachers get them under
  // the same Course/Grade dropdowns; a paid student sees the ones for their own
  // grade. Demo mode has no worlds shelf, so none render there.
  let teasers: ComingSoonWorld[] = [];
  if (mode === "teacher") {
    teasers = COMING_SOON.filter(
      (t) =>
        (courseFilter === "all" || t.course === courseFilter) &&
        (filterGrade == null || bandIncludesGrade(t.gradeBand, filterGrade)),
    );
  } else if (mode === "paid") {
    const g = student?.grade ?? null;
    teasers = COMING_SOON.filter((t) => g == null || bandIncludesGrade(t.gradeBand, g));
  }

  // "Notify me" toasts (the mock's toast(), in React state): slide in, hold
  // 2.6s, play the .out animation, then unmount — timings match the mock.
  const [toasts, setToasts] = useState<{ id: number; msg: string; out: boolean }[]>([]);
  const toastSeq = useRef(0);
  const pushToast = (msg: string) => {
    const id = ++toastSeq.current;
    setToasts((t) => [...t, { id, msg, out: false }]);
    window.setTimeout(
      () => setToasts((t) => t.map((x) => (x.id === id ? { ...x, out: true } : x))),
      2600,
    );
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2920);
  };

  // The worlds-empty panel's "Try a quick project" chip scrolls here.
  const quickRef = useRef<HTMLDivElement>(null);
  const scrollToQuick = () =>
    quickRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

  // Locks: only a PAID student has them, and only on their curriculum's
  // lessons — a lesson not in `unlocked[]` is locked. Quick (demo) projects
  // stay playable for everyone.
  const unlockedSet = new Set(student?.unlocked ?? []);
  const isLocked = (id: string) => mode === "paid" && !unlockedSet.has(id);

  // "Jump back in": the most-recent in-progress, non-locked lesson across the
  // visible worlds + quick projects. Demo has its own focused Play screen.
  type HeroPick = { lesson: Lesson; lessonNo?: number; next?: Lesson };
  let heroPick: HeroPick | undefined;
  if (mode !== "demo") {
    const candidates: HeroPick[] = [];
    for (const g of groups) {
      g.lessons.forEach((l, i) => {
        if (!isLocked(l.id) && statusOf(l.id) === "in-progress") {
          candidates.push({ lesson: l, lessonNo: i + 1, next: g.lessons[i + 1] });
        }
      });
    }
    for (const q of quick) {
      if (statusOf(q.lesson.id) === "in-progress") candidates.push({ lesson: q.lesson });
    }
    heroPick = candidates.sort(
      (a, b) => (projects[b.lesson.id]?.startedAt ?? 0) - (projects[a.lesson.id]?.startedAt ?? 0),
    )[0];
  }

  // First-visit enrolled student — zero progress anywhere on the page → a
  // "Start your first world" hero pointing at the first unlocked lesson of the
  // first module (instead of rendering no hero at all).
  let firstStart: { lesson: Lesson; lessonNo: number; group: ModuleGroup } | undefined;
  if (mode === "paid" && !heroPick && groups.length > 0) {
    const anyProgress =
      groups.some((g) => g.lessons.some((l) => statusOf(l.id) !== "new")) ||
      quick.some((q) => statusOf(q.lesson.id) !== "new");
    if (!anyProgress) {
      const g = groups[0];
      const idx = g.lessons.findIndex((l) => !isLocked(l.id));
      if (idx >= 0) firstStart = { lesson: g.lessons[idx], lessonNo: idx + 1, group: g };
    }
  }

  // Empty-shelf naming: a teacher's active filter (grade beats course), a paid
  // student's own grade. Drives "New worlds for {…} are on the way".
  // gradeLabel(null) === "" guards the degenerate case so we never print "for  ".
  const gradeName = gradeLabel(mode === "paid" ? (student?.grade ?? null) : null);
  const filterLabel =
    mode === "teacher"
      ? filterGrade != null
        ? gradeLabel(filterGrade)
        : courseFilter !== "all"
          ? (getCourse(courseFilter)?.title ?? courseFilter)
          : null
      : gradeName || null;
  const worldsSoonTitle = filterLabel
    ? `New modules for ${filterLabel} are on the way`
    : "New modules are on the way";
  const worldsSoonBody = filterLabel
    ? `We're building the ${filterLabel} journey right now — check back soon.`
    : "We're building new journeys right now — check back soon.";

  // Whole-catalog empty (a teacher combo with no worlds AND no demos, e.g.
  // Math + Kindergarten): one full-width panel + a chip that jumps the
  // dropdowns to a combo that really has worlds.
  const wholeEmpty = mode === "teacher" && groups.length === 0 && quick.length === 0;
  const suggestion = wholeEmpty ? suggestCombo() : undefined;

  // Greet-row filter pills (informational, like the mock's).
  const cardStates: GroupState[] = [
    ...groups.map((g) => groupState(g, statusOf)),
    ...quick.map((q): GroupState => {
      const s = statusOf(q.lesson.id);
      return s === "done" ? "done" : s === "in-progress" ? "prog" : "new";
    }),
  ];
  const countAll = cardStates.length;
  const countProg = cardStates.filter((s) => s === "prog").length;
  const countDone = cardStates.filter((s) => s === "done").length;

  const detailGroup = openModuleId ? groups.find((g) => g.id === openModuleId) : undefined;

  return (
    <div className="pd-root">
      <div className="pd-scroll" ref={scrollRef}>
        <div className="wrap">
          {mode === "demo" ? (
            demoLesson && isStudentVisible(demoLesson.id) ? (
              demoCompleted ? (
                <DemoDoneView lesson={demoLesson} grade={student?.grade ?? null} />
              ) : (
                <DemoProjectView
                  lesson={demoLesson}
                  studentName={student?.name ?? "coder"}
                  started={demoStarted}
                  doneCount={demoDoneCount}
                />
              )
            ) : (
              // Missing OR unpublished linked lesson — same friendly card.
              <EmptyState
                em="🔗"
                title="No project to play here yet"
                body="This link isn't pointing at a live project right now. Ask your teacher for a new link — you'll be back to coding in no time."
              />
            )
          ) : detailGroup ? (
            <ModuleDetail
              group={detailGroup}
              statusOf={statusOf}
              isLocked={isLocked}
              projects={projects}
              mode={mode}
              onBack={() => setOpenModuleId(null)}
            />
          ) : (
            <>
              <div className="greet">
                <div>
                  <h2 className="hero">
                    {mode === "teacher"
                      ? `Hey, ${teacherFirst ?? "teacher"} 👋`
                      : `Hey, ${student?.name ?? "coder"} 👋`}
                  </h2>
                  <div className="sub">
                    {mode === "teacher"
                      ? "Your class catalog — every module and demo project your students can build."
                      : "Pick up where you left off, or start a new module."}
                  </div>
                </div>
                {mode === "teacher" ? (
                  <div className="pills">
                    <span className="pill on">
                      📚 {groups.length + teasers.length} module
                      {groups.length + teasers.length === 1 ? "" : "s"}
                    </span>
                    <span className="pill">
                      ⚡ {quick.length} demo project{quick.length === 1 ? "" : "s"}
                    </span>
                  </div>
                ) : (
                  <div className="pills">
                    <span className="pill on">All · {countAll}</span>
                    <span className="pill">
                      <span className="dot" style={{ background: "#f9e2af" }} />
                      In progress · {countProg}
                    </span>
                    <span className="pill">
                      <span className="dot" style={{ background: "#a6e3a1" }} />
                      Done · {countDone}
                    </span>
                  </div>
                )}
              </div>

              {mode === "teacher" && (
                <div className="tchbar">
                  <div className="fgroup" role="group" aria-label="Course">
                    <button
                      type="button"
                      className={`fchip${courseFilter === "all" ? " on" : ""}`}
                      onClick={() => setCourseFilter("all")}
                    >
                      All courses
                    </button>
                    {getCourses().map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        className={`fchip${courseFilter === c.id ? " on" : ""}`}
                        onClick={() => setCourseFilter(c.id)}
                      >
                        {c.id === "math" ? "🧮 " : "🤖 "}
                        {c.title}
                      </button>
                    ))}
                  </div>
                  <span className="fdiv" aria-hidden="true" />
                  <div className="fgroup" role="group" aria-label="Grade">
                    <button
                      type="button"
                      className={`fchip${gradeFilter === "all" ? " on" : ""}`}
                      onClick={() => setGradeFilter("all")}
                    >
                      All grades
                    </button>
                    {GRADE_OPTIONS.map((g) => (
                      <button
                        key={g}
                        type="button"
                        className={`fchip sq${gradeFilter === String(g) ? " on" : ""}`}
                        onClick={() => setGradeFilter(String(g))}
                        aria-label={gradeLabel(g)}
                        title={gradeLabel(g)}
                      >
                        {g === 0 ? "K" : g}
                      </button>
                    ))}
                  </div>
                  <span className="hint">🔒 Students see only their own grade</span>
                </div>
              )}

              {heroPick ? (
                <ContinueHero
                  lesson={heroPick.lesson}
                  lessonNo={heroPick.lessonNo}
                  next={heroPick.next}
                  state={projects[heroPick.lesson.id]}
                />
              ) : firstStart ? (
                <StartHero
                  lesson={firstStart.lesson}
                  lessonNo={firstStart.lessonNo}
                  moduleTitle={firstStart.group.title}
                  course={firstStart.group.course}
                />
              ) : null}

              {wholeEmpty ? (
                // ONE full-width panel instead of two empty sections — plus the
                // matching teasers, so an empty combo still shows what's coming.
                <div style={{ marginTop: 18 }}>
                  <EmptyState
                    em="🔭"
                    title={
                      filterLabel ? `Nothing here for ${filterLabel} yet` : "Nothing on this shelf yet"
                    }
                    body="No modules or demo projects match this Course + Grade combo — try one that is ready to play today."
                  >
                    {suggestion && (
                      <button
                        className="btn sm"
                        onClick={() => {
                          setCourseFilter(suggestion.course);
                          setGradeFilter(String(suggestion.grade));
                        }}
                      >
                        Show {suggestion.courseTitle} · {gradeLabel(suggestion.grade)} →
                      </button>
                    )}
                  </EmptyState>
                  {teasers.length > 0 && (
                    <div className="grid-mods">
                      {teasers.map((t) => (
                        <TeaserCard
                          key={t.id}
                          t={t}
                          onNotify={() => pushToast(`We'll tell your teacher when ${t.title} opens!`)}
                        />
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <SecLabel t="Your modules" h="each module is a set of lessons — your progress saves as you go" />
                  {groups.length === 0 &&
                    (mode === "paid" && paidCurriculum ? (
                      <EmptyState
                        em="🧑‍🏫"
                        title="Your class content is coming soon"
                        body="Your teacher hasn't set up your lessons here yet — check back soon."
                      />
                    ) : (
                      <EmptyState em="🪐" title={worldsSoonTitle} body={worldsSoonBody}>
                        {quick.length > 0 && (
                          <button className="btn soft sm" onClick={scrollToQuick}>
                            Try a demo project ↓
                          </button>
                        )}
                      </EmptyState>
                    ))}
                  {(groups.length > 0 || teasers.length > 0) && (
                    <div className="grid-mods">
                      {groups.map((g) => (
                        <ModuleCard
                          key={g.id}
                          group={g}
                          statusOf={statusOf}
                          onOpen={() => setOpenModuleId(g.id)}
                        />
                      ))}
                      {teasers.map((t) => (
                        <TeaserCard
                          key={t.id}
                          t={t}
                          onNotify={() => pushToast(`We'll tell your teacher when ${t.title} opens!`)}
                        />
                      ))}
                    </div>
                  )}

                  <div ref={quickRef}>
                    <SecLabel t="Demo projects" h="free one-off projects — perfect for a first taste" />
                    {quick.length > 0 ? (
                      <div className="grid-qp">
                        {quick.map((q) => (
                          <QuickCard key={q.lesson.id} entry={q} teacher={mode === "teacher"} />
                        ))}
                      </div>
                    ) : (
                      <EmptyState
                        em="🧪"
                        title={
                          filterGrade != null
                            ? `${gradeLabel(filterGrade)} demos arrive soon.`
                            : "New demos arrive soon."
                        }
                      />
                    )}
                  </div>
                </>
              )}
            </>
          )}
        </div>
      </div>
      {toasts.length > 0 && (
        <div id="toasts" aria-live="polite">
          {toasts.map((t) => (
            <div className={`toast${t.out ? " out" : ""}`} key={t.id}>
              <span className="i" aria-hidden>
                🔔
              </span>
              <span>{t.msg}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ==================== shared bits ==================== */

function SecLabel({ t, h }: { t: string; h: string }) {
  return (
    <div className="seclabel">
      <span className="t">{t}</span>
      <span className="h">{h}</span>
      <span className="sp" />
    </div>
  );
}

function StatusPill({ s }: { s: GroupState | "locked" }) {
  if (s === "prog") return <span className="spill prog">● In progress</span>;
  if (s === "done") return <span className="spill done">✓ Completed</span>;
  if (s === "locked") return <span className="spill soon">🔒 Locked</span>;
  return <span className="spill new">✦ New</span>;
}

/* ==================== CARD TYPE 1 — continue hero ==================== */
function ContinueHero({
  lesson,
  lessonNo,
  next,
  state,
}: {
  lesson: Lesson;
  lessonNo?: number;
  next?: Lesson;
  state: ProjectState;
}) {
  const concept = conceptTitles(lesson)[0];
  const done = state?.completedTaskIds?.length ?? 0;
  const total = lesson.taskCount || 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const path = `/projects/${lesson.id}`;
  const title = lessonNo != null ? `Lesson ${lessonNo} · ${bareTitle(lesson.title)}` : lesson.title;
  return (
    <>
      <SecLabel t="Jump back in" h="you stopped mid-lesson — pick up right where you left off" />
      <section className="cont">
        <div className="cont-cover">
          <CoverArt lesson={lesson} />
          <div className="ov" />
          <span className="flag">● In progress</span>
        </div>
        <div className="cont-body">
          <div className="eyebrow">🔥 Continue your adventure</div>
          <div className="cont-title">
            <b>{title}</b>
            {concept && <span className="chip-c">{concept}</span>}
          </div>
          <div className="barrow">
            <div className="bar" style={{ maxWidth: 340 }}>
              <i style={{ width: `${pct}%` }} />
            </div>
            <span className="cnt">
              Step {done} <s>of {total}</s>
            </span>
          </div>
          {next ? (
            <div className="cont-sub">
              Up next: <b>{next.title}</b>
            </div>
          ) : lesson.subtitle ? (
            <div className="cont-sub">{lesson.subtitle}</div>
          ) : null}
        </div>
        <div className="cont-cta">
          <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="btn lg">
            ▶ Keep going
          </Link>
        </div>
      </section>
    </>
  );
}

/* ==================== CARD TYPE 1b — first-visit start hero ==================== *
 *  An enrolled student with zero progress anywhere gets this instead of no
 *  hero: same cinematic frame, pointed at the first unlocked lesson of the
 *  first module. */
function StartHero({
  lesson,
  lessonNo,
  moduleTitle,
  course,
}: {
  lesson: Lesson;
  lessonNo: number;
  moduleTitle: string;
  course?: string;
}) {
  const concept = conceptTitles(lesson)[0];
  const path = `/projects/${lesson.id}`;
  return (
    <>
      <SecLabel t="Start your first module" h="your adventure begins here — lesson one is ready for you" />
      <section className="cont">
        <div className="cont-cover">
          <CoverArt lesson={lesson} course={course} />
          <div className="ov" />
          <span className="flag">✦ New</span>
        </div>
        <div className="cont-body">
          <div className="eyebrow">🌟 Your first adventure</div>
          <div className="cont-title">
            <b>
              Lesson {lessonNo} · {bareTitle(lesson.title)}
            </b>
            {concept && <span className="chip-c">{concept}</span>}
          </div>
          <div className="cont-sub">
            First stop in <b>{moduleTitle}</b>
            {lesson.estimatedMinutes ? ` · ~${lesson.estimatedMinutes} min` : ""}
          </div>
          {lesson.subtitle && <div className="cont-sub">{lesson.subtitle}</div>}
        </div>
        <div className="cont-cta">
          <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="btn lg">
            ▶ Start Lesson {lessonNo}
          </Link>
        </div>
      </section>
    </>
  );
}

/* ==================== CARD TYPE 2 — MODULE ("a world") ==================== */
function ModuleCard({
  group,
  statusOf,
  onOpen,
}: {
  group: ModuleGroup;
  statusOf: (id: string) => Status;
  onOpen: () => void;
}) {
  const lessons = group.lessons;
  const total = lessons.length;
  const done = lessons.filter((l) => statusOf(l.id) === "done").length;
  const st = groupState(group, statusOf);
  const pct = total ? Math.round((done / total) * 100) : 0;
  const artLesson = lessons.find((l) => l.thumbnail) ?? lessons[0];
  const hook = lessons[0]?.subtitle;
  const tags = distinctConcepts(lessons).slice(0, 3);
  const cta = st === "prog" ? "Continue →" : st === "new" ? "Start →" : "Open →";
  return (
    <article
      className={`mod link${st === "prog" ? " hi" : ""}`}
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
    >
      <div className="mod-art">
        <CoverArt lesson={artLesson} course={group.course} title={group.title} />
      </div>
      <div className="mod-scrim" />
      <div className="mod-in">
        <div className="mod-top">
          <StatusPill s={st} />
          <span className="mod-grade">{bandLabel(group.gradeBand)}</span>
        </div>
        <div className="mod-kick">Module · {total} lessons</div>
        <div className="mod-title">{group.title}</div>
        {hook && <div className="mod-hook clamp2">{hook}</div>}
        {tags.length > 0 && (
          <div className="tags">
            {tags.map((t) => (
              <span className="chip-c" key={t}>
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="mod-foot">
          <div className="mod-prog">
            <div className="bar thin">
              <i style={{ width: `${pct}%` }} />
            </div>
            <span className="mod-cnt">
              {done}
              <s>/{total}</s>
            </span>
          </div>
          <span className="btn sm">{cta}</span>
        </div>
      </div>
    </article>
  );
}

/* ==================== CARD TYPE 2b — COMING SOON teaser ==================== *
 *  A .mod-style card that must never look playable: muted designed cover (no
 *  real art), a COMING SOON badge, no progress bar, no lesson-count claim —
 *  just the hook and a "Notify me" button that toasts. */
function TeaserCard({ t, onNotify }: { t: ComingSoonWorld; onNotify: () => void }) {
  return (
    <article className="mod tease" aria-disabled="true">
      <div className="mod-art">
        <CoverArt course={t.course} glyph={t.glyph} title={t.title} />
      </div>
      <div className="mod-scrim" />
      <div className="mod-in">
        <div className="mod-top">
          <span className="tease-badge">COMING SOON · {t.eta}</span>
          <span className="mod-grade">{bandLabel(t.gradeBand)}</span>
        </div>
        <div className="mod-kick">New module</div>
        <div className="mod-title">{t.title}</div>
        <div className="mod-hook clamp2">{t.hook}</div>
        <div className="mod-foot">
          <span className="tease-note">Opens in {t.eta}</span>
          <span style={{ flex: 1 }} />
          <button className="btn soft sm" onClick={onNotify}>
            🔔 Notify me
          </button>
        </div>
      </div>
    </article>
  );
}

/* ==================== CARD TYPE 3 — QUICK PROJECT (demo) ==================== */
function QuickCard({ entry, teacher }: { entry: QuickEntry; teacher?: boolean }) {
  const { lesson, gradeBand } = entry;
  const mins = lesson.estimatedMinutes;
  const path = `/projects/${lesson.id}`;
  const card = (
    <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="qp">
      <div className="qp-cover">
        <CoverArt lesson={lesson} course={entry.course} />
        <div className="grad" />
        <span className="qp-demo">Demo</span>
        {mins ? <span className="qp-time">▶ ~{mins} min</span> : null}
      </div>
      <div className="qp-body">
        <div className="qp-title">{lesson.title}</div>
        <div className="qp-meta">{bandLabel(gradeBand)} · free to try</div>
        {lesson.subtitle && <div className="qp-hook clamp2">{lesson.subtitle}</div>}
        <div className="qp-foot">
          <span className="lab">Demo project</span>
          <span className="btn sm">▶ Play</span>
        </div>
      </div>
    </Link>
  );
  if (!teacher) return card;
  // Teacher-only second action, kept OUTSIDE the card's <Link> (valid markup,
  // and the card's own play tap stays exactly as it was): a quiet ghost link
  // into the teacher's real classroom loop — a new demo room pre-aimed at this
  // project. /rooms reads the project + new params.
  return (
    <div className="qp-wrap">
      {card}
      <Link
        to={`/rooms?project=${encodeURIComponent(lesson.id)}&new=1`}
        className="qp-run"
      >
        Run with a class →
      </Link>
    </div>
  );
}

/* ==================== module detail — hero + the PATH ==================== */
function ModuleDetail({
  group,
  statusOf,
  isLocked,
  projects,
  mode,
  onBack,
}: {
  group: ModuleGroup;
  statusOf: (id: string) => Status;
  isLocked: (id: string) => boolean;
  projects: ProjectsMap;
  mode: "demo" | "paid" | "teacher";
  onBack: () => void;
}) {
  const lessons = group.lessons;
  const total = lessons.length;
  const doneCount = lessons.filter((l) => statusOf(l.id) === "done").length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  // A7 — "real" progress: the kid actually opened the lesson (a store entry
  // exists, so startedAt is set) or completed at least one step. `statusOf`
  // alone can't tell "opened, no steps yet" (still "new") from "never touched".
  const hasRealProgress = (id: string): boolean => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || st.startedAt != null);
  };

  // A1 — the module FRONTIER: first lesson (authored lessonIds order) that is
  // unlocked and not completed. It owns the ONE gradient CTA (hero + its own
  // row); every other row CTA renders quiet.
  const frontier = lessons.find((l) => !isLocked(l.id) && statusOf(l.id) !== "done");
  const anyProgress = lessons.some((l) => statusOf(l.id) === "done" || hasRealProgress(l.id));

  // Row states: the frontier (while still "new") renders as "next"; other new
  // lessons are "todo"; done/in-progress/locked map 1:1.
  const kindOf = (l: Lesson): RowKind =>
    isLocked(l.id)
      ? "locked"
      : statusOf(l.id) === "done"
        ? "done"
        : statusOf(l.id) === "in-progress"
          ? "prog"
          : l.id === frontier?.id
            ? "next"
            : "todo";

  // The in-progress row starts open to show the expand affordance (mock behaviour).
  const [openRows, setOpenRows] = useState<Record<string, boolean>>(() => {
    const init: Record<string, boolean> = {};
    for (const l of lessons) {
      if (!isLocked(l.id) && statusOf(l.id) === "in-progress") init[l.id] = true;
    }
    return init;
  });
  const toggle = (id: string) => setOpenRows((r) => ({ ...r, [id]: !r[id] }));

  const st = groupState(group, statusOf);
  const artLesson = lessons.find((l) => l.thumbnail) ?? lessons[0];
  const hook = lessons[0]?.subtitle;
  const tags = distinctConcepts(lessons).slice(0, 3);

  // A1 — state-aware, singular hero CTA aimed at the frontier:
  //   frontier with its own progress   → "▶ Continue Lesson N · Step x of y"
  //   fresh module (no progress at all) → "▶ Start Lesson 1"
  //   mid-module, frontier untouched    → "▶ Continue Lesson N"
  //   everything reachable completed    → "↺ Replay" (from lesson 1)
  //   everything locked                 → no CTA
  let target: Lesson | undefined;
  let ctaLabel: string | null = null;
  if (frontier) {
    target = frontier;
    const n = lessons.indexOf(frontier) + 1;
    if (hasRealProgress(frontier.id)) {
      const stepsDone = projects[frontier.id]?.completedTaskIds?.length ?? 0;
      const stepTotal = frontier.taskCount || 0;
      ctaLabel =
        stepTotal > 0
          ? `▶ Continue Lesson ${n} · Step ${stepsDone + 1} of ${stepTotal}`
          : `▶ Continue Lesson ${n}`;
    } else {
      ctaLabel = anyProgress ? `▶ Continue Lesson ${n}` : `▶ Start Lesson ${n}`;
    }
  } else {
    // No frontier: every unlocked lesson is done — replay from the top.
    const first = lessons.find((l) => !isLocked(l.id));
    if (first) {
      target = first;
      ctaLabel = "↺ Replay";
    }
  }
  const targetPath = target ? `/projects/${target.id}` : null;

  return (
    <>
      <div className="crumb">
        <button className="back" onClick={onBack}>
          ← All projects
        </button>
        {/* A9 — "Modules" is not a place a student ever navigated to: the
            full path is teacher-only; students keep just the back button. */}
        {mode === "teacher" && (
          <span className="path-c">
            Projects <b>/</b> Modules <b>/</b> <b>{group.title}</b>
          </span>
        )}
      </div>
      <section className="mhero">
        <div className="mhero-art">
          <CoverArt lesson={artLesson} course={group.course} title={group.title} size="lg" />
        </div>
        <div className="mhero-scrim" />
        <div className="mhero-in">
          <div className="mod-kick">
            {/* A4 — grade is adult-metadata: students are already scoped to
                their grade, so the band renders in teacher mode only. */}
            Module · {total} lessons
            {mode === "teacher" ? ` · ${bandLabel(group.gradeBand)}` : ""}
          </div>
          <div className="mtitle-row">
            <h3 className="hero">{group.title}</h3>
            <StatusPill s={st} />
          </div>
          {hook && <p>{hook}</p>}
          {tags.length > 0 && (
            <div className="tags">
              {tags.map((t) => (
                <span className="chip-c" key={t}>
                  {t}
                </span>
              ))}
            </div>
          )}
          <div className="barrow">
            <div className="bar" style={{ maxWidth: 300 }}>
              <i style={{ width: `${pct}%` }} />
            </div>
            {/* A2 — the bar is the kid-signal; one small "x of y" label beside
                it, no second "0/9 done" counter repeating the same fact. */}
            <span className="cnt">
              {doneCount} <s>of {total}</s>
            </span>
            {targetPath && ctaLabel && (
              <Link
                to={targetPath}
                onClick={(e) => projectClickClearsRoom(e, targetPath)}
                className="btn sm"
              >
                {ctaLabel}
              </Link>
            )}
          </div>
        </div>
      </section>
      <SecLabel
        t="Lessons"
        h={`${total} lessons in story order — tap a step to see what's inside`}
      />
      <ol className="path">
        {lessons.map((l, i) => (
          <LessonRow
            key={l.id}
            lesson={l}
            n={i + 1}
            kind={kindOf(l)}
            state={projects[l.id]}
            frontier={l.id === frontier?.id}
            teacher={mode === "teacher"}
            open={!!openRows[l.id]}
            onToggle={() => toggle(l.id)}
          />
        ))}
      </ol>
    </>
  );
}

function LessonRow({
  lesson,
  n,
  kind,
  state,
  frontier,
  teacher,
  open,
  onToggle,
}: {
  lesson: Lesson;
  n: number;
  kind: RowKind;
  state: ProjectState;
  /** Is this the module's frontier row? Only it keeps the gradient CTA (A1). */
  frontier: boolean;
  teacher: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const concept = conceptTitles(lesson)[0];
  const mins = lesson.estimatedMinutes;
  const path = `/projects/${lesson.id}`;
  const doneSteps = state?.completedTaskIds?.length ?? 0;
  const totalSteps = lesson.taskCount || 0;
  // A7 — real progress = the kid opened this lesson (startedAt) or finished a
  // step. Only then may the row claim "You are here".
  const started = doneSteps > 0 || state?.startedAt != null;

  const node =
    kind === "done" ? (
      <div className="node done">✓</div>
    ) : kind === "prog" || kind === "next" ? (
      <div className="node here">{n}</div>
    ) : kind === "locked" ? (
      <div className="node locked">🔒</div>
    ) : (
      <div className="node">{n}</div>
    );

  const status =
    kind === "done" ? (
      <span className="lstatus done">✓ Completed</span>
    ) : kind === "prog" ? (
      <span className="lstatus prog">
        ● In progress{totalSteps > 0 ? ` · Step ${doneSteps} of ${totalSteps}` : ""}
      </span>
    ) : kind === "next" ? (
      // A7 — honest frontier: "You are here" only with real progress; a
      // fresh lesson says "Start here" (quiet, same family as "Up next").
      started ? (
        <span className="lstatus here">● You are here</span>
      ) : (
        <span className="lstatus start">○ Start here</span>
      )
    ) : kind === "locked" ? (
      <span className="lstatus locked">🔒 Your teacher will unlock this in class</span>
    ) : (
      <span className="lstatus todo">○ Up next</span>
    );

  const ctaClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    projectClickClearsRoom(e, path);
  };
  // A1 — one obvious tap: only the frontier row keeps the gradient button;
  // every other playable row gets the quiet ghost. Locked rows stay CTA-less.
  const rowBtn = frontier ? "btn sm" : "btn ghost sm";
  const cta =
    kind === "done" ? (
      <Link to={path} onClick={ctaClick} className={rowBtn}>
        Replay ↺
      </Link>
    ) : kind === "prog" ? (
      <Link to={path} onClick={ctaClick} className={rowBtn}>
        ▶ Resume
      </Link>
    ) : kind === "next" ? (
      <Link to={path} onClick={ctaClick} className={rowBtn}>
        ▶ Start
      </Link>
    ) : kind === "todo" ? (
      <Link to={path} onClick={ctaClick} className={rowBtn}>
        Start →
      </Link>
    ) : null;

  const hi = kind === "prog" || kind === "next";
  return (
    <li
      className={`lesson${hi ? " hi" : ""}${kind === "locked" ? " locked" : ""}${open ? " open" : ""}`}
    >
      <div
        className="lesson-row"
        role="button"
        tabIndex={0}
        onClick={onToggle}
        onKeyDown={(e) => {
          // Only when the row itself is focused — Enter on the CTA <Link>
          // inside must keep navigating, not toggle the expander.
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onToggle();
          }
        }}
      >
        {node}
        <div className="thumb">
          <CoverArt lesson={lesson} size="sm" />
        </div>
        <div className="lesson-body">
          <div className="lesson-title">
            Lesson {n} · {bareTitle(lesson.title)}
          </div>
          <div className="lesson-tags">
            {concept && <span className="chip-c">{concept}</span>}
            {status}
            {/* A6 — per-row minutes are teacher-only pacing metadata (the
                value inherits the project estimate; per-lesson estimates
                aren't honest yet, and kids don't read minutes anyway). */}
            {teacher && mins ? <span className="ldur">⏱ {mins} min</span> : null}
          </div>
        </div>
        <div className="lesson-actions">
          {cta}
          <span className="chev" aria-hidden="true">
            ⌄
          </span>
        </div>
      </div>
      <div className="lesson-sub">
        {teacher ? (
          // Teachers rehearse the REAL lesson: the actual step list out of the
          // project JSON, loaded lazily on first expand. Students keep the
          // hint chips below — kid-fuel, not planning material.
          <RehearsalOutline lessonId={lesson.id} open={open} />
        ) : (
          <>
            <div className="sub-title">What's inside this lesson</div>
            <div className="sub-rail">
              <SubRail kind={kind} />
            </div>
          </>
        )}
      </div>
    </li>
  );
}

/** Sub-layer hints shown when a lesson row is expanded (Warm-up / Build it /
 *  Checkpoint quiz / Mini-project / Reflection) — the mock's subRail(). */
function SubRail({ kind }: { kind: RowKind }) {
  const chip = (cls: string, label: string, soon?: boolean) => (
    <span className={cls ? `sub ${cls}` : "sub"} key={label}>
      {label}
      {soon && <em>soon</em>}
    </span>
  );
  if (kind === "locked") {
    return chip("soon", "Unlocks when your teacher opens it in class");
  }
  if (kind === "done") {
    return (
      <>
        {chip("done", "✓ Warm-up")}
        {chip("done", "✓ Build it")}
        {chip("done", "✓ Checkpoint quiz")}
        {chip("soon", "Mini-project", true)}
        {chip("soon", "Reflection", true)}
      </>
    );
  }
  if (kind === "prog") {
    return (
      <>
        {chip("done", "✓ Warm-up")}
        {chip("now", "▸ Build it — you're here")}
        {chip("soon", "Checkpoint quiz", true)}
        {chip("soon", "Mini-project", true)}
        {chip("soon", "Reflection", true)}
      </>
    );
  }
  if (kind === "next") {
    return (
      <>
        {chip("now", "▸ Warm-up")}
        {chip("soon", "Build it", true)}
        {chip("soon", "Checkpoint quiz", true)}
        {chip("soon", "Mini-project", true)}
        {chip("soon", "Reflection", true)}
      </>
    );
  }
  return (
    <>
      {chip("", "Warm-up")}
      {chip("", "Build it")}
      {chip("soon", "Checkpoint quiz", true)}
      {chip("soon", "Mini-project", true)}
      {chip("soon", "Reflection", true)}
    </>
  );
}

/* ==================== teacher rehearsal outline (v1) ==================== *
 *  What's ACTUALLY inside a lesson, for the adult who has to run it: the
 *  real task list from the project JSON — the same file the player runs —
 *  loaded lazily the first time the row expands and cached in component
 *  state so re-expanding never refetches (the panel stays mounted; CSS
 *  only hides it). Read-only by design.                                   */

/** The slice of a project-JSON task the outline renders. Per the schema
 *  (client/src/data/projects/schema.ts): `id` + `title` are required;
 *  `stepType` (the step's role in the 45-min arc — story/practice/
 *  checkpoint/…) and `stageType` (the engine renderer) are both optional,
 *  and older lessons (e.g. magic-pet) carry neither. */
type RehearsalTask = {
  id?: string;
  title?: string;
  stepType?: string;
  stageType?: string;
};

function RehearsalOutline({ lessonId, open }: { lessonId: string; open: boolean }) {
  const [tasks, setTasks] = useState<RehearsalTask[] | null>(null);
  const [failed, setFailed] = useState(false);
  const requested = useRef(false);
  useEffect(() => {
    if (!open || requested.current) return;
    requested.current = true;
    // The same lazy per-project import the app has always used (Vite globs
    // the projects dir, so this stays code-split per lesson).
    import(`@/data/projects/${lessonId}.json`).then(
      (m: { default?: { tasks?: RehearsalTask[] } }) => setTasks(m.default?.tasks ?? []),
      () => setFailed(true),
    );
  }, [open, lessonId]);

  if (failed || (tasks && tasks.length === 0)) {
    return <div className="rh-note">Couldn't load the outline</div>;
  }
  if (!tasks) {
    return <div className="rh-note">Loading the outline…</div>;
  }
  return (
    <>
      <div className="sub-title">
        {tasks.length} step{tasks.length === 1 ? "" : "s"} · rehearse before class
      </div>
      <ol className="rehearse">
        {tasks.map((t, i) => {
          const tag = t.stepType ?? t.stageType;
          return (
            <li key={t.id ?? i}>
              <span className="rh-n">{i + 1}</span>
              <span className="rh-t">{t.title ?? t.id ?? `Step ${i + 1}`}</span>
              {tag && <span className="rh-tag">{tag}</span>}
            </li>
          );
        })}
      </ol>
    </>
  );
}

/* ==================== DEMO — single linked project ==================== */
function DemoProjectView({
  lesson,
  studentName,
  started,
  doneCount,
}: {
  lesson: Lesson;
  studentName: string;
  /** U2: any real progress (local OR the server row /hello returns). */
  started?: boolean;
  doneCount?: number;
}) {
  const mins = lesson.estimatedMinutes;
  const band = lesson.memberships.find((m) => m.audience === "demo")?.gradeBand;
  const path = `/projects/${lesson.id}`;
  const learn = conceptsOf(lesson.id)
    .map((id) => getConceptDetail(id))
    .filter((c): c is Concept => Boolean(c))
    .slice(0, 3);
  const kicker = ["Your project", band ? bandLabel(band) : "", mins ? `~${mins} min` : ""]
    .filter(Boolean)
    .join(" · ");
  const total = lesson.taskCount || 0;
  const done = doneCount ?? 0;
  const pct = total ? Math.min(97, Math.round((done / total) * 100)) : 0;
  const cta = started ? "▶ Keep going" : "▶ Play now";
  return (
    <>
      <div className="greet">
        <div>
          <h2 className="hero">
            {started ? `Welcome back, ${studentName}! 👋` : `Ready to code, ${studentName}? 🚀`}
          </h2>
          <div className="sub">
            {started
              ? "You're mid-adventure — pick up right where you left off."
              : "Your teacher picked this project for you — jump straight in."}
          </div>
        </div>
      </div>
      <section className="land" style={learn.length ? undefined : { gridTemplateColumns: "1fr" }}>
        <div className="stage">
          <CoverArt lesson={lesson} size="lg" />
          <div className="scrim" />
          <div className="in">
            <div className="k">{kicker}</div>
            <h3>{lesson.title}</h3>
            {lesson.subtitle && <p>{lesson.subtitle}</p>}
            {started && total > 0 && (
              <div className="barrow">
                <div className="bar" style={{ maxWidth: 300 }}>
                  <i style={{ width: `${pct}%` }} />
                </div>
                <span className="cnt">
                  Step {Math.min(done + 1, total)} <s>of {total}</s>
                </span>
              </div>
            )}
            <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="btn lg">
              {cta}
            </Link>
          </div>
        </div>
        {learn.length > 0 && (
          <div className="learn">
            <h4>What you'll learn</h4>
            <div className="lead">Real coding ideas, hidden inside the game.</div>
            {learn.map((c) => (
              <div className="lrow" key={c.id}>
                <span className="lrow-ic">{c.icon}</span>
                <div>
                  <b>{c.title}</b>
                  <p>{c.summary}</p>
                </div>
              </div>
            ))}
            <div style={{ flex: 1 }} />
            <div className="lrow" style={{ border: 0, paddingTop: 14 }}>
              <Link
                to={path}
                onClick={(e) => projectClickClearsRoom(e, path)}
                className="btn"
                style={{ width: "100%", justifyContent: "center" }}
              >
                {started ? "▶ Keep going" : `▶ Start ${lesson.title}`}
              </Link>
            </div>
          </div>
        )}
      </section>
    </>
  );
}

/* ==================== DEMO — finished → enroll showcase ==================== *
 *  Reached only when the demo project is finished (local completedAt). A
 *  celebration banner + an outbound-only enroll nudge, then the paid catalog
 *  teased as LOCKED module cards. The cards never navigate — enrolling happens
 *  only via the outbound link (BrightCHAMPS owns commerce; no checkout here).
 */
function DemoDoneView({ lesson, grade }: { lesson: Lesson; grade: number | null }) {
  // Resolve the paid curriculum for the demo student's grade band. When the
  // grade maps to no band (today only Grades 1-2 have paid content), there is
  // nothing honest to tease — the locked grid is replaced by a "your grade's
  // worlds are coming soon" filler instead of another grade's catalog.
  const paidCurricula = getCurricula().filter((c) => c.audience === "paid");
  const band = gradeToBand(grade);
  const curriculum = band == null ? undefined : paidCurricula.find((c) => c.gradeBand === band);
  const groups = curriculum ? moduleGroupsFor(curriculum) : [];

  const totalTasks = lesson.taskCount || 0;
  const concepts = conceptTitles(lesson).slice(0, 3);
  const stepsLine =
    totalTasks > 0 ? `All ${totalTasks} steps complete` : "Project complete, start to finish";
  const conceptLine = concepts.length ? ` — ${concepts.join(", ")}, all working together` : "";
  const path = `/projects/${lesson.id}`;

  return (
    <>
      <section className="done-banner">
        <div className="bg">
          <CoverArt lesson={lesson} size="lg" />
        </div>
        <div className="sc" />
        <div className="in">
          <div className="k">✓ Project complete</div>
          <h3>You finished {lesson.title}! 🎉</h3>
          <p>
            {stepsLine}
            {conceptLine}. Nice one.
          </p>
          <div className="row">
            <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="btn">
              ↺ Play again
            </Link>
          </div>
        </div>
      </section>
      <section className="enroll">
        <span className="em">🚀</span>
        <div className="tx">
          <b>Loved it? There's a whole lab to unlock.</b>
          <p>
            Full modules, saved progress, badges and fresh projects every week. Ask a grown-up to
            set you up.
          </p>
        </div>
        <a className="btn" href="https://brightchamps.com" target="_blank" rel="noreferrer">
          See plans →
        </a>
      </section>
      {groups.length > 0 ? (
        <>
          <SecLabel t="What enrolling unlocks" h="a peek at the modules waiting for you" />
          <div className="grid-mods">
            {groups.map((g) => (
              <LockedModuleCard key={g.id} group={g} />
            ))}
          </div>
        </>
      ) : (
        <>
          <SecLabel t="What's next" h="new adventures are being built for you right now" />
          <EmptyState
            em="🎓"
            title={
              grade != null
                ? `${gradeLabel(grade)} modules are coming soon`
                : "Your modules are coming soon"
            }
            body="Fresh modules for your grade are in the workshop — ask your teacher what your class unlocks next."
          />
        </>
      )}
    </>
  );
}

/** A locked, non-navigating module tease (the mock's `.mod.soon` treatment). */
function LockedModuleCard({ group }: { group: ModuleGroup }) {
  const lessons = group.lessons;
  const artLesson = lessons.find((l) => l.thumbnail) ?? lessons[0];
  const hook = lessons[0]?.subtitle;
  const tags = distinctConcepts(lessons).slice(0, 3);
  return (
    <article className="mod soon" aria-disabled="true">
      <div className="mod-art">
        <CoverArt lesson={artLesson} course={group.course} title={group.title} />
      </div>
      <div className="mod-scrim" />
      <div className="mod-in">
        <div className="mod-top">
          <StatusPill s="locked" />
          <span className="mod-grade">{bandLabel(group.gradeBand)}</span>
        </div>
        <div className="mod-kick">Module · {lessons.length} lessons</div>
        <div className="mod-title">{group.title}</div>
        {hook && <div className="mod-hook clamp2">{hook}</div>}
        {tags.length > 0 && (
          <div className="tags">
            {tags.map((t) => (
              <span className="chip-c" key={t}>
                {t}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/** Designed v4 empty-state panel (missing demo project, empty shelf, empty
 *  catalog, finished-demo filler). Optional children render as a chip row. */
function EmptyState({
  em = "🚀",
  title,
  body,
  children,
}: {
  em?: string;
  title: string;
  body?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="epanel">
      <div className="em" aria-hidden>
        {em}
      </div>
      <div className="tt">{title}</div>
      {body && <div className="bd">{body}</div>}
      {children ? <div className="row">{children}</div> : null}
    </div>
  );
}

/** Clicking a project from the home page means "open my sandbox version" even if
 *  I was previously inside a room. If room context is still set (we never
 *  explicitly left), clear it and reload so the persist key flips back to the
 *  sandbox namespace. */
function projectClickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return; // sandbox already, let Link handle it
  e.preventDefault();
  leaveRoom(path);
}
