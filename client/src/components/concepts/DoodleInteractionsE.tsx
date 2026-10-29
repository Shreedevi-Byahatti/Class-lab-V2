import { PlayPrompt, GuessWindow } from "@/lib/blockly/stages/DoodlePlay";
/**
 * Teach the Machine (Grades 1–2), redesign pieces that read the child's record
 * (docs/ai-studio/g1-2/teach-the-machine-redesign.md):
 *
 *   doodle-tricky-tour-concy  L1 · Concy opens the Tricky List; tap each entry
 *   doodle-tricky-tour        L2+ · the same, for the child's own AI
 *   doodle-what-happened      L3 · three sentences built from the child's OWN
 *                             row of tries; tap the true one
 *   doodle-find-triangles     L4 · tap every triangle: up, down, sideways, tall
 *                             (and not the two circles)
 *   doodle-why-fooled         L4 · pick the reason it was fooled; a wrong pick
 *                             shows the triangles in the child's REAL tray
 *   doodle-wobbly-or-wrong    L6 · four cards in trays: ✅ OK (wobbly is fine),
 *                             ↔️ wrong tray, or 🗑️ not a shape
 *
 * The list shown is the child's real one (lib/doodle/fold.ts); Concy's sample
 * entry appears only when their tries never fooled the AI, and says so.
 */
import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { useDoodleWorld } from "./DoodleRecordDiagrams";
import { rowSentences } from "@/lib/doodle/benchChecks";
import { rasterize, vary } from "@/lib/trainer/raster";
import { DOODLE_SHAPES, getPack } from "@/lib/trainer/packs";
import { TRICKY_SAMPLE } from "@/lib/doodle/trickySample";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";
import { tourSummary } from "@/lib/doodle/boardSummary";

type Props = { onDone: () => void; projectId?: string; onNote?: (lines: string[]) => void };
const INK = "#2e1065";
const MUTED = "#5b5372";
const CARD: CSSProperties = { background: "#fff", borderRadius: 16, border: "2px solid #e9e2f7", padding: 12 };
const SHAPE: Record<string, string> = { circle: "⭕ Circle", triangle: "🔺 Triangle" };
const STATUS: Record<string, string> = { tricky: "🤔 Tricky", fixed: "✅ Fixed", outside: "🚫 Not one of its shapes" };

/* ── the Tricky List tour ──────────────────────────────────────────────── */
type TourEntry = { id: string; pixels: Float32Array | null; said: string | null; status: string; sample?: true };

// Shown only when the child's tries never fooled the AI. It REALLY fools
// Concy's ready-made AI (lib/doodle/trickySample.test.ts proves it against the
// actual pack). Labelled as Concy's, never as theirs.
const SAMPLE: TourEntry = {
  id: "sample", sample: true, said: TRICKY_SAMPLE.said, status: "tricky",
  pixels: rasterize(TRICKY_SAMPLE.doodle),
};

