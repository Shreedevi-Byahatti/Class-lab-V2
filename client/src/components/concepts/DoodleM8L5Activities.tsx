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
import { useMemo, useState, type ComponentType, type ReactNode } from "react";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Doodle, Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank, tooSmall } from "@/lib/trainer/strokes";
import { packPixels } from "@/lib/trainer/pack64";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { emptyLedger, type DoodleLedger } from "@/lib/doodle/types";
import { L2_LESSON, myPictureAI, practicePictureAI, type PictureAI, type Shape } from "@/lib/doodle/m8l3Activities";
import { L4_LESSON, afterAI, classExample, lessonSetup, outcomeOf, practiceAfter, recordRun, sayFor, teachMissingKind, type Outcome, type RunDrawing } from "@/lib/doodle/m8l5Activities";
import { ActivityFrame, Choice } from "./ActivityFrame";
import { RailAiBox, RailCta } from "./RailTv";
import { createPortal } from "react-dom";
import { useRailClaim } from "@/lib/railLive";
import { FIT_CHOICES, type Fit } from "./DoodleM8L2Activities";
import { AiScreen, ArrowR, ExamplesRow, PracticeNote, WithExamples, later, tagOf, useHint, useShort, useTimer } from "./DoodleM8L3Activities";
import { InkView } from "./DoodleM8L4Diagrams";
import { whichDrawings } from "./DoodleM8L5Diagrams";

