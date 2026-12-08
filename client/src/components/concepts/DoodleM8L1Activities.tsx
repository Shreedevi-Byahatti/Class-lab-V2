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
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject, type ReactNode } from "react";
import { vary, type Doodle } from "@/lib/trainer/raster";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { ASK_REFS, CHECK_DRAWINGS as LIVE_CHECK_DRAWINGS, askPictureAI, type Shape } from "@/lib/doodle/m8l1Activities";
import { N01_CHECK_DRAWINGS } from "@/lib/doodle/ai02n01";
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { RailAiBox } from "./RailTv";
import { Hand, SIGN_COLOR, type SignKind } from "./DoodleM8L1Diagrams";
import { Ink, InkStyleContext, PlayTile } from "./PlayBoard";
import { NameTag } from "./ActivityFrame";
import { MatchLinks, RoundChoice, RunStage, Says } from "@/components/templates";
import { TemplateTile } from "@/components/templates/parts";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { askNote, checkAnswersNote, matchNote, matchTry, newMatchState, newSortState, sortTry, sortNote, type AskItem, type CheckItem, type MatchState, type SortState, type Try } from "@/lib/doodle/m8l1Notes";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const { CIRCLE, TRIANGLE, KID_HAND } = DOODLE_SHAPES;
const name = (c: string) => SHAPE_NAME[c] ?? c;

/** The frame's feedback line: null until there is feedback (the how-to is shown, not written). */
const useHint = () => useState<{ tone: HintTone; text: string } | null>(null);
const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }

/** Tell the teacher panel what the child did. Best effort: a note can never throw into the child's board. */
const tell = (boardNote: BoardNote | undefined, title: string, make: () => string[]) => { try { boardNote?.(title, make()); } catch { /* the teacher note is best effort */ } };
/** A look-only verdict: a coloured text label, never a box or ring ("a box means tap me"). */
const Verdict = ({ tone, children }: { tone: "right" | "wrong" | "pick"; children: ReactNode }) => (
  <span style={{ color: `var(--play-${tone})` }}>{children}</span>
);

/** The picture AI and what it says: the machine of this lesson's run-demo boards (RunStage). It stands in the rail
 *  (RailAiBox); neither board has a button that makes it act, so it has no caption or cta. */
const AiMachine = ({ said, looking, waiting, struck }: { said: Shape | null; looking?: boolean; waiting?: boolean; struck?: boolean }) => (
  <RailAiBox width={170} lit={!!said && !looking} screen={<span data-testid="ai-answer" className="contents"><Says said={said ? name(said) : null} looking={looking} waiting={waiting} struck={struck} /></span>} />
);

