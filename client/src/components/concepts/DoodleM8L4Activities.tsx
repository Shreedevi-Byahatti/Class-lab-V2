/**
 * Teach the Machine Lesson 4 ("Can I Find Where It Goes Wrong?", doodle-l4-find-where): the
 * hands-on turns, all in ActivityFrame (title · instruction · display · options · feedback ·
 * navigation), like Lessons 1 to 3.
 *
 *   m8l4-box        predict, then SEE its real picture box: small, big, moved (alike in its box),
 *                   turned (different: the box never turns it back), then tall and thin (it says
 *                   Triangle: the box stretched it)
 *   m8l4-why        run Lesson 1's turned drawing again: same answer (Circle), and the reason, its
 *                   most alike example is a Circle
 *   m8l4-fool-it    the child DESIGNS a drawing to fool THEIR picture AI (no menu of tricks), with
 *                   the habit; a fooled drawing is saved for Lesson 5. Not fooled is an honest
 *                   result: try another way, or the practice picture AI
 *   m8l4-same       "Is it broken?": run my earlier tests and my tricky drawing again. Same as before
 *
 * Every answer is the real picture AI (lib/doodle/m8l4Activities, pinned by its test). The picture
 * box is the engine's own crop and stretch. Practice answers carry the "Practice" tag; practice
 * tests are never saved. Testing never changes it: only Teach does (Lesson 5).
 */
import { sized } from "./stage";
import { useMemo, useRef, useState, type ComponentType } from "react";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank, tooSmall } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { boxNote, whyNote, foolNote, sameNote, safeNote } from "@/lib/doodle/m8l4Notes";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { L2_LESSON, askAI, myPictureAI, practicePictureAI, type PictureAI, type Shape } from "@/lib/doodle/m8l3Activities";
import { CHANGES, FOOL_TASK, L1_TURNED_REF, L3_LESSON, TALL_THIN, askDoodle, baseDrawing, changed, recordTrick, rerunList, type Change } from "@/lib/doodle/m8l4Activities";
import type { Doodle } from "@/lib/trainer/raster";
import { ActivityFrame, Choice } from "./ActivityFrame";
import { RailAiBox, RailCta } from "./RailTv";
import { FIT_CHOICES, type Fit } from "./DoodleM8L2Activities";
import { AiScreen, ArrowR, ExamplesRow, GUESSES, PracticeNote, WithExamples, later, tagOf, useHint, useLessonAI, useShort, useSweep, useTimer } from "./DoodleM8L3Activities";
import { BareDrawing, BoxView, EmptyBox, InkView, PaperView } from "./DoodleM8L4Diagrams";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const INK = "#1e293b";
const MUTED = "#64748b";
const GREEN = "#065f46";
const RED = "#b91c1c";
const BIG = sized(132);
const SMALL = sized(76);
const label = (g: Shape | "unsure") => GUESSES.find((x) => x.id === g)!.label;
const strong = (t: string, color = INK) => <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color }}>{t}</span>;