type Props = { onDone: () => void; projectId?: string };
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
/** The picture AI under (or, on a short window, beside) the drawings, with what it is. */
const MachineNote = ({ ai, lit, text, cta }: { ai: PictureAI; lit: boolean; text: string; cta?: ReactNode }) => (
  <RailAiBox width={sized(97)} lit={lit} tag={tagOf(ai)} caption={text} cta={cta} />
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
function Which({ onDone }: Props) {
  const ai = useMemo(() => practicePictureAI(), []);
  const d = useMemo(() => whichDrawings(), []);
  const [phase, setPhase] = useState<"pick" | "name" | "done">("pick");
  const [hint, setHint] = useHint();
  const pick = (x: "a" | "b") => {
    if (phase !== "pick") return;
    if (x === "a") { setHint({ tone: "again", text: "It already has examples drawn like A. Look at the drawing that fooled it: which one is drawn THAT way?" }); return; }
    setHint({ tone: "right", text: "B! None of its examples is drawn that way. Will it fix it? We'll test to find out." });
    setPhase("name");
  };
  const nameIt = (ok: boolean) => {
    if (phase !== "name") return;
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
function Before({ onDone, projectId }: Props) {
  const setup = useSetup();
  const { ai, trick, choices } = setup;
  const [picked, setPicked] = useState<string[]>([]);
  const [phase, setPhase] = useState<"pick" | "mark" | "done">("pick");
  const [at, setAt] = useState(0);
  const [marks, setMarks] = useState<Record<string, boolean>>({});
  const [hint, setHint] = useHint();
  const runs = useMemo(() => choices.filter((c) => picked.includes(c.id)), [choices, picked]);
  const short = useShort();
  const before = (c: RunDrawing) => c.before ?? sayFor(ai, c);
  const toggle = (id: string) => { if (phase !== "pick") return; setHint(null); setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : p.length >= 3 ? p : [...p, id])); };
  const test = () => {
    if (!picked.includes(trick.id)) { setHint({ tone: "hint", text: "Pick the one that fooled it. That's the one we want to help." }); return; }
    if (picked.length < 3) { setHint({ tone: "hint", text: "Pick 3 drawings." }); return; }
    if (!runs.some((c) => c.role === "circle")) { setHint({ tone: "hint", text: "What else should you check? A circle. Could Teach change it?" }); return; }
    setPhase("mark"); setAt(0); setHint(null);
  };
  const mark = (right: boolean) => {
    const c = runs[at];
    if (phase !== "mark" || !c) return;
    const isRight = before(c) === c.truth;
    if (right !== isRight) { setHint({ tone: "again", text: `Look again. It is a ${c.truth}, and it said ${name(before(c))}.` }); return; }
    const next = { ...marks, [c.id]: right };
    setMarks(next); setHint(null);
    if (at + 1 < runs.length) { setAt(at + 1); return; }
    // the before runs: saved for MY picture AI (the trick's before is Lesson 4's own trial)
    if (ai.kind === "mine" && projectId) {
      useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
        let l = cur ?? emptyLedger(projectId);
        for (const r of runs.filter((x) => x.role !== "fooled")) { const s = recordRun(l, ai, { b64: packPixels(r.px), truth: r.truth, said: before(r), when: "before" }); if (s.ok) l = s.ledger; }
        return l;
      });
    } else practiceSession.picks = picked;
    setPhase("done"); setHint({ tone: "right", text: "Before, saved. Now we can see what Teach changes." }); onDone();
  };
  return (
    <ActivityFrame task="Before: test them" step={phase === "pick" ? 1 : 2} of={2} hint={hint}
      instruction={phase === "pick" ? "Which 3 drawings will you run again?" : phase === "mark" ? `${runs[at]?.label}: it said ${name(before(runs[at]))}. Right or wrong?` : "Before Teach: what it said, and right or wrong."}
      how={phase === "pick" ? "tap 3 drawings, then Test" : phase === "mark" ? "tap an answer" : undefined}
      options={phase === "mark" ? <><Choice testId="before-right" onClick={() => mark(true)}>👍 Right</Choice><Choice testId="before-wrong" onClick={() => mark(false)}>👎 Wrong</Choice></> : null}>
      <div className={`flex items-center ${short ? "flex-row-reverse" : "flex-col"}`} style={{ gap: short ? sized(28) : 12 }}>
        <div className="flex items-start" style={{ gap: sized(20) }}>
          {(phase === "pick" ? choices : runs).map((c, k) => {
            const on = picked.includes(c.id);
            const m = marks[c.id];
            const tile = (
              <Tile d={c} testId={`pick-${c.id}`} tappable={phase === "pick"} ring={phase === "pick" ? (on ? "#2563eb" : undefined) : phase === "mark" && k === at ? "#f59e0b" : m === undefined ? undefined : m ? "#10b981" : "#dc2626"}>
                {phase === "pick" ? line(on ? "✓ Picked" : " ", "#1d4ed8") : <>
                  {line(`Before: ${name(before(c))}`)}
                  {c.role === "fooled" && c.before ? <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>(Lesson 4)</span> : null}
                  {m === undefined ? null : line(m ? "👍 right" : "👎 wrong", m ? GREEN : RED)}
                </>}
              </Tile>
            );
            return phase === "pick" ? <button key={c.id} type="button" onClick={() => toggle(c.id)} className="rounded-2xl">{tile}</button> : <span key={c.id}>{tile}</span>;
          })}
        </div>
        <MachineNote ai={ai} lit={phase !== "pick"} text={ai.kind === "mine" ? "My picture AI, before Teach" : "The practice picture AI, before Teach"}
          cta={phase === "pick" ? <RailCta label="▶ Test them: before" can={picked.length === 3} onClick={test} testId="before-test" /> : undefined} />
      </div>
    </ActivityFrame>
  );
}

