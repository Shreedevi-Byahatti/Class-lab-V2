import { Link } from "react-router-dom";
import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";
import {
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
import { apiPlayHello } from "@/lib/api";
import { gradeLabel, GRADE_OPTIONS, gradeToBand } from "@/lib/grade";
// The approved Projects mock (client/public/projects-design.html, dark v4)
// transplanted + scoped under `.pd-root`. All markup below reuses the mock's
// exact class names so the design renders byte-for-byte, driven by REAL
// catalog data + the real session/progress wiring.
import "./projectsDesign.css";

type Status = "new" | "in-progress" | "done";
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
 *  Art helpers. Lessons carry at most one thumbnail; when it's missing
 *  (or 404s) the tile shows a concept-tinted CSS gradient — never a
 *  broken <img>.
 * ------------------------------------------------------------------ */
const DEFAULT_GRAD = "linear-gradient(135deg,#4c4770,#2a2742)";
/** concept TITLE → fallback gradient; unknown concepts fall to DEFAULT. */
const LGRAD: Record<string, string> = {
  Commands: "linear-gradient(135deg,#89b4fa,#b4befe)",
  Sequencing: "linear-gradient(135deg,#74c7ec,#89b4fa)",
  Loops: "linear-gradient(135deg,#cba6f7,#f5c2e7)",
  Decisions: "linear-gradient(135deg,#a6e3a1,#94e2d5)",
  Conditionals: "linear-gradient(135deg,#a6e3a1,#94e2d5)",
  Events: "linear-gradient(135deg,#94e2d5,#89b4fa)",
  Variables: "linear-gradient(135deg,#f9e2af,#fab387)",
  Nesting: "linear-gradient(135deg,#b4befe,#cba6f7)",
  Debugging: "linear-gradient(135deg,#f38ba8,#cba6f7)",
  Data: "linear-gradient(135deg,#89b4fa,#94e2d5)",
  Charts: "linear-gradient(135deg,#74c7ec,#b4befe)",
  Fractions: "linear-gradient(135deg,#fab387,#f38ba8)",
  Halves: "linear-gradient(135deg,#fab387,#f9e2af)",
  Quarters: "linear-gradient(135deg,#f9e2af,#fab387)",
  Prompts: "linear-gradient(135deg,#cba6f7,#89b4fa)",
  Synthesis: "linear-gradient(135deg,#f38ba8,#fab387)",
};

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
function conceptGradient(titles: string[]): string {
  return LGRAD[titles[0]] ?? DEFAULT_GRAD;
}
function lessonGradient(lesson?: Lesson): string {
  return conceptGradient(conceptTitles(lesson));
}

/** The mock's img() helper: covers hide themselves on load error so the
 *  container's gradient shows instead of a broken image. */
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
  useEffect(() => {
    const token = getStudentToken();
    if (!token) return;
    apiPlayHello(token)
      .then((r) => {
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

  // Teacher catalog filters (the mock's teacherBar selects). Both default to
  // All; they filter the catalog in place — same cards, same CTAs as a student.
  const [courseFilter, setCourseFilter] = useState<string>("all");
  const [gradeFilter, setGradeFilter] = useState<string>("all");
  const filterGrade = gradeFilter === "all" ? null : Number(gradeFilter);

  // Catalog ↔ module-detail view (component state only — no router changes).
  const [openModuleId, setOpenModuleId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    scrollRef.current?.scrollTo(0, 0);
  }, [openModuleId]);

  // Local per-lesson progress → status. Kept EXACTLY as before (no new progress
  // endpoint): "new" = no progress (not merely "no entry").
  const hasProgress = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };
  const statusOf = (id: string): Status =>
    projects[id]?.completedAt ? "done" : hasProgress(id) ? "in-progress" : "new";

  // Demo mode: the single project the room's play-link points to.
  const demoLesson = mode === "demo" && student ? getLesson(student.projectId) : undefined;
  // A FINISHED demo (local completedAt) flips the demo surface from the
  // single-project screen to the enroll showcase (DemoDoneView).
  const demoCompleted = Boolean(demoLesson && projects[demoLesson.id]?.completedAt);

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

  // Grade-specific "coming soon" copy — shown when a paid student's grade maps
  // to no paid curriculum (e.g. a Grade-5 paid student). gradeLabel("") guards
  // the degenerate null case so we never print "Your  …".
  const gradeName = gradeLabel(mode === "paid" ? (student?.grade ?? null) : null);
  const comingSoonTitle = gradeName
    ? `Your ${gradeName} content is coming soon`
    : "Your content is coming soon";
  const comingSoonBody = gradeName
    ? `We're still building the ${gradeName} journey — check back soon.`
    : "We're still building this content — check back soon.";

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
            demoLesson ? (
              demoCompleted ? (
                <DemoDoneView lesson={demoLesson} grade={student?.grade ?? null} />
              ) : (
                <DemoProjectView lesson={demoLesson} studentName={student?.name ?? "coder"} />
              )
            ) : (
              <EmptyState
                title="No project to play yet"
                body="This room doesn't have a project set up. Ask your teacher for a fresh play link."
              />
            )
          ) : detailGroup ? (
            <ModuleDetail
              group={detailGroup}
              statusOf={statusOf}
              isLocked={isLocked}
              projects={projects}
              onBack={() => setOpenModuleId(null)}
            />
          ) : (
            <>
              <div className="greet">
                <div>
                  <h2 className="hero">
                    {mode === "teacher" ? "Hey there 👋" : `Hey, ${student?.name ?? "coder"} 👋`}
                  </h2>
                  <div className="sub">
                    {mode === "teacher"
                      ? "Everything your class can build — browse by course or grade."
                      : "Pick up where you left off, or start a new world."}
                  </div>
                </div>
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
              </div>

              {mode === "teacher" && (
                <div className="tchbar">
                  <span className="lead">🎓 Teacher</span>
                  <span className="select">
                    <select
                      aria-label="Course"
                      value={courseFilter}
                      onChange={(e) => setCourseFilter(e.target.value)}
                    >
                      <option value="all">Course: All</option>
                      {getCourses().map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.title}
                        </option>
                      ))}
                    </select>
                  </span>
                  <span className="select">
                    <select
                      aria-label="Grade"
                      value={gradeFilter}
                      onChange={(e) => setGradeFilter(e.target.value)}
                    >
                      <option value="all">Grade: All</option>
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={String(g)}>
                          {gradeLabel(g)}
                        </option>
                      ))}
                    </select>
                  </span>
                  <span className="hint">Browse any grade — a student sees only their own.</span>
                </div>
              )}

              {heroPick && (
                <ContinueHero
                  lesson={heroPick.lesson}
                  lessonNo={heroPick.lessonNo}
                  next={heroPick.next}
                  state={projects[heroPick.lesson.id]}
                />
              )}

              <SecLabel t="Your worlds" h="multi-lesson adventures — your progress saves as you go" />
              {groups.length > 0 ? (
                <div className="grid-mods">
                  {groups.map((g) => (
                    <ModuleCard
                      key={g.id}
                      group={g}
                      statusOf={statusOf}
                      onOpen={() => setOpenModuleId(g.id)}
                    />
                  ))}
                </div>
              ) : mode === "teacher" ? (
                <div className="empty">No worlds for this grade yet.</div>
              ) : !paidCurriculum ? (
                <EmptyState title={comingSoonTitle} body={comingSoonBody} />
              ) : (
                <EmptyState
                  title="Your class content is coming soon"
                  body="Your teacher hasn't set up your lessons here yet — check back soon."
                />
              )}

              <SecLabel t="Quick projects to try" h="free one-off builds — perfect for a first taste" />
              {quick.length > 0 ? (
                <div className="grid-qp">
                  {quick.map((q) => (
                    <QuickCard key={q.lesson.id} entry={q} />
                  ))}
                </div>
              ) : (
                <div className="empty">No quick projects for this grade yet.</div>
              )}
            </>
          )}
        </div>
      </div>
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
  const title = lessonNo != null ? `Lesson ${lessonNo} · ${lesson.title}` : lesson.title;
  return (
    <>
      <SecLabel t="Jump back in" h="you stopped mid-lesson — pick up right where you left off" />
      <section className="cont">
        <div className="cont-cover" style={{ background: lessonGradient(lesson) }}>
          <ArtImg src={lesson.thumbnail} alt={lesson.title} />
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
      <div className="mod-art" style={{ background: lessonGradient(artLesson) }}>
        <ArtImg src={artLesson?.thumbnail} alt={group.title} />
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

/* ==================== CARD TYPE 3 — QUICK PROJECT (demo) ==================== */
function QuickCard({ entry }: { entry: QuickEntry }) {
  const { lesson, gradeBand } = entry;
  const mins = lesson.estimatedMinutes;
  const path = `/projects/${lesson.id}`;
  return (
    <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="qp">
      <div className="qp-cover" style={{ background: lessonGradient(lesson) }}>
        <ArtImg src={lesson.thumbnail} alt={lesson.title} />
        <div className="grad" />
        <span className="qp-demo">Demo</span>
        {mins ? <span className="qp-time">▶ ~{mins} min</span> : null}
      </div>
      <div className="qp-body">
        <div className="qp-title">{lesson.title}</div>
        <div className="qp-meta">{bandLabel(gradeBand)} · free to try</div>
        {lesson.subtitle && <div className="qp-hook clamp2">{lesson.subtitle}</div>}
        <div className="qp-foot">
          <span className="lab">Quick project</span>
          <span className="btn sm">▶ Play</span>
        </div>
      </div>
    </Link>
  );
}

/* ==================== module detail — hero + the PATH ==================== */
function ModuleDetail({
  group,
  statusOf,
  isLocked,
  projects,
  onBack,
}: {
  group: ModuleGroup;
  statusOf: (id: string) => Status;
  isLocked: (id: string) => boolean;
  projects: ProjectsMap;
  onBack: () => void;
}) {
  const lessons = group.lessons;
  const total = lessons.length;
  const doneCount = lessons.filter((l) => statusOf(l.id) === "done").length;
  const pct = total ? Math.round((doneCount / total) * 100) : 0;

  // Row states: the first non-locked "new" lesson is the frontier ("next" —
  // you are here); later new lessons are "todo"; done/in-progress/locked map 1:1.
  const firstNewId = lessons.find((l) => !isLocked(l.id) && statusOf(l.id) === "new")?.id;
  const kindOf = (l: Lesson): RowKind =>
    isLocked(l.id)
      ? "locked"
      : statusOf(l.id) === "done"
        ? "done"
        : statusOf(l.id) === "in-progress"
          ? "prog"
          : l.id === firstNewId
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

  // Hero CTA: resume the in-progress lesson, else start the frontier, else
  // (everything done) replay from the top. All-locked → no CTA.
  const resume = lessons.find((l) => kindOf(l) === "prog") ?? lessons.find((l) => kindOf(l) === "next");
  const replay = !resume ? lessons.find((l) => !isLocked(l.id)) : undefined;
  const target = resume ?? replay;
  const targetPath = target ? `/projects/${target.id}` : null;
  const ctaLabel = resume
    ? statusOf(resume.id) === "in-progress"
      ? `▶ Continue Lesson ${lessons.indexOf(resume) + 1}`
      : `▶ Start Lesson ${lessons.indexOf(resume) + 1}`
    : replay
      ? "↺ Replay"
      : null;

  return (
    <>
      <div className="crumb">
        <button className="back" onClick={onBack}>
          ← All projects
        </button>
        <span className="path-c">
          Projects <b>/</b> Modules <b>/</b> <b>{group.title}</b>
        </span>
      </div>
      <section className="mhero">
        <div className="mhero-art" style={{ background: lessonGradient(artLesson) }}>
          <ArtImg src={artLesson?.thumbnail} alt={group.title} />
        </div>
        <div className="mhero-scrim" />
        <div className="mhero-in">
          <div className="mod-kick">
            Module · {total} lessons · {bandLabel(group.gradeBand)}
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
            <span className="cnt">
              {doneCount}
              <s>/{total} done</s>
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
        t="The path"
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
  open,
  onToggle,
}: {
  lesson: Lesson;
  n: number;
  kind: RowKind;
  state: ProjectState;
  open: boolean;
  onToggle: () => void;
}) {
  const concept = conceptTitles(lesson)[0];
  const mins = lesson.estimatedMinutes;
  const path = `/projects/${lesson.id}`;
  const doneSteps = state?.completedTaskIds?.length ?? 0;
  const totalSteps = lesson.taskCount || 0;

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
      <span className="lstatus here">● You are here</span>
    ) : kind === "locked" ? (
      <span className="lstatus locked">🔒 Your teacher will unlock this in class</span>
    ) : (
      <span className="lstatus todo">○ Up next</span>
    );

  const ctaClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    projectClickClearsRoom(e, path);
  };
  const cta =
    kind === "done" ? (
      <Link to={path} onClick={ctaClick} className="btn green sm">
        Replay ↺
      </Link>
    ) : kind === "prog" ? (
      <Link to={path} onClick={ctaClick} className="btn sm">
        ▶ Resume
      </Link>
    ) : kind === "next" ? (
      <Link to={path} onClick={ctaClick} className="btn sm">
        ▶ Start
      </Link>
    ) : kind === "todo" ? (
      <Link to={path} onClick={ctaClick} className="btn soft sm">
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
        <div className="thumb" style={{ background: lessonGradient(lesson) }}>
          <ArtImg src={lesson.thumbnail} alt={lesson.title} />
        </div>
        <div className="lesson-body">
          <div className="lesson-title">
            Lesson {n} · {lesson.title}
          </div>
          <div className="lesson-tags">
            {concept && <span className="chip-c">{concept}</span>}
            {status}
            {mins ? <span className="ldur">⏱ {mins} min</span> : null}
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
        <div className="sub-title">What's inside this lesson</div>
        <div className="sub-rail">
          <SubRail kind={kind} />
        </div>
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

/* ==================== DEMO — single linked project ==================== */
function DemoProjectView({ lesson, studentName }: { lesson: Lesson; studentName: string }) {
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
  return (
    <>
      <div className="greet">
        <div>
          <h2 className="hero">Ready to code, {studentName}? 🚀</h2>
          <div className="sub">Your teacher picked this project for you — jump straight in.</div>
        </div>
      </div>
      <section className="land" style={learn.length ? undefined : { gridTemplateColumns: "1fr" }}>
        <div className="stage" style={{ background: lessonGradient(lesson) }}>
          <ArtImg src={lesson.thumbnail} alt={lesson.title} />
          <div className="scrim" />
          <div className="in">
            <div className="k">{kicker}</div>
            <h3>{lesson.title}</h3>
            {lesson.subtitle && <p>{lesson.subtitle}</p>}
            <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="btn lg">
              ▶ Play now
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
                ▶ Start {lesson.title}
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
  // Resolve the paid curriculum for the demo student's grade band; when the
  // grade maps to no band (today only Grades 1-2 have paid content), fall back
  // to the sole paid curriculum so the showcase still has a catalog to tease.
  const paidCurricula = getCurricula().filter((c) => c.audience === "paid");
  const band = gradeToBand(grade);
  const curriculum =
    (band == null ? undefined : paidCurricula.find((c) => c.gradeBand === band)) ??
    paidCurricula[0];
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
        <div className="bg" style={{ background: lessonGradient(lesson) }}>
          <ArtImg src={lesson.thumbnail} alt={lesson.title} />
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
            Full worlds, saved progress, badges and fresh projects every week. Ask a grown-up to
            set you up.
          </p>
        </div>
        <a className="btn" href="https://brightchamps.com" target="_blank" rel="noreferrer">
          See plans →
        </a>
      </section>
      {groups.length > 0 && (
        <>
          <SecLabel t="What enrolling unlocks" h="a peek at the worlds waiting for you" />
          <div className="grid-mods">
            {groups.map((g) => (
              <LockedModuleCard key={g.id} group={g} />
            ))}
          </div>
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
      <div className="mod-art" style={{ background: lessonGradient(artLesson) }}>
        <ArtImg src={artLesson?.thumbnail} alt={group.title} />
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

/** Graceful fallback (missing demo project, empty curriculum, empty catalog). */
function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty">
      <div style={{ fontSize: 30, marginBottom: 8 }} aria-hidden>
        🚀
      </div>
      <div style={{ fontSize: 16, color: "var(--text)", fontWeight: 800, marginBottom: 6 }}>
        {title}
      </div>
      <div style={{ fontWeight: 600 }}>{body}</div>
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
