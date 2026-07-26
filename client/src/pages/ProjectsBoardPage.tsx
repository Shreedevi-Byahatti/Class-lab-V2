// ── Projects page Phase 2 (ideation branch): course/module board ────────────
// TWO boards, one route — because a 7-year-old and a teacher have opposite
// needs (QA critique, executed):
//   STUDENT  → kid-first: mascot greeting, ONE giant Play card for the next
//              mission, an adventure path (done ✓ / current / one ??? tease),
//              celebration when the world is beaten. ≥16px body, ≥44px
//              targets, sentence case, world/mission vocabulary. No locked-
//              card wall, no curriculum-speak, no counts scoreboard.
//   TEACHER  → density + control: unboxed greeting, Course/Grade selects
//              (always visible), hero = the active module (NOT repeated in the
//              grid), Demo Module always first, placeholder modules rendered
//              as HONEST "Coming soon" cards (dashed, muted, no CTA, not
//              clickable — no fake doors).
// Design language: existing system, Mocha-locked via .lab-mocha (index.css).
// Backdrop: the lightweight CSS LabBackdrop (replaces the 1.5 MB video —
// calmer scene, near-zero decode cost, reduced-motion aware in CSS).
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { LabBackdrop } from "@/components/lab/LabBackdrop";
import { isStudentSession } from "@/lib/studentSession";
import { isDevStudentView, isStudentView, toggleDevStudentView } from "@/lib/labPersona";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import {
  CODING_G12_MODULES, COMING_SOON_COPY, COURSE_LABEL, DEMO_MODULE, GRADE_BANDS,
  MODULE_1_LESSONS, modulesFor, type CourseId, type ModuleEntry,
} from "@/data/boardCatalog";

/** Decorative media only: never start trailers for reduced-motion users. */
const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/** Same behavior as LandingPage: opening from the board always means "my
 *  sandbox copy", so a leftover room context is cleared first. */
function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

/** Module-1 progress from the real store (shared by both boards). */
function useModuleOneProgress() {
  const projects = useStore((s) => s.projects);
  const isDone = (id: string) => !!projects[id]?.completedAt;
  const hasProg = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };
  const doneCount = MODULE_1_LESSONS.filter((l) => isDone(l.projectId)).length;
  const next = MODULE_1_LESSONS.find((l) => !isDone(l.projectId)) ?? MODULE_1_LESSONS[MODULE_1_LESSONS.length - 1];
  const started = doneCount > 0 || MODULE_1_LESSONS.some((l) => hasProg(l.projectId));
  const allDone = doneCount === MODULE_1_LESSONS.length;
  return { isDone, hasProg, doneCount, next, started, allDone };
}

export function ProjectsBoardPage() {
  return isStudentView() ? <StudentBoard /> : <TeacherBoard />;
}

/* ═══════════════════════ shared scene chrome ═══════════════════════ */

function LabScene({ maxW, children }: { maxW: string; children: React.ReactNode }) {
  return (
    <div className="lab-mocha h-full overflow-hidden relative" style={{ backgroundColor: "var(--ctp-base)" }}>
      <LabBackdrop />
      <div className="absolute inset-0 overflow-y-auto">
        <div className={`relative ${maxW} mx-auto px-10 py-10`}>{children}</div>
      </div>
      <DevPersonaChip />
    </div>
  );
}

/** Ideation-only persona preview. sessionStorage-backed (lib/labPersona) so
 *  the board, module detail, and demo pages all agree. Real students never
 *  see it. */
function DevPersonaChip() {
  if (isStudentSession()) return null;
  return (
    <button
      onClick={toggleDevStudentView}
      className="fixed bottom-3 left-3 z-20 px-2.5 py-1 rounded-full text-[10.5px] font-bold"
      style={{ backgroundColor: "var(--ctp-mantle)", color: "var(--ctp-subtext0)", border: "1px solid var(--ctp-surface0)" }}
      title="Ideation-only preview toggle (persists across lab pages)"
    >
      DEV · viewing as {isDevStudentView() ? "student" : "teacher"}
    </button>
  );
}

/* ═══════════════════════ STUDENT BOARD (kid-first) ═══════════════════════ */

