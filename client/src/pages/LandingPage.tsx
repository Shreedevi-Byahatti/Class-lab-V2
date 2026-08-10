import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import { useStore } from "@/store";
import { stickerStyle } from "@/lib/profile";
import {
  getCurricula,
  getModules,
  getLesson,
  conceptsOf,
  getConcept,
  isStudentVisible,
  type Lesson,
  type ConceptRef,
} from "@/lib/catalog";
import { Flame, OrbitSparkles } from "@/components/lab/LabOrnaments";
import {
  isStudentSession,
  getStudentInfo,
  getStudentToken,
  setStudentSession,
  type StudentInfo,
} from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { apiPlayHello } from "@/lib/api";

/** Card / hero view-model. Everything here now comes from the frozen catalog
 *  accessor (titles/subtitles/minutes/concepts) — no more @/data/projects
 *  imports or the hardcoded CONCEPT_BY_PROJECT map. */
type ProjectListEntry = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  estimatedMinutes: number;
  thumbnail?: string;
  concept?: string;
};

/** Map a catalog Lesson → the card/hero view-model. The single `concept` badge
 *  shows the lesson's PRIMARY concept (its first), resolved through the accessor
 *  (`getConcept`); the focused demo view renders the full concept chip set. */
function lessonToEntry(l: Lesson): ProjectListEntry {
  const primaryId = l.concepts[0];
  const primary = primaryId ? getConcept(primaryId) : undefined;
  return {
    id: l.id,
    title: l.title,
    subtitle: l.subtitle ?? "",
    ageBand: l.ageBand ?? "",
    estimatedMinutes: l.estimatedMinutes ?? 0,
    thumbnail: l.thumbnail ?? undefined,
    concept: primary?.title,
  };
}

/** A module + its student-visible lessons, in authored (lessonIds) order. */
type ModuleGroup = {
  id: string;
  title: string;
  lessons: Lesson[];
};

