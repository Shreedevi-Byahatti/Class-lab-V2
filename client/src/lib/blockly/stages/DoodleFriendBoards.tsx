/**
 * Lesson 9, "A Friend's Turn" (redesign Part B): two boards after the friend's
 * drawings (the `trick` board with `friend`).
 *
 *   TeachOne  the friend's drawing that tricked the AI, big: "Put Sam's drawing
 *             in the right tray" (the child picks the tray; a wrong one gets a
 *             look-again), ⚡ Teach, ▶ Try it again. Its Tricky List entry is
 *             stamped from the record: ✅ Fixed only if the new AI now gets it
 *             right, 🤔 still tricky otherwise. Every phase is read back from
 *             the record, so a reload lands where the child was.
 *   StarList  the whole Tricky List from every lesson, with pictures and
 *             statuses; the child stars ONE to show at the Expo.
 */
import {PlayPrompt} from "./DoodlePlay";
import {ActivityChoice} from "./ActivityChoice";
import { useEffect, useMemo, useState } from "react";
import { classify } from "@/lib/trainer/engine";
import { getPack } from "@/lib/trainer/packs";
import { addCard, mintDataset, mintModel, recordTrial, setTrickyStatus, starTricky, type Result } from "@/lib/doodle/ledger";
import { trickyView, type TrickyEntry } from "@/lib/doodle/fold";
import type { DoodleLedger } from "@/lib/doodle/types";
import { DOODLE_LESSON_ORDER } from "@/lib/doodleWorld";
import { BIG, CARD, ConcySays, GREEN, INK, MUTED, Pill, PixelThumb, benchOwner, cardPixels, modelExamples, trayCards, type ModeProps } from "./DoodleBenchKit";
import { TeachMoment } from "./DoodleTeachMoment";

