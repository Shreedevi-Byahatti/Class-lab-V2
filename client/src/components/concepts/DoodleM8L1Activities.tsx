/**
 * Teach the Machine Lesson 1 ("What Is AI?", doodle-l1-meet-ai): the hands-on
 * turns, all in ActivityFrame so every one reads the same way.
 *
 *   m8l1-make-examples       drag each name under its drawing = one example (x2)
 *   m8l1-steps-or-examples   four single items (a step, or one drawing with its name): drag each into its answer box
 *   m8l1-ask                 drag a new drawing into the REAL picture AI, check its answer (x3)
 *   m8l1-check-answers       three new drawings, the REAL answers: fits or not?
 *
 * Every picture-AI answer is computed at render time by the prepared model
 * (doodle-l1-teacher, k = 1, lib/doodle/liveMatch). Nothing here types an
 * answer in; m8l1Activities.test.ts pins what the model really says.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject } from "react";
import { vary, type Doodle } from "@/lib/trainer/raster";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { ASK_REFS, CHECK_DRAWINGS, askPictureAI, type Shape } from "@/lib/doodle/m8l1Activities";
import { ActivityFrame, Choice, Drawing, NameTag, type HintTone } from "./ActivityFrame";
import { TagPiece } from "./DragMatch";
import { DropBox, NameSlot, UsedSpot, useDragDrop } from "./useDragDrop";
import { AiBox } from "./DoodleM8L2Diagrams";

type Props = { onDone: () => void; projectId?: string };
const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const name = (c: string) => SHAPE_NAME[c] ?? c;

/** The frame's feedback line: null until there is feedback (the how-to is shown, not written). */
const useHint = () => useState<{ tone: HintTone; text: string } | null>(null);
const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }

/* ── 1 · make two examples ─────────────────────────────────────────────── */
// Display: the two drawings, each with the drop place for its name. Options: the two name tags.
const PAIRS: { id: Shape; doodle: Doodle }[] = [
  { id: "circle", doodle: vary(CIRCLE, 5108, KID_HAND) },
  { id: "triangle", doodle: vary(TRIANGLE, 5116, KID_HAND) },
];
const TAG_ORDER: Shape[] = ["triangle", "circle"];
function MakeExamples({ onDone }: Props) {
  // pieceId (a name) → targetId (a drawing); a name stays only under its own drawing
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [hint, setHint] = useHint();
  const count = Object.keys(placed).length;
  const done = count === PAIRS.length;
  const drop = (pieceId: string, targetId: string) => {
    if (placed[pieceId]) return;
    if (pieceId !== targetId) { setHint({ tone: "again", text: "Look again. That name doesn't fit this drawing." }); return; }
    const next = { ...placed, [pieceId]: targetId };
    setPlaced(next);
    if (Object.keys(next).length === PAIRS.length) { setHint({ tone: "right", text: "Two examples! A picture + its right name." }); onDone(); }
    else setHint({ tone: "right", text: "That's one example! Now the other name." });
  };
  const dd = useDragDrop({ onDrop: drop, demoPiece: count === 0 ? TAG_ORDER[0] : null, onMiss: () => setHint({ tone: "hint", text: "Drop it on a dashed box under a drawing." }) });
  return (
    <ActivityFrame task="Match each drawing to its name" step={Math.min(count + 1, PAIRS.length)} of={PAIRS.length} hint={hint}
      instruction={done ? "Two examples: each drawing with its right name." : "Drag each name under its drawing."}
      options={done ? null : TAG_ORDER.map((n) => placed[n] ? <UsedSpot key={n} width={150} height={60} />
        : <div key={n} {...dd.piece(n, name(n))} className="rounded-2xl"><TagPiece text={name(n)} /></div>)}>
      <div className="flex justify-center" style={{ gap: "clamp(24px, 5vw, 64px)" }}>
        {PAIRS.map((p) => (
          <span key={p.id} className="inline-flex flex-col items-center gap-3">
            <Drawing doodle={p.doodle} size="min(170px, 22vh)" label={`a drawing of a ${p.id}`} ring={placed[p.id] ? "#10b981" : undefined} />
            <NameSlot {...dd.target(p.id, `the ${p.id} drawing`)} hot={dd.over === p.id || (!!dd.picked && !dd.dragging && !placed[p.id])} holding={placed[p.id] ? <TagPiece text={name(p.id)} /> : undefined} />
          </span>
        ))}
      </div>
      {dd.ghost((id) => <TagPiece text={name(id)} />)}
      {dd.demo}
    </ActivityFrame>
  );
}