export function LandingPage() {
  const studentName = useStore((s) => s.studentName);
  const profileHandle = useStore((s) => s.profile.handle);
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
  //   paid    — a paid classroom student: their curriculum's modules, with locks
  //   teacher — no student session (teacher/admin): the catalog, published, no locks
  const mode: "demo" | "paid" | "teacher" =
    student == null ? "teacher" : student.type === "paid" ? "paid" : "demo";

  // Local per-lesson progress → status badge. Kept EXACTLY as before (no new
  // progress endpoint): "new" = no progress (not merely "no entry"), so a
  // Refreshed lesson reads as New again like a never-opened one.
  const hasProgress = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };
  const statusOf = (id: string): "new" | "in-progress" | "done" =>
    projects[id]?.completedAt ? "done" : hasProgress(id) ? "in-progress" : "new";

  // Demo mode: the single project the room's play-link points to.
  const demoLesson = mode === "demo" && student ? getLesson(student.projectId) : undefined;

  // Paid / teacher modes: the paid curriculum's modules → visible lessons.
  // Resolve the paid curriculum WITHOUT the student's grade (P3.2 adds grade to
  // the session); today there is exactly one paid coding curriculum.
  const paidCurriculum = getCurricula({ course: "coding" }).find((c) => c.audience === "paid");
  const moduleGroups: ModuleGroup[] =
    mode === "demo" || !paidCurriculum
      ? []
      : getModules(paidCurriculum.id)
          .map((module) => ({
            id: module.id,
            title: module.title,
            // Preserve authored lessonIds order; keep only student-visible
            // (published) lessons — teacher-preview/draft lessons never list.
            lessons: module.lessonIds
              .map((id) => getLesson(id))
              .filter((l): l is Lesson => Boolean(l))
              .filter((l) => isStudentVisible(l.id)),
          }))
          .filter((g) => g.lessons.length > 0);

  // Locks: only a PAID student has them; a lesson not in `unlocked` is locked.
  // (Teacher/admin sees everything unlocked; demo has no module mapping.)
  const unlockedSet = new Set(student?.unlocked ?? []);
  const isLocked = (id: string) => mode === "paid" && !unlockedSet.has(id);

  // Banner stat counts + "continue" hero come from the lessons actually on
  // screen for this viewer.
  const statLessons: Lesson[] =
    mode === "demo" ? (demoLesson ? [demoLesson] : []) : moduleGroups.flatMap((g) => g.lessons);
  const doneCount = statLessons.filter((l) => projects[l.id]?.completedAt).length;
  const inProgressLessons = statLessons.filter(
    (l) => !projects[l.id]?.completedAt && hasProgress(l.id),
  );
  const inProgressCount = inProgressLessons.length;

  // "Pick up where you left off": the most-recent in-progress, non-locked lesson
  // (paid + teacher journeys). Demo has its own focused Play CTA instead.
  const mostRecentLesson = inProgressLessons
    .filter((l) => !isLocked(l.id))
    .slice()
    .sort((a, b) => (projects[b.id]?.startedAt ?? 0) - (projects[a.id]?.startedAt ?? 0))[0];
  const mostRecent =
    mode !== "demo" && mostRecentLesson ? lessonToEntry(mostRecentLesson) : undefined;

  const greetName = profileHandle || studentName || "friend";
  const journeySubtitle =
    mode === "paid" ? "Your lessons, in story order" : "Every published lesson, in order";

  return (
    <div
      className="h-full overflow-hidden relative"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      {/* Lab-scene backdrop, a FIXED layer that never scrolls. Full WIDTH at
          natural height (w-full h-auto), pinned to the BOTTOM so the scene's
          foot/shelf stays aligned to the bottom edge; if the art is taller than
          the view it crops from the TOP. No fade. Only the inner content layer
          scrolls, over the fixed scene. */}
      <video
        autoPlay
        muted
        loop
        playsInline
        poster="/home-backdrop.png"
        preload="auto"
        aria-hidden
        className="absolute inset-x-0 bottom-0 w-full h-auto pointer-events-none"
      >
        <source src="/home-backdrop.mp4" type="video/mp4" />
      </video>

      {/* SVG lab ornaments, motion accents up top. */}
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", left: "4vw", opacity: 0.85 }}>
        <OrbitSparkles size={70} />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "8vh", right: "6vw", opacity: 0.75 }}>
        <Flame size={32} />
      </div>

      {/* Scrolling content layer, the backdrop above stays fixed full-height;
          only this layer scrolls, so the scene never moves. */}
      <div className="absolute inset-0 overflow-y-auto">
        <div className="relative max-w-6xl mx-auto px-10 py-10">
        {/* Welcome banner */}
        <div
          className="rounded-lg p-6 mb-8 flex items-center justify-between gap-6"
          style={{
            backgroundColor: "rgba(17,17,27,0.85)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid var(--ctp-surface0)",
          }}
        >
          <div>
            <h1 className="text-3xl font-extrabold mb-1 hero-text">Hey, {greetName} 👋</h1>
            <p className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
              Pick a project and ship something. Everything you make goes into your portfolio.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3 text-[13px]">
            <StatPill label="In progress" value={inProgressCount} color="var(--ctp-yellow)" />
            <StatPill label="Completed"   value={doneCount}       color="var(--ctp-green)" />
          </div>
        </div>

        {/* ── DEMO: only the room's single linked project ──────────────── */}
        {mode === "demo" ? (
          demoLesson ? (
            <DemoProjectView lesson={demoLesson} />
          ) : (
            <EmptyState
              title="No project to play yet"
              body="This room doesn't have a project set up. Ask your teacher for a fresh play link."
            />
          )
        ) : (
          // ── PAID / TEACHER: the paid curriculum's modules → lesson journey ──
          <>
            {mostRecent && <ContinueHero project={mostRecent} state={projects[mostRecent.id]} />}

            {moduleGroups.length === 0 ? (
              <EmptyState
                title={mode === "paid" ? "Your class content is coming soon" : "No published lessons yet"}
                body={
                  mode === "paid"
                    ? "Your teacher hasn't set up your lessons here yet — check back soon."
                    : "There are no published lessons in the catalog to show right now."
                }
              />
            ) : (
              moduleGroups.map((group) => (
                <Section key={group.id} title={group.title} subtitle={journeySubtitle}>
                  <Journey
                    lessons={group.lessons.map(lessonToEntry)}
                    statusOf={statusOf}
                    isLocked={isLocked}
                  />
                </Section>
              ))
            )}
          </>
        )}
        </div>
      </div>
    </div>
  );
}

/** Focused single-project view for a DEMO student: the one linked lesson, its
 *  concept chips (full set, via the accessor) and a prominent Play CTA. No
 *  other project is listed. */
