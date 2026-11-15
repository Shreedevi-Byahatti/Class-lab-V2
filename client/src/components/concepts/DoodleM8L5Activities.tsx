/**
 * Teach the Machine Lesson 5 ("Can I Make It Better?", doodle-l5-make-better): the hands-on turns,
 * all in ActivityFrame (title · instruction · display · options · feedback · navigation), like
 * Lessons 1 to 4.
 *
 *   m8l5-which      a drawing fooled it: which example do we add, A (one more like it already has)
 *                   or B (drawn the way that fooled it)? and B needs its right name
 *   m8l5-before     the child PICKS the drawings to run again (one that fooled it, and a circle it
 *                   got right), runs them BEFORE Teach and marks each right or wrong
 *   m8l5-teach      draw a NEW one of the trick's kind (its shape, drawn that way), name it, check
 *                   the name, then Teach: a new model in this lesson's ledger (Lesson 2 untouched)
 *   m8l5-after      the SAME drawings after Teach: same or changed? right or wrong? what happened
 *   m8l5-is-it-fixed  "It changed, so it's fixed!": sort four real before/afters, then "right on every
 *                   drawing?" (no: one is still wrong, the evidence is on the board)
 *
 * Every answer is the real picture AI (lib/doodle/m8l5Activities, pinned by its test). "Before" for
 * the child's tricky drawing is read from Lesson 4, never re-made. The practice picture AI's Teach
 * lives in this page only and is never saved (it is not the child's).
 */
import { sized } from "./stage";
import { useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from "react";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Doodle, Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank, tooSmall } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { M8L5_TITLES, afterNote, beforeNote, fixedNote, teachNote, whichNote, type AfterRow, type BeforeRow, type FixedRow } from "@/lib/doodle/m8l5Notes";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { L2_LESSON, myPictureAI, practicePictureAI, type PictureAI, type Shape } from "@/lib/doodle/m8l3Activities";
import { L4_LESSON, afterAI, classExample, lessonSetup, outcomeOf, practiceAfter, recordRun, sayFor, teachMissingKind, type Outcome, type RunDrawing } from "@/lib/doodle/m8l5Activities";
import { ActivityFrame, Choice } from "./ActivityFrame";
import { RailAiBox, RailCta } from "./RailTv";
import { FIT_CHOICES, type Fit } from "./DoodleM8L2Activities";
import { AiScreen, ArrowR, ExamplesRow, PracticeNote, WithExamples, later, tagOf, useHint, useTimer } from "./DoodleM8L3Activities";
import { InkView } from "./DoodleM8L4Diagrams";
import { InkStyleContext } from "./PlayBoard";
import { whichDrawings } from "./DoodleM8L5Diagrams";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
/** The teacher note for a board: built by a pure function, never allowed to throw into the child's UI. */
const emit = (note: BoardNote | undefined, title: string, build: () => string[]) => { try { note?.(title, build()); } catch { /* best effort */ } };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const INK = "#1e293b";
const MUTED = "#64748b";
const GREEN = "#065f46";
const RED = "#b91c1c";
// grows with the screen now the frame is composed (was min(84px, 9.5vh): 84px tiles floating on a 690px stage)
const TILE = sized(90);
const OUTCOME: Record<Outcome, { label: string; color: string }> = {
  "got-better": { label: "Got better", color: GREEN }, "got-worse": { label: "Got worse", color: RED },
  "stayed-wrong": { label: "Stayed wrong", color: "#b45309" }, "stayed-right": { label: "Stayed right", color: "#334155" },
};

/** The practice picture AI's picks and Teach, for this page only (never saved). */
const practiceSession: { picks?: string[]; teach?: { px: Float32Array; name: Shape } } = {};

/** This lesson's picture AI and drawings, fixed when the board opens. */
function useSetup() {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  const l4 = useStore((s) => s.projects[L4_LESSON]?.doodle);
  const [setup] = useState(() => lessonSetup(myPictureAI(l2), l4));
  return setup;
}
/** A drawing the child only LOOKS AT: bare ink on the board (no frame, no white card: a box means "tap me"). Same outer size as ActivityFrame's Drawing. */
const Bare = ({ doodle, size = TILE, label }: { doodle: Doodle; size?: number | string; label: string }) => (
  <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ width: sized(size), height: sized(size), border: "3px solid transparent" }}>
    {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="#1e1b4b" strokeWidth={4.5} strokeLinecap="round" strokeLinejoin="round" />)}
  </svg>
);
/** a look-only picture holder: same space as the old frame, nothing drawn */
const BareHold = ({ children }: { children: ReactNode }) => <span style={{ padding: 6, border: "3px solid transparent" }}>{children}</span>;
const DrawingOf = ({ d, size = TILE }: { d: RunDrawing; size?: number | string }) =>
  d.doodle ? <Bare doodle={d.doodle} size={size} label={d.label} /> : <InkView px={d.px} size={size} label={d.label} />;