/* ── Teach it one more ────────────────────────────────────────────────── */
export function TeachOne({ config, ledger, world, apply, a, b, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const friend = config.friend ?? "Your friend";
  const pack = getPack(config.tray ?? "");
  const owner = benchOwner(world, config.mode);
  // the friend's drawing on the Tricky List: the one already re-run on this
  // step if there is one (once it is fixed it must not hand over to the next
  // tricky one: the step would never finish), else the newest still-tricky one
  const fromFriend = (e: TrickyEntry) => world.cards.get(e.cardId)?.pack?.id === pack?.id;
  const friendEntries = [...world.tricky].reverse().filter((e) => e.owner === owner && fromFriend(e));
  const allTrials = [...world.trialsByModel.values()].flat();
  const entry = friendEntries.find((e) => allTrials.some((t) => t.cardId === e.cardId && t.taskId === taskId))
    ?? friendEntries.find((e) => e.status === "tricky")
    ?? friendEntries[0];
  const testCard = entry ? world.cards.get(entry.cardId) : undefined;
  const packCard = testCard?.pack ? pack?.cards.find((c) => c.id === testCard.pack!.cardId) : undefined;
  const truth = packCard?.classId;
  // phases, from the record
  const trainCard = testCard?.pack ? [...world.cards.values()].find((c) => c.drawnAs === "train" && c.pack?.id === testCard.pack!.id && c.pack.cardId === testCard.pack!.cardId) : undefined;
  const model = world.currentModel;
  const taught = !!(trainCard && world.currentDataset?.cardIds.includes(trainCard.id));
  const rerun = model && testCard ? (world.trialsByModel.get(model.id) ?? []).find((t) => t.cardId === testCard.id && t.taskId === taskId) : undefined;
  const [hint, setHint] = useState<string | null>(null);
  const [playKey, setPlayKey] = useState(0);
  const [emptyExplained,setEmptyExplained]=useState(false);
  const [choice,setChoice]=useState<string>();
  const nothing = !entry;
  useEffect(() => { win((nothing && (!config.activityLayout || emptyExplained)) || !!rerun); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [nothing, !!rerun, emptyExplained]);

  if (!model) return <div style={{ ...CARD, fontWeight: 800, color: MUTED }}>Teach your AI first.</div>;
  if(nothing&&config.activityLayout)return <section className="play-stage"><PlayPrompt>No guest repair is waiting</PlayPrompt><div className="reference-space"><p className="reference-explanation">No tricky guest drawing is saved from the earlier activity. What is a careful next step?</p><div className="reference-choices">{['Keep the real results and try a fresh drawing','Invent a mistake to repair'].map((v,i)=><ActivityChoice key={v} label={v} selected={choice===v} verdict={choice===v?(i===0?'correct':'wrong'):undefined} disabled={emptyExplained} onClick={()=>{setChoice(v);if(i===0)setEmptyExplained(true);}}/>)}</div>{choice&&<p role="status">{emptyExplained?'No repair is needed without a real problem to repair.':'Keep honest results; do not create a mistake.'}</p>}</div></section>;
  if (nothing) return <div style={CARD}><ConcySays pose="wave" testId="doodle-teachone-nothing" text={`Your AI got all of ${friend}'s drawings right! Nothing to teach today.`} /></div>;
  if (!testCard || !truth) return <div style={CARD}>This drawing is missing.</div>;
  const t = classOf(truth);

  const place = (cls: string) => {
    if (cls !== truth) { setHint(`👀 Look again. ${friend} drew a ${t?.emoji} ${t?.label?.toLowerCase()}.`); return; }
    setHint(null);
    apply(addCard(ledger, { source: "prepared", drawnAs: "train", intendedClassId: truth, pack: { id: testCard.pack!.id, cardId: testCard.pack!.cardId } }));
  };
  const teach = () => {
    if (!trainCard) return;
    // the child's own AI is taught from their trays (lib/doodle/trays); Concy's
    // practice AI (a child with no trays) is taught its own cards plus this one
    const own = model.source === "child";
    const cards = [...new Map([...(world.currentDataset?.cardIds ?? []).map(id=>world.cards.get(id)!).filter(Boolean), ...trayCards(world), trainCard].map(c=>[c.id,c])).values()];
    const labels: Record<string, string> = {};
    for (const c of cards) labels[c.id] = world.currentDataset?.labels[c.id] ?? c.intendedClassId!;
    const d = mintDataset(ledger, { cardIds: cards.map((c) => c.id), labels, classOrder, reason: "add-examples", basedOn: world.currentDataset?.id ?? null });
    if (!d.ok) { setNote("Could not teach your AI."); return; }
    const m = mintModel(d.ledger, { datasetId: d.id, k: 1, classOrder, source: own ? "child" : "prepared" });
    if (!m.ok) { setNote("Could not teach your AI."); return; }
    apply(m as Result);
    setPlayKey((k) => k + 1);
  };
  const tryAgain = () => {
    const px = cardPixels(testCard);
    const v = px ? classify(modelExamples(world), classOrder, px, 1) : null;
    if (!v) return;
    const right = v.classId === truth;
    const r = recordTrial(ledger, { modelId: model.id, cardId: testCard.id, returned: v.classId, judgment: right ? "matches" : "not-what-i-drew", corrected: right ? null : truth, role: "tried-before", taskId });
    if (!r.ok) return;
    let l: DoodleLedger = r.ledger;
    if (right && entry.status !== "fixed") { const s = setTrickyStatus(l, entry.id, "fixed", trickyView(world)); if (s.ok) l = s.ledger; }
    apply({ ok: true, ledger: l } as Result);
  };
  const fixed = rerun?.judgment === "matches";
  if(config.activityLayout)return <section className="play-stage" data-testid="doodle-teachone"><PlayPrompt done={!trainCard?0:!taught?1:!rerun?2:3} total={3}>{!trainCard?"Give the guest picture its name":!taught?"Teach the new example":!rerun?"Recheck this familiar picture":"Read the repair result"}</PlayPrompt><div className="reference-space"><PixelThumb pixels={cardPixels(testCard)} size={140}/><p className="reference-explanation">{!trainCard?`${friend} drew a ${t?.label.toLowerCase()}. Put this example in its named group.`:!taught?"The new example is saved. Press Teach to update the AI.":!rerun?"This picture is now a teaching example. This is a familiar repair check.":`The AI said ${classOf(rerun.returned)?.label}. ${fixed?'It matched this familiar picture.':'It still did not match this picture.'}`}</p>
 {!trainCard?<div className="reference-choices">{[a,b].map(c=><ActivityChoice key={c.id} label={`${c.label} teaching group`} selected={choice===c.id} verdict={choice===c.id?'wrong':undefined} onClick={()=>{setChoice(c.id);place(c.id);}}/>)}</div>:!taught?<button className="play-button" data-testid="doodle-teachone-teach" onClick={teach}>Teach this example</button>:!rerun?<button className="play-button" data-testid="doodle-teachone-try" onClick={tryAgain}>Try this same picture</button>:<p data-testid={fixed?'doodle-teachone-fixed':'doodle-teachone-still'}>Next, test a different fresh drawing.</p>}
 {hint&&<p role="status">{hint}</p>}</div></section>;


  return (
    <div className="flex flex-col gap-3" data-testid="doodle-teachone">
      <div style={{ ...CARD, display: "flex", gap: 16, alignItems: "center", flexWrap: "wrap" }}>
        <div className="flex flex-col items-center gap-1">
          <PixelThumb pixels={cardPixels(testCard)} size={140} ring="#c4b5fd" title={`${friend}'s drawing`} />
          <span style={{ fontWeight: 800, fontSize: 13, color: MUTED }}>{friend}'s drawing</span>
        </div>
        <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 220 }}>
          {!trainCard ? (
            <>
              <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Put {friend}'s drawing in the right tray.</div>
              <div className="flex flex-wrap gap-2">
                {[a, b].map((c) => <button type="button" key={c.id} data-testid={`doodle-teachone-tray-${c.id}`} style={{ ...BIG, minHeight: 52, fontSize: 17 }} onClick={() => place(c.id)}>{c.emoji} {c.label} tray</button>)}
              </div>
              {hint && <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>{hint}</div>}
            </>
          ) : !taught ? (
            <>
              <div style={{ fontWeight: 900, fontSize: 17, color: "#065f46" }}>✅ In the {t?.emoji} tray. Now teach your AI.</div>
              <button type="button" data-testid="doodle-teachone-teach" style={{ ...GREEN, alignSelf: "flex-start", fontSize: 18, minHeight: 52 }} onClick={teach}>⚡ Teach</button>
            </>
          ) : !rerun ? (
            <>
              <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>Taught! Does it get {friend}'s drawing right now?</div>
              <button type="button" data-testid="doodle-teachone-try" style={{ ...BIG, alignSelf: "flex-start", fontSize: 18, minHeight: 52 }} onClick={tryAgain}>▶ Try it again</button>
            </>
          ) : (
            <div data-testid={fixed ? "doodle-teachone-fixed" : "doodle-teachone-still"} style={{ fontWeight: 900, fontSize: 22, color: fixed ? "#065f46" : "#9a3412", animation: "ttm-pop 420ms ease-out both" }}>
              <style>{"@keyframes ttm-pop { 0% { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.06) } 100% { transform: scale(1); opacity: 1 } }"}</style>
              {fixed ? `✅ Fixed! It says ${classOf(rerun.returned)?.emoji} now.` : `🤔 Still tricky. It says ${classOf(rerun.returned)?.emoji}. We'll keep trying!`}
            </div>
          )}
        </div>
      </div>
      {taught && <TeachMoment cards={trayCards(world).length ? trayCards(world) : [trainCard!]} state="awake" remembered={world.currentDataset?.cardIds.length ?? 0} playKey={playKey} concy={`Taught! Your AI remembers ${world.currentDataset?.cardIds.length ?? 0} drawings.`} />}
    </div>
  );
}

