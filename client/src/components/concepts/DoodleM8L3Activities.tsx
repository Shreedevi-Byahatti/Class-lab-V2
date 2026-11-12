/**
 * Teach the Machine Lesson 3 ("How Does It Answer?", doodle-l3-how-it-answers): the hands-on
 * turns, all in ActivityFrame (title · instruction · display with the drop places · options ·
 * feedback · navigation), like Lessons 1 and 2.
 *
 *   m8l3-compare        drag a new drawing in; watch it compare with EVERY example, star the
 *                       most alike, and say that example's name (practice picture AI, x2)
 *   m8l3-finds-itself   drag one of MY examples into MY picture AI: "same one!", it gives back
 *                       the name I gave it; then count: testing did not add an example
 *   m8l3-fair-sort      taught with, or new to try? (the new ones look clearly new: another hand, size or tilt)
 *   m8l3-habit          the habit once: what I thought (before), what it said, what I checked
 *   m8l3-friend         "My picture AI is perfect! 3 right!": which tests were fair? (only 1)
 *   m8l3-test-mine      two fair tests of MY picture AI with the habit, saved for Lesson 4
 *
 * Every answer is the real picture AI (lib/doodle/m8l3Activities, pinned by its test). The
 * child's own AI is read from the Lesson 2 ledger; with none on this device, the practice AI,
 * and the screen says so. Deciding the right name never changes the AI (G6-8 L1/L2 critique):
 * only new or fixed examples and Teach do.
 */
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
import { COMPARE, FRIEND, HABIT, L2_LESSON, SORT, askAI, askDrawing, drawingOf, myPictureAI, practicePictureAI, recordMyTest, type Check, type Really, type L3Drawing, type PictureAI, type Shape } from "@/lib/doodle/m8l3Activities";
import { ActivityFrame, Choice, Drawing, type HintTone } from "./ActivityFrame";
import { DropBox, UsedSpot, useDragDrop } from "./useDragDrop";
import { AiBox } from "./DoodleM8L2Diagrams";
import { FIT_CHOICES, type Fit } from "./DoodleM8L2Activities";
import { ExampleTile, HabitBoxes } from "./DoodleM8L3Diagrams";

