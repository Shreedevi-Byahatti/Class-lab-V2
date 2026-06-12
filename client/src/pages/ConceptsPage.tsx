import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useStore } from "@/store";
import {
  allConcepts,
  CATEGORY_ORDER,
  categoryMeta,
  categoryProgress,
  ConceptCategory,
  conceptState,
  masteryTier,
  sortForDisplay,
  unlockedConcept,
} from "@/lib/concepts";
import { ConceptCard } from "@/components/concepts/ConceptCard";
import { ConceptDetail } from "@/components/concepts/ConceptDetail";

type Filter = "all" | ConceptCategory;

export function ConceptsPage() {
  const profile = useStore((s) => s.profile);
  const markSeen = useStore((s) => s.markConceptsSeen);

  // Acknowledge NEW concepts a few seconds after landing — gives the student
  // a moment to see the pink pulses ("here's what you just unlocked!") before
  // they fade to plain unlocked.
  useEffect(() => {
    const t = setTimeout(() => markSeen(), 3500);
    return () => clearTimeout(t);
  }, [markSeen]);

  const [filter, setFilter] = useState<Filter>("all");
  const [openId, setOpenId] = useState<string | null>(null);

  // Opening a card on the Concepts tab just opens the drawer — locked
  // concepts STAY locked (the drawer renders 'complete a task to unlock'
  // and the kid can read the category/icon, nothing more). Previously
  // we called introduce(id) here to flip the lock open on click, which
  // let any kid (or adult clicking around) fake-unlock the entire
  // catalog by tapping every tile. Earning concepts now only happens
  // through actually completing project tasks that teach them.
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

  const progress = useMemo(() => categoryProgress(profile), [profile]);

  const concepts = useMemo(() => {
    const all = allConcepts();
    const filtered = filter === "all" ? all : all.filter((c) => c.category === filter);
    return sortForDisplay(profile, filtered);
  }, [profile, filter]);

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
            Every idea you've touched across every project — locked stickers show what's still ahead.
          </p>
          <div className="text-[12px] mt-2 flex flex-wrap items-center gap-x-3 gap-y-1" style={{ color: "var(--ctp-subtext1)" }}>
            <Stat label="mastered" value={progress.overall.mastered} tone="var(--snap-yellow)" hint="≥ 3 projects" />
            <Sep />
            <Stat label="practiced" value={progress.overall.practiced - progress.overall.mastered} tone="var(--ctp-overlay2, var(--ctp-subtext1))" hint="2 projects" />
            <Sep />
            <Stat label="introduced" value={progress.overall.introduced - progress.overall.practiced} tone="var(--ctp-green)" hint="1 project" />
            <Sep />
            <Stat label="still to unlock" value={progress.overall.total - progress.overall.introduced} tone="var(--ctp-overlay1)" />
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
            counts={`${progress.overall.introduced}/${progress.overall.total}`}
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
                counts={`${p.introduced}/${p.total}`}
                tint={m.tint}
                badge={p.newCount > 0 ? p.newCount : undefined}
                onClick={() => setFilter(cat)}
              />
            );
          })}
        </div>

        {/* Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {concepts.map((c) => {
            const u = unlockedConcept(profile, c.id);
            return (
              <ConceptCard
                key={c.id}
                concept={c}
                state={conceptState(profile, c.id)}
                tier={masteryTier(profile, c.id)}
                encounters={u?.projectIds.length ?? 0}
                meta={categoryMeta(c.category)}
                onOpen={() => openConceptDrawer(c.id)}
              />
            );
          })}
        </div>
      </div>

      {openConcept && (
        <ConceptDetail
          concept={openConcept}
          tier={masteryTier(profile, openConcept.id)}
          meta={categoryMeta(openConcept.category)}
          unlock={unlockedConcept(profile, openConcept.id)}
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
