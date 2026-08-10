import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useStore } from "@/store";
import {
  getCurricula,
  getModules,
  getLesson,
  getConcept,
  isStudentVisible,
  courseOf,
  type Lesson,
} from "@/lib/catalog";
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
// The approved Projects mock (client/public/projects-design.html) transplanted
// verbatim + scoped under `.pd-root`. All markup below reuses the mock's exact
// class names so the design renders byte-for-byte, driven by REAL catalog data.
import "./projectsDesign.css";

type Status = "new" | "in-progress" | "done";
/** A module + its student-visible lessons, in authored (lessonIds) order. */
type ModuleGroup = { id: string; title: string; lessons: Lesson[] };
type ProjectState = ReturnType<typeof useStore.getState>["projects"][string] | undefined;

/* ------------------------------------------------------------------ *
 *  Design helpers — ported from the mock's <script> render functions
 *  (lgrad / img / pad / stars) but fed by the real catalog.
 * ------------------------------------------------------------------ */
const DEFAULT_GRAD = "linear-gradient(135deg,#4c4770,#2a2742)";
/** concept TITLE → fallback gradient (shown when a lesson has no thumbnail).
 *  Copied verbatim from the mock's `lgrad`; unknown concepts fall to DEFAULT. */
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

function pad(n: number): string {
  return (n < 10 ? "0" : "") + n;
}
function conceptTitles(lesson?: Lesson): string[] {
  if (!lesson) return [];
  return lesson.concepts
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
function rowDelay(i: number): React.CSSProperties {
  return { animationDelay: `${Math.min(i * 0.05, 0.45).toFixed(2)}s` };
}

/** The mock's `img()` helper: an art tile with an optional lazy image over a
 *  gradient. When `grad` is omitted the CSS default (`.hero .art`) shows. */
function Art({ src, alt, grad }: { src?: string | null; alt?: string; grad?: string }) {
  return (
    <div className="art" style={grad ? { background: grad } : undefined}>
      {src ? (
        <img
          src={src}
          loading="lazy"
          alt={alt ?? ""}
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = "none";
          }}
        />
      ) : null}
    </div>
  );
}
function LockSvg() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect x="5" y="11" width="14" height="9" rx="2" />
      <path d="M8 11V8a4 4 0 0 1 8 0v3" />
    </svg>
  );
}