type Props = { onDone: () => void; projectId?: string };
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
  ? <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>This is a practice picture AI. Yours isn't on this device today.</span>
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
export function Slot({ dd, holding, hotWhen, text = "Drop it here" }: { dd: ReturnType<typeof useDragDrop>; holding: ReactNode | null; hotWhen: boolean; text?: string }) {
  const hot = dd.over === "ai" || (hotWhen && !!dd.picked && !dd.dragging);
  return (
    <div {...dd.target("ai", "the picture AI")} className="grid place-items-center rounded-3xl"
      style={{ width: "min(150px, 20vh, 11vw)", height: "min(150px, 20vh, 11vw)", border: `3px ${holding || hot ? "solid" : "dashed"} ${hot ? INK : holding ? "#cbd5e1" : "#94a3b8"}`, background: hot ? "#f1f5f9" : "#f8fafc" }}>
      {holding ?? <span className="font-bold text-center" style={{ alignSelf: "start", fontSize: "var(--play-a, 14px)", color: "#94a3b8", padding: "12px 10px 0" }}>{text}</span>}
    </div>
  );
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
    <div className={`flex items-center rounded-3xl bg-white ${grid ? "flex-col" : beside ? "flex-col gap-1" : "gap-3"}`} style={{ padding: grid ? "2px 12px 4px" : beside ? "6px 22px 8px" : "4px 22px 6px", border: "3px solid #cbd5e1" }}>
      <span className="font-extrabold text-center" style={{ fontSize: "var(--play-a, 14px)", color: INK, lineHeight: 1.2, maxWidth: beside ? undefined : 110 }}>{title ?? (ai.kind === "practice" ? "The practice picture AI's examples" : "My examples")}</span>
      <div className="grid gap-x-2" style={{ paddingTop: grid ? 0 : 20, rowGap: grid ? 2 : 6, gridTemplateColumns: `repeat(${grid ? (n > 4 ? 3 : 2) : n}, auto)` }}>
        {ai.examples.map((e, k) => (
          <ExampleTile key={e.id} e={e} size={beside ? 56 : "min(64px, 8.4vh)"} ring={star === e.id ? BLUE : at === k ? "#f59e0b" : undefined}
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
    <div className={`flex items-center justify-center ${beside ? "" : "flex-col"}`} style={{ gap: beside ? "clamp(16px, 2.4vw, 36px)" : "clamp(10px, 2vh, 20px)" }}>
      {beside ? null : examples(false)}
      {children}
      {beside ? examples(true) : null}
    </div>
  );
}

/* ── 1 · watch it compare ───────────────────────────────────────────────── */
function Compare({ onDone }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const [round, setRound] = useState(0);
  const [inSlot, setInSlot] = useState(false);
  const [sweeping, setSweeping] = useState(false);
  const [answer, setAnswer] = useState<{ says: Shape; nearestId: string } | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const sweep = useSweep(ai.examples.length, timer);
  const d = COMPARE[Math.min(round, COMPARE.length - 1)];
  const doodle = drawingOf(d)!;
  const done = round >= COMPARE.length;
  const dd = useDragDrop({
    onDrop: (piece) => {
      if (piece !== d.id || inSlot) return;
      setInSlot(true); setSweeping(true); setHint(null);
      sweep.run(() => {
        setSweeping(false);
        const r = askDrawing(ai, d)!;
        setAnswer(r);
        setHint({ tone: "right", text: `It found the most alike example. That one is named ${name(r.says)}, so it says ${name(r.says)}.` });
        later(() => {
          const n = round + 1;
          if (n >= COMPARE.length) { setRound(n); onDone(); return; }
          setRound(n); setInSlot(false); setAnswer(null); setHint(null);
        }, 2600, timer);
      });
    },
    demoPiece: round === 0 && !inSlot ? d.id : null,
    onMiss: () => setHint({ tone: "hint", text: "Drop it in the dashed box, next to the picture AI." }),
  });
  return (
    <ActivityFrame task="Watch it compare" step={Math.min(round + 1, COMPARE.length)} of={COMPARE.length} hint={hint}
      instruction={done ? "It finds the most alike example. It says its name." : !inSlot ? "Drag the new drawing into the picture AI." : sweeping ? "It compares with every example…" : "It says the name of the most alike one."}
      options={done || inSlot ? null : <div {...dd.piece(d.id, "the new drawing")} className="rounded-2xl"><Drawing doodle={doodle} size={88} label="a new drawing" /></div>}>
      <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={sweep.at} star={answer?.nearestId ?? null} beside={beside} />}>
        <div className="flex items-center" style={{ gap: "clamp(8px, 1vw, 16px)" }}>
          <Slot dd={dd} holding={inSlot || done ? <Drawing doodle={doodle} size="min(126px, 17vh, 9vw)" label="the new drawing" /> : null} hotWhen={!inSlot} text="Drop the new drawing here" />
          <ArrowR />
          <AiBox width="min(190px, 24vh, 13vw)" lit={!!answer} tag={tagOf(ai)} screen={inSlot || done ? <AiScreen said={answer?.says ?? null} looking={sweeping} /> : null} />
        </div>
      </WithExamples>
      {dd.ghost(() => <Drawing doodle={doodle} size={104} label="a new drawing" />)}
      {dd.demo}
    </ActivityFrame>
  );
}

/* ── 2 · it finds itself: test one of MY examples ───────────────────────── */
function FindsItself({ onDone }: Props) {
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
  const dd = useDragDrop({
    onDrop: (piece) => {
      if (picked) return;
      const ex = ai.examples.find((x) => x.id === piece);
      if (!ex) return;
      setPicked(ex.id); setSweeping(true); setHint(null);
      sweep.run(() => {
        setSweeping(false);
        const r = askAI(ai, pixelsOf(ex))!;
        setAnswer(r);
        setHint({ tone: "right", text: `Same one! Nothing is more alike than the same drawing. So it says the name ${ai.kind === "mine" ? "you" : "people"} gave it: ${name(r.says)}.` });
        later(() => setCounting(true), 2400, timer);
      });
    },
    demoPiece: !picked ? ai.examples[0]?.id ?? null : null,
    onMiss: () => setHint({ tone: "hint", text: "Drop it in the dashed box, next to the picture AI." }),
  });
  const count = (right: boolean) => {
    if (!counting || doneNow) return;
    if (!right) { setHint({ tone: "again", text: `Look again. Count its examples: still ${n}. Testing does not add one.` }); return; }
    setDoneNow(true); setHint({ tone: "right", text: `Still ${n}. Testing does not teach it. Only Teach does.` }); onDone();
  };
  return (
    <ActivityFrame task={ai.kind === "mine" ? "Test one of my examples" : "Test one of its examples"} step={counting ? 2 : 1} of={2} hint={hint}
      instruction={doneNow ? "It gives back the name it was taught. And testing did not teach it." : counting ? `We tested it. How many examples does it have now?` : !picked ? `Drag one of ${ai.kind === "mine" ? "YOUR" : "its"} examples into the picture AI.` : sweeping ? "It compares with every example…" : "It found the same drawing."}
      options={doneNow ? null : counting
        ? <><Choice testId="count-same" onClick={() => count(true)}>Still {n}</Choice><Choice testId="count-more" onClick={() => count(false)}>Now {n + 1}</Choice></>
        : picked ? null
        : ai.examples.map((x) => <div key={x.id} {...dd.piece(x.id, `an example named ${name(x.name)}`)} className="rounded-2xl"><ExampleTile e={x} size={ai.examples.length > 4 ? 44 : 56} /></div>)}>
      <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={sweep.at} star={answer?.nearestId ?? null} starLabel={answer?.sameDrawing ? "⭐ same one!" : undefined} beside={beside} />}>
        <div className="flex items-center" style={{ gap: "clamp(8px, 1vw, 16px)" }}>
          <Slot dd={dd} holding={e ? <ExampleTile e={e} size="min(84px, 11vh)" /> : null} hotWhen={!picked} text="Drop an example here" />
          <ArrowR />
          <AiBox width="min(190px, 24vh, 13vw)" lit={!!answer} tag={tagOf(ai)} screen={picked ? <AiScreen said={answer?.says ?? null} looking={sweeping} /> : null} />
        </div>
      </WithExamples>
      {dd.ghost((id) => { const x = ai.examples.find((y) => y.id === id); return x ? <ExampleTile e={x} size={72} /> : null; })}
      {dd.demo}
    </ActivityFrame>
  );
}
/** An example's own pixels, to ask the picture AI about it exactly as it was taught. */
function pixelsOf(e: PictureAI["examples"][number]): Float32Array {
  if (e.card?.b64) return unpackPixels(e.card.b64);
  const d = drawingOf({ id: e.id, ref: e.packRef, shape: e.name });
  return d ? rasterize(d) : new Float32Array();
}

