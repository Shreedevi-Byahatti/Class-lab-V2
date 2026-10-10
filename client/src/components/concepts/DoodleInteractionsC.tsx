/**
 * Teach the Machine (Grades 1–2) — the Lessons 7–10 tap puzzles.
 *
 *   doodle-block-order   L7 · put three blocks in a working order (event → open → play)
 *   doodle-world-plan    L8 · ⭕ → a world + action, 🔺 → a DIFFERENT one, as pictures (saved as the plan)
 *   doodle-trace-triage  L8 · guess problem or program problem? find the first mismatch
 *   doodle-guest-steps   L9 · order the guest's four steps: draw → guess → check → discover
 *   doodle-expo-brief    L10 · pick one meaningful final change
 */
import { useMemo, useState, type CSSProperties, type ComponentType } from "react";
import { useStore } from "@/store";
import { setPlan } from "@/lib/doodle/ledger";
import { emptyLedger } from "@/lib/doodle/types";
import { resolveDoodleWorld } from "@/lib/doodle/fold";
import { DOODLE_LESSON_ORDER, isDoodleProject } from "@/lib/doodleWorld";
import { ACTIONS, WORLDS, WORLD_ORDER } from "@/lib/blockly/stages/worlds";
import type { ActionId, WorldId } from "@/lib/doodle/types";

type Props = { onDone: () => void; projectId?: string };
const INK = "#2e1065";
const MUTED = "#5b5372";
const BIG: CSSProperties = { minHeight: 48, padding: "0 16px", borderRadius: 999, fontWeight: 900, fontSize: 15, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
const GREEN: CSSProperties = { ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" };
const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
const CARD: CSSProperties = { background: "#fff", borderRadius: 14, border: "2px solid #e9e2f7", padding: 10 };

/** The folded read model across every doodle lesson the child has played. */
function useDoodleWorld(projectId?: string) {
  const projects = useStore((s) => s.projects);
  return useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (isDoodleProject(p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    if (projectId && !rows[projectId]) rows[projectId] = emptyLedger(projectId);
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects, projectId]);
}
const PRACTICE = <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 11.5, color: "#1d4ed8", background: "#dbeafe" }}>Practice puzzle</span>;

/** Tap the cards in order; a wrong pick explains and keeps the order so far. */
function useOrder(cards: { id: string; label: string; color: string }[], key: string[], lines: Record<string, string>, onDone: () => void) {
  const [placed, setPlaced] = useState<string[]>([]);
  const [note, setNote] = useState<string | null>(null);
  const pick = (id: string) => {
    if (placed.includes(id)) return;
    if (key[placed.length] !== id) { setNote(lines[id] ?? "Not that one next."); return; }
    const next = [...placed, id]; setPlaced(next); setNote(null);
    if (next.length === key.length) setTimeout(onDone, 500);
  };
  return { placed, note, pick, done: placed.length === key.length };
}