/* ── 1 · alike in its box? (predict, then see the real box) ─────────────── */
const ROUNDS: Change[] = [...CHANGES, TALL_THIN];
function BoxBoard({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(false);
  const [looking, setLooking] = useState(false);
  const [said, setSaid] = useState<Shape | null>(null);
  const [results, setResults] = useState<{ id: string; same: boolean }[]>([]);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const guesses = useRef<{ label: string; guessedSame: boolean; same: boolean }[]>([]);
  const note = (tallSaid: Shape | null) => safeNote(boardNote, "Its picture box", () => boxNote({ rounds: guesses.current, total: ROUNDS.length, tallSaid: tallSaid ? name(tallSaid) : null }));
  const c = ROUNDS[Math.min(i, ROUNDS.length - 1)];
  const d = useMemo(() => changed(c), [c]);
  const tall = c.id === TALL_THIN.id;
  const done = i >= ROUNDS.length;
  const predict = (same: boolean) => {
    if (shown) return;
    setShown(true);
    const why = c.same ? (tall ? "The box stretches it wide AND tall, so it fills the box like any triangle." : c.id === "small" ? "It fills the box. Its line gets fatter, but it's still alike." : "It fills the box, like the plain one.") : "It fills the box, but it still points down. The box never turns it back.";
    setHint(same === c.same ? { tone: "right", text: `Yes! ${why}` } : { tone: "hint", text: `Look at its box. ${why}` });
    setResults((r) => [...r, { id: c.id, same: c.same }]);
    guesses.current = [...guesses.current, { label: c.label, guessedSame: same, same: c.same }]; note(null);
  };
  const ask = () => {
    if (!tall || said || looking) return;
    setLooking(true);
    later(() => { setLooking(false); const r = askDoodle(ai, d)!.says; setSaid(r); setHint({ tone: "right", text: `It says ${name(r)}. Tall and thin did not fool it: in its box it's like any triangle.` }); setI(ROUNDS.length); note(r); onDone(); }, 1100, timer);
  };
  const next = () => { setI(i + 1); setShown(false); setHint(null); };
  const options = done ? null
    : !shown ? <><Choice testId="box-same" onClick={() => predict(true)}>☝️ Alike in its box</Choice><Choice testId="box-different" onClick={() => predict(false)}>✌️ Different in its box</Choice></>
    : tall ? null
    : <Choice testId="box-next" onClick={next}>Next drawing →</Choice>;
  return (
    <ActivityFrame task="Alike in its box?" step={Math.min(i + 1, ROUNDS.length)} of={ROUNDS.length} hint={hint}
      instruction={done ? "Big, moved, thin: alike in its box. Turned: different." : !shown ? (tall ? "A tricky-looking one. Will it look alike in its box? Show me." : `${c.label}. Will it look alike in its box? Show me.`) : tall ? "Alike in its box. So what will it say?" : `${c.label}: in its box.`}
      how={done ? undefined : !shown ? "show it, then tap your guess" : tall ? (looking ? undefined : "tap Ask") : "tap Next drawing"}
      options={options}>
      <div className="flex flex-col items-center" style={{ gap: sized(11) }}>
        <div className="flex items-center" style={{ gap: sized(35) }}>
          {/* left to right: the drawing on paper → its picture box, then the plain one's box right beside it, so the
              two boxes being compared sit next to each other (Suneet 2026-11-14) */}
          <span className="flex flex-col items-center gap-1">{strong(done ? TALL_THIN.label : c.label)}<PaperView bare doodle={d} size={BIG} /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>on paper</span></span>
          <ArrowR />
          <span className="flex flex-col items-center gap-1">{strong("Its picture box", "#1d4ed8")}{shown || done ? <BoxView bare doodle={d} size={BIG} ring={c.same ? undefined : "#dc2626"} /> : <EmptyBox bare size={BIG} />}
            <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: shown || done ? (c.same ? GREEN : RED) : "transparent" }}>{c.same ? "Alike in its box" : "Different!"}</span></span>
          <span aria-hidden className="font-extrabold" style={{ fontSize: 30, color: "#a8a3b8" }}>{shown || done ? (c.same ? "=" : "≠") : "?"}</span>
          <span className="flex flex-col items-center gap-1"><span className="whitespace-nowrap">{strong("The plain one", MUTED)}</span><BoxView bare doodle={baseDrawing()} size={BIG} /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>in its box</span></span>
          {tall && (shown || done) ? <RailAiBox width={sized(125)} lit={!!said} tag={tagOf(ai)} screen={looking || said ? <AiScreen said={said} looking={looking} /> : null}
            cta={done ? undefined : <RailCta label={looking ? "Asking…" : "▶ What will it say? Ask it"} can={!looking} onClick={ask} testId="box-ask" />} /> : null}
        </div>
        <div data-testid="box-results" className="flex gap-2" style={{ minHeight: 30 }}>
          {results.map((r) => <span key={r.id} className="rounded-full font-bold" style={{ padding: "2px 12px", fontSize: 14, color: r.same ? GREEN : RED, border: "2px solid transparent" }}>{ROUNDS.find((x) => x.id === r.id)!.label}: {r.same ? "alike" : "different"}</span>)}
        </div>
      </div>
    </ActivityFrame>
  );
}

