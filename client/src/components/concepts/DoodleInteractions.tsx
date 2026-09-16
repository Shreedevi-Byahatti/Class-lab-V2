/**
 * Teach the Machine (Grades 1–2) — the tap puzzles that sit inside the
 * LabConcepts beats. Every one is DETERMINISTIC (authored cards, an explicit
 * key, a "Practice puzzle" badge) and never pretends to be the live model.
 * Registered in ConceptBeats' ALL_INTERACTIONS by id (`interaction: "<id>"`).
 *
 *   doodle-two-jobs-sort   L1 · four cards → "Written steps" or "Labelled examples"
 *   doodle-match-judge     L1 · three (drawing, guess) cards → matched / did not
 *   doodle-maker-brief     L1 · "I draw … / My world does …" (saved to the ledger)
 *   doodle-guest-question  L1 · pick the question your guest asked (saved)
 *   doodle-shape-sort      L2 · six cards → CIRCLE / TRIANGLE trays (shape, not size)
 *   doodle-pair-up         L2 · a drawing + its name = one teaching example
 *   doodle-wake-up         L2 · saved is not taught: press Teach, watch it wake
 *
 * The mentor's name comes from lib/doodleWorld (one constant, renameable).
 */
import { useEffect, useRef, useState, type CSSProperties, type ComponentType } from "react";
import { rasterize, vary, type Doodle } from "@/lib/trainer/raster";
import { GRID } from "@/lib/trainer/engine";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";
import { useStore } from "@/store";
import { setBrief } from "@/lib/doodle/ledger";
import { LEARNER_TOOL_NAME } from "@/lib/doodleWorld";

type Props = { onDone: () => void; projectId?: string };

/* ── chrome ─────────────────────────────────────────────────────────────── */
const INK = "#2e1065";
const MUTED = "#5b5372";
const BIG: CSSProperties = { minHeight: 48, padding: "0 16px", borderRadius: 999, fontWeight: 900, fontSize: 15, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
const CARD: CSSProperties = { background: "#fff", borderRadius: 14, border: "2px solid #e9e2f7", padding: 10 };
const PRACTICE = <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 11.5, color: "#1d4ed8", background: "#dbeafe" }}>Practice puzzle</span>;

function Thumb({ doodle, size = 64, ring }: { doodle: Doodle; size?: number; ring?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const px = rasterize(doodle);
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) { const v = Math.round(255 - Math.min(1, px[i]) * 210); img.data[i * 4] = v; img.data[i * 4 + 1] = v - 6; img.data[i * 4 + 2] = v + 6; img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
  }, [doodle]);
  return <canvas ref={ref} width={GRID} height={GRID} aria-hidden style={{ width: size, height: size, imageRendering: "pixelated", borderRadius: 10, border: `3px solid ${ring ?? "#e6dff5"}`, background: "#fff" }} />;
}

const { CIRCLE, TRIANGLE, OVAL, KID_HAND } = DOODLE_SHAPES;
const circle = (seed: number, sc: [number, number] = [0.7, 0.95]) => vary(CIRCLE, seed, { ...KID_HAND, scale: sc });
const triangle = (seed: number, sc: [number, number] = [0.7, 0.95]) => vary(TRIANGLE, seed, { ...KID_HAND, scale: sc });
const shift = (d: Doodle, dx: number): Doodle => d.map((s) => s.map(([x, y]) => [x + dx, y] as [number, number]));

/** Tap a card, then tap a bin. Wrong bin → feedback line, card stays. */
function useSort<T extends { id: string }>(cards: T[], keyOf: (c: T) => string, onAllRight: () => void) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const place = (bin: string, wrongLine: string) => {
    if (!picked) { setNote("Tap a card first."); return; }
    const card = cards.find((c) => c.id === picked)!;
    if (keyOf(card) !== bin) { setNote(wrongLine); return; }
    const next = { ...placed, [picked]: bin };
    setPlaced(next); setPicked(null); setNote(null);
    if (Object.keys(next).length === cards.length) setTimeout(onAllRight, 500);
  };
  return { placed, picked, setPicked, note, place, done: Object.keys(placed).length === cards.length };
}

