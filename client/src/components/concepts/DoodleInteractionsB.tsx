/**
 * Teach the Machine (Grades 1–2) — the Lessons 3–6 tap puzzles. Deterministic,
 * authored cards, explicit keys, a "Practice puzzle" badge; never the live model.
 *
 *   doodle-fresh-or-used    L3 · which candidate is a NEW drawing (two are exact copies)
 *   doodle-kind-report      L3 · a kind detective says "I noticed…", not "you drew it wrong"
 *   doodle-more-ways-up     L4 · which tray shows more WAYS UP; does that prove better?
 *   doodle-misplaced-cards  L5 · two cards sit in the wrong tray; move only those
 *   doodle-spare-repair     L5 · a spare collection with ONE wrong label: find, fix, see the diff
 *   doodle-neither-sort     L7 · ⭕ / 🔺 / 🚫 Neither; a two-answer AI still picks one
 *   doodle-gate-practice    L7 · three guests: ✅ use it, ✏️ fix it (to the TRUE shape), 🚫 Neither
 */
import { useEffect, useRef, useState, type CSSProperties, type ComponentType } from "react";
import { rasterize, vary, type Doodle } from "@/lib/trainer/raster";
import { GRID } from "@/lib/trainer/engine";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";

type Props = { onDone: () => void; projectId?: string };

const INK = "#2e1065";
const MUTED = "#5b5372";
const BIG: CSSProperties = { minHeight: 48, padding: "0 16px", borderRadius: 999, fontWeight: 900, fontSize: 15, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
const GREEN: CSSProperties = { ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" };
const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
const CARD: CSSProperties = { background: "#fff", borderRadius: 14, border: "2px solid #e9e2f7", padding: 10 };
const PRACTICE = <span style={{ display: "inline-block", padding: "3px 9px", borderRadius: 999, fontWeight: 800, fontSize: 11.5, color: "#1d4ed8", background: "#dbeafe" }}>Practice puzzle</span>;

function Thumb({ doodle, size = 64, ring }: { doodle: Doodle; size?: number; ring?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const px = rasterize(doodle); const ctx = cv.getContext("2d")!; const img = ctx.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) { const v = Math.round(255 - Math.min(1, px[i]) * 210); img.data[i * 4] = v; img.data[i * 4 + 1] = v - 6; img.data[i * 4 + 2] = v + 6; img.data[i * 4 + 3] = 255; }
    ctx.putImageData(img, 0, 0);
  }, [doodle]);
  return <canvas ref={ref} width={GRID} height={GRID} aria-hidden style={{ width: size, height: size, imageRendering: "pixelated", borderRadius: 10, border: `3px solid ${ring ?? "#e6dff5"}`, background: "#fff" }} />;
}

const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const circle = (seed: number, sc: [number, number] = [0.7, 0.95]) => vary(CIRCLE, seed, { ...KID_HAND, scale: sc });
const triangle = (seed: number, sc: [number, number] = [0.7, 0.95], rot = 0.25) => vary(TRIANGLE, seed, { ...KID_HAND, scale: sc, rot });
const rotate = (d: Doodle, ang: number): Doodle => d.map((s) => s.map(([x, y]) => { const cx = x - 0.5, cy = y - 0.5; return [0.5 + cx * Math.cos(ang) - cy * Math.sin(ang), 0.5 + cx * Math.sin(ang) + cy * Math.cos(ang)] as [number, number]; }));
const ZIGZAG: Doodle = [[[0.1, 0.62], [0.25, 0.32], [0.4, 0.62], [0.55, 0.32], [0.7, 0.62], [0.85, 0.32]]];
const RAINBOW: Doodle = [0.34, 0.26, 0.18].map((r) => Array.from({ length: 17 }, (_, i) => { const a = Math.PI - (i / 16) * Math.PI; return [0.5 + r * Math.cos(a), 0.62 - r * Math.sin(a)] as [number, number]; }));
// One bumpy outline with a flat base. Three overlapping whole circles (the
// first version) rasterised into a dark blob that no child read as a cloud.
const arc = (cx: number, cy: number, r: number, a0: number, a1: number, n = 10) =>
  Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)] as [number, number]; });
const CLOUD: Doodle = [[
  ...arc(0.3, 0.6, 0.13, Math.PI * 0.5, Math.PI * 1.6),
  ...arc(0.5, 0.52, 0.18, Math.PI * 1.1, Math.PI * 1.9),
  ...arc(0.7, 0.6, 0.13, Math.PI * 1.4, Math.PI * 2.5),
  [0.3, 0.73],
]];