/* ── L7 · block order ───────────────────────────────────────────────────── */
const BLOCKS = [
  { id: "play", label: "🎬 play fish swim", color: "#9966FF" },
  { id: "when", label: "✅ when a checked drawing is ⭕ circle", color: "#FFAB19" },
  { id: "open", label: "🌍 open world Ocean", color: "#4EA1FF" },
];
function BlockOrder({ onDone }: Props) {
  const o = useOrder(BLOCKS, ["when", "open", "play"], { play: "The fish action belongs inside the Ocean scene. Open the world first.", open: "Which block starts the program? Find the event-shaped block.", when: "Not that one next." }, onDone);
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Put these blocks in a working order. Tap the one that comes first.</span></div>
      <div className="flex gap-3 flex-wrap">
        <div style={{ ...CARD, flex: 1, minWidth: 200 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>Loose blocks</div>
          <div className="flex flex-col gap-2">{BLOCKS.filter((b) => !o.placed.includes(b.id)).map((b) => <button type="button" key={b.id} onClick={() => o.pick(b.id)} style={{ ...BIG, background: b.color, boxShadow: "0 3px 0 rgba(0,0,0,.25)", textAlign: "left" }}>{b.label}</button>)}</div>
        </div>
        <div style={{ ...CARD, flex: 1, minWidth: 200 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>My program</div>
          <div className="flex flex-col gap-1">{o.placed.map((id, i) => { const b = BLOCKS.find((x) => x.id === id)!; return <div key={id} style={{ ...BIG, cursor: "default", background: b.color, marginLeft: i === 0 ? 0 : 18, boxShadow: "none", display: "inline-flex", alignItems: "center" }}>{b.label}</div>; })}</div>
        </div>
      </div>
      {o.done ? <div style={{ fontWeight: 900, color: "#065f46" }}>Event received → Ocean is open → fish swim. That is a code test, not a model guess.</div>
        : o.note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{o.note}</div> : null}
    </div>
  );
}

/* ── L8 · pick your worlds (the plan) ──────────────────────────────────── */
// Redesign Lesson 8 step 2: pictures, not sentences. Each world is its painted
// scene; each action its emoji. The Save button stays on screen (played audit
// L7-15: it sat below the fold at 1280x800). A plan saved before comes back
// picked, so a revisit is a change, not a do-over.
const WORLD_ART = (w: WorldId) => `/tiny/doodle/worlds/${w}.webp`;
type Side = { world?: WorldId; action?: ActionId };
function WorldPlan({ onDone, projectId }: Props) {
  const saved = useDoodleWorld(projectId).plan;
  const [a, setA] = useState<Side>(saved ? { world: saved.a.world, action: saved.a.action } : {});
  const [b, setB] = useState<Side>(saved ? { world: saved.b.world, action: saved.b.action } : {});
  const row = (shape: string, v: Side, set: (x: Side) => void, other?: WorldId) => (
    <div style={CARD} data-testid={`plan-${shape === "⭕" ? "circle" : "triangle"}`}>
      <div style={{ fontWeight: 900, fontSize: 20, color: INK, marginBottom: 6 }}>{shape} →</div>
      <div className="flex flex-wrap gap-2">
        {WORLD_ORDER.map((w) => {
          const off = w === other, on = v.world === w;
          return (
            <button type="button" key={w} disabled={off} aria-label={WORLDS[w].label} aria-pressed={on} data-testid={`plan-world-${w}`}
              onClick={() => set({ world: w, action: undefined })}
              style={{ position: "relative", width: 96, height: 64, borderRadius: 12, overflow: "hidden", padding: 0, cursor: off ? "not-allowed" : "pointer", opacity: off ? 0.3 : 1,
                border: `4px solid ${on ? "#7c3aed" : "#fff"}`, boxShadow: on ? "0 0 0 2px #c4b5fd" : "0 1px 3px rgba(0,0,0,.15)", background: `linear-gradient(180deg, ${WORLDS[w].sky[0]}, ${WORLDS[w].sky[1]})` }}>
              <img src={WORLD_ART(w)} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
              <span style={{ position: "absolute", left: 4, bottom: 2, fontSize: 18 }}>{WORLDS[w].emoji}</span>
            </button>
          );
        })}
      </div>
      {v.world && (
        <div className="flex flex-wrap gap-2" style={{ marginTop: 8 }}>
          {WORLDS[v.world].actions.map((act) => (
            <button type="button" key={act} data-testid={`plan-action-${act}`} aria-label={ACTIONS[act].label} aria-pressed={v.action === act} onClick={() => set({ ...v, action: act })}
              style={{ ...(v.action === act ? BIG : GHOST), fontSize: 26, minWidth: 64 }}>{ACTIONS[act].emoji}</button>
          ))}
        </div>
      )}
    </div>
  );
  const ready = !!(a.world && a.action && b.world && b.action);
  const save = () => {
    if (!ready || a.world === b.world) return;
    if (projectId) useStore.getState().doodleApply(projectId, (l) => { const r = setPlan(l, { a: { classId: "circle", world: a.world!, action: a.action! }, b: { classId: "triangle", world: b.world!, action: b.action! } }); return r.ok ? r.ledger : l; });
    onDone();
  };
  return (
    <div className="h-full w-full flex flex-col" style={{ minHeight: 0 }} data-testid="doodle-world-plan">
      <div className="flex flex-col gap-3 p-3" style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
        {row("⭕", a, setA, b.world)}
        {row("🔺", b, setB, a.world)}
      </div>
      <div style={{ flex: "none", padding: "10px 12px", borderTop: "2px solid #f1ecfb", background: "#fff", display: "flex", alignItems: "center", gap: 10 }}>
        <button type="button" data-testid="plan-save" style={{ ...GREEN, ...(ready ? {} : { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" }) }} disabled={!ready} onClick={save}>💾 Save</button>
        {ready && <span style={{ fontWeight: 900, fontSize: 20, color: INK }}>⭕ {WORLDS[a.world!].emoji}{ACTIONS[a.action!].emoji} · 🔺 {WORLDS[b.world!].emoji}{ACTIONS[b.action!].emoji}</span>}
      </div>
    </div>
  );
}

/* ── L8 · trace triage ──────────────────────────────────────────────────── */
type TraceCase = { id: string; drew: string; guess: string; confirmed: string; ran: string; first: "guess" | "program"; why: string };
const CASES: TraceCase[] = [
  { id: "A", drew: "🔺 triangle", guess: "⭕ circle", confirmed: "⭕ circle (accepted)", ran: "🌊 Ocean · fish swim", first: "guess", why: "The program followed the confirmed circle. The first difference is the guess." },
  { id: "B", drew: "🔺 triangle", guess: "🔺 triangle", confirmed: "🔺 triangle", ran: "🌊 Ocean · fish swim", first: "program", why: "The guess was right. The plan says triangle → Space. The blocks ran the wrong world." },
];
function TraceTriage({ onDone }: Props) {
  const [i, setI] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const c = CASES[i];
  const pick = (which: "guess" | "program") => {
    if (which !== c.first) { setNote(which === "guess" ? "Compare the drawing with the guess first. Did they differ here?" : "If the checked label is right, compare the blocks with the plan."); return; }
    setNote(null); setOk(true);
    setTimeout(() => { setOk(false); if (i + 1 >= CASES.length) onDone(); else setI(i + 1); }, 1200);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Plan: ⭕ → Ocean, fish swim · 🔺 → Space, rocket launch. Case {c.id}: where does the trace FIRST go wrong?</span></div>
      <div style={{ ...CARD, display: "grid", gridTemplateColumns: "repeat(4, minmax(120px, 1fr))", gap: 8 }}>
        {[["Drew", c.drew], ["Machine guess", c.guess], ["Person confirmed", c.confirmed], ["Program ran", c.ran]].map(([k, v]) => <div key={k} style={{ padding: 8, borderRadius: 10, background: "#faf8ff" }}><div style={{ fontWeight: 800, fontSize: 12, color: MUTED }}>{k}</div><div style={{ fontWeight: 900, color: INK }}>{v}</div></div>)}
      </div>
      <div className="flex gap-2 flex-wrap">
        <button type="button" style={GHOST} onClick={() => pick("guess")}>🔍 A guess problem (drawing ≠ guess)</button>
        <button type="button" style={GHOST} onClick={() => pick("program")}>🧩 A program problem (label ≠ plan)</button>
      </div>
      {ok ? <div style={{ fontWeight: 900, color: "#065f46" }}>{c.why}</div> : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : null}
    </div>
  );
}

/* ── L9 · guest steps ───────────────────────────────────────────────────── */
const STEPS = [
  { id: "check", label: "👀 CHECK the guess", color: "#059669" },
  { id: "draw", label: "✏️ DRAW a supported shape", color: "#7c3aed" },
  { id: "discover", label: "🌍 DISCOVER the world", color: "#4EA1FF" },
  { id: "guess", label: "🔍 GUESS with the picture tool", color: "#FFAB19" },
];
function GuestSteps({ onDone }: Props) {
  const o = useOrder(STEPS, ["draw", "guess", "check", "discover"], { discover: "A guest checks the label before the program uses it.", check: "Nothing to check yet. First the guest needs a guess.", guess: "The tool needs a drawing first." }, onDone);
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>A guest's four steps. Tap them in order.</span></div>
      <div className="flex gap-3 flex-wrap">
        <div style={{ ...CARD, flex: 1, minWidth: 200 }}><div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>Shuffled</div><div className="flex flex-col gap-2">{STEPS.filter((s) => !o.placed.includes(s.id)).map((s) => <button type="button" key={s.id} onClick={() => o.pick(s.id)} style={{ ...BIG, background: s.color, boxShadow: "0 3px 0 rgba(0,0,0,.25)", textAlign: "left" }}>{s.label}</button>)}</div></div>
        <div style={{ ...CARD, flex: 1, minWidth: 200 }}><div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>Directions</div><ol style={{ margin: 0, paddingLeft: 20, fontWeight: 900, color: INK, lineHeight: 2 }}>{o.placed.map((id) => <li key={id}>{STEPS.find((s) => s.id === id)!.label}</li>)}</ol></div>
      </div>
      {o.done ? <div style={{ fontWeight: 900, color: "#065f46" }}>Draw → Guess → Check → Discover. If neither fits, the guest stops at Check.</div>
        : o.note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{o.note}</div> : null}
    </div>
  );
}

/* ── L10 · expo brief ───────────────────────────────────────────────────── */
/**
 * The child picks ONE change and the ledger records the plan that change
 * produces. It used to record nothing: it set local state and called onDone,
 * so the plan in the ledger stayed the one written in Lesson 7. Three steps
 * later `doodle-expo-repair` reads that plan, prints "Your plan says ⭕ → …"
 * and marks the child's new world WRONG — punishing them for doing exactly
 * what this step asked. Two of the three briefs are fully determined by the
 * existing plan; only "move to a new world" needs the child to say which.
 */
const BRIEFS = [
  { id: "action", label: "🎬 Change one world's action", detail: "Same world, the other action." },
  { id: "world", label: "🌍 Move one signal to a new world", detail: "Keep two different worlds." },
  { id: "swap", label: "🔁 Swap the two signals' responses", detail: "Circle gets triangle's world, and back." },
] as const;

function ExpoBrief({ onDone, projectId }: Props) {
  const world = useDoodleWorld(projectId);
  const plan = world.plan;
  const [pick, setPick] = useState<string | null>(null);
  const [newWorld, setNewWorld] = useState<WorldId | null>(null);

  // No fabricated plan. If Lesson 7 was missed there is nothing to change, and
  // saying otherwise would invent work the child never did.
  if (!plan) {
    return (
      <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
        <div style={{ fontWeight: 800, color: "#9a3412" }}>
          No plan yet. Your plan is made in Lesson 7. Go back and make it, then come here.
        </div>
      </div>
    );
  }

  /** The plan this brief produces, applied to the plan the child actually has. */
  const nextPlan = () => {
    if (pick === "swap") {
      return { a: { ...plan.a, world: plan.b.world, action: plan.b.action }, b: { ...plan.b, world: plan.a.world, action: plan.a.action } };
    }
    if (pick === "action") {
      const others = WORLDS[plan.a.world].actions.filter((x) => x !== plan.a.action);
      return { a: { ...plan.a, action: others[0] ?? plan.a.action }, b: { ...plan.b } };
    }
    if (pick === "world" && newWorld) {
      return { a: { ...plan.a, world: newWorld, action: WORLDS[newWorld].actions[0] }, b: { ...plan.b } };
    }
    return null;
  };

  const ready = pick === "world" ? !!newWorld : !!pick;
  const save = () => {
    const np = nextPlan();
    if (!np || !projectId) return;
    useStore.getState().doodleApply(projectId, (l) => { const r = setPlan(l, np); return r.ok ? r.ledger : l; });
    onDone();
  };

  const np = nextPlan();
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div style={{ fontWeight: 800, color: MUTED }}>Choose ONE change that makes the exhibit yours. A new title alone is not a build change.</div>
      <div style={CARD}>
        <div style={{ fontWeight: 900, color: INK, marginBottom: 4 }}>Your plan now</div>
        <div style={{ fontWeight: 800, color: MUTED, fontSize: 13 }}>⭕ → {WORLDS[plan.a.world].emoji} {WORLDS[plan.a.world].label} · {ACTIONS[plan.a.action].label}</div>
        <div style={{ fontWeight: 800, color: MUTED, fontSize: 13 }}>🔺 → {WORLDS[plan.b.world].emoji} {WORLDS[plan.b.world].label} · {ACTIONS[plan.b.action].label}</div>
      </div>
      <div className="flex flex-col gap-2">
        {BRIEFS.map((b) => (
          <button type="button" key={b.id} onClick={() => { setPick(b.id); setNewWorld(null); }}
            style={{ ...(pick === b.id ? BIG : GHOST), alignSelf: "flex-start", textAlign: "left" }}>
            {b.label} <span style={{ fontWeight: 700, opacity: 0.8 }}>· {b.detail}</span>
          </button>
        ))}
      </div>
      {pick === "world" && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>⭕ moves to which world?</div>
          <div className="flex flex-wrap gap-2">
            {WORLD_ORDER.filter((w) => w !== plan.b.world).map((w) => (
              <button type="button" key={w} onClick={() => setNewWorld(w)} style={newWorld === w ? BIG : GHOST}>{WORLDS[w].emoji} {WORLDS[w].label}</button>
            ))}
          </div>
        </div>
      )}
      {np && (
        <div style={{ ...CARD, borderColor: "#a7f3d0", background: "#f2fbf4" }}>
          <div style={{ fontWeight: 900, color: "#065f46", marginBottom: 4 }}>Your new plan</div>
          <div style={{ fontWeight: 800, color: MUTED, fontSize: 13 }}>⭕ → {WORLDS[np.a.world].emoji} {WORLDS[np.a.world].label} · {ACTIONS[np.a.action].label}</div>
          <div style={{ fontWeight: 800, color: MUTED, fontSize: 13 }}>🔺 → {WORLDS[np.b.world].emoji} {WORLDS[np.b.world].label} · {ACTIONS[np.b.action].label}</div>
          <div style={{ fontWeight: 800, color: MUTED, fontSize: 12.5, marginTop: 6 }}>Now change your blocks to match it.</div>
        </div>
      )}
      <button type="button" style={{ ...GREEN, alignSelf: "flex-start", ...(ready ? {} : { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" }) }} disabled={!ready} onClick={save}>💾 This is my Expo brief</button>
    </div>
  );
}

export const DOODLE_INTERACTIONS_C: Record<string, ComponentType<Props>> = {
  "doodle-block-order": BlockOrder,
  "doodle-world-plan": WorldPlan,
  "doodle-trace-triage": TraceTriage,
  "doodle-guest-steps": GuestSteps,
  "doodle-expo-brief": ExpoBrief,
};
