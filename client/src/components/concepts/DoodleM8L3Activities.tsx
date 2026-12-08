/**
 * Teach the Machine Lesson 3 ("How Does It Answer?", doodle-l3-how-it-answers): the hands-on
 * turns, all in ActivityFrame (title · instruction · display with the drop places · options ·
 * feedback · navigation), like Lessons 1 and 2.
 *
 *   m8l3-compare        tap Ask; watch it compare with EVERY example, star the most alike, and
 *                       say that example's name (practice picture AI, x2)
 *   m8l3-finds-itself   tap one of MY examples to test MY picture AI: "same one!", it gives back
 *                       the name I gave it; then count: testing did not add an example
 *   m8l3-fair-sort      RoundChoice: taught with, or new to try? one drawing a round (the new ones look clearly new)
 *
 * The drag boards were re-pointed to the play template library (components/templates), Suneet 2026-11-12.
 *   m8l3-habit          the habit once: what I thought (before), what it said, what I checked
 *   m8l3-friend         "My picture AI is perfect! 3 right!": which tests were fair? (only 1)
 *   m8l3-test-mine      two fair tests of MY picture AI with the habit, saved for Lesson 4
 *
 * Every answer is the real picture AI (lib/doodle/m8l3Activities, pinned by its test). The
 * child's own AI is read from the Lesson 2 ledger; with none on this device, the practice AI,
 * and the screen says so. Deciding the right name never changes the AI (G6-8 L1/L2 critique):
 * only new or fixed examples and Teach do.
 */
import { sized } from "./stage";
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject, type ReactNode } from "react";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { rasterize } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank, tooSmall } from "@/lib/trainer/strokes";
import { packPixels, unpackPixels } from "@/lib/trainer/pack64";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { COMPARE, FRIEND, HABIT, HABIT2, L2_LESSON, SORT, askAI, askDrawing, drawingOf, myPictureAI, practicePictureAI, recordMyTest, type Check, type Really, type L3Drawing, type PictureAI, type Shape } from "@/lib/doodle/m8l3Activities";
import { ActivityFrame, Choice, Drawing, type HintTone } from "./ActivityFrame";
import { RailAiBox, RailCta } from "./RailTv";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { addSortTry, compareLines, fairSortLines, findsItselfLines, freshMineTest, friendLines, habitLines, ordinal, plainLabel, testMineLines, type HabitRound, type MineTest, type SortState } from "@/lib/doodle/m8l3Notes";
import { FIT_CHOICES, type Fit } from "./DoodleM8L2Activities";
import { ExampleTile, HabitBoxes } from "./DoodleM8L3Diagrams";
import { SlideTag } from "./DoodleM8L1Better";
import { InkView } from "./DoodleM8L4Diagrams";
import { ExampleInk, FlowArrow, GroupLabel, Ink, InkStyleContext, PlayTile, Shelf } from "./PlayBoard";
import { RoundChoice, RunStage, Says } from "@/components/templates";
import { TemplateTile } from "@/components/templates/parts";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
/** The teacher's record of this board: lib/doodle/m8l3Notes builds the lines; any error is swallowed (never reaches the child). */
const note = (boardNote: BoardNote | undefined, title: string, lines: () => string[]) => { try { boardNote?.(title, lines()); } catch { /* the teacher note is best effort */ } };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const INK = "#1e293b";
const MUTED = "#64748b";
const BLUE = "#2563eb";
export const useHint = () => useState<{ tone: HintTone; text: string } | null>(null);
export const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
export function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }

/** My picture AI from Lesson 2 on this device, else the practice one. */
export function useLessonAI(): PictureAI {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  return useMemo(() => myPictureAI(l2) ?? practicePictureAI(), [l2]);
}
/** One line under the board when it is the practice picture AI, so nobody thinks it is theirs. */
export const PracticeNote = ({ ai }: { ai: PictureAI }) => ai.kind === "practice"
  ? <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Today we test a practice picture AI.</span>
  : null;
/** The tag on the machine itself when it is the practice picture AI (G6-8 L3 critique P2-1). */
export const tagOf = (ai: PictureAI) => ai.kind === "practice" ? "Practice" : undefined;
/** Name choices with their hand shapes (deck: arms in a circle, fingers in a triangle, the not-sure hand). */
export const GUESSES: { id: Shape | "unsure"; label: string }[] = [{ id: "circle", label: "⭕ Circle" }, { id: "triangle", label: "🔺 Triangle" }, { id: "unsure", label: "🤚 Not sure" }];

export function AiScreen({ said, looking }: { said: Shape | null; looking?: boolean }) {
  if (looking) return <span className="font-extrabold" style={{ fontSize: 24, color: MUTED, letterSpacing: 4 }}>…</span>;
  if (!said) return <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>;
  return <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong data-testid="l3-says" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{name(said)}</strong></span>;
}
export const ArrowR = () => <svg aria-hidden width="40" height="24" viewBox="0 0 64 36"><line x1="4" y1="18" x2="46" y2="18" stroke="#E8731A" strokeWidth="8" strokeLinecap="round" /><path d="M42 4 L62 18 L42 32 Z" fill="#E8731A" /></svg>;

/** The compare sweep: each example lights up in turn, then the most alike one is starred. */
export function useSweep(count: number, timer: MutableRefObject<number | undefined>) {
  const [at, setAt] = useState(-1);
  const run = (then: () => void) => {
    let k = 0;
    const step = () => { setAt(k); k += 1; if (k <= count) later(step, 380, timer); else { setAt(-1); then(); } };
    step();
  };
  return { at, run };
}
/** Its examples, drawing first, big enough to compare by eye (G6-8 L3 critique P1-1: at 14px a
 *  child reads the labels, not the drawings). A tall window: ONE row across the top of the board.
 *  A short one (no room for a row above): BESIDE the board, the drawings still 56px; one row
 *  when a "most alike" badge needs room above it, else (`still`) a tight grid. */
