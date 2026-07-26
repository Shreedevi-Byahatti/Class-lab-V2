// ── Projects page Phase 2 (ideation branch): course/module board ────────────
// IA: hero = the ONE active module (CTA → its next lesson); below it ALL
// modules of the selected course×grade as a grid. Teachers get Course+Grade
// selects (course list = eligibility) and the Demo Module as the ALWAYS-FIRST
// card; students are grade-mapped (no selects, no demos, later modules gated).
//
// Design language: deliberately REUSES the existing system — mantle cards +
// surface0 borders, ✨ New corner sticker, ● status line, 🎯/Grade/⏱ pills,
// hero-text greeting, frosted banner, press-bounce, the locked-card pattern —
// with the only additions being the cover-art strip and the module chip.
// Backdrop video + lab ornaments are unchanged from LandingPage.
import { Link, useNavigate } from "react-router-dom";
import { useState } from "react";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { Flame, OrbitSparkles } from "@/components/lab/LabOrnaments";
import { isStudentSession } from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import {
  COMING_SOON_COPY, COURSE_LABEL, DEMO_MODULE, GRADE_BANDS, MODULE_1_LESSONS,
  modulesFor, type CourseId, type ModuleEntry,
} from "@/data/boardCatalog";

/** Same behavior as LandingPage: opening from the board always means "my
 *  sandbox copy", so a leftover room context is cleared first. */
function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

