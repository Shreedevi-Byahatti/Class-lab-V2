/**
 * Shared pieces of the doodle bench (chrome, thumbs, card pixels, the trial
 * strip) so the mode components can live in more than one file without a
 * circular import. Nothing here holds state.
 */
import { useEffect, useRef, type CSSProperties } from "react";
import { rasterize } from "@/lib/trainer/raster";
import { makeExample, GRID, type Example } from "@/lib/trainer/engine";
import { unpackPixels } from "@/lib/trainer/pack64";
import { getPack } from "@/lib/trainer/packs";
import type { DoodleConfig } from "@/data/projects/schema";
import type { Result } from "@/lib/doodle/ledger";
import type { DoodleWorld } from "@/lib/doodle/fold";
import type { DoodleCard, DoodleLedger, Judgment } from "@/lib/doodle/types";
import { useStore } from "@/store";

export type DoodleClass = DoodleConfig["classes"][number];

/** Hand a board's plain-English summary to the teacher panel (store.noteBoard).
 *  Fire-and-forget: a missing id or any error is swallowed, never shown to the child. */
export function noteDoodleBoard(projectId: string | undefined, taskId: string | undefined, lines: string[]): void {
  try {
    if (projectId && taskId && lines.length) useStore.getState().noteBoard(projectId, taskId, lines);
  } catch { /* the teacher note is best effort */ }
}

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
export function PixelThumb({ pixels, size = 56, ring, title }: { pixels: Float32Array | null; size?: number; ring?: string; title?: string }) {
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

/* ── chrome ─────────────────────────────────────────────────────────────── */
export const BIG: CSSProperties = { alignSelf: "flex-start", minHeight: 48, padding: "0 18px", borderRadius: 999, fontWeight: 900, fontSize: 16, border: "none", cursor: "pointer", color: "#fff", background: "#7c3aed", boxShadow: "0 3px 0 #5b21b6" };
export const GREEN: CSSProperties = { ...BIG, background: "#059669", boxShadow: "0 3px 0 #047857" };
export const GHOST: CSSProperties = { ...BIG, color: "#4c1d95", background: "#f3ecff", boxShadow: "0 3px 0 #ddd0f5" };
export const OFF: CSSProperties = { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" };
export const CARD: CSSProperties = { background: "#fff", borderRadius: 16, border: "2px solid #e9e2f7", padding: 12 };
export const INK = "#2e1065";
export const MUTED = "#5b5372";

export function Pill({ children, tone = "#6d28d9", bg = "#f3ecff" }: { children: React.ReactNode; tone?: string; bg?: string }) {
  return <span style={{ display: "inline-block", padding: "4px 10px", borderRadius: 999, fontWeight: 800, fontSize: 12.5, color: tone, background: bg }}>{children}</span>;
}

export function refusal(reason: string): string {
  if (reason === "training_full") return "The tray is full. Take one out first.";
  if (reason === "test_cards_full") return "The test pad is full for today.";
  if (reason === "card_was_trained") return "This card already taught your AI. It stays.";
  if (reason === "tricky_full") return "Your Tricky List is full. Take one off first.";
  if (reason === "tricky_already_decided") return "You already decided about this one.";
  return "That did not save. Try again.";
}

/** Apply a reducer result: refusal → note, success → onLedger. */
export function makeApply(ledger: DoodleLedger, onLedger: (l: DoodleLedger) => void, setNote: (s: string | null) => void) {
  return <T extends object>(r: Result<T>): Extract<Result<T>, { ok: true }> | null => {
    if (!r.ok) { setNote(refusal(r.reason)); return null; }
    if (r.ledger !== ledger) onLedger(r.ledger);
    return r as Extract<Result<T>, { ok: true }>;
  };
}
export type Apply = ReturnType<typeof makeApply>;

export type ModeProps = {
  config: DoodleConfig; ledger: DoodleLedger; world: DoodleWorld;
  apply: Apply;
  a: DoodleClass; b: DoodleClass;
  classOrder: string[]; classOf: (id: string | null | undefined) => DoodleClass | null;
  win: (ok: boolean) => void; setNote: (s: string | null) => void; taskId: string;
};

export const judgmentWord = (j: Judgment) => j === "matches" ? "✅ matched" : j === "not-what-i-drew" ? "❌ did not match" : j === "neither" ? "🚫 neither" : j === "unclear" ? "🤷 not sure" : "⚠️ no result";

/* ── the truthful record: what happened in THESE tries ─────────────────── */
export function TrialStrip({ world, modelId, taskId, classOf, title = "📓 What happened in these tries", slots, compact = false }: { world: DoodleWorld; modelId: string; taskId?: string; classOf: ModeProps["classOf"]; title?: string; slots?: number; compact?: boolean }) {
  const trials = (world.trialsByModel.get(modelId) ?? []).filter((t) => !taskId || t.taskId === taskId);
  // `slots` = how many tries this step asks for. With it the strip is on screen
  // from the FIRST moment, showing the shape of the work as empty places that
  // fill in — the child can see "four fair tries" instead of reading it in a
  // line of grey text under the button, and the bench is not two-thirds empty
  // before they start. Without it the strip stays a pure record and hides when
  // there is nothing to record.
  const empty = Math.max(0, (slots ?? 0) - trials.length);
  if (trials.length === 0 && empty === 0) return null;
  return (
    <div style={CARD} data-testid="doodle-trials">
      <div className="flex items-center gap-2" style={{ marginBottom: 8 }}>
        <div style={{ fontWeight: 900, fontSize: 14, color: INK }}>{title}</div>
        {slots ? <Pill tone="#1d4ed8" bg="#dbeafe">{trials.length} of {slots} done</Pill> : null}
      </div>
      <div className="flex flex-wrap" style={{ gap: 10 }}>
        {trials.map((t) => {
          const card = t.cardId ? world.cards.get(t.cardId) : undefined;
          const got = classOf(t.returned);
          return (
            <div key={t.id} className="flex items-center gap-2" style={{ fontSize: 13, fontWeight: 700, color: MUTED, background: "#faf7ff", border: "2px solid #ece5fb", borderRadius: 12, padding: "6px 10px" }}>
              <PixelThumb pixels={card ? cardPixels(card) : null} size={40} />
              {/* a prediction stays next to the answer for good (undefined = not asked) */}
              <span>{!compact && t.predicted !== undefined ? `You said ${t.predicted === "fooled" ? "👍" : t.predicted === "not-fooled" ? "👎" : t.predicted ? classOf(t.predicted)?.emoji ?? "?" : "🤷"} · ` : ""}It said {got?.emoji ?? "?"} · {judgmentWord(t.judgment)}{t.role === "tried-before" ? " · tried before" : ""}</span>
            </div>
          );
        })}
        {Array.from({ length: empty }, (_, i) => (
          <div key={`slot-${i}`} className="flex items-center gap-2" aria-label={`try ${trials.length + i + 1}, not done yet`}
            style={{ fontSize: 13, fontWeight: 700, color: "#9b93b4", border: "2px dashed #d8cff0", borderRadius: 12, padding: "6px 10px" }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, border: "2px dashed #d8cff0", display: "grid", placeItems: "center", fontSize: 17 }} aria-hidden>✏️</div>
            <span>try {trials.length + i + 1}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

/** What the learner actually remembers, shown as the two groups and their
 *  counts. Before the first guess the test bench had nothing but a button on
 *  that side of the card; this is the honest answer to "where does the guess
 *  come from" and it is the same move the Grades 3-5 Lab makes with its
 *  "may study these" panel. */
export function MemoryNote({ world, a, b }: { world: DoodleWorld; a: DoodleClass; b: DoodleClass }) {
  const ds = world.currentDataset;
  if (!ds) return null;
  const count = (id: string) => ds.cardIds.filter((c) => ds.labels[c] === id).length;
  return (
    <div className="flex items-center flex-wrap gap-2" style={{ fontSize: 13, fontWeight: 700, color: MUTED }}>
      <span>It can only answer with what it remembers:</span>
      <Pill tone="#3730a3" bg="#eef2ff">{a.emoji} {a.label} · {count(a.id)}</Pill>
      <Pill tone="#3730a3" bg="#eef2ff">{b.emoji} {b.label} · {count(b.id)}</Pill>
    </div>
  );
}

/* ── the child's trays ──────────────────────────────────────────────────── */
/** Packs whose cards a child may put in THEIR OWN trays (Lesson 5's
 *  upside-down triangles from Concy). Every other prepared card is Concy's AI's,
 *  never the child's. */
/** The child's trays live in lib/doodle/trays (a Lesson 6 check is a dataset). */
export { KIND_PACKS, trayCards } from "@/lib/doodle/trays";

/* ── whose AI is on the bench ──────────────────────────────────────────── */
/** One name per thing (redesign Part A): Lesson 1 plays with Concy's
 *  ready-made AI, every later board with the child's own. Read from the
 *  record, never from the lesson number. */
export function benchOwner(world: DoodleWorld, mode: string): "concy" | "mine" {
  // Lesson 6's sneaky board is Concy's practice AI, in memory
  if (mode === "demo" || mode === "sneaky") return "concy";
  if (mode === "check" || mode === "star") return "mine";
  // drawing and teaching are always the child's own AI, even before its first
  // Teach, when the newest model on record is still Concy's from Lesson 1
  if (mode === "learn") return "mine";
  return world.currentModel?.source === "prepared" ? "concy" : "mine";
}
export const aiNameFor = (owner: "concy" | "mine") => (owner === "concy" ? "Concy's AI" : "Your AI");

/* ── predict, then see it side by side ──────────────────────────────────── */

/** "What will your AI say?" before Guess. 🤷 Not sure is a real answer
 *  (stored as null); a prediction is never marked right or wrong. */
export function PredictRow({ a, b, onPick, question = "What will your AI say?" }: { a: DoodleClass; b: DoodleClass; onPick: (id: string | null) => void; question?: string }) {
  return (
    <div className="flex flex-col gap-2" data-testid="doodle-predict">
      <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>{question}</div>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-testid={`doodle-predict-${a.id}`} style={{ ...GHOST, minHeight: 44, fontSize: 15 }} onClick={() => onPick(a.id)}>{a.emoji} {a.label}</button>
        <button type="button" data-testid={`doodle-predict-${b.id}`} style={{ ...GHOST, minHeight: 44, fontSize: 15 }} onClick={() => onPick(b.id)}>{b.emoji} {b.label}</button>
        <button type="button" data-testid="doodle-predict-unsure" style={{ ...GHOST, minHeight: 44, fontSize: 15 }} onClick={() => onPick(null)}>🤷 Not sure</button>
      </div>
    </div>
  );
}

/** Two tiles: what the child said, what the AI said. `returned` undefined =
 *  not asked yet (the right tile waits). */
export function YouSaidItSaid({ predicted, returned, classOf, aiName = "Your AI" }: { predicted: string | null; returned?: string | null; classOf: ModeProps["classOf"]; aiName?: string }) {
  const tile = (title: string, id: string | null | undefined, waiting: string) => {
    const c = classOf(id);
    return (
      <div style={{ flex: 1, minWidth: 110, background: "#faf7ff", border: "2px solid #ece5fb", borderRadius: 14, padding: "8px 12px" }}>
        <div style={{ fontSize: 13, fontWeight: 800, color: MUTED }}>{title}</div>
        <div style={{ fontSize: 20, fontWeight: 900, color: INK }}>{id === undefined ? waiting : c ? `${c.emoji} ${c.label}` : "🤷 Not sure"}</div>
      </div>
    );
  };
  return (
    <div className="flex gap-2 flex-wrap" data-testid="doodle-you-said">
      {tile("You said", predicted, "")}
      {tile(`${aiName} says`, returned, "…")}
    </div>
  );
}

/** Concy, on screen (voice is off platform-wide): a round badge and a bubble. */
export function ConcySays({ text, pose = "neutral", testId }: { text: string; pose?: "neutral" | "wave"; testId?: string }) {
  return (
    <div className="flex items-center gap-2" data-testid={testId}>
      <img src={`/tiny/doodle/${pose === "wave" ? "concy-wave" : "concy"}.webp`} alt="Concy" width={52} height={52}
        style={{ width: 52, height: 52, borderRadius: 999, border: "3px solid #fed7aa", flex: "none", objectFit: "cover" }} />
      <div style={{ position: "relative", background: "#fff7ed", border: "2px solid #fed7aa", borderRadius: 14, padding: "8px 12px", fontWeight: 900, fontSize: 15, color: "#7c2d12" }}>{text}</div>
    </div>
  );
}

export function sameSet(a: string[], b: string[]) { if (a.length !== b.length) return false; const s = new Set(a); return b.every((x) => s.has(x)); }