/* ── 3 · teach it the missing kind ──────────────────────────────────────── */
function Teach({ onDone, projectId }: Props) {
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
  const doneDrawing = () => {
    const small = tooSmall(strokes);
    if (small) { setHint({ tone: "hint", text: small }); return; }
    const looks = shapeLooks(pixels);
    if (looks && looks !== shape) { setHint({ tone: "hint", text: `Draw a ${shape}, drawn the same way as the one that fooled it.` }); return; }
    setPhase("name"); setHint(null);
  };
  const nameIt = (n: Shape) => {
    if (n !== shape) { setHint({ tone: "again", text: `Look again. You drew a ${shape}. A wrong name would teach it the wrong thing.` }); return; }
    setPhase("check"); setHint(null);
  };
  const check = (f: Fit) => {
    if (f !== "fits") { setHint({ tone: "again", text: `Look at your drawing. Is it a ${shape}? Then ${name(shape)} fits.` }); return; }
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
function After({ onDone, projectId }: Props) {
  const setup = useSetup();
  const l5 = useStore((s) => (projectId ? s.projects[projectId]?.doodle : undefined));
  const [runs] = useState(() => pickedOf(setup, l5));
  const [usedClass] = useState(() => setup.ai.kind === "practice" && !practiceSession.teach);
  const after = useMemo<PictureAI | null>(() => setup.ai.kind === "mine" ? afterAI(l5) : practiceAfter(practiceSession.teach ? { ...practiceSession.teach } : classExample()), [setup.ai.kind, l5]);
  const [at, setAt] = useState(0);
  const [phase, setPhase] = useState<"predict" | "running" | "mark" | "done">("predict");
  const [rows, setRows] = useState<Record<string, { after: Shape; right?: boolean }>>({});
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const c = runs[at];
  const short = useShort();
  const before = (d: RunDrawing) => d.before ?? sayFor(setup.ai, d);
  const predict = (same: boolean) => {
    if (phase !== "predict" || !c || !after) return;
    setPhase("running"); setHint(null);
    later(() => {
      const a = sayFor(after, c);
      setRows((r) => ({ ...r, [c.id]: { after: a } }));
      setPhase("mark");
      setHint({ tone: same === (a === before(c)) ? "right" : "hint", text: a === before(c) ? `Same: it still says ${name(a)}.` : `Changed: before ${name(before(c))}, now ${name(a)}.` });
    }, 900, timer);
  };
  const mark = (right: boolean) => {
    if (phase !== "mark" || !c) return;
    const a = rows[c.id].after;
    if (right !== (a === c.truth)) { setHint({ tone: "again", text: `Look again. It is a ${c.truth}, and now it says ${name(a)}.` }); return; }
    setRows((r) => ({ ...r, [c.id]: { after: a, right } }));
    const o = OUTCOME[outcomeOf(c.truth, before(c), a)];
    if (at + 1 < runs.length) { setHint({ tone: "right", text: `${o.label}.` }); setAt(at + 1); setPhase("predict"); return; }
    if (setup.ai.kind === "mine" && projectId && after) {
      useStore.getState().doodleApply(projectId, (cur: DoodleLedger) => {
        let l = cur ?? emptyLedger(projectId);
        for (const r of runs) { const s = recordRun(l, after, { b64: packPixels(r.px), truth: r.truth, said: r.id === c.id ? a : rows[r.id].after, when: "after" }); if (s.ok) l = s.ledger; }
        return l;
      });
    }
    setPhase("done"); setHint({ tone: "right", text: `${o.label}. Changed is not always better: look at what really happened to each one.` }); onDone();
  };
  if (!after) return <ActivityFrame task="After: test them again" step={1} of={1} hint={{ tone: "hint", text: "Press Teach first, in the step before." }} instruction="Teach first." options={null}><span /></ActivityFrame>;
  return (
    <ActivityFrame task="After: test them again" step={Math.min(at + 1, runs.length)} of={runs.length} hint={hint}
      instruction={phase === "done" ? "Same drawings, before and after." : phase === "predict" ? `${c.label}. Before, it said ${name(before(c))}. After Teach: same, or changed? Show me.` : phase === "running" ? "Running it again…" : `Now it says ${name(rows[c.id].after)}. Right or wrong?`}
      how={phase === "predict" ? "show it, then tap your guess" : phase === "mark" ? "tap an answer" : undefined}
      options={phase === "predict" ? <><Choice testId="after-same" onClick={() => predict(true)}>🤲 Same</Choice><Choice testId="after-changed" onClick={() => predict(false)}>🔄 Changed</Choice></>
        : phase === "mark" ? <><Choice testId="after-right" onClick={() => mark(true)}>👍 Right</Choice><Choice testId="after-wrong" onClick={() => mark(false)}>👎 Wrong</Choice></> : null}>
      <div className={`flex items-center ${short ? "flex-row-reverse" : "flex-col"}`} style={{ gap: short ? sized(28) : 12 }}>
        <div className="flex items-start" style={{ gap: sized(20) }}>
          {runs.map((d, k) => {
            const r = rows[d.id];
            const o = r?.right !== undefined ? OUTCOME[outcomeOf(d.truth, before(d), r.after)] : null;
            return (
              <Tile key={d.id} d={d} testId={`after-${k}`} ring={k === at && phase !== "done" ? "#f59e0b" : o ? o.color : undefined}>
                {line(`Before: ${name(before(d))}`, MUTED)}
                {line(r ? `After: ${name(r.after)}` : "After: …", r ? INK : "#cbd5e1")}
                {o ? <span className="font-extrabold" style={{ padding: "2px 10px", fontSize: 14, color: o.color }}>{o.label}</span> : null}
              </Tile>
            );
          })}
        </div>
        <MachineNote ai={setup.ai} lit text={setup.ai.kind === "mine" ? "My picture AI, after Teach" : usedClass ? "The practice picture AI, after Teach (with the class example)" : "The practice picture AI, after Teach"} />
      </div>
    </ActivityFrame>
  );
}

/* ── 5 · "It changed, so it's fixed!": is it? ───────────────────────────── */
const OUTCOMES: Outcome[] = ["got-better", "got-worse", "stayed-wrong", "stayed-right"];
const FIXED_NOTE = "The practice picture AI, before and after Teach added one upside-down triangle.";
// One part per screen (Suneet 2026-11-14): the claim alone; then each drawing on its own, big, with its two answers
// (before Teach, after Teach) marked ✓ / ✗ straight away, and the four outcomes as marks a non-reader can match
// (✗ → ✓ got better …); the record builds up in the rail ("Our checks", live output); then the claim again, judged
// against that record.
const MARKS: Record<Outcome, [boolean, boolean]> = { "got-better": [false, true], "got-worse": [true, false], "stayed-wrong": [false, false], "stayed-right": [true, true] };
const Mark = ({ ok, size = 16 }: { ok: boolean; size?: number }) => <span className="font-extrabold" style={{ fontSize: size, color: ok ? "#15803d" : RED }}>{ok ? "✓" : "✗"}</span>;
const MarkPair = ({ o, size }: { o: Outcome; size?: number }) => <span className="inline-flex items-center" style={{ gap: 4 }}><Mark ok={MARKS[o][0]} size={size} /><span style={{ color: MUTED, fontSize: size }}>→</span><Mark ok={MARKS[o][1]} size={size} /></span>;
type Fact = { c: RunDrawing; b: Shape; a: Shape };
/** "Our checks" in the rail: one line per drawing, filled in as each is checked (plain text, nothing to tap). */
function ChecksRail({ facts, sorted, at, claimDone }: { facts: Fact[]; sorted: Record<string, Outcome>; at: number; claimDone: boolean }) {
  const rail = useRailClaim();
  const list = (
    <div data-rail-checks="" className="w-full h-full flex flex-col" style={{ gap: 12, padding: "22px 18px", background: "#ffffff" }}>
      <span className="self-center rounded-full font-extrabold" style={{ padding: "4px 12px", fontSize: 12, letterSpacing: "0.04em", textTransform: "uppercase", color: "#5B21B6", background: "#EDE9FE" }}>Our checks</span>
      {facts.map((f, k) => {
        const o = sorted[f.c.id];
        const now = !o && k === at && !claimDone;
        return (
          <div key={f.c.id} data-testid={`fixed-${k}`} className="flex items-center" style={{ gap: 10, opacity: o || now ? 1 : 0.45 }}>
            <DrawingOf d={f.c} size={44} />
            <span className="flex flex-col" style={{ gap: 2 }}>
              <span className="font-extrabold" style={{ fontSize: 15, color: now ? "var(--play-pick)" : INK }}>{now ? "▶ " : ""}{f.c.label}</span>
              {o ? <span className="inline-flex items-center font-extrabold" style={{ gap: 8, fontSize: 14, color: OUTCOME[o].color }}><MarkPair o={o} size={14} />{OUTCOME[o].label}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
  return rail ? createPortal(list, rail) : null;
}
function IsItFixed({ onDone }: Props) {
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
  const sort = (o: Outcome) => {
    if (!sorting) return;
    const f = facts[at];
    const real = outcomeOf(f.c.truth, f.b, f.a);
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
  const answer = (k: "wrong" | "fixed" | "broken") => {
    if (sorting || closed) return;
    if (k === "fixed") { setHint({ tone: "again", text: "Look again at our checks. Is every one ✓ now?" }); return; }
    if (k === "broken") { setHint({ tone: "again", text: "It is not broken. It got better on one drawing and stayed the same on the others." }); return; }
    setClosed(true); setHint({ tone: "right", text: `Right. ${stillWrong ? `${stillWrong.c.label} is still wrong` : "One is still wrong"}, so it is not right on every drawing. Changed is not always better.` }); onDone();
  };
  const f = sorting ? facts[at] : null;
  const claim = (size: number | string) => <span className="font-extrabold text-center" style={{ fontSize: size, color: INK, maxWidth: 560 }}>💬 “It changed, so it's fixed! It's right on every drawing now!”</span>;
  const breaker = stillWrong ? sorted[stillWrong.c.id] : undefined;
  return (
    <ActivityFrame task="Is it fixed?" step={!started ? 1 : sorting ? 2 : 3} of={3} hint={hint}
      instruction={closed ? "Changed is not always better." : !started ? "Your classmate says…" : sorting ? `${f!.c.label}. It is a ${f!.c.truth}. What happened?` : "“It's right on every drawing now!” Look at our checks. Is that true?"}
      how={closed ? undefined : !started ? "tap Let's check" : "tap an answer"}
      options={closed ? null
        : !started ? <Choice testId="fixed-start" onClick={() => { setStarted(true); setHint(null); }}>Let's check →</Choice>
        : sorting ? OUTCOMES.map((o) => (
          <Choice key={o} testId={`fixed-${o}`} onClick={() => sort(o)}>
            <span className="flex flex-col items-center" style={{ gap: 2 }}><MarkPair o={o} size={15} /><span>{OUTCOME[o].label}</span></span>
          </Choice>))
        : <><Choice testId="fixed-wrong" onClick={() => answer("wrong")}>👎 No: one is still wrong</Choice><Choice testId="fixed-fixed" onClick={() => answer("fixed")}>👍 Yes, it's fixed</Choice><Choice testId="fixed-broken" onClick={() => answer("broken")}>No, it's broken</Choice></>}>
      {!started ? (
        <div className="flex flex-col items-center" style={{ gap: 8 }}>{claim("var(--play-q, 18px)")}<span className="font-bold" style={{ fontSize: 14, color: MUTED }}>a classmate</span></div>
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
        // the claim again, with the one result that breaks it; the full record is in the rail beside it
        <div className="flex flex-col items-center" style={{ gap: 14 }}>
          {claim("var(--play-a, 16px)")}
          {stillWrong && breaker ? <span className="inline-flex items-center font-extrabold" style={{ gap: 10, fontSize: 18, color: INK }}>{stillWrong.c.label}:<MarkPair o={breaker} size={18} /><span style={{ color: OUTCOME[breaker].color }}>{OUTCOME[breaker].label.toLowerCase()}</span></span> : null}
          <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{FIXED_NOTE}</span>
        </div>
      )}
      {started ? <ChecksRail facts={facts} sorted={sorted} at={at} claimDone={!sorting} /> : null}
    </ActivityFrame>
  );
}

export const DOODLE_M8L5_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l5-which": Which,
  "m8l5-before": Before,
  "m8l5-teach": Teach,
  "m8l5-after": After,
  "m8l5-is-it-fixed": IsItFixed,
};
