import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiListStates, ProjectStateRow } from "@/lib/api";

export function PortfolioPage() {
  const [rows, setRows] = useState<ProjectStateRow[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    apiListStates().then((r) => setRows(r.projectStates)).finally(() => setLoading(false));
  }, []);

  return (
    <div className="h-full overflow-auto p-8">
      <div className="max-w-5xl mx-auto">
        <h1 className="text-2xl font-bold mb-1">Portfolio</h1>
        <p className="text-muted mb-6 text-sm">Every project you've shipped.</p>

        {loading ? (
          <div className="text-muted">Loading…</div>
        ) : rows.length === 0 ? (
          <div className="text-muted text-sm">No projects yet. Open one from the home page.</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {rows.map((r) => {
              const isDone = !!r.completed_at;
              return (
                <Link to={`/projects/${r.project_id}`} key={r.id} className="card block">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className="text-lg font-semibold">{r.project_id}</div>
                      <div className="text-xs text-muted">
                        {isDone
                          ? `Completed ${new Date(r.completed_at!).toLocaleDateString()}`
                          : "In progress"}
                      </div>
                    </div>
                    <span
                      className={`text-[10px] uppercase font-semibold tracking-wider px-2 py-0.5 rounded-full ${
                        isDone ? "border border-success/40 text-success" : "border border-edge text-muted"
                      }`}
                    >
                      {isDone ? "✓ done" : "in progress"}
                    </span>
                  </div>
                  <div className="text-xs text-muted">
                    Cost: ${(r.total_cost_cents / 100).toFixed(2)}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