export function useShort(max = 780) {
  const [short, setShort] = useState(() => typeof window !== "undefined" && window.innerHeight < max);
  useEffect(() => { const on = () => setShort(window.innerHeight < max); window.addEventListener("resize", on); return () => window.removeEventListener("resize", on); }, [max]);
  return short;
}
export function ExamplesRow({ ai, at, star, starLabel = "⭐ most alike", title, beside, still }: { ai: PictureAI; at: number; star: string | null; starLabel?: string; title?: string; beside?: boolean; still?: boolean }) {
  const n = ai.examples.length;
  const grid = beside && still;
  return (
    <div className={`flex items-center rounded-3xl ${grid ? "flex-col" : beside ? "flex-col gap-1" : "gap-3"}`} style={{ padding: grid ? "2px 12px 4px" : beside ? "6px 22px 8px" : "4px 22px 6px", border: "3px solid transparent" }}>
      <span className="font-extrabold text-center" style={{ fontSize: "var(--play-a, 14px)", color: INK, lineHeight: 1.2, maxWidth: beside ? undefined : 110 }}>{title ?? (ai.kind === "practice" ? "The practice picture AI's examples" : "My examples")}</span>
      <div className="grid gap-x-2" style={{ paddingTop: grid ? 0 : 20, rowGap: grid ? 2 : 6, gridTemplateColumns: `repeat(${beside ? (n > 4 ? 3 : 2) : n}, auto)` }}>
        {ai.examples.map((e, k) => (
          <ExampleTile key={e.id} e={e} bare size={beside ? 56 : 58}
            label={star === e.id ? <span className="font-extrabold" style={{ fontSize: 14, color: BLUE }}>{starLabel}</span> : at === k ? <span className="font-bold" style={{ fontSize: 14, color: "#b45309" }}>alike?</span> : undefined} />
        ))}
      </div>
    </div>
  );
}
/** A board with its picture AI's examples: in a row above it, or beside it on a short window. */
export function WithExamples({ examples, children }: { examples: (beside: boolean) => ReactNode; children: ReactNode }) {
  const beside = useShort();
  return (
    <div className={`flex items-center justify-center ${beside ? "" : "flex-col"}`} style={{ gap: beside ? sized(35) : sized(14) }}>
      {beside ? null : examples(false)}
      {children}
      {beside ? examples(true) : null}
    </div>
  );
}

/* ── 1 · watch it compare (Adhyayan "simulator": tap Ask, watch it work) ────── */
/** The drawing size on a rebuilt board: the new drawing and every example the same size, so a child
 *  compares them by eye (like things are the same size, PLAY-DESIGN-RULES.md). */
const TILE = 48;
/** Its examples on a rebuilt board: a quiet label over equal tiles, 3 a row; the sweep's focus and the
 *  most alike one in the system purple. */
