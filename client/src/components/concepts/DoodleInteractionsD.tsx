/**
 * Teach the Machine (Grades 1–2) — the Lessons 9–10 studio panels.
 *
 *   doodle-exhibit-builder  L9 · assemble the exhibit page from REAL saved work
 *                           (alias · two examples per group · one evidence card ·
 *                           the honest test count · credits) → artifact Ready
 *   doodle-finish-list      L9 · sort guest observations: needed to work /
 *                           needed to understand / nice later
 *   doodle-expo-repair      L10 · a DIAGNOSTIC COPY of the A stack opens the wrong
 *                           world; find the block, restore the planned world
 *
 * Everything shown comes from the child's ledgers (lib/doodle fold). Nothing is
 * invented: if there is no evidence card, the builder says so and asks for one.
 */
import { useMemo, useState, type CSSProperties, type ComponentType } from "react";
import { useStore } from "@/store";
import { artifactEvent } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, supportedMatchCount } from "@/lib/doodle/fold";
import { emptyLedger } from "@/lib/doodle/types";
import { DOODLE_LESSON_ORDER, isDoodleProject, CAPSTONE_TITLE, LEARNER_TOOL_NAME } from "@/lib/doodleWorld";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";
import { ACTIONS, WORLDS, WORLD_ORDER } from "@/lib/blockly/stages/worlds";
import type { WorldId } from "@/lib/doodle/types";

type Props = { onDone: () => void; projectId?: string };
const INK = "#2e1065";
const MUTED = "#5b5372";
const BIG: CSSProperties = { minHeight: 48, padding: "0 16px", borderRadius: 999, fontWeight: 900, fontSize: 15, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
const GREEN: CSSProperties = { ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" };
const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
const CARD: CSSProperties = { background: "#fff", borderRadius: 14, border: "2px solid #e9e2f7", padding: 10 };
const PRACTICE = <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 11.5, color: "#1d4ed8", background: "#dbeafe" }}>Practice puzzle</span>;

function useWorld(projectId?: string) {
  const projects = useStore((s) => s.projects);
  return useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    if (projectId && !rows[projectId]) rows[projectId] = emptyLedger(projectId);
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects, projectId]);
}

/* ── L9 · exhibit builder ───────────────────────────────────────────────── */
const ALIASES = ["Maker Mo", "Doodle Star", "Shape Wizard", "Circle Kid", "Triangle Ace", "Studio Pal"];
function ExhibitBuilder({ onDone, projectId }: Props) {
  const world = useWorld(projectId);
  const [alias, setAlias] = useState(world.artifact.alias ?? "");
  const [picked, setPicked] = useState<string[]>([]);
  const [evidenceId, setEvidenceId] = useState<string | null>(world.artifact.selectedEvidenceIds[0] ?? null);
  const [note, setNote] = useState<string | null>(null);
  const ds = world.currentDataset;
  const model = world.currentModel;
  const trainCards = ds ? ds.cardIds.map((id) => world.cards.get(id)).filter(Boolean).filter((c) => c!.source === "child") : [];
  const byClass = (cls: string) => trainCards.filter((c) => ds!.labels[c!.id] === cls);
  const classes = ds?.classOrder ?? ["circle", "triangle"];
  const count = model ? supportedMatchCount(world, model.id) : { matched: 0, checked: 0 };
  const okAlias = /^[A-Za-z0-9 ]{1,16}$/.test(alias);
  const okPicks = classes.every((c) => picked.filter((id) => ds?.labels[id] === c).length === 2);
  const toggle = (id: string, cls: string) => {
    if (picked.includes(id)) { setPicked(picked.filter((x) => x !== id)); return; }
    if (picked.filter((x) => ds?.labels[x] === cls).length >= 2) { setNote("Two per group. Take one out first."); return; }
    setPicked([...picked, id]); setNote(null);
  };
  const save = () => {
    if (!okAlias) { setNote("Pick or type a short name. Letters and numbers only."); return; }
    if (!okPicks) { setNote("Choose two examples for each group."); return; }
    if (!evidenceId) { setNote("Choose one evidence card."); return; }
    if (!projectId) return;
    useStore.getState().doodleApply(projectId, (l) => {
      let cur = l;
      for (const ev of [{ kind: "alias" as const, alias: alias.trim() }, { kind: "select" as const, evidenceIds: [evidenceId] }, { kind: "state" as const, state: "ready" as const }]) {
        const r = artifactEvent(cur, ev); if (r.ok) cur = r.ledger;
      }
      return cur;
    });
    onDone();
  };
  if (!ds || !model) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Your picture learner is not taught yet. The exhibit needs your real cards first.</div>;
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>🎪 {CAPSTONE_TITLE} · my exhibit page <span style={{ fontWeight: 800, fontSize: 12, color: "#9a3412", background: "#ffedd5", padding: "3px 8px", borderRadius: 999 }}>PRIVATE DRAFT</span></div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>1 · My maker name (not your real name)</div>
        <div className="flex flex-wrap gap-2" style={{ marginBottom: 6 }}>{ALIASES.map((x) => <button type="button" key={x} onClick={() => setAlias(x)} style={alias === x ? BIG : GHOST}>{x}</button>)}</div>
        <input value={alias} onChange={(e) => setAlias(e.target.value.slice(0, 16))} aria-label="maker name" placeholder="or type one" style={{ minHeight: 44, padding: "0 12px", borderRadius: 10, border: "2px solid #e9e2f7", fontWeight: 800, fontSize: 15 }} />
      </div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>2 · My teaching collection: pick two examples for each group</div>
        {classes.map((cls) => (
          <div key={cls} className="flex items-center gap-2 flex-wrap" style={{ marginBottom: 6 }}>
            <span style={{ fontWeight: 900, color: INK, minWidth: 80 }}>{cls === "circle" ? "⭕ Circle" : "🔺 Triangle"}</span>
            {byClass(cls).map((c) => <button type="button" key={c!.id} onClick={() => toggle(c!.id, cls)} aria-label={`example ${c!.id}`} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}><PixelThumb pixels={cardPixels(c!)} size={52} ring={picked.includes(c!.id) ? "#7c3aed" : undefined} /></button>)}
          </div>
        ))}
      </div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 4 }}>3 · What I tested</div>
        <div style={{ fontWeight: 800, color: MUTED }}>Matched {count.matched} of {count.checked} checked drawings on THIS version of my learner. Earlier versions were tested separately. Outside-group drawings are counted separately. A guess can be wrong.</div>
      </div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>4 · What confuses it: pick one evidence card</div>
        {world.evidence.length === 0 ? <div style={{ fontWeight: 800, color: "#9a3412" }}>No evidence card yet. Go back to Lesson 3 and make one. The exhibit never invents a confusion.</div>
          : <div className="flex flex-col gap-2">{world.evidence.map((e) => <button type="button" key={e.id} onClick={() => setEvidenceId(e.id)} style={{ ...(evidenceId === e.id ? BIG : GHOST), alignSelf: "flex-start", textAlign: "left" }}>{e.kind === "mismatch" ? "🔎" : "✅"} {e.kind === "mismatch" ? "Confusion" : "No mismatch found"}: {e.noticed ?? ""} · next: {e.nextTry ?? ""}</button>)}</div>}
      </div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 4 }}>5 · Credits</div>
        <div style={{ fontWeight: 800, color: MUTED }}>I drew the teaching examples. I wrote the response blocks. I tested and changed it. The studio supplied {LEARNER_TOOL_NAME}, the drawing pad, the world art and this page.</div>
      </div>
      <button type="button" style={{ ...GREEN, alignSelf: "flex-start" }} onClick={save}>💾 Save as READY for my teacher</button>
      {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
    </div>
  );
}

