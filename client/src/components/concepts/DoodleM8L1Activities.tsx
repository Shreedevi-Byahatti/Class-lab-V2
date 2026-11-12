/**
 * Teach the Machine Lesson 1 ("What Is AI?", doodle-l1-meet-ai): the hands-on
 * turns, built from the play template library (components/templates) and its
 * parts, so every one reads the same way and nothing is dragged (Suneet 2026-11-12).
 *
 *   m8l1-make-examples       MatchLinks: tap each drawing, then its name = one example (x2)
 *   m8l1-steps-or-examples   RoundChoice: one item a round (a step, or one drawing with its name), tap its box
 *   m8l1-ask                 tap a new drawing to put it in the REAL picture AI, guess, check its answer (x3)
 *   m8l1-check-answers       three new drawings, the REAL answers: fits or not? tap the right name to fix one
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
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { FlowArrow, GroupLabel, Ink, PlayTile } from "./PlayBoard";
import { MatchLinks, RoundChoice } from "@/components/templates";
import { TemplateTile } from "@/components/templates/parts";

type Props = { onDone: () => void; projectId?: string };
const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const name = (c: string) => SHAPE_NAME[c] ?? c;

/** The frame's feedback line: null until there is feedback (the how-to is shown, not written). */
const useHint = () => useState<{ tone: HintTone; text: string } | null>(null);
const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }

/** The machine and what it says: the board's one picture of the picture AI. */
function AiAnswer({ said, looking, waiting, struck }: { said: Shape | null; looking?: boolean; waiting?: boolean; struck?: boolean }) {
  return (
    <div data-testid="ai-answer">
      <AiBox width={170} lit={!!said && !looking}
        screen={looking ? <span className="font-extrabold" style={{ fontSize: 24, color: "var(--play-muted)", letterSpacing: 4 }}>…</span>
          : said ? <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: "var(--play-muted)" }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: "var(--play-ink)", textDecoration: struck ? "line-through" : undefined }}>{name(said)}</strong></span>
          : waiting ? <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span> : null} />
    </div>
  );
}
/** The drawing in the picture AI (or the empty place for one), as a tile: the board's input. */
function InputTile({ doodle, label, mark }: { doodle: Doodle | null; label: string; mark?: "right" | "wrong" }) {
  return (
    <PlayTile testId="ai-slot" name={doodle ? label : undefined} mark={mark}>
      {doodle ? <Ink doodle={doodle} size={96} label={label} /> : <span className="grid place-items-center font-bold text-center" style={{ width: 96, height: 96, fontSize: 12, color: "var(--play-muted)" }}>Tap a drawing</span>}
    </PlayTile>
  );
}

/* ── 1 · make two examples (MatchLinks) ────────────────────────────────── */
const PAIRS: { id: Shape; doodle: Doodle }[] = [
  { id: "circle", doodle: vary(CIRCLE, 5108, KID_HAND) },
  { id: "triangle", doodle: vary(TRIANGLE, 5116, KID_HAND) },
];
const TAG_ORDER: Shape[] = ["triangle", "circle"];
function MakeExamples({ onDone }: Props) {
  return (
    <MatchLinks task="Match each drawing to its name" instruction="Tap a drawing, then tap its name." doneInstruction="Two examples: each drawing with its right name."
      left={PAIRS.map((p) => ({ id: p.id, contents: [{ type: "doodle", value: p.doodle, alt: `a drawing of a ${p.id}` }] }))}
      right={TAG_ORDER.map((n) => ({ id: `name-${n}`, contents: [{ type: "text", value: name(n) }] }))}
      pairs={{ circle: "name-circle", triangle: "name-triangle" }}
      wrongText={{ circle: "Look again. That name doesn't fit this drawing.", triangle: "Look again. That name doesn't fit this drawing." }}
      rightText="That's one example! Now the other one." doneText="Two examples! A picture + its right name." onDone={onDone} />
  );
}

