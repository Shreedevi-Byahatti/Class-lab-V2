/**
 * "Fix It!" (redesign Lesson 5): the module's biggest moment. Two phases of one
 * board (`config.phase`), on two steps either side of "Teach a new kind" and
 * "Teach again":
 *
 *   before  the child's still-tricky drawings (their Tricky List) run again on
 *           their AI as it is → a BEFORE row (❌ ❌). Nothing on the list yet →
 *           Concy's upside-down card is tried first, so there is one to fix.
 *   after   the SAME drawings run again on the newly taught AI, BEFORE | AFTER
 *           side by side. Now right → the child stamps ✅ Fixed (the list entry
 *           becomes "fixed"). Still wrong → "Almost! Add one more kind": draw one,
 *           put it in, Teach, run again, here, at most twice; then an honest
 *           "still tricky, we'll keep trying". Nothing is ever stamped that the
 *           record does not show fixed.
 */
import { useEffect, useMemo, useState } from "react";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { rasterize } from "@/lib/trainer/raster";
import { classify } from "@/lib/trainer/engine";
import { getPack } from "@/lib/trainer/packs";
import { strokesToPixels, isBlank } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { addCard, addTricky, mintDataset, mintModel, recordTrial, setTrickyStatus, type Result } from "@/lib/doodle/ledger";
import { trickyView } from "@/lib/doodle/fold";
import type { DoodleLedger } from "@/lib/doodle/types";
import { BIG, CARD, ConcySays, GHOST, GREEN, INK, MUTED, OFF, PixelThumb, cardPixels, modelExamples, trayCards, type ModeProps } from "./DoodleBenchKit";

const MAX_RETRIES = 2;