/* ── L1 · two jobs ──────────────────────────────────────────────────────── */
type JobCard = { id: string; kind: "steps" | "examples"; label: string; render: () => JSX.Element };
const JOB_CARDS: JobCard[] = [
  { id: "step-step-clap", kind: "steps", label: "step, step, clap", render: () => <div style={{ fontSize: 26 }}>➡️ ➡️ 👏</div> },
  { id: "circles", kind: "examples", label: "three circles named CIRCLE", render: () => <div className="flex items-center gap-1">{[1, 2, 3].map((i) => <Thumb key={i} doodle={circle(700 + i)} size={30} />)}<span style={{ fontWeight: 900, fontSize: 11, color: INK }}>CIRCLE</span></div> },
  { id: "turn-jump", kind: "steps", label: "turn, jump", render: () => <div style={{ fontSize: 26 }}>↪️ 🤸</div> },
  { id: "triangles", kind: "examples", label: "three triangles named TRIANGLE", render: () => <div className="flex items-center gap-1">{[1, 2, 3].map((i) => <Thumb key={i} doodle={triangle(800 + i)} size={30} />)}<span style={{ fontWeight: 900, fontSize: 11, color: INK }}>TRIANGLE</span></div> },
];
function TwoJobsSort({ onDone }: Props) {
  const s = useSort(JOB_CARDS, (c) => c.kind, onDone);
  const bin = (id: "steps" | "examples", title: string, emoji: string) => (
    <button type="button" onClick={() => s.place(id, "Does this card tell an action, or show a picture group?")} style={{ ...CARD, flex: 1, minWidth: 150, minHeight: 110, textAlign: "left", cursor: "pointer", borderColor: s.picked ? "#a78bfa" : "#e9e2f7" }} aria-label={`Put the card in ${title}`}>
      <div style={{ fontWeight: 900, color: INK }}>{emoji} {title}</div>
      <div className="flex flex-wrap gap-1" style={{ marginTop: 6 }}>{JOB_CARDS.filter((c) => s.placed[c.id] === id).map((c) => <div key={c.id} style={{ padding: "4px 6px", borderRadius: 8, background: "#f3ecff" }}>{c.render()}</div>)}</div>
    </button>
  );
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Tap a card. Then tap where it goes.</span></div>
      <div className="flex flex-wrap gap-2">
        {JOB_CARDS.filter((c) => !s.placed[c.id]).map((c) => (
          <button type="button" key={c.id} aria-label={c.label} onClick={() => s.setPicked(c.id)} style={{ ...CARD, cursor: "pointer", minHeight: 56, borderColor: s.picked === c.id ? "#7c3aed" : "#e9e2f7", boxShadow: s.picked === c.id ? "0 0 0 3px #ddd0f5" : "none" }}>{c.render()}</button>
        ))}
      </div>
      <div className="flex gap-3 flex-wrap">{bin("steps", "Written steps", "➡️")}{bin("examples", "Labelled examples", "🏷️")}</div>
      {s.done ? <div style={{ fontWeight: 900, color: "#065f46" }}>You found two ways people guide a tool.</div>
        : s.note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{s.note}</div> : null}
    </div>
  );
}

