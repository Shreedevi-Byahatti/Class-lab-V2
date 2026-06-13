import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "@/store";
import {
  allConcepts,
  CATEGORY_ORDER,
  categoryMeta,
  categoryProgress,
  completedTaskIdSet,
  ConceptCategory,
  conceptState,
  sortForDisplay,
} from "@/lib/concepts";
import { ConceptCard } from "@/components/concepts/ConceptCard";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";

type Filter = "all" | ConceptCategory;

export function ConceptsPage() {
  const projects = useStore((s) => s.projects);
  const completedTaskIds = useMemo(() => completedTaskIdSet(projects), [projects]);

  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  function openConceptDrawer(id: string) {
    setOpenId(id);
  }

  // If we landed via ?focus=<conceptId>, auto-open its drawer and clear the param.
  const [searchParams, setSearchParams] = useSearchParams();
  useEffect(() => {
    const focus = searchParams.get("focus");
    if (focus) {
      openConceptDrawer(focus);
      const next = new URLSearchParams(searchParams);
      next.delete("focus");
      setSearchParams(next, { replace: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, setSearchParams]);

  const progress = useMemo(() => categoryProgress(completedTaskIds), [completedTaskIds]);

  const concepts = useMemo(() => {
    const all = allConcepts();
    const filtered = filter === "all" ? all : all.filter((c) => c.category === filter);
    return sortForDisplay(completedTaskIds, filtered);
  }, [completedTaskIds, filter]);

  const openConcept = openId ? concepts.find((c) => c.id === openId) ?? null : null;

  return (
    <div className="h-full overflow-y-auto" style={{ backgroundColor: "var(--ctp-base)" }}>
      <div className="max-w-6xl mx-auto px-10 py-8">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold" style={{ color: "var(--ctp-text)" }}>
            Concepts
          </h1>
          <p className="text-[13px] mt-1" style={{ color: "var(--ctp-subtext0)" }}>
            Every idea your projects teach — readable any time. Locked tiles are coming soon in future projects.
          </p>
          {/* Simple two-stat header: how many available in the system, and
              how many still carry the NEW badge (i.e. the kid hasn't yet
              completed a teaching task). Mastery tiers are gone — concepts
              are reference material, not a grading ladder. */}
          <div className="text-[12px] mt-2 flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: "var(--ctp-subtext1)" }}>
            <Stat label="available" value={progress.overall.unlocked} tone="var(--ctp-mauve)" hint="taught by a project you can open" />
            <Sep />
            <Stat label="coming soon" value={progress.overall.total - progress.overall.unlocked} tone="var(--ctp-overlay1)" hint="in the catalog; will arrive with future projects" />
            {progress.overall.newCount > 0 && (
              <>
                <Sep />
                <span style={{ color: "var(--snap-pink)", fontWeight: 700 }}>
                  {progress.overall.newCount} new
                </span>
              </>
            )}
          </div>
        </div>

        {/* Category tabs */}
        <div
          className="flex items-center gap-2 mb-6 p-2 rounded flex-wrap"
          style={{ backgroundColor: "var(--ctp-mantle)" }}
        >
          <Tab
            label="All"
            active={filter === "all"}
            counts={`${progress.overall.unlocked}/${progress.overall.total}`}
            tint="var(--ctp-mauve)"
            onClick={() => setFilter("all")}
          />
          {CATEGORY_ORDER.map((cat) => {
            const m = categoryMeta(cat);
            const p = progress.byCat[cat];
            return (
              <Tab
                key={cat}
                label={`${m.icon} ${m.label}`}
                active={filter === cat}
                counts={`${p.unlocked}/${p.total}`}
                tint={m.tint}
                badge={p.newCount > 0 ? p.newCount : undefined}
                onClick={() => setFilter(cat)}
              />
            );
          })}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {concepts.map((c) => (
            <ConceptCard
              key={c.id}
              concept={c}
              state={conceptState(completedTaskIds, c.id)}
              meta={categoryMeta(c.category)}
              onOpen={() => openConceptDrawer(c.id)}
            />
          ))}
        </div>
      </div>

      {openConcept && (
        <ConceptDetail
          concept={openConcept}
          state={conceptState(completedTaskIds, openConcept.id)}
          meta={categoryMeta(openConcept.category)}
          onClose={() => setOpenId(null)}
        />
      )}
    </div>
  );
}

function Stat({ label, value, tone, hint }: { label: string; value: number; tone: string; hint?: string }) {
  return (
    <span className="inline-flex items-center gap-1" title={hint}>
      <span className="font-extrabold tabular-nums" style={{ color: tone }}>{value}</span>
      <span style={{ color: "var(--ctp-subtext0)" }}>{label}</span>
    </span>
  );
}

function Sep() {
  return <span style={{ color: "var(--ctp-overlay0)" }}>·</span>;
}

function Tab({
  label,
  counts,
  active,
  tint,
  badge,
  onClick,
}: {
  label: string;
  counts: string;
  active: boolean;
  tint: string;
  badge?: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="relative px-3 py-1.5 rounded text-[12px] font-semibold transition-colors flex items-center gap-2"
      style={{
        backgroundColor: active ? tint : "transparent",
        color: active ? "var(--ctp-crust)" : "var(--ctp-subtext0)",
      }}
      onMouseEnter={(e) => {
        if (!active) {
          e.currentTarget.style.backgroundColor = "var(--ctp-surface0)";
          e.currentTarget.style.color = "var(--ctp-text)";
        }
      }}
      onMouseLeave={(e) => {
        if (!active) {
          e.currentTarget.style.backgroundColor = "transparent";
          e.currentTarget.style.color = "var(--ctp-subtext0)";
        }
      }}
    >
      <span>{label}</span>
      <span
        className="text-[10px] font-mono px-1.5 py-0.5 rounded"
        style={{
          backgroundColor: active ? "rgba(17,17,27,0.18)" : "var(--ctp-surface0)",
          color: active ? "var(--ctp-crust)" : "var(--ctp-overlay1)",
        }}
      >
        {counts}
      </span>
      {badge !== undefined && (
        <span
          className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center snap-pulse"
          style={{ backgroundColor: "var(--snap-pink)", color: "#11111b" }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
