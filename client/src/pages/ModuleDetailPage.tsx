// ── Projects Phase 2 (ideation): module detail ──────────────────────────────
// The drill-in for one module: hero (cover, tags, rollup, continue CTA),
// concept coverage, then the lessons as a 2-COLUMN GRID of production-style
// cards (the ProjectCard anatomy — status line, title, hook, pills, corner
// sticker — upgraded with the lesson's own art; CTA pinned right). Module 1 is
// REAL (tiny-* lessons, live progress, real links); placeholder modules render
// an honest coming-soon panel.
// All surfaces derive from theme tokens so dark / vibe / light all take.
import { Link, Navigate, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { isStudentView } from "@/lib/labPersona";
import { LabBackdrop } from "@/components/lab/LabBackdrop";
import { CODING_G12_MODULES, type LessonEntry } from "@/data/boardCatalog";

/** Decorative media only: never start trailers for reduced-motion users. */
const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

/** Frosted structural panel (spec: base @ 0.7 + blur; page is Mocha-locked). */
const FROST = "var(--lab-glass)";

export function ModuleDetailPage() {
  const { moduleId = "" } = useParams();
  const projects = useStore((s) => s.projects);
  const mod = CODING_G12_MODULES.find((m) => m.id === moduleId);
  if (!mod) return <Navigate to="/projects" replace />;

  const lessons = mod.lessons ?? [];
  const done = (id: string) => !!projects[id]?.completedAt;
  const prog = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };
  const doneCount = lessons.filter((l) => done(l.projectId)).length;
  const next = lessons.find((l) => !done(l.projectId)) ?? lessons[lessons.length - 1];
  const concepts = [...new Set(lessons.map((l) => l.concept))];
  // Student contract matches the board: done + current are open, the future
  // unlocks in class (the page previously hardcoded teacher-open-everything).
  const student = isStudentView();
  const currentIdx = lessons.findIndex((l) => l.projectId === next.projectId);

  return (
    <div className="lab-mocha h-full overflow-hidden relative" style={{ backgroundColor: "var(--ctp-base)" }}>
      <LabBackdrop />

      <div className="absolute inset-0 overflow-y-auto">
        <div className="relative max-w-5xl mx-auto px-10 py-8">

          <Link to="/projects" className="inline-flex items-center gap-2 text-[13px] font-bold mb-4"
            style={{ color: "rgba(205,214,244,0.8)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
            ← All modules
          </Link>

          {/* hero — frosted banner style, theme-token derived */}
          <div className="rounded-2xl overflow-hidden md:flex mb-4"
            style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
            <div className="relative md:w-[42%] shrink-0 min-h-[210px]">
              {mod.trailer && !REDUCED_MOTION ? (
                <video
                  autoPlay muted loop playsInline
                  poster={mod.art}
                  preload="auto"
                  className="absolute inset-0 w-full h-full object-cover"
                  aria-hidden
                  onCanPlay={(e) => { e.currentTarget.play().catch(() => {}); }}
                >
                  <source src={mod.trailer} type="video/mp4" />
                </video>
              ) : (
                <OptImage src={mod.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
              )}
            </div>
            <div className="p-6 flex-1">
              <div className="flex items-center gap-2 mb-2 text-[10px] font-bold uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-blue)" }}>Coding · Grades 1-2</span>
                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>Module {mod.num} of {CODING_G12_MODULES.length}</span>
              </div>
              <h1 className="text-2xl font-extrabold" style={{ color: "var(--ctp-text)" }}>{mod.title}</h1>
              <p className="text-[13.5px] mt-1.5" style={{ color: "var(--ctp-subtext0)" }}>{mod.hook}</p>
              <div className="text-[12px] mt-3" style={{ color: "var(--ctp-subtext0)" }}>
                {mod.lessonCount} lessons · {mod.minutesPerLesson} · {mod.conceptSpan}
              </div>
              {lessons.length > 0 && (
                <>
                  <div className="mt-3 h-1.5 rounded-full max-w-sm" style={{ backgroundColor: "var(--ctp-surface1)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(doneCount / lessons.length) * 100}%`, background: "linear-gradient(90deg, var(--ctp-green), var(--ctp-yellow))" }} />
                  </div>
                  <div className="text-[12px] mt-1.5 mb-4" style={{ color: "var(--ctp-subtext0)" }}>
                    {doneCount} of {lessons.length} lessons done{doneCount < lessons.length ? ` · next up: L${next.num} ${next.title}` : " · module complete 🎉"}
                  </div>
                  <Link
                    to={`/projects/${next.projectId}`}
                    onClick={(e) => clickClearsRoom(e, `/projects/${next.projectId}`)}
                    className="inline-block px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce"
                    style={{ background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 8px 24px var(--lab-cta-glow)" }}
                  >
                    {student
                      ? `▶ Play Mission ${next.num}`
                      : doneCount > 0 || lessons.some((l) => prog(l.projectId)) ? `Continue L${next.num} →` : "Start Lesson 1 →"}
                  </Link>
                </>
              )}
            </div>
          </div>

          {lessons.length > 0 ? (
            <>
              {/* concept coverage */}
              <div className="rounded-lg px-5 py-3.5 mb-4 flex items-center gap-2 flex-wrap"
                style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
                <span className="text-[10.5px] font-extrabold tracking-widest" style={{ color: "var(--ctp-subtext0)" }}>TEACHES</span>
                {concepts.map((c) => {
                  const covered = lessons.some((l) => l.concept === c && done(l.projectId));
                  return (
                    <span key={c} className="px-3 py-1 rounded-full text-[11.5px] font-bold"
                      style={{ backgroundColor: "var(--ctp-surface0)", color: covered ? "var(--ctp-green)" : "var(--ctp-subtext0)" }}>
                      {covered ? "✓ " : ""}{c}
                    </span>
                  );
                })}
              </div>

              {/* lessons — 2-column grid of production-style cards */}
              <div className="mb-3 flex items-baseline">
                <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-text)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
                  Lessons
                </h2>
                <span className="ml-auto text-[12px]" style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
                  {student ? "Missions unlock as your class plays" : "Teacher view · every lesson open"}
                </span>
              </div>
              <div className="rounded-lg overflow-hidden mb-4"
                style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
                {lessons.map((l, i) => (
                  <LessonRow key={l.projectId} lesson={l} first={i === 0} isDone={done(l.projectId)} isNext={l.projectId === next.projectId && !done(l.projectId)} inProg={prog(l.projectId)} gated={student && i > currentIdx} />
                ))}
              </div>

              {!student && (
                <div className="rounded-lg px-5 py-3 text-[12.5px] flex items-center gap-2.5"
                  style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--ctp-green)" }} />
                  As a teacher you can open any lesson any time. Students see these unlock as you teach them in class.
                </div>
              )}
            </>
          ) : (
            /* placeholder module — honest coming-soon panel */
            <div className="rounded-lg p-10 text-center"
              style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1.5px dashed var(--ctp-surface1)" }}>
              <div className="text-[15px] font-extrabold mb-1" style={{ color: "var(--ctp-text)" }}>This module is on the roadmap</div>
              <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
                Module {mod.num} · {mod.title} is a layout stand-in on this ideation branch. Its lesson list appears here once the module is authored.
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/** Generous list row: big art (the anchor), stacked title/hook, status line,
 *  pills, CTA pinned right. Whole row is the link (prod behavior). */
function LessonRow({ lesson, first, isDone, isNext, inProg, gated }: { lesson: LessonEntry; first: boolean; isDone: boolean; isNext: boolean; inProg: boolean; gated?: boolean }) {
  const status = isDone
    ? { label: "Completed", color: "var(--ctp-green)" }
    : isNext
      ? { label: "Up next", color: "var(--ctp-yellow)" }
      : inProg
        ? { label: "In Progress", color: "var(--ctp-yellow)" }
        : { label: "Not started", color: "var(--ctp-subtext0)" };
  const cta = isDone ? "Replay" : isNext ? (inProg ? "Continue →" : "Start →") : "Open";
  const path = `/projects/${lesson.projectId}`;

  // Student-gated future mission: visible, dimmed, not clickable — the same
  // "unlocks in class" language the rest of the product uses.
  if (gated) {
    return (
      <div className="flex items-center gap-5 px-5 py-4" aria-disabled="true"
        style={{ borderTop: first ? "none" : "1px solid var(--ctp-surface1)", opacity: 0.65, cursor: "default" }}>
        <span className="relative w-[150px] h-[92px] rounded-xl overflow-hidden shrink-0">
          <OptImage src={lesson.art} alt="" className="absolute inset-0 w-full h-full object-cover saturate-50 brightness-75" loading="lazy" />
          <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide"
            style={{ backgroundColor: "rgba(17,17,27,0.78)", color: "#ffffff", backdropFilter: "blur(6px)" }}>
            L{lesson.num}
          </span>
        </span>
        <span className="flex-1 min-w-0">
          <span className="block text-[15px] font-semibold leading-snug line-clamp-2" style={{ color: "var(--ctp-subtext0)" }}>
            {lesson.title}
          </span>
          <span className="block text-[13px] mt-0.5 line-clamp-2" style={{ color: "var(--ctp-subtext0)" }}>{lesson.hook}</span>
        </span>
        <span className="text-[12.5px] font-bold shrink-0 flex items-center gap-1.5" style={{ color: "var(--ctp-mauve)" }}>
          <span aria-hidden>🔒</span> Unlocks in class
        </span>
      </div>
    );
  }

  return (
    <Link
      to={path}
      onClick={(e) => clickClearsRoom(e, path)}
      className="flex items-center gap-5 px-5 py-4 transition-colors"
      style={{ borderTop: first ? "none" : "1px solid var(--ctp-surface1)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--ctp-surface2) 30%, transparent)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
    >
      {/* the image is the row's anchor: big, with the lesson chip on it */}
      <span className="relative w-[150px] h-[92px] rounded-xl overflow-hidden shrink-0">
        <OptImage src={lesson.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tracking-wider"
          style={isDone
            ? { backgroundColor: "var(--ctp-green)", color: "#11111b" }
            : { backgroundColor: "rgba(17,17,27,0.78)", color: "#ffffff", backdropFilter: "blur(6px)" }}>
          {isDone ? "✓ L" + lesson.num : `L${lesson.num}`}
        </span>
      </span>

      <span className="flex-1 min-w-0">
        {/* defaults are silent: only exceptional states (up next / in progress /
            completed) earn a status line — never "Not started" ×8 */}
        {(isDone || isNext || inProg) && (
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: status.color }} />
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: status.color }}>{status.label}</span>
          </span>
        )}
        <span className="block text-[15px] font-semibold leading-snug mt-0.5 line-clamp-2" style={{ color: "var(--ctp-text)" }}>
          {lesson.title}
        </span>
        <span className="block text-[13px] mt-0.5 line-clamp-2" style={{ color: "var(--ctp-subtext0)" }}>{lesson.hook}</span>
        <span className="flex items-center gap-2 text-[11px] mt-2">
          <span className="px-2 py-0.5 rounded font-bold" style={{ backgroundColor: "var(--lab-tag-mauve)", color: "var(--ctp-mauve)" }}>
            {`🎯 ${lesson.concept}`}
          </span>
          <span className="px-2 py-0.5 rounded font-medium" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
            ⏱ {lesson.minutes} min
          </span>
        </span>
      </span>

      <span className="px-4 py-2 rounded-full font-extrabold text-[12.5px] shrink-0 press-bounce"
        style={isNext
          ? { background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 6px 18px var(--lab-cta-glow)" }
          : { backgroundColor: "var(--ctp-surface1)", color: isDone ? "var(--ctp-green)" : "var(--ctp-text)" }}>
        {cta}
      </span>
    </Link>
  );
}