/** `tappable`: the child taps it, so it keeps its box (ring = picked). Otherwise it sits bare; `ring` only colours its name. */
const Tile = ({ d, ring, children, testId, tappable }: { d: RunDrawing; ring?: string; children?: ReactNode; testId?: string; tappable?: boolean }) => (
  <span data-testid={testId} className={`inline-flex flex-col items-center gap-1 rounded-2xl ${tappable ? "bg-white" : ""}`} style={{ padding: 8, minWidth: 128, border: `3px solid ${tappable ? ring ?? "#cbd5e1" : "transparent"}` }}>
    <span className="font-bold" style={{ fontSize: 14, color: !tappable && ring ? ring : MUTED }}>{d.label}</span>
    <DrawingOf d={d} />
    {children}
  </span>
);
const line = (text: string, color = INK) => <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color }}>{text}</span>;
const pickedOf = (setup: ReturnType<typeof lessonSetup>, l5: DoodleLedger | undefined): RunDrawing[] => {
  const ids = setup.ai.kind === "practice" ? practiceSession.picks : picksFromLedger(setup, l5);
  const chosen = ids?.length ? setup.choices.filter((c) => ids.includes(c.id)) : [];
  return chosen.length ? chosen : setup.choices.filter((c) => c.role === "fooled" || c.role === "circle" || c.role === "turned");
};
/** MY picks, read back from this lesson's "before" runs (they survive a reload); the trick always. */
function picksFromLedger(setup: ReturnType<typeof lessonSetup>, l5: DoodleLedger | undefined): string[] {
  if (!l5) return [];
  const runs = l5.trials.filter((t) => t.taskId === "before" && t.modelId === setup.ai.modelId).map((t) => l5.cards.find((c) => c.id === t.cardId)?.b64);
  const ids = setup.choices.filter((c) => c.role !== "fooled" && runs.includes(packPixels(c.px))).map((c) => c.id);
  return ids.length ? [setup.trick.id, ...ids] : [];
}