function TrickyTour({ onDone, projectId, owner, onNote }: Props & { owner: "concy" | "mine" }) {
  const world = useDoodleWorld(projectId);
  const real: TourEntry[] = world.tricky.filter((e) => e.owner === owner).map((e) => {
    const card = world.cards.get(e.cardId);
    return { id: e.id, pixels: card ? cardPixels(card) : null, said: e.said, status: e.status };
  });
  const friendCard = getPack("doodle-l9-friend")?.cards.find(c => c.id === "sam-sideways");
  const sample = owner === "concy" && friendCard ? { ...SAMPLE, pixels: rasterize(friendCard.doodle) } : SAMPLE;
  const entries = real.length ? real : [sample];
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const all = entries.every((e) => opened.has(e.id));
  useEffect(() => {
    if (all) {
      try {
        const word = (v: string | null) => (v ? v.charAt(0).toUpperCase() + v.slice(1) : null);
        const status = (v: string) => (v === "fixed" ? "Fixed" : v === "outside" ? "Not one of its shapes" : "Tricky");
        onNote?.(tourSummary({ owner: owner === "mine" ? "their own" : "Concy's", total: entries.length, isSample: !real.length,
          opened: entries.filter((e) => opened.has(e.id)).map((e) => ({ said: word(e.said), status: status(e.status) })) }));
      } catch { /* best effort */ }
      onDone();
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [all]);
  const shown = entries.find((e) => e.id === open);
  if (owner === "concy" && projectId === "doodle-l1-two-jobs") return <div className="play-stage" data-testid="doodle-tricky-tour">
    <PlayPrompt>{shown ? "A tricky drawing!" : "Open a tricky drawing"}</PlayPrompt>
    {!real.length && <p className="scene-note">Your list is empty, so this is Concy's example.</p>}
    {!shown ? <div className="tricky-pictures">{entries.map((e,i)=><button type="button" className="tricky-picture" key={e.id} data-testid="doodle-tour-entry" aria-label={`Open card ${i+1}`} onClick={()=>{setOpen(e.id);setOpened(s=>new Set(s).add(e.id));}}><PixelThumb pixels={e.pixels} size={170} title={`Tricky drawing ${i+1}`}/><span>{opened.has(e.id) ? "✓ Opened" : "Open →"}</span></button>)}</div> : <div className="activity-card" data-testid="doodle-tour-open"><div className="drawing-paper"><PixelThumb pixels={shown.pixels} size={170} title="Tricky drawing"/></div><div className="activity-question"><GuessWindow answer={shown.said}/><strong>{shown.status === "outside" ? "Neither shape" : "Different!"}</strong>{shown.sample && <span>Concy drew a triangle.</span>}{entries.length>1 && <button type="button" className="play-link" onClick={()=>setOpen(null)}>Back to drawings</button>}</div></div>}
  </div>;
  const title = owner === "concy" ? "Concy's Tricky List" : "My Tricky List";
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-tricky-tour">
      {!(owner === "concy" && shown) && <div style={{ fontWeight: 900, fontSize: 20, color: INK }}>🤔 {title}</div>}
      {!real.length && !shown && <div style={{ fontWeight: 800, color: MUTED }}>Your tries did not fool it! Here is one that did, before.</div>}
      <div className="flex flex-wrap gap-3" style={{ display: owner === "concy" && shown ? "none" : undefined }}>
        {entries.map((e, i) => (
          <button type="button" key={e.id} data-testid="doodle-tour-entry" onClick={() => { setOpen(e.id); setOpened((s) => new Set(s).add(e.id)); }}
            style={{ ...CARD, cursor: "pointer", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, borderColor: open === e.id ? "#7c3aed" : opened.has(e.id) ? "#a7f3d0" : "#e9e2f7" }}
            aria-label={`Open card ${i + 1}`}>
            <PixelThumb pixels={e.pixels} size={64} />
            <span style={{ fontWeight: 900, fontSize: 13, color: opened.has(e.id) ? "#065f46" : "#6d28d9" }}>{opened.has(e.id) ? "✓ Seen" : "👆 Tap me"}</span>
          </button>
        ))}
      </div>
      {shown && (
        <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap", background: "#fff7ed", borderColor: "#fed7aa" }} data-testid="doodle-tour-open">
          <PixelThumb pixels={shown.pixels} size={120} />
          <div className="flex flex-col gap-2">
            {shown.sample && <strong>Concy’s example: a triangle</strong>}
            <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>It said: {shown.said ? SHAPE[shown.said] ?? shown.said : "nothing"}</div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#9a3412" }}>{STATUS[shown.status] ?? shown.status}</div>
          </div>
        </div>
      )}
      {owner === "concy" && shown && entries.length > 1 && <button type="button" style={{ ...CARD, minHeight: 44, cursor: "pointer" }} onClick={() => setOpen(null)}>Back to drawings</button>}
      {all && <div role="status" style={{ fontWeight: 900, color: "#065f46" }}>You checked the list. Later, we will try to help the AI.</div>}
    </div>
  );
}

/* ── "What happened?" (L3 step 4) ──────────────────────────────────────── */
/** Which board's row each lesson reads. */
const ROW_OF: Record<string, string> = { "doodle-l3-tester": "four-fair-tries" };

function WhatHappened({ onDone, projectId }: Props) {
  const world = useDoodleWorld(projectId);
  const board = projectId ? ROW_OF[projectId] : undefined;
  const tries = [...world.trialsByModel.values()].flat().filter((t) => t.lessonId === projectId && t.taskId === board).sort((x, y) => x.at - y.at);
  const right = tries.filter((t) => t.judgment === "matches").length;
  const { truth, options } = rowSentences(right, tries.length);
  const [note, setNote] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  if (!tries.length) {
    return <div className="h-full w-full grid place-items-center p-4"><div style={{ ...CARD, fontWeight: 900, color: INK }}>🕒 Not done yet. Make your tries first.</div></div>;
  }
  const pick = (o: string) => {
    if (o !== truth) { setNote("Look at your row again. Count the ✅."); return; }
    setNote(null); setDone(true); setTimeout(onDone, 400);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-what-happened">
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>📓 Your row</div>
      <div className="flex flex-wrap gap-2">
        {tries.map((t) => {
          const card = t.cardId ? world.cards.get(t.cardId) : undefined;
          return (
            <div key={t.id} style={{ ...CARD, padding: 8, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
              <PixelThumb pixels={card ? cardPixels(card) : null} size={56} />
              <span style={{ fontSize: 22 }}>{t.judgment === "matches" ? "✅" : "❌"}</span>
            </div>
          );
        })}
      </div>
      <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>Which one is true?</div>
      <div className="flex flex-col gap-2">
        {options.map((o) => (
          <button type="button" key={o} data-testid="doodle-what-option" onClick={() => pick(o)}
            style={{ ...CARD, cursor: "pointer", textAlign: "left", fontWeight: 900, fontSize: 16, color: INK, borderColor: done && o === truth ? "#34d399" : "#e9e2f7", background: done && o === truth ? "#ecfdf5" : "#fff" }}>{o}</button>
        ))}
      </div>
      {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
      {done && <div role="status" style={{ fontWeight: 900, color: "#065f46" }}>Yes! That is what really happened.</div>}
    </div>
  );
}

/* ── "Same shape, new way" (L4) ─────────────────────────────────────────── */
type Pt = [number, number];
const spin = (d: Pt[][], a: number): Pt[][] => d.map((st) => st.map(([x, y]) => { const dx = x - 0.5, dy = y - 0.5; return [0.5 + dx * Math.cos(a) - dy * Math.sin(a), 0.5 + dx * Math.sin(a) + dy * Math.cos(a)] as Pt; }));
const thin = (d: Pt[][]): Pt[][] => d.map((st) => st.map(([x, y]) => [0.5 + (x - 0.5) * 0.45, 0.5 + (y - 0.5) * 1.1] as Pt));
const upright = (seed: number) => vary(DOODLE_SHAPES.TRIANGLE, seed, { ...DOODLE_SHAPES.KID_HAND, rot: 0.08 }) as Pt[][];
// new drawings, not the board's tricky cards, so the board still surprises
const FIND = [
  { id: "down", tri: true, label: "a triangle pointing down", pixels: rasterize(spin(upright(9002), Math.PI)) },
  { id: "c1", tri: false, label: "a circle", pixels: rasterize(vary(DOODLE_SHAPES.CIRCLE, 9101, DOODLE_SHAPES.KID_HAND)) },
  { id: "up", tri: true, label: "a triangle pointing up", pixels: rasterize(upright(9001)) },
  { id: "tall", tri: true, label: "a tall thin triangle", pixels: rasterize(thin(upright(9004))) },
  { id: "c2", tri: false, label: "a small circle", pixels: rasterize(vary(DOODLE_SHAPES.CIRCLE, 9102, { ...DOODLE_SHAPES.KID_HAND, scale: [0.5, 0.6] })) },
  { id: "side", tri: true, label: "a triangle pointing sideways", pixels: rasterize(spin(upright(9003), -Math.PI / 2)) },
];
function FindTriangles({ onDone }: Props) {
  const [found, setFound] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<string | null>(null);
  const total = FIND.filter((c) => c.tri).length;
  const tap = (c: (typeof FIND)[number]) => {
    if (found.size === total || found.has(c.id)) return;
    if (!c.tri) { setNote("That one is round. Is it a triangle?"); return; }
    const next = new Set(found).add(c.id);
    setFound(next); setNote(null);
    if (next.size === total) setTimeout(onDone, 600);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-find-triangles">
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>Tap every 🔺 triangle. Any way up!</div>
      <div className="flex flex-wrap gap-3">
        {FIND.map((c) => (
          <button type="button" key={c.id} aria-label={c.label} onClick={() => tap(c)} style={{ position: "relative", background: "none", border: "none", padding: 0, cursor: "pointer" }}>
            <PixelThumb pixels={c.pixels} size={76} ring={found.has(c.id) ? "#34d399" : undefined} />
            {found.has(c.id) && <span aria-hidden style={{ position: "absolute", top: -8, right: -8, fontSize: 22 }}>🔺</span>}
          </button>
        ))}
      </div>
      {found.size === total ? <div role="status" style={{ fontWeight: 900, color: "#065f46" }}>All {total} found! Up, down, sideways or tall: still a triangle.</div>
        : note ? <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>
        : <div style={{ fontWeight: 800, color: MUTED }}>{found.size} of {total} found</div>}
    </div>
  );
}

/* ── "Why was it fooled?" (L4) ──────────────────────────────────────────── */
const REASONS = [
  { id: "never-saw", label: "🙃 It never saw one upside down", right: true },
  { id: "broken", label: "💥 It is broken", right: false },
  { id: "tired", label: "😴 It is tired", right: false },
];
function WhyFooled({ onDone, projectId }: Props) {
  const world = useDoodleWorld(projectId);
  const ds = world.currentDataset;
  // the triangles the tested AI actually remembers (the child's, or Concy's practice AI)
  const triangles = ds ? ds.cardIds.filter((id) => ds.labels[id] === "triangle").map((id) => world.cards.get(id)).filter(Boolean) : [];
  const [showTray, setShowTray] = useState(false);
  const [done, setDone] = useState(false);
  const pick = (r: (typeof REASONS)[number]) => {
    if (done) return;
    if (!r.right) { setShowTray(true); return; }
    setDone(true); setShowTray(true); setTimeout(onDone, 500);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-why-fooled">
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>Why was it fooled?</div>
      <div className="flex flex-col gap-2">
        {REASONS.map((r) => (
          <button type="button" key={r.id} data-testid="doodle-why-option" onClick={() => pick(r)}
            style={{ ...CARD, cursor: "pointer", textAlign: "left", fontWeight: 900, fontSize: 16, color: INK, borderColor: done && r.right ? "#34d399" : "#e9e2f7", background: done && r.right ? "#ecfdf5" : "#fff" }}>{r.label}</button>
        ))}
      </div>
      {showTray && (
        <div style={{ ...CARD, background: "#fff7ed", borderColor: "#fed7aa" }} data-testid="doodle-why-tray">
          <div style={{ fontWeight: 900, color: "#9a3412", marginBottom: 6 }}>{done ? "Yes! It only knows what it saw. Look: every triangle points up." : "Look at its tray. Is there an upside-down one?"}</div>
          <div className="flex flex-wrap gap-2 items-center">
            <span style={{ fontWeight: 900, fontSize: 18 }}>🔺</span>
            {triangles.map((c) => <PixelThumb key={c!.id} pixels={cardPixels(c!)} size={52} />)}
          </div>
        </div>
      )}
    </div>
  );
}

/* ── "Wobbly or wrong?" (L6) ────────────────────────────────────────────── */
type Verdict = "ok" | "wrong" | "out";
const WOBBLY = { rot: 0.3, scale: [0.75, 0.95] as [number, number], jitter: 0.1, shift: 0.04 };
const WOW = [
  { id: "wobbly-tri", tray: "🔺", answer: "ok" as Verdict, label: "a wobbly triangle in the triangle tray", pixels: rasterize(vary(DOODLE_SHAPES.TRIANGLE, 9601, WOBBLY)), wrong: "Wobbly is OK. Is it in the right tray?" },
  { id: "neat-tri", tray: "⭕", answer: "wrong" as Verdict, label: "a neat triangle in the circle tray", pixels: rasterize(upright(9602)), wrong: "Look again. Is it a circle?" },
  { id: "wobbly-circle", tray: "⭕", answer: "ok" as Verdict, label: "a wobbly circle in the circle tray", pixels: rasterize(vary(DOODLE_SHAPES.CIRCLE, 9603, WOBBLY)), wrong: "Wobbly is OK. Is it in the right tray?" },
  { id: "scribble", tray: "🔺", answer: "out" as Verdict, label: "a scribble in the triangle tray", pixels: rasterize(DOODLE_SHAPES.SCRIBBLE), wrong: "Is it a circle? A triangle? Or not a shape?" },
];
const VERDICTS: { id: Verdict; label: string }[] = [
  { id: "ok", label: "✅ OK" },
  { id: "wrong", label: "↔️ Wrong tray" },
  { id: "out", label: "🗑️ Not a shape" },
];
function WobblyOrWrong({ onDone }: Props) {
  const [done, setDone] = useState<Set<string>>(new Set());
  const [note, setNote] = useState<Record<string, string>>({});
  const pick = (c: (typeof WOW)[number], v: Verdict) => {
    if (done.has(c.id)) return;
    if (v !== c.answer) { setNote((n) => ({ ...n, [c.id]: c.wrong })); return; }
    const next = new Set(done).add(c.id);
    setDone(next); setNote((n) => ({ ...n, [c.id]: "" }));
    if (next.size === WOW.length) setTimeout(onDone, 600);
  };
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-wobbly-or-wrong">
      <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>Wobbly or wrong? <span style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>{done.size} of {WOW.length}</span></div>
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(250px, 1fr))" }}>
        {WOW.map((c) => (
          <div key={c.id} data-testid="doodle-wow-card" style={{ ...CARD, display: "flex", gap: 10, alignItems: "center", borderColor: done.has(c.id) ? "#34d399" : "#e9e2f7", background: done.has(c.id) ? "#ecfdf5" : "#fff" }}>
            <div className="flex flex-col items-center" style={{ gap: 2 }} aria-label={c.label}>
              <PixelThumb pixels={c.pixels} size={64} />
              <span style={{ fontWeight: 900, fontSize: 13, color: MUTED }}>in the {c.tray} tray</span>
            </div>
            <div className="flex flex-col gap-1" style={{ flex: 1 }}>
              {done.has(c.id) ? <span style={{ fontWeight: 900, color: "#065f46" }}>Yes! {VERDICTS.find((v) => v.id === c.answer)!.label}</span> : VERDICTS.map((v) => (
                <button type="button" key={v.id} data-testid={`doodle-wow-${v.id}`} onClick={() => pick(c, v.id)}
                  style={{ border: "2px solid #e9e2f7", borderRadius: 999, background: "#faf8ff", padding: "4px 10px", fontWeight: 900, fontSize: 14, color: INK, cursor: "pointer", textAlign: "left" }}>{v.label}</button>
              ))}
              {note[c.id] && <span role="status" style={{ fontWeight: 800, fontSize: 13, color: "#9a3412" }}>{note[c.id]}</span>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export const DOODLE_INTERACTIONS_E: Record<string, ComponentType<Props>> = {
  "doodle-wobbly-or-wrong": WobblyOrWrong,
  "doodle-find-triangles": FindTriangles,
  "doodle-why-fooled": WhyFooled,
  "doodle-what-happened": WhatHappened,
  "doodle-tricky-tour-concy": (p: Props) => <TrickyTour {...p} owner="concy" />,
  "doodle-tricky-tour": (p: Props) => <TrickyTour {...p} owner="mine" />,
};