function useSort<T extends { id: string }>(cards: T[], keyOf: (c: T) => string, onAllRight: () => void) {
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const place = (bin: string, wrongLine: string) => {
    if (!picked) { setNote("Tap a card first."); return; }
    const card = cards.find((c) => c.id === picked)!;
    if (keyOf(card) !== bin) { setNote(wrongLine); return; }
    const next = { ...placed, [picked]: bin }; setPlaced(next); setPicked(null); setNote(null);
    if (Object.keys(next).length === cards.length) setTimeout(onAllRight, 500);
  };
  return { placed, picked, setPicked, note, place, done: Object.keys(placed).length === cards.length };
}

/* ── L3 · fresh or used ─────────────────────────────────────────────────── */
const TRAY_C = circle(5001), TRAY_T = triangle(5002);
// Mixed order on purpose: with the two copies first, tapping the first two
// cards won the spot game without looking at the tray.
const FRESH_CARDS = [
  { id: "new-t", doodle: triangle(5102, [0.9, 1.0], -0.3), key: "new", name: "a new triangle" },
  { id: "copy-c", doodle: TRAY_C, key: "used", name: "the same circle from the tray" },
  { id: "new-c", doodle: circle(5101, [0.55, 0.7]), key: "new", name: "a new circle" },
  { id: "copy-t", doodle: TRAY_T, key: "used", name: "the same triangle from the tray" },
];
// Redesign L3 step 2, "spot the ones it saw": the tray stays on show and the
// child taps the cards that are already in it. A tap game, not a third
// two-bin sort in a row (variety review, docs/ai-studio/g1-2 Part A).
function FreshOrUsed({ onDone }: Props) {
  const [found, setFound] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);
  const copies = FRESH_CARDS.filter((c) => c.key === "used");
  const done = copies.every((c) => found.has(c.id));
  const tap = (c: (typeof FRESH_CARDS)[number]) => {
    if (done || found.has(c.id)) return;
    if (c.key !== "used") { setNote("Look at the tray. Is it there?"); return; }
    const next = new Set(found).add(c.id);
    setFound(next); setNote(null);
    if (copies.every((x) => next.has(x.id))) setTimeout(onDone, 600);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Tap the cards your AI already saw.</span></div>
      <div style={{ ...CARD, display: "flex", gap: 10, alignItems: "center" }}><span style={{ fontWeight: 900, color: INK }}>📥 In the tray:</span><Thumb doodle={TRAY_C} size={64} /><Thumb doodle={TRAY_T} size={64} /></div>
      <div className="flex flex-wrap gap-3">
        {FRESH_CARDS.map((c) => {
          const seen = found.has(c.id);
          const fresh = done && c.key === "new";
          return (
            <button type="button" key={c.id} aria-label={c.name} onClick={() => tap(c)}
              style={{ position: "relative", background: "none", border: "none", padding: 0, cursor: done ? "default" : "pointer" }}>
              <Thumb doodle={c.doodle} size={72} ring={seen ? "#f59e0b" : fresh ? "#34d399" : undefined} />
              {seen && <span aria-hidden style={{ position: "absolute", top: -8, right: -8, fontSize: 22 }}>👀</span>}
              {fresh && <span aria-hidden style={{ position: "absolute", top: -8, right: -8, fontSize: 22 }}>✨</span>}
            </button>
          );
        })}
      </div>
      {done ? <div style={{ fontWeight: 900, color: "#065f46" }}>Found them! The ✨ ones are new. Only a new drawing is a real test.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>
        : <div style={{ fontWeight: 800, color: MUTED }}>{found.size} of {copies.length} found</div>}
    </div>
  );
}