function ExamplesGrid({ ai, at, star, starLabel = "⭐ most alike", cols = 3 }: { ai: PictureAI; at: number; star: string | null; starLabel?: string; cols?: number }) {
  return (
    <Shelf label={ai.kind === "practice" ? "Practice picture AI's examples" : "My examples"}>
      <div className="grid" style={{ gridTemplateColumns: `repeat(${Math.min(cols, ai.examples.length)}, auto)`, columnGap: 4, rowGap: 4 }}>
        {ai.examples.map((e, k) => (
          <PlayTile key={e.id} name={<SlideTag flat name={name(e.name)} />} mark={star === e.id ? "pick" : at === k ? "focus" : undefined} badge={star === e.id ? starLabel : undefined}>
            <ExampleInk e={e} size={TILE} />
          </PlayTile>
        ))}
      </div>
    </Shelf>
  );
}
function Compare({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const [round, setRound] = useState(0);
  const [asked, setAsked] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [answer, setAnswer] = useState<{ says: Shape; nearestId: string } | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const sweep = useSweep(ai.examples.length, timer);
  const d = COMPARE[Math.min(round, COMPARE.length - 1)];
  const doodle = drawingOf(d)!;
  const done = round >= COMPARE.length;
  // what the child has seen so far, for the teacher's record
  const seen = useRef<{ shown: string; said: string | null; nearest: string | null }[]>([]);
  const record = (finished = false) => note(boardNote, "Watch it compare", () => compareLines({ total: COMPARE.length, rounds: seen.current, finished }));
  const ask = () => {
    if (asked || done) return;
    setAsked(true); setSweeping(true); setHint(null);
    seen.current = [...seen.current.slice(0, round), { shown: `a ${d.shape}`, said: null, nearest: null }]; record();
    sweep.run(() => {
      setSweeping(false);
      const r = askDrawing(ai, d)!;
      setAnswer(r);
      const at = ai.examples.findIndex((x) => x.id === r.nearestId);
      seen.current = seen.current.map((x, k) => k === round ? { ...x, said: name(r.says), nearest: at >= 0 ? `the ${ordinal(at + 1)} example (${name(ai.examples[at].name)})` : null } : x);
      record();
      setHint({ tone: "right", text: `It found the most alike example. That one is named ${name(r.says)}, so it says ${name(r.says)}.` });
      later(() => {
        const n = round + 1;
        if (n >= COMPARE.length) { setRound(n); record(true); onDone(); return; }
        setRound(n); setAsked(false); setAnswer(null); setHint(null);
      }, 4500, timer); // long enough for a class to read the answer and the most alike one
    });
  };
  return (
    <ActivityFrame task="Watch it compare" step={Math.min(round + 1, COMPARE.length)} of={COMPARE.length} hint={hint}
      instruction={done ? "It finds the most alike example. It says its name." : !asked ? "Ask the picture AI. Watch it compare." : sweeping ? "It compares with every example…" : "It says the name of the most alike one."}
      how={done || asked ? undefined : "tap Ask"}
      options={null}>
      <RunStage input={{ testId: "compare-new", name: "New drawing", picture: <Ink doodle={doodle} size={TILE} label="the new drawing" /> }}
        machine={<RailAiBox width={150} lit={!!answer} tag={tagOf(ai)} screen={asked || done ? <Says testId="l3-says" said={answer ? name(answer.says) : null} looking={sweeping} waiting /> : null}
          cta={<RailCta label="▶ Ask the picture AI" can={!asked && !done} onClick={ask} testId="compare-ask" />} />}
        aside={<ExamplesGrid ai={ai} at={sweep.at} star={answer?.nearestId ?? null} />} />
    </ActivityFrame>
  );
}

/* ── 2 · it finds itself: test one of MY examples ───────────────────────── */
function FindsItself({ onDone, boardNote }: Props) {
  const ai = useLessonAI();
  const [picked, setPicked] = useState<string | null>(null);
  const [sweeping, setSweeping] = useState(false);
  const [answer, setAnswer] = useState<{ says: Shape; nearestId: string; sameDrawing: boolean } | null>(null);
  const [counting, setCounting] = useState(false);
  const [doneNow, setDoneNow] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const sweep = useSweep(ai.examples.length, timer);
  const n = ai.examples.length;
  const e = ai.examples.find((x) => x.id === picked) ?? null;
  // what the child did, for the teacher's record
  const countPicks = useRef<string[]>([]);
  const log = useRef<{ position: number; name: string; said: string | null; sameDrawing: boolean; counting: boolean; finished: boolean } | null>(null);
  const record = () => note(boardNote, "Test one of its examples", () => findsItselfLines({
    owner: ai.kind === "mine" ? "their own" : "the practice", examples: n, picked: log.current ? { position: log.current.position, name: log.current.name } : null,
    said: log.current?.said ?? null, sameDrawing: log.current?.sameDrawing ?? false, counting: log.current?.counting ?? false, countPicks: countPicks.current, finished: log.current?.finished ?? false }));
  // a tap gives one of its examples to the picture AI (it was a drag)
  const give = (id: string) => {
    if (picked) return;
    const ex = ai.examples.find((x) => x.id === id);
    if (!ex) return;
    setPicked(ex.id); setSweeping(true); setHint(null);
    log.current = { position: ai.examples.indexOf(ex) + 1, name: name(ex.name), said: null, sameDrawing: false, counting: false, finished: false }; record();
    sweep.run(() => {
      setSweeping(false);
      const r = askAI(ai, pixelsOf(ex))!;
      setAnswer(r);
      if (log.current) log.current = { ...log.current, said: name(r.says), sameDrawing: r.sameDrawing };
      record();
      setHint({ tone: "right", text: `Same one! Nothing is more alike than the same drawing. So it says the name ${ai.kind === "mine" ? "you" : "people"} gave it: ${name(r.says)}.` });
      later(() => { setCounting(true); if (log.current) log.current = { ...log.current, counting: true }; record(); }, 2400, timer);
    });
  };
  const count = (right: boolean) => {
    if (!counting || doneNow) return;
    countPicks.current = [...countPicks.current, right ? `Still ${n}` : `Now ${n + 1}`];
    if (!right) { setHint({ tone: "again", text: `Look again. Count its examples: still ${n}. Testing does not add one.` }); record(); return; }
    if (log.current) log.current = { ...log.current, finished: true };
    record();
    setDoneNow(true); setHint({ tone: "right", text: `Still ${n}. Testing does not teach it. Only Teach does.` }); onDone();
  };
  return (
    <ActivityFrame task={ai.kind === "mine" ? "Test one of my examples" : "Test one of its examples"} step={counting ? 2 : 1} of={2} hint={hint}
      instruction={doneNow ? "It gives back the name it was taught. And testing did not teach it." : counting ? `We tested it. How many examples does it have now?` : !picked ? `Test it with one of ${ai.kind === "mine" ? "YOUR" : "its"} examples.` : sweeping ? "It compares with every example…" : "It found the same drawing."}
      how={doneNow ? undefined : counting ? "tap an answer" : !picked ? "tap an example" : undefined}
      options={doneNow ? null : counting
        ? <><Choice testId="count-same" onClick={() => count(true)}>Still {n}</Choice><Choice testId="count-more" onClick={() => count(false)}>Now {n + 1}</Choice></>
        : null}>
      <RunStage input={{ testId: "itself-slot", size: TILE, placeholder: "", name: e ? name(e.name) : undefined, picture: e ? <ExampleInk e={e} size={TILE} /> : null }}
        machine={<RailAiBox width={150} lit={!!answer} tag={tagOf(ai)} screen={picked ? <Says testId="l3-says" said={answer ? name(answer.says) : null} looking={sweeping} waiting /> : null} />}
        // its examples ARE the options: tap one to test it (one place to look, nothing moves)
        aside={
        <div className="flex flex-col items-center" style={{ gap: 14 }}>
          <GroupLabel>{ai.kind === "practice" ? "Practice picture AI's examples" : "My examples"}</GroupLabel>
          <div className="grid" style={{ gridTemplateColumns: `repeat(${n <= 6 ? n : Math.ceil(n / 2)}, auto)`, columnGap: 12, rowGap: 14 }}>
            {ai.examples.map((x, k) => {
              const star = answer?.nearestId === x.id;
              return (
                <TemplateTile key={x.id} testId={`finds-${x.id}`} label={`an example named ${name(x.name)}`} disabled={!!picked} onClick={() => give(x.id)}
                  state={star ? "selected" : picked && sweep.at === k ? "selected" : "idle"} picture={<ExampleInk e={x} size={TILE} />}
                  name={star ? (answer?.sameDrawing ? "⭐ Same one!" : name(x.name)) : name(x.name)} width={TILE + 40} />
              );
            })}
          </div>
        </div>
        } />
    </ActivityFrame>
  );
}
/** An example's own pixels, to ask the picture AI about it exactly as it was taught. */
function pixelsOf(e: PictureAI["examples"][number]): Float32Array {
  if (e.card?.b64) return unpackPixels(e.card.b64);
  const d = drawingOf({ id: e.id, ref: e.packRef, shape: e.name });
  return d ? rasterize(d) : new Float32Array();
}

/* ── 3 · taught with, or new to try? (RoundChoice) ───────────────────────── */
function FairSort({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const letter = (id: string) => "ABCD"[SORT.findIndex((x) => x.id === id)];
  // RoundChoice reports every box answer, right or wrong, through onTry
  const state = useRef<SortState>({ picks: {}, solved: [] });
  const onTry = (t: { round: string; box: string; right: boolean }) => {
    state.current = addSortTry(state.current, { taught: "Taught with", new: "New to try" }, t);
    note(boardNote, "Taught with, or new to try?", () => fairSortLines({
      rounds: SORT.map((c) => ({ letter: letter(c.id), picks: state.current.picks[c.id] ?? [], solved: state.current.solved.includes(c.id) })), finished: state.current.solved.length >= SORT.length }));
  };
  return (
    <RoundChoice task="Taught with, or new to try?" subjectLabel="Is it one of these?" size="sm" onDone={onDone} onTry={onTry}
      aside={<ExamplesGrid ai={ai} at={-1} star={null} cols={6} />}
      doneText="Only a new drawing makes a fair test." doneInstruction="A fair test is a new drawing."
      boxes={[{ id: "taught", icon: "📚", label: "Taught with" }, { id: "new", icon: "🆕", label: "New to try" }]}
      rounds={SORT.map((c) => ({
        id: c.id, answer: c.taught ? "taught" : "new", name: `Drawing ${letter(c.id)}`,
        subject: [{ type: "doodle" as const, value: drawingOf(c)!, alt: `drawing ${letter(c.id)}` }],
        prompt: `Is drawing ${letter(c.id)} one of its examples?`,
        right: c.taught ? "Yes! One of its examples. Testing it tells us nothing new." : c.id === "sort-b" ? "Yes! It is not one of its examples. A new drawing, a fair test." : "Yes! A new drawing to try.",
        wrong: c.taught ? `Look again. Find drawing ${letter(c.id)} in its examples. It is the very same drawing.`
          : c.id === "sort-b" ? "Look for it in its examples. Is the very same drawing there? No. It's new, so it's a fair test."
          : `Look again. Is drawing ${letter(c.id)} one of its examples? No. It's new to try.`,
      }))} />
  );
}

/* ── 4 · the habit: think, ask, check, twice ─────────────────────────────── */
// One part per screen (Suneet 2026-11-14): Think (only the drawing; Ask waits in the rail), Ask (their thought
// pinned beside the drawing, kept), Check (its answer on the TV; the drawing decides), then the habit as a
// receipt. Twice: round 2 is a triangle with rounded corners (HABIT2), so many children think Circle while it
// says Triangle, which is right: the thought is kept and the drawing decides. The chant comes last, after the doing.
const HABIT_ROUNDS = [HABIT, HABIT2];
type HabitPhase = "think" | "ask" | "check" | "done";
/** Where they are in the habit: three plain words (no boxes); done ones get a tick. */
function HabitTrail({ phase }: { phase: HabitPhase }) {
  const at = ["think", "ask", "check"].indexOf(phase);
  return (
    <div data-testid="habit-trail" className="flex justify-center font-extrabold" style={{ gap: 22, fontSize: 15 }}>
      {["Think", "Ask", "Check"].map((w, k) => {
        const done = phase === "done" || k < at;
        return <span key={w} style={{ color: done ? "#15803d" : k === at ? "var(--play-pick)" : "#b9b4c8" }}>{done ? "✓" : k + 1} {w}</span>;
      })}
    </div>
  );
}
/** The child's thought, pinned beside the drawing once made: a note to look at (flat, no box). */
const PinnedThought = ({ label }: { label: string }) => (
  <span data-testid="habit-thought" className="flex flex-col items-center" style={{ gap: 2 }}>
    <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.06em", color: MUTED }}>I thought</span>
    <span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{label}</span>
  </span>
);
function HabitBoard({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const [round, setRound] = useState(0);
  const d = HABIT_ROUNDS[round];
  const last = round === HABIT_ROUNDS.length - 1;
  const doodle = useMemo(() => drawingOf(d)!, [d]);
  const real = useMemo(() => askDrawing(ai, d)!, [ai, d]);
  const [phase, setPhase] = useState<HabitPhase>("think");
  const [thought, setThought] = useState<Shape | "unsure" | null>(null);
  const [looking, setLooking] = useState(false);
  const [said, setSaid] = useState<Shape | null>(null);
  const [rows, setRows] = useState<{ thought: string; said: string }[]>([]);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const labelOf = (g: Shape | "unsure") => GUESSES.find((x) => x.id === g)!.label;
  // what the child did in each test, for the teacher's record
  const log = useRef<HabitRound[]>([]);
  const upd = (patch: (cur: HabitRound) => Partial<HabitRound>, finished = false) => {
    const next = [...log.current];
    const cur = next[round] ?? { thought: null, said: null, checkWrong: [], checked: null };
    next[round] = { ...cur, ...patch(cur) };
    log.current = next;
    note(boardNote, "Our testing habit", () => habitLines({ rounds: next, total: HABIT_ROUNDS.length, finished }));
  };
  const think = (g: Shape | "unsure") => { if (phase !== "think") return; setThought(g); setPhase("ask"); setHint(null); upd(() => ({ thought: plainLabel(labelOf(g)) })); };
  const ask = () => {
    if (phase !== "ask" || looking) return;
    setLooking(true); setHint(null);
    later(() => {
      setLooking(false); setSaid(real.says); setPhase("check"); upd(() => ({ said: name(real.says) }));
      if (thought !== real.says) setHint({ tone: "hint", text: "Your thought was different, and that's OK. Keep it. Now check the drawing." });
    }, 1100, timer);
  };
  const doCheck = (f: Fit) => {
    if (phase !== "check" || !said) return;
    if (f === "unsure") { setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); upd((c) => ({ checkWrong: [...c.checkWrong, "Not sure"] })); return; }
    if (f === "not") {
      setHint({ tone: "again", text: d.rounded ? "Look again at its corners. Count them: 1, 2, 3. Three corners make a triangle." : `Look again. Is the drawing a ${d.shape}? It said ${name(said)}.` });
      upd((c) => ({ checkWrong: [...c.checkWrong, "Does not fit"] }));
      return;
    }
    upd(() => ({ checked: "Fits" }), last);
    setRows((r) => [...r, { thought: labelOf(thought!), said: name(said) }]);
    setPhase("done");
    setHint({ tone: "right", text: last ? "Two tests, the same three things, kept apart." : "I thought · It said · I checked. Three things, kept apart." });
    if (last) onDone();
  };
  const next = () => { setRound(round + 1); setPhase("think"); setThought(null); setSaid(null); setHint(null); };

  const instruction = phase === "think" ? (round ? "A tricky one! What will it say? Show me with your hands: 3, 2, 1!" : "A new drawing. What will it say? Show me with your hands: 3, 2, 1!")
    : phase === "ask" ? "Your thought is kept. Now ask it."
    : phase === "check" ? `It said ${name(said!)}. Look at the drawing. Does its answer fit?`
    : last ? "Say it with me: I thought. It said. I checked." : "That's the habit! Three things, kept apart.";
  const how = phase === "think" ? "show it, then tap your guess" : phase === "ask" ? "tap Ask" : phase === "check" ? "tap an answer" : last ? undefined : "tap Next drawing";
  const options = phase === "think" ? GUESSES.map((g) => <Choice key={g.id} testId={`think-${g.id}`} onClick={() => think(g.id)}>{g.label}</Choice>)
    : phase === "check" ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} onClick={() => doCheck(c.id)}>{c.label}</Choice>)
    : phase === "done" && !last ? <Choice testId="habit-next" onClick={next}>Next drawing →</Choice>
    : null;
  const cell = (s: string, color = INK) => <span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color }}>{s}</span>;
  const head = (s: string) => <span className="font-extrabold" style={{ fontSize: 14, color: "var(--play-pick)" }}>{s}</span>;
  return (
    <ActivityFrame task="Our testing habit" step={round + 1} of={HABIT_ROUNDS.length} hint={hint} instruction={instruction} how={how} options={options}>
      <div className="flex flex-col items-center" style={{ gap: sized(26) }}>
        <HabitTrail phase={phase} />
        {phase === "done" ? (
          // the habit as a receipt: three columns, one row per test so far (plain text, nothing to tap)
          <div data-testid="habit-receipt" className="grid items-end justify-items-center" style={{ gridTemplateColumns: "repeat(3, auto)", columnGap: sized(44), rowGap: 12 }}>
            {head("1 I thought")}{head("2 It said")}{head("3 I checked")}
            {rows.map((r, k) => <span key={k} className="contents">{cell(r.thought)}{cell(r.said)}{cell("👍 Fits", "#15803d")}</span>)}
          </div>
        ) : (
          <div className="flex items-center" style={{ gap: sized(40) }}>
            <Ink doodle={doodle} size={phase === "think" ? 150 : 120} label={round ? "a tricky drawing" : "a new drawing"} />
            {thought ? <PinnedThought label={labelOf(thought)} /> : null}
          </div>
        )}
        {/* the TV stands in the rail while there is something to ask or see; the receipt gives the rail back */}
        {phase !== "done" ? <RailAiBox width={150} lit={!!said} tag={tagOf(ai)} screen={looking || said ? <AiScreen said={said} looking={looking} /> : null}
          caption={phase === "think" ? "Think first" : undefined}
          cta={<RailCta label={looking ? "Asking…" : "▶ Ask it"} can={phase === "ask" && !looking} onClick={ask} testId="habit-ask" />} /> : null}
      </div>
    </ActivityFrame>
  );
}

