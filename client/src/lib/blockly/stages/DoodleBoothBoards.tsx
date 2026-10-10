/**
 * Lesson 7 "Be the booth's human checker" (docs/ai-studio/g1-2/l3-l7-variety-outline.md):
 *
 *   route  a mixed delivery (Concy's prepared pictures, each with a known true
 *          place): Guess shows the AI's REAL answer, the child sends the
 *          picture to one of the booth's three places, and for a taught shape
 *          checks whether the answer was right.
 *   guide  the booth guide, built from the child's own routes (no new record:
 *          it is derived from their trials every time it is shown).
 *
 * A wrong route is explained from the picture itself, never by forcing a wrong
 * answer. The one "pretend visitor" card shows the answer the AI really gave.
 */
import { useEffect, useMemo, useState } from "react";
import { rasterize } from "@/lib/trainer/raster";
import { classify, type Verdict } from "@/lib/trainer/engine";
import { inputHash } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { getPack } from "@/lib/trainer/packs";
import { addCard, recordTrial, seedPrepared } from "@/lib/doodle/ledger";
import { roleForNewTrial, type DoodleWorld } from "@/lib/doodle/fold";
import type { Judgment, Trial } from "@/lib/doodle/types";
import { useDoodleWorld } from "@/components/concepts/DoodleRecordDiagrams";
import { PlayPrompt, GuessWindow, ShapePicture } from "./DoodlePlay";
import { CARD, ConcySays, BIG, PixelThumb, aiNameFor, benchOwner, cardPixels, modelExamples, type ModeProps } from "./DoodleBenchKit";

export type Place = "taught" | "outside" | "ask";
export const PLACE_LABEL: Record<Place, string> = {
  taught: "One of its taught shapes",
  outside: "Not one of its shapes",
  ask: "Too unclear: ask the maker",
};
/** The true place of a prepared delivery card (packs.ts "doodle-l7-delivery"). */
export function truePlace(classId: string, classOrder: string[]): Place {
  return classOrder.includes(classId) ? "taught" : classId === "unclear" ? "ask" : "outside";
}
/** Why that place does not fit THIS picture: read from the picture, never
 *  from the AI. `null` when the place fits. */
export function routeHint(tag: string, classId: string, place: Place, classOrder: string[], emojiOf: (id: string) => string): string | null {
  const truth = truePlace(classId, classOrder);
  if (place === truth) return null;
  const shapes = classOrder.map(emojiOf).join(" and ");
  if (truth === "taught") return place === "outside" ? `This is a ${emojiOf(classId)}. It is one of its taught shapes.` : `You can tell what this is. It is a ${emojiOf(classId)}.`;
  if (truth === "ask") return "Can you tell what it was meant to be? The maker can.";
  // outside
  const why = tag === "star" ? "A star has 5 points." : tag === "cloud" ? "A cloud is bumpy all round." : tag === "heart" ? "A heart has a dip at the top." : "It is a different shape.";
  return place === "taught" ? `${why} Its shapes are ${shapes}.` : `You can tell this is a ${tag}. It is not one of its shapes.`;
}
const JUDGMENT_PLACE: Partial<Record<Judgment, Place>> = { matches: "taught", "not-what-i-drew": "taught", neither: "outside", unclear: "ask" };