/* ── L3 · kind report ───────────────────────────────────────────────────── */
const REPORTS = [
  { good: "I noticed the guess said circle.", bad: "You drew it wrong." },
  { good: "I wonder whether it was the wobbly line.", bad: "It must be a bad drawing." },
  { good: "What could we try next?", bad: "The machine is useless." },
];
function KindReport({ onDone }: Props) {
  const [i, setI] = useState(0);
  const [note, setNote] = useState<string | null>(null);
  const pair = REPORTS[i];
  const shuffled = i % 2 === 0 ? [pair.good, pair.bad] : [pair.bad, pair.good];
  const pick = (x: string) => {
    if (x !== pair.good) { setNote("That blames the person. Say what you noticed instead."); return; }
    setNote(null);
    if (i + 1 >= REPORTS.length) setTimeout(onDone, 500); else setI(i + 1);
  };
  return (
    <div className="h-full w-full flex flex-col items-center justify-center gap-3 p-3">
      <div className="flex items-center gap-2">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>A kind detective. Which one helps the maker? ({i + 1} of {REPORTS.length})</span></div>
      <div className="flex flex-col gap-2" style={{ maxWidth: 420 }}>{shuffled.map((x) => <button type="button" key={x} style={GHOST} onClick={() => pick(x)}>{x}</button>)}</div>
      {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
    </div>
  );
}

/* ── L4 · more ways up ──────────────────────────────────────────────────── */
function MoreWaysUp({ onDone }: Props) {
  const X = [triangle(6001, [0.8, 0.8], 0.05), triangle(6002, [0.8, 0.8], 0.05), triangle(6003, [0.8, 0.8], 0.05)];
  const Y = [triangle(6011, [0.8, 0.8], 0.05), rotate(triangle(6012, [0.8, 0.8], 0.05), Math.PI), rotate(triangle(6013, [0.8, 0.8], 0.05), Math.PI / 2)];
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const [note, setNote] = useState<string | null>(null);
  const pickTray = (which: "X" | "Y") => { if (which !== "Y") { setNote("Count the ways up in each tray."); return; } setNote(null); setStep(1); };
  const pickClaim = (ok: boolean) => { if (!ok) { setNote("We found a difference in the examples. Results still need testing."); return; } setNote(null); setStep(2); setTimeout(onDone, 600); };
  const tray = (name: "X" | "Y", cards: Doodle[]) => (
    <button type="button" onClick={() => step === 0 && pickTray(name)} aria-label={`Tray ${name}`} style={{ ...CARD, cursor: step === 0 ? "pointer" : "default", minWidth: 200, borderColor: step > 0 && name === "Y" ? "#a7f3d0" : "#e9e2f7" }}>
      <div style={{ fontWeight: 900, color: INK }}>Tray {name} · 3 triangles</div>
      <div className="flex gap-2" style={{ marginTop: 6 }}>{cards.map((d, i) => <Thumb key={i} doodle={d} size={56} />)}</div>
    </button>
  );
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>{step === 0 ? "Same number of examples. Which tray shows more WAYS UP?" : step === 1 ? "Tray Y shows more ways up. Does that PROVE it will always guess better?" : "You found a visible difference. Results still need testing."}</span></div>
      <div className="flex gap-3 flex-wrap">{tray("X", X)}{tray("Y", Y)}</div>
      {step === 1 && <div className="flex gap-2 flex-wrap"><button type="button" style={GHOST} onClick={() => pickClaim(false)}>Yes, it proves it</button><button type="button" style={GREEN} onClick={() => pickClaim(true)}>No. We would need to test.</button></div>}
      {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
    </div>
  );
}

/* ── L5 · misplaced cards ───────────────────────────────────────────────── */
type TrayCard = { id: string; doodle: Doodle; truth: "circle" | "triangle"; startIn: "circle" | "triangle"; name: string };
const TRAY_CARDS: TrayCard[] = [
  { id: "c1", doodle: circle(7001, [0.95, 1]), truth: "circle", startIn: "circle", name: "a big circle" },
  { id: "c2", doodle: circle(7002, [0.5, 0.5]), truth: "circle", startIn: "circle", name: "a small circle" },
  { id: "t1", doodle: triangle(7003, [0.75, 0.75]), truth: "triangle", startIn: "circle", name: "a triangle in the circle tray" },
  { id: "c3", doodle: circle(7004, [0.7, 0.7]), truth: "circle", startIn: "circle", name: "a circle" },
  { id: "t2", doodle: triangle(7005, [0.95, 1]), truth: "triangle", startIn: "triangle", name: "a big triangle" },
  { id: "t3", doodle: triangle(7006, [0.5, 0.5]), truth: "triangle", startIn: "triangle", name: "a small triangle" },
  { id: "c4", doodle: circle(7007, [0.75, 0.75]), truth: "circle", startIn: "triangle", name: "a circle in the triangle tray" },
  { id: "t4", doodle: triangle(7008, [0.7, 0.7]), truth: "triangle", startIn: "triangle", name: "a triangle" },
];
function MisplacedCards({ onDone }: Props) {
  const [where, setWhere] = useState<Record<string, "circle" | "triangle">>(Object.fromEntries(TRAY_CARDS.map((c) => [c.id, c.startIn])));
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const moveTo = (tray: "circle" | "triangle") => {
    if (!picked) { setNote("Tap a card that looks misplaced first."); return; }
    const card = TRAY_CARDS.find((c) => c.id === picked)!;
    if (card.truth === where[picked]) { setNote("That card is already in its group. Leave it."); setPicked(null); return; }
    if (tray !== card.truth) { setNote("Which label matches this picture's group?"); return; }
    const next = { ...where, [picked]: tray }; setWhere(next); setPicked(null); setNote(null);
    if (TRAY_CARDS.every((c) => next[c.id] === c.truth)) { setDone(true); setTimeout(onDone, 600); }
  };
  const tray = (id: "circle" | "triangle", title: string) => (
    <div style={{ ...CARD, flex: 1, minWidth: 220 }}>
      <div className="flex items-center justify-between"><span style={{ fontWeight: 900, color: INK }}>{title}</span>{picked && where[picked] !== id && <button type="button" style={{ ...GHOST, minHeight: 36, fontSize: 13 }} onClick={() => moveTo(id)}>Move here</button>}</div>
      <div className="flex flex-wrap gap-2" style={{ marginTop: 6 }}>
        {TRAY_CARDS.filter((c) => where[c.id] === id).map((c) => <button type="button" key={c.id} aria-label={c.name} onClick={() => setPicked(c.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}><Thumb doodle={c.doodle} size={56} ring={picked === c.id ? "#7c3aed" : undefined} /></button>)}
      </div>
    </div>
  );
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Each tray has a name. Find the cards in the wrong tray. Move only those.</span></div>
      <div className="flex gap-3 flex-wrap">{tray("circle", "⭕ CIRCLE tray")}{tray("triangle", "🔺 TRIANGLE tray")}</div>
      {done ? <div style={{ fontWeight: 900, color: "#065f46" }}>You repaired the labels, not the drawings.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : null}
    </div>
  );
}

/* ── L5 · spare repair ──────────────────────────────────────────────────── */
const SPARE = [
  { id: "s1", doodle: circle(7101), label: "circle", truth: "circle" }, { id: "s2", doodle: circle(7102, [0.6, 0.6]), label: "circle", truth: "circle" },
  { id: "s3", doodle: circle(7103), label: "circle", truth: "circle" }, { id: "s4", doodle: triangle(7104), label: "circle", truth: "triangle" },
  { id: "s5", doodle: triangle(7105), label: "triangle", truth: "triangle" }, { id: "s6", doodle: triangle(7106, [0.6, 0.6]), label: "triangle", truth: "triangle" },
  { id: "s7", doodle: triangle(7107), label: "triangle", truth: "triangle" }, { id: "s8", doodle: circle(7108, [0.8, 0.9]), label: "circle", truth: "circle" },
] as const;
function SpareRepair({ onDone }: Props) {
  const [fixed, setFixed] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const tap = (id: string, newLabel: "circle" | "triangle") => {
    const c = SPARE.find((x) => x.id === id)!;
    if (c.label === c.truth) { setNote("That label already matches. Leave it."); return; }
    if (newLabel !== c.truth) { setNote("Look at the outline. Which group is it?"); return; }
    setFixed(id); setNote(null); setTimeout(onDone, 800);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }}>
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>A SPARE collection, not yours. One label is wrong. Fix only that one.</span></div>
      <div className="flex flex-wrap gap-2">
        {SPARE.map((c) => {
          const label = fixed === c.id ? c.truth : c.label;
          return (
            <div key={c.id} style={{ ...CARD, padding: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 4, borderColor: fixed === c.id ? "#a7f3d0" : "#e9e2f7" }}>
              <Thumb doodle={c.doodle} size={56} />
              <span style={{ fontWeight: 900, fontSize: 12, color: INK }}>{label === "circle" ? "⭕ CIRCLE" : "🔺 TRIANGLE"}</span>
              {!fixed && <div className="flex gap-1"><button type="button" aria-label={`label ${c.id} circle`} onClick={() => tap(c.id, "circle")} style={{ ...GHOST, minHeight: 30, padding: "0 8px", fontSize: 12 }}>⭕</button><button type="button" aria-label={`label ${c.id} triangle`} onClick={() => tap(c.id, "triangle")} style={{ ...GHOST, minHeight: 30, padding: "0 8px", fontSize: 12 }}>🔺</button></div>}
            </div>
          );
        })}
      </div>
      {fixed ? <div style={{ ...CARD, fontWeight: 900, color: "#065f46" }}>Before: 1 triangle labelled CIRCLE. After: 0 wrong labels. The collection changed here. A guess still needs a real test.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div> : null}
    </div>
  );
}