/* ── L1 · match judge ───────────────────────────────────────────────────── */
type JudgeCard = { id: string; doodle: Doodle; guess: "circle" | "triangle"; truth: "circle" | "triangle" };
const JUDGE_CARDS: JudgeCard[] = [
  { id: "j1", doodle: circle(910), guess: "circle", truth: "circle" },
  { id: "j2", doodle: triangle(920), guess: "circle", truth: "triangle" },
  { id: "j3", doodle: triangle(930), guess: "triangle", truth: "triangle" },
];
function MatchJudge({ onDone }: Props) {
  const [i, setI] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const card = JUDGE_CARDS[i];
  const answer = (matched: boolean) => {
    const right = matched === (card.guess === card.truth);
    if (!right) { setNote(matched ? "Look again. Is that really what it says?" : "Look again. The name and the drawing agree."); return; }
    setNote(null);
    if (i + 1 >= JUDGE_CARDS.length) setTimeout(onDone, 500); else setI(i + 1);
  };
  const done = i >= JUDGE_CARDS.length - 1 && note === null && false;
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-3">
      <div className="flex items-center gap-2">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Card {i + 1} of {JUDGE_CARDS.length}. The tool guessed. You check.</span></div>
      <div className="flex items-center gap-4">
        <Thumb doodle={card.doodle} size={110} ring="#c4b5fd" />
        <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>It said: {card.guess === "circle" ? "⭕ Circle" : "🔺 Triangle"}</div>
      </div>
      <div className="flex gap-2 flex-wrap justify-center">
        <button type="button" style={{ ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" }} onClick={() => answer(true)}>✅ It matched</button>
        <button type="button" style={GHOST} onClick={() => answer(false)}>❌ Did not match</button>
      </div>
      {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
      {done && null}
    </div>
  );
}

/* ── L1 · maker brief ───────────────────────────────────────────────────── */
const RESPONSES = [["swim", "🐟 swim"], ["launch", "🚀 launch"], ["open", "🚪 open"], ["dance", "💃 dance"], ["grow", "🌱 grow"], ["wave", "👋 wave"]] as const;
function MakerBrief({ onDone, projectId }: Props) {
  const [drawing, setDrawing] = useState<string | null>(null);
  const [response, setResponse] = useState<string | null>(null);
  const save = () => {
    if (!drawing || !response) return;
    if (projectId) useStore.getState().doodleApply(projectId, (l) => { const r = setBrief(l, { drawing, response }); return r.ok ? r.ledger : l; });
    onDone();
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div style={{ fontWeight: 800, color: MUTED }}>Your exhibit starts with your idea. Left: what will you draw? Right: what will your world do?</div>
      <div className="flex gap-3 flex-wrap">
        <div style={{ ...CARD, flex: 1, minWidth: 180 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>✏️ I draw…</div>
          <div className="flex gap-2 flex-wrap">
            {(["circle", "triangle"] as const).map((c) => <button type="button" key={c} onClick={() => setDrawing(c)} style={{ ...(drawing === c ? BIG : GHOST) }}>{c === "circle" ? "⭕ a circle" : "🔺 a triangle"}</button>)}
          </div>
        </div>
        <div style={{ ...CARD, flex: 2, minWidth: 220 }}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>🌍 My world does…</div>
          <div className="flex gap-2 flex-wrap">
            {RESPONSES.map(([id, label]) => <button type="button" key={id} onClick={() => setResponse(id)} style={{ ...(response === id ? BIG : GHOST) }}>{label}</button>)}
          </div>
        </div>
      </div>
      <button type="button" style={{ ...BIG, alignSelf: "flex-start", ...(drawing && response ? {} : { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" }) }} disabled={!drawing || !response} onClick={save}>💾 Save my idea</button>
    </div>
  );
}

/* ── L1 · guest question ────────────────────────────────────────────────── */
const GUEST_QS = ["What will you draw?", "What will your world do?", "Which shape is hard to draw?", "What if I draw it wobbly?"];
function GuestQuestion({ onDone, projectId }: Props) {
  const [q, setQ] = useState<string | null>(null);
  const brief = useStore((s) => (projectId ? s.projects[projectId]?.doodle?.brief : undefined));
  const save = () => {
    if (!q) return;
    if (projectId) useStore.getState().doodleApply(projectId, (l) => { const r = setBrief(l, { guestQuestion: q }); return r.ok ? r.ledger : l; });
    onDone();
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div style={{ ...CARD }}>
        <div style={{ fontWeight: 900, color: INK }}>📋 Your idea</div>
        <div style={{ fontWeight: 800, color: MUTED }}>{brief ? `I draw a ${brief.drawing}. My world does: ${brief.response}.` : "Show your guest what you planned."}</div>
      </div>
      <div style={{ fontWeight: 800, color: MUTED }}>Your teacher is the guest today. Which question did your guest ask?</div>
      <div className="flex gap-2 flex-wrap">{GUEST_QS.map((x) => <button type="button" key={x} onClick={() => setQ(x)} style={{ ...(q === x ? BIG : GHOST) }}>{x}</button>)}</div>
      <button type="button" style={{ ...BIG, alignSelf: "flex-start", ...(q ? {} : { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" }) }} disabled={!q} onClick={save}>💾 Save the question</button>
    </div>
  );
}

/* ── L2 · shape sort (shape, not size or place) ─────────────────────────── */
type ShapeCard = { id: string; doodle: Doodle; cls: "circle" | "triangle"; name: string };
const SHAPE_CARDS: ShapeCard[] = [
  { id: "c-big", doodle: circle(2001, [1.0, 1.0]), cls: "circle", name: "a big circle" },
  { id: "t-small", doodle: triangle(2002, [0.45, 0.45]), cls: "triangle", name: "a small triangle" },
  { id: "c-small", doodle: circle(2003, [0.45, 0.45]), cls: "circle", name: "a small circle" },
  { id: "t-big", doodle: triangle(2004, [1.0, 1.0]), cls: "triangle", name: "a big triangle" },
  { id: "c-left", doodle: shift(circle(2005, [0.6, 0.6]), -0.2), cls: "circle", name: "a circle on the left" },
  { id: "t-right", doodle: shift(triangle(2006, [0.6, 0.6]), 0.2), cls: "triangle", name: "a triangle on the right" },
];
function ShapeSort({ onDone }: Props) {
  const s = useSort(SHAPE_CARDS, (c) => c.cls, onDone);
  const tray = (cls: "circle" | "triangle", title: string) => (
    <button type="button" onClick={() => s.place(cls, "Check the shape, not its size or where it sits.")} aria-label={`Put the card in the ${title} tray`} style={{ ...CARD, flex: 1, minWidth: 160, minHeight: 100, textAlign: "left", cursor: "pointer", borderColor: s.picked ? "#a78bfa" : "#e9e2f7" }}>
      <div style={{ fontWeight: 900, color: INK }}>{title} tray</div>
      <div className="flex flex-wrap gap-1" style={{ marginTop: 6 }}>{SHAPE_CARDS.filter((c) => s.placed[c.id] === cls).map((c) => <Thumb key={c.id} doodle={c.doodle} size={44} ring="#a7f3d0" />)}</div>
    </button>
  );
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Put each picture with its group. Tap a card, then tap a tray.</span></div>
      <div className="flex flex-wrap gap-2">
        {SHAPE_CARDS.filter((c) => !s.placed[c.id]).map((c) => <button type="button" key={c.id} aria-label={c.name} onClick={() => s.setPicked(c.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}><Thumb doodle={c.doodle} size={64} ring={s.picked === c.id ? "#7c3aed" : undefined} /></button>)}
      </div>
      <div className="flex gap-3 flex-wrap">{tray("circle", "⭕ CIRCLE")}{tray("triangle", "🔺 TRIANGLE")}</div>
      {s.done ? <div style={{ fontWeight: 900, color: "#065f46" }}>The label tells the group. Big or small, a circle is a circle.</div>
        : s.note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{s.note}</div> : null}
    </div>
  );
}

/* ── L2 · pair up: drawing + name = one example ─────────────────────────── */
function PairUp({ onDone }: Props) {
  const items = [{ id: "c", doodle: circle(3001), name: "CIRCLE" }, { id: "t", doodle: triangle(3002), name: "TRIANGLE" }];
  const [pickedDrawing, setPickedDrawing] = useState<string | null>(null);
  const [paired, setPaired] = useState<Record<string, true>>({});
  const [note, setNote] = useState<string | null>(null);
  const tagTap = (id: string) => {
    if (!pickedDrawing) { setNote("Tap a drawing first."); return; }
    if (pickedDrawing !== id) { setNote("That name does not fit this drawing."); return; }
    const next = { ...paired, [id]: true as const }; setPaired(next); setPickedDrawing(null); setNote(null);
    if (Object.keys(next).length === items.length) setTimeout(onDone, 500);
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-3">
      <div className="flex items-center gap-2">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>A drawing and its name, together, make ONE teaching example.</span></div>
      <div className="flex gap-6 flex-wrap justify-center">
        <div className="flex flex-col gap-2 items-center">
          <div style={{ fontWeight: 900, color: INK }}>Drawings</div>
          {items.filter((x) => !paired[x.id]).map((x) => <button type="button" key={x.id} aria-label={`a drawing of a ${x.name.toLowerCase()}`} onClick={() => setPickedDrawing(x.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}><Thumb doodle={x.doodle} size={72} ring={pickedDrawing === x.id ? "#7c3aed" : undefined} /></button>)}
        </div>
        <div className="flex flex-col gap-2 items-center">
          <div style={{ fontWeight: 900, color: INK }}>Names</div>
          {items.filter((x) => !paired[x.id]).map((x) => <button type="button" key={x.id} onClick={() => tagTap(x.id)} style={GHOST}>🏷️ {x.name}</button>)}
        </div>
        <div className="flex flex-col gap-2 items-center">
          <div style={{ fontWeight: 900, color: INK }}>Teaching examples</div>
          {items.filter((x) => paired[x.id]).map((x) => <div key={x.id} className="flex items-center gap-2" style={{ ...CARD, borderColor: "#a7f3d0" }}><Thumb doodle={x.doodle} size={48} /><span style={{ fontWeight: 900, color: INK }}>{x.name}</span></div>)}
        </div>
      </div>
      {Object.keys(paired).length === items.length ? <div style={{ fontWeight: 900, color: "#065f46" }}>Two teaching examples. Drawing plus name.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : null}
    </div>
  );
}

/* ── L2 · wake up: saved is not taught ──────────────────────────────────── */
function WakeUp({ onDone }: Props) {
  const [awake, setAwake] = useState(false);
  const cards = [circle(4001), circle(4002), triangle(4003), triangle(4004)];
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-3">
      <div className="flex items-center gap-2">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Four cards are saved in the trays. Is the learner taught yet?</span></div>
      <div className="flex gap-4 items-center flex-wrap justify-center">
        <div className="flex gap-1">{cards.map((d, i) => <Thumb key={i} doodle={d} size={48} />)}</div>
        <div style={{ ...CARD, minWidth: 220, textAlign: "center", background: awake ? "#ecfdf5" : "#f9fafb", borderColor: awake ? "#a7f3d0" : "#e5e7eb" }}>
          <div style={{ fontSize: 40 }}>{awake ? "🧠" : "💤"}</div>
          <div style={{ fontWeight: 900, color: INK }}>{LEARNER_TOOL_NAME}</div>
          <div style={{ fontWeight: 800, color: awake ? "#065f46" : MUTED }}>{awake ? "Taught. Ready to guess." : "Not taught. Knows nothing yet."}</div>
        </div>
      </div>
      {!awake ? <button type="button" style={{ ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" }} onClick={() => { setAwake(true); setTimeout(onDone, 700); }}>⚡ Teach</button>
        : <div style={{ fontWeight: 900, color: "#065f46" }}>Saving puts a card in a tray. Teaching wakes the learner.</div>}
    </div>
  );
}

export const DOODLE_INTERACTIONS: Record<string, ComponentType<Props>> = {
  "doodle-two-jobs-sort": TwoJobsSort,
  "doodle-match-judge": MatchJudge,
  "doodle-maker-brief": MakerBrief,
  "doodle-guest-question": GuestQuestion,
  "doodle-shape-sort": ShapeSort,
  "doodle-pair-up": PairUp,
  "doodle-wake-up": WakeUp,
};