/* ── 2 · steps, or examples? ───────────────────────────────────────────── */
// Four single items, each ONE thing: a step someone wrote, or one drawing with its
// name. They sit on the board; the two answers are drop boxes in the answer bar.
type SortItem = { id: string; kind: "steps" | "examples"; step?: string; shape?: Shape; seed?: number };
const SORT_ITEMS: SortItem[] = [
  { id: "step-pencil", kind: "steps", step: "Click the pencil" },
  { id: "example-circle", kind: "examples", shape: "circle", seed: 5120 },
  { id: "step-red", kind: "steps", step: "Click red" },
  { id: "example-triangle", kind: "examples", shape: "triangle", seed: 5123 },
];
const ITEM = 132;
function SortItemView({ item }: { item: SortItem }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl bg-white" style={{ width: ITEM, height: ITEM, padding: 10, border: "3px solid #cbd5e1", boxShadow: "0 4px 0 #e2e8f0" }}>
      {item.kind === "steps" ? (
        <span className="grid place-items-center rounded-xl font-extrabold text-center" style={{ width: "100%", minHeight: 64, padding: "8px 10px", fontSize: "var(--play-a, 14px)", lineHeight: 1.2, color: "#ffffff", background: "#2563eb" }}>{item.step}</span>
      ) : (
        <>
          <Drawing doodle={vary(item.shape === "circle" ? CIRCLE : TRIANGLE, item.seed!, KID_HAND)} size={68} label={`a drawing named ${name(item.shape!)}`} />
          <NameTag name={name(item.shape!)} />
        </>
      )}
    </div>
  );
}
/** A sorted item inside its tray: smaller, but its words stay on the type scale (a zoomed
 *  copy shrank them to about 10px). */
