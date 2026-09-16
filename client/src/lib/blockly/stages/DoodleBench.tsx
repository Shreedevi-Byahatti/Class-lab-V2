/**
 * DoodleBench — "My Picture Learner", the Grades 1–2 bench for Teach the
 * Machine. One component, three modes (schema.ts `DoodleConfig`):
 *
 *   demo   the teacher's PREPARED circles/triangles on a shelf, and a tray the
 *          child predicts on one card at a time: say it → Guess → did it match?
 *   learn  draw → pick the group → save; Teach wakes up at N and N and
 *          freezes a dataset + model version in the ledger
 *   test   a SEPARATE test pad: draw → Guess → Use / Not what I drew / Neither
 *
 * Truth rules live in lib/doodle (ledger reducers + the gate reducer) and in
 * lib/trainer/engine; this file only renders them. No percentage, no
 * confidence meter, no "it knows": the verdict is shown as the group it
 * picked and the ONE memory card that won (k = 1).
 *
 * State: every fact goes through `onLedger(next)` (the store); the bench
 * derives everything it shows from the ledger it is given, so a reload, a
 * device switch or the teacher's PeekPanel all see the same truth.
 */
import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { rasterize } from "@/lib/trainer/raster";
import { classify, makeExample, type Example, type Verdict } from "@/lib/trainer/engine";
import { strokesToPixels, isBlank, inputHash } from "@/lib/trainer/strokes";
import { packPixels, unpackPixels } from "@/lib/trainer/pack64";
import { getPack } from "@/lib/trainer/packs";
import { GRID } from "@/lib/trainer/engine";
import type { DoodleConfig } from "@/data/projects/schema";
import { addCard, mintDataset, mintModel, recordTrial, retireCard, type Result } from "@/lib/doodle/ledger";
import { resolveDoodleWorld, roleForNewTrial, type DoodleWorld } from "@/lib/doodle/fold";
import { GATE_INITIAL, reduceGate, type GateState } from "@/lib/doodle/checkGate";
import type { DoodleCard, DoodleLedger, Judgment } from "@/lib/doodle/types";

export const LEARNER_TOOL_NAME = "My Picture Learner";

export type DoodleBenchProps = {
  config: DoodleConfig;
  ledger: DoodleLedger;
  onLedger: (next: DoodleLedger) => void;
  taskId: string;
  onWin?: () => void;
  onAdvance?: () => void;
  goal?: string;
};

/* ── pixels for a card, wherever its bytes live ─────────────────────────── */
export function cardPixels(card: DoodleCard): Float32Array | null {
  if (card.b64) return unpackPixels(card.b64);
  if (card.pack) {
    const pc = getPack(card.pack.id)?.cards.find((c) => c.id === card.pack!.cardId);
    if (pc) return rasterize(pc.doodle);
  }
  return null;
}

/** The engine's example set for the world's current model (k=1 memories). */
export function modelExamples(world: DoodleWorld): Example[] {
  const ds = world.currentDataset;
  if (!ds) return [];
  const out: Example[] = [];
  for (const id of ds.cardIds) {
    const card = world.cards.get(id);
    const px = card ? cardPixels(card) : null;
    if (px) out.push(makeExample(id, ds.labels[id], px, card!.source === "prepared" ? "pack" : "draw"));
  }
  return out;
}

/* ── a 32×32 card, drawn crisp ─────────────────────────────────────────── */
function PixelThumb({ pixels, size = 56, ring, title }: { pixels: Float32Array | null; size?: number; ring?: string; title?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !pixels) return;
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(GRID, GRID);
    for (let i = 0; i < GRID * GRID; i++) {
      const v = Math.round(255 - Math.min(1, pixels[i]) * 210);
      img.data[i * 4] = v; img.data[i * 4 + 1] = v - 6; img.data[i * 4 + 2] = v + 6; img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [pixels]);
  return <canvas ref={ref} width={GRID} height={GRID} title={title} aria-label={title} style={{ width: size, height: size, imageRendering: "pixelated", borderRadius: 10, border: `3px solid ${ring ?? "#e6dff5"}`, background: "#fff" }} />;
}