/* ── 5 · the friend's "perfect" picture AI: which tests were fair? ──────── */
// As Lesson 5's Is it fixed? (Suneet 2026-11-14): the claim over a row of the three tests, each with a grey "?";
// then one test a screen, big, beside the examples it might be one of; then the same row with what each was
// (fair, or not a test), and the count. One thing on screen at a time, the evidence on the board.
function Friend({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const answers = useMemo(() => FRIEND.map((d) => askDrawing(ai, d)!), [ai]);
  const [started, setStarted] = useState(false);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [counted, setCounted] = useState(false);
  const [hint, setHint] = useHint();
  const marking = started && i < FRIEND.length;
  // what the child answered, for the teacher's record (tests reached so far, then the count)
  const picks = useRef<string[][]>(FRIEND.map(() => []));
  const solvedN = useRef(0);
  const countPicks = useRef<string[]>([]);
  const record = (counted = false) => note(boardNote, "Is it really perfect?", () => friendLines({
    tests: FRIEND.slice(0, Math.min(solvedN.current + 1, FRIEND.length)).map((t, k) => ({ said: name(answers[k].says), picks: picks.current[k], solved: k < solvedN.current })),
    countPicks: countPicks.current, countStarted: solvedN.current >= FRIEND.length, counted }));
  const mark = (fair: boolean) => {
    if (!marking) return;
    const d = FRIEND[i];
    picks.current[i] = [...picks.current[i], fair ? "A new drawing" : "One of its examples"];
    if (fair !== d.fair) { record(); setHint({ tone: "again", text: d.fair ? "Look again. Is this drawing in its examples? No. It's new, so it IS a fair test." : "Look again. Find this drawing in its examples. It's the same one, so it's no test." }); return; }
    solvedN.current = i + 1; record();
    setMarks({ ...marks, [d.id]: fair });
    setHint(i + 1 < FRIEND.length ? { tone: "right", text: fair ? "Yes, a fair test: a new drawing." : "Right. One of its examples: we already knew its answer." } : null);
    setI(i + 1);
  };
  const count = (n: number) => {
    if (!started || marking || counted) return;
    countPicks.current = [...countPicks.current, String(n)];
    if (n !== 1) { setHint({ tone: "again", text: "Look again. Count the 🆕 fair ones." }); record(); return; }
    record(true);
    setCounted(true); setHint({ tone: "right", text: "Only 1 fair test, not 3. It did well on that one. To really know, test with more new drawings." }); onDone();
  };
  const d = marking ? FRIEND[i] : null;
  // the three tests in one row: what it said, then (once checked) fair or not a test
  const row = (
    <div className="flex items-end justify-center" style={{ gap: sized(52) }}>
      {FRIEND.map((t, k) => {
        const m = marks[t.id];
        return (
          <div key={t.id} data-testid={t.id} className="flex flex-col items-center" style={{ gap: 6 }}>
            <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Test {k + 1}</span>
            <Ink doodle={drawingOf(t)!} size={96} label={`test ${k + 1}`} />
            <span className="font-extrabold" style={{ fontSize: 18, color: INK }}>It said {name(answers[k].says)}</span>
            {m === undefined ? <span className="font-extrabold" style={{ fontSize: 26, lineHeight: 1.2, color: "#cbd5e1" }}>?</span>
              : <span className="font-extrabold" style={{ fontSize: 18, color: m ? "#065f46" : "#b91c1c" }}>{m ? "🆕 fair" : "📚 not a test"}</span>}
          </div>
        );
      })}
    </div>
  );
  return (
    <ActivityFrame task="Is it really perfect?" step={!started ? 1 : marking ? i + 2 : FRIEND.length + 2} of={FRIEND.length + 2} hint={hint}
      instruction={counted ? "Fair tests use new drawings." : !started ? "Your friend says: “My picture AI is perfect! 3 right!”"
        : marking ? `Test ${i + 1}: is this drawing one of its examples?` : "How many FAIR tests did the friend do?"}
      how={counted ? undefined : !started ? "tap Let's check" : marking ? "tap an answer" : "tap a number"}
      options={counted ? null : !started ? <Choice testId="friend-start" onClick={() => { setStarted(true); setHint(null); record(); }}>Let's check →</Choice>
        : marking ? <><Choice testId="friend-not" onClick={() => mark(false)}>📚 One of its examples</Choice><Choice testId="friend-fair" onClick={() => mark(true)}>🆕 A new drawing</Choice></>
        : [1, 2, 3].map((n) => <Choice key={n} testId={`friend-count-${n}`} onClick={() => count(n)}>{n}</Choice>)}>
      {d ? (
        // one test, big, beside the examples it might be one of
        <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={-1} star={null} title="The friend's picture AI's examples" beside={beside} still />}>
          <div className="flex flex-col items-center" style={{ gap: 6 }}>
            <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Test {i + 1}</span>
            <Ink doodle={drawingOf(d)!} size={120} label={`test ${i + 1}`} />
          </div>
        </WithExamples>
      ) : row}
    </ActivityFrame>
  );
}