const SortedTile = ({ item }: { item: SortItem }) => (
  <span aria-label="a sorted item" className="flex flex-col items-center justify-center gap-1 rounded-xl bg-white" style={{ width: 104, height: 96, padding: 6, border: "3px solid #cbd5e1" }}>
    {item.kind === "steps" ? (
      <span className="grid place-items-center rounded-lg font-extrabold text-center" style={{ width: "100%", minHeight: 56, padding: "6px 8px", fontSize: 14, lineHeight: 1.2, color: "#ffffff", background: "#2563eb" }}>{item.step}</span>
    ) : (
      <>
        <Drawing doodle={vary(item.shape === "circle" ? CIRCLE : TRIANGLE, item.seed!, KID_HAND)} size={44} label={`a drawing named ${name(item.shape!)}`} />
        <span className="font-extrabold" style={{ fontSize: 14, color: "#1e293b" }}>{name(item.shape!)}</span>
      </>
    )}
  </span>
);
function StepsOrExamples({ onDone }: Props) {
  // itemId → the answer box it is in; an item stays only in the box it belongs to
  const [placed, setPlaced] = useState<Record<string, string>>({});
  const [hint, setHint] = useHint();
  const count = Object.keys(placed).length;
  const drop = (pieceId: string, targetId: string) => {
    const item = SORT_ITEMS.find((c) => c.id === pieceId);
    if (!item || placed[pieceId]) return;
    if (item.kind !== targetId) { setHint({ tone: "again", text: item.kind === "steps" ? "Look again. Someone wrote this step." : "Look again. This is a drawing with its name." }); return; }
    const next = { ...placed, [pieceId]: targetId };
    setPlaced(next);
    if (Object.keys(next).length === SORT_ITEMS.length) { setHint({ tone: "right", text: "All sorted! Steps tell a computer what to do. Examples teach an AI." }); onDone(); }
    else setHint({ tone: "right", text: item.kind === "steps" ? "Yes! A step someone wrote, like your coding." : "Yes! An example: a drawing and its name." });
  };
  const loose = SORT_ITEMS.filter((c) => !placed[c.id]);
  const dd = useDragDrop({ onDrop: drop, demoPiece: count === 0 ? loose[0]?.id : null, onMiss: () => setHint({ tone: "hint", text: "Drop it in one of the two boxes." }) });
  const box = (id: "steps" | "examples", icon: string, label: string) => (
    <DropBox key={id} {...dd.target(id, label)} icon={icon} label={label} hot={dd.over === id || (!!dd.picked && !dd.dragging)} holding={SORT_ITEMS.some((c) => placed[c.id] === id)}>
      {SORT_ITEMS.filter((c) => placed[c.id] === id).map((c) => <SortedTile key={c.id} item={c} />)}
    </DropBox>
  );
  return (
    <ActivityFrame task="Steps, or examples?" step={Math.min(count + 1, SORT_ITEMS.length)} of={SORT_ITEMS.length} hint={hint}
      instruction={count === SORT_ITEMS.length ? "All sorted." : "Drag each one into the right box."}
      options={count === SORT_ITEMS.length ? null : SORT_ITEMS.map((c) => placed[c.id]
        // a sorted item leaves an empty place, so the others never move under the child's finger
        ? <span key={c.id} aria-hidden className="rounded-2xl" style={{ width: ITEM, height: ITEM, border: "3px dashed #e2e8f0" }} />
        : <div key={c.id} {...dd.piece(c.id, c.kind === "steps" ? `the step ${c.step}` : `a drawing named ${name(c.shape!)}`)} className="rounded-2xl"><SortItemView item={c} /></div>)}>
      <div className="flex justify-center" style={{ gap: "clamp(20px, 4vw, 48px)" }}>
        {box("steps", "👣", "Steps to follow")}{box("examples", "🖼️", "Examples to learn from")}
      </div>
      {dd.ghost((id) => <SortItemView item={SORT_ITEMS.find((c) => c.id === id)!} />)}
      {dd.demo}
    </ActivityFrame>
  );
}

