/**
 * AI02 N01 "Meet the guessing machine": the lesson's two LabConcepts boards, in the live lessons' ActivityFrame.
 *
 *   ai02n01-rule-puzzle   step 2: a triangle goes into the rule machine. What will it say? (Stop · Go · It picks)
 *   ai02n01-add-example   step 5, one interaction in four parts (storyboard approved by Suneet, 2026-12-08):
 *                           1 pick an example (1 or 2) to add to the learned machine's tray
 *                           2 guess which machine will change its answer (a prediction, never marked)
 *                           3 ask both again: the rule machine Stop then Stop; the learned machine Circle then
 *                             Triangle, computed live by the real engine on the child's pick
 *                           4 which one changed? (marked)
 * Nothing is saved: the added example lives in this page only. The teacher's view gets the board's notes.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject } from "react";
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { InkStyleContext, Ink } from "./PlayBoard";
import { TemplateTile } from "@/components/templates/parts";
import { LearnedMachine, RuleMachine } from "./Ai02N01Diagrams";
import { Into } from "./DoodleM8L1Better";
import { packCardRef, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { OPTION_REFS, SIGNAL_NAME, TEST_REF, addExampleNote, askBoth, doodleOfRef, newAddExampleState, rememberPick, ruleMachine, type AddExampleState, type Option } from "@/lib/doodle/ai02n01";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }
const tell = (boardNote: BoardNote | undefined, title: string, make: () => string[]) => { try { boardNote?.(title, make()); } catch { /* best effort */ } };

