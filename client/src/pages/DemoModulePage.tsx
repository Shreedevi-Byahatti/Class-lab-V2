// ── Projects Phase 2 (ideation): the Demo Module ────────────────────────────
// Teacher-only. Every grade band's ready-to-run demo class in one place; all
// four entries are REAL projects (the CTA opens the live lesson in sandbox).
// Students are bounced to /projects. Same tokens as the board.
import { Link, Navigate } from "react-router-dom";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { OrbitSparkles } from "@/components/lab/LabOrnaments";
import { isStudentSession } from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { DEMO_MODULE } from "@/data/boardCatalog";

function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

const COURSE_TAG_COLOR: Record<string, string> = {
  coding: "var(--ctp-blue)",
  maths: "var(--ctp-green)",
  ai: "var(--snap-pink)",
};

export function DemoModulePage() {
  const projects = useStore((s) => s.projects);
  if (isStudentSession()) return <Navigate to="/projects" replace />;

  const ran = (id: string) => {
    const st = projects[id];
    return !!st?.completedAt || !!(st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0));
  };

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

          <div className="rounded-2xl p-6 mb-4 flex items-center gap-5"
            style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid rgba(250,179,135,0.35)" }}>
            <span className="w-14 h-14 rounded-2xl grid place-items-center shrink-0"
              style={{ backgroundColor: "rgba(250,179,135,0.14)", border: "1px solid rgba(250,179,135,0.3)" }}>
              <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="var(--ctp-peach)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <polygon points="6 3 20 12 6 21 6 3" />
              </svg>
            </span>
            <div className="flex-1">
              <h1 className="text-2xl font-extrabold" style={{ color: "var(--ctp-text)" }}>Demo Module</h1>
              <p className="text-[13px] mt-1 max-w-2xl" style={{ color: "var(--ctp-subtext0)" }}>
                One ready-to-run demo class for every grade band. Whatever grade walks in, you have a wow lesson loaded.
              </p>
            </div>
            <span className="px-3 py-1.5 rounded-full text-[10px] font-extrabold tracking-wider shrink-0"
              style={{ backgroundColor: "rgba(250,179,135,0.16)", color: "var(--ctp-peach)", border: "1px solid rgba(250,179,135,0.3)" }}>
              TEACHERS ONLY
            </span>
          </div>

          <div className="rounded-lg overflow-hidden mb-4"
            style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
            <div className="flex items-baseline px-5 pt-4 pb-2">
              <h2 className="text-[14px] font-extrabold" style={{ color: "var(--ctp-text)" }}>Demo classes</h2>
              <span className="ml-auto text-[11.5px]" style={{ color: "var(--ctp-overlay1)" }}>
                {DEMO_MODULE.length} demos · K-8 · students never see this module
              </span>
            </div>
            {DEMO_MODULE.map((d) => {
              const wasRun = ran(d.projectId);
              return (
                <Link
                  key={d.projectId}
                  to={`/projects/${d.projectId}`}
                  onClick={(e) => clickClearsRoom(e, `/projects/${d.projectId}`)}
                  className="flex items-center gap-4 px-5 py-3.5 transition-colors"
                  style={{ borderTop: "1px solid var(--ctp-surface0)" }}
                  onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "rgba(49,50,68,0.4)"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
                >
                  <span className="relative w-[104px] h-[62px] rounded-lg overflow-hidden shrink-0">
                    <OptImage src={d.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="flex items-center gap-2 text-[14px] font-bold" style={{ color: "var(--ctp-text)" }}>
                      <span className="truncate">{d.title}</span>
                      {wasRun && (
                        <span className="w-5 h-5 rounded-full grid place-items-center text-[10px] font-extrabold shrink-0"
                          style={{ backgroundColor: "rgba(166,227,161,0.18)", color: "var(--ctp-green)" }}>✓</span>
                      )}
                    </span>
                    <span className="block text-[11.5px] truncate" style={{ color: "var(--ctp-overlay1)" }}>{d.hook}</span>
                  </span>
                  <span className="hidden sm:inline px-2.5 py-1 rounded-full text-[10px] font-extrabold tracking-wide shrink-0"
                    style={{ backgroundColor: "var(--ctp-surface0)", color: COURSE_TAG_COLOR[d.course] }}>
                    {d.gradeLabel}
                  </span>
                  <span className="text-[11px] shrink-0" style={{ color: "var(--ctp-overlay1)" }}>⏱ {d.minutes}</span>
                  <span className="px-3.5 py-1.5 rounded-full text-[11.5px] font-extrabold shrink-0 press-bounce"
                    style={wasRun
                      ? { border: "1px solid var(--ctp-surface1)", color: "var(--ctp-green)" }
                      : { background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b" }}>
                    {wasRun ? "Replay" : "Run demo →"}
                  </span>
                </Link>
              );
            })}
          </div>

          <div className="rounded-lg px-5 py-3 text-[12.5px] flex items-center gap-2.5"
            style={{ backgroundColor: "rgba(17,17,27,0.85)", backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--ctp-peach)" }} />
            Demos live here and only here. Course sections stay clean, and students never see a demo in their module list.
          </div>
        </div>
      </div>
    </div>
  );
}