/* ── 1 · make two examples (MatchLinks) ────────────────────────────────── */
const PAIRS: { id: Shape; doodle: Doodle }[] = [
  { id: "circle", doodle: vary(CIRCLE, 5108, KID_HAND) },
  { id: "triangle", doodle: vary(TRIANGLE, 5116, KID_HAND) },
];
const TAG_ORDER: Shape[] = ["triangle", "circle"];
function MakeExamples({ onDone, boardNote }: Props) {
  const TITLE = "Match each drawing to its name";
  const mirror = useRef<MatchState>(newMatchState());
  const onTry = (t: { left: string; right: string; ok: boolean }) => {
    mirror.current = matchTry(mirror.current, t);
    // the left column reads top to bottom in PAIRS order
    tell(boardNote, TITLE, () => matchNote(mirror.current, PAIRS.length, (id) => (PAIRS[0].id === id ? "top drawing" : "bottom drawing"), (id) => name(id.replace("name-", ""))));
  };
  return (
    <MatchLinks task={TITLE} onTry={onTry} instruction="Which name goes with each drawing?" doneInstruction="Two examples: each drawing with its right name."
      left={PAIRS.map((p) => ({ id: p.id, contents: [{ type: "doodle", value: p.doodle, alt: `a drawing of a ${p.id}` }] }))}
      right={TAG_ORDER.map((n) => ({ id: `name-${n}`, contents: [{ type: "text", value: name(n) }] }))}
      pairs={{ circle: "name-circle", triangle: "name-triangle" }}
      wrongText={{ circle: "Look again. That name doesn't fit this drawing.", triangle: "Look again. That name doesn't fit this drawing." }}
      rightText="That's one example! Now the other one." doneText="Two examples! A picture + its right name." namesAsTags onDone={onDone} />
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
/** a written step, as words someone wrote: quoted, in ink, nothing round it. It used to be a solid blue block,
 *  which read as a button to press (Suneet 2026-11-14: "looks like clickable cta"). */
const StepCard = ({ text, small }: { text: string; small?: boolean }) => (
  <span className="font-extrabold text-center" style={{ maxWidth: small ? undefined : 200, fontSize: small ? 12 : "var(--play-q, 18px)", lineHeight: 1.25, color: "var(--play-ink)", whiteSpace: small ? "nowrap" : undefined }}>“{text}”</span>
);
const SORT_BOX: Record<string, string> = { steps: "Steps to follow", examples: "Examples to learn from" };
const sortItemLabel = (s: SortItem) => (s.kind === "steps" ? `“${s.step}”` : `${name(s.shape!)} drawing`);
function StepsOrExamples({ onDone, boardNote }: Props) {
  const TITLE = "Steps, or examples?";
  const mirror = useRef<SortState>(newSortState());
  const onTry = (t: { round: string; box: string; right: boolean }) => {
    mirror.current = sortTry(mirror.current, t, (id) => SORT_BOX[id] ?? id);
    tell(boardNote, TITLE, () => sortNote(mirror.current, SORT_ITEMS.map((x) => ({ id: x.id, label: sortItemLabel(x) }))));
  };
  return (
    <RoundChoice task={TITLE} onTry={onTry} subjectLabel="What is it?" onDone={onDone}
      doneText="All sorted!" doneInstruction="Steps tell a computer what to do. Examples teach an AI." tidy
      boxes={[{ id: "steps", icon: "👣", label: "Steps to follow" }, { id: "examples", icon: "🖼️", label: "Examples to learn from" }]}
      rounds={SORT_ITEMS.map((s) => ({
        id: s.id, answer: s.kind,
        prompt: "A step to follow, or an example to learn from?",
        subject: s.kind === "examples" ? [{ type: "doodle", value: sortDoodle(s), alt: `a drawing named ${name(s.shape!)}` }] : [],
        view: s.kind === "steps" ? <StepCard text={s.step!} />
          : <span className="flex flex-col items-center" style={{ gap: 8 }}><Ink doodle={sortDoodle(s)} size={72} label={`a drawing named ${name(s.shape!)}`} /><NameTag name={name(s.shape!)} /></span>,
        chip: s.kind === "steps" ? <StepCard text={s.step!} small />
          : <span className="flex items-center" style={{ gap: 6 }}><Ink doodle={sortDoodle(s)} size={26} label={`an example: ${name(s.shape!)}`} /><NameTag name={name(s.shape!)} /></span>,
        right: s.kind === "steps" ? "Yes! A step someone wrote, like your coding." : "Yes! An example: a drawing and its name.",
        wrong: s.kind === "steps" ? "Look again. Someone wrote this step." : "Look again. This is a drawing with its name.",
      }))} />
  );
}

type Fit = "fits" | "not" | "unsure";
const FIT_CHOICES: { id: Fit; label: string; sign: SignKind }[] = [{ id: "fits", label: "Fits", sign: "check" }, { id: "not", label: "Does not fit", sign: "cross" }, { id: "unsure", label: "Not sure", sign: "wave" }];
/** a check answer as the slides show it (DoodleM8L1Better: How to check an answer): the hand sign, big, its word in its colour */
const HandSign = ({ c }: { c: (typeof FIT_CHOICES)[number] }) => (
  <span className="flex flex-col items-center" style={{ gap: 4, padding: "10px 0" }}><Hand kind={c.sign} size={36} /><span style={{ color: SIGN_COLOR[c.sign] }}>{c.label}</span></span>
);
/* ── 3 · ask the picture AI, then check ───────────────────────────────── */
// Deck slide 11, "Watch it answer. Then you check.": the child TAPS a new drawing to put it in the
// picture AI, GUESSES what it will say (never marked: a guess is a guess), it answers for real, and
// the child checks the answer. Every answer fits; step 5 shows a wrong one.
function AskPictureAI({ onDone, boardNote, compare = false }: Props & { compare?: boolean }) {
  // `compare` (default off: Lesson 1 exactly as it shipped): after it answers, say whether the guess was the same
  const cards = useMemo(() => ASK_REFS.map((ref) => ({ ref, card: packCardRef(ref) })), []);
  const answers = useMemo(() => cards.map((c) => (c.card ? askPictureAI(c.card.doodle) : null)), [cards]);
  const [shown, setShown] = useState<string | null>(null);
  const [guess, setGuess] = useState<Shape | null>(null);
  const [looking, setLooking] = useState(false);
  const [checked, setChecked] = useState<string[]>([]);
  const [fit, setFit] = useState<{ pick: Fit; right: boolean } | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  // what the child did per drawing, for the teacher panel (a wrong check is not kept in state)
  const log = useRef<Record<string, { guess: Shape | null; tries: Try[]; right: boolean }>>({});
  const noteIt = () => tell(boardNote, "Ask the picture AI", () => askNote(
    cards.flatMap((c, i) => { const l = log.current[c.ref]; return l ? [{ label: `Drawing ${i + 1}`, guess: l.guess ? name(l.guess) : null, said: name(answers[i]!), tries: l.tries, right: l.right } as AskItem] : []; }), cards.length));
  const done = checked.length === cards.length;
  const k = cards.findIndex((c) => c.ref === shown);
  const answer = k >= 0 ? answers[k] : null;
  if (cards.some((c) => !c.card) || answers.some((a) => !a)) return <div role="note">The new drawings are missing.</div>;
  const put = (ref: string) => {
    if (shown || done || checked.includes(ref)) return;
    setShown(ref); setGuess(null); setFit(null); setHint(null);
    log.current[ref] = log.current[ref] ?? { guess: null, tries: [], right: false };
    noteIt();
  };
  const guessIt = (g: Shape) => {
    if (!shown || guess) return;
    setGuess(g); setLooking(true);
    log.current[shown].guess = g;
    noteIt();
    later(() => { setLooking(false); setHint({ tone: "hint", text: compare && answer
      ? `You guessed ${name(g)}. It said ${name(answer)}. ${g === answer ? "The same!" : "Different!"} Now look at the drawing.`
      : `You guessed ${name(g)}. Now look at the drawing.` }); }, 1100, timer);
  };
  const check = (f: Fit) => {
    if (!shown || !guess || looking || fit?.right) return;
    // "Not sure" is one of the three checker signals the lesson teaches: never marked wrong
    const entry = log.current[shown];
    if (f === "unsure") { entry.tries.push({ label: "Not sure", ok: null }); noteIt(); setFit(null); setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); return; }
    const truth = cards[k].card!.classId;
    const fits = answer === truth;
    const right = (f === "fits") === fits;
    entry.tries.push({ label: f === "fits" ? "Fits" : "Does not fit", ok: right }); entry.right = right;
    noteIt();
    setFit({ pick: f, right });
    if (!right) { setHint({ tone: "again", text: `Look again. Is this drawing a ${truth}? It said ${name(answer!)}.` }); return; }
    setHint({ tone: "right", text: fits ? `You checked it. ${name(answer!)} fits!` : `You checked it. ${name(answer!)} does not fit!` });
    later(() => {
      const n = [...checked, shown];
      setChecked(n);
      // the last one stays in the picture AI: an empty spot would invite a fourth
      if (n.length === cards.length) { setHint({ tone: "right", text: "Well done! You checked both." }); onDone(); }
      else { setShown(null); setGuess(null); setFit(null); setHint(null); }
    }, 1300, timer);
  };
  const shownCard = k >= 0 ? cards[k].card! : null;
  return (
    <ActivityFrame task="Ask the picture AI" step={Math.min(checked.length + 1, cards.length)} of={cards.length} hint={hint}
      instruction={done ? "It answers. You check if it fits." : !shown ? "Give the picture AI a new drawing." : !guess ? "What will it say?" : looking ? "The picture AI is looking at it…"
        : `It says ${name(answer!)}. Look at the drawing. Does it fit?`}
      how={done || looking ? undefined : !shown ? "tap a drawing" : !guess ? "tap your guess" : "tap an answer"}
      options={done ? null : shown && !guess
        ? (["circle", "triangle"] as Shape[]).map((g) => <Choice key={g} testId={`guess-${g}`} onClick={() => guessIt(g)}>🤔 {name(g)}</Choice>)
        : shown
        ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} disabled={looking} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}><HandSign c={c} /></Choice>)
        : cards.map((c, i) => (
          // a checked drawing stays in its own place as its result, so nothing moves under the child's finger
          <TemplateTile key={c.ref} testId={checked.includes(c.ref) ? "ask-result" : `ask-${c.ref}`} state={checked.includes(c.ref) ? "right" : "idle"} disabled={checked.includes(c.ref)}
            label={checked.includes(c.ref) ? `checked: it said ${name(answers[i]!)}` : `new drawing ${i + 1}`} onClick={() => put(c.ref)}
            picture={<Ink doodle={c.card!.doodle} size={72} label={`new drawing ${i + 1}`} />} name={checked.includes(c.ref) ? `It said ${name(answers[i]!)}` : `Drawing ${i + 1}`} width={128} />
        ))}>
      {done ? (
        <div data-testid="ask-results" className="flex" style={{ gap: 16 }}>
          {cards.map((c, j) => <PlayTile key={c.ref} name={<Verdict tone="right">{`✓ It said ${name(answers[j]!)}`}</Verdict>}><Ink doodle={c.card!.doodle} size={96} label={`new drawing ${j + 1}`} /></PlayTile>)}
        </div>
      ) : (
        <RunStage input={{ testId: "ai-slot", size: 96, placeholder: "", name: "New drawing", picture: shownCard ? <Ink doodle={shownCard.doodle} size={96} label="New drawing" /> : null }}
          machine={<AiMachine said={guess && !looking ? answer : null} looking={looking} waiting={!!shown && !guess} />} />
      )}
    </ActivityFrame>
  );
}

