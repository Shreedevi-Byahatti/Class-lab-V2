// ── Projects Phase 2 (ideation): the Demo Module ────────────────────────────
// Teacher-only. Every grade band's ready-to-run demo class as generous list
// rows (big art, status line, grade + time pills, CTA right). All four
// entries are REAL projects; a row opens the live lesson in sandbox.
// Students (real session OR dev preview) are bounced to /projects.
// Mocha-locked via .lab-mocha; backdrop respects prefers-reduced-motion.
import { Link, Navigate } from "react-router-dom";
import { useStore } from "@/store";
import { OptImage } from "@/components/shared/OptImage";
import { OrbitSparkles } from "@/components/lab/LabOrnaments";
import { isStudentView } from "@/lib/labPersona";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { DEMO_MODULE, type DemoEntry } from "@/data/boardCatalog";

/** Decorative backdrop only — pause for vestibular-sensitive users. */
const REDUCED_MOTION =
  typeof window !== "undefined" && !!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

function clickClearsRoom(e: React.MouseEvent, path: string) {
  if (!getRoomContext()) return;
  e.preventDefault();
  leaveRoom(path);
}

const FROST = "var(--lab-glass)";

const COURSE_TAG_COLOR: Record<string, string> = {
  coding: "var(--ctp-blue)",
  maths: "var(--ctp-green)",
  ai: "var(--ctp-pink)",
};

export function DemoModulePage() {
  const projects = useStore((s) => s.projects);
  if (isStudentView()) return <Navigate to="/projects" replace />;

  const ran = (id: string) => {
    const st = projects[id];
    return !!st?.completedAt || !!(st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0));
  };
  const runCount = DEMO_MODULE.filter((d) => ran(d.projectId)).length;

  return (
    <div className="lab-mocha h-full overflow-hidden relative" style={{ backgroundColor: "var(--ctp-base)" }}>
      <video autoPlay={!REDUCED_MOTION} muted loop playsInline poster="/home-backdrop.png" preload="auto" aria-hidden
        className="absolute inset-x-0 bottom-0 w-full h-auto pointer-events-none">
        <source src="/home-backdrop.mp4" type="video/mp4" />
      </video>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", left: "4vw", opacity: 0.85 }}>
        <OrbitSparkles size={70} />
      </div>

      <div className="absolute inset-0 overflow-y-auto">
        <div className="relative max-w-5xl mx-auto px-10 py-8">

          <Link to="/projects" className="inline-flex items-center gap-2 text-[13px] font-bold mb-4"
            style={{ color: "rgba(205,214,244,0.8)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
            ← All modules
          </Link>

          <div className="rounded-2xl p-6 mb-4 flex items-center gap-5"
            style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", WebkitBackdropFilter: "blur(12px)", border: "1px solid color-mix(in srgb, var(--ctp-peach) 35%, transparent)" }}>
            <span className="w-14 h-14 rounded-2xl grid place-items-center shrink-0"
              style={{ backgroundColor: "color-mix(in srgb, var(--ctp-peach) 14%, transparent)", border: "1px solid color-mix(in srgb, var(--ctp-peach) 30%, transparent)" }}>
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
              style={{ backgroundColor: "color-mix(in srgb, var(--ctp-peach) 16%, transparent)", color: "var(--ctp-peach)", border: "1px solid color-mix(in srgb, var(--ctp-peach) 30%, transparent)" }}>
              TEACHERS ONLY
            </span>
          </div>

          <div className="mb-3 flex items-baseline">
            <h2 className="text-[12px] font-bold uppercase tracking-wider" style={{ color: "var(--ctp-text)", textShadow: "0 1px 8px rgba(0,0,0,0.6)" }}>
              Demo classes
            </h2>
            <span className="ml-auto text-[12px]" style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
              {DEMO_MODULE.length} demos · K-8 · {runCount} run · students never see this module
            </span>
          </div>

          <div className="rounded-lg overflow-hidden mb-4"
            style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)" }}>
            {DEMO_MODULE.map((d, i) => <DemoRow key={d.projectId} demo={d} first={i === 0} wasRun={ran(d.projectId)} />)}
          </div>

          <div className="rounded-lg px-5 py-3 text-[12.5px] flex items-center gap-2.5"
            style={{ backgroundColor: FROST, backdropFilter: "blur(12px)", border: "1px solid var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
            <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: "var(--ctp-peach)" }} />
            Demos live here and only here. Course sections stay clean, and students never see a demo in their module list.
          </div>
        </div>
      </div>
    </div>
  );
}

/** Generous list row (same anatomy as the module-detail lesson rows): big art
 *  with the DEMO chip on it, status line, title/hook, grade + time pills,
 *  CTA pinned right. Whole row is the link. */
function DemoRow({ demo, first, wasRun }: { demo: DemoEntry; first: boolean; wasRun: boolean }) {
  const path = `/projects/${demo.projectId}`;
  return (
    <Link
      to={path}
      onClick={(e) => clickClearsRoom(e, path)}
      className="flex items-center gap-5 px-5 py-4 transition-colors"
      style={{ borderTop: first ? "none" : "1px solid var(--ctp-surface1)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "color-mix(in srgb, var(--ctp-surface2) 30%, transparent)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "transparent"; }}
    >
      <span className="relative w-[150px] h-[92px] rounded-xl overflow-hidden shrink-0">
        <OptImage src={demo.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <span className="absolute top-1.5 left-1.5 px-2 py-0.5 rounded-full text-[9.5px] font-extrabold tracking-wider"
          style={{ backgroundColor: "var(--ctp-peach)", color: "#11111b" }}>
          DEMO
        </span>
      </span>

      <span className="flex-1 min-w-0">
        <span className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: wasRun ? "var(--ctp-green)" : "var(--ctp-subtext0)" }} />
          <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: wasRun ? "var(--ctp-green)" : "var(--ctp-subtext0)" }}>
            {wasRun ? "Run with a class" : "Ready to run"}
          </span>
        </span>
        <span className="block text-[15px] font-semibold leading-snug mt-0.5 line-clamp-2" style={{ color: "var(--ctp-text)" }}>
          {demo.title}
        </span>
        <span className="block text-[13px] mt-0.5 line-clamp-2" style={{ color: "var(--ctp-subtext0)" }}>{demo.hook}</span>
        <span className="flex items-center gap-2 text-[11px] mt-2">
          <span className="px-2 py-0.5 rounded font-bold" style={{ backgroundColor: "var(--ctp-surface0)", color: COURSE_TAG_COLOR[demo.course] }}>
            {demo.gradeLabel}
          </span>
          <span className="px-2 py-0.5 rounded font-medium" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
            ⏱ {demo.minutes}
          </span>
        </span>
      </span>

      <span className="px-4 py-2 rounded-full font-extrabold text-[12.5px] shrink-0 press-bounce"
        style={wasRun
          ? { backgroundColor: "var(--ctp-surface1)", color: "var(--ctp-green)" }
          : { background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 6px 18px var(--lab-cta-glow)" }}>
        {wasRun ? "Replay" : "Run demo →"}
      </span>
    </Link>
  );
}