/* ── L9 · finishing list ────────────────────────────────────────────────── */
const OBS = [
  { id: "o1", text: "The guest could not find the Guess button", key: "work" },
  { id: "o2", text: "The guest did not know which two shapes to draw", key: "understand" },
  { id: "o3", text: "The guest wants a third shape", key: "later" },
  { id: "o4", text: "Neither did nothing, and the guest was not sure why", key: "understand" },
  { id: "o5", text: "The guest loved the rocket", key: "later" },
];
const BINS = [["work", "🔧 Needed to work"], ["understand", "🪧 Needed to understand"], ["later", "⏭️ Nice later"]] as const;
function FinishList({ onDone }: Props) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const place = (bin: string) => {
    if (!picked) { setNote("Tap an observation first."); return; }
    const o = OBS.find((x) => x.id === picked)!;
    if (o.key !== bin) { setNote(bin === "later" ? "A guest who cannot use it is not a nice-later." : bin === "work" ? "The controls work. Is it about understanding?" : "Is that about a broken control, or a wish?"); return; }
    const next = { ...placed, [picked]: bin }; setPlaced(next); setPicked(null); setNote(null);
    if (Object.keys(next).length === OBS.length) setTimeout(onDone, 500);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>A broken control matters more than decoration. Sort what the guest noticed.</span></div>
      <div className="flex flex-col gap-2">{OBS.filter((o) => !placed[o.id]).map((o) => <button type="button" key={o.id} onClick={() => setPicked(o.id)} style={{ ...(picked === o.id ? BIG : GHOST), alignSelf: "flex-start", textAlign: "left" }}>{o.text}</button>)}</div>
      <div className="flex gap-3 flex-wrap">{BINS.map(([id, title]) => <button type="button" key={id} onClick={() => place(id)} style={{ ...CARD, flex: 1, minWidth: 160, minHeight: 80, textAlign: "left", cursor: "pointer", borderColor: picked ? "#a78bfa" : "#e9e2f7" }}><div style={{ fontWeight: 900, color: INK }}>{title}</div><ul style={{ margin: "4px 0 0", paddingLeft: 16, fontWeight: 700, color: MUTED, fontSize: 13 }}>{OBS.filter((o) => placed[o.id] === id).map((o) => <li key={o.id}>{o.text}</li>)}</ul></button>)}</div>
      {Object.keys(placed).length === OBS.length ? <div style={{ fontWeight: 900, color: "#065f46" }}>Fix what stops a guest first. Save the wishes for the next version.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : null}
    </div>
  );
}

