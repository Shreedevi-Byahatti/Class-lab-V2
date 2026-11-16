import { useEffect, useState } from "react";
import { getLesson } from "@/lib/catalog";
import { Link } from "react-router-dom";
import { apiListStates, ProjectStateRow } from "@/lib/api";
import { stickerStyle } from "@/lib/profile";
import { useStore } from "@/store";
import { PixelThumb } from "@/lib/blockly/stages/DoodleBenchKit";
import { asLedger, ttmPortfolio, TTM_LESSONS, type TtmLessonState, type TtmPortfolio } from "@/lib/doodle/portfolioProject";

/**
 * Portfolio merges TWO sources of truth so the kid never sees an empty
 * portfolio right after they finished a project:
 *
 *   - SERVER (apiListStates): the canonical record across devices.
 *   - LOCAL store (Zustand → projects map): everything that's happened
 *     in this browser, including a project the kid just shipped one
 *     second ago that may not have made the server round-trip yet.
 *
 * We render the union, keyed by project_id, with local taking precedence
 * when both exist (so the freshly-shipped completedAt isn't overwritten
 * by a stale server row that hasn't caught up).
 */
export function PortfolioPage() {
  const [serverRows, setServerRows] = useState<ProjectStateRow[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiListStates()
      .then((r) => setServerRows(r.projectStates))
      .catch((e) => console.warn("[portfolio] apiListStates failed:", e))
      .finally(() => setLoading(false));
  }, []);

  const localProjects = useStore((s) => s.projects);

  // Merge: build a map keyed by project_id, local wins.
  type Card = {
    project_id: string;
    completedAt: number | null;
    startedAt: number | null;
    costCents: number;
    source: "local" | "server" | "both";
  };
  const byId = new Map<string, Card>();
  for (const r of serverRows) {
    byId.set(r.project_id, {
      project_id: r.project_id,
      completedAt: r.completed_at ? new Date(r.completed_at).getTime() : null,
      startedAt: r.started_at ? new Date(r.started_at).getTime() : null,
      costCents: r.total_cost_cents ?? 0,
      source: "server",
    });
  }
  for (const [pid, p] of Object.entries(localProjects)) {
    const existing = byId.get(pid);
    byId.set(pid, {
      project_id: pid,
      completedAt: p.completedAt ?? existing?.completedAt ?? null,
      startedAt:
        (p as { startedAt?: number }).startedAt ?? existing?.startedAt ?? null,
      costCents: p.totalCostCents ?? existing?.costCents ?? 0,
      source: existing ? "both" : "local",
    });
  }
  // A saved project whose lesson no longer exists (comic-demo, comic-lab,
  // comic-origin) would be a card that opens "This project isn't available".
  // Skip it; its spend still counts in the total, which shows even when no
  // card is left.
  const all = Array.from(byId.values());
  const cards = all.filter((c) => getLesson(c.project_id)).sort((a, b) => {
    // Completed first (most recently completed at top), then in-progress.
    if (a.completedAt && b.completedAt) return b.completedAt - a.completedAt;
    if (a.completedAt) return -1;
    if (b.completedAt) return 1;
    return (b.startedAt ?? 0) - (a.startedAt ?? 0);
  });

  const done = cards.filter((c) => c.completedAt);
  const wip  = cards.filter((c) => !c.completedAt);

  // Teach the Machine's portfolio project, built across its lessons. Each
  // lesson's saved work: this device's copy first, else the server's.
  const ttmLessons: Record<string, TtmLessonState> = {};
  for (const id of TTM_LESSONS) {
    const row = serverRows.find((r) => r.project_id === id);
    if (!localProjects[id] && !row) continue;
    ttmLessons[id] = {
      ledger: asLedger(localProjects[id]?.doodle) ?? asLedger(row?.state?.doodle),
      done: !!byId.get(id)?.completedAt,
    };
  }
  const ttm = ttmPortfolio(ttmLessons);

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-5xl mx-auto px-10 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>Portfolio</h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
            Every project you've ever shipped.
          </p>
        </div>

        {!loading && all.length > 0 && (
          <div className="grid grid-cols-2 gap-3 mb-6">
            <Stat label="Completed"    value={done.length}                              color="var(--ctp-green)" />
            <Stat label="In progress"  value={wip.length}                               color="var(--ctp-yellow)" />
            {/* No money on this page: children land here at the end of a lesson,
             *  and cost is internal-only (TopNav.tsx, the wallet comment). */}
          </div>
        )}

        {loading && cards.length === 0 ? (
          <div className="text-[13px] py-8 text-center" style={{ color: "var(--ctp-overlay0)" }}>Loading…</div>
        ) : cards.length === 0 ? (
          <EmptyState />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {ttm && <PortfolioProjectCard project={ttm} />}
            {cards.map((c) => <Card key={c.project_id} card={c} />)}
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

function Card({ card }: { card: { project_id: string; completedAt: number | null; costCents: number } }) {
  const isDone = !!card.completedAt;
  const statusMeta = isDone
    ? { label: "Completed", color: "var(--ctp-green)" }
    : { label: "In Progress", color: "var(--ctp-yellow)" };
  return (
    <Link
      to={`/projects/${card.project_id}`}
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
          <div className="text-[15px] font-semibold" style={{ color: "var(--ctp-text)" }}>
            {/* The dash-stripped id read fine until the first id with a grade
              * suffix arrived ("probability claims g7"). The catalog knows the
              * real title; the id stays as the fallback. */}
            {getLesson(card.project_id)?.title ?? card.project_id.replace(/-/g, " ")}
          </div>
          <div className="text-[11px] mt-1 flex items-center gap-2" style={{ color: "var(--ctp-overlay0)" }}>
            <span>
              {isDone ? `Shipped ${new Date(card.completedAt!).toLocaleDateString()}` : "Started"}
            </span>
          </div>
        </div>
      </div>
    </Link>
  );
}

/** The module's portfolio project. Same footprint as a Card (padding, 40px
 *  picture, three lines) so the grid does not move; it stands out by its
 *  border and label, and its picture is the child's own examples. */
function PortfolioProjectCard({ project }: { project: TtmPortfolio }) {
  const examples = project.mine?.examples.slice(0, 4) ?? [];
  const next = project.parts.find((p) => !p.done);
  return (
    <Link
      to={`/projects/${project.nextLesson}`}
      className="block rounded-lg p-4 transition-all"
      style={{ backgroundColor: "var(--ctp-mantle)", border: "1px solid var(--ctp-peach)", boxShadow: "inset 3px 0 0 var(--ctp-peach)" }}
      onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-surface0)"; }}
      onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = "var(--ctp-mantle)"; }}
    >
      <div className="flex items-start gap-3">
        {examples.length ? (
          <div
            className="w-10 h-10 rounded-lg shrink-0 grid grid-cols-2 gap-px overflow-hidden"
            style={{ backgroundColor: "var(--ctp-surface0)" }}
            aria-label="My examples"
          >
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className="flex items-center justify-center" style={{ backgroundColor: "#fff" }}>
                {examples[i] && <PixelThumb pixels={examples[i].ex.pixels} size={19} />}
              </div>
            ))}
          </div>
        ) : (
          <div
            className="w-10 h-10 rounded-lg shrink-0 flex items-center justify-center text-xl"
            style={{ backgroundColor: "var(--ctp-base)", color: "var(--ctp-peach)" }}
            aria-hidden
          >
            ★
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5 mb-0.5">
            <span className="text-[10px] leading-none" style={{ color: "var(--ctp-peach)" }}>★</span>
            <span className="text-[10px] uppercase tracking-wider font-bold" style={{ color: "var(--ctp-peach)" }}>
              Portfolio project · {project.partsDone} of 4 parts
            </span>
          </div>
          <div className="text-[15px] font-semibold truncate" style={{ color: "var(--ctp-text)" }}>
            My picture AI
          </div>
          {/* One line at every card width: the four parts as numbered steps
            * (named on hover and for screen readers), then the next one by name. */}
          <div className="text-[11px] mt-1 flex items-center gap-1 min-w-0" style={{ color: "var(--ctp-overlay0)" }}>
            {project.parts.map((p, i) => (
              <span
                key={p.key}
                title={`${p.label}: ${p.done ? "done" : "not yet"}`}
                aria-label={`${p.label}: ${p.done ? "done" : "not yet"}`}
                className="inline-flex items-center justify-center rounded shrink-0 w-4 h-4 text-[10px] font-bold"
                style={p.done
                  ? { backgroundColor: "var(--ctp-peach)", color: "var(--ctp-base)" }
                  : { border: "1px dashed var(--ctp-overlay0)" }}
              >
                {p.done ? "✓" : i + 1}
              </span>
            ))}
            <span className="ml-1 truncate">
              {next ? `Next: ${next.label}` : "Ready to ship in Lesson 10"}
            </span>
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
