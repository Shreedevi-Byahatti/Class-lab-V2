import {PlayPrompt,GuessWindow,CheckedPictures} from "./DoodlePlay";
/**
 * "Try to fool it" (redesign Lesson 4): Concy's tricky cards, run on the
 * CHILD'S AI, as a game. A wrong guess is the win here.
 *
 *   per card: Will it fool your AI? (👍 / 👎) → Guess → Is your AI right?
 *             → 🎉 You fooled it! (onto the Tricky List)  or  It knew this one!
 *
 * The card's shape is known (every card is a triangle), so the child's check
 * must agree with it: "Is your AI right?" answered against the truth gets a
 * look-again, and nothing is recorded until it is honest. Which cards fool an
 * upright-only AI is proven, not assumed (lib/doodle/trickCards.test.ts): the
 * tall thin one does NOT, which is what makes the guess worth making.
 *
 * `friend` (Lesson 9, "A Friend's Turn"): the same board for a FRIEND's
 * drawings ("Sam drew these for you"). Not a game: no prediction, no "You
 * fooled it!"; the child guesses and checks, and every wrong guess goes on the
 * Tricky List (lib/doodle/friendCards.test.ts proves one of Sam's does).
 */
import { useEffect, useMemo, useState } from "react";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { rasterize } from "@/lib/trainer/raster";
import { getPack } from "@/lib/trainer/packs";
import { addCard, recordTrial, seedPrepared } from "@/lib/doodle/ledger";
import { roleForNewTrial } from "@/lib/doodle/fold";
import { undecidedWrongTries } from "@/lib/doodle/benchChecks";
import { BIG, CARD, ConcySays, GHOST, GREEN, INK, MUTED, PixelThumb, TrialStrip, aiNameFor, benchOwner, modelExamples, type ModeProps } from "./DoodleBenchKit";
import { TrickyDecision } from "./DoodleTrickyList";

