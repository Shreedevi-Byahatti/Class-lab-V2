/**
 * THE GHOST MAP (Module 7, lessons 8-9): the promised "where it gets
 * confused" report, printed on one page. Nothing on it is authored. Every
 * line is read from what the child actually did, across the whole module and
 * across devices (the same rows + carry the rail pools, SproutSidebar.tsx):
 *
 *   · the confusion grid from Lesson 8        (ghostGrid)
 *   · the ghosts they caught in Lesson 7      (ghostJournal)
 *   · the cards it kept getting wrong         (trainerMisses)
 *   · their own watch-out lines, L5 to L8     (characterSheet)
 *
 * A section with no data says so plainly instead of disappearing, because an
 * honest "not yet" is part of a report. Print uses the browser's own dialog;
 * the page hides everything but the map while printing.
 */
import { useStore } from "@/store";
import { BLIP_LESSON_IDS, HATCH_NAME, type BlipSlots } from "@/lib/blipCarry";

type Grid = NonNullable<BlipSlots["ghostGrid"]>;

/** Merge this device's row with the carried copy, the device row winning. */
function slotsFor(id: string): BlipSlots {
  const st = useStore.getState();
  const row = st.projects[id] as BlipSlots | undefined;
  const carried = st.blipCarry[id];
  return {
    characterSheet: { ...(carried?.characterSheet ?? {}), ...(row?.characterSheet ?? {}) },
    trainerMisses: { ...(carried?.trainerMisses ?? {}), ...(row?.trainerMisses ?? {}) },
    ghostJournal: { ...(carried?.ghostJournal ?? {}), ...(row?.ghostJournal ?? {}) },
    ghostGrid: row?.ghostGrid ?? carried?.ghostGrid,
  };
}

const WATCH_OUTS: { lesson: string; key: string; lead: string }[] = [
  { lesson: "blip-l5-break-it", key: "sabotageDamage", lead: "Bad cards: " },
  { lesson: "blip-l6-unfair", key: "biasMissing", lead: "Who is missing: " },
  { lesson: "blip-l7-ghosts", key: "watchOutGhost", lead: "It can sound sure when " },
  { lesson: "blip-l8-ghost-map", key: "watchOut1", lead: "" },
  { lesson: "blip-l8-ghost-map", key: "watchOut2", lead: "" },
  { lesson: "blip-l8-ghost-map", key: "watchOut3", lead: "" },
];

