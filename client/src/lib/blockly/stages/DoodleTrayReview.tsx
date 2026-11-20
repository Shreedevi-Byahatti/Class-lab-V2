import {PlayPrompt} from "./DoodlePlay";
/**
 * "Check before you teach" (redesign Lesson 2 step 5): the child's REAL
 * teaching cards, big, before they teach. The audit's L2-01: this step used to
 * show a made-up tray, so a child who filed a scribble as a triangle never saw
 * it.
 *
 *   tap a card → say what shape it is (lib/doodle/trayCheck):
 *                its own tray's name keeps it, the other name moves it,
 *                "Not a clear shape" takes it out (all with Undo)
 *
 * QA F-02 (2026-11-04): a tray-level "All right" let a triangle in the Circle
 * tray pass, and the AI was taught the wrong name. Now every card is named by
 * the child, and a name that contradicts a clear shape is sent back to look
 * again, so that card cannot pass until it is moved or taken out. Passes when
 * every card now in both trays has been named and each tray still holds
 * enough. A tray that falls short gets a pad to draw one more, right here (no
 * "go back"); a drawing that clearly is the other shape is not put in.
 *
 * Saved, not remembered: each answer is a `trayChecks` event on the card's
 * id in the lesson ledger (append-only), and this board is a fold of them, so
 * a reload or a return shows the same named cards and keeps the first answer.
 * Undo is an event too: it reverses a move or take-out, the first answer
 * stays. Cards are never edited (lib/doodle/types: intent at creation): a move
 * is a retire plus a new card with the same picture and the other name, all
 * before Teach, so no taught card is touched. When both trays pass, the counts
 * are also saved as an audit row, which an older client keeps (the per-card
 * events it does not), and the teacher's board record is written from the
 * events.
 *
 * A step finished before this check existed (no events; the step is complete
 * or an audit row says so) is shown as checked earlier: its cards are not
 * turned back into unchecked ones, except a card whose clear shape
 * contradicts its tray and is not taught yet, which the child names now.
 */