/* ── My Tricky List, with a ⭐ for the Expo ──────────────────────────────── */
const STATUS: Record<string, { text: string; tone: string; bg: string }> = {
  tricky: { text: "🤔 Still tricky", tone: "#9a3412", bg: "#ffedd5" },
  fixed: { text: "✅ Fixed", tone: "#065f46", bg: "#d1fae5" },
  outside: { text: "🚫 Not its shape", tone: "#374151", bg: "#e5e7eb" },
};
export function StarList({ config, ledger, world, apply, classOf, win }: ModeProps) {
  const owner = benchOwner(world, config.mode);
  const mine = world.tricky.filter((e) => e.owner === owner);
  const entries = mine.length ? mine : world.tricky;
  const starred = entries.find((e) => e.starred);
  const [emptyChecked,setEmptyChecked]=useState(false);
  const [emptyChoice,setEmptyChoice]=useState<number>();
  useEffect(() => { win(!!starred || (entries.length === 0 && (!config.activityLayout || emptyChecked))); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [!!starred, entries.length, emptyChecked]);
  const counts = useMemo(() => ({ fixed: entries.filter((e) => e.status === "fixed").length, outside: entries.filter((e) => e.status === "outside").length, tricky: entries.filter((e) => e.status === "tricky").length }), [entries]);

  const star = (e: TrickyEntry) => {
    const view = trickyView(world);
    let l = ledger;
    for (const o of entries) if (o.starred && o.id !== e.id) { const r = starTricky(l, o.id, false, view); if (r.ok) l = r.ledger; }
    const r = starTricky(l, e.id, !e.starred, view);
    if (r.ok) l = r.ledger;
    apply({ ok: true, ledger: l } as Result);
  };

  if(config.activityLayout)return <section className="play-stage"><PlayPrompt>{entries.length?"Choose one real discovery":"No tricky discovery is saved"}</PlayPrompt><div className="reference-space">{entries.length?<><p className="reference-explanation">{counts.fixed} fixed · {counts.outside} outside the groups · {counts.tricky} still tricky</p><div className="reference-star-grid">{entries.map(e=>{const card=world.cards.get(e.cardId);return <button key={e.id} data-testid="doodle-star-entry" aria-pressed={e.starred} onClick={()=>star(e)}><PixelThumb pixels={card?cardPixels(card):null} size={60}/><strong>{e.starred?'★ Chosen':'☆ Choose'}</strong><span>{STATUS[e.status].text}</span><span>AI said {classOf(e.said)?.label??'no answer'}</span></button>})}</div><p>{starred?"Show this drawing and explain its actual result.":"Tap the discovery you want to explain."}</p></>:<><p className="reference-explanation">An empty list is not proof that every possible drawing works. What could you share?</p><div className="reference-choices">{['A real matching test and its limits','A made-up tricky picture'].map((v,i)=><ActivityChoice key={v} label={v} selected={emptyChoice===i} verdict={emptyChoice===i?(i===0?'correct':'wrong'):undefined} disabled={emptyChecked} onClick={()=>{setEmptyChoice(i);if(i===0)setEmptyChecked(true);}}/>)}</div>{emptyChoice!==undefined&&<p role="status">{emptyChecked?'Use the real guest or fresh-test record.':'Share real evidence, even when it matched.'}</p>}</>}</div></section>;
  if (!entries.length) return <div style={CARD}><ConcySays pose="wave" text="No tricky results saved. Keep checking new drawings." /></div>;
  return (
    <div className="flex flex-col gap-3" data-testid="doodle-star-list">
      <div className="flex items-center gap-2 flex-wrap">
        <span style={{ fontWeight: 900, fontSize: 18, color: INK }}>{starred ? "⭐ That one goes to the Expo!" : "Which one will you show the guests?"}</span>
        <Pill tone="#065f46" bg="#d1fae5">✅ {counts.fixed}</Pill>
        <Pill tone="#374151" bg="#e5e7eb">🚫 {counts.outside}</Pill>
        <Pill tone="#9a3412" bg="#ffedd5">🤔 {counts.tricky}</Pill>
      </div>
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(150px, 1fr))" }}>
        {entries.map((e) => {
          const card = world.cards.get(e.cardId);
          const st = STATUS[e.status];
          const n = DOODLE_LESSON_ORDER.indexOf(e.addedLessonId) + 1;
          return (
            <button type="button" key={e.id} data-testid="doodle-star-entry" aria-pressed={e.starred} onClick={() => star(e)}
              style={{ ...CARD, position: "relative", display: "flex", flexDirection: "column", alignItems: "center", gap: 6, cursor: "pointer", borderColor: e.starred ? "#f59e0b" : "#e9e2f7", background: e.starred ? "#fffbeb" : "#fff", boxShadow: e.starred ? "0 0 0 3px #fde68a" : "none" }}>
              <span aria-hidden style={{ position: "absolute", top: 6, right: 8, fontSize: 22, filter: e.starred ? "none" : "grayscale(1)", opacity: e.starred ? 1 : 0.4 }}>⭐</span>
              <PixelThumb pixels={card ? cardPixels(card) : null} size={72} />
              <span style={{ fontWeight: 900, fontSize: 14, color: INK }}>It said {classOf(e.said)?.emoji ?? "?"}</span>
              <Pill tone={st.tone} bg={st.bg}>{st.text}</Pill>
              {n > 0 && <span style={{ fontSize: 12, fontWeight: 700, color: MUTED }}>Lesson {n}</span>}
            </button>
          );
        })}
      </div>
    </div>
  );
}