/* ── 1 · which example do we add? ───────────────────────────────────────── */
function Which({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const d = useMemo(() => whichDrawings(), []);
  const [phase, setPhase] = useState<"pick" | "name" | "done">("pick");
  const [hint, setHint] = useHint();
  const aTaps = useRef(0);
  const nameTries = useRef<string[]>([]);
  const note = (pickedB: boolean, nameRight: boolean) => emit(boardNote, M8L5_TITLES.which, () => whichNote({ aTaps: aTaps.current, pickedB, nameTries: nameTries.current, nameRight }));
  useEffect(() => { note(false, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (x: "a" | "b") => {
    if (phase !== "pick") return;
    if (x === "a") { aTaps.current += 1; note(false, false); setHint({ tone: "again", text: "It already has examples drawn like A. Look at the drawing that fooled it: which one is drawn THAT way?" }); return; }
    setHint({ tone: "right", text: "B! None of its examples is drawn that way. Will it fix it? We'll test to find out." });
    note(true, false); setPhase("name");
  };
  const nameIt = (ok: boolean) => {
    if (phase !== "name") return;
    nameTries.current = [...nameTries.current, ok ? "Yes: Triangle" : "No, any name is fine"]; note(true, ok);
    if (!ok) { setHint({ tone: "again", text: "A wrong name would teach it the wrong thing. Every example needs its right name." }); return; }
    setPhase("done"); setHint({ tone: "right", text: "Yes! B, with its right name: Triangle. Now we test before we teach." }); onDone();
  };
  // the child taps card A or B itself: no separate A / B buttons doing the same job (Suneet 2026-11-14). A card is a
  // box only while it can be tapped; once B is chosen they are look-only again, B marked as the one we add
  const option = (k: "a" | "b", doodle: typeof d.a) => {
    const inner = <><span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: phase !== "pick" && k === "b" ? "#15803d" : INK }}>{phase !== "pick" && k === "b" ? "✓ B" : k.toUpperCase()}</span><Bare doodle={doodle} size={TILE} label="a drawing" /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>Triangle</span></>;
    return phase === "pick"
      ? <button type="button" data-testid={`which-${k}`} aria-label={`example ${k.toUpperCase()}`} onClick={() => pick(k)} className="flex flex-col items-center gap-1 press-bounce"
          style={{ padding: "10px 16px 12px", background: "#fff", border: "2px solid var(--play-line, #d9d2ec)", borderRadius: 16, boxShadow: "0 4px 0 #e7e2f3", cursor: "pointer" }}>{inner}</button>
      : <span className="flex flex-col items-center gap-1" style={{ padding: "10px 16px 12px", border: "2px solid transparent", opacity: k === "a" ? 0.5 : 1 }}>{inner}</span>;
  };
  return (
    <ActivityFrame task="Which example do we add?" step={phase === "pick" ? 1 : 2} of={2} hint={hint}
      instruction={phase === "pick" ? "This fooled it. Which example do we add? Point to it first." : phase === "name" ? "Does B need its right name too?" : "The missing kind, with its right name."}
      how={phase === "pick" ? "point, then tap A or B" : phase === "name" ? "tap an answer" : undefined}
      options={phase === "name" ? <><Choice testId="which-name-yes" onClick={() => nameIt(true)}>Yes: Triangle</Choice><Choice testId="which-name-no" onClick={() => nameIt(false)}>No, any name is fine</Choice></> : null}>
      <div className="flex items-center" style={{ gap: sized(44) }}>
        <span className="flex flex-col items-center gap-1">{line("Fooled it", RED)}<Bare doodle={d.fooled} size={sized(97)} label="a drawing that fooled it" />
          <RailAiBox width={sized(104)} lit tag={tagOf(ai)} screen={<AiScreen said="circle" />} /></span>
        <span aria-hidden style={{ width: 3, alignSelf: "stretch", background: "#e2e8f0", borderRadius: 2 }} />
        {option("a", d.a)}{option("b", d.b)}
      </div>
    </ActivityFrame>
  );
}

/* ── 2 · before: pick the drawings, run them, mark them ──────────────────── */
// Pick 3 (the only boxes: they are tapped), then one drawing per screen, as the After board (Suneet 2026-11-14):
// press Ask it under the rail TV, it answers, the child marks right or wrong and the ✓ / ✗ appears. It ends on the
// row the After board starts from: each drawing with its before answer and mark, "After: ?".
type BeforePhase = "pick" | "ask" | "check" | "done";
function Before({ onDone, projectId, boardNote }: Props) {
  const setup = useSetup();
  const { ai, trick, choices } = setup;
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<BeforePhase>("pick");
  const [at, setAt] = useState(0);
  const [looking, setLooking] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const runs = useMemo(() => choices.filter((c) => picked.includes(c.id)), [choices, picked]);
  const c = runs[at];
  const before = (d: RunDrawing) => d.before ?? sayFor(ai, d);
  // for the teacher note: wrong Test presses, each drawing's marks in order, and which drawings it has answered so far
  const testTries = useRef(0);
  const marks = useRef<Record<string, string[]>>({});
  const asked = useRef<string[]>([]);
  const note = (pickedIds: string[], doneIds: string[], finished: boolean) => emit(boardNote, M8L5_TITLES.before, () => {
    const chosen = choices.filter((x) => pickedIds.includes(x.id));
    const rows: BeforeRow[] = chosen.filter((x) => asked.current.includes(x.id)).map((x) => ({ label: x.label, truth: name(x.truth), said: name(before(x)), marks: marks.current[x.id] ?? [], done: doneIds.includes(x.id) }));
    return beforeNote({ picked: chosen.map((x) => x.label), testTries: testTries.current, rows, finished });
  });
  useEffect(() => { note([], [], false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle = (id: string) => {
    if (phase !== "pick") return; setHint(null);
    const next = picked.includes(id) ? picked.filter((x) => x !== id) : picked.length >= 3 ? picked : [...picked, id];
    setPicked(next); note(next, [], false);
  };
  const test = () => {
    if (!picked.includes(trick.id)) { testTries.current += 1; note(picked, [], false); setHint({ tone: "hint", text: "Pick the one that fooled it. That's the one we want to help." }); return; }
    if (picked.length < 3) { testTries.current += 1; note(picked, [], false); setHint({ tone: "hint", text: "Pick 3 drawings." }); return; }
    if (!runs.some((d) => d.role === "circle")) { testTries.current += 1; note(picked, [], false); setHint({ tone: "hint", text: "What else should you check? A circle. Could Teach change it?" }); return; }
    setPhase("ask"); setAt(0); setHint(null);
  };
  const ask = () => {
    if (phase !== "ask" || looking || !c) return;
    setLooking(true);
    later(() => { setLooking(false); setPhase("check"); if (!asked.current.includes(c.id)) asked.current = [...asked.current, c.id]; note(picked, runs.slice(0, at).map((x) => x.id), false); }, 900, timer);
  };
  const mark = (right: boolean) => {
    if (phase !== "check" || !c) return;
    marks.current[c.id] = [...(marks.current[c.id] ?? []), right ? "Right" : "Wrong"];
    const doneBefore = runs.slice(0, at).map((x) => x.id);
    if (right !== (before(c) === c.truth)) { note(picked, doneBefore, false); setHint({ tone: "again", text: `Look again. It is a ${c.truth}, and it says ${name(before(c))}.` }); return; }
    if (at + 1 < runs.length) {
      note(picked, [...doneBefore, c.id], false);
      setHint({ tone: "right", text: right ? `Right: it says ${name(before(c))}.` : `Yes: ${name(before(c))} is wrong. It is a ${c.truth}.` });
      setAt(at + 1); setPhase("ask"); return;
    }
    // the before runs: saved for MY picture AI (the trick's before is Lesson 4's own trial)
    if (ai.kind === "mine" && projectId) {
      useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
        let l = cur ?? emptyLedger(projectId);
        for (const r of runs.filter((x) => x.role !== "fooled")) { const s = recordRun(l, ai, { b64: packPixels(r.px), truth: r.truth, said: before(r), when: "before" }); if (s.ok) l = s.ledger; }
        return l;
      });
    } else practiceSession.picks = picked;
    note(picked, runs.map((x) => x.id), true);
    setPhase("done"); setHint({ tone: "right", text: "Before, saved. Now we can see what Teach changes." }); onDone();
  };
  const one = phase === "ask" || phase === "check";
  const unknown = <span className="font-extrabold" style={{ fontSize: 22, color: "#cbd5e1" }}>?</span>;
  return (
    <ActivityFrame task="Before: test them" step={phase === "pick" ? 1 : phase === "done" ? runs.length + 2 : at + 2} of={(runs.length || 3) + 2} hint={hint}
      instruction={phase === "pick" ? "Which 3 drawings will you run again?" : phase === "ask" ? (looking ? "It's looking…" : `${c.label}. Ask it.`)
        : phase === "check" ? `It says ${name(before(c))}. Is that right?` : "Before Teach, it said:"}
      how={phase === "pick" ? "tap 3 drawings, then Test" : phase === "ask" ? "tap Ask it" : phase === "check" ? "tap an answer" : undefined}
      options={phase === "check" ? <><Choice testId="before-right" onClick={() => mark(true)}>👍 Right</Choice><Choice testId="before-wrong" onClick={() => mark(false)}>👎 Wrong</Choice></> : null}>
      {phase === "pick" ? (
        <div className="flex items-start" style={{ gap: sized(20) }}>
          {choices.map((d) => {
            const on = picked.includes(d.id);
            return (
              <button key={d.id} type="button" onClick={() => toggle(d.id)} className="rounded-2xl">
                <Tile d={d} testId={`pick-${d.id}`} tappable ring={on ? "#2563eb" : undefined}>{line(on ? "✓ Picked" : " ", "#1d4ed8")}</Tile>
              </button>
            );
          })}
        </div>
      ) : one ? (
        // one drawing, big, with what it says before Teach (a ? until it answers)
        <div className="flex items-center" style={{ gap: sized(48) }}>
          <DrawingOf d={c} size={sized(140)} />
          <div className="flex flex-col items-center" style={{ gap: 6 }}>
            <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.06em", color: MUTED }}>Before Teach</span>
            {phase === "check" ? <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(before(c))}{unknown}</span> : unknown}
          </div>
        </div>
      ) : (
        // the row the After board starts from
        <div className="flex items-end justify-center" style={{ gap: sized(52) }}>
          {runs.map((d, k) => (
            <div key={d.id} data-testid={`before-${k}`} className="flex flex-col items-center" style={{ gap: 6 }}>
              <DrawingOf d={d} size={sized(110)} />
              <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(before(d))}<Mark ok={before(d) === d.truth} size={22} /></span>
              <span className="font-bold" style={{ fontSize: 15, color: MUTED }}>After: <span style={{ color: "#cbd5e1" }}>?</span></span>
            </div>
          ))}
        </div>
      )}
      {phase === "pick" || one ? (
        <RailAiBox width={sized(125)} lit={phase === "check"} tag={tagOf(ai)} screen={looking || phase === "check" ? <AiScreen said={looking ? null : before(c)} looking={looking} /> : null}
          caption={ai.kind === "mine" ? "My picture AI, before Teach" : "The practice picture AI, before Teach"}
          cta={phase === "pick" ? <RailCta label="▶ Test them: before" can={picked.length === 3} onClick={test} testId="before-test" />
            : phase === "ask" ? <RailCta label={looking ? "Looking…" : "Ask it"} can={!looking} onClick={ask} testId="before-ask" /> : undefined} />
      ) : null}
    </ActivityFrame>
  );
}

/* ── 3 · teach it the missing kind ──────────────────────────────────────── */
function Teach({ onDone, projectId, boardNote }: Props) {
  const setup = useSetup();
  const { ai, trick } = setup;
  const shape = trick.truth;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [phase, setPhase] = useState<"draw" | "name" | "check" | "teach" | "done">("draw");
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const [teaching, setTeaching] = useState(false);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  // for the teacher note: rejected Done taps, wrong names, wrong fit answers
  const drawRejects = useRef(0);
  const nameTries = useRef<string[]>([]);
  const fitTries = useRef<string[]>([]);
  const note = (s: { drawn: boolean; nameRight: boolean; fitRight: boolean; taught: boolean }) => emit(boardNote, M8L5_TITLES.teach, () =>
    teachNote({ shape: name(shape), drawRejects: drawRejects.current, nameTries: nameTries.current, fitTries: fitTries.current, examples: ai.examples.length + 1, ...s }));
  useEffect(() => { note({ drawn: false, nameRight: false, fitRight: false, taught: false }); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const doneDrawing = () => {
    const small = tooSmall(strokes);
    if (small) { drawRejects.current += 1; note({ drawn: false, nameRight: false, fitRight: false, taught: false }); setHint({ tone: "hint", text: small }); return; }
    const looks = shapeLooks(pixels);
    if (looks && looks !== shape) { drawRejects.current += 1; note({ drawn: false, nameRight: false, fitRight: false, taught: false }); setHint({ tone: "hint", text: `Draw a ${shape}, drawn the same way as the one that fooled it.` }); return; }
    note({ drawn: true, nameRight: false, fitRight: false, taught: false });
    setPhase("name"); setHint(null);
  };
  const nameIt = (n: Shape) => {
    nameTries.current = [...nameTries.current, name(n)];
    if (n !== shape) { note({ drawn: true, nameRight: false, fitRight: false, taught: false }); setHint({ tone: "again", text: `Look again. You drew a ${shape}. A wrong name would teach it the wrong thing.` }); return; }
    note({ drawn: true, nameRight: true, fitRight: false, taught: false });
    setPhase("check"); setHint(null);
  };
  const check = (f: Fit) => {
    fitTries.current = [...fitTries.current, FIT_CHOICES.find((x) => x.id === f)?.label ?? f];
    if (f !== "fits") { note({ drawn: true, nameRight: true, fitRight: false, taught: false }); setHint({ tone: "again", text: `Look at your drawing. Is it a ${shape}? Then ${name(shape)} fits.` }); return; }
    note({ drawn: true, nameRight: true, fitRight: true, taught: false });
    setPhase("teach"); setHint({ tone: "right", text: "The name fits. Now press Teach." });
  };
  const teach = () => {
    if (teaching || phase !== "teach") return;
    setTeaching(true); setHint(null);
    later(() => {
      setTeaching(false);
      if (ai.kind === "mine" && projectId) {
        useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
          const r = teachMissingKind(cur ?? emptyLedger(projectId), ai, { b64: packPixels(pixels), name: shape });
          return r.ok ? r.ledger : cur;
        });
      } else practiceSession.teach = { px: pixels, name: shape };
      note({ drawn: true, nameRight: true, fitRight: true, taught: true });
      setPhase("done"); setHint({ tone: "right", text: `Taught! It has ${ai.examples.length + 1} examples now. Will it fix it? We test to find out.` }); onDone();
    }, 1200, timer);
  };
  const instruction = phase === "draw" ? `Draw a NEW ${shape}, drawn the way the one that fooled it is.`
    : phase === "name" ? "What is its right name?" : phase === "check" ? "Check the name. Does it fit?" : phase === "teach" ? "Now teach it." : "Its examples now: one more, of the missing kind.";
  const how = phase === "draw" ? "draw it, then tap done" : phase === "name" ? "tap its name" : phase === "check" ? "tap an answer" : phase === "teach" ? (teaching ? undefined : "tap Teach") : undefined;
  const options = phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="teach-done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "name" ? (["circle", "triangle"] as Shape[]).map((n) => <Choice key={n} testId={`teach-name-${n}`} onClick={() => nameIt(n)}>{n === "circle" ? "⭕ Circle" : "🔺 Triangle"}</Choice>)
    : phase === "check" ? FIT_CHOICES.map((c) => <Choice key={c.id} testId={`teach-fit-${c.id}`} onClick={() => check(c.id)}>{c.label}</Choice>)
    : null;
  return (
    <ActivityFrame task="Teach it the missing kind" step={phase === "draw" ? 1 : phase === "name" || phase === "check" ? 2 : 3} of={3} hint={hint} instruction={instruction} how={how} options={options}>
      {phase === "done" ? (
        <WithExamples examples={(beside) => <ExamplesRow ai={ai} at={-1} star={null} beside={beside} still />}>
          <span className="flex flex-col items-center gap-1">{line("+ 1 new example", GREEN)}<BareHold><Bare doodle={strokes} size={sized(97)} label="my new example" /></BareHold>
            <span className="rounded-full font-extrabold" style={{ padding: "2px 12px", fontSize: "var(--play-a, 14px)", color: "#713f12", background: "#fde68a" }}>{name(shape)}</span></span>
        </WithExamples>
      ) : (
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center gap-5">
          <span className="flex flex-col items-center gap-1">{line("This fooled it", RED)}<BareHold><DrawingOf d={trick} size={sized(97)} /></BareHold></span>
          <ArrowR />
          {phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label={`Draw a new ${shape}`} size={sized(167)} testId="m8l5-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: MUTED }} />
            : <span className="flex flex-col items-center gap-1">{line("My new example")}<BareHold><Bare doodle={strokes} size={sized(97)} label="my new example" /></BareHold>
              {phase === "check" || phase === "teach" ? <span className="rounded-full font-extrabold" style={{ padding: "2px 12px", fontSize: "var(--play-a, 14px)", color: "#713f12", background: "#fde68a" }}>{name(shape)}</span> : null}</span>}
          {phase === "teach" ? <RailAiBox width={sized(125)} tag={tagOf(ai)} screen={teaching ? <AiScreen said={null} looking /> : null}
            cta={<RailCta label={teaching ? "Teaching…" : "🧠 Teach"} can={!teaching} onClick={teach} testId="teach-press" />} /> : null}
        </div>
        <PracticeNote ai={ai} />
      </div>
      )}
    </ActivityFrame>
  );
}

/* ── 4 · after: the same drawings again ─────────────────────────────────── */
// One drawing per screen, the Lesson 3 habit (Suneet 2026-11-14): I think (same, or changed?), it says (the TV in
// the rail answers when the child presses its one button), I check (right or wrong, and the mark appears). It
// starts and ends on one row of the three drawings: "?" after Teach at the start, before → after marks at the
// end. Marks only: naming what happened (got better …) is the next step's job.
type AfterPhase = "start" | "think" | "ask" | "check" | "done";
function After({ onDone, projectId, boardNote }: Props) {
  const setup = useSetup();
  const l5 = useStore((s) => (projectId ? s.projects[projectId]?.doodle : undefined));
  const [runs] = useState(() => pickedOf(setup, l5));
  const [usedClass] = useState(() => setup.ai.kind === "practice" && !practiceSession.teach);
  const after = useMemo<PictureAI | null>(() => setup.ai.kind === "mine" ? afterAI(l5) : practiceAfter(practiceSession.teach ? { ...practiceSession.teach } : classExample()), [setup.ai.kind, l5]);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<AfterPhase>("start");
  const [same, setSame] = useState<boolean | null>(null);
  const [looking, setLooking] = useState(false);
  const [rows, setRows] = useState<Record<string, Shape>>({});
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const c = runs[at];
  const before = (d: RunDrawing) => d.before ?? sayFor(setup.ai, d);
  // for the teacher note: each drawing's guess (same or changed), the answer it got after Teach, and its marks in order
  const guesses = useRef<Record<string, "same" | "changed">>({});
  const marks = useRef<Record<string, string[]>>({});
  const note = (answers: Record<string, Shape>, doneIds: string[], finished: boolean) => emit(boardNote, M8L5_TITLES.after, () => {
    const rowsOut: AfterRow[] = runs.filter((x) => guesses.current[x.id] || answers[x.id] || marks.current[x.id]).map((x) => ({
      label: x.label, truth: name(x.truth), before: name(before(x)), guess: guesses.current[x.id] ?? null,
      after: answers[x.id] ? name(answers[x.id]) : null, marks: marks.current[x.id] ?? [], done: doneIds.includes(x.id),
    }));
    return afterNote({ usedClassExample: usedClass, rows: rowsOut, finished });
  });
  useEffect(() => { if (after) note({}, [], false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const think = (s: boolean) => { if (phase !== "think") return; guesses.current[c.id] = s ? "same" : "changed"; note(rows, runs.slice(0, at).map((x) => x.id), false); setSame(s); setPhase("ask"); setHint(null); };
  const ask = () => {
    if (phase !== "ask" || looking || !c || !after) return;
    setLooking(true);
    later(() => {
      const a = sayFor(after, c);
      setRows((r) => ({ ...r, [c.id]: a })); setLooking(false); setPhase("check");
      note({ ...rows, [c.id]: a }, runs.slice(0, at).map((x) => x.id), false);
      setHint({ tone: "hint", text: a === before(c) ? `Same: it still says ${name(a)}.` : `Changed: before ${name(before(c))}, now ${name(a)}.` });
    }, 900, timer);
  };
  const mark = (right: boolean) => {
    if (phase !== "check" || !c) return;
    const a = rows[c.id];
    marks.current[c.id] = [...(marks.current[c.id] ?? []), right ? "Right" : "Wrong"];
    const doneBefore = runs.slice(0, at).map((x) => x.id);
    if (right !== (a === c.truth)) { note(rows, doneBefore, false); setHint({ tone: "again", text: `Look again. It is a ${c.truth}, and now it says ${name(a)}.` }); return; }
    if (at + 1 < runs.length) {
      note(rows, [...doneBefore, c.id], false);
      setHint({ tone: "right", text: right ? `Right: it says ${name(a)} now.` : `Yes: ${name(a)} is wrong. It is a ${c.truth}.` });
      setAt(at + 1); setSame(null); setPhase("think"); return;
    }
    if (setup.ai.kind === "mine" && projectId && after) {
      useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
        let l = cur ?? emptyLedger(projectId);
        for (const r of runs) { const s = recordRun(l, after, { b64: packPixels(r.px), truth: r.truth, said: rows[r.id], when: "after" }); if (s.ok) l = s.ledger; }
        return l;
      });
    }
    note(rows, runs.map((x) => x.id), true);
    setPhase("done"); setHint({ tone: "right", text: "Same drawings, tested before and after Teach." }); onDone();
  };
  if (!after) return <ActivityFrame task="After: test them again" step={1} of={1} hint={{ tone: "hint", text: "Press Teach first, in the step before." }} instruction="Teach first." options={null}><span /></ActivityFrame>;
  const said = c ? rows[c.id] : undefined;
  const one = phase === "think" || phase === "ask" || phase === "check";
  const head = (t: string) => <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.06em", color: MUTED }}>{t}</span>;
  const answer = (s: Shape, d: RunDrawing) => <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(s)}<Mark ok={s === d.truth} size={22} /></span>;
  const unknown = <span className="font-extrabold" style={{ fontSize: 22, color: "#cbd5e1" }}>?</span>;
  return (
    <ActivityFrame task="After: test them again" step={phase === "start" ? 1 : phase === "done" ? runs.length + 2 : at + 2} of={runs.length + 2} hint={hint}
      instruction={phase === "start" ? "Your three drawings. Before Teach, it said:" : phase === "think" ? `${c.label}. After Teach: will it say the same, or change?`
        : phase === "ask" ? (looking ? "It's looking…" : "Now ask it.") : phase === "check" ? `It says ${name(said!)}. Is that right?` : "Same drawings, before and after."}
      how={phase === "start" ? "tap Let's test" : phase === "think" ? "show it, then tap your guess" : phase === "ask" ? "tap Ask it" : phase === "check" ? "tap an answer" : undefined}
      options={phase === "start" ? <Choice testId="after-start" onClick={() => { setPhase("think"); setHint(null); }}>Let's test →</Choice>
        : phase === "think" ? <><Choice testId="after-same" onClick={() => think(true)}>🤲 Same</Choice><Choice testId="after-changed" onClick={() => think(false)}>🔄 Changed</Choice></>
        : phase === "check" ? <><Choice testId="after-right" onClick={() => mark(true)}>👍 Right</Choice><Choice testId="after-wrong" onClick={() => mark(false)}>👎 Wrong</Choice></> : null}>
      {one ? (
        // one drawing, big; before Teach (already marked in step 6) beside after Teach
        <div className="flex items-center" style={{ gap: sized(48) }}>
          <DrawingOf d={c} size={sized(140)} />
          <div className="flex flex-col items-center" style={{ gap: 16 }}>
            <div className="grid justify-items-center" style={{ gridTemplateColumns: "auto auto", columnGap: sized(40), rowGap: 6 }}>
              {head("Before Teach")}{head("After Teach")}
              {answer(before(c), c)}
              {phase === "check" && said ? <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(said)}{unknown}</span> : unknown}
            </div>
            {same !== null ? <span data-testid="after-thought" className="font-extrabold" style={{ fontSize: 16, color: "var(--play-pick, #6d28d9)" }}>I think: {same ? "🤲 same" : "🔄 changed"}</span> : null}
          </div>
        </div>
      ) : (
        // the row of three: what it said before Teach, then (at the end) before → after, as marks
        <div className="flex items-end justify-center" style={{ gap: sized(52) }}>
          {runs.map((d, k) => (
            <div key={d.id} data-testid={`after-${k}`} className="flex flex-col items-center" style={{ gap: 6 }}>
              <DrawingOf d={d} size={sized(110)} />
              {phase === "done" && rows[d.id] ? (
                <>
                  <span className="inline-flex items-center" style={{ gap: 6 }}><Mark ok={before(d) === d.truth} size={30} /><span style={{ color: MUTED, fontSize: 24 }}>→</span><Mark ok={rows[d.id] === d.truth} size={30} /></span>
                  <span className="font-bold" style={{ fontSize: 15, color: MUTED }}>{name(before(d))} → {name(rows[d.id])}</span>
                </>
              ) : (
                <>
                  {answer(before(d), d)}
                  <span className="font-bold" style={{ fontSize: 15, color: MUTED }}>After: <span style={{ color: "#cbd5e1" }}>?</span></span>
                </>
              )}
            </div>
          ))}
        </div>
      )}
      {one ? (
        <RailAiBox width={sized(125)} lit={phase === "check"} tag={tagOf(setup.ai)} screen={looking || (phase === "check" && said) ? <AiScreen said={looking ? null : said ?? null} looking={looking} /> : null}
          caption={setup.ai.kind === "mine" ? "My picture AI, after Teach" : usedClass ? "The practice picture AI, after Teach (with the class example)" : "The practice picture AI, after Teach"}
          cta={phase === "check" ? undefined : <RailCta label={looking ? "Looking…" : "Ask it"} can={phase === "ask" && !looking} onClick={ask} testId="after-ask" />} />
      ) : null}
    </ActivityFrame>
  );
}