/** Module-card status vocabulary (mock WSTATE). */
const WSTATE: Record<"inprogress" | "completed" | "notstarted", { cls: string; label: string }> = {
  inprogress: { cls: "amber", label: "● IN PROGRESS" },
  completed: { cls: "green", label: "✓ COMPLETED" },
  notstarted: { cls: "grey", label: "○ NOT STARTED" },
};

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

  // Teacher grade-preview: with no student session, the teacher first picks a
  // grade, then sees the EXACT enrolled-student view for it. null = nothing
  // picked yet → show the grade gate. Component state only, no server round-trip
  // (the catalog is entirely client-side).
  const [previewGrade, setPreviewGrade] = useState<number | null>(null);

  // Three viewer modes, driven off the session:
  //   demo    — a demo student (type !== "paid"): ONE linked project, always open
  //   paid    — a paid classroom student: their curriculum's modules, with locks
  //   teacher — no student session (teacher/admin): the catalog, published, no locks
  const mode: "demo" | "paid" | "teacher" =
    student == null ? "teacher" : student.type === "paid" ? "paid" : "demo";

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
  const demoState = demoLesson ? projects[demoLesson.id] : undefined;
  const demoCompleted = Boolean(demoState?.completedAt);

  // Paid / teacher modes: resolve the paid curriculum for the RELEVANT grade,
  // then list its modules → visible lessons.
  //   • paid    → the student's own grade (student.grade)
  //   • teacher → the grade the teacher picked to preview (previewGrade)
  // A grade maps to a curriculum band via gradeToBand(); today only "1-2" has a
  // paid curriculum, so any other grade resolves to none → a grade-specific
  // "coming soon" state. Back-compat: a paid student whose grade isn't in the
  // session yet (null) still sees the sole paid curriculum, exactly as before.
  const catalogGrade: number | null =
    mode === "paid" ? (student?.grade ?? null) : previewGrade;
  const paidCurricula = getCurricula({ course: "coding" }).filter((c) => c.audience === "paid");
  const band = gradeToBand(catalogGrade);
  let paidCurriculum = band == null ? undefined : paidCurricula.find((c) => c.gradeBand === band);
  if (!paidCurriculum && mode === "paid" && catalogGrade == null) {
    paidCurriculum = paidCurricula[0];
  }
  const moduleGroups: ModuleGroup[] =
    mode === "demo" || !paidCurriculum ? [] : moduleGroupsFor(paidCurriculum.id);

  // Locks: only a PAID student has them; a lesson not in `unlocked` is locked.
  const unlockedSet = new Set(student?.unlocked ?? []);
  const isLocked = (id: string) => mode === "paid" && !unlockedSet.has(id);

  // "Pick up where you left off": the most-recent in-progress, non-locked lesson
  // (paid journey only). Demo has its own focused Play CTA; teacher has no
  // enrolment progress, so no continue hero.
  const allLessons = moduleGroups.flatMap((g) => g.lessons);
  const inProgressLessons = allLessons.filter(
    (l) => !projects[l.id]?.completedAt && hasProgress(l.id) && !isLocked(l.id),
  );
  const mostRecentLesson =
    mode === "paid"
      ? inProgressLessons
          .slice()
          .sort((a, b) => (projects[b.id]?.startedAt ?? 0) - (projects[a.id]?.startedAt ?? 0))[0]
      : undefined;
  const nextLesson = mostRecentLesson ? findNext(moduleGroups, mostRecentLesson) : undefined;

  // Grade-specific "coming soon" copy — shown when a grade maps to no paid
  // curriculum (e.g. a Grade-5 paid student, or the teacher previewing Grade 3).
  // gradeLabel("") guards the degenerate null case so we never print "Your  …".
  const gradeName = gradeLabel(catalogGrade);
  const comingSoonTitle = gradeName
    ? `Your ${gradeName} content is coming soon`
    : "Your content is coming soon";
  const comingSoonBody = gradeName
    ? `We're still building the ${gradeName} journey — check back soon.`
    : "We're still building this content — check back soon.";

  return (
    <div className="pd-root">
      <div className="grain" aria-hidden="true" />
      <div className="pd-scroll">
        <div className="wrap">
          {mode === "teacher" && previewGrade == null ? (
            // Teacher, no grade chosen yet: the mock's grade gate (teacherGate()).
            <TeacherGradeGate onPick={setPreviewGrade} />
          ) : mode === "demo" ? (
            demoLesson ? (
              demoCompleted ? (
                <DemoDoneView
                  lesson={demoLesson}
                  state={demoState}
                  grade={student?.grade ?? null}
                />
              ) : (
                <DemoProjectView lesson={demoLesson} />
              )
            ) : (
              <EmptyState
                title="No project to play yet"
                body="This room doesn't have a project set up. Ask your teacher for a fresh play link."
              />
            )
          ) : (
            <>
              {/* Teacher preview: a persistent grade switcher (the mock's
                  controlBar()), then the SAME enrolled-student view below. */}
              {mode === "teacher" && (
                <TeacherPreviewBar grade={previewGrade!} onPick={setPreviewGrade} />
              )}
              {!paidCurriculum ? (
                // The chosen/enrolled grade maps to no paid curriculum yet.
                <EmptyState title={comingSoonTitle} body={comingSoonBody} />
              ) : moduleGroups.length === 0 ? (
                // Curriculum exists but has no student-visible lessons.
                <EmptyState
                  title={mode === "paid" ? "Your class content is coming soon" : "No published lessons yet"}
                  body={
                    mode === "paid"
                      ? "Your teacher hasn't set up your lessons here yet — check back soon."
                      : "There are no published lessons in the catalog to show right now."
                  }
                />
              ) : (
                <>
                  {mostRecentLesson && (
                    <ContinueHero
                      lesson={mostRecentLesson}
                      state={projects[mostRecentLesson.id]}
                      nextLesson={nextLesson}
                    />
                  )}
                  {moduleGroups.map((group) => (
                    <ModuleSection
                      key={group.id}
                      group={group}
                      mode={mode}
                      statusOf={statusOf}
                      isLocked={isLocked}
                      projects={projects}
                    />
                  ))}
                </>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

/** The lesson immediately after `lesson` in its module (for the hero's "Up next"). */
function findNext(groups: ModuleGroup[], lesson: Lesson): Lesson | undefined {
  for (const g of groups) {
    const idx = g.lessons.findIndex((l) => l.id === lesson.id);
    if (idx >= 0) return g.lessons[idx + 1];
  }
  return undefined;
}

/** A curriculum's modules → their student-visible lessons in authored order,
 *  dropping empty modules. Shared by the paid/teacher catalog and the demo-done
 *  enroll showcase. */
function moduleGroupsFor(curriculumId: string): ModuleGroup[] {
  return getModules(curriculumId)
    .map((module) => ({
      id: module.id,
      title: module.title,
      // Preserve authored lessonIds order; keep only student-visible (published)
      // lessons — teacher-preview/draft lessons never list.
      lessons: module.lessonIds
        .map((id) => getLesson(id))
        .filter((l): l is Lesson => Boolean(l))
        .filter((l) => isStudentVisible(l.id)),
    }))
    .filter((g) => g.lessons.length > 0);
}

/* ============================ DEMO ============================ *
 *  The mock's demoProjectView: cinematic hero + "What you'll learn"
 *  concept strip + a "Peek inside" tile gallery. One project, no list.
 */
function DemoProjectView({ lesson }: { lesson: Lesson }) {
  const conceptT = conceptTitles(lesson);
  const minutes = lesson.estimatedMinutes ?? 0;
  const subject = courseOf(lesson.id)?.title ?? "Coding";
  const path = `/projects/${lesson.id}`;
  // Real lessons carry a single thumbnail, not a 3-shot gallery — so the "Peek
  // inside" strip shows the thumbnail (if any) on the first tile and concept
  // gradient swatches on the rest, matching the mock's tile layout.
  const gradFor = (i: number) => LGRAD[conceptT[i]] ?? DEFAULT_GRAD;

  return (
    <>
      <section className="hero anim" style={{ minHeight: 432 }}>
        <Art src={lesson.thumbnail} alt={lesson.title} />
        <div className="heroscrim" />
        <div className="herobody">
          <div className="eyebrow">Demo project</div>
          <h1 className="htitle">{lesson.title}</h1>
          {lesson.subtitle && <p className="upnext">{lesson.subtitle}</p>}
          {conceptT.length > 0 && (
            <div className="tpills">
              {conceptT.map((c) => (
                <span className="cpill" key={c}>
                  {c}
                </span>
              ))}
            </div>
          )}
          <div className="hmeta">
            ⏱ ~{minutes} min <i>·</i> {subject}
          </div>
        </div>
        <div className="heroaction">
          <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="ctaBtn">
            ▶ Play
          </Link>
        </div>
      </section>

      {conceptT.length > 0 && (
        <div className="ccstrip anim" style={{ marginTop: 22 }}>
          <span className="cclabel">What you'll learn</span>
          <div className="ccchips">
            {conceptT.map((c) => (
              <span className="ccard" key={c}>
                {c}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="sect">
        <div>
          <h2>Peek inside</h2>
          <span className="desc">A look at the project you'll play</span>
        </div>
      </div>
      <div className="grid3">
        {[0, 1, 2].map((i) => (
          <div className="shot anim" key={i} style={rowDelay(i)}>
            <Art
              src={i === 0 ? lesson.thumbnail : undefined}
              alt={lesson.title}
              grad={gradFor(i)}
            />
          </div>
        ))}
      </div>
    </>
  );
}

/* ==================== DEMO: finished → enroll showcase ==================== *
 *  The mock's demoDoneView: a celebration hero + an "Unlock the full year" CTA,
 *  then the paid grade catalog shown as LOCKED preview cards. Reached only when
 *  the demo project is finished (completedAt). This is a SHOWCASE — the cards
 *  never navigate, and enrolling points OUT to BrightCHAMPS (design-only: no
 *  checkout, price, or SKU — BrightCHAMPS owns commerce).
 */
function DemoDoneView({
  lesson,
  state,
  grade,
}: {
  lesson: Lesson;
  state: ProjectState;
  grade: number | null;
}) {
  // Resolve the paid curriculum for the demo student's grade band; when the grade
  // maps to no band (today only Grades 1–2 have paid content), fall back to the
  // single paid coding curriculum so the showcase still has a catalog to tease.
  const paidCurricula = getCurricula({ course: "coding" }).filter((c) => c.audience === "paid");
  const band = gradeToBand(grade);
  const curriculum =
    (band == null ? undefined : paidCurricula.find((c) => c.gradeBand === band)) ??
    paidCurricula[0];
  const groups = curriculum ? moduleGroupsFor(curriculum.id) : [];
  const totalLessons = groups.reduce((n, g) => n + g.lessons.length, 0);

  // "Nice work" line derived from REAL progress only — never a fabricated star
  // count (no star rating exists in project state). A finished demo means every
  // task is done, so the step total is the honest thing to celebrate.
  const totalTasks = lesson.taskCount || 0;
  const progressLine =
    totalTasks > 0 ? `✓ All ${totalTasks} steps complete` : "✓ Demo project finished";
  const modWord = groups.length === 1 ? "module" : "modules";
  const lesWord = totalLessons === 1 ? "lesson" : "lessons";

  return (
    <>
      <section className="hero win anim" style={{ minHeight: 308 }}>
        <Art src={lesson.thumbnail} alt={lesson.title} />
        <div className="heroscrim" />
        <div className="herobody">
          <div className="eyebrow grn">🎉 Demo complete</div>
          <h1 className="htitle">You did it — {lesson.title} complete!</h1>
          <p className="upnext">{progressLine}. Ready for the whole adventure?</p>
        </div>
        <div className="heroaction">
          <a
            href="https://brightchamps.com"
            target="_blank"
            rel="noreferrer"
            className="ctaBtn"
          >
            Unlock the full year →
          </a>
        </div>
      </section>

      {curriculum && groups.length > 0 && (
        <>
          <div className="sect">
            <div>
              <h2>What enrolling unlocks</h2>
              <span className="desc">
                {curriculum.title} · {groups.length} {modWord} · {totalLessons} {lesWord}
              </span>
            </div>
          </div>
          <div className="grid2">
            {groups.map((group, i) => (
              <PreviewModuleCard key={group.id} group={group} index={i} />
            ))}
          </div>
        </>
      )}
    </>
  );
}

/** A single LOCKED module preview (the mock's `.wcard.preview` + `.lockover`).
 *  Derives its art/subject/concepts from the module's real lessons exactly like
 *  ModuleCard, but renders a non-interactive <article> — no play link, no
 *  navigation. Enrolling happens only via the DemoDoneView hero CTA. */
function PreviewModuleCard({ group, index }: { group: ModuleGroup; index: number }) {
  const lessons = group.lessons;
  const subject = courseOf(lessons[0]?.id)?.title ?? "Coding";
  const concepts = distinctConcepts(lessons).slice(0, 3);
  const artLesson = lessons.find((l) => l.thumbnail) ?? lessons[0];
  return (
    <article className="wcard preview anim" style={rowDelay(index)} aria-disabled="true">
      <Art
        src={artLesson?.thumbnail}
        alt={group.title}
        grad={conceptGradient(conceptTitles(artLesson))}
      />
      <div className="wscrim" />
      <div className="lockover">
        <span className="lk">🔒 Enroll to unlock</span>
      </div>
      <div className="tr">
        <span className="meta">
          {subject} · {lessons.length} lessons
        </span>
      </div>
      <div className="wcontent">
        <div className="wtitle">{group.title}</div>
        {concepts.length > 0 && (
          <div className="tpills">
            {concepts.map((c) => (
              <span className="cpill" key={c}>
                {c}
              </span>
            ))}
          </div>
        )}
      </div>
    </article>
  );
}

/* ==================== PAID: continue hero ==================== */
function ContinueHero({
  lesson,
  state,
  nextLesson,
}: {
  lesson: Lesson;
  state: ProjectState;
  nextLesson?: Lesson;
}) {
  const primary = conceptTitles(lesson)[0];
  const done = state?.completedTaskIds.length ?? 0;
  const total = lesson.taskCount || 0;
  const minutes = lesson.estimatedMinutes ?? 0;
  const pct = total ? Math.round((done / total) * 100) : 0;
  const path = `/projects/${lesson.id}`;
  return (
    <section className="hero anim">
      <Art src={lesson.thumbnail} alt={lesson.title} />
      <div className="heroscrim" />
      <div className="herobody">
        <div className="eyebrow">🔥 Continue your adventure</div>
        <h1 className="htitle">
          {lesson.title}
          {primary && <span className="cpill">{primary}</span>}
        </h1>
        <div className="hprog">
          <div className="lab tnum">
            Step {done} of {total} · ⏱ ~{minutes} min
          </div>
          <div className="hbar">
            <i style={{ width: `${pct}%` }} />
          </div>
        </div>
        {nextLesson && (
          <p className="upnext">
            Up next: <b>{nextLesson.title}</b>
          </p>
        )}
      </div>
      <div className="heroaction">
        <Link to={path} onClick={(e) => projectClickClearsRoom(e, path)} className="ctaBtn">
          ▶ Keep going
        </Link>
      </div>
    </section>
  );
}

/* ==================== PAID / TEACHER: a module ==================== *
 *  The mock's module card (catalogView.worldCard) followed by the
 *  vertical .journey listing (lessonsView) of that module's lessons.
 */
function ModuleSection({
  group,
  mode,
  statusOf,
  isLocked,
  projects,
}: {
  group: ModuleGroup;
  mode: "paid" | "teacher";
  statusOf: (id: string) => Status;
  isLocked: (id: string) => boolean;
  projects: ReturnType<typeof useStore.getState>["projects"];
}) {
  return (
    <section style={{ marginBottom: 34 }}>
      <div style={{ marginBottom: 16 }}>
        <ModuleCard
          group={group}
          mode={mode}
          statusOf={statusOf}
          isLocked={isLocked}
          projects={projects}
        />
      </div>
      {mode === "teacher" ? (
        <TeacherJourney group={group} />
      ) : (
        <StudentJourney
          group={group}
          statusOf={statusOf}
          isLocked={isLocked}
          projects={projects}
        />
      )}
    </section>
  );
}

/** The first playable lesson the module CTA should jump to. */
function pickTarget(
  lessons: Lesson[],
  statusOf: (id: string) => Status,
  isLocked: (id: string) => boolean,
): Lesson {
  const playable = lessons.filter((l) => !isLocked(l.id));
  return (
    playable.find((l) => statusOf(l.id) === "in-progress") ??
    playable.find((l) => statusOf(l.id) === "new") ??
    playable[0] ??
    lessons[0]
  );
}

function ModuleCard({
  group,
  mode,
  statusOf,
  isLocked,
  projects,
}: {
  group: ModuleGroup;
  mode: "paid" | "teacher";
  statusOf: (id: string) => Status;
  isLocked: (id: string) => boolean;
  projects: ReturnType<typeof useStore.getState>["projects"];
}) {
  const lessons = group.lessons;
  const total = lessons.length;
  const done = lessons.filter((l) => projects[l.id]?.completedAt).length;
  const anyProgress = lessons.some((l) => statusOf(l.id) !== "new");
  const stateKey: "inprogress" | "completed" | "notstarted" =
    total > 0 && done === total ? "completed" : anyProgress ? "inprogress" : "notstarted";
  const st = WSTATE[stateKey];
  const subject = courseOf(lessons[0]?.id)?.title ?? "Coding";
  const concepts = distinctConcepts(lessons).slice(0, 3);
  const artLesson = lessons.find((l) => l.thumbnail) ?? lessons[0];
  const pct = total ? Math.round((done / total) * 100) : 0;
  const teacher = mode === "teacher";
  const ctaTxt = teacher
    ? "Open →"
    : stateKey === "inprogress"
      ? "Continue →"
      : stateKey === "completed"
        ? "Replay →"
        : "Start →";
  const target = pickTarget(lessons, statusOf, isLocked);
  const targetPath = `/projects/${target.id}`;

  return (
    <Link
      to={targetPath}
      onClick={(e) => projectClickClearsRoom(e, targetPath)}
      className={`wcard anim${stateKey === "inprogress" ? " glow" : ""}`}
      style={{ cursor: "pointer" }}
    >
      <Art
        src={artLesson?.thumbnail}
        alt={group.title}
        grad={conceptGradient(conceptTitles(artLesson))}
      />
      <div className="wscrim" />
      <div className="tl">
        <span className={`badge ${st.cls}`}>{st.label}</span>
      </div>
      <div className="tr">
        <span className="meta">
          {subject} · {total} lessons
        </span>
      </div>
      <div className="wcontent">
        <div className="wtitle">{group.title}</div>
        {concepts.length > 0 && (
          <div className="tpills">
            {concepts.map((c) => (
              <span className="cpill" key={c}>
                {c}
              </span>
            ))}
          </div>
        )}
        <div className="wprog">
          <div className={stateKey === "completed" ? "tbar g" : "tbar"}>
            <i style={{ width: `${pct}%` }} />
          </div>
          <span className="pnum">
            {done}/{total}
          </span>
          <span className="jbtn">{ctaTxt}</span>
        </div>
      </div>
    </Link>
  );
}

/* ==================== student journey ==================== */
function spineP(lessons: Lesson[], statusOf: (id: string) => Status): number {
  let frontier = 0;
  lessons.forEach((l, i) => {
    const s = statusOf(l.id);
    if (s === "done" || s === "in-progress") frontier = i + 1;
  });
  if (frontier === 0) return 0.03;
  const total = lessons.length + 2;
  return Math.max(0.06, Math.min(0.98, (1 + frontier) / (total - 1)));
}

function StudentJourney({
  group,
  statusOf,
  isLocked,
  projects,
}: {
  group: ModuleGroup;
  statusOf: (id: string) => Status;
  isLocked: (id: string) => boolean;
  projects: ReturnType<typeof useStore.getState>["projects"];
}) {
  const lessons = group.lessons;
  const p = `${Math.round(spineP(lessons, statusOf) * 100)}%`;
  const journeyStyle = { "--p": p } as unknown as React.CSSProperties;
  return (
    <div className="journey" style={journeyStyle}>
      <div className="jcap anim">
        <div className="jnode">
          <span className="dot cap" />
        </div>
        <div className="caplab">
          <b>Start</b>
        </div>
      </div>
      {lessons.map((l, i) => (
        <StudentRow
          key={l.id}
          lesson={l}
          index={i}
          status={statusOf(l.id)}
          locked={isLocked(l.id)}
          state={projects[l.id]}
        />
      ))}
      <div className="jcap anim">
        <div className="jnode">
          <span className="dot flag">🏁</span>
        </div>
        <div className="caplab">
          <b>Finish</b>
        </div>
      </div>
    </div>
  );
}

function StudentRow({
  lesson,
  index,
  status,
  locked,
  state,
}: {
  lesson: Lesson;
  index: number;
  status: Status;
  locked: boolean;
  state: ProjectState;
}) {
  const n = index + 1;
  const conceptT = conceptTitles(lesson);
  const grad = conceptGradient(conceptT);
  const minutes = lesson.estimatedMinutes ?? 0;
  const inProgress = status === "in-progress" && !locked;
  const pct = lesson.taskCount
    ? Math.round(((state?.completedTaskIds.length ?? 0) / lesson.taskCount) * 100)
    : 0;

  const node = (
    <div className="jnode">
      {locked ? (
        <span className="dot lock">
          <LockSvg />
        </span>
      ) : status === "done" ? (
        <span className="dot done">✓</span>
      ) : status === "in-progress" ? (
        <span className="dot prog" />
      ) : (
        <span className="dot idle" />
      )}
    </div>
  );

  const tag = locked ? (
    <span className="mtag m-grey">Locked</span>
  ) : status === "done" ? (
    <span className="mtag m-grey">Completed</span>
  ) : status === "in-progress" ? (
    <span className="mtag m-amber">In progress</span>
  ) : (
    <span className="mtag m-grey">Not started</span>
  );

  const inner = (
    <>
      {node}
      <div className="jthumb">
        <Art src={lesson.thumbnail} alt={lesson.title} grad={grad} />
        <div className="sc" />
        {inProgress && <span className="playbadge">▶</span>}
      </div>
      <div className="jbody">
        <div className="jeye">
          <span className="jnum">LESSON {pad(n)}</span>
          {tag}
        </div>
        <h3 className="jtitle">{lesson.title}</h3>
        {lesson.subtitle && <p className="jhook">{lesson.subtitle}</p>}
        <div className="jmeta">
          <div className="jchips">
            {conceptT.map((c) => (
              <span className="cpill" key={c}>
                {c}
              </span>
            ))}
          </div>
          <span className="dur">⏱ {minutes} min</span>
          {inProgress && (
            <>
              <div className="jbar">
                <i style={{ width: `${pct}%` }} />
              </div>
              <span className="jpct">{pct}%</span>
            </>
          )}
        </div>
        {locked && <div className="jfoot">🔒 Your teacher will unlock this in class</div>}
      </div>
      {locked ? (
        <div className="jcta" />
      ) : (
        <div className="jcta">
          <span className="jbtn">
            {status === "done" ? "↺ Replay" : status === "in-progress" ? "Resume →" : "Start →"}
          </span>
        </div>
      )}
    </>
  );

  if (locked) {
    return (
      <article
        className="jrow anim s-locked"
        style={rowDelay(index)}
        aria-disabled="true"
        title="Your teacher hasn't unlocked this lesson yet"
      >
        {inner}
      </article>
    );
  }
  const path = `/projects/${lesson.id}`;
  return (
    <Link
      to={path}
      onClick={(e) => projectClickClearsRoom(e, path)}
      className="jrow anim clk"
      style={rowDelay(index)}
    >
      {inner}
    </Link>
  );
}

/* ==================== teacher journey (every lesson open) ==================== */
function TeacherJourney({ group }: { group: ModuleGroup }) {
  const lessons = group.lessons;
  return (
    <div className="journey teach">
      <div className="jcap anim">
        <div className="jnode">
          <span className="dot cap" />
        </div>
        <div className="caplab">
          <b>Start</b>
        </div>
      </div>
      {lessons.map((l, i) => (
        <TeacherRow key={l.id} lesson={l} index={i} />
      ))}
      <div className="jcap anim">
        <div className="jnode">
          <span className="dot flag">🏁</span>
        </div>
        <div className="caplab">
          <b>Finish</b>
        </div>
      </div>
    </div>
  );
}

function TeacherRow({ lesson, index }: { lesson: Lesson; index: number }) {
  const n = index + 1;
  const conceptT = conceptTitles(lesson);
  const grad = conceptGradient(conceptT);
  const path = `/projects/${lesson.id}`;
  return (
    <Link
      to={path}
      onClick={(e) => projectClickClearsRoom(e, path)}
      className="jrow anim clk"
      style={rowDelay(index)}
    >
      <div className="jnode">
        <span className="dot open" />
      </div>
      <div className="jthumb">
        <Art src={lesson.thumbnail} alt={lesson.title} grad={grad} />
        <div className="sc" />
      </div>
      <div className="jbody">
        <div className="jeye">
          <span className="jnum">LESSON {pad(n)}</span>
          <span className="mtag m-lav">Open</span>
        </div>
        <h3 className="jtitle">{lesson.title}</h3>
        {lesson.subtitle && <p className="jhook">{lesson.subtitle}</p>}
        <div className="jmeta">
          <div className="jchips">
            {conceptT.map((c) => (
              <span className="cpill" key={c}>
                {c}
              </span>
            ))}
          </div>
          <span className="dur">⏱ {lesson.estimatedMinutes ?? 0} min</span>
        </div>
      </div>
      <div className="jcta">
        <span className="jbtn">Open →</span>
      </div>
    </Link>
  );
}

/* ==================== teacher grade preview ==================== *
 *  No student session → the teacher picks a grade to preview the EXACT enrolled
 *  view for it. Ported from the mock's teacherGate() + controlBar()
 *  (client/public/projects-design.html), reusing its `.gradegate` / `.tsel` /
 *  `.ctxbar` classes verbatim. The picked grade → curriculum resolves through
 *  gradeToBand(); a grade with no paid curriculum shows the "coming soon" state.
 *  Grades 1–2 have content; other grades preview the empty state.
 */
function TeacherGradeGate({ onPick }: { onPick: (g: number | null) => void }) {
  return (
    <div className="gradegate anim">
      <div className="em" aria-hidden>
        👩‍🏫
      </div>
      <h1>Preview a grade</h1>
      <p>
        Pick a grade level to see exactly what one of your students sees. Then open any lesson to
        preview how it plays.
      </p>
      <label className="tsel">
        <span>Grade</span>
        <select
          className="big"
          defaultValue=""
          onChange={(e) => onPick(e.target.value === "" ? null : Number(e.target.value))}
        >
          <option value="">Choose a grade…</option>
          {GRADE_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {gradeLabel(g)}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

/** The persistent grade switcher shown above the preview once a grade is picked. */
function TeacherPreviewBar({
  grade,
  onPick,
}: {
  grade: number;
  onPick: (g: number | null) => void;
}) {
  return (
    <div className="ctxbar">
      <label className="tsel">
        <span>Previewing</span>
        <select
          value={String(grade)}
          onChange={(e) => onPick(e.target.value === "" ? null : Number(e.target.value))}
        >
          {GRADE_OPTIONS.map((g) => (
            <option key={g} value={g}>
              {gradeLabel(g)}
            </option>
          ))}
        </select>
      </label>
      <div className="ctxnote">
        You're seeing the <b>student view</b> for {gradeLabel(grade)}. Switch grades any time.
      </div>
    </div>
  );
}

/** Graceful fallback (missing demo project, empty curriculum, empty catalog). */
function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <div className="empty">
      <div style={{ fontSize: 30, marginBottom: 8 }} aria-hidden>
        🚀
      </div>
      <div style={{ fontSize: 16, color: "var(--text)", marginBottom: 6 }}>{title}</div>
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