/* ── 6 · test MY picture AI: two fair tests with the habit ──────────────── */
type Done = { thought: Shape | "unsure"; said: Shape; check: Check; really?: Really; px: Float32Array };
/** "What is it really?" after "Does not fit": it can only say its examples' names, so a star is "something else". */
const REALLY: { id: Really; label: string }[] = [{ id: "circle", label: "⭕ Circle" }, { id: "triangle", label: "🔺 Triangle" }, { id: "other", label: "✏️ Something else" }];
/** What another lesson may change about this board. The defaults are Lesson 3's board exactly. */
export type TestMineOpts = {
  /** always the prepared picture AI (never a saved one from another lesson), and nothing is saved */
  prepared: boolean;
  rounds: number;
  /** the step is done after this many rounds; the rest are optional */
  doneAfter: number;
  guesses: typeof GUESSES;
  really: typeof REALLY;
  title: (ai: PictureAI) => string;
  thoughtTitle: string;
  thoughtWord: string;
  drawLine: (round: number) => string;
  thinkLine: string;
  askLabel: string;
  thoughtHint: string;
  fitsText: string;
  unsureText: string;
  reallyText: (r: Really, yourAI: string) => string;
  doneText: string | null;
  finalLine: string;
  finalText: (ai: PictureAI) => string;
  /** the drawing pad's size (before the play scale) */
  padSize: number;
};
export const LIVE_TEST_MINE: TestMineOpts = {
  prepared: false, rounds: 2, doneAfter: 2, guesses: GUESSES, really: REALLY,
  title: (ai) => (ai.kind === "mine" ? "Test my picture AI" : "Test the practice picture AI"),
  thoughtTitle: "What I thought", thoughtWord: "I thought",
  drawLine: (n) => `Test ${n}: draw a NEW circle or triangle.`,
  thinkLine: "What will it say? Show it with your hands.",
  askLabel: "▶ Ask my picture AI",
  thoughtHint: "Your thought came first. Keep it, whatever it says.",
  fitsText: "It fits! A fair test, saved.",
  unsureText: "Not sure is an honest check. It's saved as not sure.",
  reallyText: (r, yourAI) => r === "other"
    ? `It can only say Circle or Triangle. Those are its examples' names. Saying it does not change ${yourAI}.`
    : `You decide: it's a ${name(r)}. Saying it does not change ${yourAI}. Only new examples and Teach do.`,
  doneText: null,
  finalLine: "Two fair tests, with the habit.",
  finalText: (ai) => `Two fair tests of ${ai.kind === "mine" ? "your" : "the practice"} picture AI${ai.kind === "mine" ? ", saved for next time" : ""}.`,
  padSize: 167,
};
/** AI02 N01 step 9: the prepared picture AI only, a guess of Circle or Triangle (it cannot be skipped), done
 *  after 1 round (2 and 3 optional), no "saved" or "fair" (nothing is saved; "fair" is a later lesson's word). */