/* ── L7 · neither sort (redesign Lesson 7 "Two answers only") ──────────── */
const NEITHER_CARDS = [
  { id: "n-c", doodle: circle(8001), key: "circle", name: "a circle" },
  { id: "n-z", doodle: ZIGZAG, key: "neither", name: "a zigzag line" },
  { id: "n-t", doodle: triangle(8002), key: "triangle", name: "a triangle" },
  { id: "n-r", doodle: RAINBOW, key: "neither", name: "a rainbow" },
];
function NeitherSort({ onDone }: Props) {
  const [claim, setClaim] = useState<boolean | null>(null);
  const [note2, setNote2] = useState<string | null>(null);
  const s = useSort(NEITHER_CARDS, (c) => c.key, () => {});
  const bin = (id: string, title: string) => (
    <button type="button" data-testid={`doodle-sort-bin-${id}`} onClick={() => s.place(id, id === "neither" ? "Look again. Is it a circle? Is it a triangle?" : "Look again. Is it a circle? A triangle? If not, it is Neither.")} aria-label={`Put the card in ${title}`} style={{ ...CARD, flex: 1, minWidth: 130, minHeight: 84, textAlign: "left", cursor: "pointer", borderColor: s.picked ? "#a78bfa" : "#e9e2f7" }}>
      <div style={{ fontWeight: 900, color: INK }}>{title}</div>
      <div className="flex flex-wrap gap-1" style={{ marginTop: 6 }}>{NEITHER_CARDS.filter((c) => s.placed[c.id] === id).map((c) => <Thumb key={c.id} doodle={c.doodle} size={40} ring="#a7f3d0" />)}</div>
    </button>
  );
  const answer = (yes: boolean) => { if (!yes) { setNote2("Your AI has only two answers: ⭕ and 🔺. Only YOU can say Neither."); return; } setClaim(true); setTimeout(onDone, 600); };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-neither-sort">
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Tap a card. Then tap where it goes.</span></div>
      {!s.done && <div className="flex flex-wrap gap-2">{NEITHER_CARDS.filter((c) => !s.placed[c.id]).map((c) => <button type="button" key={c.id} data-testid={`doodle-sort-card-${c.id}`} aria-label={c.name} onClick={() => s.setPicked(c.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}><Thumb doodle={c.doodle} size={64} ring={s.picked === c.id ? "#7c3aed" : undefined} /></button>)}</div>}
      <div className="flex gap-3 flex-wrap">{bin("circle", "⭕ Circle")}{bin("triangle", "🔺 Triangle")}{bin("neither", "🚫 Neither")}</div>
      {s.done && claim === null && (
        <div style={CARD}>
          <div style={{ fontWeight: 900, color: INK, marginBottom: 6 }}>Your AI knows only ⭕ and 🔺. What does it say to the zigzag?</div>
          <div className="flex gap-2 flex-wrap"><button type="button" data-testid="doodle-sort-claim-yes" style={GREEN} onClick={() => answer(true)}>⭕ or 🔺. It always picks one.</button><button type="button" style={GHOST} onClick={() => answer(false)}>🚫 Neither</button></div>
          {note2 && <div role="status" style={{ marginTop: 6, fontWeight: 800, color: "#9a3412" }}>{note2}</div>}
        </div>
      )}
      {claim && <div style={{ fontWeight: 900, color: "#065f46" }}>Yes! Your AI always picks ⭕ or 🔺. Only YOU can say Neither.</div>}
      {!s.done && s.note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{s.note}</div>}
    </div>
  );
}