/* ── 3 · taught with, or new to try? ────────────────────────────────────── */
function FairSort({ onDone }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const [placed, setPlaced] = useState<Record<string, "taught" | "new">>({});
  const [hint, setHint] = useHint();
  const count = Object.keys(placed).length;
  const done = count === SORT.length;
  const letter = (id: string) => "ABCD"[SORT.findIndex((x) => x.id === id)];
  const dd = useDragDrop({
    onDrop: (piece, target) => {
      const c = SORT.find((x) => x.id === piece);
      if (!c || placed[c.id] || (target !== "taught" && target !== "new")) return;
      if ((target === "taught") !== c.taught) {
        setHint({ tone: "again", text: c.taught ? `Look again. Find drawing ${letter(c.id)} in its examples. It is the very same drawing.`
          : c.id === "sort-b" ? "Look for it in its examples. Is the very same drawing there? No. It's new, so it's a fair test."
          : `Look again. Is drawing ${letter(c.id)} one of its examples? No. It's new to try.` });
        return;
      }
      const next = { ...placed, [c.id]: target as "taught" | "new" };
      setPlaced(next);
      if (Object.keys(next).length === SORT.length) { setHint({ tone: "right", text: "Only a new drawing makes a fair test." }); onDone(); }
      else setHint({ tone: "right", text: c.taught ? "Yes! One of its examples. Testing it tells us nothing new." : c.id === "sort-b" ? "Yes! It is not one of its examples. A new drawing, a fair test." : "Yes! A new drawing to try." });
    },
    demoPiece: null,
    onMiss: () => setHint({ tone: "hint", text: "Drop it in one of the two boxes." }),
  });
  const tile = (c: L3Drawing, size: number) => (
    <span className="inline-flex flex-col items-center gap-1 rounded-2xl bg-white" style={{ padding: 6, border: "3px solid #cbd5e1" }}>
      <Drawing doodle={drawingOf(c)!} size={size} label={`drawing ${letter(c.id)}`} />
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{letter(c.id)}</span>
    </span>
  );
  const box = (id: "taught" | "new", icon: string, label: string) => (
    <DropBox key={id} {...dd.target(id, label)} compact icon={icon} label={label} hot={dd.over === id || (!!dd.picked && !dd.dragging)} holding={SORT.some((c) => placed[c.id] === id)}>
      {SORT.filter((c) => placed[c.id] === id).map((c) => <span key={c.id}>{tile(c, 48)}</span>)}
    </DropBox>
  );
  return (
    <ActivityFrame task="Taught with, or new to try?" step={Math.min(count + 1, SORT.length)} of={SORT.length} hint={hint}
      instruction={done ? "A fair test is a new drawing." : "Look at its examples. Drag each drawing into a box."}
      options={done ? null : SORT.map((c) => placed[c.id] ? <UsedSpot key={c.id} width={82} height={94} />
        : <div key={c.id} {...dd.piece(c.id, `drawing ${letter(c.id)}`)} data-testid={c.id} className="rounded-2xl">{tile(c, 58)}</div>)}>
      <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={-1} star={null} beside={beside} still />}>
        <div className="flex" style={{ gap: "clamp(12px, 2vw, 28px)" }}>{box("taught", "📚", "Taught with")}{box("new", "🆕", "New to try")}</div>
      </WithExamples>
      {dd.ghost((id) => { const c = SORT.find((x) => x.id === id); return c ? tile(c, 58) : null; })}
    </ActivityFrame>
  );
}