/* ── 2 · steps, or examples? (RoundChoice) ─────────────────────────────── */
// Four single items, each ONE thing: a step someone wrote, or one drawing with its name.
// One a round; the two answers are the boxes.
type SortItem = { id: string; kind: "steps" | "examples"; step?: string; shape?: Shape; seed?: number };
const SORT_ITEMS: SortItem[] = [
  { id: "step-pencil", kind: "steps", step: "Click the pencil" },
  { id: "example-circle", kind: "examples", shape: "circle", seed: 5120 },
  { id: "step-red", kind: "steps", step: "Click red" },
  { id: "example-triangle", kind: "examples", shape: "triangle", seed: 5123 },
];
const sortDoodle = (s: SortItem) => vary(s.shape === "circle" ? CIRCLE : TRIANGLE, s.seed!, KID_HAND);
/** a written step, as a step card: the coding blue, the words on the answer size */
const StepCard = ({ text, small }: { text: string; small?: boolean }) => (
  <span className="grid place-items-center rounded-lg font-extrabold text-center" style={{ width: small ? undefined : 120, minHeight: small ? 26 : 72, padding: small ? "2px 8px" : "8px 10px", fontSize: small ? 12 : "var(--play-a, 14px)", lineHeight: 1.2, color: "#ffffff", background: "#2563eb" }}>{text}</span>
);
function StepsOrExamples({ onDone }: Props) {
  return (
    <RoundChoice task="Steps, or examples?" subjectLabel="What is it?" onDone={onDone}
      doneText="All sorted! Steps tell a computer what to do. Examples teach an AI." doneInstruction="All sorted."
      boxes={[{ id: "steps", icon: "👣", label: "Steps to follow" }, { id: "examples", icon: "🖼️", label: "Examples to learn from" }]}
      rounds={SORT_ITEMS.map((s) => ({
        id: s.id, answer: s.kind,
        prompt: "A step to follow, or an example to learn from? Tap its box.",
        subject: s.kind === "examples" ? [{ type: "doodle", value: sortDoodle(s), alt: `a drawing named ${name(s.shape!)}` }] : [],
        name: s.kind === "examples" ? name(s.shape!) : undefined,
        view: s.kind === "steps" ? <StepCard text={s.step!} /> : undefined,
        chip: s.kind === "steps" ? <StepCard text={s.step!} small /> : undefined,
        right: s.kind === "steps" ? "Yes! A step someone wrote, like your coding." : "Yes! An example: a drawing and its name.",
        wrong: s.kind === "steps" ? "Look again. Someone wrote this step." : "Look again. This is a drawing with its name.",
      }))} />
  );
}

type Fit = "fits" | "not" | "unsure";
const FIT_CHOICES: { id: Fit; label: string }[] = [{ id: "fits", label: "👍 Fits" }, { id: "not", label: "👎 Does not fit" }, { id: "unsure", label: "🤚 Not sure" }];
/* ── 3 · ask the picture AI, then check ───────────────────────────────── */
// Deck slide 11, "Watch it answer. Then you check.": the child TAPS a new drawing to put it in the
// picture AI, GUESSES what it will say (never marked: a guess is a guess), it answers for real, and
// the child checks the answer. Every answer fits; step 5 shows a wrong one.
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
  if (cards.some((c) => !c.card) || answers.some((a) => !a)) return <div role="note">The new drawings are missing.</div>;
  const put = (ref: string) => {
    if (shown || done || checked.includes(ref)) return;
    setShown(ref); setGuess(null); setFit(null); setHint(null);
  };
  const guessIt = (g: Shape) => {
    if (!shown || guess) return;
    setGuess(g); setLooking(true);
    later(() => { setLooking(false); setHint({ tone: "hint", text: `You guessed ${name(g)}. Now look at the drawing.` }); }, 1100, timer);
  };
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
  return (
    <ActivityFrame task="Ask the picture AI" step={Math.min(checked.length + 1, cards.length)} of={cards.length} hint={hint}
      instruction={done ? "You checked every answer." : !shown ? "Tap a new drawing to give it to the picture AI." : !guess ? "What will it say? Tap your guess." : looking ? "The picture AI is looking at it…"
        : `It says ${name(answer!)}. Look at the drawing. Does it fit?`}
      options={done ? null : shown && !guess
        ? (["circle", "triangle"] as Shape[]).map((g) => <Choice key={g} testId={`guess-${g}`} onClick={() => guessIt(g)}>🤔 {name(g)}</Choice>)
        : shown
        ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} disabled={looking} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}>{c.label}</Choice>)
        : cards.map((c, i) => (
          // a checked drawing stays in its own place as its result, so nothing moves under the child's finger
          <TemplateTile key={c.ref} testId={checked.includes(c.ref) ? "ask-result" : `ask-${c.ref}`} state={checked.includes(c.ref) ? "right" : "idle"} disabled={checked.includes(c.ref)}
            label={checked.includes(c.ref) ? `checked: it said ${name(answers[i]!)}` : `new drawing ${i + 1}`} onClick={() => put(c.ref)}
            picture={<Ink doodle={c.card!.doodle} size={72} label={`new drawing ${i + 1}`} />} name={checked.includes(c.ref) ? `It said ${name(answers[i]!)}` : `Drawing ${i + 1}`} width={128} />
        ))}>
      {done ? (
        <div data-testid="ask-results" className="flex" style={{ gap: 16 }}>
          {cards.map((c, j) => <PlayTile key={c.ref} mark="right" name={`It said ${name(answers[j]!)}`}><Ink doodle={c.card!.doodle} size={96} label={`new drawing ${j + 1}`} /></PlayTile>)}
        </div>
      ) : (
        <div className="flex items-center" style={{ gap: 16 }}>
          <InputTile doodle={shownCard?.doodle ?? null} label="New drawing" />
          <FlowArrow />
          <AiAnswer said={guess && !looking ? answer : null} looking={looking} waiting={!!shown && !guess} />
        </div>
      )}
    </ActivityFrame>
  );
}