/* ── 2 · why did it say Circle? run Lesson 1's drawing again ────────────── */
function WhyBoard({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const d = useMemo(() => packCardRef(L1_TURNED_REF)!.doodle as Doodle, []);
  const real = useMemo(() => askDoodle(ai, d)!, [ai, d]);
  const [guess, setGuess] = useState<"same" | "new" | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const [answer, setAnswer] = useState<typeof real | null>(null);
  const [check, setCheck] = useState<Fit | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const sweep = useSweep(ai.examples.length, timer);
  const wrongFits = useRef<string[]>([]);
  const fitLabel = (f: Fit) => FIT_CHOICES.find((x) => x.id === f)!.label;
  const note = (g: "same" | "new" | null, said: Shape | null, fit: Fit | null) => safeNote(boardNote, "We run it again", () => whyNote({ guess: g ? (g === "same" ? "Same as Lesson 1" : "Something new") : null, said: said ? name(said) : null, wrongFits: wrongFits.current, fit: fit ? fitLabel(fit) : null, nearest: fit && said ? name(said) : null }));
  const run = () => {
    if (!guess || sweeping || answer) return;
    setSweeping(true); setHint(null);
    sweep.run(() => { setSweeping(false); setAnswer(real); note(guess, real.says, null); setHint({ tone: guess === "same" ? "right" : "hint", text: guess === "same" ? `Same as Lesson 1: ${name(real.says)}. Testing didn't teach it.` : `The same as Lesson 1: ${name(real.says)}. Testing didn't teach it.` }); });
  };
  const doCheck = (f: Fit) => {
    if (!answer || check) return;
    if (f !== "not") { wrongFits.current = [...wrongFits.current, fitLabel(f)]; note(guess, answer.says, null); setHint({ tone: "again", text: `Look at the drawing. Is it a circle? It said ${name(answer.says)}.` }); return; }
    setCheck(f); note(guess, answer.says, f); setHint({ tone: "right", text: `Why? This was its most alike example, to the AI. Its name is ${name(answer.says)}. So it said ${name(answer.says)}.` }); onDone();
  };
  const options = check ? null
    : !guess ? <><Choice testId="why-same" onClick={() => { setGuess("same"); note("same", null, null); }}>☝️ Same as Lesson 1</Choice><Choice testId="why-new" onClick={() => { setGuess("new"); note("new", null, null); }}>✌️ Something new</Choice></>
    : !answer ? null
    : FIT_CHOICES.map((c) => <Choice key={c.id} testId={`why-fit-${c.id}`} onClick={() => doCheck(c.id)}>{c.label}</Choice>);
  return (
    <ActivityFrame task="We run it again" step={!guess ? 1 : !answer ? 2 : 3} of={3} hint={hint}
      instruction={check ? "It said the name of its most alike example." : !guess ? "Lesson 1's drawing, on the same picture AI. Will it say the same, or something new? Show me with your fingers." : !answer ? "Run it." : "It says Circle. Does it fit?"}
      how={check ? undefined : !guess ? "show it, then tap your guess" : !answer ? (sweeping ? undefined : "tap Run") : "tap an answer"}
      options={options}>
      <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={sweep.at} star={check ? answer?.nearestId ?? null : null} beside={beside} />}>
        <div className="flex items-center" style={{ gap: sized(15) }}>
          <span className="flex flex-col items-center gap-1"><PaperView bare doodle={d} size={sized(111)} /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Lesson 1's drawing</span></span>
          <RailAiBox width={sized(167)} lit={!!answer} tag={tagOf(ai)} screen={sweeping || answer ? <AiScreen said={answer?.says ?? null} looking={sweeping} /> : null}
            cta={answer ? undefined : <RailCta label={sweeping ? "It compares…" : "▶ Run it again"} can={!sweeping} onClick={run} testId="why-run" />} />
        </div>
      </WithExamples>
    </ActivityFrame>
  );
}

/** The habit in one strip (taught as three boxes in Lesson 3; here it is known, so it is compact). */
function HabitStrip({ thought, said, checked }: { thought?: string; said?: string; checked?: Fit | null }) {
  const pill = (n: number, title: string, value?: string, color = INK) => (
    <span key={n} className="inline-flex items-center gap-2 rounded-full" style={{ padding: "4px 14px 4px 6px", border: "3px solid transparent" }}>
      <span className="grid place-items-center font-extrabold" style={{ width: 24, height: 24, fontSize: 14, color: INK }}>{n}</span>
      <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: MUTED }}>{title}</span>
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: value ? color : "#cbd5e1" }}>{value ?? "…"}</span>
    </span>
  );
  return (
    <div data-testid="habit-strip" className="flex flex-wrap justify-center gap-2">
      {pill(1, "I thought:", thought)}{pill(2, "It said:", said)}
      {pill(3, "I checked:", checked ? (checked === "fits" ? "👍 Fits" : checked === "not" ? "👎 Does not fit" : "🤚 Not sure") : undefined, checked === "fits" ? GREEN : INK)}
    </div>
  );
}