/* ── 4 · the habit, once together ───────────────────────────────────────── */
function HabitBoard({ onDone }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const doodle = drawingOf(HABIT)!;
  const real = useMemo(() => askDrawing(ai, HABIT)!, [ai]);
  const [thought, setThought] = useState<Shape | "unsure" | null>(null);
  const [looking, setLooking] = useState(false);
  const [said, setSaid] = useState<Shape | null>(null);
  const [check, setCheck] = useState<Fit | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const think = (g: Shape | "unsure") => {
    if (thought) return;
    setThought(g); setHint({ tone: "hint", text: "Your thought came first. Keep it, whatever it says." });
  };
  const ask = () => { if (!thought || said || looking) return; setLooking(true); setHint(null); later(() => { setLooking(false); setSaid(real.says); }, 1100, timer); };
  const doCheck = (f: Fit) => {
    if (!said || check) return;
    if (f === "unsure") { setHint({ tone: "hint", text: "It's OK not to be sure. Look closely: is it a circle or a triangle?" }); return; }
    if (f === "not") { setHint({ tone: "again", text: `Look again. Is the drawing a ${HABIT.shape}? It said ${name(said)}.` }); return; }
    setCheck(f); setHint({ tone: "right", text: "I thought · It said · I checked. Three things, kept apart." }); onDone();
  };
  const thoughtLabel = thought ? GUESSES.find((g) => g.id === thought)!.label : undefined;
  const options = check ? null
    : !thought ? GUESSES.map((g) => <Choice key={g.id} testId={`think-${g.id}`} onClick={() => think(g.id)}>{g.label}</Choice>)
    : !said ? <Choice testId="habit-ask" disabled={looking} onClick={ask}>{looking ? "Asking…" : "▶ Ask it"}</Choice>
    : FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} onClick={() => doCheck(c.id)}>{c.label}</Choice>);
  return (
    <ActivityFrame task="Our testing habit" step={!thought ? 1 : !said ? 2 : 3} of={3} hint={hint}
      instruction={check ? "That is the habit." : !thought ? "1. Look at the new drawing. What will it say? Show it with your hands, then tap." : !said ? "2. Now ask it." : "3. Look at the drawing. Does its answer fit?"}
      options={options}>
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-4">
          <span className="grid place-items-center rounded-3xl" style={{ width: "min(120px, 15vh)", height: "min(120px, 15vh)", border: "3px solid #cbd5e1", background: "#f8fafc" }}><Drawing doodle={doodle} size="min(100px, 13vh)" label="a new drawing" /></span>
          <ArrowR />
          <AiBox width="min(150px, 18vh)" lit={!!said} tag={tagOf(ai)} screen={looking || said ? <AiScreen said={said} looking={looking} /> : null} />
        </div>
        <HabitBoxes thought={thoughtLabel ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{thoughtLabel}</span> : undefined}
          said={said ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{name(said)}</span> : undefined}
          checked={check ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "#065f46" }}>👍 Fits</span> : undefined} />
      </div>
    </ActivityFrame>
  );
}

