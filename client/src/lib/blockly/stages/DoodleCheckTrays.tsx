/**
 * Lesson 6, "The Sneaky Wrong Card" (redesign Part B): two boards.
 *
 *   SneakyBoard  Concy's practice trays with one 🔺 sitting in the ⭕ tray
 *                (`seedPack`, the card tagged "sneaky"). Run → silly guesses on
 *                `tray`'s drawings. Find the card in the wrong tray, Move it,
 *                ⚡ Teach, run again → right. In memory only: Concy's cards
 *                never enter the child's record. Proven in
 *                lib/doodle/sneakyCard.test.ts (no assumed premise).
 *   CheckTrays   the child's REAL trays, one card at a time. They say what it
 *                is BEFORE the tray is shown (meaning first, L5-04); a
 *                different shape moves it, 🗑️ takes it out. Tap a card in the
 *                strip to answer again (Undo). Changed → ⚡ Teach again, saved
 *                as a new dataset (lib/doodle/trays: it stays checked in every
 *                later Teach). No trays of their own → Concy's practice cards,
 *                in memory.
 */
import {PlayPrompt} from "./DoodlePlay";
import {ActivityChoice} from "./ActivityChoice";
import { useEffect, useMemo, useRef, useState } from "react";
import { classify, makeExample } from "@/lib/trainer/engine";
import { rasterize } from "@/lib/trainer/raster";
import { getPack } from "@/lib/trainer/packs";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { mintDataset, mintModel, recordAudit, type Result } from "@/lib/doodle/ledger";
import type { DoodleCard } from "@/lib/doodle/types";
import { BIG, CARD, ConcySays, GHOST, GREEN, INK, MUTED, OFF, Pill, PixelThumb, noteDoodleBoard, cardPixels, trayCards, type ModeProps } from "./DoodleBenchKit";
import { checkSummary, sneakySummary } from "@/lib/doodle/boardSummary";
import { TeachDesk, TeachMoment } from "./DoodleTeachMoment";

/** A pack card dressed as a record card, so the thumbnails and the Teach
 *  moment can draw it. Never written to a ledger. */
const packCard = (packId: string, c: { id: string; classId: string }, classId = c.classId): DoodleCard =>
  ({ id: `${packId}:${c.id}`, lessonId: "memory", createdAt: 0, source: "prepared", drawnAs: "train", intendedClassId: classId, pack: { id: packId, cardId: c.id } });

