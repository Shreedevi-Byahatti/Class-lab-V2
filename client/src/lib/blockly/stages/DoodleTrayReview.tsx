import {PlayPrompt} from "./DoodlePlay";
/**
 * "Look at your trays" (redesign Lesson 2 step 4): the child's REAL teaching
 * cards, big, before they teach. The audit's L2-01: this step used to show a
 * made-up tray, so a child who filed a scribble as a triangle never saw it.
 *
 *   tap a card → Move it to the other tray, or Take it out (with Undo)
 *   each tray  → ✅ All right
 *
 * Passes when both trays are confirmed AS THEY ARE NOW and still hold enough
 * cards. A confirmation is of the exact cards in the tray, so changing a tray
 * after confirming it asks for a fresh look. A tray that falls short gets a
 * pad to draw one more, right here (no "go back").
 *
 * Cards are never edited (lib/doodle/types: intent at creation). A move is a
 * retire plus a new card with the same picture and the other name; all of it
 * happens before Teach, so no taught card is touched.
 */
import { useEffect, useMemo, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { addCard, retireCard } from "@/lib/doodle/ledger";
import type { DoodleCard } from "@/lib/doodle/types";
import { BIG, CARD, ConcySays, GHOST, GREEN, INK, MUTED, OFF, PixelThumb, cardPixels, trayCards, type ModeProps } from "./DoodleBenchKit";

type Undo = { kind: "move" | "out"; original: DoodleCard; copyId?: string };

export function TrayReview({ config, ledger, world, apply, a, b, win, setNote }: ModeProps) {
  const min = config.minPerClass ?? 4;
  const active = trayCards(world);
  const byClass = (id: string) => active.filter((c) => c.intendedClassId === id);
  const sig = (id: string) => byClass(id).map((c) => c.id).sort().join(",");
  const [confirmed, setConfirmed] = useState<Record<string, string>>({});
  const isOk = (id: string) => confirmed[id] === sig(id) && byClass(id).length >= min;
  const [sel, setSel] = useState<string | null>(null);
  const [undo, setUndo] = useState<Undo | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const classOf = (id: string | null) => (id === a.id ? a : b);
  const other = (id: string | null) => (id === a.id ? b : a);
  const both = isOk(a.id) && isOk(b.id);

  useEffect(() => { win(both); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [both]);

  const selected = sel ? active.find((c) => c.id === sel) : undefined;
  const copyOf = (card: DoodleCard, classId: string, l = ledger) =>
    // same picture, same maker: a moved card of Concy's stays Concy's
    apply(addCard(l, { source: card.source === "prepared" ? "prepared" : "child", drawnAs: "train", intendedClassId: classId, ...(card.b64 ? { b64: card.b64 } : { pack: card.pack! }) }));

  const move = (card: DoodleCard) => {
    const r = apply(retireCard(ledger, card.id));
    if (!r) return;
    const c = copyOf(card, other(card.intendedClassId).id, r.ledger);
    setUndo({ kind: "move", original: card, copyId: c?.id }); setSel(null); setNote(null);
  };
  const takeOut = (card: DoodleCard) => {
    if (apply(retireCard(ledger, card.id))) { setUndo({ kind: "out", original: card }); setSel(null); setNote(null); }
  };
  const doUndo = () => {
    if (!undo) return;
    let base = ledger;
    if (undo.kind === "move" && undo.copyId) { const r = apply(retireCard(ledger, undo.copyId)); if (!r) return; base = r.ledger; }
    copyOf(undo.original, undo.original.intendedClassId!, base);
    setUndo(null);
  };
  const short = [a, b].find((c) => byClass(c.id).length < min);
  const addOne = () => {
    if (!short || blank) return;
    if (apply(addCard(ledger, { source: "child", drawnAs: "train", intendedClassId: short.id, b64: packPixels(pixels) }))) setStrokes([]);
  };

  const tray = (cls: typeof a) => {
    const cards = byClass(cls.id);
    const ok = isOk(cls.id);
    return (
      <div data-testid={`doodle-review-${cls.id}`} className="flex flex-col gap-2"
        style={{ flex: 1, minWidth: 220, background: config.activityLayout ? "#fff" : "#f6e7c8", border: `3px solid ${ok ? "#34d399" : config.activityLayout ? "#e5def1" : "#dcc08e"}`, borderRadius: 16, padding: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 16, color: config.activityLayout ? "#514964" : "#5b3d12" }}>{cls.emoji} {cls.label} tray · {cards.length}</div>
        <div className="flex flex-wrap gap-3">
          {cards.map((c) => (
            <button type="button" key={c.id} data-testid="doodle-review-card" aria-label={`A card in the ${cls.label} tray`} onClick={() => setSel(sel === c.id ? null : c.id)}
              style={{ background: "none", border: "none", padding: 0, cursor: "pointer", borderRadius: 12, boxShadow: sel === c.id ? "0 0 0 4px #7c3aed" : "none" }}>
              <PixelThumb pixels={cardPixels(c)} size={config.activityLayout ? 84 : 64} />
            </button>
          ))}
          {Array.from({ length: Math.max(0, min - cards.length) }).map((_, i) => (
            <div key={`slot-${i}`} aria-hidden style={{ width: 64, height: 64, borderRadius: 10, border: "3px dashed #d9bf8f", background: "#fbf3e2" }} />
          ))}
        </div>
        <button type="button" data-testid={`doodle-review-ok-${cls.id}`} disabled={ok || cards.length < min}
          onClick={() => { setConfirmed((m) => ({ ...m, [cls.id]: sig(cls.id) })); setSel(null); }}
          style={{ ...(ok ? GHOST : GREEN), alignSelf: "flex-start", ...(cards.length < min ? OFF : {}) }}>
          {ok ? "✓ Checked" : "✅ All right"}
        </button>
      </div>
    );
  };

  return (
    <div className={config.activityLayout ? "play-stage reference-review" : "flex flex-col gap-3"}>
      {config.activityLayout ? <PlayPrompt done={Number(isOk(a.id))+Number(isOk(b.id))} total={2}>{both ? "Both trays checked" : "Check each picture and its name"}</PlayPrompt> : <ConcySays text={both ? "Both trays checked. Ready to teach!" : "Check each picture and its name."} pose={both ? "wave" : "neutral"} testId="doodle-review-concy" />}
      <div className="reference-review-trays flex gap-3 flex-wrap">{tray(a)}{tray(b)}</div>
      {selected && (
        <div data-testid="doodle-review-sheet" style={{ ...CARD, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", background: "#faf7ff" }}>
          <PixelThumb pixels={cardPixels(selected)} size={96} />
          <div className="flex flex-col gap-2">
            <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>This card is in the {classOf(selected.intendedClassId).emoji} {classOf(selected.intendedClassId).label} tray.</div>
            <div className="flex flex-wrap gap-2">
              <button type="button" style={BIG} onClick={() => move(selected)}>Move to {other(selected.intendedClassId).emoji} {other(selected.intendedClassId).label}</button>
              <button type="button" style={GHOST} onClick={() => takeOut(selected)}>🗑️ Take it out</button>
              <button type="button" style={GHOST} onClick={() => setSel(null)}>Keep it</button>
            </div>
          </div>
        </div>
      )}
      {undo && (
        <div className="flex items-center gap-3" style={{ fontWeight: 800, color: MUTED }}>
          <span>{undo.kind === "move" ? "Moved it." : "Took it out."}</span>
          <button type="button" data-testid="doodle-review-undo" style={{ ...GHOST, minHeight: 40 }} onClick={doUndo}>↩ Undo</button>
        </div>
      )}
      {short && (
        <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }} data-testid="doodle-review-draw">
          <DrawPad strokes={strokes} onChange={setStrokes} label={`Draw one more ${short.label}`} size={170} testId="doodle-review-pad" />
          <div className="flex flex-col gap-2">
            <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>The {short.emoji} {short.label} tray needs {min}. Draw one more.</div>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={addOne}>⬇ Put it in the {short.emoji} tray</button>
            <DrawPadControls strokes={strokes} onChange={setStrokes} />
          </div>
        </div>
      )}
    </div>
  );
}