/* ── shared chrome ─────────────────────────────────────────────────────── */
const BIG: CSSProperties = { alignSelf: "flex-start", minHeight: 48, padding: "0 18px", borderRadius: 999, fontWeight: 900, fontSize: 16, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
const OFF: CSSProperties = { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" };
const CARD: CSSProperties = { background: "#fff", borderRadius: 16, border: "2px solid #e9e2f7", padding: 12 };

function Pill({ children, tone = "#6d28d9", bg = "#f3ecff" }: { children: React.ReactNode; tone?: string; bg?: string }) {
  return <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 999, fontWeight: 800, fontSize: 12.5, color: tone, background: bg }}>{children}</span>;
}

function useApply(ledger: DoodleLedger, onLedger: (l: DoodleLedger) => void, setNote: (s: string | null) => void) {
  return <T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> | null => {
    if (!r.ok) { setNote(refusal(r.reason)); return null; }
    if (r.ledger !== ledger) onLedger(r.ledger);
    return r as Extract<Result<T>, { ok: true }>;
  };
}
function refusal(reason: string): string {
  if (reason === "training_full") return "The tray is full. Take one out first.";
  if (reason === "test_cards_full") return "The test pad is full for today.";
  if (reason === "card_was_trained") return "This card already taught the learner. It stays.";
  return "That did not save. Try again.";
}

/* ══════════════════════════════════════════════════════════════════════ */
export function DoodleBench({ config, ledger, onLedger, taskId, onWin, onAdvance, goal }: DoodleBenchProps) {
  const [note, setNote] = useState<string | null>(null);
  const apply = useApply(ledger, onLedger, setNote);
  const world = useMemo(() => resolveDoodleWorld({ [ledger.lessonId]: ledger }, [ledger.lessonId]), [ledger]);
  const [a, b] = config.classes;
  const classOrder = useMemo(() => [a.id, b.id], [a.id, b.id]);
  const classOf = (id: string | null | undefined) => (id === a.id ? a : id === b.id ? b : null);
  // state, not a ref: the "Next →" door must render when the win lands
  const [won, setWon] = useState(false);
  const win = (ok: boolean) => { if (ok && !won) { setWon(true); onWin?.(); } };

  const header = (
    <div className="flex items-center gap-3 flex-wrap" style={{ marginBottom: 10 }}>
      <div style={{ fontWeight: 900, fontSize: 18, color: "#2e1065" }}>🧠 {LEARNER_TOOL_NAME}</div>
      {config.mode === "demo" ? <Pill tone="#9a3412" bg="#ffedd5">{config.seedTitle ?? "Teacher's example"}</Pill>
        : world.currentModel ? <Pill tone="#065f46" bg="#d1fae5">Taught with {world.currentDataset?.cardIds.length ?? 0} drawings</Pill>
        : <Pill tone="#6b7280" bg="#f3f4f6">Not taught yet</Pill>}
      {goal && <span style={{ fontSize: 13.5, fontWeight: 700, color: "#5b5372" }}>🎯 {goal}</span>}
    </div>
  );

  const noteRow = note ? <div role="status" style={{ marginTop: 8, fontWeight: 800, fontSize: 14, color: "#9a3412" }}>{note}</div> : null;

  return (
    <div className="w-full h-full" style={{ overflow: "auto", padding: 12, background: "#f7f3ff", fontFamily: "inherit" }}>
      {header}
      {config.mode === "learn" && <LearnMode {...{ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }} />}
      {config.mode === "test" && <TestMode {...{ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }} />}
      {config.mode === "demo" && <DemoMode {...{ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }} />}
      {noteRow}
      {won && onAdvance && (
        <div style={{ marginTop: 12 }}><button type="button" style={BIG} onClick={onAdvance}>Next →</button></div>
      )}
    </div>
  );
}

type ModeProps = {
  config: DoodleConfig; ledger: DoodleLedger; world: DoodleWorld;
  apply: ReturnType<typeof useApply>;
  a: DoodleConfig["classes"][number]; b: DoodleConfig["classes"][number];
  classOrder: string[]; classOf: (id: string | null | undefined) => DoodleConfig["classes"][number] | null;
  win: (ok: boolean) => void; setNote: (s: string | null) => void; taskId: string;
};