/* ── Find the sneaky card ─────────────────────────────────────────────── */
export function SneakyBoard({ config, ledger, a, b, classOrder, classOf, win, taskId }: ModeProps) {
  const pack = getPack(config.seedPack ?? "");
  const silly = getPack(config.tray ?? "");
  const sneakyId = pack?.cards.find((c) => c.tag === "sneaky")?.id;
  const [moved, setMoved] = useState(false);
  const [taught, setTaught] = useState(false);
  const [playKey, setPlayKey] = useState(0);
  const [runs, setRuns] = useState<{ before?: string[]; after?: string[] }>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  // The pack files the sneaky card in its WRONG tray (its classId); its right
  // tray is the other one. Trays now: wrong until moved. What the AI
  // remembers: wrong until taught (moving alone is not teaching).
  const trayOf = (c: { id: string; classId: string }, fixed: boolean) => (c.id === sneakyId && fixed ? (c.classId === a.id ? b.id : a.id) : c.classId);
  const cards = useMemo(() => (pack?.cards ?? []).map((c) => packCard(pack!.id, c, trayOf(c, moved))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pack, sneakyId, moved]);
  const taughtCards = useMemo(() => (pack?.cards ?? []).map((c) => packCard(pack!.id, c, trayOf(c, taught))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [pack, sneakyId, taught]);
  const run = () => {
    const ex = taughtCards.map((c) => makeExample(c.id, c.intendedClassId!, cardPixels(c)!, "pack"));
    return (silly?.cards ?? []).map((s) => classify(ex, classOrder, rasterize(s.doodle), 1)?.classId ?? "");
  };
  const allRight = !!runs.after && runs.after.every((r, i) => r === silly!.cards[i].classId);
  const noted = useRef(false);
  useEffect(() => {
    if (allRight && !noted.current && silly) {
      noted.current = true;
      const wrong = pack?.cards.find((c) => c.id === sneakyId);
      noteDoodleBoard(ledger.lessonId, taskId, sneakySummary({ movedFrom: classOf(wrong?.classId)?.label ?? "", movedTo: classOf(wrong?.classId === a.id ? b.id : a.id)?.label ?? "", before: (runs.before ?? []).map((r) => classOf(r)?.label ?? r), after: (runs.after ?? []).map((r) => classOf(r)?.label ?? r), truth: silly.cards.map((c) => classOf(c.classId)?.label ?? c.classId) }));
    }
    win(allRight); /* eslint-disable-next-line react-hooks/exhaustive-deps */
  }, [allRight]);
  if (!pack || !silly || !sneakyId) return <div style={CARD}>This board is missing its cards.</div>;

  const tap = (c: DoodleCard) => {
    if (moved || !runs.before) return;
    const real = pack.cards.find((x) => `${pack.id}:${x.id}` === c.id)!;
    if (real.id === sneakyId) { setPicked(c.id); setNote(null); return; }
    setPicked(null);
    setNote(`That one is a ${classOf(real.classId)?.label.toLowerCase()}. It is in the right tray.`);
  };
  const tray = (cls: typeof a) => (
    <div style={{ ...CARD, flex: 1, minWidth: 150, display: "flex", flexDirection: "column", gap: 8, alignItems: "center" }} data-testid={`doodle-sneaky-tray-${cls.id}`}>
      <span style={{ fontWeight: 900, color: INK }}>{cls.emoji} {cls.label} tray</span>
      <div className="flex flex-wrap justify-center gap-2">
        {cards.filter((c) => c.intendedClassId === cls.id).map((c) => (
          <button type="button" key={c.id} data-fly-card={c.id} aria-label={`a card in the ${cls.label} tray`} onClick={() => tap(c)}
            data-testid={c.id.endsWith(`:${sneakyId}`) ? "doodle-sneaky-card" : "doodle-sneaky-other"}
            style={{ background: "none", border: "none", padding: 0, cursor: runs.before && !moved ? "pointer" : "default" }}>
            <PixelThumb pixels={cardPixels(c)} size={52} ring={picked === c.id ? "#f59e0b" : moved && c.id.endsWith(`:${sneakyId}`) ? "#34d399" : undefined} />
          </button>
        ))}
      </div>
    </div>
  );
  const row = (label: string, said?: string[]) => (
    <div className="flex items-center gap-2 flex-wrap">
      <span style={{ fontWeight: 900, color: INK, width: 74 }}>{label}</span>
      {silly.cards.map((s, i) => (
        <span key={s.id} style={{ width: 64, textAlign: "center", fontWeight: 900, fontSize: 17 }}>
          {said ? <>{classOf(said[i])?.emoji ?? "?"} {said[i] === s.classId ? "✅" : "❌"}</> : "…"}
        </span>
      ))}
    </div>
  );
  const teachButton = (
    <button type="button" data-testid="doodle-sneaky-teach" style={{ ...GREEN, ...(moved && !taught ? {} : OFF) }} disabled={!moved || taught}
      onClick={() => { setTaught(true); setPlayKey((k) => k + 1); }}>⚡ Teach</button>
  );

  if(config.activityLayout){
    const phase=!runs.before?0:!moved?1:!taught?2:!runs.after?3:4;
    return <section className="play-stage reference-sneaky" data-testid="doodle-sneaky"><PlayPrompt done={phase} total={4}>{["Test Concy’s practice AI","Find the wrong teaching name","Teach the corrected names","Test the same drawings again","Compare the real answers"][phase]}</PlayPrompt><div className="reference-space">
      <p className="reference-explanation">{phase===0?"This separate practice AI has one wrong teaching name.":phase===1?"Tap the triangle that was saved as Circle.":phase===2?"Moving the card did not update the AI yet.":phase===3?"Use the same three pictures to check the change.":"These three answers changed after correcting the name and teaching again."}</p>
      {(phase===0||phase===3||phase===4)&&<div className="reference-records">{silly.cards.map((c,i)=><div className="reference-result-card" key={c.id}><PixelThumb pixels={rasterize(c.doodle)} size={108}/>{runs.before&&<span>Before: {classOf(runs.before[i])?.label}</span>}{runs.after&&<strong>After: {classOf(runs.after[i])?.label}</strong>}</div>)}</div>}
      {phase===0&&<button className="play-button" data-testid="doodle-sneaky-run" onClick={()=>setRuns({before:run()})}>Run Concy’s AI</button>}
      {(phase===1||phase===2)&&<div className="reference-sneaky-trays">{[a,b].map(cls=><section key={cls.id}><h3>{cls.label} teaching names</h3><div className="reference-thumbs">{cards.filter(c=>c.intendedClassId===cls.id).map(c=><button key={c.id} data-testid={c.id.endsWith(':'+sneakyId)?'doodle-sneaky-card':'doodle-sneaky-other'} aria-label={`Inspect a ${cls.label} teaching card`} aria-pressed={picked===c.id} disabled={moved} onClick={()=>tap(c)}><PixelThumb pixels={cardPixels(c)} size={64}/></button>)}</div></section>)}</div>}
      {phase===1&&picked&&<button className="play-button" data-testid="doodle-sneaky-move" onClick={()=>{setMoved(true);setNote(null);}}>Move to Triangle</button>}
      {phase===2&&<button className="play-button" data-testid="doodle-sneaky-teach" onClick={()=>setTaught(true)}>Teach corrected names</button>}
      {phase===3&&<button className="play-button" data-testid="doodle-sneaky-rerun" onClick={()=>setRuns(r=>({...r,after:run()}))}>Run the same tests</button>}
      {note&&<p role="status">{note}</p>}
    </div></section>;
  }
  return (
    <div className="flex flex-col gap-3" data-testid="doodle-sneaky">
      <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 10 }}>
        <ConcySays pose={allRight ? "wave" : "neutral"} text={allRight ? "No more silly guesses! You found it!" : runs.before ? "Silly guesses! It said circle to triangles." : "My AI is saying silly things! Run it."} testId="doodle-sneaky-concy" />
        <div className="flex items-center gap-2 flex-wrap">
          <span style={{ width: 74 }} />
          {silly.cards.map((s) => <PixelThumb key={s.id} pixels={rasterize(s.doodle)} size={64} />)}
        </div>
        {row("It said", runs.before)}
        {runs.after && row("Now", runs.after)}
        {!runs.before && <button type="button" data-testid="doodle-sneaky-run" style={BIG} onClick={() => setRuns({ before: run() })}>▶ Run Concy's AI</button>}
        {taught && !runs.after && <button type="button" data-testid="doodle-sneaky-rerun" style={BIG} onClick={() => setRuns((r) => ({ ...r, after: run() }))}>▶ Run it again</button>}
      </div>
      {runs.before && (
        <>
          <div className="flex items-center gap-2 flex-wrap">
            <span style={{ fontWeight: 900, fontSize: 16, color: INK }}>Find the card in the wrong tray.</span>
            <Pill>{moved ? 1 : 0} of 1 found</Pill>
          </div>
          <TeachDesk cards={cards} state={taught ? "awake" : "stale"} remembered={cards.length} playKey={playKey}
            concy={runs.after ? "Every card is in the right tray now!" : taught ? "Taught! Now run it again." : moved ? "Moved! Now press Teach." : "Which card is in the wrong tray?"}
            left={tray(a)} right={tray(b)} teachButton={teachButton} />
          {picked && !moved && (
            <div style={{ ...CARD, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap", borderColor: "#f59e0b", background: "#fffbeb" }}>
              <span style={{ fontWeight: 900, color: INK }}>That is a {b.label.toLowerCase()} in the {a.label.toLowerCase()} tray!</span>
              <button type="button" data-testid="doodle-sneaky-move" style={BIG} onClick={() => { setMoved(true); setPicked(null); }}>↔️ Move it to the {b.emoji} tray</button>
            </div>
          )}
          {note && <div role="status" style={{ fontWeight: 800, color: "#9a3412" }}>{note}</div>}
        </>
      )}
    </div>
  );
}

/* ── Check your own trays ─────────────────────────────────────────────── */
type Answer = string; // a class id, or "out"
const MIN_LEFT = 2;

export function CheckTrays({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const own = trayCards(world);
  const practicePack = getPack("doodle-practice");
  // too few of their own to check (never taught, or only Concy's L5 cards)
  const practice = classOrder.some((cls) => own.filter((c) => c.intendedClassId === cls).length < MIN_LEFT);
  const cards = useMemo(() => (practice ? (practicePack?.cards ?? []).map((c) => packCard(practicePack!.id, c)) : own),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [practice, practicePack, own.map((c) => `${c.id}=${c.intendedClassId}`).join(",")]);
  const audit = ledger.audits.find((x) => x.taskId === taskId);
  const [answers, setAnswers] = useState<Record<string, Answer>>({});
  const [at, setAt] = useState(0);
  const [flash, setFlash] = useState<string | null>(null);
  const [lookAgain, setLookAgain] = useState<string | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  useEffect(() => { win(!!audit); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [!!audit]);

  const answered = cards.filter((c) => answers[c.id]).length;
  const allDone = cards.length > 0 && answered === cards.length;
  const moved = cards.filter((c) => answers[c.id] && answers[c.id] !== "out" && answers[c.id] !== c.intendedClassId).length;
  const out = cards.filter((c) => answers[c.id] === "out").length;
  const left = (cls: string) => cards.filter((c) => (answers[c.id] ?? c.intendedClassId) === cls).length;
  const short = classOrder.find((cls) => left(cls) < MIN_LEFT);
  const cur = cards[at];
  const curTray = classOf(cur?.intendedClassId);
  const lookAgainNote = cur && lookAgain === cur.id && curTray ? `This looks like a clear ${curTray.emoji} ${curTray.label.toLowerCase()}. Keep it? Tap ${curTray.label}.` : null;

  const say = (ans: Answer) => {
    if (!cur || audit) return;
    // Taking out a card that is clearly its tray's shape gets ONE look again
    // (the paper step teaches "keep a recognisable example"). It is their
    // collection, so a second tap stands.
    if (ans === "out" && lookAgain !== cur.id) {
      const px = cardPixels(cur);
      if (px && shapeLooks(px) === cur.intendedClassId) { setLookAgain(cur.id); return; }
    }
    setLookAgain(null);
    setAnswers((m) => ({ ...m, [cur.id]: ans }));
    const tray = classOf(cur.intendedClassId);
    setFlash(ans === "out" ? `🗑️ Taken out of the ${tray?.emoji} tray.` : ans === cur.intendedClassId ? `✅ It is in the ${tray?.emoji} tray. Right tray!` : `↔️ It was in the ${tray?.emoji} tray. Moved to the ${classOf(ans)?.emoji} tray.`);
    // on to the next card that has no answer yet
    const nextIdx = cards.findIndex((c, i) => i !== at && !answers[c.id] && i > at);
    const wrapIdx = cards.findIndex((c, i) => i !== at && !answers[c.id]);
    if(config.activityLayout)return;
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => { setFlash(null); setAt(nextIdx >= 0 ? nextIdx : wrapIdx >= 0 ? wrapIdx : at); }, 1100);
  };

  const finish = () => {
    if (!allDone || short) return;
    let l = ledger; let datasetId: string | null = null;
    const changed = moved + out;
    if (changed > 0 && !practice) {
      const kept = cards.filter((c) => answers[c.id] !== "out");
      const labels: Record<string, string> = {};
      for (const c of kept) labels[c.id] = answers[c.id];
      const d = mintDataset(l, { cardIds: kept.map((c) => c.id), labels, classOrder, reason: out ? "remove-card" : "relabel", basedOn: world.currentDataset?.id ?? null });
      if (!d.ok) { setNote("Could not save your trays."); return; }
      l = d.ledger; datasetId = d.id;
      const m = mintModel(l, { datasetId: d.id, k: 1, classOrder, source: "child" });
      if (!m.ok) { setNote("Could not teach your AI."); return; }
      l = m.ledger;
    }
    const r = recordAudit(l, { taskId, checked: cards.length, changed, datasetId, moved, out, ...(practice ? { practice: true as const } : {}) });
    if (!r.ok) { setNote("Could not save your check."); return; }
    apply(r as Result<{ id: string }>);
    noteDoodleBoard(ledger.lessonId, taskId, checkSummary({ practice, cards: cards.map((c) => ({ was: classOf(c.intendedClassId)?.label ?? "", answer: answers[c.id] === "out" ? "out" : classOf(answers[c.id])?.label ?? "" })) }));
    if (changed > 0) setPlayKey((k) => k + 1);
  };

  if (!cards.length) return <div style={CARD}>No cards to check.</div>;
  if(config.activityLayout){
    const next=()=>{setFlash(null);const i=cards.findIndex(c=>!answers[c.id]);if(i>=0)setAt(i);};
    return <section className="play-stage reference-audit" data-testid={audit?"doodle-check-done":"doodle-check"}><PlayPrompt>{audit?"Your collection check is saved":allDone&&!flash?"Review your changes":"What shape did you draw?"}</PlayPrompt><div className="reference-space">
      <p className="reference-explanation">{practice?"Concy’s practice collection: your own collection is not ready yet.":audit?"These results describe your actual teaching collection.":`${answered} of ${cards.length} inspected. Name the picture before checking its saved name.`}</p>
      {audit?<><div className="reference-counts"><strong>{audit.checked} checked</strong><strong>{audit.moved??0} moved</strong><strong>{audit.out??0} left out</strong></div><p>{audit.changed?audit.practice?"You practised a correction; your personal AI was not changed.":"Your AI was taught from the corrected collection.":"No names needed changing."}</p></>:<>
      {(!allDone||flash)&&cur&&<><PixelThumb pixels={cardPixels(cur)} size={125}/><div className="reference-choices">{[...classOrder,'out'].map(ans=><ActivityChoice key={ans} label={ans==='out'?'Not a clear teaching shape':classOf(ans)!.label} selected={answers[cur.id]===ans} disabled={!!flash} onClick={()=>say(ans)}/>)}</div>{lookAgainNote&&!flash&&<p role="status" data-testid="doodle-check-look-again">{lookAgainNote}</p>}{flash&&<><p role="status" data-testid="doodle-check-flash">{flash}</p><button className="play-button" onClick={next}>Next picture</button></>}</>}
      <div className="reference-audit-strip" data-testid="doodle-check-strip">{cards.map((c,i)=><button type="button" key={c.id} aria-label={`Look again at card ${i+1}`} aria-pressed={i===at&&!allDone} onClick={()=>{setAnswers(m=>{const x={...m};delete x[c.id];return x;});setAt(i);setFlash(null);}}><PixelThumb pixels={cardPixels(c)} size={40}/><span>{answers[c.id]?answers[c.id]==='out'?'−':'✓':i+1}</span></button>)}</div>
      {allDone&&!flash&&<><p>{recap(cards.length,moved,out)} Tap a card to look at it again.</p>{short?<p role="status">Keep at least {MIN_LEFT} pictures named {classOf(short)?.label}. Look again at a card.</p>:<button className="play-button" data-testid="doodle-check-finish" onClick={finish}>{moved+out&&!practice?'Teach corrected collection':'Save my check'}</button>}</>}
      </>}
    </div></section>;
  }

  if (audit) {
    // the trays now, as saved by the check (lib/doodle/trays)
    return (
      <div className="flex flex-col gap-3" data-testid="doodle-check-done">
        <div style={{ ...CARD, fontWeight: 900, fontSize: 17, color: "#065f46" }}>
          {recap(audit.checked, audit.moved ?? 0, audit.out ?? 0)}{audit.practice ? " (Concy's practice trays)" : ""}
        </div>
        {audit.changed > 0 && !audit.practice && (
          <TeachMoment cards={cards} state="awake" remembered={cards.length} playKey={playKey} concy={`Taught again! Your AI remembers ${cards.length} drawings.`} />
        )}
        {(audit.changed === 0 || audit.practice) && <ConcySays pose="wave" text={audit.changed ? "Good checking!" : "All in the right trays. Good checking!"} />}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3" data-testid="doodle-check">
      {practice && <ConcySays text="You have no trays yet. Check my practice trays!" />}
      {(!allDone || flash) && cur && (
        <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }} data-testid="doodle-check-card">
          <PixelThumb pixels={cardPixels(cur)} size={140} />
          <div className="flex flex-col gap-3" style={{ minWidth: 220 }}>
            <div className="flex items-center gap-2 flex-wrap">
              <span style={{ fontWeight: 900, fontSize: 19, color: INK }}>What is it?</span>
              <Pill>{answered} of {cards.length} checked</Pill>
            </div>
            {flash ? <div role="status" data-testid="doodle-check-flash" style={{ fontWeight: 900, fontSize: 17, color: flash.startsWith("✅") ? "#065f46" : "#9a3412" }}>{flash}</div> : (
              <div className="flex flex-wrap gap-2">
                <button type="button" style={BIG} onClick={() => say(a.id)}>{a.emoji} {a.label}</button>
                <button type="button" style={BIG} onClick={() => say(b.id)}>{b.emoji} {b.label}</button>
                <button type="button" style={GHOST} onClick={() => say("out")}>🗑️ Not a shape</button>
              </div>
            )}
            {lookAgainNote && !flash && <div role="status" data-testid="doodle-check-look-again" style={{ fontWeight: 800, color: "#9a3412" }}>{lookAgainNote}</div>}
          </div>
        </div>
      )}
      <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 8 }}>
        <span style={{ fontWeight: 800, fontSize: 13.5, color: MUTED }}>{answered ? "Tap a card to look again." : "Your cards"}</span>
        <div className="flex flex-wrap gap-2" data-testid="doodle-check-strip">
          {cards.map((c, i) => {
            const ans = answers[c.id];
            const mark = !ans ? "" : ans === "out" ? "🗑️" : ans === c.intendedClassId ? "✅" : "↔️";
            return (
              <button type="button" key={c.id} aria-label={ans ? "look at this card again" : "a card not checked yet"} onClick={() => { if (flash) return; setAnswers((m) => { const n = { ...m }; delete n[c.id]; return n; }); setAt(i); }}
                style={{ position: "relative", background: "none", border: "none", padding: 0, cursor: "pointer", opacity: ans === "out" ? 0.5 : 1 }}>
                <PixelThumb pixels={cardPixels(c)} size={44} ring={i === at && !allDone ? "#7c3aed" : undefined} />
                {mark && <span aria-hidden style={{ position: "absolute", top: -8, right: -8, fontSize: 16 }}>{mark}</span>}
              </button>
            );
          })}
        </div>
      </div>
      {allDone && (
        <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 10 }} data-testid="doodle-check-recap">
          <span style={{ fontWeight: 900, fontSize: 17, color: INK }}>{recap(cards.length, moved, out)}</span>
          {short ? (
            <span role="status" style={{ fontWeight: 800, color: "#9a3412" }}>Your {classOf(short)?.emoji} tray needs at least {MIN_LEFT} cards. Tap one to look again.</span>
          ) : (
            <button type="button" data-testid="doodle-check-finish" style={moved + out ? GREEN : BIG} onClick={finish}>
              {moved + out && !practice ? "⚡ Teach again" : "✅ Done"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function recap(checked: number, moved: number, out: number) {
  const parts = [`You checked ${checked} cards.`];
  if (moved) parts.push(`You moved ${moved}.`);
  if (out) parts.push(`You took out ${out}.`);
  if (!moved && !out) parts.push("All in the right trays!");
  return parts.join(" ");
}
