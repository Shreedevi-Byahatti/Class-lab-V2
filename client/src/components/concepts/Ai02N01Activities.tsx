/**
 * AI02 N01 "Meet the guessing machine": the lesson's two LabConcepts boards, in the live lessons' ActivityFrame.
 *
 *   ai02n01-rule-puzzle   step 2: a person tells the rule machine "Triangle". What will it say? (Stop · Go · It picks)
 *   ai02n01-add-example   step 5 (revised by Suneet, 2026-12-08, after the playtest: the pick must matter):
 *                           1 pick an example to add: 1 a triangle standing up, 2 a triangle on its side
 *                           2 guess which machine will change its answer (a prediction, never marked)
 *                           3 ask both again, computed live by the real engine on what the child added
 *                           4 which one changed? the rule machine, the learned machine, or neither (marked)
 *                         Example 1 does not help (still Circle): "neither" is right, and the child then adds
 *                         example 2 too, asks again and sees the learned machine change. Example 2 helps at once.
 * Nothing is saved: the added example lives in this page only. The teacher's view gets the board's notes.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject } from "react";
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { InkStyleContext, Ink } from "./PlayBoard";
import { TemplateTile } from "@/components/templates/parts";
import { LearnedMachine, PersonTells, RuleMachine } from "./Ai02N01Diagrams";
import { Into } from "./DoodleM8L1Better";
import { useShort } from "./DoodleM8L3Activities";
import { packCardRef, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { OPTION_LOOK, OPTION_REFS, SIGNAL_NAME, TEST_REF, addExampleNote, askBoth, changedAnswer, doodleOfRef, newAddExampleState, rememberAdded, ruleMachine, type AddExampleState, type AddRound, type Changed, type Option } from "@/lib/doodle/ai02n01";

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
      instruction={done ? "It does exactly what the card says." : "A person says: Triangle. What will it say?"}
      options={RULE_CHOICES.map((c) => <Choice key={c.id} testId={`rule-${c.id}`} disabled={done}
        tone={picked[picked.length - 1] === c.id ? (c.id === answer ? "right" : "again") : undefined} onClick={() => pick(c)}>{c.label}</Choice>)}>
      <div className="flex items-center justify-center" style={{ gap: 28 }}>
        <Ink doodle={triangle} size={110} label="a triangle drawing" />
        <Into />
        <PersonTells name="Triangle" />
        <Into />
        <RuleMachine width={140} said={done ? answer : null} hide={!done} />
      </div>
    </ActivityFrame>
  );
}

/* ── step 5: add one example ──────────────────────────────────────── */
const CHANGED: { n: Changed; label: string }[] = [{ n: 1, label: "1  The rule machine" }, { n: 2, label: "2  The learned machine" }, { n: 3, label: "Neither" }];
const GUESSES = CHANGED.slice(0, 2);
type Phase = "pick" | "guess" | "ask" | "which" | "more" | "done";
function AddExample({ onDone, boardNote }: Props) {
  const TITLE = "Add one example";
  const offered = useMemo(() => OPTION_REFS.map(doodleOfRef), []);
  const test = useMemo(() => doodleOfRef(TEST_REF), []);
  const [phase, setPhase] = useState<Phase>("pick");
  const [added, setAdded] = useState<Option[]>([]);
  const [guess, setGuess] = useState<1 | 2 | null>(null);
  const [asked, setAsked] = useState(false);
  const [tries, setTries] = useState<Changed[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const timer = useTimer();
  // a short screen (a laptop with its browser bars, about 600 to 700 high): smaller machines, so the answers stay above
  // the feedback strip (playtest 2026-12-08 at 1100×600)
  const short = useShort(700);
  const MW = short ? 108 : 136;
  const state = useRef<AddExampleState>(newAddExampleState());
  const note = (round: Partial<AddRound> | null, done = false) => {
    const rounds = [...state.current.rounds];
    if (round) rounds[rounds.length - 1] = { ...rounds[rounds.length - 1], ...round };
    state.current = { rounds, done: done || state.current.done };
    tell(boardNote, TITLE, () => addExampleNote(state.current));
  };
  const newRound = (o: Option) => { state.current = { ...state.current, rounds: [...state.current.rounds, { added: o, guess: null, asked: false, changedTries: [], right: false }] }; note(null); };
  // the real engine, on exactly what the child added (in this page only)
  const runs = useMemo(() => (added.length ? askBoth(added) : null), [added.join()]);
  const second = added.length > 1;
  const choose = (o: Option) => {
    if (phase !== "pick") return;
    const a = [o]; setAdded(a); rememberAdded(a); newRound(o);
    setHint({ tone: "hint", text: `Example ${o} is in its tray. Now it has 7 examples.` });
    later(() => { setPhase("guess"); setHint(null); }, 1400, timer);
  };
  const guessIt = (g: 1 | 2) => {
    if (phase !== "guess" || guess) return;
    setGuess(g); note({ guess: g });
    setHint({ tone: "hint", text: "That is your guess. Now let's ask them." });
    later(() => { setPhase("ask"); setHint(null); }, 1300, timer);
  };
  const ask = () => {
    if (phase !== "ask" || asked) return;
    setAsked(true); note({ asked: true });
    later(() => setPhase("which"), 1600, timer);
  };
  const which = (m: Changed) => {
    if (phase !== "which" || !runs) return;
    const answer = changedAnswer(runs);
    const n = [...tries, m];
    setTries(n);
    if (m !== answer) {
      note({ changedTries: n });
      setHint({ tone: "again", text: m === 1 ? "The rule machine said Stop both times. Its card did not change."
        : answer === 2 ? "Look again: the learned machine said Circle before. Now it says Triangle."
        : `Look again: the learned machine said ${name(runs.learned.before)} before, and ${name(runs.learned.after)} now.` });
      return;
    }
    note({ changedTries: n, right: true }, answer === 2);
    if (answer === 2) {
      setPhase("done");
      setHint({ tone: "right", text: second ? "Yes! Example 2 lies on its side, like our drawing." : "Yes! It got an example like our drawing." });
      onDone();
      return;
    }
    setPhase("more");
    setHint({ tone: "right", text: "Right: neither changed. Example 1 stands up. Our drawing lies on its side." });
  };
  const addMore = () => {
    if (phase !== "more") return;
    const a: Option[] = [...added, 2]; setAdded(a); rememberAdded(a); newRound(2);
    setTries([]); setAsked(false); setPhase("ask");
    setHint({ tone: "hint", text: "Example 2 is in its tray. Now it has 8 examples." });
  };
  const step = second ? (phase === "which" || phase === "done" ? 6 : 5) : ({ pick: 1, guess: 2, ask: 3, which: 4, more: 5, done: 4 } as const)[phase];
  const of = second || phase === "more" ? 6 : 4;
  const instruction = phase === "pick" ? "Which example will help it? Pick 1 or 2."
    : phase === "guess" ? "We show both machines the same drawing again. Which one will change its answer?"
    : phase === "ask" ? "Ask both machines again."
    : phase === "which" ? "Which one changed its answer?"
    : phase === "more" ? "Neither changed. Let's add example 2 too."
    : "Only the learned machine changed. It got an example like our drawing.";
  const how = phase === "pick" ? "tap an example" : phase === "guess" ? "show 1 or 2 fingers, then tap your guess" : phase === "ask" ? "tap Ask" : phase === "which" ? "tap a machine, or Neither" : phase === "more" ? "tap Add" : undefined;
  const showAnswers = !!runs && asked && phase !== "ask";
  const before = (txt: string) => <span className="font-bold" style={{ fontSize: 14, color: "var(--play-muted)" }}>Before: {txt}</span>;
  const last = tries[tries.length - 1];
  const options = phase === "pick"
    ? ([1, 2] as Option[]).map((o) => (
      <TemplateTile key={o} testId={`add-option-${o}`} state={added[0] === o ? "selected" : added.length ? "settled" : "idle"} disabled={added.length > 0} label={`example ${o}: a triangle ${OPTION_LOOK[o]}, named Triangle`} width={130} onClick={() => choose(o)}
        picture={<span className="flex items-center" style={{ gap: 8 }}><span className="font-extrabold" style={{ fontSize: 18, color: "var(--play-ink)" }}>{o}</span><Ink doodle={offered[o - 1]} size={short ? 40 : 52} label={`example ${o}`} /></span>} name="Triangle" />
    ))
    : phase === "guess" ? GUESSES.map((m) => <Choice key={m.n} testId={`add-guess-${m.n}`} on={guess === m.n} disabled={!!guess} onClick={() => guessIt(m.n as 1 | 2)}>{m.label}</Choice>)
    : phase === "ask" ? <Choice testId="add-ask" disabled={asked} wide onClick={ask}>▶ Ask both again</Choice>
    : phase === "more" ? <Choice testId="add-more" wide onClick={addMore}>➕ Add example 2 too</Choice>
    : CHANGED.map((m) => <Choice key={m.n} testId={`add-changed-${m.n}`} disabled={phase === "done"} tone={last === m.n ? (runs && changedAnswer(runs) === m.n ? "right" : "again") : undefined} onClick={() => which(m.n)}>{m.label}</Choice>);
  const extras = added.map((o, k) => ({ doodle: offered[o - 1], lit: showAnswers && k === added.length - 1 }));
  const told = phase !== "pick";
  return (
    <ActivityFrame task={TITLE} step={step} of={of} hint={hint} instruction={instruction} how={how} options={options}>
      <div className="flex items-center justify-center" style={{ gap: 22 }}>
        {told ? (
          <span className="flex flex-col items-center" style={{ gap: 6 }}>
            <Ink doodle={test} size={short ? 72 : 96} label="the same drawing: a triangle on its side" />
            <span className="font-bold" style={{ fontSize: 14, color: "var(--play-muted)" }}>The same drawing</span>
          </span>
        ) : null}
        {told ? <Into /> : null}
        {/* who tells each machine sits BESIDE it, not above: on a short screen (1100×600) a row above pushed the
            answers under the feedback strip */}
        <span className="flex items-center" style={{ gap: 8 }}>
          {told ? <PersonTells small name="Triangle" /> : null}
          <span className="flex flex-col items-center" style={{ gap: 6 }}>
            <RuleMachine width={MW} caption={false} said={showAnswers ? runs!.rule.after : null} hide={told && !showAnswers} />
            <span className="font-extrabold" style={{ fontSize: 14, color: "var(--play-ink)" }}>1 The rule machine</span>
            {showAnswers ? before(SIGNAL_NAME[runs!.rule.before]) : <span style={{ height: 19 }} />}
          </span>
        </span>
        <span className="flex items-center" style={{ gap: 8 }}>
          {told ? <PersonTells small name={null} /> : null}
          <span className="flex flex-col items-center" style={{ gap: 6 }}>
            <LearnedMachine width={MW} caption={false} said={showAnswers ? runs!.learned.after : null} hide={told && !showAnswers} extra={extras} />
            <span className="font-extrabold" style={{ fontSize: 14, color: "var(--play-ink)" }}>2 The learned machine</span>
            {showAnswers ? before(name(runs!.learned.before)) : <span style={{ height: 19 }} />}
          </span>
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