/* ── L10 · expo repair (a diagnostic COPY, never the child's project) ────── */
function ExpoRepair({ onDone, projectId }: Props) {
  const world = useWorld(projectId);
  const plan = world.plan;
  // No fabricated plan. This used to fall back to a hardcoded circle→Ocean /
  // triangle→Space mapping and tell the child "Your plan says ⭕ → Ocean" about
  // work they may never have done — inventing the evidence the whole module
  // says it never invents.
  const wrong = plan ? plan.b.world : ("space" as WorldId);
  const [openWorld, setOpenWorld] = useState<WorldId>(wrong);
  const [tapped, setTapped] = useState<"when" | "open" | "play" | null>(null);
  const [note, setNote] = useState<string | null>(null);
  // every hook is called before this early return, so the order stays stable
  if (!plan) {
    return (
      <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
        <div style={{ fontWeight: 800, color: "#9a3412" }}>No plan yet. Your plan is made in Lesson 7. Go back and make it, then come here.</div>
      </div>
    );
  }
  const fixed = openWorld === plan.a.world;
  const traceA = `⭕ code check → 🌍 ${WORLDS[openWorld].label} → 🎬 ${ACTIONS[plan.a.action].label}`;
  const traceB = `🔺 code check → 🌍 ${WORLDS[plan.b.world].label} → 🎬 ${ACTIONS[plan.b.action].label}`;
  const rowStyle = (on: boolean, color: string): CSSProperties => ({ ...BIG, textAlign: "left", background: color, boxShadow: on ? "0 0 0 3px #fde68a" : "0 3px 0 rgba(0,0,0,.25)", cursor: "pointer" });
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap"><span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 11.5, color: "#9a3412", background: "#ffedd5" }}>Expo code challenge · a diagnostic COPY</span><span style={{ fontWeight: 800, color: MUTED }}>Your plan says ⭕ → 🌍 {WORLDS[plan.a.world].label} → 🎬 {ACTIONS[plan.a.action].label}. Run the A check. Find the first block that does not match. Fix only that.</span></div>
      <div className="flex gap-3 flex-wrap">
        <div style={{ ...CARD, flex: 1, minWidth: 220 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>Copy of stack A</div>
          <div className="flex flex-col gap-1">
            <button type="button" onClick={() => { setTapped("when"); setNote("The event matches the plan. Keep reading."); }} style={rowStyle(tapped === "when", "#FFAB19")}>✅ when a checked drawing is ⭕ circle</button>
            <button type="button" onClick={() => { setTapped("open"); setNote(fixed ? "This block matches the plan now." : null); }} style={{ ...rowStyle(tapped === "open", "#4EA1FF"), marginLeft: 18 }}>🌍 open world {WORLDS[openWorld].emoji} {WORLDS[openWorld].label}</button>
            <button type="button" onClick={() => { setTapped("play"); setNote("The action matches the plan. The world before it does not."); }} style={{ ...rowStyle(tapped === "play", "#9966FF"), marginLeft: 18 }}>🎬 play {ACTIONS[plan.a.action].emoji} {ACTIONS[plan.a.action].label}</button>
          </div>
          {tapped === "open" && !fixed && (
            <div style={{ marginTop: 8 }}>
              <div style={{ fontWeight: 800, color: MUTED, fontSize: 13 }}>Which world did your plan say?</div>
              <div className="flex flex-wrap gap-2" style={{ marginTop: 4 }}>{WORLD_ORDER.map((w) => <button type="button" key={w} onClick={() => { if (w === plan.a.world) { setOpenWorld(w); setNote(null); } else setNote("Compare with your plan row for the circle."); }} style={GHOST}>{WORLDS[w].emoji} {WORLDS[w].label}</button>)}</div>
            </div>
          )}
        </div>
        <div style={{ ...CARD, flex: 1, minWidth: 220 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>🧪 Code check traces</div>
          {/* The trace reports what RAN. It used to also print "✗ the plan says
           *  Ocean" beside it, which is the comparison the step exists to make
           *  — and the answer. A ✔ on B with nothing on A gave it away just as
           *  well, so neither row carries a verdict until the repair lands. */}
          <div style={{ fontWeight: 800, color: fixed ? "#065f46" : INK }}>{traceA} {fixed ? "✔ matches the plan" : ""}</div>
          <div style={{ fontWeight: 800, color: INK, marginTop: 4 }}>{traceB}</div>
        </div>
      </div>
      {fixed ? <button type="button" style={{ ...GREEN, alignSelf: "flex-start" }} onClick={onDone}>✅ Repaired. Retraining was not the fix, the blocks were.</button>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : <div style={{ fontWeight: 700, color: MUTED }}>Compare your plan with the trace. Tap the block that differs.</div>}
    </div>
  );
}

export const DOODLE_INTERACTIONS_D: Record<string, ComponentType<Props>> = {
  "doodle-exhibit-builder": ExhibitBuilder,
  "doodle-finish-list": FinishList,
  "doodle-expo-repair": ExpoRepair,
};