/* ── step 2: what will the rule machine say? ─────────────────────── */
type RulePick = "stop" | "go" | "picks";
const RULE_CHOICES: { id: RulePick; label: string; wrong?: string }[] = [
  { id: "go", label: "Go", wrong: "Look at the card: Triangle means Stop." },
  { id: "stop", label: "Stop" },
  { id: "picks", label: "It picks by itself", wrong: "It cannot pick. It follows the card a person wrote." },
];
function RulePuzzle({ onDone, boardNote }: Props) {
  const TITLE = "What will the rule machine say?";
  const triangle = useMemo(() => packCardRef("doodle-l1-teacher/l1teach-triangle-2")!.doodle, []);
  const answer = ruleMachine("triangle");
  const [picked, setPicked] = useState<RulePick[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const done = picked.includes(answer);
  const pick = (c: (typeof RULE_CHOICES)[number]) => {
    if (done) return;
    const n = [...picked, c.id];
    setPicked(n);
    tell(boardNote, TITLE, () => [`Picked: ${n.map((p) => RULE_CHOICES.find((x) => x.id === p)!.label + (p === answer ? " ✓" : " ✗")).join(", ")}`]);
    if (c.id !== answer) { setHint({ tone: "again", text: c.wrong! }); return; }
    setHint({ tone: "right", text: "Yes! The card says Triangle means Stop." });
    onDone();
  };
  return (
    <ActivityFrame task={TITLE} step={1} of={1} hint={hint} how={done ? undefined : "tap an answer"}
      instruction={done ? "It does exactly what the card says." : "A triangle goes in. What will it say?"}
      options={RULE_CHOICES.map((c) => <Choice key={c.id} testId={`rule-${c.id}`} disabled={done}
        tone={picked[picked.length - 1] === c.id ? (c.id === answer ? "right" : "again") : undefined} onClick={() => pick(c)}>{c.label}</Choice>)}>
      <div className="flex items-center justify-center" style={{ gap: 28 }}>
        <Ink doodle={triangle} size={110} label="a triangle drawing" />
        <Into />
        <RuleMachine width={170} said={done ? answer : null} hide={!done} />
      </div>
    </ActivityFrame>
  );
}

/* ── step 5: add one example ──────────────────────────────────────── */
const MACHINES: { n: 1 | 2; label: string }[] = [{ n: 1, label: "1  The rule machine" }, { n: 2, label: "2  The learned machine" }];
function AddExample({ onDone, boardNote }: Props) {
  const TITLE = "Add one example";
  const offered = useMemo(() => OPTION_REFS.map(doodleOfRef), []);
  const test = useMemo(() => doodleOfRef(TEST_REF), []);
  const [part, setPart] = useState<1 | 2 | 3 | 4>(1);
  const [pick, setPick] = useState<Option | null>(null);
  const [guess, setGuess] = useState<1 | 2 | null>(null);
  const [asked, setAsked] = useState(false);
  const [changed, setChanged] = useState<(1 | 2)[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const timer = useTimer();
  const state = useRef<AddExampleState>(newAddExampleState());
  const note = (s: Partial<AddExampleState>) => { state.current = { ...state.current, ...s }; tell(boardNote, TITLE, () => addExampleNote(state.current)); };
  const runs = useMemo(() => (pick ? askBoth(pick) : null), [pick]);
  const done = changed.includes(2);
  // forget the pick when the board goes away? No: the next slide reads it ("why it changed"); it is page memory only
  const choose = (o: Option) => {
    if (pick) return;
    setPick(o); rememberPick(o); note({ pick: o });
    setHint({ tone: "right", text: `Example ${o} is in its tray. Now it has 7 examples.` });
    later(() => { setPart(2); setHint(null); }, 1400, timer);
  };
  const guessIt = (g: 1 | 2) => {
    if (guess) return;
    setGuess(g); note({ guess: g });
    setHint({ tone: "hint", text: "That is your guess. Now let's ask them." });
    later(() => { setPart(3); setHint(null); }, 1300, timer);
  };
  const ask = () => {
    if (asked) return;
    setAsked(true); note({ asked: true });
    later(() => setPart(4), 1600, timer);
  };
  const which = (m: 1 | 2) => {
    if (done) return;
    const n = [...changed, m];
    setChanged(n); note({ changedTries: n, done: m === 2 });
    if (m === 1) { setHint({ tone: "again", text: "The rule machine said Stop both times. Its card did not change." }); return; }
    setHint({ tone: "right", text: "Yes! It got a new example." });
    onDone();
  };
  const instruction = part === 1 ? "Which example do we add? Pick 1 or 2."
    : part === 2 ? "We show both machines the same drawing again. Which one will change its answer?"
    : part === 3 ? (asked ? "Look at both answers." : "Ask both machines again.")
    : done ? "Only the learned machine changed. It got a new example." : "Which one changed its answer?";
  const how = done ? undefined : part === 1 ? "tap an example" : part === 2 ? "show 1 or 2 fingers, then tap your guess" : part === 3 ? (asked ? undefined : "tap Ask") : "tap a machine";
  const showAnswers = part >= 3 && asked;
  const before = (txt: string) => <span className="font-bold" style={{ fontSize: 14, color: "var(--play-muted)" }}>Before: <span style={{ textDecoration: "none" }}>{txt}</span></span>;
  const options = part === 1
    ? ([1, 2] as Option[]).map((o) => (
      <TemplateTile key={o} testId={`add-option-${o}`} state={pick === o ? "right" : pick ? "settled" : "idle"} disabled={!!pick} label={`example ${o}: a triangle on its side, named Triangle`} width={130} onClick={() => choose(o)}
        picture={<span className="flex items-center" style={{ gap: 8 }}><span className="font-extrabold" style={{ fontSize: 18, color: "var(--play-ink)" }}>{o}</span><Ink doodle={offered[o - 1]} size={60} label={`example ${o}`} /></span>} name="Triangle" />
    ))
    : part === 2 ? MACHINES.map((m) => <Choice key={m.n} testId={`add-guess-${m.n}`} on={guess === m.n} disabled={!!guess} onClick={() => guessIt(m.n)}>{m.label}</Choice>)
    : part === 3 ? <Choice testId="add-ask" disabled={asked} wide onClick={ask}>▶ Ask both again</Choice>
    : MACHINES.map((m) => <Choice key={m.n} testId={`add-changed-${m.n}`} disabled={done} tone={changed[changed.length - 1] === m.n ? (m.n === 2 ? "right" : "again") : undefined} onClick={() => which(m.n)}>{m.label}</Choice>);
  return (
    <ActivityFrame task={TITLE} step={part} of={4} hint={hint} instruction={instruction} how={how} options={options}>
      <div className="flex items-center justify-center" style={{ gap: 22 }}>
        {part >= 2 ? (
          <span className="flex flex-col items-center" style={{ gap: 6 }}>
            <Ink doodle={test} size={92} label="the same drawing: a triangle on its side" />
            <span className="font-bold" style={{ fontSize: 14, color: "var(--play-muted)" }}>The same drawing</span>
          </span>
        ) : null}
        {part >= 2 ? <Into /> : null}
        <span className="flex flex-col items-center" style={{ gap: 6 }}>
          <RuleMachine width={130} caption={false} said={showAnswers ? runs!.rule.after : null} hide={part >= 2 && !showAnswers} />
          <span className="font-extrabold" style={{ fontSize: 14, color: "var(--play-ink)" }}>1 The rule machine</span>
          {showAnswers ? before(SIGNAL_NAME[runs!.rule.before]) : <span style={{ height: 19 }} />}
        </span>
        <span className="flex flex-col items-center" style={{ gap: 6 }}>
          <LearnedMachine width={130} caption={false} said={showAnswers ? runs!.learned.after : null} hide={part >= 2 && !showAnswers}
            extra={pick ? { doodle: offered[pick - 1], lit: showAnswers } : null} />
          <span className="font-extrabold" style={{ fontSize: 14, color: "var(--play-ink)" }}>2 The learned machine</span>
          {showAnswers ? before(name(runs!.learned.before)) : <span style={{ height: 19 }} />}
        </span>
      </div>
    </ActivityFrame>
  );
}

const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const AI02_N01_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "ai02n01-rule-puzzle": crayon(RulePuzzle),
  "ai02n01-add-example": crayon(AddExample),
};