/* ── route: the mixed delivery ─────────────────────────────────────────── */
export function RouteBoard({ config, ledger, world, apply, classOrder, classOf, win, setNote, taskId }: ModeProps) {
  const pack = getPack(config.tray ?? "")!;
  const model = world.currentModel;
  const examples = useMemo(() => modelExamples(world), [world]);
  const tries = model ? (world.trialsByModel.get(model.id) ?? []).filter((t) => t.taskId === taskId && t.lessonId === ledger.lessonId) : [];
  const doneCards = new Set(tries.flatMap((t) => { const c = t.cardId ? world.cards.get(t.cardId) : undefined; return c?.pack?.id === pack.id ? [c.pack.cardId] : []; }));
  const card = pack.cards.find((c) => !doneCards.has(c.id));
  const [verdict, setVerdict] = useState<Verdict | null>(null);
  const [place, setPlace] = useState<Place | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [visitor, setVisitor] = useState<string | null>(null);
  // a wrong ✓/✗ on the answer: its own hint, so the place buttons stay closed
  const [checkHint, setCheckHint] = useState<string | null>(null);
  const ai = aiNameFor(benchOwner(world, config.mode));
  const emojiOf = (id: string) => classOf(id)?.emoji ?? id;
  const pixels = useMemo(() => (card ? rasterize(card.doodle) : null), [card]);
  useEffect(() => { win(!card); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [!card]);
  const reset = () => { setVerdict(null); setPlace(null); setHint(null); setVisitor(null); setCheckHint(null); };

  if (!model || examples.length === 0) {
    const practice = getPack("doodle-practice");
    return <div style={{ ...CARD, display: "flex", flexDirection: "column", gap: 12 }} data-testid="doodle-catch-up">
      <ConcySays text="No AI yet. Try my practice AI." />
      <button type="button" data-testid="doodle-use-practice" style={{ ...BIG, alignSelf: "flex-start" }} onClick={() => { if (practice) apply(seedPrepared(ledger, practice, classOrder)); }}>🧠 Use Concy's practice AI</button>
    </div>;
  }
  if (!card || !pixels) return <section className="play-stage" data-testid="doodle-route-done">
    <PlayPrompt done={pack.cards.length} total={pack.cards.length}>The delivery is sorted</PlayPrompt>
    <GuideView world={world} lessonId={ledger.lessonId} tasks={[taskId]} compact />
  </section>;

  const truth = truePlace(card.classId, classOrder);
  const record = (judgment: Judgment, corrected: string | null) => {
    if (!verdict) return;
    const c = apply(addCard(ledger, { source: "prepared", drawnAs: truth === "taught" ? "test" : "outside", intendedClassId: truth === "taught" ? card.classId : null, pack: { id: pack.id, cardId: card.id }, b64: packPixels(pixels) }));
    if (!c) return;
    const made = c.ledger.cards.find((x) => x.id === c.id)!;
    apply(recordTrial(c.ledger, { modelId: model.id, cardId: c.id, inputHash: inputHash(pixels), returned: verdict.classId, judgment, corrected, role: roleForNewTrial(world, made, classOrder, inputHash(pixels)), taskId }));
    reset();
  };
  const send = (p: Place) => {
    setPlace(p);
    const h = routeHint(card.tag ?? "picture", card.classId, p, classOrder, emojiOf);
    setHint(h);
    // a pretend visitor sees the AI's REAL answer for a picture sent to the wrong place
    setVisitor(h && truth !== "taught" && p === "taught" && verdict ? verdict.classId : null);
    if (h) return;
    if (p === "outside") record("neither", null);
    if (p === "ask") record("unclear", null);
  };
  const checkAnswer = (saysRight: boolean) => {
    if (!verdict) return;
    const right = verdict.classId === card.classId;
    if (saysRight !== right) { setCheckHint(right ? `Look again. It said ${emojiOf(verdict.classId)} for a ${emojiOf(card.classId)}.` : `Look again. It said ${emojiOf(verdict.classId)}, but this is a ${emojiOf(card.classId)}.`); return; }
    record(right ? "matches" : "not-what-i-drew", right ? null : card.classId);
  };

  const step = doneCards.size;
  return <section className="play-stage" data-testid="doodle-route">
    <PlayPrompt done={step} total={pack.cards.length}>{!verdict ? "A delivery for your booth" : place === "taught" && !hint ? "Is its answer right?" : "Where does it go?"}</PlayPrompt>
    <div className="activity-card">
      <div className="drawing-paper"><PixelThumb pixels={pixels} size={170} title="A picture from the delivery" /></div>
      <div className="activity-question">
        <GuessWindow label={ai} answer={verdict?.classId} />
        {!verdict && <button type="button" data-testid="doodle-guess" className="play-button" onClick={() => {
          const v = classify(examples, classOrder, pixels, 1);
          if (!v) { setNote("The picture tool gave no result this time."); return; }
          setVerdict(v); setNote(null);
        }}>Guess!</button>}
        {verdict && (place !== "taught" || hint) && <div className="route-places">
          {(["taught", "outside", "ask"] as Place[]).map((p) => <button key={p} type="button" data-testid={`route-${p}`} aria-pressed={place === p} className={`play-button ${place === p && !hint ? "" : "secondary"}`} onClick={() => send(p)}>{p === "taught" ? `${classOrder.map(emojiOf).join(" ")} ` : p === "outside" ? "🚫 " : "❓ "}{PLACE_LABEL[p]}</button>)}
        </div>}
        {verdict && place === "taught" && !hint && <div className="activity-actions">
          <button type="button" className="play-button yes" data-testid="route-right" onClick={() => checkAnswer(true)}>✓ Right</button>
          <button type="button" className="play-button secondary" data-testid="route-wrong" onClick={() => checkAnswer(false)}>✗ Wrong</button>
        </div>}
        {hint && <div className="look-again" role="status" data-testid="route-hint">{hint}</div>}
        {checkHint && <div className="look-again" role="status" data-testid="route-check-hint">{checkHint}</div>}
        {visitor && <div className="route-visitor" data-testid="route-visitor">Pretend visitor: the AI would tell them “{classOf(visitor)?.label ?? visitor}”.</div>}
      </div>
    </div>
  </section>;
}

/* ── the booth guide ───────────────────────────────────────────────────── */
function guideTries(world: DoodleWorld, lessonId: string, tasks: string[]): Trial[] {
  const model = world.currentModel;
  if (!model) return [];
  return (world.trialsByModel.get(model.id) ?? []).filter((t) => t.lessonId === lessonId && tasks.includes(t.taskId ?? "")).sort((x, y) => x.at - y.at);
}
export function GuideView({ world, lessonId, tasks, compact }: { world: DoodleWorld; lessonId: string; tasks: string[]; compact?: boolean }) {
  const tries = guideTries(world, lessonId, tasks);
  const use = tries.filter((t) => JUDGMENT_PLACE[t.judgment] === "taught");
  const ask = tries.filter((t) => JUDGMENT_PLACE[t.judgment] === "outside" || JUDGMENT_PLACE[t.judgment] === "ask");
  if (!tries.length) return <p className="reference-explanation" data-testid="doodle-guide-empty">Your guide fills in after the delivery.</p>;
  const size = compact ? 52 : 60;
  const item = (t: Trial) => {
    const card = t.cardId ? world.cards.get(t.cardId) : undefined;
    return <div key={t.id} className="guide-item">
      <PixelThumb pixels={card ? cardPixels(card) : null} size={size} title="A booth picture" />
      {JUDGMENT_PLACE[t.judgment] === "taught"
        ? <span className="guide-said">said <ShapePicture kind={t.returned} label={`AI said ${t.returned}`} /> {t.judgment === "matches" ? "✓" : "✗"}</span>
        : <span className="guide-said">{t.judgment === "unclear" ? "Ask the maker" : "Not its shape"}</span>}
    </div>;
  };
  return <div className="booth-guide" data-testid="doodle-booth-guide">
    <section><h3>Use it for these, and check every answer</h3><div className="guide-items">{use.map(item)}</div></section>
    <section><h3>Ask us about these</h3><div className="guide-items">{ask.map(item)}</div></section>
  </div>;
}
export function GuideBoard({ config, ledger, world, win }: ModeProps) {
  const tasks = config.fromTask ?? [];
  const [up, setUp] = useState(false);
  useEffect(() => { win(up); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [up]);
  const any = guideTries(world, ledger.lessonId, tasks).length > 0;
  return <section className="play-stage" data-testid="doodle-guide">
    <PlayPrompt>{up ? "Your booth guide is up" : "Build your booth guide"}</PlayPrompt>
    <GuideView world={world} lessonId={ledger.lessonId} tasks={tasks} />
    {any && !up && <div className="guide-actions"><button type="button" className="play-button" data-testid="doodle-guide-up" onClick={() => setUp(true)}>Put up my guide</button></div>}
  </section>;
}
/** Recap diagram: the child's booth guide on the lesson's last slides. */
export function GuideDiagram({ projectId, title }: { projectId?: string; title?: string }) {
  const world = useDoodleWorld(projectId);
  return <section className="play-stage reference-scene reference-recap"><PlayPrompt>{title ?? "Your booth guide"}</PlayPrompt><div className="reference-space">{projectId ? <GuideView world={world} lessonId={projectId} tasks={["mixed-delivery", "mystery-drawings"]} /> : null}</div></section>;
}
