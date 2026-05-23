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
    // Load each project JSON metadata
    Promise.all(
      (projectIndex as string[]).map(async (id) => {
        const m = await import(`@/data/projects/${id}.json`);
        const j = m.default as ProjectListEntry;
        return { id, title: j.title, subtitle: j.subtitle, ageBand: j.ageBand, estimatedMinutes: j.estimatedMinutes, thumbnail: j.thumbnail };
      }),
    ).then(setItems);
  }, []);

  return (
    <div className="h-full overflow-auto p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-3xl font-bold mb-1">Hi, {studentName} 👋</h1>
        <p className="text-muted mb-8">Pick a project and start building. Everything you make goes into your portfolio.</p>

        <div className="label mb-3">Projects</div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((p) => {
            const local = projects[p.id];
            const status = local?.completedAt ? "✓ done" : local ? "in progress" : "new";
            return (
              <Link key={p.id} to={`/projects/${p.id}`} className="card block group">
                <div className="flex items-start justify-between mb-2">
                  <div>
                    <div className="text-lg font-semibold group-hover:text-accent2">{p.title}</div>
                    <div className="text-sm text-muted">{p.subtitle}</div>
                  </div>
                  <span className="text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full border border-edge text-muted">
                    {status}
                  </span>
                </div>
                <div className="flex gap-3 text-xs text-muted mt-3">
                  <span>Grade {p.ageBand}</span>
                  <span>·</span>
                  <span>{p.estimatedMinutes} min</span>
                </div>
              </Link>
            );
          })}
          {items.length === 0 && <div className="text-muted text-sm">Loading projects…</div>}
        </div>
      </div>
    </div>
  );
}