export function TrickCards({ config, ledger, world, apply, classOrder, classOf, win, taskId }: ModeProps) {
  const tray = getPack(config.tray!);
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  const ai = aiNameFor(benchOwner(world, config.mode));
  const aiIn = ai === "Your AI" ? "your AI" : ai;
  const done = model ? (world.trialsByModel.get(model.id) ?? []).filter((t) => t.taskId === taskId) : [];
  const idx = done.length;
  const card = tray?.cards[idx];
  const [predicted, setPredicted] = useState<"fooled" | "not-fooled" | null>(null);
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [last, setLast] = useState<{ fooled: boolean; predicted: string | null } | null>(null);
  const pending = model ? undecidedWrongTries(world.trialsByModel.get(model.id) ?? [], taskId, world.trickyDecided) : [];
  const finished = !!tray && idx >= tray.cards.length;
  const fooledCount = done.filter((t) => t.judgment !== "matches").length;
  const friend = config.friend;

  useEffect(() => { win(finished && pending.length === 0); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [finished, pending.length]);

  if (!tray) return <div style={CARD}>The tricky cards are missing.</div>;
  if (!model || !examples.length) return <section className="play-stage"><PlayPrompt>Choose an AI to test</PlayPrompt><div className="reference-space"><p>No personal AI yet. Use Concy’s practice AI.</p><button className="play-button" data-testid="doodle-use-practice" onClick={()=>apply(seedPrepared(ledger,getPack("doodle-practice")!,classOrder))}>Use Concy’s practice AI</button></div></section>;

  const truth = classOf(card?.classId);
  const guess = () => {
    if (!card || (predicted === null && !friend)) return;
    setLast(null);
    setVerdict(classify(examples, classOrder, rasterize(card.doodle), 1));
    setHint(null);
  };
  const check = (saysRight: boolean) => {
    if (!card || !verdict) return;
    const right = verdict.classId === card.classId;
    if (saysRight !== right) {
      const v = classOf(verdict.classId);
      setHint(`👀 Look again. The card is a ${truth?.emoji} ${truth?.label}. ${ai} said ${v?.emoji} ${v?.label}. Is that right?`);
      return;
    }
    const c = apply(addCard(ledger, { source: "prepared", drawnAs: "test", intendedClassId: card.classId, pack: { id: tray.id, cardId: card.id } }));
    if (!c) return;
    const made = c.ledger.cards.find((x) => x.id === c.id)!;
    apply(recordTrial(c.ledger, {
      modelId: model.id, cardId: c.id, returned: verdict.classId, ...(friend ? {} : { predicted }),
      judgment: right ? "matches" : "not-what-i-drew", corrected: right ? null : card.classId,
      role: roleForNewTrial(world, made, classOrder), taskId,
    }));
    setLast({ fooled: !right, predicted: friend ? null : predicted });
    setVerdict(null); setPredicted(null); setHint(null);
  };

  if(config.activityLayout){
    if(pending.length)return <TrickyDecision pictureLayout trial={pending[0]} world={world} ledger={ledger} apply={apply} classOf={classOf} taskId={taskId} aiName={ai} fooled friend={friend}/>;
    return <section className="play-stage"><PlayPrompt done={idx} total={tray.cards.length}>{finished ? (friend ? `You checked every drawing from ${friend}` : "You checked every visitor card") : verdict ? "Does the answer fit the drawing?" : friend ? `${friend} drew this for you` : "Will this triangle challenge the AI?"}</PlayPrompt><div className="reference-space">{finished ? <><CheckedPictures world={world} modelId={model.id} taskId={taskId}/><p className="reference-explanation">{fooledCount === 0 ? `All ${idx} matched this time.` : fooledCount === idx ? `All ${idx} differed. Keep them as clues.` : `${idx-fooledCount} matched. ${fooledCount} differed. Keep both kinds of result.`}</p></> : card && <><div className="activity-card" data-testid="doodle-trick-card"><div className="drawing-paper"><PixelThumb pixels={rasterize(card.doodle)} size={150} title={`${truth?.label}: ${card.tag}`}/><p>{truth?.label} · {friend ? `${friend}’s drawing` : card.tag}</p></div><div className="activity-question"><GuessWindow label={ai} answer={verdict?.classId}/>{verdict&&!friend&&<p className="prediction-token">You predicted: {predicted==="fooled"?"might not match":"might match"}</p>}{!verdict ? <>{!friend&&<div className="reference-choices"><button data-testid="doodle-fool-yes" aria-pressed={predicted==="fooled"} onClick={()=>setPredicted("fooled")}>It might differ</button><button data-testid="doodle-fool-no" aria-pressed={predicted==="not-fooled"} onClick={()=>setPredicted("not-fooled")}>It might match</button></div>}<button className="play-button" data-testid="doodle-guess" disabled={!friend&&predicted===null} onClick={guess}>Guess!</button></> : <div data-testid="doodle-verdict"><div className="reference-choices"><button onClick={()=>check(true)}>Yes, it matches</button><button onClick={()=>check(false)}>No, it differs</button></div>{hint&&<p role="status" className="look-again" style={{alignSelf:"center",textAlign:"center",margin:0}}>Look again: the drawing is {truth?.label}.</p>}</div>}</div></div></>}</div></section>;
  }
  const v = classOf(verdict?.classId);
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3 flex-wrap">
        <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>{friend ? `✏️ ${friend}'s drawings` : "🃏 Concy's tricky cards"} · {Math.min(idx + 1, tray.cards.length)} of {tray.cards.length}</div>
        <div data-testid="doodle-fool-count" style={{ fontWeight: 900, fontSize: 15, color: "#9a3412", background: "#fff7ed", border: "2px solid #fed7aa", borderRadius: 999, padding: "4px 12px" }}>{friend ? `🤔 Tricky: ${fooledCount}` : `🎉 Fooled: ${fooledCount}`}</div>
      </div>
      {friend && !last && idx === 0 && <ConcySays testId="doodle-friend-intro" text={`${friend} drew these for you. Is your AI right?`} />}
      {last && !pending.length && (
        <ConcySays testId="doodle-fool-result" pose={last.fooled ? (friend ? "neutral" : "wave") : friend ? "wave" : "neutral"}
          text={friend
            ? (last.fooled ? `${friend}'s drawing tricked your AI! It's on your Tricky List.` : "Your AI got it right!")
            : `${last.fooled ? "You fooled it! 🎉" : "It knew this one!"} ${last.predicted === null ? "" : (last.predicted === "fooled") === last.fooled ? "You guessed right!" : "Surprise!"}`} />
      )}
      {pending.length > 0 ? (
        <TrickyDecision trial={pending[0]} world={world} ledger={ledger} apply={apply} classOf={classOf} taskId={taskId} aiName={ai} fooled friend={friend} />
      ) : finished ? (
        <ConcySays testId="doodle-fool-done" pose="wave"
          text={friend
            ? (fooledCount > 0 ? `${fooledCount} of ${friend}'s drawings tricked your AI. Next, you teach it!` : `Your AI got all of ${friend}'s drawings right!`)
            : fooledCount > 0 ? `You fooled ${aiIn} ${fooledCount} ${fooledCount === 1 ? "time" : "times"}! Every trick is on your Tricky List.` : "Your AI already knew! Did you teach it upside-down ones?"} />
      ) : card && (
        <div data-testid="doodle-trick-card" style={{ ...CARD, display: "flex", gap: 16, alignItems: "flex-start", flexWrap: "wrap" }}>
          <div className="flex flex-col items-center gap-1">
            <PixelThumb pixels={rasterize(card.doodle)} size={friend ? 150 : 128} ring="#c4b5fd" title={friend ? `${friend}'s drawing` : `a triangle, ${card.tag}`} />
            <span style={{ fontWeight: 800, fontSize: 13, color: MUTED }}>{friend ? `${friend} drew a ${truth?.emoji}` : `a ${truth?.emoji} ${card.tag}`}</span>
          </div>
          <div className="flex flex-col gap-2" style={{ flex: 1, minWidth: 240 }}>
            {!verdict && friend ? (
              <button type="button" data-testid="doodle-guess" onClick={guess} style={BIG}>🔍 Guess</button>
            ) : !verdict ? (
              <>
                <div style={{ fontWeight: 900, fontSize: 16, color: INK }}>Will it fool {aiIn}?</div>
                <div className="flex flex-wrap gap-2">
                  <button type="button" data-testid="doodle-fool-yes" style={{ ...(predicted === "fooled" ? BIG : GHOST), minHeight: 44 }} onClick={() => setPredicted("fooled")}>👍 Yes, it will</button>
                  <button type="button" data-testid="doodle-fool-no" style={{ ...(predicted === "not-fooled" ? BIG : GHOST), minHeight: 44 }} onClick={() => setPredicted("not-fooled")}>👎 No, it won't</button>
                </div>
                <button type="button" data-testid="doodle-guess" disabled={predicted === null} onClick={guess}
                  style={{ ...BIG, ...(predicted === null ? { opacity: 0.45, cursor: "not-allowed", boxShadow: "none" } : {}) }}>🔍 Guess</button>
              </>
            ) : (
              <div className="flex flex-col gap-2" data-testid="doodle-verdict">
                <div style={{ fontWeight: 900, fontSize: 17, color: INK }}>{ai} says: {v?.emoji} {v?.label}</div>
                <div style={{ fontWeight: 800, fontSize: 14, color: MUTED }}>The card is a {truth?.emoji} {truth?.label}. Is {aiIn} right?</div>
                {hint && <div role="status" data-testid="doodle-look-again" style={{ fontWeight: 800, fontSize: 14, color: "#9a3412", background: "#ffedd5", borderRadius: 10, padding: "6px 10px" }}>{hint}</div>}
                <div className="flex flex-wrap gap-2">
                  <button type="button" style={GREEN} onClick={() => check(true)}>✅ Yes, right</button>
                  <button type="button" style={GHOST} onClick={() => check(false)}>❌ No, wrong</button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      <TrialStrip world={world} modelId={model.id} taskId={taskId} classOf={classOf} slots={tray.cards.length} title={friend ? `✏️ ${friend}'s drawings` : "🃏 Your tries"} />
    </div>
  );
}
