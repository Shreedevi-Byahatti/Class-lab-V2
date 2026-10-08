/**
 * Teach the Machine (Grades 1–2), redesign pieces that read the child's record
 * (docs/ai-studio/g1-2/teach-the-machine-redesign.md):
 *
 *   doodle-tricky-tour-concy  L1 · Concy opens the Tricky List; tap each entry
 *   doodle-tricky-tour        L2+ · the same, for the child's own AI
 *   doodle-what-happened      L3 · three sentences built from the child's OWN
 *                             row of tries; tap the true one
 *
 * The list shown is the child's real one (lib/doodle/fold.ts); Concy's sample
 * entry appears only when their tries never fooled the AI, and says so.
 */
import { useEffect, useState, type ComponentType, type CSSProperties } from "react";
import { useDoodleWorld } from "./DoodleRecordDiagrams";
import { rowSentences } from "@/lib/doodle/benchChecks";
import { rasterize } from "@/lib/trainer/raster";
import { TRICKY_SAMPLE } from "@/lib/doodle/trickySample";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";

type Props = { onDone: () => void; projectId?: string };
const INK = "#2e1065";
const MUTED = "#5b5372";
const CARD: CSSProperties = { background: "#fff", borderRadius: 16, border: "2px solid #e9e2f7", padding: 12 };
const SHAPE: Record<string, string> = { circle: "⭕ Circle", triangle: "🔺 Triangle" };
const STATUS: Record<string, string> = { tricky: "🤔 Still tricky", fixed: "✅ Fixed", outside: "🚫 Not one of its shapes" };

/* ── the Tricky List tour ──────────────────────────────────────────────── */
type TourEntry = { id: string; pixels: Float32Array | null; said: string | null; status: string; sample?: true };

// Shown only when the child's tries never fooled the AI. It REALLY fools
// Concy's ready-made AI (lib/doodle/trickySample.test.ts proves it against the
// actual pack). Labelled as Concy's, never as theirs.
const SAMPLE: TourEntry = {
  id: "sample", sample: true, said: TRICKY_SAMPLE.said, status: "tricky",
  pixels: rasterize(TRICKY_SAMPLE.doodle),
};

function TrickyTour({ onDone, projectId, owner }: Props & { owner: "concy" | "mine" }) {
  const world = useDoodleWorld(projectId);
  const real: TourEntry[] = world.tricky.filter((e) => e.owner === owner).map((e) => {
    const card = world.cards.get(e.cardId);
    return { id: e.id, pixels: card ? cardPixels(card) : null, said: e.said, status: e.status };
  });
  const entries = real.length ? real : [SAMPLE];
  const [opened, setOpened] = useState<Set<string>>(new Set());
  const [open, setOpen] = useState<string | null>(null);
  const all = entries.every((e) => opened.has(e.id));
  useEffect(() => { if (all) onDone(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [all]);
  const shown = entries.find((e) => e.id === open);
  const title = owner === "concy" ? "Concy's Tricky List" : "My Tricky List";
  return (
    <div className="h-full w-full flex flex-col gap-3 p-3" style={{ overflow: "auto" }} data-testid="doodle-tricky-tour">
      <div style={{ fontWeight: 900, fontSize: 20, color: INK }}>🤔 {title}: things that fool {owner === "concy" ? "Concy's" : "my"} AI</div>
      {!real.length && <div style={{ fontWeight: 800, color: MUTED }}>Your tries did not fool it! Here is one that did, before.</div>}
      <div className="flex flex-wrap gap-3">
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
            <div style={{ fontWeight: 900, fontSize: 18, color: INK }}>It said: {shown.said ? SHAPE[shown.said] ?? shown.said : "nothing"}</div>
            <div style={{ fontWeight: 800, fontSize: 15, color: "#9a3412" }}>{STATUS[shown.status] ?? shown.status}</div>
          </div>
        </div>
      )}
      {all && <div role="status" style={{ fontWeight: 900, color: "#065f46" }}>You saw every one. We will fix them later!</div>}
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

export const DOODLE_INTERACTIONS_E: Record<string, ComponentType<Props>> = {
  "doodle-what-happened": WhatHappened,
  "doodle-tricky-tour-concy": (p: Props) => <TrickyTour {...p} owner="concy" />,
  "doodle-tricky-tour": (p: Props) => <TrickyTour {...p} owner="mine" />,
};