import { useEffect, useMemo, useRef, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { addCard, recordTrayCheck, recordTrayReviewAudit, retireCard } from "@/lib/doodle/ledger";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { OUT, judgeTrayAnswer, trayCheckView, trayChecked } from "@/lib/doodle/trayCheck";
import { reviewSummary } from "@/lib/doodle/boardSummary";
import type { DoodleCard, DoodleLedger } from "@/lib/doodle/types";
import { useStore } from "@/store";
import { BIG, CARD, ConcySays, GHOST, INK, MUTED, OFF, PixelThumb, cardPixels, noteDoodleBoard, trayCards, type ModeProps } from "./DoodleBenchKit";

/** Was this step completed before (the store's record of the lesson)? */
const stepDone = (lessonId: string, taskId: string) => {
  try { return !!useStore.getState().projects[lessonId]?.completedTaskIds?.includes(taskId); } catch { return false; }
};

export function TrayReview({ config, ledger, world, apply, a, b, classOrder, win, setNote, taskId }: ModeProps) {
  const min = config.minPerClass ?? 4;
  const active = trayCards(world);
  const byClass = (id: string) => active.filter((c) => c.intendedClassId === id);
  const view = useMemo(() => trayCheckView(ledger.trayChecks ?? [], taskId, ledger.cards, active),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [ledger.trayChecks, ledger.cards, active.map((c) => c.id).join(",")]);
  const audit = (ledger.audits ?? []).filter((x) => x.taskId === taskId).sort((x, y) => y.at - x.at)[0];
  // decided once, on arrival: a check made before this version is not undone
  const earlier = useRef<boolean | null>(null);
  if (earlier.current === null) earlier.current = !view.started && (!!audit || stepDone(ledger.lessonId, taskId));
  const trained = (id: string) => ledger.datasetVersions.some((d) => d.cardIds.includes(id));
  // Checked earlier = every card, except one whose clear shape contradicts its
  // tray and that is not taught yet: that one the child names now (an older
  // client's save can put a moved card back, see lib/doodle/merge).
  const earlierChecked = useMemo(() => {
    if (!earlier.current) return {} as Record<string, boolean>;
    return Object.fromEntries(active.filter((c) => {
      const px = cardPixels(c); const looks = px ? shapeLooks(px) : null;
      return trained(c.id) || !looks || !classOrder.includes(looks) || looks === c.intendedClassId;
    }).map((c) => [c.id, true]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.map((c) => c.id).join(","), ledger.datasetVersions.length]);
  const checked = { ...earlierChecked, ...view.checked };
  const locked = (id: string) => !!earlier.current && !!earlierChecked[id];
  const isOk = (id: string) => trayChecked(byClass(id).map((c) => c.id), checked, min);
  const [sel, setSel] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [lookAgain, setLookAgain] = useState<string | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [padNote, setPadNote] = useState<string | null>(null);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const classOf = (id: string | null | undefined) => (id === a.id ? a : b);
  const other = (id: string | null | undefined) => (id === a.id ? b : a);
  const label = (id: string) => (id === OUT ? OUT : classOf(id).label);
  const both = isOk(a.id) && isOk(b.id);
  const numberOf = (id: string) => view.numberOf(id) ?? "";

  // the teacher's lines, from the saved events (ids, not display text)
  const lines = () => {
    const named = view.stories.filter((s) => s.picks.length);
    const out = reviewSummary({ cards: named.map((s) => ({ n: s.n, was: label(s.was), final: s.final ? label(s.final) : OUT, picks: s.picks.map(label) })) });
    for (const cls of [a, b]) { const k = view.stories.filter((s) => s.drawn && s.was === cls.id).length; if (k) out.push(`Drew ${k} more for the ${cls.label} tray`); }
    if (!both) out.push(`Not finished yet: ${active.filter((c) => checked[c.id]).length} of ${active.length} cards named`);
    return out;
  };
  useEffect(() => {
    win(both);
    if (earlier.current && !view.started) return;
    if (view.started) noteDoodleBoard(ledger.lessonId, taskId, lines());
    // the counts in the old-client shape, once per finished check
    const last = (ledger.trayChecks ?? []).filter((e) => e.taskId === taskId).reduce((m, e) => Math.max(m, e.at), 0);
    if (both && (!audit || audit.at < last)) {
      const moved = view.stories.filter((s) => s.picks.length && s.final && s.final !== OUT && s.final !== s.was).length;
      const out = view.stories.filter((s) => s.picks.length && s.final === OUT).length;
      apply(recordTrayReviewAudit(ledger, { taskId, checked: active.length, moved, out }));
    }
    /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [both, view]);

  const selected = sel ? active.find((c) => c.id === sel) : undefined;
  /** same picture, same maker: a moved card of Concy's stays Concy's */
  const copyInput = (card: DoodleCard, classId: string) =>
    ({ source: card.source === "prepared" ? "prepared" as const : "child" as const, drawnAs: "train" as const, intendedClassId: classId, ...(card.b64 ? { b64: card.b64 } : { pack: card.pack! }) });
  /** run reducers in order on one ledger and commit once */
  const commit = (steps: Array<(l: DoodleLedger) => ReturnType<typeof recordTrayCheck> | ReturnType<typeof retireCard>>) => {
    let l = ledger;
    for (const s of steps) { const r = s(l); if (!r.ok) { apply(r); return false; } l = r.ledger; }
    return !!apply({ ok: true, ledger: l });
  };

  const say = (card: DoodleCard, answer: string) => {
    const tray = card.intendedClassId!;
    const px = cardPixels(card);
    const askedOut = (ledger.trayChecks ?? []).some((e) => e.kind === "name" && e.taskId === taskId && e.cardId === card.id && e.answer === OUT && e.result === "look-again");
    const v = judgeTrayAnswer({ tray, answer, looks: px ? shapeLooks(px) : null, classIds: classOrder, outAskedBefore: askedOut });
    const n = numberOf(card.id);
    const event = { kind: "name" as const, taskId, cardId: card.id, tray, answer, result: v.kind };
    if (v.kind === "look-again") {
      if (!commit([(l) => recordTrayCheck(l, event)])) return;
      const seen = classOf(v.looks);
      setLookAgain(answer === OUT
        ? `This looks like a clear ${seen.emoji} ${seen.label.toLowerCase()}. Keep it? Tap ${seen.label}.`
        : v.looks === "triangle" ? "👀 Look again. Count its corners." : "👀 Look again. Is it round?");
      return;
    }
    let ok = false;
    if (v.kind === "keep") ok = commit([(l) => recordTrayCheck(l, event)]);
    if (v.kind === "move") {
      let copyId = "";
      ok = commit([
        (l) => retireCard(l, card.id),
        (l) => { const r = addCard(l, copyInput(card, v.to)); if (r.ok) copyId = r.id; return r; },
        (l) => recordTrayCheck(l, { ...event, copyId }),
      ]);
    }
    if (v.kind === "out") ok = commit([(l) => retireCard(l, card.id), (l) => recordTrayCheck(l, event)]);
    if (!ok) return;
    setLookAgain(null); setSel(null); setNote(null);
    setFlash(v.kind === "keep" ? `✅ Card ${n} is in the right tray.` : v.kind === "move" ? `↔️ Card ${n} moved to the ${classOf(v.to).emoji} ${classOf(v.to).label} tray.` : `🗑️ Card ${n} taken out.`);
  };

  const doUndo = () => {
    const u = view.undoable;
    if (!u) return;
    const original = ledger.cards.find((c) => c.id === u.cardId);
    if (!original) return;
    let restoredId = "";
    // the card comes back as it was, not named: the child names it again
    const ok = commit([
      ...(u.copyId ? [(l: DoodleLedger) => retireCard(l, u.copyId!)] : []),
      (l) => { const r = addCard(l, copyInput(original, u.tray)); if (r.ok) restoredId = r.id; return r; },
      (l) => recordTrayCheck(l, { kind: "undo", taskId, ofId: u.id, restoredId }),
    ]);
    if (ok) setFlash(null);
  };

  const short = [a, b].find((c) => byClass(c.id).length < min);
  const addOne = () => {
    if (!short || blank) return;
    const looks = shapeLooks(pixels);
    if (looks && looks !== short.id && classOrder.includes(looks)) { setPadNote(`That looks like a ${classOf(looks).emoji} ${classOf(looks).label.toLowerCase()}. Draw a ${short.emoji} ${short.label.toLowerCase()}.`); return; }
    let cardId = "";
    // drawn for this tray, and not the other shape: it counts as named
    const ok = commit([
      (l) => { const r = addCard(l, { source: "child", drawnAs: "train", intendedClassId: short.id, b64: packPixels(pixels) }); if (r.ok) cardId = r.id; return r; },
      (l) => recordTrayCheck(l, { kind: "drawn", taskId, cardId, tray: short.id }),
    ]);
    if (ok) { setStrokes([]); setPadNote(null); }
  };

  const tray = (cls: typeof a) => {
    const cards = byClass(cls.id);
    const ok = isOk(cls.id);
    const named = cards.filter((c) => checked[c.id]).length;
    return (
      <div data-testid={`doodle-review-${cls.id}`} className="flex flex-col gap-2"
        style={{ flex: 1, minWidth: 220, background: config.activityLayout ? "#fff" : "#f6e7c8", border: `3px solid ${ok ? "#34d399" : config.activityLayout ? "#e5def1" : "#dcc08e"}`, borderRadius: 16, padding: 12 }}>
        <div style={{ fontWeight: 900, fontSize: 16, color: config.activityLayout ? "#514964" : "#5b3d12" }}>
          {cls.emoji} {cls.label} tray · <span data-testid={`doodle-review-named-${cls.id}`} style={{ fontWeight: 800, color: ok ? "#047857" : MUTED }}>{ok ? `${cards.length} ✓ Checked` : `${named} of ${cards.length} named`}</span>
        </div>
        <div className="flex flex-wrap gap-3">
          {cards.map((c) => (
            <button type="button" key={c.id} data-testid="doodle-review-card" data-checked={checked[c.id] ? "1" : "0"} aria-label={`Card ${numberOf(c.id)} in the ${cls.label} tray${checked[c.id] ? ", named" : ""}`}
              disabled={locked(c.id)} onClick={() => { setSel(sel === c.id ? null : c.id); setLookAgain(null); setFlash(null); }}
              style={{ position: "relative", background: "none", border: "none", padding: 0, cursor: locked(c.id) ? "default" : "pointer", borderRadius: 12, boxShadow: sel === c.id ? "0 0 0 4px #7c3aed" : "none" }}>
              <PixelThumb pixels={cardPixels(c)} size={config.activityLayout ? 84 : 64} />
              {checked[c.id] && <span aria-hidden style={{ position: "absolute", top: -8, right: -8, fontSize: 16 }}>✅</span>}
            </button>
          ))}
          {Array.from({ length: Math.max(0, min - cards.length) }).map((_, i) => (
            <div key={`slot-${i}`} aria-hidden style={{ width: 64, height: 64, borderRadius: 10, border: "3px dashed #d9bf8f", background: "#fbf3e2" }} />
          ))}
        </div>
      </div>
    );
  };

  const named = active.filter((c) => checked[c.id]).length;
  return (
    <div className={config.activityLayout ? "play-stage reference-review" : "flex flex-col gap-3"}>
      {config.activityLayout ? <PlayPrompt done={Number(isOk(a.id))+Number(isOk(b.id))} total={2}>{both ? "Both trays checked" : "Tap each card. What shape is it?"}</PlayPrompt> : <ConcySays text={both ? "Both trays checked. Ready to teach!" : "Tap each card. What shape is it?"} pose={both ? "wave" : "neutral"} testId="doodle-review-concy" />}
      {earlier.current && both
        ? <div data-testid="doodle-review-earlier" style={{ fontWeight: 800, color: MUTED, textAlign: "center" }}>You checked these trays earlier.</div>
        : !both && <div style={{ fontWeight: 800, color: MUTED, textAlign: "center" }}>{named} of {active.length} cards named</div>}
      <div className="reference-review-trays flex gap-3 flex-wrap">{tray(a)}{tray(b)}</div>
      {selected && (
        <div data-testid="doodle-review-sheet" style={{ ...CARD, display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", background: "#faf7ff" }}>
          <PixelThumb pixels={cardPixels(selected)} size={96} />
          <div className="flex flex-col gap-2">
            {trained(selected.id) ? (
              <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Card {numberOf(selected.id)} is taught already. Your AI learned it.</div>
            ) : <>
              <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Card {numberOf(selected.id)}. What shape is it?</div>
              <div className="flex flex-wrap gap-2">
                {[a, b].map((c) => <button type="button" key={c.id} data-testid={`doodle-review-say-${c.id}`} style={BIG} onClick={() => say(selected, c.id)}>{c.emoji} {c.label}</button>)}
                <button type="button" data-testid="doodle-review-say-out" style={GHOST} onClick={() => say(selected, OUT)}>🗑️ Not a clear shape</button>
              </div>
            </>}
            <button type="button" data-testid="doodle-review-close" style={{ ...GHOST, minHeight: 40 }} onClick={() => { setSel(null); setLookAgain(null); }}>Close</button>
            {lookAgain && <div role="status" data-testid="doodle-review-look-again" style={{ fontWeight: 800, color: "#9a3412" }}>{lookAgain}</div>}
          </div>
        </div>
      )}
      {flash && !selected && <div role="status" data-testid="doodle-review-flash" style={{ fontWeight: 800, color: flash.startsWith("✅") ? "#065f46" : "#9a3412" }}>{flash}</div>}
      {(!earlier.current || view.started) && view.undoable && !trained(view.undoable.copyId ?? "") && (
        <div className="flex items-center gap-3" style={{ fontWeight: 800, color: MUTED }}>
          <span>{view.undoable.result === "move" ? `Moved card ${numberOf(view.undoable.cardId)}.` : `Took out card ${numberOf(view.undoable.cardId)}.`}</span>
          <button type="button" data-testid="doodle-review-undo" style={{ ...GHOST, minHeight: 40 }} onClick={doUndo}>↩ Undo</button>
        </div>
      )}
      {short && (
        <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }} data-testid="doodle-review-draw">
          <DrawPad strokes={strokes} onChange={(s) => { setStrokes(s); setPadNote(null); }} label={`Draw one more ${short.label}`} size={170} testId="doodle-review-pad" />
          <div className="flex flex-col gap-2">
            <div style={{ fontWeight: 900, fontSize: 15, color: INK }}>The {short.emoji} {short.label} tray needs {min}. Draw one more.</div>
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={addOne}>⬇ Put it in the {short.emoji} tray</button>
            {padNote && <div role="status" data-testid="doodle-review-pad-note" style={{ fontWeight: 800, color: "#9a3412" }}>{padNote}</div>}
            <DrawPadControls strokes={strokes} onChange={setStrokes} />
          </div>
        </div>
      )}
    </div>
  );
}
