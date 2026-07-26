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
import { DEMO_COURSE_LABEL, DEMO_MODULE, type DemoEntry } from "@/data/boardCatalog";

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

          {/* unboxed title row (board-header pattern): title + teachers-only
              pill left, rollup meta right — no hero panel, no icon ornament */}
          <div className="mb-5 flex items-end justify-between gap-x-6 gap-y-2 flex-wrap">
            <div className="flex items-center gap-3">
              <h1 className="text-3xl font-extrabold" style={{ color: "var(--ctp-text)", textShadow: "0 2px 10px rgba(0,0,0,0.55)" }}>
                Demo Module
              </h1>
              <span className="px-3 py-1 rounded-full text-[10px] font-extrabold tracking-wider"
                style={{ backgroundColor: "color-mix(in srgb, var(--ctp-peach) 16%, transparent)", color: "var(--ctp-peach)", border: "1px solid color-mix(in srgb, var(--ctp-peach) 30%, transparent)" }}>
                TEACHERS ONLY
              </span>
            </div>
            <span className="text-[12px]" style={{ color: "rgba(205,214,244,0.65)", textShadow: "0 1px 6px rgba(0,0,0,0.6)" }}>
              {DEMO_MODULE.length} demos · K-8 · {runCount} run · students never see this module
            </span>
          </div>

          {/* Each demo is a mini-module with no drill-in page, so the grid of
              production-style cards fits better than rows (which left wide
              dead gaps at this width). 2×2 for the four demos. */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
            {DEMO_MODULE.map((d) => <DemoCard key={d.projectId} demo={d} wasRun={ran(d.projectId)} />)}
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

/** Production ProjectCard anatomy with the demo's art: corner sticker
 *  (derived), cover + Demo chip, status line, title, hook, explicit
 *  COURSE · GRADE tag + time pill, CTA pinned right. Whole card is the link. */
function DemoCard({ demo, wasRun }: { demo: DemoEntry; wasRun: boolean }) {
  const path = `/projects/${demo.projectId}`;
  return (
    <Link
      to={path}
      onClick={(e) => clickClearsRoom(e, path)}
      className="group relative block rounded-2xl transition-all"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--lab-card-bd)" }}
      onMouseEnter={(e) => { e.currentTarget.style.borderColor = "var(--ctp-surface2)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.borderColor = "var(--lab-card-bd)"; }}
    >
      {/* corner sticker — derived from state, production geometry */}
      {wasRun ? (
        <span className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide z-10"
          style={{ backgroundColor: "var(--ctp-green)", color: "#11111b" }}>
          ✓ Run
        </span>
      ) : (
        <span className="absolute -top-2 -right-2 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide shadow-lg z-10"
          style={{ background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", color: "#11111b", boxShadow: "0 4px 12px rgba(255,45,135,0.4)" }}>
          ✨ New
        </span>
      )}

      <div className="relative aspect-video rounded-t-2xl overflow-hidden">
        <OptImage src={demo.art} alt="" className="absolute inset-0 w-full h-full object-cover" loading="lazy" />
        <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10px] font-extrabold tracking-wide"
          style={{ backgroundColor: "var(--ctp-peach)", color: "#11111b" }}>
          Demo class
        </span>
      </div>

      <div className="p-5">
        <div className="flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: wasRun ? "var(--ctp-green)" : "var(--ctp-subtext0)" }} />
          <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: wasRun ? "var(--ctp-green)" : "var(--ctp-subtext0)" }}>
            {wasRun ? "Run with a class" : "Ready to run"}
          </span>
        </div>
        <div className="text-[15px] font-semibold leading-snug mt-0.5" style={{ color: "var(--ctp-text)" }}>{demo.title}</div>
        <p className="text-[13px] leading-relaxed line-clamp-2 mt-1 mb-3" style={{ color: "var(--ctp-subtext0)" }}>{demo.hook}</p>
        <div className="flex items-center gap-2 text-[11px] flex-wrap">
          {/* explicit course tag — color alone must never carry the course */}
          <span className="px-2 py-0.5 rounded font-bold" style={{ backgroundColor: "var(--ctp-surface0)", color: COURSE_TAG_COLOR[demo.course] }}>
            {DEMO_COURSE_LABEL[demo.course]} · {demo.gradeLabel}
          </span>
          <span className="px-2 py-0.5 rounded font-medium" style={{ backgroundColor: "var(--ctp-surface0)", color: "var(--ctp-subtext0)" }}>
            ⏱ {demo.minutes}
          </span>
          <span className="ml-auto px-3.5 py-1.5 rounded-full font-extrabold text-[12px] press-bounce"
            style={wasRun
              ? { backgroundColor: "var(--ctp-surface1)", color: "var(--ctp-green)" }
              : { background: "var(--lab-cta)", color: "#11111b", boxShadow: "0 4px 14px var(--lab-cta-glow)" }}>
            {wasRun ? "Replay" : "Run demo →"}
          </span>
        </div>
      </div>
    </Link>
  );
}