/* ── LEARN: draw → pick the group → save; Teach ─────────────────────────── */
function LearnMode({ config, ledger, world, apply, a, b, classOrder, win, setNote }: ModeProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [teaching, setTeaching] = useState(false);
  const min = config.minPerClass ?? 4;
  const canTeach = config.teach !== false;
  const active = ledger.cards.filter((c) => c.drawnAs === "train" && c.source === "child" && !c.retiredAt);
  const byClass = (id: string) => active.filter((c) => c.intendedClassId === id);
  const ready = byClass(a.id).length >= min && byClass(b.id).length >= min;
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  // taught on the CURRENT tray? (a dataset version whose cards = the active set)
  const taughtCurrent = !!world.currentDataset && sameSet(world.currentDataset.cardIds, active.map((c) => c.id)) && world.currentModel?.source === "child";

  useEffect(() => {
    const drawn = byClass(a.id).length >= min && byClass(b.id).length >= min;
    win(canTeach ? drawn && taughtCurrent : drawn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.length, taughtCurrent]);

  const save = (classId: string) => {
    if (blank) { setNote("Add a drawing first."); return; }
    const r = apply(addCard(ledger, { source: "child", drawnAs: "train", intendedClassId: classId, b64: packPixels(pixels) }));
    if (r) { setStrokes([]); setNote(null); }
  };
  const teach = () => {
    if (!ready) return;
    setTeaching(true);
    const labels: Record<string, string> = {};
    for (const c of active) labels[c.id] = c.intendedClassId!;
    const d = apply(mintDataset(ledger, { cardIds: active.map((c) => c.id), labels, classOrder, reason: world.currentDataset ? "add-examples" : "first-teach", basedOn: world.currentDataset?.id ?? null }));
    if (d) {
      const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "child" });
      if (m.ok) apply(m as Result<{ id: string; reused: boolean }>);
    }
    window.setTimeout(() => setTeaching(false), 900);
  };

  const tray = (cls: DoodleConfig["classes"][number]) => {
    const cards = byClass(cls.id);
    return (
      <div style={{ ...CARD, flex: 1, minWidth: 200 }}>
        <div className="flex items-center justify-between" style={{ marginBottom: 8 }}>
          <div style={{ fontWeight: 900, fontSize: 15, color: "#2e1065" }}>{cls.emoji} {cls.label} tray</div>
          <Pill>{cards.length} of {min}</Pill>
        </div>
        <div className="flex flex-wrap gap-2" style={{ minHeight: 62 }}>
          {cards.map((c) => (
            <div key={c.id} style={{ position: "relative" }}>
              <PixelThumb pixels={cardPixels(c)} title={`${cls.label} you drew`} ring={world.everTrained.has(c.id) ? "#a7f3d0" : undefined} />
              {!world.everTrained.has(c.id) && (
                <button type="button" aria-label={`Take this ${cls.label} out`} onClick={() => apply(retireCard(ledger, c.id))}
                  style={{ position: "absolute", top: -6, right: -6, width: 22, height: 22, borderRadius: 999, border: "none", background: "#fff", color: "#7c3aed", fontWeight: 900, boxShadow: "0 1px 3px rgba(0,0,0,.25)", cursor: "pointer", fontSize: 12 }}>✕</button>
              )}
            </div>
          ))}
          {Array.from({ length: Math.max(0, min - cards.length) }).map((_, i) => (
            <div key={`slot-${i}`} aria-hidden style={{ width: 56, height: 56, borderRadius: 10, border: "3px dashed #e6dff5" }} />
          ))}
        </div>
      </div>
    );
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex gap-3 flex-wrap items-start">
        <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "flex-start", flexWrap: "wrap" }}>
          <DrawPad strokes={strokes} onChange={setStrokes} label="Draw a teaching example" size={190} testId="doodle-pad" />
          <div className="flex flex-col gap-2">
            <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>Draw one. Then pick its group.</div>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={() => save(a.id)}>Add to {a.emoji} {a.label}</button>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={() => save(b.id)}>Add to {b.emoji} {b.label}</button>
            <DrawPadControls strokes={strokes} onChange={setStrokes} />
          </div>
        </div>
      </div>
      <div className="flex gap-3 flex-wrap">{tray(a)}{tray(b)}</div>
      {canTeach && (
        <div style={{ ...CARD, display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
          <button type="button" data-testid="doodle-teach" style={{ ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857", ...(ready && !teaching ? {} : OFF) }} disabled={!ready || teaching} onClick={teach}>
            {teaching ? "Teaching…" : taughtCurrent ? "✅ Taught" : "⚡ Teach"}
          </button>
          <span style={{ fontWeight: 700, fontSize: 14, color: "#5b5372" }}>
            {taughtCurrent ? `Your picture learner knows ${active.length} drawings. Saving more? Press Teach again.`
              : ready ? "Your trays are ready. Press Teach." : `Teach wakes up at ${min} and ${min}.`}
          </span>
        </div>
      )}
      {!canTeach && <div style={{ fontWeight: 700, fontSize: 14, color: "#5b5372" }}>Saved is not taught yet. Teaching comes next.</div>}
    </div>
  );
}

/* ── TEST: a separate pad → Guess → human check ─────────────────────────── */
function TestMode({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [gate, setGate] = useState<GateState>({ ...GATE_INITIAL, listening: true });
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [relabel, setRelabel] = useState(false);
  const examples = useMemo(() => modelExamples(world), [world]);
  const model = world.currentModel;
  const need = config.tests ?? 1;
  const judged = model ? (world.trialsByModel.get(model.id) ?? []).filter((t) => t.taskId === taskId).length : 0;
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);

  useEffect(() => { win(judged >= need); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [judged]);

  if (!model || examples.length === 0) {
    return <div style={{ ...CARD, fontWeight: 800, color: "#5b5372" }}>Your picture learner is not taught yet. Go back and press Teach first.</div>;
  }

  const guess = () => {
    if (blank) { setNote("Add a drawing first."); return; }
    const v = classify(examples, classOrder, pixels, 1);
    if (!v) { setNote("The picture tool gave no result this time."); return; }
    setVerdict(v);
    setRelabel(false);
    setGate((g) => reduceGate(g, { type: "guessed", id: `${taskId}:${Date.now()}`, label: v.classId }).state);
    setNote(null);
  };
  const judge = (kind: "use" | "relabel" | "neither", label?: string) => {
    if (!verdict) return;
    const r = kind === "use" ? reduceGate(gate, { type: "confirm-use" }) : kind === "relabel" ? reduceGate(gate, { type: "confirm-relabel", label: label! }) : reduceGate(gate, { type: "neither" });
    if (!r.judgment) return;
    setGate(r.state);
    const judgment: Judgment = r.judgment.outcome;
    const intended = judgment === "matches" ? verdict.classId : judgment === "not-what-i-drew" ? label! : null;
    const c = apply(addCard(ledger, { source: "child", drawnAs: intended ? "test" : "outside", intendedClassId: intended, b64: packPixels(pixels) }));
    if (!c) return;
    const card = c.ledger.cards.find((x) => x.id === c.id)!;
    const role = roleForNewTrial(world, card, classOrder, inputHash(pixels));
    apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected: label ?? null, role, taskId }));
    setStrokes([]); setVerdict(null);
    setGate((g) => reduceGate(g, { type: "strokes-changed" }).state);
  };
  const nearest = verdict?.nearestId ? world.cards.get(verdict.nearestId) : undefined;
  const got = classOf(verdict?.classId);

  return (
    <div className="flex flex-col gap-3">
      <div style={{ ...CARD, display: "flex", gap: 14, alignItems: "flex-start", flexWrap: "wrap" }}>
        <div className="flex flex-col gap-2">
          <div style={{ fontWeight: 900, fontSize: 15, color: "#2e1065" }}>✏️ Test pad <Pill tone="#1d4ed8" bg="#dbeafe">not a teaching tray</Pill></div>
          <DrawPad strokes={strokes} onChange={(s) => { setStrokes(s); }} onStrokeStart={() => { setVerdict(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); }} label="Draw a test" size={190} testId="doodle-test-pad" />
          <DrawPadControls strokes={strokes} onChange={(s) => { setStrokes(s); setVerdict(null); setGate((g) => reduceGate(g, { type: "strokes-changed" }).state); }} />
        </div>
        <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
          {!verdict ? (
            <>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>Draw ONE new shape. Then ask for a guess.</div>
              <button type="button" data-testid="doodle-guess" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={guess}>🔍 Guess</button>
              <div style={{ fontSize: 13, fontWeight: 700, color: "#6b7280" }}>Tests so far: {judged} of {need}</div>
            </>
          ) : (
            <div className="flex flex-col gap-2" data-testid="doodle-verdict">
              <div style={{ fontWeight: 900, fontSize: 17, color: "#2e1065" }}>My guess: {got?.emoji} {got?.label}</div>
              <div className="flex items-center gap-2" style={{ fontSize: 13.5, fontWeight: 700, color: "#5b5372" }}>
                Closest memory: {nearest ? <PixelThumb pixels={cardPixels(nearest)} size={44} title="the memory card that won" /> : "?"}
              </div>
              <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>Does that match your drawing? A guess can be wrong.</div>
              {!relabel ? (
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={{ ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" }} onClick={() => judge("use")}>✅ Yes, it matches</button>
                  <button type="button" style={GHOST} onClick={() => setRelabel(true)}>✏️ Not what I drew</button>
                  <button type="button" style={GHOST} onClick={() => judge("neither")}>🚫 Neither group</button>
                </div>
              ) : (
                <div className="flex flex-wrap gap-2">
                  <span style={{ fontWeight: 800, alignSelf: "center" }}>I drew a…</span>
                  <button type="button" style={BIG} onClick={() => judge("relabel", a.id)}>{a.emoji} {a.label}</button>
                  <button type="button" style={BIG} onClick={() => judge("relabel", b.id)}>{b.emoji} {b.label}</button>
                  <button type="button" style={GHOST} onClick={() => setRelabel(false)}>Back</button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <TrialStrip world={world} modelId={model.id} taskId={taskId} classOf={classOf} />
    </div>
  );
}

/* ── DEMO: the teacher's model, predict → guess → judge, one card at a time ─ */
function DemoMode({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const seed = getPack(config.seedPack!);
  const tray = getPack(config.tray!);
  const [predicted, setPredicted] = useState<string | null | undefined>(undefined); // undefined = not chosen yet
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const prepared = world.models.find((m) => m.source === "prepared");
  const done = prepared ? (world.trialsByModel.get(prepared.id) ?? []).filter((t) => t.taskId === taskId) : [];
  const idx = done.length;
  const card = tray?.cards[idx];

  // the prepared model exists in the ledger exactly once (idempotent)
  useEffect(() => {
    if (prepared || !seed) return;
    let l = ledger;
    const ids: string[] = []; const labels: Record<string, string> = {};
    for (const pc of seed.cards) {
      const r = addCard(l, { source: "prepared", drawnAs: "train", intendedClassId: pc.classId, pack: { id: seed.id, cardId: pc.id } });
      if (!r.ok) { setNote(refusal(r.reason)); return; }
      l = r.ledger; ids.push(r.id); labels[r.id] = pc.classId;
    }
    const d = mintDataset(l, { cardIds: ids, labels, classOrder, reason: "prepared", basedOn: null });
    if (!d.ok) { setNote(refusal(d.reason)); return; }
    const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "prepared" });
    if (m.ok) apply(m as Result<{ id: string; reused: boolean }>);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [prepared?.id, seed?.id]);

  useEffect(() => { win(!!tray && idx >= tray.cards.length); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [idx]);

  const examples = useMemo(() => modelExamples(world), [world]);
  if (!seed || !tray) return <div style={CARD}>This step's packs are missing.</div>;
  if (!prepared) return <div style={CARD}>Setting up the teacher's example…</div>;

  const guess = () => {
    if (!card) return;
    const v = classify(examples, classOrder, rasterize(card.doodle), 1);
    if (!v) { setNote("No result this time."); return; }
    setVerdict(v);
  };
  const judge = (j: "matches" | "not-what-i-drew" | "unclear") => {
    if (!card || !verdict) return;
    const c = apply(addCard(ledger, { source: "prepared", drawnAs: "practice", intendedClassId: card.classId, pack: { id: tray.id, cardId: card.id } }));
    if (!c) return;
    apply(recordTrial(c.ledger, { modelId: prepared.id, cardId: c.id, predicted: predicted ?? null, returned: verdict.classId, judgment: j, corrected: j === "not-what-i-drew" ? card.classId : null, role: "practice", taskId }));
    setPredicted(undefined); setVerdict(null); setNote(null);
  };
  const got = classOf(verdict?.classId);
  const ambiguous = card?.tag === "ambiguous";

  return (
    <div className="flex flex-col gap-3">
      <div style={CARD}>
        <div style={{ fontWeight: 900, fontSize: 15, color: "#2e1065", marginBottom: 8 }}>👩‍🏫 {config.seedTitle ?? "Teacher's example"}: people made this before our class</div>
        <div className="flex gap-4 flex-wrap">
          {[a, b].map((cls) => (
            <div key={cls.id} className="flex items-center gap-2">
              <span style={{ fontWeight: 900 }}>{cls.emoji} {cls.label}</span>
              {seed.cards.filter((pc) => pc.classId === cls.id).map((pc) => <PixelThumb key={pc.id} pixels={rasterize(pc.doodle)} size={48} title={`teacher's ${cls.label}`} />)}
            </div>
          ))}
        </div>
      </div>
      {card ? (
        <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }} data-testid="doodle-demo-card">
          <div className="flex flex-col items-center gap-2">
            <div style={{ fontWeight: 900, fontSize: 15, color: "#2e1065" }}>New drawing {idx + 1} of {tray.cards.length}</div>
            <PixelThumb pixels={rasterize(card.doodle)} size={120} ring="#c4b5fd" title="a new drawing" />
          </div>
          <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
            {predicted === undefined ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>What will it say? Say it first.</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={BIG} onClick={() => setPredicted(a.id)}>{a.emoji} {a.label}</button>
                  <button type="button" style={BIG} onClick={() => setPredicted(b.id)}>{b.emoji} {b.label}</button>
                  <button type="button" style={GHOST} onClick={() => setPredicted(null)}>🤷 Not sure</button>
                </div>
              </>
            ) : !verdict ? (
              <>
                <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>You said: {predicted ? `${classOf(predicted)?.emoji} ${classOf(predicted)?.label}` : "not sure"}. Now ask the tool.</div>
                <button type="button" data-testid="doodle-guess" style={BIG} onClick={guess}>🔍 Guess</button>
              </>
            ) : (
              <>
                <div style={{ fontWeight: 900, fontSize: 17, color: "#2e1065" }}>It said: {got?.emoji} {got?.label}</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: "#5b5372" }}>{ambiguous ? "This one is tricky. Is it a circle? Is it a triangle? Not sure is allowed." : "Look at the drawing. Did the guess match?"}</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={{ ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" }} onClick={() => judge("matches")}>✅ It matched</button>
                  <button type="button" style={GHOST} onClick={() => judge("not-what-i-drew")}>❌ Did not match</button>
                  <button type="button" style={GHOST} onClick={() => judge("unclear")}>🤷 Not sure</button>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div style={{ ...CARD, fontWeight: 800, color: "#065f46" }}>You tried {tray.cards.length} new drawings. In these tries it matched {done.filter((t) => t.judgment === "matches").length}. People still need to check.</div>
      )}
      <TrialStrip world={world} modelId={prepared.id} taskId={taskId} classOf={classOf} />
    </div>
  );
}

/* ── the truthful record: what happened in THESE tries ─────────────────── */
function TrialStrip({ world, modelId, taskId, classOf }: { world: DoodleWorld; modelId: string; taskId: string; classOf: ModeProps["classOf"] }) {
  const trials = (world.trialsByModel.get(modelId) ?? []).filter((t) => t.taskId === taskId);
  if (trials.length === 0) return null;
  const word = (j: Judgment) => j === "matches" ? "✅ matched" : j === "not-what-i-drew" ? "❌ did not match" : j === "neither" ? "🚫 neither" : j === "unclear" ? "🤷 not sure" : "⚠️ no result";
  return (
    <div style={CARD} data-testid="doodle-trials">
      <div style={{ fontWeight: 900, fontSize: 14, color: "#2e1065", marginBottom: 6 }}>📓 What happened in these tries</div>
      <div className="flex flex-wrap gap-3">
        {trials.map((t) => {
          const card = t.cardId ? world.cards.get(t.cardId) : undefined;
          const got = classOf(t.returned);
          return (
            <div key={t.id} className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 700, color: "#5b5372" }}>
              <PixelThumb pixels={card ? cardPixels(card) : null} size={40} />
              <span>guess {got?.emoji ?? "?"} · {word(t.judgment)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function sameSet(a: string[], b: string[]) { if (a.length !== b.length) return false; const s = new Set(a); return b.every((x) => s.has(x)); }
