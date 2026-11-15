import { Link, useParams, Navigate } from "react-router-dom";
import { useStore } from "@/store";
import { getStudentInfo, isStudentSession, studentCanOpenModule, studentPlayable } from "@/lib/studentSession";
import { getLesson, isModuleLive, isStudentVisible, type Lesson as CatalogLesson } from "@/lib/catalog";
import { CoverArt, QuickCard, SecLabel, bandLabel, projectClickClearsRoom, type Status } from "./LandingPage";
import { MODULES, type ModuleLesson } from "@/lib/moduleManifests";
import "./projectsDesign.css";

/** A structured, multi-lesson course (net-new layer above projects). One module
 *  groups N ordered lessons; each "open" lesson points at a project JSON that
 *  renders in the normal workspace. Placeholders carry metadata only (the real
 *  lesson content lands later).
 *
 *  Rendered in the Projects page's own design (projectsDesign.css, `.pd-root`):
 *  the module hero card on top (the `.mhero` card the deleted ModuleDetail
 *  view used, whose CSS was kept), then the lessons as the SAME cards as the
 *  Projects grid. It used to be a light Catppuccin list of rows, so going from
 *  Projects into a module felt like leaving the product (Suneet 2026-11-13:
 *  "design the module detail page to be in the project page design theme,
 *  same cards"). */

type Lesson = ModuleLesson;

/** Strip the author "PLACEHOLDER," draft marker so nobody ever reads it
 *  (mirrors RoomDetailPage). */
const cleanSummary = (s?: string) => s?.replace(/^PLACEHOLDER\s*,?\s*/, "") ?? "";