export function GhostMapModal({ onClose }: { onClose: () => void }) {
  const handle = useStore((s) => s.profile?.handle) || "a Trainer";
  const all = Object.fromEntries(BLIP_LESSON_IDS.map((id) => [id, slotsFor(id)]));
  const grid: Grid | undefined = all["blip-l8-ghost-map"]?.ghostGrid ?? Object.values(all).map((x) => x.ghostGrid).find(Boolean);
  const journal = Object.values(all).flatMap((x) => Object.values(x.ghostJournal ?? {}));
  const ghosts = journal.filter((j) => j.ghost);
  const caught = journal.filter((j) => j.childSaidRight).length;
  const pairs: Record<string, number> = {};
  for (const x of Object.values(all)) for (const m of Object.values(x.trainerMisses ?? {})) pairs[`${m.expEmoji} read as ${m.gotEmoji}`] = (pairs[`${m.expEmoji} read as ${m.gotEmoji}`] ?? 0) + m.n;
  const topPairs = Object.entries(pairs).sort((a, b) => b[1] - a[1]).slice(0, 4);
  const lines = WATCH_OUTS.map((w) => ({ ...w, text: all[w.lesson]?.characterSheet?.[w.key]?.trim() })).filter((w) => w.text);

  const worst = (() => {
    if (!grid) return null;
    let best: { t: string; q: string; n: number } | null = null;
    for (const t of grid.classes) for (const q of grid.classes) {
      const n = grid.counts[t.id]?.[q.id] ?? 0;
      if (t.id !== q.id && n > 0 && (!best || n > best.n)) best = { t: t.id, q: q.id, n };
    }
    return best;
  })();
  const label = (id: string) => grid?.classes.find((c) => c.id === id);

  return (
    <div role="dialog" aria-modal="true" aria-label="Ghost Map" className="fixed inset-0 z-[80] grid place-items-center p-4" style={{ background: "rgba(30,24,48,.55)" }}>
      <style>{`
@media print {
  body * { visibility: hidden !important; }
  .ghost-map-print, .ghost-map-print * { visibility: visible !important; }
  .ghost-map-print { position: absolute !important; inset: 0 !important; box-shadow: none !important; max-height: none !important; overflow: visible !important; }
  .ghost-map-noprint { display: none !important; }
}`}</style>
      <div className="ghost-map-print w-full max-w-[760px] rounded-3xl bg-white flex flex-col gap-4 px-6 py-5 overflow-y-auto thin-scroll" style={{ maxHeight: "92vh", boxShadow: "0 30px 60px -20px rgba(0,0,0,.5)", color: "#30283f" }}>
        <header className="flex items-start justify-between gap-3">
          <div>
            <div className="text-[12px] font-black uppercase tracking-[.1em]" style={{ color: "#8839ef" }}>How AI Actually Works · Module 7</div>
            <h2 className="m-0 text-[26px] font-black leading-tight">🗺️ {HATCH_NAME}'s Ghost Map</h2>
            <div className="text-[14px] font-bold" style={{ color: "#6f688c" }}>Where it gets confused, written down by the Trainer who tested it: <b style={{ color: "#30283f" }}>{handle}</b></div>
          </div>
          <div className="ghost-map-noprint flex gap-2">
            <button type="button" onClick={() => window.print()} className="press-bounce rounded-full text-[13px] font-extrabold" style={{ padding: "10px 16px", minHeight: 44, background: "#8839ef", color: "#fff", border: "none" }}>🖨️ Print</button>
            <button type="button" onClick={onClose} aria-label="Close the Ghost Map" className="press-bounce rounded-full text-[13px] font-extrabold" style={{ padding: "10px 16px", minHeight: 44, background: "#f0edf9", color: "#6f688c", border: "none" }}>Close</button>
          </div>
        </header>

        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-[16px] font-black">1 · The grid</h3>
          {grid ? (
            <>
              <table style={{ borderCollapse: "separate", borderSpacing: 3, alignSelf: "flex-start" }}>
                <thead><tr><th />{grid.classes.map((q) => <th key={q.id} className="text-[12px] font-black" style={{ color: "#6f688c" }}>said {q.emoji}</th>)}</tr></thead>
                <tbody>
                  {grid.classes.map((t) => (
                    <tr key={t.id}>
                      <th className="text-[12.5px] font-black text-left pr-2">{t.emoji} {t.label}</th>
                      {grid.classes.map((q) => {
                        const n = grid.counts[t.id]?.[q.id] ?? 0;
                        const diag = t.id === q.id;
                        return <td key={q.id} className="text-center tabular-nums text-[14px] font-black rounded" style={{ width: 52, height: 34, background: diag ? "#e3f5e8" : n ? "#fbe3e3" : "#faf8ff", color: diag ? "#14532d" : n ? "#7f1d1d" : "#c5bfd8" }}>{n || "·"}</td>;
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="m-0 text-[13px] font-bold" style={{ color: "#4a4466" }}>
                {worst ? <>Worst pair: <b>{label(worst.t)?.label} read as {label(worst.q)?.label}</b>, {worst.n} time{worst.n === 1 ? "" : "s"}. </> : "No mistakes on the last grid. "}
                A dot is a mistake it never made.
              </p>
            </>
          ) : <p className="m-0 text-[13px] font-bold" style={{ color: "#9b93b5" }}>No grid yet. Run the grid in Lesson 8.</p>}
        </section>

        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-[16px] font-black">2 · Ghosts: sure, and wrong</h3>
          {journal.length ? (
            <p className="m-0 text-[13.5px] font-bold" style={{ color: "#4a4466" }}>
              {ghosts.length} ghost{ghosts.length === 1 ? "" : "s"} found in {journal.length} checked answer{journal.length === 1 ? "" : "s"}, and {caught} of those checks were right.
              {ghosts.length ? <> It sounded {[...new Set(ghosts.map((g) => g.word))].join(" or ")} while it was wrong.</> : null}
            </p>
          ) : <p className="m-0 text-[13px] font-bold" style={{ color: "#9b93b5" }}>No Ghost Journal yet. It fills in during Lesson 7.</p>}
        </section>

        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-[16px] font-black">3 · Mix-ups it kept making</h3>
          {topPairs.length ? (
            <ul className="m-0 pl-5 text-[13.5px] font-bold" style={{ color: "#4a4466" }}>
              {topPairs.map(([k, n]) => <li key={k}>{k} · {n} time{n === 1 ? "" : "s"} on a test tray</li>)}
            </ul>
          ) : <p className="m-0 text-[13px] font-bold" style={{ color: "#9b93b5" }}>No test-tray mix-ups recorded on this device yet.</p>}
        </section>

        <section className="flex flex-col gap-1.5">
          <h3 className="m-0 text-[16px] font-black">4 · Watch out</h3>
          {lines.length ? (
            <ul className="m-0 pl-5 text-[13.5px] font-bold" style={{ color: "#4a4466" }}>
              {lines.map((w) => <li key={`${w.lesson}-${w.key}`}>{w.lead}{w.text}</li>)}
            </ul>
          ) : <p className="m-0 text-[13px] font-bold" style={{ color: "#9b93b5" }}>No watch-out lines yet. You write them in Lesson 8.</p>}
        </section>

        <footer className="text-[12px] font-bold" style={{ color: "#9b93b5" }}>
          Every number here came from a test the Trainer ran. A machine you can trust is one whose mistakes are written down.
        </footer>
      </div>
    </div>
  );
}
