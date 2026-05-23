import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import projectIndex from "@/data/projects/index.json";
import { useStore } from "@/store";
import { stickerStyle } from "@/lib/profile";
import { BubblingBeaker, Flame, OrbitSparkles } from "@/components/lab/LabOrnaments";

type ProjectListEntry = {
  id: string;
  title: string;
  subtitle: string;
  ageBand: string;
  estimatedMinutes: number;
  thumbnail?: string;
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
        return { id, title: j.title, subtitle: j.subtitle, ageBand: j.ageBand, estimatedMinutes: j.estimatedMinutes, thumbnail: j.thumbnail };
      }),
    ).then(setItems);
  }, []);

  // Split + pick most-recent in-progress
  const inProgress = items.filter((p) => projects[p.id] && !projects[p.id].completedAt);
  const todo = items.filter((p) => !projects[p.id]);
  const done = items.filter((p) => projects[p.id]?.completedAt);
  const mostRecent = inProgress.slice().sort((a, b) => {
    const ta = projects[a.id]?.startedAt ?? 0;
    const tb = projects[b.id]?.startedAt ?? 0;
    return tb - ta;
  })[0];

  const greetName = profileHandle || studentName || "friend";

  return (
    <div
      className="h-full overflow-y-auto relative"
      style={{ backgroundColor: "var(--ctp-base)" }}
    >
      {/* AI-generated home backdrop (fal.ai nano-banana-pro). Top 40% of the
          viewport. Fades into base color so UI below it stays readable. */}
      <div
        aria-hidden
        className="absolute top-0 left-0 right-0 pointer-events-none"
        style={{
          height: "60vh",
          backgroundImage: "url(/home-backdrop.png)",
          backgroundSize: "cover",
          backgroundPosition: "center top",
          maskImage: "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 40%, rgba(0,0,0,0) 100%)",
          WebkitMaskImage: "linear-gradient(180deg, rgba(0,0,0,1) 0%, rgba(0,0,0,0.85) 40%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Animated lab ornaments — corner garnishes that loop forever */}
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "12vh", left: "4vw" }}>
        <BubblingBeaker size={56} liquid="var(--snap-pink)" glow="rgba(255,45,135,0.5)" />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "10vh", right: "5vw" }}>
        <Flame size={32} />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "22vh", right: "14vw", opacity: 0.7 }}>
        <OrbitSparkles size={80} />
      </div>
      <div aria-hidden className="absolute pointer-events-none" style={{ top: "30vh", left: "12vw" }}>
        <BubblingBeaker size={42} liquid="var(--ctp-teal)" glow="rgba(148,226,213,0.5)" />
      </div>
      <div className="relative max-w-6xl mx-auto px-10 py-10">
        {/* Welcome banner */}
        <div
          className="rounded-lg p-6 mb-8 flex items-center justify-between gap-6"
          style={{
            backgroundColor: "rgba(24,24,37,0.7)",
            backdropFilter: "blur(12px)",
            WebkitBackdropFilter: "blur(12px)",
            border: "1px solid var(--ctp-surface0)",
          }}
        >
          <div>
            <h1 className="text-3xl font-extrabold mb-1 hero-text">
              Hey, {greetName} 👋
            </h1>
            <p className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
              Pick a project and ship something. Everything you make goes into your portfolio.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3 text-[13px]">
            <StatPill label="In progress" value={inProgress.length} color="var(--ctp-yellow)" />
            <StatPill label="Completed"   value={done.length}       color="var(--ctp-green)" />
          </div>
        </div>

        {/* Featured "Continue where you left off" hero */}
        {mostRecent && <ContinueHero project={mostRecent} state={projects[mostRecent.id]} />}

        {/* Other in-progress (if more than 1) */}
        {inProgress.length > 1 && (
          <Section title="Also in progress" subtitle="More projects you've started">
            <Grid items={inProgress.filter((p) => p.id !== mostRecent?.id)} statusOf={() => "in-progress"} />
          </Section>
        )}

        {/* Available */}
        {todo.length > 0 && (
          <Section title="Available" subtitle="Fresh projects to start">
            <Grid items={todo} statusOf={() => "new"} />
          </Section>
        )}

        {/* Done */}
        {done.length > 0 && (
          <Section title="Completed" subtitle="Already shipped">
            <Grid items={done} statusOf={() => "done"} />
          </Section>
        )}

        {items.length === 0 && (
          <div className="text-center py-12" style={{ color: "var(--ctp-overlay0)" }}>
            Loading projects…
          </div>
        )}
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
        className="block rounded-2xl overflow-hidden press-bounce transition-all"
        style={{
          background:
            "linear-gradient(135deg, rgba(203,166,247,0.18) 0%, rgba(255,45,135,0.15) 60%, rgba(255,252,0,0.10) 100%)",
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
          <button
            className="px-5 py-2.5 rounded-full font-extrabold text-[13px] press-bounce shrink-0"
            style={{
              background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
              color: "#11111b",
              boxShadow: "0 8px 24px rgba(255,45,135,0.4)",
            }}
          >
            Pick up →
          </button>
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

function Grid({ items, statusOf }: { items: ProjectListEntry[]; statusOf: (id: string) => "new" | "in-progress" | "done" }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
      {items.map((p) => (
        <ProjectCard key={p.id} project={p} status={statusOf(p.id)} />
      ))}
    </div>
  );
}

function ProjectCard({ project, status }: { project: ProjectListEntry; status: "new" | "in-progress" | "done" }) {
  const statusMeta = {
    new:           { label: "New",         color: "var(--ctp-blue)" },
    "in-progress": { label: "In Progress", color: "var(--ctp-yellow)" },
    done:          { label: "Completed",   color: "var(--ctp-green)" },
  }[status];

  return (
    <Link
      to={`/projects/${project.id}`}
      className="group block rounded-lg p-4 transition-all"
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
      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-2xl shrink-0 transition-all group-hover:rounded-lg"
          style={{
            ...stickerStyle(status === "done" ? "ship" : status === "in-progress" ? "code" : "image"),
            backgroundColor: "var(--ctp-base)",
          }}
        />
        <div className="flex-1 min-w-0">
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

      <div className="flex items-center gap-2 text-[11px]" style={{ color: "var(--ctp-overlay1)" }}>
        <Tag>Grade {project.ageBand}</Tag>
        <Tag>⏱ {project.estimatedMinutes} min</Tag>
      </div>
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