function DemoProjectView({ lesson }: { lesson: Lesson }) {
  const concepts: ConceptRef[] = conceptsOf(lesson.id)
    .map((cid) => getConcept(cid))
    .filter((c): c is ConceptRef => Boolean(c));
  const path = `/projects/${lesson.id}`;
  const minutes = lesson.estimatedMinutes ?? 0;

  return (
    <section className="mb-8">
      <div
        className="rounded-2xl overflow-hidden"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(255,45,135,0.15) 60%, rgba(255,252,0,0.10) 100%), rgba(17,17,27,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        }}
      >
        <div className="p-8">
          <div className="text-[11px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--snap-pink)" }}>
            🔗 Your demo project
          </div>
          <h2 className="text-3xl font-extrabold" style={{ color: "var(--ctp-text)" }}>
            {lesson.title}
          </h2>
          {lesson.subtitle && (
            <p className="text-[15px] mt-2 max-w-2xl" style={{ color: "var(--ctp-subtext0)" }}>
              {lesson.subtitle}
            </p>
          )}

          {concepts.length > 0 && (
            <div className="mt-4">
              <div className="text-[10px] font-bold uppercase tracking-wider mb-2" style={{ color: "var(--ctp-overlay1)" }}>
                What you'll learn
              </div>
              <div className="flex flex-wrap gap-2">
                {concepts.map((c) => (
                  <span
                    key={c.title}
                    className="px-3 py-1 rounded-full text-[11px] font-bold"
                    style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}
                  >
                    🎯 {c.title}
                  </span>
                ))}
              </div>
            </div>
          )}

          <div className="mt-6 flex items-center gap-4 flex-wrap">
            <Link
              to={path}
              onClick={(e) => projectClickClearsRoom(e, path)}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-full font-extrabold text-[15px] press-bounce"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 8px 24px rgba(255,45,135,0.4)",
              }}
            >
              ▶ Play
            </Link>
            {minutes > 0 && (
              <span className="text-[13px] font-semibold" style={{ color: "var(--ctp-subtext0)" }}>
                ⏱ ~{minutes} min
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

/** Graceful fallback (missing demo project, empty curriculum, empty catalog). */
function EmptyState({ title, body }: { title: string; body: string }) {
  return (
    <section className="mb-8">
      <div
        className="rounded-2xl p-10 text-center"
        style={{
          backgroundColor: "rgba(17,17,27,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid var(--ctp-surface0)",
        }}
      >
        <div className="text-4xl mb-3" aria-hidden>🚀</div>
        <h2 className="text-xl font-extrabold mb-1" style={{ color: "var(--ctp-text)" }}>
          {title}
        </h2>
        <p className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
          {body}
        </p>
      </div>
    </section>
  );
}

function ContinueHero({
  project,
  state,
}: {
  project: ProjectListEntry;
  state: ReturnType<typeof useStore.getState>["projects"][string];
}) {
  const completed = state?.completedTaskIds.length ?? 0;
  const totalElapsedMin = Math.floor((state?.totalElapsedMs ?? 0) / 60000);
  return (
    <section className="mb-8">
      <h2 className="text-[12px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--snap-pink)" }}>
        🔥 Continue where you left off
      </h2>
      <Link
        to={`/projects/${project.id}`}
        onClick={(e) => projectClickClearsRoom(e, `/projects/${project.id}`)}
        className="block rounded-2xl overflow-hidden press-bounce transition-all"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(255,45,135,0.15) 60%, rgba(255,252,0,0.10) 100%), rgba(17,17,27,0.85)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        }}
      >
        <div className="p-6 flex items-center gap-6">
          <div
            className="w-16 h-16 rounded-2xl shrink-0"
            style={{
              ...stickerStyle("ship"),
              backgroundColor: "var(--ctp-base)",
              boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
            }}
          />
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5 mb-1">
              <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: "var(--ctp-yellow)" }} />
              <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-yellow)" }}>
                In progress
              </span>
            </div>
            <div className="text-xl font-extrabold" style={{ color: "var(--ctp-text)" }}>
              {project.title}
            </div>
            <div className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
              {completed} task{completed === 1 ? "" : "s"} done · {totalElapsedMin} min spent
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              className="px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce"
              style={{
                background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
                color: "#11111b",
                boxShadow: "0 8px 24px rgba(255,45,135,0.4)",
              }}
            >
              Pick up →
            </button>
          </div>
        </div>
      </Link>
    </section>
  );
}

function StatPill({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div
      className="px-3 py-2 rounded flex items-center gap-2"
      style={{ backgroundColor: "var(--ctp-base)", border: "1px solid var(--ctp-surface0)" }}
    >
      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: color }} />
      <span className="font-semibold" style={{ color: "var(--ctp-text)" }}>{value}</span>
      <span style={{ color: "var(--ctp-subtext0)" }}>{label}</span>
    </div>
  );
}

function Section({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <section className="mb-8">
      <div className="mb-3">
        <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-subtext0)" }}>
          {title}
        </h2>
        {subtitle && <p className="text-[12px] mt-0.5" style={{ color: "var(--ctp-overlay0)" }}>{subtitle}</p>}
      </div>
      {children}
    </section>
  );
}

/** The lesson "journey": a module's lessons in a single vertical column (story
 *  order), NOT a plain grid. Reuses ProjectCard chrome (status / lock / concept
 *  / tags) for each step. */
