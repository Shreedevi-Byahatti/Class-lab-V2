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
import { getConcept as getConceptDetail } from "@/lib/concepts";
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
import { gradeLabel, GRADE_OPTIONS } from "@/lib/grade";
import { paidHomeCurriculum } from "@/lib/roomLessons";
import { classHero, classLessons, classOutline } from "@/lib/classHome";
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
function ArtImg({ src, alt, focus }: { src?: string | null; alt?: string; focus?: string | null }) {
  if (!src) return null;
  return (
    <img
      src={src}
      alt={alt ?? ""}
      loading="lazy"
      style={focus ? { objectPosition: focus } : undefined}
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
      <ArtImg src={lesson?.thumbnail} alt="" focus={lesson?.thumbnailFocus} />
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

/** A curriculum's modules → their listable lessons in authored order, dropping
 *  empty modules.
 *
 *  `includePreview` is the teacher view only. A "teacher-preview" lesson is
 *  teacher-only by design (schema.ts:1717) and ProjectWorkspacePage.tsx:107
 *  already turns a student away at the door — but nothing listed it for the
 *  teacher either, so a lesson in review was reachable only by typing its URL,
 *  which is not a review. Students (paid and demo) still see published only.
 *  "draft" never lists for anyone. */
function moduleGroupsFor(curriculum: Curriculum, includePreview = false): ModuleGroup[] {
  return getModules(curriculum.id)
    .map((module) => ({
      id: module.id,
      title: module.title,
      course: module.course,
      gradeBand: module.gradeBand,
      lessons: module.lessonIds
        .map((id) => getLesson(id))
        .filter((l): l is Lesson => Boolean(l))
        .filter((l) => isStudentVisible(l.id) || (includePreview && l.status === "teacher-preview")),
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
        // The room's course + grade (curriculumId) decides which paid lessons
        // Home lists. Carried through this re-hello too, or it would drop the
        // field the play link stored; an older server that does not send it
        // keeps the stored one.
        const prev = getStudentInfo();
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
          curriculumId: "curriculumId" in r ? (r.curriculumId ?? null) : prev?.curriculumId,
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
    // Teachers have no student token, so this endpoint 401s for them every
    // time. Skipping is not an optimisation, it is the correct behaviour: a
    // teacher's progress lives in the local store and always has.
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
  //
  // The two halves MUST ask the same question. They used not to: the local
  // check demanded a FINISHED task (completedTaskIds / wonTaskIds) while the
  // server check counted merely being inside one (current_task_id, elapsed).
  // So opening a project, playing half of task 1 and leaving read as "new" —
  // no resume anywhere. Worse for a teacher, who never fetches the server
  // rows at all (see the progress/all effect), so the local check was the
  // ONLY check and a started-but-unfinished project was invisible.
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
  // `startedAt` is stamped unconditionally by newProject() (store.ts), so
  // testing it means "a row EXISTS", not "the child did something" — and
  // resetProject() replaces the row with a fresh one. A child who tapped
  // Refresh was greeted with "Welcome back, you're mid-adventure" over a
  // "Step 1 of 12" bar on an empty track. Prod had this right and said so:
  // "a freshly Refreshed project keeps a clean entry ... and should read as
  // New again". This now asks the same question as hasProgress() above,
  // which deliberately does NOT look at startedAt.
  const localStarted = Boolean(
    localDemoState &&
      ((localDemoState.completedTaskIds?.length ?? 0) > 0 ||
        (localDemoState.wonTaskIds?.length ?? 0) > 0 ||
        localDemoState.currentTaskId != null ||
        (localDemoState.totalElapsedMs ?? 0) > 0),
  );
  const demoDoneCount = Math.max(localDemoState?.completedTaskIds?.length ?? 0, serverDoneCount);
  // A FINISHED demo (local completedAt) flips the demo surface from the
  // single-project screen to the enroll showcase (DemoDoneView).
  const demoCompleted = Boolean(demoLesson && (localDemoState?.completedAt || serverCompleted));
  const demoStarted = !demoCompleted && (localStarted || serverStarted);

  // "Your worlds": the paid curriculum's modules.
  //   • paid    → the ROOM's course + grade (curriculumId from /play/hello),
  //     so a Grade 3-8 child sees their classroom's lessons; the child's own
  //     grade is only checked, never a second source (paidHomeCurriculum). A
  //     session saved before the server sent it keeps the old grade rule.
  //   • teacher → every paid curriculum, then the Course/Grade dropdowns
  //     narrow it in place.
  const paidCurricula = getCurricula().filter((c) => c.audience === "paid");
  let paidCurriculum: Curriculum | undefined;
  let groups: ModuleGroup[] = [];
  if (mode === "paid") {
    paidCurriculum = paidHomeCurriculum(student?.curriculumId, student?.grade ?? null);
    groups = paidCurriculum ? moduleGroupsFor(paidCurriculum) : [];
  } else if (mode === "teacher") {
    groups = paidCurricula
      .flatMap((c) => moduleGroupsFor(c, true))
      .filter(
        (g) =>
          (courseFilter === "all" || g.course === courseFilter) &&
          (filterGrade == null || bandIncludesGrade(g.gradeBand, filterGrade)),
      );
  }
  // Modules whose lessons are all still coming soon (Grades 6-8 Module 8,
  // 2026-10-29: "add them as coming soon"). moduleGroupsFor drops them, which
  // hid the module from teachers entirely; they get a "coming soon" card that
  // opens the module page and its lesson outline instead.
  const soonModules = mode !== "teacher" ? [] : paidCurricula
    .flatMap((c) => getModules(c.id))
    .filter((m) => m.lessonIds.length > 0 && !groups.some((g) => g.id === m.id))
    .filter(
      (m) =>
        (courseFilter === "all" || m.course === courseFilter) &&
        (filterGrade == null || bandIncludesGrade(m.gradeBand, filterGrade)),
    );

  // "Quick projects to try": every student-visible demo lesson, minus lessons
  // already shown inside a world above (a lesson can belong to both a demo
  // taster and the paid module). Demo-mode students never see this list.
  // PAID LESSONS ARE OFF THIS PAGE — every lesson carrying a `paid`
  // membership is hidden for EVERYONE today, which is all nine tiny-l1..l9.
  // Note tiny-l1-signal also carries a `demo` membership (it was authored as
  // the catalog's taster), so filtering on "has demo" would have leaked it
  // back in; filtering on "has paid" is the rule we actually want and hides
  // all nine. NOTHING IS DELETED: the lessons stay in index.json, the
  // catalog, the modules and the id-lock, and remain reachable by direct URL.
  // This one condition is what comes out when the paid flow ships.
  //
  // A PAID child gets no demo cards either (Suneet, 2026-11-03: a paid learner
  // sees only their class's paid modules). They were every demo, K-8, and the
  // server refuses every save a paid child makes in a lesson the room has not
  // unlocked (play.routes.ts lessonLocked), after a non-K-2 demo had already
  // charged credits (unlockToll.ts). Nothing is deleted; a demo the child
  // played keeps its saved progress. Keeping a converted learner's OWN demo
  // project needs a server allowance and a conversion path first.
  const shownInWorlds = new Set<string>();
  let quick: QuickEntry[] = mode !== "teacher" ? [] : quickEntries().filter((q) => !q.lesson.memberships.some((m) => m.audience === "paid")).filter((q) => !shownInWorlds.has(q.lesson.id));
  // A PAID student's own class lessons lead the same list: every lesson their
  // teacher has unlocked for the room, from any module (lib/classHome.ts), and
  // below the grid an outline of the room's available modules, locked lessons
  // shown but not enterable. This is the one place the paid kill switch above
  // is lifted, and only for the child's own classroom; teachers and demo
  // students are untouched.
  const classList: QuickEntry[] = mode === "paid" && student ? classLessons(student) : [];
  const outline = mode === "paid" && student ? classOutline(student) : [];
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
  // Steps done / total for a lesson — LOCAL store ∪ SERVER row, whichever has
  // seen more. Every state in the design (hero progress bar, card bar, the
  // "5/13 steps" label, "Resume · step 6") reads off this one function.
  const progressOf = (id: string) => {
    const total = getLesson(id)?.taskCount ?? 0;
    const local = projects[id]?.completedTaskIds?.length ?? 0;
    const server = serverRow(id)?.completed_task_ids?.length ?? 0;
    const done = Math.min(Math.max(local, server), total || Infinity);
    return {
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      // Clamped: a student with every task in completed_task_ids but a null
      // completed_at (tab closed before the completion write) is still
      // "in-progress", and read "Next up: step 13 of 12" on the biggest
      // element on the page. DemoProjectView already guards this.
      step: total ? Math.min(done + 1, total) : done + 1,
    };
  };

  // Status filter — the design's own model (All · In progress · Completed ·
  // Not started). Deliberately NOT course/grade: a child asks "what am I in
  // the middle of", and grade already decides which projects exist for them.
  const [statusFilter, setStatusFilter] = useState<"all" | "in-progress" | "done" | "new">("all");

  // THE FOLD. One project gets the full-bleed treatment: the one you'd tap
  // next. Resume beats fresh-start beats first-in-grade — and a finished
  // project never leads, or a returning kid lands on a victory lap.
  // ONLY a genuinely in-progress project earns the strip — the design's rule
  // (`hasResume = !!active[0]`). The old fallback chain ended at `quick[0]`,
  // so a child's FIRST EVER visit read "IN PROGRESS · Fix Robo's Rocket ·
  // Step 1 of 7" over a project nobody had opened, and a finished shelf put a
  // completed project under an amber "in progress" tag. Both were lies.
  //
  // Ordered by RECENCY, not catalog order: `updated_at` was already on the
  // server row and simply unused, so the strip used to offer September's
  // half-done lesson instead of the one you were in five minutes ago.
  const recency = (id: string) => Date.parse(serverRow(id)?.updated_at ?? "") || projects[id]?.startedAt || 0;
  // A paid child's hero is their CLASS only: the class lesson they are in, else
  // the next one their teacher opened, else nothing (the waiting card below
  // takes that place). A demo they opened stays in the grid with its badge but
  // never leads: staging QA, 2026-11-03, a paid child who finished her class
  // lesson was greeted by a demo she had opened by accident.
  const classPick = classHero(classList, statusOf, recency);
  const heroEntry =
    mode === "paid"
      ? classPick?.entry
      : quick
          .filter((q) => statusOf(q.lesson.id) === "in-progress")
          .sort((a, b) => recency(b.lesson.id) - recency(a.lesson.id))[0];
  // Every card on the page, class lessons first. Chips, grid and the all-done
  // banner all count THIS list, so a finished class lesson reads "Completed".
  const listed = [...classList, ...quick];
  // A paid child with nothing to start in class is WAITING for the teacher, and
  // Home says so instead of steering them into a demo: a new room opens with no
  // lesson unlocked ("first"), and a child who finished every unlocked lesson
  // waits for the next one ("next") while the room still has locked lessons.
  const classWaiting: "first" | "next" | null =
    mode !== "paid"
      ? null
      : classList.length === 0
        ? "first"
        : !classPick && outline.some((m) => m.lessons.some((l) => !l.open))
          ? "next"
          : null;
  // The hero project KEEPS its card. Removing it meant the thing you are
  // mid-way through had no status badge anywhere in the list, and it made the
  // chip counts disagree with the number of cards on screen.
  const shown = listed.filter((q) => statusFilter === "all" || statusOf(q.lesson.id) === statusFilter);
  // A paid child who finished every open lesson is waiting for the next one
  // (the waiting card), not done with the catalog.
  const allDone = mode !== "paid" && listed.length > 0 && listed.every((q) => statusOf(q.lesson.id) === "done");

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
    ...listed.map((q): GroupState => {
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
                <DemoDoneView lesson={demoLesson} />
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
          ) : (
            <>
              {/* ONE page for teacher and student. The greeting is the whole
               *  top fold — no subtitle, no count pills. The old teacher pill
               *  read "📚 4 modules" while no module shelf existed, which is
               *  the page claiming content it does not show. Grade decides
               *  what is on the page; nothing else needs saying up here. */}
              <div className="greet pg-greet">
                <div style={{ minWidth: 0 }}>
                  <h2>
                    {mode === "teacher"
                      ? `Hey, ${teacherFirst ?? "teacher"}`
                      : `Hey, ${student?.name ?? "coder"}`}
                    {/* The design's sparkle mark, not a 👋 emoji — two 4-point
                     *  stars, pink over mauve. */}
                    <svg className="pg-spark" width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden>
                      <path className="s1" d="M12 2.6l1.9 5.6 5.6 1.9-5.6 1.9L12 17.6l-1.9-5.6L4.5 10.1l5.6-1.9L12 2.6z" fill="#FF2D87" />
                      <path className="s2" d="M19.2 15.4l.85 2.45 2.45.85-2.45.85-.85 2.45-.85-2.45-2.45-.85 2.45-.85.85-2.45z" fill="#cba6f7" />
                    </svg>
                  </h2>
                  {/* Subline — I had deleted this; the design has it, and its
                   *  copy CHANGES when the shelf is untouched. */}
                  <div className="pg-sub">
                    {/* A paid child waiting for the teacher is not told to go
                     *  and pick something else: the waiting card is the answer. */}
                    {classWaiting
                      ? "Your teacher opens your class lessons. Everything you make goes into your portfolio."
                      : listed.every((q) => statusOf(q.lesson.id) === "new")
                        ? "Pick a project and ship something. Everything you make goes into your portfolio."
                        : "Progress saves as you go. Everything you make goes into your portfolio."}
                  </div>
                </div>
              </div>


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
                  {/* The "Your modules" shelf and the COMING SOON teaser cards
                   *  are deliberately gone. With paid off the dashboard they
                   *  rendered as three "NEW MODULE" cards above the real
                   *  content — which read as paid modules and pushed the demo
                   *  projects below the fold. Demo projects are the page now. */}
                  {classWaiting && (
                    <div data-testid="class-waiting" style={{ marginTop: 18 }}>
                      <EmptyState
                        em="⏳"
                        title={
                          classWaiting === "first"
                            ? "Your teacher will open your first lesson soon"
                            : "Your teacher will open your next lesson soon"
                        }
                        body="When they do, it will be right here."
                      />
                    </div>
                  )}
                  <div ref={quickRef}>
                    {/* No section label. There is one section — the projects —
                     *  so naming it is chrome. The old copy ("free one-off
                     *  projects — perfect for a first taste") also framed the
                     *  real product as a trial, which it is not. */}
                    {listed.length > 0 ? (
                      <>
                        {/* ORDER MATTERS and I had it wrong: the design runs
                         *  greeting → strip → all-done banner → chips → grid.
                         *  The chips were rendering ABOVE the strip, so the
                         *  first thing under the greeting was a filter row
                         *  rather than the thing you were told to tap. */}
                        {/* The hero answers "what do I do next". While a
                         *  filter is active the child is BROWSING, not being
                         *  told — and showing an in-progress hero above
                         *  "No finished projects yet" is a screen arguing
                         *  with itself. */}
                        {heroEntry && statusFilter === "all" && (
                          <HeroProject
                            entry={heroEntry}
                            done={false}
                            start={classPick?.entry === heroEntry && classPick.start}
                            name={mode === "teacher" ? null : (student?.name ?? null)}
                            prog={progressOf(heroEntry.lesson.id)}
                          />
                        )}

                        {allDone && (
                          <div className="alldone">
                            <b>All {listed.length} projects complete</b>
                            <span className="m">Replay any of them, or see what's in your portfolio.</span>
                            <Link to="/portfolio">Open portfolio →</Link>
                          </div>
                        )}

                        {/* All four chips, always — the design keeps them fixed
                         *  so the row does not change width as you play. */}
                        <div className="sfilter" role="group" aria-label="Filter projects by status">
                          {(
                            [
                              ["all", "All", listed.length],
                              ["in-progress", "In progress", listed.filter((q) => statusOf(q.lesson.id) === "in-progress").length],
                              ["done", "Completed", listed.filter((q) => statusOf(q.lesson.id) === "done").length],
                              ["new", "Not started", listed.filter((q) => statusOf(q.lesson.id) === "new").length],
                            ] as const
                          ).map(([k, label, n]) => (
                            <button
                              key={k}
                              type="button"
                              className={`schip${statusFilter === k ? " on" : ""}`}
                              aria-pressed={statusFilter === k}
                              onClick={() => setStatusFilter(k)}
                            >
                              {label} <span className="n">{n}</span>
                            </button>
                          ))}
                        </div>

                        {shown.length > 0 ? (
                          <div className="grid-qp">
                            {shown.map((q) => (
                              <QuickCard
                                key={q.lesson.id}
                                entry={q}
                                teacher={mode === "teacher"}
                                status={statusOf(q.lesson.id)}
                                prog={progressOf(q.lesson.id)}
                              />
                            ))}
                          </div>
                        ) : (
                          /* A filter can now legitimately match nothing. It used
                           * to render a bare page with no explanation. */
                          <EmptyState
                            em="🔍"
                            title="Nothing here yet"
                            body={
                              statusFilter === "in-progress"
                                ? "You have not started anything yet. Pick a project and it will show up here."
                                : statusFilter === "done"
                                  ? "No finished projects yet. They land here when you complete one."
                                  : allDone
                                  ? "You have finished every project. Replay any of them any time."
                                  : "Every project is already underway. Nice."
                            }
                          />
                        )}
                      </>
                    ) : mode === "paid" ? null : (
                      // A paid child with nothing open already has the waiting
                      // card above; "demos arrive soon" would be the wrong story.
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

                  {/* Paid modules, teacher only, BELOW the projects.
                   *
                   *  The old "Your modules" shelf was removed on purpose (see
                   *  the note above): it sat ABOVE the demo projects, pushed
                   *  them under the fold, and advertised modules that had no
                   *  lessons in them. Both objections were about that shelf,
                   *  not about modules existing — so this is the other
                   *  arrangement: last on the page, a plain row of links. A
                   *  module whose lessons are all still coming soon shows as
                   *  a muted "coming soon" link to its outline (Suneet,
                   *  2026-10-29), never as a count of lessons it doesn't have.
                   *  Students never see it; they reach paid lessons through a
                   *  room, never by browsing. */}
                  {/* A paid child's class modules: every available module for
                   *  the room, each lesson open (a link) or locked (plain text,
                   *  never a link, so a locked lesson cannot be entered from
                   *  here). The teacher unlocks lessons one by one. */}
                  {outline.length > 0 && (
                    <div className="mshelf" data-testid="class-outline">
                      <div className="mshelf-h">Your class modules</div>
                      <div className="mshelf-row">
                        {outline.map((m) => {
                          const n = m.lessons.filter((l) => l.open).length;
                          return (
                            <div key={m.module.id} className="mshelf-card" data-module={m.module.id}>
                              <span className="mshelf-t">{m.module.title}</span>
                              <span className="mshelf-m">
                                {n === 0
                                  ? "Your teacher opens these lessons"
                                  : `${n} of ${m.lessons.length} lesson${m.lessons.length === 1 ? "" : "s"} open`}
                              </span>
                              <ol style={{ margin: "6px 0 0", paddingLeft: 18, display: "grid", gap: 3, fontSize: 13 }}>
                                {m.lessons.map(({ lesson, open }) => (
                                  <li key={lesson.id}>
                                    {open ? (
                                      <Link
                                        to={`/projects/${lesson.id}`}
                                        onClick={(e) => projectClickClearsRoom(e, `/projects/${lesson.id}`)}
                                        data-open={lesson.id}
                                      >
                                        {lesson.title}
                                      </Link>
                                    ) : (
                                      <span aria-disabled="true" data-locked={lesson.id} style={{ color: "var(--muted)" }}>
                                        🔒 {lesson.title}
                                      </span>
                                    )}
                                  </li>
                                ))}
                              </ol>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {mode === "teacher" && groups.length + soonModules.length > 0 && (
                    <div className="mshelf">
                      <div className="mshelf-h">Modules</div>
                      <div className="mshelf-row">
                        {groups.map((g) => {
                          // Plain count of the lessons this teacher can open (the
                          // module page marks the ones students cannot open yet).
                          const n = g.lessons.length;
                          return (
                            <Link key={g.id} to={`/modules/${g.id}`} className="mshelf-card">
                              <span className="mshelf-t">{g.title}</span>
                              <span className="mshelf-m">
                                Grade {g.gradeBand} · {n} lesson{n === 1 ? "" : "s"}
                              </span>
                            </Link>
                          );
                        })}
                        {soonModules.map((m) => (
                          <Link key={m.id} to={`/modules/${m.id}`} className="mshelf-card" style={{ opacity: 0.7 }}>
                            <span className="mshelf-t">{m.title}</span>
                            <span className="mshelf-m">Grade {m.gradeBand} · 🔒 coming soon</span>
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}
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

/* ==================== THE FOLD — one project, full-bleed ====================
 *  The old top fold was a greeting, a subtitle, two count pills and a filter
 *  row: five bands of chrome that answered nothing. This answers the only
 *  question anyone opens this page with — what do I do right now — with a
 *  real project rather than a claim about the catalog. Identical for teacher
 *  and student, which is the whole point of one page. */
function HeroProject({
  entry,
  done,
  start = false,
  name,
  prog,
}: {
  entry: QuickEntry;
  done: boolean;
  /** A class lesson the teacher opened that the child has not started yet. */
  start?: boolean;
  /** Student's first name, or null for a teacher (no second-person copy). */
  name: string | null;
  prog: { done: number; total: number; pct: number; step: number };
}) {
  const { lesson } = entry;
  const path = `/projects/${lesson.id}`;
  const kicker = start ? "Your class lesson" : "Pick up where you left off";
  const cta = start ? "▶ Start" : "▶ Keep going";
  return (
    <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="rstrip">
      {/* Exact port: 320px art column, a 90deg scrim fading to near-opaque
       *  INSIDE the art box (so it blends into the panel rather than ending on
       *  a hard edge), centred copy, and the CTA in its own right-hand column. */}
      <div className="rs-art">
        <CoverArt lesson={lesson} course={entry.course} size="lg" />
        <div className="rs-scrim" />
        <span className="rs-tag">{start ? "New" : "In progress"}</span>
      </div>
      <div className="rs-body">
        <div className="rs-kick">{kicker}</div>
        <b className="rs-title">{lesson.title}</b>
        <div className="rs-next">
          {`Next up: step ${prog.step} of ${prog.total}`}
        </div>
        {prog.total > 0 && (
          <div className="rs-bar">
            <div className="t">
              <i style={{ width: `${done ? 100 : prog.pct}%` }} />
            </div>
            <span className="l">
              Step {prog.step} <span>of {prog.total}</span>
            </span>
          </div>
        )}
      </div>
      <div className="rs-ctaw">
        <span className="rs-cta">{cta}</span>
      </div>
    </Link>
  );
}

/* ==================== CARD TYPE 3 — QUICK PROJECT (demo) ==================== */
function QuickCard({
  entry,
  teacher,
  status = "new",
  prog,
}: {
  entry: QuickEntry;
  teacher?: boolean;
  status?: Status;
  prog?: { done: number; total: number; pct: number; step: number };
}) {
  const { lesson, gradeBand } = entry;
  const mins = lesson.estimatedMinutes;
  const path = `/projects/${lesson.id}`;
  // Every card carries its own state. A card that says "Play" on a project you
  // finished yesterday is the page forgetting what you did.
  const ctaGlyph = status === "done" ? "↻" : "▶";
  const ctaLabel = status === "done" ? "Replay" : status === "in-progress" ? "Resume" : "Play";
  const card = (
    <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="qp">
      <div className="qp-cover">
        <CoverArt lesson={lesson} course={entry.course} />
        <div className="grad" />
        {/* No "Demo" badge here: the section is already titled "Demo projects",
         *  and the card used to say it three times (badge + "free to try" +
         *  a "Demo project" footer label). Say it once, at the section. */}
        {status === "done" && <span className="qp-badge done">✓ COMPLETED</span>}
        {status === "in-progress" && <span className="qp-badge prog">IN PROGRESS</span>}
        {/* Grade + duration are both ATTRIBUTES of the lesson, so they read
         *  as one pair bottom-left: grade first and slightly stronger (it is
         *  what a teacher filters on), duration second and muted. Status is a
         *  STATE, so it stays alone top-left as the only coloured badge — and
         *  clearing the top-right corner stops the illustration being boxed
         *  in on every side. */}
        <span className="qp-facts">
          <span className="qp-grade">{bandLabel(lesson.ageBand ?? gradeBand)}</span>
          {mins ? <span className="qp-time">~{mins} min</span> : null}
        </span>
      </div>
      <div className="qp-body">
        <div className="qp-title">{lesson.title}</div>
        <div className="qp-hook clamp2">{lesson.subtitle ?? " "}</div>
        {/* Concepts are PLAIN TEXT joined by middots, not pills — the design
         *  keeps them quiet so they inform without competing with the title.
         *  Non-breaking space when there are none, so every card's body is
         *  the same height and the footers line up across the grid. */}
        <div className="qp-concepts">
          {conceptTitles(lesson).slice(0, 3).join(" · ") || " "}
        </div>
        <div className="qp-foot">
          <div className="qp-metawrap">
            <span className="qp-meta">
              {status === "done"
                ? `All ${prog?.total ?? lesson.taskCount} steps done`
                : status === "in-progress" && prog
                  ? `Step ${prog.step} of ${prog.total}`
                  : `${lesson.taskCount} steps`}
            </span>
            {/* The rail is ALWAYS rendered — an empty track when nothing is
             *  started — so every footer is the same height and the CTAs align
             *  across the row. */}
            <span className="qp-rail">
              <i
                className={status === "done" ? "ok" : ""}
                style={{ width: `${status === "done" ? 100 : status === "in-progress" ? (prog?.pct ?? 0) : 0}%` }}
              />
            </span>
          </div>
          <span className={`qp-cta${status === "done" ? " replay" : status === "in-progress" ? " resume" : ""}`}>
            <span className="g" aria-hidden>{ctaGlyph}</span>
            {ctaLabel}
          </span>
        </div>
      </div>
    </Link>
  );
  if (!teacher) return card;
  // Teacher-only second action, kept OUTSIDE the card's <Link> (valid markup,
  // and the card's own play tap stays exactly as it was): a quiet ghost link
  // into the teacher's real classroom loop — a new demo room pre-aimed at this
  // project. /rooms reads the project + new params.
  // NOTE: the teacher-only "Run with a class →" action used to hang off every
  // card here. Removed: teacher and student now see ONE page, and an action
  // only one of them can use breaks that the moment a card is shared or
  // projected. Creating a room already lives in /rooms, prefilled.
  return card;
}

/* ==================== module detail — hero + the PATH ==================== */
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
      <section className="land" style={{ gridTemplateColumns: "1fr" }}>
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
      </section>
    </>
  );
}

/* ==================== DEMO — finished → enroll showcase ==================== *
 *  Reached only when the demo project is finished (local completedAt). A
 *  celebration banner + an outbound-only enroll nudge, and nothing after it:
 *  enrolling happens only via the outbound link (BrightCHAMPS owns commerce;
 *  no checkout here).
 */
function DemoDoneView({ lesson }: { lesson: Lesson }) {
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
      {/* No "What's next" after the enroll nudge. It could only ever say
       *  "{Grade} modules are coming soon" (paid lessons are off the dashboard
       *  until real paid onboarding exists), a dead end that also told a demo
       *  child to "ask your teacher what your class unlocks next". The screen
       *  ends on the one real next step: a grown-up and See plans. */}
    </>
  );
}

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