/* ── 4 · find the wrong answer, then decide ────────────────────────────── */
// The same display as "Ask the picture AI" (a drawing → the picture AI's answer), so the child already
// knows how to read it. Options: the three checker signals. When an answer does not fit, the child is
// the person in charge: they give the drawing its right name (tap it), the "decide" of "people are in charge".
function CheckAnswers({ onDone }: Props) {
  const answers = useMemo(() => CHECK_DRAWINGS.map((d) => askPictureAI(d.doodle)), []);
  const [i, setI] = useState(0);
  const [fit, setFit] = useState<{ pick: Fit; right: boolean } | null>(null);
  const [fixing, setFixing] = useState(false);
  const [fixed, setFixed] = useState<Record<string, Shape>>({});
  const [missName, setMissName] = useState<Shape | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const done = i >= CHECK_DRAWINGS.length;
  const d = CHECK_DRAWINGS[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const answer = answers[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const truthFits = answer === d.truth;
  if (answers.some((a) => !a)) return <div role="note">The picture AI is missing.</div>;
  const next = () => later(() => {
    const n = i + 1;
    setI(n); setFit(null); setFixing(false); setMissName(null);
    if (n >= CHECK_DRAWINGS.length) { setHint({ tone: "right", text: "You found the wrong one and said the right name. It can be wrong about any drawing, so check every one." }); onDone(); }
    else setHint(null);
  }, 1200, timer);
  const decide = (n: Shape) => {
    if (!fixing || fixed[d.id]) return;
    if (n !== d.truth) { setMissName(n); setHint({ tone: "again", text: "Look again. Is it a circle or a triangle?" }); return; }
    setFixed({ ...fixed, [d.id]: d.truth });
    setHint({ tone: "right", text: `You decided: ${name(d.truth)}. Its answer was wrong.` });
    next();
  };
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
      instruction={done ? "You found the wrong answer and said the right name." : fixing ? "You decide. Tap the right name for this drawing." : `Drawing ${i + 1}: it says ${name(answer!)}. Does it fit?`}
      options={done ? null : fixing
        ? TAGS.map((n) => <Choice key={n} testId={`name-${n}`} disabled={!!fixed[d.id]} on={fixed[d.id] === n} tone={fixed[d.id] === n ? "right" : missName === n ? "again" : undefined} onClick={() => decide(n)}>🏷️ {name(n)}</Choice>)
        : FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}>{c.label}</Choice>)}>
      {done ? (
        <div data-testid="check-results" className="flex" style={{ gap: 16 }}>
          {CHECK_DRAWINGS.map((c, k) => { const ok = answers[k] === c.truth; return (
            <PlayTile key={c.id} mark={ok ? "right" : "pick"} name={ok ? `It said ${name(answers[k]!)}` : `You decided: ${name(c.truth)}`}><Ink doodle={c.doodle} size={96} label={`drawing ${k + 1}`} /></PlayTile>
          ); })}
        </div>
      ) : (
        <div className="flex items-center" style={{ gap: 16 }}>
          <div className="flex flex-col items-center" style={{ gap: 12 }}>
            <GroupLabel>Drawing {i + 1}</GroupLabel>
            <PlayTile name={fixed[d.id] ? `You decided: ${name(fixed[d.id])}` : undefined} mark={fixed[d.id] ? "pick" : fixing ? "wrong" : undefined}><Ink doodle={d.doodle} size={96} label={`Drawing ${i + 1}`} /></PlayTile>
          </div>
          <FlowArrow />
          <AiAnswer said={answer} struck={fixing} />
        </div>
      )}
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
