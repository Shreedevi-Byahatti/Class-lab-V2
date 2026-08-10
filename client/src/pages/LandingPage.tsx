import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import projectIndex from "@/data/projects/index.json";
import codingFundamentals from "@/data/modules/coding-fundamentals.json";
import { useStore } from "@/store";
import { stickerStyle } from "@/lib/profile";
import { isStudentVisible } from "@/lib/catalog";
import { Flame, OrbitSparkles } from "@/components/lab/LabOrnaments";

type ProjectListEntry = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  estimatedMinutes: number;
  thumbnail?: string;
  concept?: string;
  status?: string;
};

/** Kid/teacher-friendly core concept per project, surfaced as a badge so it's
 *  clear what each lesson TEACHES, not just its story. Sourced from the module's
 *  authored concept labels; Robo (the multi-concept flagship) gets a general tag. */
const CONCEPT_BY_PROJECT: Record<string, string> = {
  "robo-big-day-out": "Coding basics",
  "robo-junior": "Coding basics",
  "archery-game": "Coordinates & logic",
  "world-cup-penalties": "Events & variables",
  "comic-origin": "Python basics",
  "hero-comic-studio": "Python basics",
  "planner-blocks": "Web dev basics",
  ...Object.fromEntries(
    (codingFundamentals.lessons as { projectId?: string; concept?: string }[])
      .filter((l) => l.projectId && l.concept)
      .map((l) => [l.projectId as string, l.concept as string]),
  ),
};

export function LandingPage() {
  const studentName = useStore((s) => s.studentName);
  const profileHandle = useStore((s) => s.profile.handle);
  const projects = useStore((s) => s.projects);
  const [items, setItems] = useState<ProjectListEntry[]>([]);

  useEffect(() => {
    Promise.all(
      (projectIndex as string[]).map(async (id) => {
        const m = await import(`@/data/projects/${id}.json`);
        const j = m.default as ProjectListEntry;
        return { id, title: j.title, subtitle: j.subtitle, ageBand: j.ageBand, estimatedMinutes: j.estimatedMinutes, thumbnail: j.thumbnail, concept: CONCEPT_BY_PROJECT[id], status: j.status };
      }),
    ).then(setItems);
  }, []);

  // Students see only THEIR OWN type's projects; teachers/admins see all.
  //   • demo student  → demo project(s) only (non-tiny, e.g. robo), always open
  //   • paid student  → their paid curriculum (tiny-*), with lock state
  //   • teacher/admin → everything
  // (coding-fundamentals* are stray ids, never listed.)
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
  const isPaidStudent = student?.type === "paid";
  const unlockedSet = new Set(student?.unlocked ?? []);
  const flat = items.filter((p) => {
    if (p.id.startsWith("coding-fundamentals")) return false;
    // Retired lessons (status: draft, e.g. comic-origin after hero-comic-studio
    // replaced it) disappear from EVERYONE's grid — teacher and student — while
    // the id stays tombstoned in the catalog. Nothing is "draft" in prod today.
    if (p.status === "draft") return false;
    if (!student) return true; // teacher / admin
    // Teacher-preview / draft lessons (e.g. the Grade 7-8 Python comics, with AI
    // spend) must never show to a demo student mid-class. Gate on the catalog
    // STATUS (source of truth) — rename-proof, unlike the old `comic-` prefix
    // check which a renamed id (hero-comic-studio) silently evaded.
    if (student && !isStudentVisible(p.id)) return false;
    return isPaidStudent ? p.id.startsWith("tiny-") : !p.id.startsWith("tiny-");
  });
  // Only a PAID student has locks (demo rooms have no module mapping, so the
  // demo project is always unlocked). A not-yet-unlocked lesson is locked.
  const isLocked = (id: string) => isPaidStudent && !unlockedSet.has(id);

  // Split by ACTUAL progress (not merely "has an entry"): a freshly Refreshed
  // project keeps a clean entry, zero completed/won tasks, and should read as
  // New again, exactly like a never-opened one. So "new" = no progress, not
  // "no entry".
  const hasProgress = (id: string) => {
    const st = projects[id];
    return !!st && ((st.completedTaskIds?.length ?? 0) > 0 || (st.wonTaskIds?.length ?? 0) > 0);
  };
  const done = flat.filter((p) => projects[p.id]?.completedAt);
  const inProgress = flat.filter((p) => !projects[p.id]?.completedAt && hasProgress(p.id));
  const todo = flat.filter((p) => !projects[p.id]?.completedAt && !hasProgress(p.id));
  const inProgressSorted = inProgress.slice().sort((a, b) => {
    const ta = projects[a.id]?.startedAt ?? 0;
    const tb = projects[b.id]?.startedAt ?? 0;
    return tb - ta;
  });
  // One unified tray, ordered: in-progress (most recent first) → fresh → done.
  const allProjects = [...inProgressSorted, ...todo, ...done];
  const statusOf = (id: string): "new" | "in-progress" | "done" =>
    projects[id]?.completedAt ? "done" : hasProgress(id) ? "in-progress" : "new";
  // The most-recent in-progress project is featured in "Pick up where you left
  // off"; the tray below lists everything else (no duplicate of the featured).
  const mostRecent = inProgressSorted[0];
  const gridItems = allProjects.filter((p) => p.id !== mostRecent?.id);

  const greetName = profileHandle || studentName || "friend";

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
            <StatPill label="In progress" value={inProgress.length} color="var(--ctp-yellow)" />
            <StatPill label="Completed"   value={done.length}       color="var(--ctp-green)" />
          </div>
        </div>

        {/* Pick up where you left off */}
        {mostRecent && <ContinueHero project={mostRecent} state={projects[mostRecent.id]} />}

        {/* ── SINGLE TRAY, every other project. Each card carries its own
            status (✨ New / In Progress / Completed), so one tray replaces the
            old three sections and grows downward as lessons are added. ── */}
        {allProjects.length === 0 ? (
          <Section title="All projects" subtitle="Jump back in, or start something new">
            <div className="text-center py-12" style={{ color: "var(--ctp-overlay0)" }}>
              Loading projects…
            </div>
          </Section>
        ) : gridItems.length > 0 ? (
          // Only render the tray when there's something OTHER than the featured
          // "continue" project, otherwise it's a bare heading over an empty grid.
          <Section title="All projects" subtitle="Jump back in, or start something new">
            <Grid items={gridItems} statusOf={statusOf} isLocked={isLocked} />
          </Section>
        ) : null}
        </div>
      </div>
    </div>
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

function Grid({
  items,
  statusOf,
  isLocked,
}: {
  items: ProjectListEntry[];
  statusOf: (id: string) => "new" | "in-progress" | "done";
  isLocked?: (id: string) => boolean;
}) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((p) => (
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
        <Tag>Grade {project.ageBand}</Tag>
        <Tag>⏱ {project.estimatedMinutes} min</Tag>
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

/* ── My Rooms ─────────────────────────────────────────────────────────
 * Teacher's classroom container. Each room has a name, picks a project,
 * holds a roster, and tracks per-student progress. Students never see
 * this section, they're not authenticated and the API call 401s. */

import { isStudentSession, getStudentInfo, getStudentToken, setStudentSession, type StudentInfo } from "@/lib/studentSession";
import { getRoomContext, leaveRoom } from "@/lib/roomContext";
import { apiPlayHello } from "@/lib/api";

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