type Fit = "fits" | "not" | "unsure";
const FIT_CHOICES: { id: Fit; label: string }[] = [{ id: "fits", label: "👍 Fits" }, { id: "not", label: "👎 Does not fit" }, { id: "unsure", label: "🤚 Not sure" }];
/* ── 3 · ask the picture AI, then check ───────────────────────────────── */
// Deck slide 11, "Watch it answer. Then you check.", done twice: the child
// drags a NEW drawing into the picture AI (display), GUESSES what it will say (never
// marked: a guess is a guess), it answers for real, and the child checks the answer
// (options). Every answer fits; step 5 shows a wrong one.
function AiArrow() {
  return <svg aria-hidden width="64" height="36" viewBox="0 0 64 36"><line x1="4" y1="18" x2="46" y2="18" stroke="#E8731A" strokeWidth="8" strokeLinecap="round" /><path d="M42 4 L62 18 L42 32 Z" fill="#E8731A" /></svg>;
}
function AskPictureAI({ onDone }: Props) {
  const cards = useMemo(() => ASK_REFS.map((ref) => ({ ref, card: packCardRef(ref) })), []);
  const answers = useMemo(() => cards.map((c) => (c.card ? askPictureAI(c.card.doodle) : null)), [cards]);
  const [shown, setShown] = useState<string | null>(null);
  const [guess, setGuess] = useState<Shape | null>(null);
  const [looking, setLooking] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [fit, setFit] = useState<{ pick: Fit; right: boolean } | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const done = checked.length === cards.length;
  const k = cards.findIndex((c) => c.ref === shown);
  const answer = k >= 0 ? answers[k] : null;
  const drop = (pieceId: string) => {
    if (shown || done) return;
    setShown(pieceId); setGuess(null); setFit(null); setHint(null);
  };
  const guessIt = (g: Shape) => {
    if (!shown || guess) return;
    setGuess(g); setLooking(true);
    later(() => { setLooking(false); setHint({ tone: "hint", text: `You guessed ${name(g)}. Now look at the drawing.` }); }, 1100, timer);
  };
  const dd = useDragDrop({ onDrop: drop, demoPiece: !shown && checked.length === 0 ? cards[0].ref : null, onMiss: () => setHint({ tone: "hint", text: "Drop it in the dashed box, next to the picture AI." }) });
  if (cards.some((c) => !c.card) || answers.some((a) => !a)) return <div role="note">The new drawings are missing.</div>;
  const check = (f: Fit) => {
    if (!shown || !guess || looking || fit?.right) return;
    // "Not sure" is one of the three checker signals the lesson teaches: never marked wrong
    if (f === "unsure") { setFit(null); setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); return; }
    const truth = cards[k].card!.classId;
    const fits = answer === truth;
    const right = (f === "fits") === fits;
    setFit({ pick: f, right });
    if (!right) { setHint({ tone: "again", text: `Look again. Is this drawing a ${truth}? It said ${name(answer!)}.` }); return; }
    setHint({ tone: "right", text: fits ? `You checked it. ${name(answer!)} fits!` : `You checked it. ${name(answer!)} does not fit!` });
    later(() => {
      const n = [...checked, shown];
      setChecked(n);
      // the last one stays in the picture AI: an empty spot would invite a fourth
      if (n.length === cards.length) { setHint({ tone: "right", text: "You asked it twice and checked every answer." }); onDone(); }
      else { setShown(null); setGuess(null); setFit(null); setHint(null); }
    }, 1300, timer);
  };
  const shownCard = k >= 0 ? cards[k].card! : null;
  const slotHot = dd.over === "ai" || (!!dd.picked && !dd.dragging);
  return (
    <ActivityFrame task="Ask the picture AI" step={Math.min(checked.length + 1, cards.length)} of={cards.length} hint={hint}
      instruction={done ? undefined : !shown ? "Drag a new drawing into the picture AI." : !guess ? "What will it say? Tap your guess." : looking ? "The picture AI is looking at it…"
        : `It says ${name(answer!)}. Look at the drawing. Does it fit?`}
      options={done ? null : shown && !guess
        ? (["circle", "triangle"] as Shape[]).map((g) => <Choice key={g} testId={`guess-${g}`} onClick={() => guessIt(g)}>🤔 {name(g)}</Choice>)
        : shown
        ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} disabled={looking} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}>{c.label}</Choice>)
        : cards.map((c, i) => checked.includes(c.ref)
          // a checked drawing stays in its own spot as its result, so nothing moves under
          // the child's finger and the display never grows
          ? <span key={c.ref} data-testid="ask-result" className="relative rounded-2xl" style={{ width: 128, height: 128 }}>
              <span style={{ opacity: 0.45 }}><Drawing doodle={c.card!.doodle} size={128} ring="#10b981" label="a checked drawing" /></span>
              <span className="absolute left-1/2 -translate-x-1/2 rounded-full bg-white font-extrabold whitespace-nowrap" style={{ bottom: 8, padding: "3px 10px", fontSize: "var(--play-a, 14px)", color: "#065f46", border: "2px solid #10b981" }}>✅ {name(answers[i]!)}</span>
            </span>
          : <div key={c.ref} {...dd.piece(c.ref, `new drawing ${i + 1}`)} className="rounded-2xl"><Drawing doodle={c.card!.doodle} size={128} label={`new drawing ${i + 1}`} /></div>)}>
      {done ? (
        <div data-testid="ask-results" className="flex gap-4">
          {cards.map((c, j) => (
            <span key={c.ref} className="inline-flex flex-col items-center gap-2 rounded-2xl bg-white" style={{ padding: 10, border: "3px solid #10b981" }}>
              <Drawing doodle={c.card!.doodle} size="min(120px, 15vh)" label={`new drawing ${j + 1}`} />
              <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "#065f46" }}>✅ It said {name(answers[j]!)}</span>
            </span>
          ))}
        </div>
      ) : (
      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-5">
          <div {...dd.target("ai", "the picture AI")} data-testid="ai-slot" className="grid place-items-center rounded-3xl"
            style={{ width: "min(196px, 24vh)", height: "min(196px, 24vh)", border: `3px ${shownCard || slotHot ? "solid" : "dashed"} ${slotHot ? "#1e293b" : shownCard ? "#cbd5e1" : "#94a3b8"}`, background: slotHot ? "#f1f5f9" : "#f8fafc" }}>
            {shownCard ? <Drawing doodle={shownCard.doodle} size="min(170px, 21vh)" label="the new drawing" />
              : <span className="font-bold text-center" style={{ alignSelf: "start", fontSize: "var(--play-a, 14px)", color: "#94a3b8", padding: "14px 12px 0" }}>Drop a new drawing here</span>}
          </div>
          <AiArrow />
          <div data-testid="ai-answer">
            <AiBox width="min(250px, 30vh)" lit={!!answer && !!guess && !looking}
              screen={!shown ? null : !guess ? <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span> : looking ? <span className="font-extrabold" style={{ fontSize: 24, color: "#64748b", letterSpacing: 4 }}>…</span>
                : <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: "#64748b" }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: "#1e293b" }}>{name(answer!)}</strong></span>} />
          </div>
        </div>
      </div>
      )}
      {dd.ghost((id) => { const c = cards.find((x) => x.ref === id)!; return <Drawing doodle={c.card!.doodle} size={128} label="a new drawing" />; })}
      {dd.demo}
    </ActivityFrame>
  );
}