/* ── 4 · find the wrong answer, then decide ────────────────────────────── */
// The same display as "Ask the picture AI" (a drawing → the picture AI's answer), so the child already
// knows how to read it. Options: the three checker signals. When an answer does not fit, the child is
// the person in charge: they give the drawing its right name (tap it), the "decide" of "people are in charge".
function CheckAnswers({ onDone, boardNote, drawings: CHECK_DRAWINGS = LIVE_CHECK_DRAWINGS }: Props & { drawings?: typeof LIVE_CHECK_DRAWINGS }) {
  // `drawings` (default: Lesson 1's own three) lets another lesson run the same board on its own drawings
  const answers = useMemo(() => CHECK_DRAWINGS.map((d) => askPictureAI(d.doodle)), [CHECK_DRAWINGS]);
  const [i, setI] = useState(0);
  const [fit, setFit] = useState<{ pick: Fit; right: boolean } | null>(null);
  const [fixing, setFixing] = useState(false);
  const [fixed, setFixed] = useState<Record<string, Shape>>({});
  const [missName, setMissName] = useState<Shape | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  // what the child did per drawing, for the teacher panel
  const log = useRef<{ checks: Try[]; checkedRight: boolean; needsFix: boolean; nameTries: string[]; fixed: Shape | null }[]>([]);
  const entry = (n: number) => (log.current[n] = log.current[n] ?? { checks: [], checkedRight: false, needsFix: false, nameTries: [], fixed: null });
  const noteIt = () => tell(boardNote, "Find the wrong answer", () => checkAnswersNote(
    CHECK_DRAWINGS.flatMap((_, n) => { const l = log.current[n]; return l ? [{ label: `Drawing ${n + 1}`, said: name(answers[n]!), checks: l.checks, checkedRight: l.checkedRight, needsFix: l.needsFix, nameTries: l.nameTries.map(name), fixed: l.fixed ? name(l.fixed) : null } as CheckItem] : []; }), CHECK_DRAWINGS.length));
  const done = i >= CHECK_DRAWINGS.length;
  const d = CHECK_DRAWINGS[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const answer = answers[Math.min(i, CHECK_DRAWINGS.length - 1)];
  const truthFits = answer === d.truth;
  if (answers.some((a) => !a)) return <div role="note">The picture AI is missing.</div>;
  const next = () => later(() => {
    const n = i + 1;
    setI(n); setFit(null); setFixing(false); setMissName(null);
    if (n >= CHECK_DRAWINGS.length) { setHint({ tone: "right", text: "You found the wrong one!" }); onDone(); }
    else setHint(null);
  }, 1200, timer);
  const decide = (n: Shape) => {
    if (!fixing || fixed[d.id]) return;
    entry(i).nameTries.push(n);
    if (n !== d.truth) { noteIt(); setMissName(n); setHint({ tone: "again", text: "Look again. Is it a circle or a triangle?" }); return; }
    entry(i).fixed = d.truth; noteIt();
    setFixed({ ...fixed, [d.id]: d.truth });
    setHint({ tone: "right", text: `You decided: ${name(d.truth)}. Its answer was wrong.` });
    next();
  };
  const check = (f: Fit) => {
    if (done || fit?.right) return;
    // "Not sure" is one of the three checker signals the lesson teaches: never marked wrong
    if (f === "unsure") { entry(i).checks.push({ label: "Not sure", ok: null }); noteIt(); setFit(null); setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); return; }
    const right = (f === "fits") === truthFits;
    const e = entry(i);
    e.checks.push({ label: f === "fits" ? "Fits" : "Does not fit", ok: right });
    if (right) { e.checkedRight = true; e.needsFix = !truthFits; }
    noteIt();
    setFit({ pick: f, right });
    if (!right) { setHint({ tone: "again", text: `Look again. Is this drawing really a ${answer}?` }); return; }
    if (truthFits) { setHint({ tone: "right", text: "Right! It fits." }); next(); return; }
    setHint({ tone: "right", text: "Right! It does not fit. You are in charge now." });
    setFixing(true);
  };
  const TAGS: Shape[] = ["circle", "triangle"];
  return (
    <ActivityFrame task="Find the wrong answer" step={Math.min(i + 1, CHECK_DRAWINGS.length)} of={CHECK_DRAWINGS.length} hint={hint}
      instruction={done ? "It can be wrong about any drawing. So check every one." : fixing ? "You decide. What is this drawing?" : `Drawing ${i + 1}: it says ${name(answer!)}. Does it fit?`}
      how={done ? undefined : fixing ? "tap its name" : "tap an answer"}
      options={done ? null : fixing
        ? TAGS.map((n) => <TemplateTile key={n} testId={`name-${n}`} asTag label={`the name ${name(n)}`} name={name(n)} width={120} disabled={!!fixed[d.id]}
            state={fixed[d.id] === n ? "right" : fixed[d.id] ? "settled" : missName === n ? "wrong" : "idle"} onClick={() => decide(n)} />)
        : FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} on={fit?.pick === c.id} tone={fit?.pick === c.id ? (fit.right ? "right" : "again") : undefined} onClick={() => check(c.id)}><HandSign c={c} /></Choice>)}>
      {done ? (
        <div data-testid="check-results" className="flex" style={{ gap: 16 }}>
          {CHECK_DRAWINGS.map((c, k) => { const ok = answers[k] === c.truth; return (
            <PlayTile key={c.id} name={ok ? <Verdict tone="right">{`✓ It said ${name(answers[k]!)}`}</Verdict> : <Verdict tone="pick">{`You decided: ${name(c.truth)}`}</Verdict>}><Ink doodle={c.doodle} size={96} label={`drawing ${k + 1}`} /></PlayTile>
          ); })}
        </div>
      ) : (
        <RunStage input={{ testId: "ai-slot", size: 96, name: fixed[d.id] ? <Verdict tone="pick">{`You decided: ${name(fixed[d.id])}`}</Verdict> : fixing ? <Verdict tone="wrong">{`✗ Drawing ${i + 1}`}</Verdict> : `Drawing ${i + 1}`, picture: <Ink doodle={d.doodle} size={96} label={`Drawing ${i + 1}`} /> }}
          machine={<AiMachine said={answer} struck={fixing} />} />
      )}
    </ActivityFrame>
  );
}

/** Lesson 1's boards draw children's drawings as crayon on paper, the way its slides do (DoodleM8L1Better.tsx). */
const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const DOODLE_M8L1_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l1-make-examples": crayon(MakeExamples),
  "m8l1-steps-or-examples": crayon(StepsOrExamples),
  "m8l1-ask": crayon(AskPictureAI),
  // AI02 N01 step 8: the same board, and after it answers it says if the guess was the same or different
  "m8l1-ask-n01": crayon((p: Props) => <AskPictureAI {...p} compare />),
  "m8l1-check-answers": crayon(CheckAnswers),
  // AI02 N01 step 10: the same board on drawings that lesson has not shown (silly-2 turned right, silly-1 turned left)
  "m8l1-check-answers-n01": crayon((p: Props) => <CheckAnswers {...p} drawings={N01_CHECK_DRAWINGS} />),
};
/** Interactions drawn in ActivityFrame: the panel shows its locked Next, not "Give it a try". */
export const FRAMED_ACTIVITIES: ReadonlySet<string> = new Set(Object.keys(DOODLE_M8L1_ACTIVITIES));