export function ModulePage() {
  const { moduleId } = useParams();
  const projects = useStore((s) => s.projects);
  // an unpublished module (lib/catalog isModuleLive) has no page, same as no module
  const mod = moduleId && isModuleLive(moduleId) ? MODULES[moduleId] : undefined;
  if (!mod) return <Navigate to="/projects" replace />;
  // A student sees ONLY their own module: they must be in a paid class with a
  // lesson of this module unlocked (Suneet 2026-11-13: the student version
  // should have the module hero card too). Everyone else is turned back.
  const student = isStudentSession() ? getStudentInfo() : null;
  const ids = mod.lessons.flatMap((l) => (l.projectId ? [l.projectId] : []));
  if (isStudentSession() && !studentCanOpenModule(student, ids)) return <Navigate to="/projects" replace />;
  const playable = student ? studentPlayable(student) : null;

  // An "open" row with no catalog lesson behind it cannot be drawn as a real
  // card (no art, no step count), so it is listed with the coming-soon cards.
  // For a student, a teacher-preview lesson is coming soon too (they cannot
  // open it), and a lesson their class has not unlocked yet is locked.
  const rows = mod.lessons.map((l) => {
    let lesson = l.status === "open" && l.projectId ? getLesson(l.projectId) : undefined;
    if (lesson && student && !isStudentVisible(lesson.id)) lesson = undefined;
    const locked = !!lesson && !!playable && !playable.has(lesson.id);
    return { l, lesson, locked };
  });
  const open = rows.filter((r) => r.lesson);
  const soonCount = rows.length - open.length;
  const lockedCount = open.filter((r) => r.locked).length;

  const statusOf = (id: string): Status => {
    const st = projects[id];
    if (st?.completedAt) return "done";
    if ((st?.completedTaskIds?.length ?? 0) > 0 || st?.startedAt != null) return "in-progress";
    return "new";
  };
  const progressOf = (lesson: CatalogLesson) => {
    const total = lesson.taskCount ?? 0;
    const done = Math.min(projects[lesson.id]?.completedTaskIds?.length ?? 0, total || Infinity);
    return {
      done,
      total,
      pct: total ? Math.round((done / total) * 100) : 0,
      step: total ? Math.min(done + 1, total) : done + 1,
    };
  };

  const doneCount = open.filter((r) => statusOf(r.lesson!.id) === "done").length;
  const pct = open.length ? Math.round((doneCount / open.length) * 100) : 0;

  // ONE call to action, aimed at the module's frontier: the first ready lesson
  // (and, for a student, unlocked) not yet finished. Every lesson finished →
  // replay from Lesson 1. Nothing playable → no button.
  const playableRows = open.filter((r) => !r.locked);
  const frontier = playableRows.find((r) => statusOf(r.lesson!.id) !== "done");
  const target = frontier ?? playableRows[0];
  const ctaLabel = !target
    ? null
    : !frontier
      ? "↺ Replay"
      : statusOf(frontier.lesson!.id) === "in-progress"
        ? `▶ Continue Lesson ${frontier.l.n}`
        : `▶ ${doneCount === 0 ? "Start" : "Continue with"} Lesson ${frontier.l.n}`;

  // The module's face: the first ready lesson's cover, or the designed
  // fallback lockup when the module has no art yet.
  const artLesson = open.find((r) => r.lesson?.thumbnail)?.lesson ?? open[0]?.lesson;
  const course = artLesson?.memberships[0]?.course ?? "coding";

  return (
    <div className="pd-root">
      <div className="pd-scroll">
        <div className="wrap">
          <div className="crumb">
            <Link to="/projects" className="back">
              ← All projects
            </Link>
            {/* "Modules" is not a place a student ever browsed to: the path is
             *  teacher-only, students keep the back button. */}
            {!student && (
              <span className="path-c">
                Projects <b>/</b> Modules <b>/</b> <b>{mod.title}</b>
              </span>
            )}
          </div>

          <section className="mhero">
            <div className="mhero-art">
              <CoverArt lesson={artLesson} course={course} title={mod.title} glyph={artLesson ? undefined : mod.emoji} size="lg" />
            </div>
            <div className="mhero-scrim" />
            <div className="mhero-in">
              {/* words left, progress + CTA right, so the card stays short (Suneet 2026-11-15) */}
              <div className="mhero-copy">
                <div className="mod-kick">
                  {/* Grade is adult metadata: a student is already in their grade. */}
                  {`Module · ${mod.lessons.length} lessons${student ? "" : ` · ${bandLabel(mod.ageBand)}`}`}
                </div>
                <h3>{mod.title}</h3>
                <p>{mod.subtitle}</p>
                <div className="mhero-facts">
                  <span className="mhero-fact">{`${mod.emoji} ${mod.world}`}</span>
                  <span className="mhero-fact">{`▶ ${open.length - lockedCount} ready`}</span>
                  {lockedCount > 0 && <span className="mhero-fact">{`🔒 ${lockedCount} locked`}</span>}
                  {soonCount > 0 && <span className="mhero-fact">{`🔒 ${soonCount} coming soon`}</span>}
                </div>
              </div>
              {open.length > 0 && (
                <div className="mhero-side">
                  <div className="mhero-prog">
                    <span className="cnt">
                      {doneCount} <s>of {open.length} done</s>
                    </span>
                    <div className="bar">
                      <i style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                  {target && ctaLabel && (
                    <Link
                      to={`/projects/${target.lesson!.id}`}
                      onClick={(e) => projectClickClearsRoom(e, `/projects/${target.lesson!.id}`)}
                      className="btn sm"
                    >
                      {ctaLabel}
                    </Link>
                  )}
                </div>
              )}
            </div>
          </section>

          <SecLabel t="Lessons" h={`${mod.lessons.length} lessons in story order`} />
          <div className="grid-qp">
            {rows.map(({ l, lesson, locked }) =>
              lesson && locked ? (
                <SoonCard key={l.n} lesson={l} course={course} art={lesson} badge="🔒 Locked" />
              ) : lesson ? (
                <QuickCard
                  key={l.n}
                  entry={{ lesson, gradeBand: mod.ageBand, course }}
                  teacher={!student}
                  status={statusOf(lesson.id)}
                  prog={progressOf(lesson)}
                  kicker={`Lesson ${l.n} · ${l.concept}`}
                  title={l.title}
                  // Teachers can open it, students cannot yet. Play stays
                  // "Play": the lesson is the real, complete one.
                  flag={!student && lesson.status === "teacher-preview" ? "Teacher preview" : undefined}
                />
              ) : (
                <SoonCard key={l.n} lesson={l} course={course} />
              ),
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** A lesson that cannot be opened yet: still being built ("Coming soon"), or,
 *  for a student, not unlocked by their class yet ("Locked", drawn over the
 *  lesson's real art). The same card frame, muted and not tappable. Its summary
 *  is never clamped, because it is all the card has to say. */
function SoonCard({
  lesson,
  course,
  art,
  badge = "🔒 Coming soon",
}: {
  lesson: Lesson;
  course: string;
  art?: CatalogLesson;
  badge?: string;
}) {
  return (
    <article className="qp soon" aria-disabled="true">
      <div className="qp-cover">
        <CoverArt lesson={art} course={course} glyph={art ? undefined : "🔒"} title={lesson.title} />
        <div className="grad" />
        <span className="qp-badge soon">{badge}</span>
      </div>
      <div className="qp-body">
        <div className="qp-kick">{`Lesson ${lesson.n} · ${lesson.concept}`}</div>
        <div className="qp-title">{lesson.title}</div>
        <div className="qp-hook">{cleanSummary(lesson.summary)}</div>
      </div>
    </article>
  );
}