/* ── 3 · fool my picture AI: the child designs it ───────────────────────── */
type Tried = { shape: Shape; thought: Shape | "unsure"; said: Shape; fooled: boolean; nearestId: string | null; practice: boolean };
const MAX_TRIES = 3;
function FoolIt({ onDone, projectId, boardNote }: Props) {
  const mine = useLessonAI();
  const [usePractice, setUsePractice] = useState(false);
  const ai = useMemo(() => (usePractice ? practicePictureAI() : mine), [usePractice, mine]);
  const [phase, setPhase] = useState<"look" | "pick" | "draw" | "think" | "ask" | "check" | "result">("look");
  const [shape, setShape] = useState<Shape | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [thought, setThought] = useState<Shape | "unsure" | null>(null);
  const [looking, setLooking] = useState(false);
  const [answer, setAnswer] = useState<{ says: Shape; nearestId: string | null } | null>(null);
  const [checked, setChecked] = useState<Fit | null>(null);
  const [tries, setTries] = useState<Tried[]>([]);
  const [finished, setFinished] = useState(false);
  const wrongChecks = useRef<string[]>([]);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const last = tries[tries.length - 1];
  // a tricky drawing that fooled MY picture AI is saved in this lesson's ledger, for Lesson 5
  const save = (t: Tried) => {
    if (!projectId || ai.kind !== "mine") return;
    useStore.getState().doodleApply(projectId, (current: DoodleLedger) => {
      const r = recordTrick(current ?? emptyLedger(projectId), ai, { b64: packPixels(pixels), shape: t.shape, thought: t.thought === "unsure" ? null : t.thought, said: t.said, taskId: FOOL_TASK });
      return r.ok ? r.ledger : current;
    });
  };
  const doneDrawing = () => {
    const small = tooSmall(strokes);
    if (small) { setHint({ tone: "hint", text: small }); return; }
    const looks = shapeLooks(pixels);
    if (looks && shape && looks !== shape) { setHint({ tone: "hint", text: `Is that a ${shape}? Draw a ${shape}, a new way.` }); return; }
    setPhase("think"); setHint(null);
    noteFool(`Drew a ${shape}, now guessing what it will say`, tries, false);
  };
  const ask = () => {
    if (looking) return;
    setLooking(true); setHint(null);
    later(() => { setLooking(false); const r = askAI(ai, pixels)!; setAnswer({ says: r.says, nearestId: r.nearestId ?? null }); setPhase("check"); noteFool(`The AI said ${name(r.says)}, checking if it fits`, tries, false); }, 1100, timer);
  };
  const check = (f: Fit) => {
    if (!answer || !shape || !thought || checked) return;
    const fits = answer.says === shape;
    if (f === "fits" && !fits) { wrongChecks.current = [...wrongChecks.current, FIT_CHOICES.find((x) => x.id === f)!.label]; noteFool(`The AI said ${name(answer.says)}, checking if it fits`, tries, false); setHint({ tone: "again", text: `Look again. You drew a ${shape}. It said ${name(answer.says)}.` }); return; }
    if (f === "not" && fits) { wrongChecks.current = [...wrongChecks.current, FIT_CHOICES.find((x) => x.id === f)!.label]; noteFool(`The AI said ${name(answer.says)}, checking if it fits`, tries, false); setHint({ tone: "again", text: `Look again. You drew a ${shape}, and it said ${name(answer.says)}. That fits.` }); return; }
    setChecked(f);
    const t: Tried = { shape, thought, said: answer.says, fooled: !fits, nearestId: answer.nearestId, practice: ai.kind === "practice" };
    if (t.fooled) save(t);
    const n = [...tries, t];
    setTries(n); setPhase("result");
    noteFool("Deciding whether to try another way", n, t.fooled || n.length >= MAX_TRIES);
    if (t.fooled) { setHint({ tone: "right", text: "You fooled it! Say it: “It never saw one drawn this way.”" }); setFinished(true); onDone(); }
    else if (n.length >= MAX_TRIES) { setHint({ tone: "right", text: "It said the right name every time. That's an honest result too." }); setFinished(true); onDone(); }
    else setHint({ tone: "hint", text: "Great test! It wasn't fooled this time. That's an honest result." });
  };
  const again = (practice: boolean) => {
    if (practice) setUsePractice(true);
    setStrokes([]); setThought(null); setAnswer(null); setChecked(null); setShape(null); setPhase("pick"); setHint(null);
    noteFool(practice ? "Chose the practice picture AI, picking a name to draw" : "Picking a name to draw", tries, false);
  };
  // the teacher's words for this board, after every step the child takes (phase, try, wrong check, finish)
  const noteFool = (stage: string, all: Tried[], fin: boolean) => safeNote(boardNote, "Fool the picture AI", () => foolNote({
    tries: all.map((t) => ({ shape: name(t.shape), thought: label(t.thought), said: name(t.said), fooled: t.fooled, practice: t.practice })), maxTries: MAX_TRIES, stage, wrongChecks: wrongChecks.current, finished: fin }));
  const yours = ai.kind === "mine" ? "your picture AI" : "the practice picture AI";
  const instruction = finished ? (last?.fooled ? "It never saw one drawn this way." : "An honest result.")
    : phase === "look" ? "1. How were its examples drawn? Look closely."
    : phase === "pick" ? "2. Which of its names will you draw, a new way?"
    : phase === "draw" ? `2. Draw a ${shape}, a way it never saw.`
    : phase === "think" ? "3. What will it say? Show me with your hands."
    : phase === "ask" ? `Now ask ${yours}.`
    : phase === "check" ? "Look at your drawing. Does its answer fit?"
    : last?.fooled ? "It never saw one drawn this way." : "Not fooled. Try another way?";
  const how = finished ? undefined : phase === "look" ? "look, then tap I looked" : phase === "pick" ? "tap a name"
    : phase === "draw" ? "draw it, then tap done" : phase === "think" ? "show it, then tap your guess"
    : phase === "ask" ? (looking ? undefined : "tap Ask") : phase === "check" ? "tap an answer" : "tap one to go on";
  const options = finished ? null
    : phase === "look" ? <Choice testId="fool-looked" onClick={() => { setPhase("pick"); noteFool("Looked at its examples, picking a name to draw", tries, false); }}>👀 I looked</Choice>
    : phase === "pick" ? (["circle", "triangle"] as Shape[]).map((s) => <Choice key={s} testId={`fool-pick-${s}`} onClick={() => { setShape(s); setPhase("draw"); noteFool(`Drawing a ${s}`, tries, false); }}>{s === "circle" ? "⭕ Circle" : "🔺 Triangle"}</Choice>)
    : phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="fool-done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "think" ? GUESSES.map((g) => <Choice key={g.id} testId={`fool-think-${g.id}`} onClick={() => { setThought(g.id); setPhase("ask"); noteFool(`Thought ${g.label}, about to ask the AI`, tries, false); setHint({ tone: "hint", text: "Your thought came first. Keep it, whatever it says." }); }}>{g.label}</Choice>)
    : phase === "ask" ? null
    : phase === "check" ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fool-fit-${c.id}`} onClick={() => check(c.id)}>{c.label}</Choice>)
    : <><Choice testId="fool-again" onClick={() => again(false)}>✏️ Try another way</Choice>{ai.kind === "mine" ? <Choice testId="fool-practice" onClick={() => again(true)}>Try the practice picture AI</Choice> : null}</>;
  const showStar = phase === "result" && last?.fooled ? last.nearestId : null;
  // its examples while the child looks and draws, and on a fooled result (its most alike one starred)
  const showExamples = phase === "look" || phase === "pick" || phase === "draw" || !!showStar;
  return (
    <ActivityFrame task={ai.kind === "mine" ? "Fool my picture AI" : "Fool the practice picture AI"} step={Math.min(tries.length + 1, MAX_TRIES)} of={MAX_TRIES} hint={hint} instruction={instruction} how={how} options={options}>
      <div className="flex flex-col items-center gap-2">
        <WithExamples examples={(beside) => showExamples ? <ExamplesRow ai={ai} at={-1} star={showStar} beside={beside} still={!showStar} /> : null}>
          <div className="flex items-center gap-4">
            {phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label={`Draw a ${shape} a new way`} size={sized(167)} testId="m8l4-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: MUTED }} />
              : phase === "look" || phase === "pick" ? null
              : <span className="grid place-items-center rounded-3xl" style={{ width: sized(104), height: sized(104), border: "3px solid transparent" }}><BareDrawing doodle={strokes} size={sized(90)} label="your tricky drawing" /></span>}
            {phase === "look" || phase === "pick" ? null : <RailAiBox width={sized(125)} lit={!!answer} tag={tagOf(ai)} screen={looking || answer ? <AiScreen said={answer?.says ?? null} looking={looking} /> : null}
              cta={phase === "ask" ? <RailCta label={looking ? "Asking…" : `▶ Ask ${ai.kind === "mine" ? "my" : "the practice"} picture AI`} can={!looking} onClick={ask} testId="fool-ask" /> : undefined} />}
          </div>
        </WithExamples>
        {phase === "think" || phase === "ask" || phase === "check" || phase === "result" ? <HabitStrip thought={thought ? label(thought) : undefined} said={answer ? name(answer.says) : undefined} checked={checked} /> : null}
        <PracticeNote ai={ai} />
      </div>
    </ActivityFrame>
  );
}

/* ── 4 · is it broken? run them all again ───────────────────────────────── */
function SameBoard({ onDone, projectId, boardNote }: Props) {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  const l3 = useStore((s) => s.projects[L3_LESSON]?.doodle);
  const l4 = useStore((s) => (projectId ? s.projects[projectId]?.doodle : undefined));
  // fixed when the board opens: the list does not change under the child
  const [{ ai, items }] = useState(() => rerunList(myPictureAI(l2), l3, l4));
  const [guess, setGuess] = useState<"same" | "new" | null>(null);
  const [at, setAt] = useState(-1);
  const [now, setNow] = useState<Shape[]>([]);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const ran = now.length === items.length;
  const short = useShort();
  const note = (g: "same" | "new" | null, out: Shape[]) => safeNote(boardNote, "Is it broken?", () => sameNote({ guess: g ? (g === "same" ? "The same as before" : "Something new") : null,
    items: items.map((it, j) => ({ label: it.label, before: name(it.before), now: out[j] ? name(out[j]) : null })) }));
  const run = () => {
    if (!guess || at >= 0 || ran) return;
    const out: Shape[] = [];
    const step = (k: number) => {
      if (k >= items.length) {
        setAt(-1);
        const same = out.every((s, j) => s === items[j].before);
        setHint({ tone: guess === "same" ? "right" : "hint", text: same ? "The same as before, every one. Testing did not change it. Fooled is not broken." : "Look: some answers changed." });
        onDone(); return;
      }
      setAt(k);
      later(() => { out.push(askAI(ai, items[k].px)!.says); setNow([...out]); note(guess, out); step(k + 1); }, 700, timer);
    };
    setHint(null); step(0);
  };
  return (
    <ActivityFrame task="Is it broken?" step={!guess ? 1 : 2} of={2} hint={hint}
      instruction={ran ? "Same drawings, same answers. It is not broken." : !guess ? "We run these again. Will it say the same as before, or something new? Show me with your fingers." : "Run them all again."}
      how={ran ? undefined : !guess ? "show it, then tap your guess" : at >= 0 ? undefined : "tap Run"}
      options={ran ? null : !guess ? <><Choice testId="same-same" onClick={() => { setGuess("same"); note("same", []); }}>☝️ The same as before</Choice><Choice testId="same-new" onClick={() => { setGuess("new"); note("new", []); }}>✌️ Something new</Choice></>
        : null}>
      <div className={`flex items-center ${short ? "flex-row-reverse" : "flex-col"}`} style={{ gap: short ? sized(28) : 12 }}>
        <div className="flex items-start" style={{ gap: sized(20) }}>
          {items.map((it, k) => (
            <span key={it.id} data-testid={`same-${k}`} className="inline-flex flex-col items-center gap-1 rounded-2xl" style={{ padding: 10, minWidth: 150, border: "3px solid transparent" }}>
              <span className="font-bold" style={{ fontSize: 14, color: at === k ? "#b45309" : MUTED }}>{at === k ? "▶ " : ""}{it.label}</span>
              {it.doodle ? <BareDrawing doodle={it.doodle} size={SMALL} label={it.label} /> : <InkView px={it.px} size={SMALL} label={it.label} />}
              <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>Before: {name(it.before)}</span>
              <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: now[k] ? (now[k] === it.before ? GREEN : RED) : "transparent" }}>Now: {now[k] ? name(now[k]) : "…"}</span>
            </span>
          ))}
        </div>
        <RailAiBox width={sized(104)} lit={ran} tag={tagOf(ai)} caption={ai.kind === "mine" ? "My picture AI: no Teach since then." : "The practice picture AI: no Teach since then."}
          cta={ran || !guess ? undefined : <RailCta label={at >= 0 ? "Running…" : "▶ Run them all again"} can={at < 0} onClick={run} testId="same-run" />} />
      </div>
    </ActivityFrame>
  );
}

export const DOODLE_M8L4_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l4-box": BoxBoard,
  "m8l4-why": WhyBoard,
  "m8l4-fool-it": FoolIt,
  "m8l4-same": SameBoard,
};