function Journey({
  lessons,
  statusOf,
  isLocked,
}: {
  lessons: ProjectListEntry[];
  statusOf: (id: string) => "new" | "in-progress" | "done";
  isLocked?: (id: string) => boolean;
}) {
  return (
    <div className="flex flex-col gap-3">
      {lessons.map((p) => (
        <ProjectCard key={p.id} project={p} status={statusOf(p.id)} locked={isLocked?.(p.id)} />
      ))}
    </div>
  );
}

function ProjectCard({
  project,
  status,
  locked,
}: {
  project: ProjectListEntry;
  status: "new" | "in-progress" | "done";
  locked?: boolean;
}) {
  const statusMeta = {
    new:           { label: "Not started", color: "var(--ctp-overlay1)" },
    "in-progress": { label: "In Progress", color: "var(--ctp-yellow)" },
    done:          { label: "Completed",   color: "var(--ctp-green)" },
  }[status];

  const body = (
    <>
      {/* First-time projects wear a bright NEW sticker; locked ones a 🔒 badge.
       *  (A locked lesson can't also be "new" to the same student.) */}
      {status === "new" && !locked && (
        <span
          className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-lg z-10"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 4px 12px rgba(255,45,135,0.4)",
          }}
        >
          ✨ New
        </span>
      )}
      {locked && (
        <span
          className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide z-10"
          style={{ backgroundColor: "var(--ctp-surface1)", color: "var(--ctp-subtext0)", border: "1px solid var(--ctp-surface0)" }}
        >
          🔒 Locked
        </span>
      )}

      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-2xl shrink-0 transition-all group-hover:rounded-lg"
          style={{
            ...stickerStyle(status === "done" ? "ship" : status === "in-progress" ? "code" : "image"),
            backgroundColor: "var(--ctp-base)",
          }}
        />
        <div className="flex-1 min-w-0">
          {/* Always show the status line so the title sits at the same height on
           *  every card. "New" is signalled by the corner ✨ sticker, so the
           *  inline label for an unstarted project reads "Not started" (no
           *  duplicate of the word "New"). */}
          <div className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: statusMeta.color }} />
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: statusMeta.color }}>
              {statusMeta.label}
            </span>
          </div>
          <div className="text-[15px] font-semibold leading-snug mt-0.5" style={{ color: "var(--ctp-text)" }}>
            {project.title}
          </div>
        </div>
      </div>

      <p className="text-[13px] leading-relaxed line-clamp-2 mb-3" style={{ color: "var(--ctp-subtext0)" }}>
        {project.subtitle}
      </p>

      {locked && (
        <div
          className="text-[12px] font-semibold mb-3 flex items-center gap-1.5"
          style={{ color: "var(--ctp-mauve)" }}
        >
          <span aria-hidden>🔒</span> Your teacher will unlock this in class
        </div>
      )}

      <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
        {project.concept && (
          <span
            className="px-2 py-0.5 rounded font-bold"
            style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}
          >
            {`🎯 ${project.concept}`}
          </span>
        )}
        {project.ageBand && <Tag>Grade {project.ageBand}</Tag>}
        {project.estimatedMinutes > 0 && <Tag>⏱ {project.estimatedMinutes} min</Tag>}
      </div>
    </>
  );

  // Locked (a paid student's not-yet-unlocked lesson): shown, dimmed, not
  // clickable. The play-access rule enforces it server-side too.
  if (locked) {
    return (
      <div
        className="relative block rounded-lg p-4"
        style={{
          backgroundColor: "var(--ctp-mantle)",
          border: "1px solid var(--ctp-surface0)",
          opacity: 0.6,
          cursor: "not-allowed",
        }}
        title="Your teacher hasn't unlocked this lesson yet"
        aria-disabled="true"
      >
        {body}
      </div>
    );
  }

  return (
    <Link
      to={`/projects/${project.id}`}
      onClick={(e) => projectClickClearsRoom(e, `/projects/${project.id}`)}
      className="group relative block rounded-lg p-4 transition-all"
      style={{
        backgroundColor: "var(--ctp-mantle)",
        border: "1px solid var(--ctp-surface0)",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
        e.currentTarget.style.borderColor = "var(--ctp-surface1)";
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.backgroundColor = "var(--ctp-mantle)";
        e.currentTarget.style.borderColor = "var(--ctp-surface0)";
      }}
    >
      {body}
    </Link>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span
      className="px-2 py-0.5 rounded font-medium"
      style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}
    >
      {children}
    </span>
  );
}

/** Clicking a project from the home page means "open my sandbox version"
 *  even if I was previously inside a room. If room context is still set
 *  (we never explicitly left), clear it and reload, the persist key
 *  flips back to the sandbox namespace so the workspace renders the
 *  teacher's own state, not the room's. */
function projectClickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return; // sandbox already, let Link handle it
  e.preventDefault();
  leaveRoom(path);
}
