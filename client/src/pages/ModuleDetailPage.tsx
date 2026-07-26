// ── Projects Phase 2 (ideation): module detail ──────────────────────────────
// The drill-in for one module: hero (cover, tags, rollup, continue CTA),
// concept coverage, then every lesson as a row. Module 1 is REAL (tiny-*
// lessons, live progress, real links); placeholder modules render an honest
// coming-soon panel. Same design tokens as the board; backdrop unchanged.
import { Link, Navigate, useParams } from "react-router-dom";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { OrbitSparkles } from "@/components/lab/LabOrnaments";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { CODING_G12_MODULES, MODULE_1_LESSONS } from "@/data/boardCatalog";

function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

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

  return (
    <div className="h-full overflow-hidden relative" style={{ backgroundColor: "var(--ctp-base)" }}>
      <video autoPlay muted loop playsInline poster="/home-backdrop.png" preload="auto" aria-hidden
        className="absolute inset-x-0 bottom-0 w-full h-auto pointer-events-none">
        <source src="/home-backdrop.mp4" type="video/mp4" />
      </video>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", left: "4vw", opacity: 0.85 }}>
        <OrbitSparkles size={70} />
      </div>

      <div className="absolute inset-0 overflow-y-auto">
        <div className="relative max-w-5xl mx-auto px-10 py-8">

          <Link to="/projects" className="inline-flex items-center gap-2 text-[13px] font-bold mb-4"
            style={{ color: "rgba(255,255,255,0.75)", textShadow: "0 1px 6px rgba(0,0,0,0.5)" }}>
            ← All modules
          </Link>

          {/* hero — frosted banner style */}
          <div className="rounded-2xl overflow-hidden md:flex mb-4"
            style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
            <div className="relative md:w-[42%] shrink-0 min-h-[210px]">
              <OptImage src={mod.art} alt="" className="absolute inset-0 w-full h-full object-cover" />
            </div>
            <div className="p-6 flex-1">
              <div className="flex items-center gap-2 mb-2 text-[10px] font-bold uppercase tracking-wider">
                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-blue)" }}>Coding · Grades 1-2</span>
                <span className="px-2 py-0.5 rounded" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>Module {mod.num} of {CODING_G12_MODULES.length}</span>
              </div>
              <h1 className="text-2xl font-extrabold" style={{ color: "var(--ctp-text)" }}>{mod.title}</h1>
              <p className="text-[13.5px] mt-1.5" style={{ color: "var(--ctp-subtext0)" }}>{mod.hook}</p>
              <div className="text-[12px] mt-3" style={{ color: "var(--ctp-overlay1)" }}>
                {mod.lessonCount} lessons · {mod.minutesPerLesson} · {mod.conceptSpan}
              </div>
              {lessons.length > 0 && (
                <>
                  <div className="mt-3 h-1.5 rounded-full max-w-sm" style={{ backgroundColor: "var(--ctp-surface0)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(doneCount / lessons.length) * 100}%`, background: "linear-gradient(90deg, var(--ctp-green), var(--snap-yellow))" }} />
                  </div>
                  <div className="text-[12px] mt-1.5 mb-4" style={{ color: "var(--ctp-overlay1)" }}>
                    {doneCount} of {lessons.length} lessons done{doneCount < lessons.length ? ` · next up: L${next.num} ${next.title}` : " · module complete 🎉"}
                  </div>
                  <Link
                    to={`/projects/${next.projectId}`}
                    onClick={(e) => clickClearsRoom(e, `/projects/${next.projectId}`)}
                    className="inline-block px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce"
                    style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 8px 24px rgba(255,45,135,0.4)" }}
                  >
                    {doneCount > 0 || lessons.some((l) => prog(l.projectId)) ? `Continue L${next.num} →` : "Start Lesson 1 →"}
                  </Link>
                </>
              )}
            </div>
          </div>

          {lessons.length > 0 ? (
            <>
              {/* concept coverage */}
              <div className="rounded-lg px-5 py-3.5 mb-4 flex items-center gap-2 flex-wrap"
                style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
                <span className="text-[10.5px] font-extrabold tracking-widest" style={{ color: "var(--ctp-overlay1)" }}>TEACHES</span>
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

              {/* lesson rows */}
              <div className="rounded-lg overflow-hidden mb-4"
                style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
                <div className="flex items-baseline px-5 pt-4 pb-2">
                  <h2 className="text-[14px] font-extrabold" style={{ color: "var(--ctp-text)" }}>Lessons</h2>
                  <span className="ml-auto text-[11.5px]" style={{ color: "var(--ctp-overlay1)" }}>Teacher view · every lesson open</span>
                </div>
                {lessons.map((l) => {
                  const isDone = done(l.projectId);
                  const isNext = l.projectId === next.projectId && !isDone;
                  return (
                    <Link
                      key={l.projectId}
                      to={`/projects/${l.projectId}`}
                      onClick={(e) => clickClearsRoom(e, `/projects/${l.projectId}`)}
                      className="flex items-center gap-4 px-5 py-3 transition-colors"
                      style={{ borderTop: "1px solid var(--ctp-surface0)" }}
                      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(49,50,68,0.4)"; }}
                      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
                    >
                      <span className="w-7 h-7 rounded-lg grid place-items-center text-[11px] font-extrabold shrink-0"
                        style={isDone
                          ? { backgroundColor: "rgba(166,227,161,0.16)", color: "var(--ctp-green)" }
                          : isNext
                            ? { backgroundColor: "rgba(249,226,175,0.16)", color: "var(--ctp-yellow)" }
                            : { backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
                        {isDone ? "✓" : `L${l.num}`}
                      </span>
                      <span className="relative w-[86px] h-[54px] rounded-lg overflow-hidden shrink-0 hidden sm:block">
                        <OptImage src={l.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                      </span>
                      <span className="flex-1 min-w-0">
                        <span className="block text-[13.5px] font-bold truncate" style={{ color: "var(--ctp-text)" }}>L{l.num} · {l.title}</span>
                        <span className="block text-[11.5px] truncate" style={{ color: "var(--ctp-overlay1)" }}>{l.hook}</span>
                      </span>
                      <span className="hidden md:inline px-2 py-0.5 rounded text-[10px] font-bold shrink-0"
                        style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-mauve)" }}>
                        🎯 {l.concept}
                      </span>
                      <span className="text-[11px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>⏱ {l.minutes} min</span>
                      <span className="px-3 py-1 rounded-full text-[11.5px] font-extrabold shrink-0"
                        style={isNext
                          ? { backgroundColor: "var(--ctp-mauve)", color: "#11111b" }
                          : { border: "1px solid var(--ctp-surface1)", color: isDone ? "var(--ctp-green)" : "var(--ctp-subtext0)" }}>
                        {isDone ? "Replay" : isNext ? "Continue →" : "Open"}
                      </span>
                    </Link>
                  );
                })}
              </div>

              <div className="rounded-lg px-5 py-3 text-[12.5px] flex items-center gap-2.5"
                style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
                <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--ctp-green)" }} />
                As a teacher you can open any lesson any time. Students see these unlock as you teach them in class.
              </div>
            </>
          ) : (
            /* placeholder module — honest coming-soon panel */
            <div className="rounded-lg p-10 text-center"
              style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1.5px dashed var(--ctp-surface1)" }}>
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