/* ── 5 · "It changed, so it's fixed!": is it? ───────────────────────────── */
const OUTCOMES: Outcome[] = ["got-better", "got-worse", "stayed-wrong", "stayed-right"];
// One part per screen (Suneet 2026-11-14): the claim over a row of the four drawings, each with a "?"; then each
// drawing on its own, big, with its two answers (before Teach, after Teach) marked ✓ / ✗ straight away, and the four
// outcomes as marks a non-reader can match (✗ → ✓ got better …); then the same row again, each drawing with what it
// says after Teach and a big ✓ / ✗: the child answers the claim by finding the ✗, not by reading.
const MARKS: Record<Outcome, [boolean, boolean]> = { "got-better": [false, true], "got-worse": [true, false], "stayed-wrong": [false, false], "stayed-right": [true, true] };
const Mark = ({ ok, size = 16 }: { ok: boolean; size?: number }) => <span className="font-extrabold" style={{ fontSize: size, color: ok ? "#15803d" : RED }}>{ok ? "✓" : "✗"}</span>;
const MarkPair = ({ o, size }: { o: Outcome; size?: number }) => <span className="inline-flex items-center" style={{ gap: 4 }}><Mark ok={MARKS[o][0]} size={size} /><span style={{ color: MUTED, fontSize: size }}>→</span><Mark ok={MARKS[o][1]} size={size} /></span>;
type Fact = { c: RunDrawing; b: Shape; a: Shape };
/** The four drawings in one row on the board: a grey "?" before we check, then what it says after Teach and its mark. */
function FactRow({ facts, shown }: { facts: Fact[]; shown: boolean }) {
  return (
    <div className="flex items-end justify-center" style={{ gap: sized(44) }}>
      {facts.map((f, k) => (
        <div key={f.c.id} data-testid={`fixed-${k}`} className="flex flex-col items-center" style={{ gap: 6 }}>
          <DrawingOf d={f.c} size={sized(104)} />
          {shown ? <span className="font-extrabold" style={{ fontSize: 20, color: INK }}>{name(f.a)}</span> : null}
          {shown ? <Mark ok={f.a === f.c.truth} size={34} /> : <span className="font-extrabold" style={{ fontSize: 34, lineHeight: 1.2, color: "#cbd5e1" }}>?</span>}
        </div>
      ))}
    </div>
  );
}
function IsItFixed({ onDone, boardNote }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const after = useMemo(() => practiceAfter(classExample()), []);
  const { choices } = useMemo(() => lessonSetup(null, null), []);
  const facts: Fact[] = useMemo(() => choices.map((c) => ({ c, b: sayFor(ai, c), a: sayFor(after, c) })), [choices, ai, after]);
  const [started, setStarted] = useState(false);
  const [at, setAt] = useState(0);
  const [sorted, setSorted] = useState<Record<string, Outcome>>({});
  const [closed, setClosed] = useState(false);
  const [hint, setHint] = useHint();
  const sorting = started && at < facts.length;
  // for the teacher note: the outcome labels tried per drawing, and the wrong answers to "right on every drawing?"
  const tries = useRef<Record<string, string[]>>({});
  const claimTries = useRef<string[]>([]);
  const note = (isStarted: boolean, doneCount: number, isClosed: boolean) => emit(boardNote, M8L5_TITLES.fixed, () => {
    const rowsOut: FixedRow[] = facts.map((x, k) => ({ label: x.c.label, truth: name(x.c.truth), before: name(x.b), after: name(x.a), tries: tries.current[x.c.id] ?? [], done: k < doneCount }));
    return fixedNote({ started: isStarted, rows: rowsOut, claimTries: claimTries.current, closed: isClosed });
  });
  useEffect(() => { note(false, 0, false); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const sort = (o: Outcome) => {
    if (!sorting) return;
    const f = facts[at];
    const real = outcomeOf(f.c.truth, f.b, f.a);
    tries.current[f.c.id] = [...(tries.current[f.c.id] ?? []), OUTCOME[o].label];
    note(true, o === real ? at + 1 : at, false);
    if (o !== real) {
      const [b, a] = MARKS[real];
      setHint({ tone: "again", text: `Look again at the marks: before was ${b ? "✓" : "✗"}, after is ${a ? "✓" : "✗"}.` });
      return;
    }
    setSorted({ ...sorted, [f.c.id]: o }); setHint(at + 1 < facts.length ? { tone: "right", text: `${OUTCOME[o].label}.` } : null); setAt(at + 1);
  };
  // the honest answer follows the evidence on the board: one that stayed wrong (or got worse) already
  // shows it is NOT right on every drawing (staging play 2026-11-11: "we don't know" contradicted it)
  const stillWrong = facts.find((f) => { const o = outcomeOf(f.c.truth, f.b, f.a); return o === "stayed-wrong" || o === "got-worse"; });
  const answer = (k: "wrong" | "fixed") => {
    if (sorting || closed) return;
    claimTries.current = [...claimTries.current, k === "fixed" ? "Yes, all ✓" : "No, one is ✗"];
    note(true, facts.length, k === "wrong");
    if (k === "fixed") { setHint({ tone: "again", text: "Look again. Can you find a ✗?" }); return; }
    setClosed(true); setHint({ tone: "right", text: `No! It still says ${stillWrong ? name(stillWrong.a) : "the wrong name"} for one. Changed is not always better.` }); onDone();
  };
  const f = sorting ? facts[at] : null;
  return (
    <ActivityFrame task="Is it fixed?" step={!started ? 1 : sorting ? 2 : 3} of={3} hint={hint}
      instruction={closed ? "Changed is not always better." : !started ? "Your classmate says: “It's fixed! It's right on every drawing now!”" : sorting ? `${f!.c.label}. It is a ${f!.c.truth}. What happened?` : "Is it right on every drawing now?"}
      how={closed ? undefined : !started ? "tap Let's check" : "tap an answer"}
      options={closed ? null
        : !started ? <Choice testId="fixed-start" onClick={() => { setStarted(true); note(true, 0, false); setHint(null); }}>Let's check →</Choice>
        : sorting ? OUTCOMES.map((o) => (
          <Choice key={o} testId={`fixed-${o}`} onClick={() => sort(o)}>
            <span className="flex flex-col items-center" style={{ gap: 2 }}><MarkPair o={o} size={15} /><span>{OUTCOME[o].label}</span></span>
          </Choice>))
        : <><Choice testId="fixed-fixed" onClick={() => answer("fixed")}>👍 Yes, all ✓</Choice><Choice testId="fixed-wrong" onClick={() => answer("wrong")}>👎 No, one is ✗</Choice></>}>
      {!started ? (
        <FactRow facts={facts} shown={false} />
      ) : f ? (
        // one drawing, big; its two answers side by side, each already marked against the drawing
        <div className="flex items-center" style={{ gap: sized(48) }}>
          <DrawingOf d={f.c} size={sized(140)} />
          <div className="grid justify-items-center" style={{ gridTemplateColumns: "auto auto", columnGap: sized(40), rowGap: 6 }}>
            <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.06em", color: MUTED }}>Before Teach</span>
            <span className="font-bold uppercase" style={{ fontSize: 12, letterSpacing: "0.06em", color: MUTED }}>After Teach</span>
            <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(f.b)}<Mark ok={f.b === f.c.truth} size={22} /></span>
            <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 22, color: INK }}>{name(f.a)}<Mark ok={f.a === f.c.truth} size={22} /></span>
          </div>
        </div>
      ) : (
        // the same row, now with what it says after Teach: the claim is answered by finding the ✗
        <FactRow facts={facts} shown />
      )}
    </ActivityFrame>
  );
}

/** Lesson 5's boards draw children's drawings as crayon, the way Lessons 1-2 do: a drawing fills its place
 *  instead of sitting small inside a wide margin (2026-11-15). */
const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const DOODLE_M8L5_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l5-which": crayon(Which),
  "m8l5-before": crayon(Before),
  "m8l5-teach": crayon(Teach),
  "m8l5-after": crayon(After),
  "m8l5-is-it-fixed": crayon(IsItFixed),
};