export const N01_TEST_MINE: TestMineOpts = {
  ...LIVE_TEST_MINE,
  prepared: true, rounds: 3, doneAfter: 1,
  guesses: GUESSES.filter((g) => g.id !== "unsure"),
  really: REALLY.filter((r) => r.id !== "other"),
  title: () => "Draw, guess, check",
  thoughtTitle: "My guess", thoughtWord: "My guess",
  drawLine: (n) => (n === 1 ? "Draw a circle or a triangle, big." : `Round ${n}: draw one more, big.`),
  thinkLine: "What will it say? Show 1 or 2 fingers.",
  askLabel: "▶ See what the AI says",
  thoughtHint: "Your guess came first. Keep it, whatever it says.",
  fitsText: "It fits! You checked it.",
  unsureText: "Not sure is an honest check.",
  // its answer did not fit: the drawing fooled it, so it is one for the class Tricky List (Suneet 2026-12-08)
  reallyText: (r) => `You decide: it's a ${name(r)}. It fooled the AI! Tell your teacher for our Tricky List.`,
  doneText: "You did a round! Want to try one more?",
  finalLine: "Three rounds: guess, see, check.",
  finalText: () => "Three rounds! You guessed, then you checked.",
  // "draw it big": a 6-year-old's finger needs room (playtest 2026-12-08: 167 was too small on an iPad)
  padSize: 250,
};
function TestMine({ onDone, projectId, boardNote, opts = LIVE_TEST_MINE }: Props & { opts?: TestMineOpts }) {
  const lessonAI = useLessonAI();
  const prepared = useMemo(() => practicePictureAI(), []);
  const ai = opts.prepared ? prepared : lessonAI;
  const GUESSES = opts.guesses, REALLY = opts.really;
  const doneCalled = useRef(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [phase, setPhase] = useState<"draw" | "think" | "ask" | "check" | "really">("draw");
  const [checked, setChecked] = useState<Fit | null>(null);
  const [thought, setThought] = useState<Shape | "unsure" | null>(null);
  const [looking, setLooking] = useState(false);
  const [said, setSaid] = useState<Shape | null>(null);
  const [tests, setTests] = useState<Done[]>([]);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const ROUNDS = opts.rounds;
  const finished = tests.length >= ROUNDS;
  // what the child did in each test, for the teacher's record (the trials are also in the doodle ledger)
  const cur = useRef<MineTest>(freshMineTest());
  const doneNotes = useRef<MineTest[]>([]);
  const locked = useRef(false); // this test's answer is accepted: no second finish while its result shows
  const record = () => note(boardNote, "Test my picture AI", () => testMineLines({ owner: ai.kind === "mine" ? "their own" : "the practice", tests: doneNotes.current, current: cur.current, total: ROUNDS }));
  // a fair test of MY picture AI is saved in this lesson's ledger (a test card + a trial), for Lesson 4
  const save = (t: Done) => {
    if (!projectId || ai.kind !== "mine") return;
    useStore.getState().doodleApply(projectId, (current: DoodleLedger) => {
      const r = recordMyTest(current ?? emptyLedger(projectId), ai, { b64: packPixels(t.px), thought: t.thought === "unsure" ? null : t.thought, said: t.said, check: t.check, really: t.really, taskId: "test-my-ai" });
      return r.ok ? r.ledger : current;
    });
  };
  const doneDrawing = () => {
    const small = tooSmall(strokes);
    if (small) { setHint({ tone: "hint", text: small }); return; }
    setPhase("think"); setHint(null);
    cur.current = { ...cur.current, drawn: true }; record();
  };
  const think = (g: Shape | "unsure") => { cur.current = { ...cur.current, thought: plainLabel(label(g)) }; record(); setThought(g); setPhase("ask"); setHint({ tone: "hint", text: opts.thoughtHint }); };
  const ask = () => {
    if (looking) return;
    setLooking(true); setHint(null);
    later(() => { setLooking(false); const says = askAI(ai, pixels)!.says; setSaid(says); setPhase("check"); cur.current = { ...cur.current, said: name(says) }; record(); }, 1100, timer);
  };
  const yourAI = ai.kind === "mine" ? "your picture AI" : "the picture AI";
  const finish = (t: Done, text: string, tone: HintTone) => {
    save(t);
    locked.current = true;
    doneNotes.current = [...doneNotes.current, cur.current]; cur.current = freshMineTest(); record();
    const n = [...tests, t];
    setTests(n);
    setHint({ tone, text });
    later(() => { locked.current = false; setStrokes([]); setThought(null); setSaid(null); setChecked(null); setPhase("draw"); if (n.length >= ROUNDS) setHint({ tone: "right", text: opts.finalText(ai) });
      else if (n.length === opts.doneAfter && opts.doneText) setHint({ tone: "right", text: opts.doneText });
      // the step is done after `doneAfter` rounds (Lesson 3: all of them); the rest stay on the board, optional
      if (n.length >= opts.doneAfter && !doneCalled.current) { doneCalled.current = true; onDone(); } }, 2600, timer);
  };
  const check = (f: Fit) => {
    if (!said || !thought || checked || locked.current) return;
    const looks = shapeLooks(pixels);
    const checkLabel = plainLabel(FIT_CHOICES.find((c) => c.id === f)!.label);
    if (f === "fits" && looks && looks !== said) { setHint({ tone: "again", text: `Look again. Is your drawing a ${said}? It said ${name(said)}.` }); cur.current = { ...cur.current, checkWrong: [...cur.current.checkWrong, checkLabel] }; record(); return; }
    if (f === "not" && looks === said) { setHint({ tone: "again", text: `Look again. Is your drawing a ${said}? Then ${name(said)} fits.` }); cur.current = { ...cur.current, checkWrong: [...cur.current.checkWrong, checkLabel] }; record(); return; }
    setChecked(f);
    cur.current = { ...cur.current, check: checkLabel };
    // its answer does not fit: ask what it really is, never assume the other shape (a star is neither)
    if (f === "not") { setPhase("really"); setHint(null); record(); return; }
    finish({ thought, said, check: f === "fits" ? "fits" : "unsure", px: pixels }, f === "unsure" ? opts.unsureText : opts.fitsText, f === "unsure" ? "hint" : "right");
  };
  const really = (r: Really) => {
    if (!said || !thought || phase !== "really" || locked.current) return;
    const reallyLabel = plainLabel(REALLY.find((c) => c.id === r)!.label);
    if (r === said) { setHint({ tone: "again", text: `It said ${name(said)}. If it's really a ${said}, its answer fits.` }); cur.current = { ...cur.current, reallyWrong: [...cur.current.reallyWrong, reallyLabel] }; record(); return; }
    cur.current = { ...cur.current, really: reallyLabel };
    // deciding the right name does NOT change it (G6-8 contract)
    const text = opts.reallyText(r, yourAI);
    finish({ thought, said, check: "not", really: r, px: pixels }, text, "hint");
  };
  const instruction = finished ? opts.finalLine
    : phase === "draw" ? opts.drawLine(tests.length + 1)
    : phase === "think" ? opts.thinkLine
    : phase === "ask" ? "Now ask it." : phase === "really" ? "It does not fit. What is it really?" : "Look at your drawing. Does its answer fit?";
  const how = finished ? undefined : phase === "draw" ? "draw it, then tap done" : phase === "think" ? "show it, then tap your guess"
    : phase === "ask" ? "tap Ask" : phase === "really" ? "tap its name" : "tap an answer";
  const options = finished ? null
    : phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="mine-done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "think" ? GUESSES.map((g) => <Choice key={g.id} testId={`mine-think-${g.id}`} onClick={() => think(g.id)}>{g.label}</Choice>)
    : phase === "ask" ? null
    : phase === "really" ? REALLY.map((c) => <Choice key={c.id} testId={`mine-really-${c.id}`} onClick={() => really(c.id)}>{c.label}</Choice>)
    : FIT_CHOICES.map((c) => <Choice key={c.id} disabled={!!checked} testId={`mine-fit-${c.id}`} onClick={() => check(c.id)}>{c.label}</Choice>);
  const label = (g: Shape | "unsure") => GUESSES.find((x) => x.id === g)!.label;
  return (
    <ActivityFrame task={opts.title(ai)} step={Math.min(tests.length + 1, ROUNDS)} of={ROUNDS} hint={hint} instruction={instruction} how={how} options={options}>
      <div className="flex flex-col items-center gap-2">
        {finished ? (
          <div data-testid="mine-results" className="flex gap-4">
            {tests.map((t, k) => (
              <span key={k} className="inline-flex flex-col items-center gap-1 rounded-2xl" style={{ padding: 10, border: "3px solid transparent", minWidth: 170 }}>
                <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Test {k + 1}</span>
                <InkView px={t.px} size={96} label={`test ${k + 1}`} />
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{opts.thoughtWord}: {label(t.thought)}</span>
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>It said: {name(t.said)}</span>
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>I checked: {t.check === "fits" ? "👍 Fits" : t.check === "not" ? "👎 Does not fit" : "🤚 Not sure"}</span>
                {t.really ? <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>It's really: {t.really === "other" ? "something else" : name(t.really)}</span> : null}
              </span>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-4">
            {phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label="Draw a new drawing to test" size={sized(opts.padSize)} testId="m8l3-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: MUTED }} />
              : <span className="grid place-items-center rounded-3xl" style={{ width: sized(104), height: sized(104), border: "3px solid transparent" }}><Ink doodle={strokes} size={90} label="your new drawing" /></span>}
            <RailAiBox width={150} lit={!!said} tag={opts.prepared ? undefined : tagOf(ai)} screen={looking || said ? <AiScreen said={said} looking={looking} /> : null}
              cta={<RailCta label={looking ? "Asking…" : opts.askLabel} can={phase === "ask" && !looking} onClick={ask} testId="mine-ask" />} />
          </div>
        )}
        {finished || phase === "draw" ? null : <HabitBoxes bare thoughtTitle={opts.thoughtTitle} thought={thought ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{label(thought)}</span> : undefined} said={said ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{name(said)}</span> : undefined}
          checked={checked ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: checked === "fits" ? "#065f46" : INK }}>{checked === "fits" ? "👍 Fits" : checked === "not" ? "👎 Does not fit" : "🤚 Not sure"}</span> : undefined} />}
        {opts.prepared ? null : <PracticeNote ai={ai} />}
      </div>
    </ActivityFrame>
  );
}

/** Lesson 3's boards draw children's drawings as crayon, the way Lessons 1-2 do: a drawing fills its place
 *  instead of sitting small inside a wide margin (2026-11-15). */
const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const DOODLE_M8L3_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l3-compare": crayon(Compare),
  "m8l3-finds-itself": crayon(FindsItself),
  "m8l3-fair-sort": crayon(FairSort),
  "m8l3-habit": crayon(HabitBoard),
  "m8l3-friend": crayon(Friend),
  "m8l3-test-mine": crayon(TestMine),
  // AI02 N01 step 9 (N01_TEST_MINE): the prepared picture AI, guess first, done after 1 round, nothing saved
  "m8l3-test-mine-n01": crayon((p: Props) => <TestMine {...p} opts={N01_TEST_MINE} />),
};