export function ProjectsBoardPage() {
  const profileHandle = useStore((s) => s.profile.handle);
  const studentName = useStore((s) => s.studentName);
  const projects = useStore((s) => s.projects);
  const navigate = useNavigate();

  // Teacher scope selects. Course options = the courses this account is
  // ELIGIBLE for (stubbed to both until the entitlement model lands).
  const [course, setCourse] = useState<CourseId>("coding");
  const [grade, setGrade] = useState<string>("1-2");
  // DEV-only persona preview so the student rendering can be felt without a
  // play link. Real student sessions take the student path automatically.
  const [devStudent, setDevStudent] = useState(false);
  const asStudent = isStudentSession() || devStudent;

  const lessonDone = (id: string) => !!projects[id]?.completedAt;
  const lessonProg = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };

  // Module 1 (the only real module): rollup + next lesson from REAL progress.
  const m1Done = MODULE_1_LESSONS.filter((l) => lessonDone(l.projectId)).length;
  const m1Next = MODULE_1_LESSONS.find((l) => !lessonDone(l.projectId)) ?? MODULE_1_LESSONS[MODULE_1_LESSONS.length - 1];
  const m1Started = m1Done > 0 || MODULE_1_LESSONS.some((l) => lessonProg(l.projectId));

  const demosRun = DEMO_MODULE.filter((d) => lessonDone(d.projectId) || lessonProg(d.projectId)).length;

  const modules = modulesFor(course, grade);
  const comingSoon = COMING_SOON_COPY[`${course}|${grade}`];
  const totalLessons = modules.reduce((n, m) => n + m.lessonCount, 0);

  const greetName = profileHandle || studentName || "friend";

  return (
    <div className="lab-mocha h-full overflow-hidden relative" style={{ backgroundColor: "var(--ctp-base)" }}>
      {/* Lab-scene backdrop — identical to LandingPage: fixed video, bottom-pinned. */}
      <video autoPlay muted loop playsInline poster="/home-backdrop.png" preload="auto" aria-hidden
        className="absolute inset-x-0 bottom-0 w-full h-auto pointer-events-none">
        <source src="/home-backdrop.mp4" type="video/mp4" />
      </video>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", left: "4vw", opacity: 0.85 }}>
        <OrbitSparkles size={70} />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "8vh", right: "6vw", opacity: 0.75 }}>
        <Flame size={32} />
      </div>

      <div className="absolute inset-0 overflow-y-auto">
        <div className="relative max-w-6xl mx-auto px-10 py-10">

          {/* Header — UNBOXED: the greeting floats on the lab scene (no panel),
              and the teacher's Course/Grade selects stand alone top-right as
              their own control cluster. Students are grade-mapped: no selects. */}
          <div className="mb-8 flex items-end justify-between gap-6">
            <div>
              {/* drop-shadow (not text-shadow) so the gradient-clipped headline
                  keeps a clean halo over the video */}
              <h1 className="text-3xl font-extrabold mb-1 hero-text" style={{ filter: "drop-shadow(0 2px 10px rgba(0,0,0,0.55))" }}>
                Hey, {greetName} 👋
              </h1>
              <p className="text-[14px]" style={{ color: "rgba(205,214,244,0.8)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
                {asStudent ? "Welcome back! Your next mission is ready." : "Your courses, organised by module. Demos for every grade live in the Demo Module."}
              </p>
            </div>
            {!asStudent && (
              <div className="hidden md:flex items-center gap-4 text-[12px] font-bold"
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
            )}
          </div>

          {/* ── HERO: the active module, CTA straight to its next lesson.
                 Reuses the ContinueHero visual (gradient over frosted dark). ── */}
          <section className="mb-8">
            <h2 className="text-[12px] font-bold uppercase tracking-wider mb-3" style={{ color: "var(--ctp-red)" }}>
              🔥 Active module
            </h2>
            <div
              className="rounded-2xl overflow-hidden md:flex"
              style={{
                background:
                  "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(243,139,168,0.14) 60%, rgba(250,179,135,0.10) 100%), var(--lab-glass)",
                backdropFilter: "blur(12px)",
                WebkitBackdropFilter: "blur(12px)",
                border: "1px solid var(--ctp-surface0)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.35)",
              }}
            >
              {/* cover = clean art, nothing stretched over it */}
              <div className="relative md:w-[46%] shrink-0 min-h-[200px]">
                <OptImage src={m1Next.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
              </div>
              <div className="p-6 flex-1 flex flex-col">
                <div className="flex items-center gap-2 mb-2 text-[10px] font-bold uppercase tracking-wider">
                  <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-blue)" }}>Coding · Grades 1-2</span>
                  <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>Module 1 of {modules.length || 10}</span>
                </div>
                <div className="text-xl font-extrabold" style={{ color: "var(--ctp-text)" }}>Tiny&apos;s Coding Fundamentals</div>
                <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>{m1Next.hook}</p>
                {/* compact progress cluster (short bar, not a stretched strip) */}
                <div className="mt-3 flex items-center gap-3">
                  <div className="h-1.5 w-44 rounded-full" style={{ backgroundColor: "var(--ctp-surface1)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(m1Done / MODULE_1_LESSONS.length) * 100}%`, background: "linear-gradient(90deg, var(--ctp-green), var(--ctp-yellow))" }} />
                  </div>
                  <span className="text-[12px] font-semibold" style={{ color: "var(--ctp-subtext0)" }}>
                    {m1Done} of {MODULE_1_LESSONS.length} lessons
                  </span>
                </div>
                <div className="text-[12px] mt-1.5" style={{ color: "var(--ctp-overlay1)" }}>
                  Next: L{m1Next.num} {m1Next.title} · ~30 min · {m1Next.concept}
                </div>
                <div className="flex items-center gap-3 mt-auto pt-4">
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

          {/* ── Modules grid: Demo Module first (teachers), then every module. ── */}
          <section className="mb-8">
            <div className="mb-3 flex items-baseline gap-3">
              <div>
                {/* on-video text: Mocha text tone (never pure white — halation) */}
                <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-text)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
                  Your modules · {COURSE_LABEL[course]} · {grade.includes("-") ? `Grades ${grade}` : `Grade ${grade}`}
                </h2>
              </div>
              <span className="ml-auto text-[12px]" style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
                {modules.length > 0 ? `${modules.length} modules · ${totalLessons} lessons · ${m1Done} done` : "modules coming soon"}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {/* Demo Module — teacher-only, ALWAYS the first card. */}
              {!asStudent && (
                <ModuleCard
                  onOpen={() => navigate("/projects/demos")}
                  cover="/robo/slide-1.webp"
                  chip="DEMO MODULE" chipDemo
                  sticker={demosRun === 0 ? "new" : undefined}
                  title="Demo Classes · All Grades"
                  hook="One ready-to-run demo for every grade band."
                  pills={<><ConceptPill label="Robo · Pizza · World Cup · Comic" /><Tag>K-8</Tag><Tag>4 demos</Tag></>}
                  progress={demosRun > 0 ? { pct: (demosRun / DEMO_MODULE.length) * 100, label: `${demosRun} of ${DEMO_MODULE.length} run` } : undefined}
                  cta="Browse demos →" ctaTo="/projects/demos"
                />
              )}

              {modules.map((m) => (
                <ModuleCard
                  key={m.id}
                  onOpen={() => navigate(`/projects/module/${m.id}`)}
                  cover={m.art}
                  chip={`MODULE ${m.num}`}
                  sticker={m.id === "module-1" ? (m1Started ? "active" : undefined) : undefined}
                  title={m.title}
                  hook={m.hook}
                  pills={<><ConceptPill label={m.conceptSpan} /><Tag>{m.lessonCount} lessons</Tag><Tag>⏱ {m.minutesPerLesson}</Tag></>}
                  progress={m.id === "module-1" && m1Done > 0 ? { pct: (m1Done / m.lessonCount) * 100, label: `${m1Done} of ${m.lessonCount} lessons · next: L${m1Next.num} ${m1Next.title}` } : undefined}
                  gated={asStudent && m.id !== "module-1"}
                  cta={m.id === "module-1" ? (m1Started ? `Continue L${m1Next.num} →` : "Start →") : "Details →"}
                  ctaTo={m.id === "module-1" ? `/projects/${m1Next.projectId}` : `/projects/module/${m.id}`}
                  ctaClearsRoom={m.id === "module-1"}
                />
              ))}

              {/* Course×grade combos without paid modules yet: honest note; the
                  Demo Module card above stays put so the demo is one tap away. */}
              {modules.length === 0 && comingSoon && (
                <div
                  className="rounded-lg p-6 grid place-items-center text-center min-h-[200px]"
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
        </div>
      </div>

      {/* DEV: persona preview for this ideation branch only. */}
      {!isStudentSession() && (
        <button
          onClick={() => setDevStudent((v) => !v)}
          className="fixed bottom-3 left-3 z-20 px-2.5 py-1 rounded-full text-[10.5px] font-bold"
          style={{ backgroundColor: "var(--ctp-mantle)", color: "var(--ctp-overlay1)", border: "1px solid var(--ctp-surface0)" }}
          title="Ideation-only preview toggle"
        >
          DEV · viewing as {devStudent ? "student" : "teacher"}
        </button>
      )}
    </div>
  );
}

/* ── The one card contract (evolved from ProjectCard, same tokens) ─────────── */

function ModuleCard({
  onOpen, cover, chip, chipDemo, sticker, title, hook, pills, progress, gated, cta, ctaTo, ctaClearsRoom,
}: {
  onOpen: () => void;
  cover: string;
  chip: string;
  chipDemo?: boolean;
  sticker?: "new" | "active";
  title: string;
  hook: string;
  pills: React.ReactNode;
  progress?: { pct: number; label: string };
  gated?: boolean;
  cta: string;
  ctaTo: string;
  ctaClearsRoom?: boolean;
}) {
  const navigate = useNavigate();
  const body = (
    <>
      {/* corner sticker — the existing ✨ New treatment */}
      {sticker === "new" && !gated && (
        <span className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-lg z-10"
          style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 4px 12px rgba(255,45,135,0.4)" }}>
          ✨ New
        </span>
      )}
      {sticker === "active" && (
        <span className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide z-10"
          style={{ backgroundColor: "var(--ctp-yellow)", color: "#11111b" }}>
          Active
        </span>
      )}

      {/* rounded on the cover (not the wrapper) so corner stickers poke out like prod */}
      <div className="relative aspect-video rounded-t-2xl overflow-hidden">
        <OptImage src={cover} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tracking-wider"
          style={chipDemo
            ? { backgroundColor: "var(--ctp-peach)", color: "#11111b" }
            : { backgroundColor: "rgba(17,17,27,0.78)", color: "#ffffff", backdropFilter: "blur(6px)" }}>
          {chip}
        </span>
      </div>

      <div className="p-5">
        <div className="text-[15px] font-semibold leading-snug" style={{ color: "var(--ctp-text)" }}>{title}</div>
        <p className="text-[13px] leading-relaxed line-clamp-1 mt-0.5 mb-3" style={{ color: "var(--ctp-subtext0)" }}>{hook}</p>

        <div className="flex items-center gap-2 text-[11px] flex-wrap" style={{ color: "var(--ctp-overlay1)" }}>{pills}</div>

        {progress && (
          <div className="mt-3">
            <div className="h-1 rounded-full" style={{ backgroundColor: "var(--ctp-surface1)" }}>
              <div className="h-full rounded-full" style={{ width: `${progress.pct}%`, backgroundColor: "var(--ctp-green)" }} />
            </div>
            <div className="text-[11px] mt-1" style={{ color: "var(--ctp-overlay1)" }}>{progress.label}</div>
          </div>
        )}

        {gated ? (
          // existing locked treatment, verbatim language
          <div className="text-[12px] font-semibold mt-3 flex items-center gap-1.5" style={{ color: "var(--ctp-mauve)" }}>
            <span aria-hidden>🔒</span> Your teacher will unlock this in class
          </div>
        ) : (
          <div className="flex items-center mt-3">
            <Link
              to={ctaTo}
              onClick={(e) => { e.stopPropagation(); if (ctaClearsRoom) clickClearsRoom(e, ctaTo); }}
              className="ml-auto px-3.5 py-1.5 rounded-full font-extrabold text-[12px] press-bounce"
              style={{ background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 4px 14px var(--lab-cta-glow)" }}
            >
              {cta}
            </Link>
          </div>
        )}
      </div>
    </>
  );

  if (gated) {
    return (
      <div className="relative rounded-2xl" aria-disabled="true"
        style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--lab-card-bd)", opacity: 0.6, cursor: "not-allowed" }}
        title="Your teacher hasn't unlocked this module yet">
        {body}
      </div>
    );
  }
  return (
    <div
      role="button" tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onOpen(); } }}
      className="group relative rounded-2xl cursor-pointer transition-all"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--lab-card-bd)" }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface2)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--lab-card-bd)"; }}
    >
      {body}
    </div>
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
        // standalone frosted control over the video (no shared tray)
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