/* ── 5 · the friend's "perfect" picture AI: which tests were fair? ──────── */
function Friend({ onDone }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const answers = useMemo(() => FRIEND.map((d) => askDrawing(ai, d)!), [ai]);
  const [i, setI] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [counted, setCounted] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const marking = i < FRIEND.length;
  const mark = (fair: boolean) => {
    if (!marking) return;
    const d = FRIEND[i];
    if (fair !== d.fair) { setHint({ tone: "again", text: d.fair ? "Look again. Is this drawing in its examples? No. It's new, so it IS a fair test." : "Look again. Find this drawing in its examples. It's the same one, so it's no test." }); return; }
    setMarks({ ...marks, [d.id]: fair });
    setHint({ tone: "right", text: fair ? "Yes, a fair test: a new drawing." : "Right. One of its examples: we already knew its answer." });
    later(() => { setI(i + 1); setHint(null); }, 1100, timer);
  };
  const count = (n: number) => {
    if (marking || counted) return;
    if (n !== 1) { setHint({ tone: "again", text: "Count the fair tests: only the ones with new drawings." }); return; }
    setCounted(true); setHint({ tone: "right", text: "Only 1 fair test, not 3. It did well on that one. To really know, test with more new drawings." }); onDone();
  };
  return (
    <ActivityFrame task="Is it really perfect?" step={marking ? 1 : 2} of={2} hint={hint}
      instruction={counted ? "Fair tests use new drawings." : marking ? `Test ${i + 1}: was it a fair test? Look for it in the examples.` : "How many FAIR tests did the friend do?"}
      options={counted ? null : marking
        ? <><Choice testId="friend-fair" onClick={() => mark(true)}>🆕 Fair: a new drawing</Choice><Choice testId="friend-not" onClick={() => mark(false)}>📚 Not fair: one of its examples</Choice></>
        : [1, 2, 3].map((n) => <Choice key={n} testId={`friend-count-${n}`} onClick={() => count(n)}>{n}</Choice>)}>
      <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={-1} star={null} title="The friend's picture AI's examples" beside={beside} still />}>
        <div className="flex flex-col items-center gap-2">
          <span className="rounded-2xl font-extrabold" style={{ padding: "8px 14px", fontSize: "var(--play-a, 14px)", color: INK, background: "#ffffff", border: "3px solid #cbd5e1" }}>💬 “My picture AI is perfect! 3 right!”</span>
          <div className="flex gap-3">
            {FRIEND.map((d, k) => {
              const m = marks[d.id];
              const now = marking && k === i;
              return (
                <span key={d.id} data-testid={d.id} className="inline-flex flex-col items-center gap-1 rounded-2xl bg-white" style={{ padding: 8, border: `3px solid ${m === true ? "#10b981" : m === false ? "#dc2626" : now ? INK : "#e2e8f0"}`, opacity: marking && k > i ? 0.55 : 1 }}>
                  <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Test {k + 1}</span>
                  <Drawing doodle={drawingOf(d)!} size="min(84px, 11vh)" label={`test ${k + 1}`} />
                  <span className="font-extrabold" style={{ fontSize: 14, color: INK }}>It said {name(answers[k].says)}</span>
                  {m === undefined ? null : <span className="font-extrabold" style={{ fontSize: 14, color: m ? "#065f46" : "#b91c1c" }}>{m ? "🆕 fair" : "📚 not a test"}</span>}
                </span>
              );
            })}
          </div>
        </div>
      </WithExamples>
    </ActivityFrame>
  );
}