export function FixBoard({ config, ledger, world, apply, a, b, classOrder, classOf, win, taskId }: ModeProps) {
  const phase = config.phase ?? "before";
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  // the child's fixable entries: their own, still tricky (not "outside": teaching can't fix those)
  const fixable = world.tricky.filter((e) => e.owner === "mine" && e.status === "tricky");
  const allTrials = model ? [...world.trialsByModel.values()].flat() : [];
  const beforeRun = allTrials.filter((t) => t.lessonId === ledger.lessonId && t.taskId === config.beforeTask);
  const probeCards = phase === "before" ? fixable.map((e) => e.cardId) : [...new Set(beforeRun.map((t) => t.cardId!).filter(Boolean))];
  const lastFor = (cardId: string, task: string) => allTrials.filter((t) => t.cardId === cardId && t.taskId === task && t.lessonId === ledger.lessonId).sort((x, y) => y.at - x.at)[0];
  const runHere = (cardId: string) => (model ? allTrials.find((t) => t.cardId === cardId && t.taskId === taskId && t.modelId === model.id) : undefined);
  const ran = probeCards.length > 0 && probeCards.every((c) => runHere(c));
  const [stamped, setStamped] = useState(false);
  const [retries, setRetries] = useState(0);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const [added, setAdded] = useState(0);

  const [catchUpDone, setCatchUpDone] = useState(false);
  const nowRight = probeCards.filter((c) => runHere(c)?.judgment === "matches");
  const stillWrong = probeCards.filter((c) => runHere(c) && runHere(c)!.judgment !== "matches");
  const entryOf = (cardId: string) => world.tricky.find((e) => e.cardId === cardId);
  const gaveUp = retries >= MAX_RETRIES && stillWrong.length > 0;
  // nothing on the list (and the catch-up card did not fool it either), or an
  // "after" with nothing run before: an honest "nothing to fix", not a dead end
  const nothingToFix = probeCards.length === 0 && (phase === "after" || catchUpDone);
  const finished = nothingToFix || (phase === "before" ? ran : ran && stamped && (stillWrong.length === 0 || gaveUp));

  useEffect(() => { win(finished); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [finished]);

  /** Run each probe card on the current AI and record it under this step. */
  const runAll = (base: DoodleLedger = ledger) => {
    if (!model) return;
    let l = base;
    for (const cardId of probeCards) {
      const card = world.cards.get(cardId);
      const px = card ? cardPixels(card) : null;
      if (!card || !px) continue;
      const v = classify(examples, classOrder, px, 1);
      if (!v) continue;
      // the truth is what the card IS (declared, or Concy's known card), never
      // what the AI said
      const truth = card.intendedClassId;
      if (!truth) continue;
      const right = v.classId === truth;
      const r = recordTrial(l, { modelId: model.id, cardId, returned: v.classId, judgment: right ? "matches" : "not-what-i-drew", corrected: right ? null : truth, role: "tried-before", taskId });
      if (r.ok) l = r.ledger;
    }
    if (l !== base) apply({ ok: true, ledger: l } as Result);
  };

  // a retry minted a new model: run the probes on it straight away
  useEffect(() => {
    if (phase === "after" && retries > 0 && !ran) runAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [model?.id]);

  if (!model || !examples.length) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Teach your AI first.</div>;
  if (phase === "after" && nothingToFix) return <div style={CARD}><ConcySays pose="wave" text="Nothing to fix today. Your AI already knew!" testId="doodle-fix-nothing" /></div>;

  // Lesson 4 skipped: put Concy's upside-down card on the list so there is one to fix
  const catchUp = () => {
    const tricks = getPack("doodle-l4-tricks");
    const pc = tricks?.cards.find((c) => c.id === "trick-upside-down");
    if (!tricks || !pc) return;
    const c = apply(addCard(ledger, { source: "prepared", drawnAs: "test", intendedClassId: pc.classId, pack: { id: tricks.id, cardId: pc.id } }));
    if (!c) return;
    const v = classify(examples, classOrder, rasterize(pc.doodle), 1);
    if (!v) return;
    const right = v.classId === pc.classId;
    const t = apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, returned: v.classId, judgment: right ? "matches" : "not-what-i-drew", corrected: right ? null : pc.classId, role: "new-test", taskId }));
    if (t && !right) apply(addTricky(t.ledger, { cardId: c.id, said: v.classId, status: "tricky", taskId }, trickyView(world)));
    setCatchUpDone(true);
  };

  const stamp = () => {
    let l = ledger;
    for (const cardId of nowRight) {
      const e = entryOf(cardId);
      if (!e || e.status === "fixed") continue;
      const r = setTrickyStatus(l, e.id, "fixed", trickyView(world));
      if (r.ok) l = r.ledger;
    }
    if (l !== ledger) apply({ ok: true, ledger: l } as Result);
    setStamped(true);
  };

  // "Almost! Add one more kind": draw one into the 🔺 tray, Teach, run again
  const addOne = () => {
    if (blank) return;
    const target = stillWrong.map((c) => world.cards.get(c)?.intendedClassId).find(Boolean) ?? b.id;
    if (apply(addCard(ledger, { source: "child", drawnAs: "train", intendedClassId: target, b64: packPixels(pixels) }))) { setStrokes([]); setAdded((n) => n + 1); }
  };
  const teachAndRun = () => {
    const active = trayCards(world);
    const labels: Record<string, string> = {};
    for (const c of active) labels[c.id] = c.intendedClassId!;
    const d = mintDataset(ledger, { cardIds: active.map((c) => c.id), labels, classOrder, reason: "add-examples", basedOn: world.currentDataset?.id ?? null });
    if (!d.ok) return;
    const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: "child" });
    if (!m.ok) return;
    apply(m as Result);
    setRetries((n) => n + 1); setAdded(0); setStamped(false);
  };

  const mark = (j?: string) => (j === undefined ? "…" : j === "matches" ? "✅" : "❌");
  const row = (title: string, task: string) => (
    <div className="flex items-center gap-2 flex-wrap">
      <span style={{ fontWeight: 900, color: INK, width: 70 }}>{title}</span>
      {probeCards.map((c) => <span key={c} style={{ fontSize: 22, width: 56, textAlign: "center" }}>{mark(task === taskId ? runHere(c)?.judgment : lastFor(c, task)?.judgment)}</span>)}
    </div>
  );

  // ── before ──────────────────────────────────────────────────────────────
  if (phase === "before") {
    if (!probeCards.length) {
      return (
        <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 12 }} data-testid="doodle-fix-catchup">
          {!catchUpDone ? (
            <>
              <ConcySays text="Your Tricky List has nothing to fix yet. Let's try my upside-down card!" />
              <button type="button" data-testid="doodle-fix-try-concy" style={{ ...BIG, alignSelf: "flex-start" }} onClick={catchUp}>🃏 Try Concy's card</button>
            </>
          ) : (
            <ConcySays pose="wave" text="Your AI already knows upside-down triangles! Nothing to fix today." />
          )}
        </div>
      );
    }
    return (
      <div className="flex flex-col gap-3" data-testid="doodle-fix-before">
        <ConcySays pose={ran ? "neutral" : "neutral"} text={ran ? "Still tricky. Let's fix it!" : "These fooled your AI. Run them again!"} />
        <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 10 }}>
          <div className="flex items-center gap-2 flex-wrap">
            <span style={{ width: 70 }} />
            {probeCards.map((c) => { const cd = world.cards.get(c); return <PixelThumb key={c} pixels={cd ? cardPixels(cd) : null} size={56} />; })}
          </div>
          {row("Before", taskId)}
        </div>
        {!ran && <button type="button" data-testid="doodle-fix-run" style={{ ...BIG, alignSelf: "flex-start" }} onClick={() => runAll()}>▶ Run them again</button>}
      </div>
    );
  }

  // ── after ───────────────────────────────────────────────────────────────
  return (
    <div className="flex flex-col gap-3" data-testid="doodle-fix-after">
      <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="flex items-center gap-2 flex-wrap">
          <span style={{ width: 70 }} />
          {probeCards.map((c) => { const cd = world.cards.get(c); return <PixelThumb key={c} pixels={cd ? cardPixels(cd) : null} size={56} />; })}
        </div>
        {row("Before", config.beforeTask ?? "")}
        {row("After", taskId)}
      </div>
      {!ran ? (
        <button type="button" data-testid="doodle-fix-run" style={{ ...BIG, alignSelf: "flex-start" }} onClick={() => runAll()}>▶ Run them again</button>
      ) : !stamped ? (
        nowRight.length > 0 ? (
          <div className="flex flex-col gap-2">
            <ConcySays pose="wave" text={stillWrong.length ? `${nowRight.length} fixed! Stamp it!` : "Your AI gets them right now! Stamp it!"} />
            <button type="button" data-testid="doodle-fix-stamp" style={{ ...GREEN, fontSize: 20, minHeight: 56 }} onClick={stamp}>✅ Stamp it Fixed!</button>
          </div>
        ) : (
          <button type="button" data-testid="doodle-fix-stamp" style={{ ...GHOST, alignSelf: "flex-start" }} onClick={stamp}>OK</button>
        )
      ) : null}
      {stamped && nowRight.length > 0 && (
        <div data-testid="doodle-fix-stamped" style={{ ...CARD, textAlign: "center", fontWeight: 900, fontSize: 26, color: "#065f46", background: "#ecfdf5", borderColor: "#34d399", animation: "ttm-pop 420ms ease-out both" }}>
          <style>{"@keyframes ttm-pop { 0% { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }"}</style>
          ✅ Fixed in this lesson!
        </div>
      )}
      {ran && stamped && stillWrong.length > 0 && !gaveUp && (
        <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }} data-testid="doodle-fix-retry">
          <div className="flex flex-col gap-2" style={{ minWidth: 220 }}>
            <ConcySays text="Almost! Add one more kind." />
            <span style={{ fontWeight: 800, fontSize: 13.5, color: MUTED }}>Draw one more {classOf(b.id)?.emoji} that points a new way. Then Teach.</span>
          </div>
          <DrawPad strokes={strokes} onChange={setStrokes} label="Draw one more" size={150} testId="doodle-fix-pad" />
          <div className="flex flex-col gap-2">
            <DrawPadControls strokes={strokes} onChange={setStrokes} />
            <button type="button" style={{ ...BIG, ...(blank ? OFF : {}) }} disabled={blank} onClick={addOne}>⬇ Put it in the {b.emoji} tray</button>
            <button type="button" data-testid="doodle-fix-teach" style={{ ...GREEN, ...(added ? {} : OFF) }} disabled={!added} onClick={teachAndRun}>⚡ Teach and try again</button>
          </div>
        </div>
      )}
      {gaveUp && stamped && <ConcySays testId="doodle-fix-honest" text="Still tricky 🤔. That is OK. We'll keep trying!" />}
    </div>
  );
}