/* ── L7 · You decide (gate practice): use it, fix it, or Neither ─────────── */
// The audit (L6-02): a "fix" to the WRONG shape used to pass with a green
// light. A fix must now name what the guest really drew. (L6-04) The guest is
// "they", never "I". (L6-05/06) No "signal", no "supported": a person checks.
type Shape = "circle" | "triangle";
type GateCase = { id: string; doodle: Doodle; drew: Shape | "cloud"; guess: Shape; want: "use" | "fix" | "neither" };
const EMO: Record<string, string> = { circle: "⭕", triangle: "🔺", cloud: "☁️" };
const GATE_CASES: GateCase[] = [
  { id: "g1", doodle: triangle(9002), drew: "triangle", guess: "circle", want: "fix" },
  { id: "g2", doodle: circle(9001), drew: "circle", guess: "circle", want: "use" },
  { id: "g3", doodle: CLOUD, drew: "cloud", guess: "triangle", want: "neither" },
];
function GatePractice({ onDone }: Props) {
  const [i, setI] = useState(0);
  const [done, setDone] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [fixing, setFixing] = useState(false);
  const c = GATE_CASES[i];
  if (!c) return null;
  const right = (line: string) => {
    setDone(line); setNote(null); setFixing(false);
    setTimeout(() => { setDone(null); if (i + 1 >= GATE_CASES.length) onDone(); else setI(i + 1); }, 1600);
  };
  const act = (kind: "use" | "fix" | "neither", fixTo?: Shape) => {
    if (done) return;
    if (kind === "fix" && c.want === "fix") {
      if (fixTo !== c.drew) { setNote(`Look at the drawing. They drew a ${EMO[c.drew]}.`); return; }
      right(`✏️ Fixed! It is a ${EMO[c.drew]}.`); return;
    }
    if (kind !== c.want) {
      setFixing(false);
      setNote(c.want === "use" ? `They drew a ${EMO[c.drew]}. It said ${EMO[c.guess]}. That fits!`
        : c.want === "fix" ? `Look again. Does a ${EMO[c.drew]} look like a ${EMO[c.guess]}?`
        : `Is a ${EMO.cloud} cloud a ${EMO[c.guess]}? Is it a ${EMO[c.guess === "circle" ? "triangle" : "circle"]}?`);
      return;
    }
    right(kind === "use" ? "✅ It fits. Use it!" : "🚫 Nothing happens. Good, a cloud is Neither.");
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-gate-practice">
      <div className="flex items-center gap-2 flex-wrap">{PRACTICE}<span style={{ fontWeight: 800, color: MUTED }}>Guest {i + 1} of {GATE_CASES.length}</span></div>
      <div style={{ ...CARD, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap" }}>
        <Thumb doodle={c.doodle} size={96} ring="#c4b5fd" />
        <div className="flex flex-col gap-2">
          <div style={{ fontWeight: 900, fontSize: 17, color: INK }} data-testid="doodle-gate-case">The guest drew a {EMO[c.drew]}. It said {EMO[c.guess]}.</div>
          <div style={{ fontWeight: 800, color: MUTED }}>You decide:</div>
          {!fixing ? (
            <div className="flex flex-wrap gap-2">
              <button type="button" data-testid="doodle-gate-use" style={GREEN} onClick={() => act("use")}>✅ Use it</button>
              <button type="button" data-testid="doodle-gate-fix" style={GHOST} onClick={() => { if (c.want === "fix") { setFixing(true); setNote(null); } else act("fix"); }}>✏️ Fix it</button>
              <button type="button" data-testid="doodle-gate-neither" style={GHOST} onClick={() => act("neither")}>🚫 Neither</button>
            </div>
          ) : (
            <div className="flex flex-wrap gap-2"><span style={{ fontWeight: 800, alignSelf: "center" }}>They drew a…</span>
              <button type="button" data-testid="doodle-gate-fix-circle" style={BIG} onClick={() => act("fix", "circle")}>⭕ Circle</button>
              <button type="button" data-testid="doodle-gate-fix-triangle" style={BIG} onClick={() => act("fix", "triangle")}>🔺 Triangle</button>
              <button type="button" style={GHOST} onClick={() => setFixing(false)}>Back</button></div>
          )}
        </div>
      </div>
      {done ? <div role="status" data-testid="doodle-gate-done" style={{ fontWeight: 900, fontSize: 16, color: "#065f46" }}>{done}</div>
        : note ? <div role="status" style={{ fontWeight: 800, fontSize: 15, color: "#9a3412" }}>{note}</div>
        : <div style={{ fontWeight: 800, fontSize: 15, color: MUTED }}>Look at the drawing. Then decide.</div>}
    </div>
  );
}

export const DOODLE_INTERACTIONS_B: Record<string, ComponentType<Props>> = {
  "doodle-fresh-or-used": FreshOrUsed,
  "doodle-kind-report": KindReport,
  "doodle-more-ways-up": MoreWaysUp,
  "doodle-misplaced-cards": MisplacedCards,
  "doodle-spare-repair": SpareRepair,
  "doodle-neither-sort": NeitherSort,
  "doodle-gate-practice": GatePractice,
};
