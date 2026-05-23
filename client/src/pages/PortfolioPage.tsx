import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { apiListStates, ProjectStateRow } from "@/lib/api";
import { stickerStyle } from "@/lib/profile";

export function PortfolioPage() {
  const [rows, setRows] = useState<ProjectStateRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiListStates().then((r) => setRows(r.projectStates)).finally(() => setLoading(false));
  }, []);

  const done = rows.filter((r) => r.completed_at);
  const wip  = rows.filter((r) => !r.completed_at);
  const totalSpent = rows.reduce((s, r) => s + r.total_cost_cents, 0);

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>Portfolio</h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
            Every project you've ever shipped.
          </p>
        </div>

        {!loading && rows.length > 0 && (
          <div className="grid grid-cols-3 gap-3 mb-6">
            <Stat label="Completed"    value={done.length}                              color="var(--ctp-green)" />
            <Stat label="In progress"  value={wip.length}                               color="var(--ctp-yellow)" />
            <Stat label="Spent so far" value={`$${(totalSpent / 100).toFixed(2)}`}      color="var(--ctp-mauve)" />
          </div>
        )}

        {loading ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>
        ) : rows.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {rows.map((r) => <Row key={r.id} row={r} />)}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, color }: { label: string; value: React.ReactNode; color: string }) {
  return (
    <div
      className="rounded-lg p-3"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
    >
      <div className="flex items-center gap-2 text-[10px] uppercase tracking-wide font-bold" style={{ color: "var(--ctp-subtext0)" }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: color }} />
        {label}
      </div>
      <div className="text-2xl font-bold mt-1" style={{ color: "var(--ctp-text)" }}>
        {value}
      </div>
    </div>
  );
}

function Row({ row }: { row: ProjectStateRow }) {
  const isDone = !!row.completed_at;
  const statusMeta = isDone
    ? { label: "Completed", color: "var(--ctp-green)" }
    : { label: "In Progress", color: "var(--ctp-yellow)" };
  return (
    <Link
      to={`/projects/${row.project_id}`}
      className="block rounded-lg p-4 transition-all"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-surface0)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-lg shrink-0"
          style={{
            ...stickerStyle(isDone ? "ship" : "code"),
            backgroundColor: "var(--ctp-base)",
          }}
        />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: statusMeta.color }} />
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: statusMeta.color }}>
              {statusMeta.label}
            </span>
          </div>
          <div className="text-[15px] font-semibold capitalize" style={{ color: "var(--ctp-text)" }}>
            {row.project_id.replace(/-/g, " ")}
          </div>
          <div className="text-[11px] mt-1 flex items-center gap-2" style={{ color: "var(--ctp-overlay0)" }}>
            <span>
              {isDone ? `Shipped ${new Date(row.completed_at!).toLocaleDateString()}` : "Started"}
            </span>
            <span>·</span>
            <span>Cost ${(row.total_cost_cents / 100).toFixed(2)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

function EmptyState() {
  return (
    <div
      className="text-center py-16 rounded-lg"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px dashed var(--ctp-surface0)" }}
    >
      <div className="text-5xl mb-3">🏆</div>
      <div className="text-[15px] font-semibold mb-1" style={{ color: "var(--ctp-text)" }}>
        No projects yet
      </div>
      <div className="text-[13px]" style={{ color: "var(--ctp-subtext0)" }}>
        Open a project from the home page to start your portfolio.
      </div>
    </div>
  );
}