function StudentBoard() {
  const studentName = useStore((s) => s.studentName);
  const profileHandle = useStore((s) => s.profile.handle);
  const { isDone, doneCount, next, started, allDone } = useModuleOneProgress();
  const world = MODULE_1_LESSONS;
  const worldName = "Tiny's World";
  const name = studentName || profileHandle || "friend";
  const playPath = `/projects/${next.projectId}`;

  // Path shows: everything done, the current mission, ONE mystery tease.
  const currentIdx = world.findIndex((l) => l.projectId === next.projectId);
  const teaseIdx = allDone ? -1 : currentIdx + 1;
  const hiddenCount = Math.max(0, world.length - (currentIdx + 2));

  return (
    <LabScene maxW="max-w-4xl">
      {/* greeting: mascot + big warm hello (no boxes, no numbers) */}
      <div className="flex items-center gap-4 mb-8">
        <OptImage src="/tiny/assets/pib-robot-mouse.png" alt="Tiny the mouse and PiB the robot"
          className="w-20 h-20 object-contain" style={{ filter: "drop-shadow(0 4px 12px rgba(0,0,0,0.5))" }} />
        <div>
          <h1 className="text-3xl font-extrabold hero-text" style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.55))" }}>
            Hi, {name}!
          </h1>
          <p className="text-[16px] mt-0.5" style={{ color: "rgba(205,214,244,0.85)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
            {allDone ? "You did it! Every mission is done!" : "Ready for your next mission?"}
          </p>
        </div>
      </div>

      {/* THE one big thing to do */}
      <section
        className="rounded-2xl overflow-hidden md:flex mb-9"
        style={{
          backgroundColor: "var(--lab-glass)",
          backdropFilter: "blur(12px)",
          WebkitBackdropFilter: "blur(12px)",
          border: "1px solid var(--ctp-surface0)",
          boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
        }}
      >
        <div className="relative md:w-[52%] shrink-0 min-h-[240px]">
          <OptImage src={next.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
        </div>
        <div className="p-7 flex-1 flex flex-col">
          <div className="flex items-center gap-2 mb-2">
            <span className="px-2.5 py-1 rounded-lg text-[13px] font-bold" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-blue)" }}>
              {worldName}
            </span>
            {!allDone && (
              <span className="text-[14px] font-bold" style={{ color: "var(--ctp-subtext0)" }}>
                Mission {next.num}
              </span>
            )}
          </div>
          {allDone ? (
            <>
              <div className="text-[26px] font-extrabold leading-tight" style={{ color: "var(--ctp-text)" }}>
                You beat {worldName}! 🎉
              </div>
              <p className="text-[16px] mt-2" style={{ color: "var(--ctp-subtext0)" }}>
                All {world.length} missions complete. You're a real coder now!
              </p>
              <div className="text-[22px] mt-3" aria-label={`${world.length} missions done`}>
                {"⭐".repeat(Math.min(world.length, 9))}
              </div>
            </>
          ) : (
            <>
              <div className="text-[26px] font-extrabold leading-tight" style={{ color: "var(--ctp-text)" }}>
                {next.title}
              </div>
              {/* no clock on the kid card: minutes are teacher information */}
              <p className="text-[16px] mt-2" style={{ color: "var(--ctp-subtext0)" }}>{next.hook}</p>
            </>
          )}
          <div className="mt-auto pt-5">
            <Link
              to={playPath}
              onClick={(e) => clickClearsRoom(e, playPath)}
              className="inline-flex items-center gap-2.5 px-8 py-4 rounded-full font-extrabold text-[17px] press-bounce"
              style={{ background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 10px 28px var(--lab-cta-glow)" }}
            >
              <span aria-hidden>▶</span> {allDone ? `Play Mission ${next.num} again` : started && next.num > 1 ? `Play Mission ${next.num}` : "Start Mission 1"}
            </Link>
          </div>
        </div>
      </section>

      {/* the adventure path: pride first, mystery next, no wall of locks */}
      <section>
        <div className="flex items-baseline gap-3 mb-4">
          <h2 className="text-[16px] font-extrabold" style={{ color: "var(--ctp-text)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
            Your adventure
          </h2>
          {doneCount > 0 && (
            <span className="text-[14px] font-bold" style={{ color: "var(--ctp-yellow)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
              ⭐ {doneCount} {doneCount === 1 ? "mission" : "missions"} done!
            </span>
          )}
        </div>
        <div className="flex items-start gap-4 flex-wrap rounded-2xl p-5"
          style={{ backgroundColor: "var(--lab-glass)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
          {world.map((l, i) => {
            if (i > teaseIdx && !allDone && !isDone(l.projectId)) return null;
            const done = isDone(l.projectId);
            const isCurrent = !allDone && i === currentIdx;
            const isTease = !allDone && i === teaseIdx;
            const path = `/projects/${l.projectId}`;
            if (isTease) {
              return (
                <div key={l.projectId} className="flex flex-col items-center gap-1.5 w-[76px]" aria-label="A mystery mission is next">
                  <div className="w-12 h-12 rounded-full grid place-items-center text-[18px] font-extrabold"
                    style={{ border: "2px dashed var(--ctp-surface2)", color: "var(--ctp-subtext0)" }}>
                    ?
                  </div>
                  <span className="text-[13.5px] font-bold text-center" style={{ color: "var(--ctp-subtext0)" }}>Up next…</span>
                </div>
              );
            }
            return (
              <Link key={l.projectId} to={path} onClick={(e) => clickClearsRoom(e, path)}
                className="flex flex-col items-center gap-1.5 w-[76px] press-bounce"
                title={done ? `Play ${l.title} again` : l.title}>
                {isCurrent ? (
                  <span className="relative w-16 h-16 rounded-full overflow-hidden grid place-items-center"
                    style={{ boxShadow: "0 0 0 3px var(--ctp-yellow), 0 6px 18px rgba(0,0,0,0.45)" }}>
                    <OptImage src={l.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
                    <span className="relative text-[20px]" aria-hidden style={{ textShadow: "0 1px 6px rgba(0,0,0,0.8)" }}>▶</span>
                  </span>
                ) : (
                  <span className="w-12 h-12 rounded-full grid place-items-center text-[18px] font-extrabold"
                    style={{ backgroundColor: "rgba(166,227,161,0.18)", color: "var(--ctp-green)", border: "2px solid var(--ctp-green)" }}>
                    ✓
                  </span>
                )}
                <span className="text-[13.5px] font-bold text-center leading-tight"
                  style={{ color: isCurrent ? "var(--ctp-text)" : "var(--ctp-subtext0)" }}>
                  Mission {l.num}
                </span>
              </Link>
            );
          })}
          {hiddenCount > 0 && !allDone && (
            <div className="self-center text-[14px] font-bold px-2" style={{ color: "var(--ctp-subtext0)" }}>
              +{hiddenCount} more adventures ahead!
            </div>
          )}
        </div>
      </section>
    </LabScene>
  );
}

/* ═══════════════════════ TEACHER BOARD ═══════════════════════ */

function TeacherBoard() {
  const profileHandle = useStore((s) => s.profile.handle);
  const studentName = useStore((s) => s.studentName);
  const navigate = useNavigate();
  const { doneCount: m1Done, next: m1Next, started: m1Started } = useModuleOneProgress();
  const demoProgress = useStore((s) => s.projects);
  const demosRun = DEMO_MODULE.filter((d) => {
    const st = demoProgress[d.projectId];
    return !!st?.completedAt || !!(st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0));
  }).length;

  const [course, setCourse] = useState<CourseId>("coding");
  const [grade, setGrade] = useState<string>("1-2");
  const modules = modulesFor(course, grade);
  const comingSoon = COMING_SOON_COPY[`${course}|${grade}`];
  const totalLessons = modules.reduce((n, m) => n + m.lessonCount, 0);
  // The hero IS module 1 — never repeat it in the grid (no duplicate objects).
  const gridModules = modules.filter((m) => m.id !== "module-1");
  const gridReal = gridModules.filter((m) => !m.placeholder);
  const gridPlanned = gridModules.filter((m) => m.placeholder);
  // Roadmap-SCALE without roadmap-DETAIL: fully-drawn fiction reads as
  // commitments in a pilot, so cap the visible coming-soon cards.
  const plannedVisible = gridPlanned.slice(0, 3);
  const plannedHidden = gridPlanned.length - plannedVisible.length;
  const greetName = profileHandle || studentName || "friend";

  return (
    <LabScene maxW="max-w-6xl">
      {/* unboxed header; selects always visible (small screens wrap, never lose controls) */}
      <div className="mb-8 flex items-end justify-between gap-x-6 gap-y-3 flex-wrap">
        <div>
          <h1 className="text-3xl font-extrabold mb-1 hero-text" style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.55))" }}>
            Hey, {greetName} 👋
          </h1>
          <p className="text-[14px]" style={{ color: "rgba(205,214,244,0.8)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
            Your courses, organised by module. Demos for every grade live in the Demo Module.
          </p>
        </div>
        <div className="flex items-center gap-4 text-[12px] font-bold"
          style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
          <label className="flex items-center gap-2">
            Course
            <ScopeSelect value={course} onChange={(v) => { const c = v as CourseId; setCourse(c); setGrade(GRADE_BANDS[c][0].value); }}
              options={(Object.keys(GRADE_BANDS) as CourseId[]).map((c) => ({ value: c, label: COURSE_LABEL[c] }))} />
          </label>
          <label className="flex items-center gap-2">
            Grade
            <ScopeSelect value={grade} onChange={setGrade} options={GRADE_BANDS[course]} />
          </label>
        </div>
      </div>

      {/* hero: module 1. Cold start never lies — "Start here" until it's truly active. */}
      <section className="mb-8">
        <h2 className="text-[12px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--ctp-red)" }}>
          {m1Started ? "🔥 Active module" : "🚀 Start here"}
        </h2>
        <div
          className="rounded-2xl overflow-hidden md:flex"
          style={{
            // neutral frost — no colored wash (reads muddy over the night scene)
            backgroundColor: "var(--lab-glass)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid var(--ctp-surface0)",
            boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
          }}
        >
          {/* the MODULE's identity media: the trailer loop (poster fallback +
              reduced-motion still), not the next lesson's screenshot */}
          <div className="relative md:w-[46%] shrink-0 min-h-[200px]">
            {CODING_G12_MODULES[0].trailer && !REDUCED_MOTION ? (
              <video
                autoPlay muted loop playsInline
                poster={CODING_G12_MODULES[0].art}
                preload="auto"
                className="absolute inset-0 w-full h-full object-cover"
                aria-hidden
                onCanPlay={(e) => { e.currentTarget.play().catch(() => {}); }}
              >
                <source src={CODING_G12_MODULES[0].trailer} type="video/mp4" />
              </video>
            ) : (
              <OptImage src={CODING_G12_MODULES[0].art} alt="" className="absolute inset-0 w-full h-full object-cover" />
            )}
          </div>
          <div className="p-6 flex-1 flex flex-col">
            {/* META ROW — identity left, progress right: one line, out of the
                reading flow (was a mid-stack bar + a middot-crammed sentence) */}
            <div className="flex items-center gap-2 mb-3 text-[11px] font-bold">
              <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>Module 1 of {modules.length || 10}</span>
              <span className="ml-auto flex items-center gap-2">
                <span className="block h-1.5 w-28 rounded-full overflow-hidden" style={{ backgroundColor: "var(--ctp-surface1)" }}>
                  <span className="block h-full rounded-full" style={{ width: `${(m1Done / MODULE_1_LESSONS.length) * 100}%`, backgroundColor: "var(--ctp-green)" }} />
                </span>
                <span className="text-[11.5px] font-semibold tabular-nums" style={{ color: "var(--ctp-subtext0)" }}>
                  {m1Done}/{MODULE_1_LESSONS.length}
                </span>
              </span>
            </div>
            {/* IDENTITY */}
            <div className="text-xl font-extrabold" style={{ color: "var(--ctp-text)" }}>Tiny&apos;s Coding Fundamentals</div>
            <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>{CODING_G12_MODULES[0].hook}</p>
            {/* UP NEXT — one grouped, scannable object (badge + name + meta),
                not facts dumped into a sentence */}
            <div className="mt-4">
              <div className="text-[10px] font-bold uppercase tracking-wider mb-1.5" style={{ color: "var(--ctp-yellow)" }}>Up next</div>
              <div className="flex items-center gap-3 rounded-xl px-3.5 py-2.5"
                style={{ backgroundColor: "color-mix(in srgb, var(--ctp-surface0) 55%, transparent)", border: "1px solid var(--ctp-surface0)" }}>
                <span className="w-8 h-8 rounded-lg grid place-items-center text-[12px] font-extrabold shrink-0"
                  style={{ backgroundColor: "rgba(249,226,175,0.16)", color: "var(--ctp-yellow)" }}>
                  L{m1Next.num}
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>{m1Next.title}</span>
                  <span className="block text-[11.5px]" style={{ color: "var(--ctp-subtext0)" }}>~{m1Next.minutes} min · {m1Next.concept}</span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-3 mt-auto pt-5">
              <Link
                to={`/projects/${m1Next.projectId}`}
                onClick={(e) => clickClearsRoom(e, `/projects/${m1Next.projectId}`)}
                className="px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce"
                style={{ background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 8px 24px var(--lab-cta-glow)" }}
              >
                {m1Started ? `Continue Lesson ${m1Next.num} →` : "Start Lesson 1 →"}
              </Link>
              <Link
                to="/projects/module/module-1"
                className="px-4 py-2.5 rounded-full font-bold text-[13px]"
                style={{ backgroundColor: "var(--ctp-surface1)", color: "var(--ctp-text)" }}
              >
                All lessons
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* modules grid: Demo Module first, then the rest (module 1 lives in the hero) */}
      <section className="mb-8">
        <div className="mb-3 flex items-baseline gap-3">
          <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-text)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
            Your modules · {COURSE_LABEL[course]} · {grade.includes("-") ? `Grades ${grade}` : `Grade ${grade}`}
          </h2>
          <span className="ml-auto text-[12px]" style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
            {modules.length > 0
              ? `${modules.length} modules · ${totalLessons} lessons${m1Done > 0 ? ` · ${m1Done} done` : ""}`
              : "modules coming soon"}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <DemoModuleCard demosRun={demosRun} onOpen={() => navigate("/projects/demos")} />

          {gridReal.map((m) => (
            (
                <article key={m.id} role="button" tabIndex={0}
                  onClick={() => navigate(`/projects/module/${m.id}`)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); navigate(`/projects/module/${m.id}`); } }}
                  className="group relative rounded-2xl cursor-pointer transition-all"
                  style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--lab-card-bd)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface2)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--lab-card-bd)"; }}
                >
                  <div className="relative aspect-video rounded-t-2xl overflow-hidden">
                    <OptImage src={m.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                    <CoverChip>Module {m.num}</CoverChip>
                  </div>
                  <div className="p-5">
                    <div className="text-[15px] font-semibold leading-snug" style={{ color: "var(--ctp-text)" }}>{m.title}</div>
                    <p className="text-[13px] leading-relaxed line-clamp-2 mt-0.5 mb-3" style={{ color: "var(--ctp-subtext0)" }}>{m.hook}</p>
                    <div className="flex items-center gap-2 text-[11px] flex-wrap">
                      <ConceptPill label={m.conceptSpan} />
                      <Tag>{m.lessonCount} lessons</Tag>
                      <Tag>⏱ {m.minutesPerLesson}</Tag>
                    </div>
                  </div>
                </article>
              )
          ))}

          {plannedVisible.map((m) => <ComingSoonCard key={m.id} m={m} />)}
          {plannedHidden > 0 && (
            <div className="rounded-2xl grid place-items-center text-center min-h-[120px] p-6"
              style={{ border: "1.5px dashed var(--ctp-surface1)", color: "var(--ctp-subtext0)", backgroundColor: "var(--lab-glass)", backdropFilter: "blur(8px)" }}>
              <span className="text-[13px] font-bold">…and {plannedHidden} more modules on the roadmap</span>
            </div>
          )}

          {modules.length === 0 && comingSoon && (
            <div
              className="rounded-2xl p-6 grid place-items-center text-center min-h-[200px]"
              style={{ border: "1.5px dashed var(--ctp-surface1)", color: "var(--ctp-subtext0)", backgroundColor: "var(--lab-glass)", backdropFilter: "blur(8px)" }}
            >
              <div>
                <div className="font-bold text-[14px] mb-1" style={{ color: "var(--ctp-text)" }}>{comingSoon.title}</div>
                <div className="text-[12.5px]">{comingSoon.body}</div>
              </div>
            </div>
          )}
        </div>
      </section>
    </LabScene>
  );
}

/* ── teacher-board pieces ── */

function DemoModuleCard({ demosRun, onOpen }: { demosRun: number; onOpen: () => void }) {
  return (
    <article role="button" tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      className="group relative rounded-2xl cursor-pointer transition-all"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid rgba(250,179,135,0.3)" }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-peach)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "rgba(250,179,135,0.3)"; }}
    >
      {/* defaults are silent: no sticker until a state is EARNED (progress bar
          below appears once demos have been run) */}
      <div className="relative aspect-video rounded-t-2xl overflow-hidden">
        <OptImage src="/robo/slide-1.webp" alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <CoverChip demo>Demo Module</CoverChip>
      </div>
      <div className="p-5">
        {/* "All grades" said once (the K-8 pill), not four times */}
        <div className="text-[15px] font-semibold leading-snug" style={{ color: "var(--ctp-text)" }}>Demo Classes</div>
        <p className="text-[13px] leading-relaxed line-clamp-2 mt-0.5 mb-3" style={{ color: "var(--ctp-subtext0)" }}>
          Pitch ClassLab to any grade: four wow lessons, zero prep.
        </p>
        <div className="flex items-center gap-2 text-[11px] flex-wrap">
          <Tag>K-8</Tag>
          <Tag>4 classes</Tag>
        </div>
        {demosRun > 0 && (
          <div className="mt-3">
            <div className="h-1 rounded-full" style={{ backgroundColor: "var(--ctp-surface1)" }}>
              <div className="h-full rounded-full" style={{ width: `${(demosRun / DEMO_MODULE.length) * 100}%`, backgroundColor: "var(--ctp-green)" }} />
            </div>
            <div className="text-[11px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>{demosRun} of {DEMO_MODULE.length} run</div>
          </div>
        )}
        <div className="flex items-center mt-3">
          <span className="ml-auto px-3.5 py-1.5 rounded-full font-extrabold text-[12px]"
            style={{ background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 4px 14px var(--lab-cta-glow)" }}>
            Open →
          </span>
        </div>
      </div>
    </article>
  );
}

/** Honest fiction: dashed, muted, no sticker, no CTA, not clickable. */
function ComingSoonCard({ m }: { m: ModuleEntry }) {
  return (
    <article className="relative rounded-2xl" aria-disabled="true"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1.5px dashed var(--ctp-surface1)", cursor: "default" }}>
      <div className="relative aspect-video rounded-t-2xl overflow-hidden">
        <OptImage src={m.art} alt="" className="absolute inset-0 w-full h-full object-cover saturate-50 opacity-70" loading="lazy" />
        <CoverChip>Module {m.num}</CoverChip>
        <span className="absolute top-2 right-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold"
          style={{ backgroundColor: "rgba(17,17,27,0.78)", color: "var(--ctp-peach)", border: "1px solid rgba(250,179,135,0.4)", backdropFilter: "blur(6px)" }}>
          Coming soon
        </span>
      </div>
      <div className="p-5">
        <div className="text-[15px] font-semibold leading-snug" style={{ color: "var(--ctp-subtext0)" }}>{m.title}</div>
        <p className="text-[13px] leading-relaxed line-clamp-2 mt-0.5 mb-3" style={{ color: "var(--ctp-subtext0)" }}>{m.hook}</p>
        <div className="flex items-center gap-2 text-[11px] flex-wrap">
          <Tag>{m.lessonCount} lessons planned</Tag>
          <Tag>{m.conceptSpan}</Tag>
        </div>
      </div>
    </article>
  );
}

function CoverChip({ children, demo }: { children: React.ReactNode; demo?: boolean }) {
  return (
    <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide"
      style={demo
        ? { backgroundColor: "var(--ctp-peach)", color: "#11111b" }
        : { backgroundColor: "rgba(17,17,27,0.78)", color: "#ffffff", backdropFilter: "blur(6px)" }}>
      {children}
    </span>
  );
}

function ConceptPill({ label }: { label: string }) {
  return (
    <span className="px-2 py-0.5 rounded font-bold" style={{ backgroundColor: "var(--lab-tag-mauve)", color: "var(--ctp-mauve)" }}>
      {`🎯 ${label}`}
    </span>
  );
}

function Tag({ children }: { children: React.ReactNode }) {
  return (
    <span className="px-2 py-0.5 rounded font-medium" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
      {children}
    </span>
  );
}

function ScopeSelect({ value, onChange, options }: { value: string; onChange: (v: string) => void; options: { value: string; label: string }[] }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="rounded-xl px-3 py-2 text-[13px] font-bold cursor-pointer"
      style={{
        backgroundColor: "var(--lab-glass)",
        backdropFilter: "blur(10px)",
        WebkitBackdropFilter: "blur(10px)",
        color: "var(--ctp-text)",
        border: "1px solid var(--lab-card-bd)",
      }}
    >
      {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}