/* ── 6 · test MY picture AI: two fair tests with the habit ──────────────── */
type Done = { thought: Shape | "unsure"; said: Shape; check: Check; really?: Really; px: Float32Array };
/** "What is it really?" after "Does not fit": it can only say its examples' names, so a star is "something else". */
const REALLY: { id: Really; label: string }[] = [{ id: "circle", label: "⭕ Circle" }, { id: "triangle", label: "🔺 Triangle" }, { id: "other", label: "✏️ Something else" }];
function TestMine({ onDone, projectId }: Props) {
  const ai = useLessonAI();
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
  const ROUNDS = 2;
  const finished = tests.length >= ROUNDS;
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
  };
  const think = (g: Shape | "unsure") => { setThought(g); setPhase("ask"); setHint({ tone: "hint", text: "Your thought came first. Keep it, whatever it says." }); };
  const ask = () => {
    if (looking) return;
    setLooking(true); setHint(null);
    later(() => { setLooking(false); setSaid(askAI(ai, pixels)!.says); setPhase("check"); }, 1100, timer);
  };
  const yourAI = ai.kind === "mine" ? "your picture AI" : "the picture AI";
  const finish = (t: Done, text: string, tone: HintTone) => {
    save(t);
    const n = [...tests, t];
    setTests(n);
    setHint({ tone, text });
    later(() => { setStrokes([]); setThought(null); setSaid(null); setChecked(null); setPhase("draw"); if (n.length >= ROUNDS) { setHint({ tone: "right", text: `Two fair tests of ${ai.kind === "mine" ? "your" : "the practice"} picture AI${ai.kind === "mine" ? ", saved for next time" : ""}.` }); onDone(); } }, 2600, timer);
  };
  const check = (f: Fit) => {
    if (!said || !thought || checked) return;
    const looks = shapeLooks(pixels);
    if (f === "fits" && looks && looks !== said) { setHint({ tone: "again", text: `Look again. Is your drawing a ${said}? It said ${name(said)}.` }); return; }
    if (f === "not" && looks === said) { setHint({ tone: "again", text: `Look again. Is your drawing a ${said}? Then ${name(said)} fits.` }); return; }
    setChecked(f);
    // its answer does not fit: ask what it really is, never assume the other shape (a star is neither)
    if (f === "not") { setPhase("really"); setHint(null); return; }
    finish({ thought, said, check: f === "fits" ? "fits" : "unsure", px: pixels }, f === "unsure" ? "Not sure is an honest check. It's saved as not sure." : "It fits! A fair test, saved.", f === "unsure" ? "hint" : "right");
  };
  const really = (r: Really) => {
    if (!said || !thought || phase !== "really") return;
    if (r === said) { setHint({ tone: "again", text: `It said ${name(said)}. If it's really a ${said}, its answer fits.` }); return; }
    // deciding the right name does NOT change it (G6-8 contract)
    const text = r === "other"
      ? `It can only say Circle or Triangle. Those are its examples' names. Saying it does not change ${yourAI}.`
      : `You decide: it's a ${name(r)}. Saying it does not change ${yourAI}. Only new examples and Teach do.`;
    finish({ thought, said, check: "not", really: r, px: pixels }, text, "hint");
  };
  const instruction = finished ? "Two fair tests, with the habit."
    : phase === "draw" ? `Test ${tests.length + 1}: draw a NEW circle or triangle.`
    : phase === "think" ? "What will it say? Show it with your hands, then tap."
    : phase === "ask" ? "Now ask it." : phase === "really" ? "It does not fit. What is it really?" : "Look at your drawing. Does its answer fit?";
  const options = finished ? null
    : phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="mine-done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "think" ? GUESSES.map((g) => <Choice key={g.id} testId={`mine-think-${g.id}`} onClick={() => think(g.id)}>{g.label}</Choice>)
    : phase === "ask" ? <Choice testId="mine-ask" disabled={looking} onClick={ask}>{looking ? "Asking…" : "▶ Ask my picture AI"}</Choice>
    : phase === "really" ? REALLY.map((c) => <Choice key={c.id} testId={`mine-really-${c.id}`} onClick={() => really(c.id)}>{c.label}</Choice>)
    : FIT_CHOICES.map((c) => <Choice key={c.id} disabled={!!checked} testId={`mine-fit-${c.id}`} onClick={() => check(c.id)}>{c.label}</Choice>);
  const label = (g: Shape | "unsure") => GUESSES.find((x) => x.id === g)!.label;
  return (
    <ActivityFrame task={ai.kind === "mine" ? "Test my picture AI" : "Test the practice picture AI"} step={Math.min(tests.length + 1, ROUNDS)} of={ROUNDS} hint={hint} instruction={instruction} options={options}>
      <div className="flex flex-col items-center gap-2">
        {finished ? (
          <div data-testid="mine-results" className="flex gap-4">
            {tests.map((t, k) => (
              <span key={k} className="inline-flex flex-col items-center gap-1 rounded-2xl bg-white" style={{ padding: 10, border: "3px solid #cbd5e1", minWidth: 170 }}>
                <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Test {k + 1}</span>
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>I thought: {label(t.thought)}</span>
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>It said: {name(t.said)}</span>
                <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>I checked: {t.check === "fits" ? "👍 Fits" : t.check === "not" ? "👎 Does not fit" : "🤚 Not sure"}</span>
                {t.really ? <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>It's really: {t.really === "other" ? "something else" : name(t.really)}</span> : null}
              </span>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-4">
            {phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label="Draw a new drawing to test" size="min(200px, 24vh)" testId="m8l3-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: MUTED }} />
              : <span className="grid place-items-center rounded-3xl" style={{ width: "min(120px, 15vh)", height: "min(120px, 15vh)", border: "3px solid #cbd5e1", background: "#f8fafc" }}><Drawing doodle={strokes} size="min(100px, 13vh)" label="your new drawing" /></span>}
            <ArrowR />
            <AiBox width="min(150px, 18vh)" lit={!!said} tag={tagOf(ai)} screen={looking || said ? <AiScreen said={said} looking={looking} /> : null} />
          </div>
        )}
        {finished || phase === "draw" ? null : <HabitBoxes thought={thought ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{label(thought)}</span> : undefined} said={said ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{name(said)}</span> : undefined}
          checked={checked ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: checked === "fits" ? "#065f46" : INK }}>{checked === "fits" ? "👍 Fits" : checked === "not" ? "👎 Does not fit" : "🤚 Not sure"}</span> : undefined} />}
        <PracticeNote ai={ai} />
      </div>
    </ActivityFrame>
  );
}

export const DOODLE_M8L3_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l3-compare": Compare,
  "m8l3-finds-itself": FindsItself,
  "m8l3-fair-sort": FairSort,
  "m8l3-habit": HabitBoard,
  "m8l3-friend": Friend,
  "m8l3-test-mine": TestMine,
};
