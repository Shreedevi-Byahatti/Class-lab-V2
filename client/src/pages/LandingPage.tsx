import { Link } from "react-router-dom";
import { useEffect, useState } from "react";
import projectIndex from "@/data/projects/index.json";
import { useStore } from "@/store";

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

  const inProgress = items.filter((p) => projects[p.id] && !projects[p.id].completedAt);
  const todo = items.filter((p) => !projects[p.id]);
  const done = items.filter((p) => projects[p.id]?.completedAt);

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-10">
        {/* Welcome banner — Discord "Friends" page vibe */}
        <div
          className="rounded-lg p-6 mb-8 flex items-center justify-between gap-6"
          style={{
            backgroundColor: "var(--ctp-mantle)",
            border: "1px solid var(--ctp-surface0)",
          }}
        >
          <div>
            <h1 className="text-2xl font-bold mb-1" style={{ color: "var(--ctp-text)" }}>
              Hey, {studentName || "friend"} 👋
            </h1>
            <p className="text-[14px]" style={{ color: "var(--ctp-subtext0)" }}>
              Pick a project below and ship something. Everything you make goes into your portfolio.
            </p>
          </div>
          <div className="hidden md:flex items-center gap-3 text-[13px]">
            <StatPill label="In progress" value={inProgress.length} color="var(--ctp-yellow)" />
            <StatPill label="Completed"   value={done.length}       color="var(--ctp-green)" />
          </div>
        </div>

        {/* Continue */}
        {inProgress.length > 0 && (
          <Section title="Continue" subtitle="Pick up where you left off">
            <Grid items={inProgress} statusOf={(id) => "in-progress"} />
          </Section>
        )}

        {/* Available */}
        <Section title="Available" subtitle="Fresh projects to start">
          <Grid items={todo} statusOf={() => "new"} />
        </Section>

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
      {/* Avatar + status dot */}
      <div className="flex items-start gap-3 mb-3">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center text-2xl shrink-0 transition-all group-hover:rounded-lg"
          style={{
            backgroundColor: "var(--ctp-surface0)",
            color: "var(--ctp-mauve)",
          }}
        >
          🦸
        </div>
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
      style={{
        backgroundColor: "var(--ctp-surface0)",
        color: "var(--ctp-subtext0)",
      }}
    >
      {children}
    </span>
  );
}