/* ── 4 · find the wrong answer, then decide ────────────────────────────── */
// The same display as "Ask the picture AI" (a drawing → the picture AI's answer),
// so the child already knows how to read it. Options: the three checker signals.
// When an answer does not fit, the child is the person in charge: they give the drawing
// its right name (drag a tag onto it), the "decide" of "people are in charge".
function CheckAnswers({ onDone }: Props) {
  const answers = useMemo(() => CHECK_DRAWINGS.map((d) => askPictureAI(d.doodle)), []);
  const [i, setI] = useState(0);
  const [fit, setFit] = useState<{ pick: Fit; right: boolean } | null>(null);
  const [fixing, setFixing] = useState(false);
  const [fixed, setFixed] = useState<Record<string, Shape>>({});
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const done = i >= CHECK_DRAWINGS.length;
  const d = CHECK_DRAWINGS[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const answer = answers[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const truthFits = answer === d.truth;
  const next = () => later(() => {
    const n = i + 1;
    setI(n); setFit(null); setFixing(false);
    if (n >= CHECK_DRAWINGS.length) { setHint({ tone: "right", text: "You found the wrong one and said the right name. It can be wrong about any drawing, so check every one." }); onDone(); }
    else setHint(null);
  }, 1200, timer);
  const drop = (pieceId: string) => {
    if (!fixing || fixed[d.id]) return;
    if (pieceId !== d.truth) { setHint({ tone: "again", text: "Look again. Is it a circle or a triangle?" }); return; }
    setFixed({ ...fixed, [d.id]: d.truth });
    setHint({ tone: "right", text: `You decided: ${name(d.truth)}. Its answer was wrong.` });
    next();
  };
  const dd = useDragDrop({ onDrop: drop, demoPiece: null, onMiss: () => setHint({ tone: "hint", text: "Drop the name on the dashed box under the drawing." }) });
  if (answers.some((a) => !a)) return <div role="note">The picture AI is missing.</div>;
  const check = (f: Fit) => {
    if (done || fit?.right) return;
    // "Not sure" is one of the three checker signals the lesson teaches: never marked wrong
    if (f === "unsure") { setFit(null); setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); return; }
    const right = (f === "fits") === truthFits;
    setFit({ pick: f, right });
    if (!right) { setHint({ tone: "again", text: `Look again. Is this drawing really a ${answer}?` }); return; }
    if (truthFits) { setHint({ tone: "right", text: "Right! It fits." }); next(); return; }
    setHint({ tone: "right", text: "Right! It does not fit. You are in charge now." });
    setFixing(true);
  };
  const TAGS: Shape[] = ["circle", "triangle"];
  return (
    <ActivityFrame task="Find the wrong answer" step={Math.min(i + 1, CHECK_DRAWINGS.length)} of={CHECK_DRAWINGS.length} hint={hint}
      instruction={done ? "You found the wrong answer and said the right name." : fixing ? "You decide. Drag the right name under the drawing." : `Drawing ${i + 1}: it says ${name(answer!)}. Does it fit?`}
      options={done ? null : fixing
        ? TAGS.map((n) => fixed[d.id] === n ? <UsedSpot key={n} width={150} height={60} /> : <div key={n} {...dd.piece(n, name(n))} className="rounded-2xl"><TagPiece text={name(n)} /></div>)
        : FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}>{c.label}</Choice>)}>
      {done ? (
        <div data-testid="check-results" className="flex gap-4">
          {CHECK_DRAWINGS.map((c, k) => { const ok = answers[k] === c.truth; return (
            <span key={c.id} className="inline-flex flex-col items-center gap-2 rounded-2xl bg-white" style={{ padding: 10, border: `3px solid ${ok ? "#10b981" : "#f59e0b"}` }}>
              <Drawing doodle={c.doodle} size="min(120px, 15vh)" label={`drawing ${k + 1}`} />
              <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: ok ? "#065f46" : "#92400e" }}>{ok ? `✅ It said ${name(answers[k]!)}` : `✋ You decided: ${name(c.truth)}`}</span>
            </span>
          ); })}
        </div>
      ) : (
        <div className="flex items-center gap-5">
          <span className="inline-flex flex-col items-center gap-3">
            <span className="grid place-items-center rounded-3xl" style={{ width: "min(196px, 24vh)", height: "min(196px, 24vh)", border: "3px solid #cbd5e1", background: "#f8fafc" }}>
              <Drawing doodle={d.doodle} size="min(170px, 21vh)" label={`Drawing ${i + 1}`} />
            </span>
            {fixing ? <NameSlot {...dd.target("fix", "the drawing's name")} hot={dd.over === "fix" || (!!dd.picked && !dd.dragging && !fixed[d.id])} holding={fixed[d.id] ? <TagPiece text={name(fixed[d.id])} /> : undefined} /> : null}
          </span>
          <AiArrow />
          <div data-testid="ai-answer">
            <AiBox width="min(250px, 30vh)" lit screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: "#64748b" }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: "#1e293b", textDecoration: fixing ? "line-through" : undefined }}>{name(answer!)}</strong></span>} />
          </div>
        </div>
      )}
      {dd.ghost((id) => <TagPiece text={name(id)} />)}
    </ActivityFrame>
  );
}

export const DOODLE_M8L1_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l1-make-examples": MakeExamples,
  "m8l1-steps-or-examples": StepsOrExamples,
  "m8l1-ask": AskPictureAI,
  "m8l1-check-answers": CheckAnswers,
};
/** Interactions drawn in ActivityFrame: the panel shows its locked Next, not "Give it a try". */
export const FRAMED_ACTIVITIES: ReadonlySet<string> = new Set(Object.keys(DOODLE_M8L1_ACTIVITIES));
