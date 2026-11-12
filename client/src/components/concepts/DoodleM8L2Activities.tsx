/**
 * Teach the Machine Lesson 2 ("What Do Examples Teach It?", doodle-l2-make-examples):
 * the hands-on turns, all in ActivityFrame so they read like Lesson 1's.
 *
 * Every board uses the six layers: title · instruction · display (with the drop
 * places) · options (what the child picks, drags or presses) · feedback · navigation.
 *
 *   m8l2-could-it-say    RoundChoice: three cards, one a round: could the picture AI ever say it? tap its box
 *   m8l2-wrong-name      watch a wrong name teach it wrong, for real: tap to ask it, tap to add a triangle
 *                        named Circle, ask again, tap the right name, ask again (Lesson 1's picture AI)
 *   m8l2-check-agree     RoundChoice: the deck's four cards (the name fits / fix the name), then tap the right name
 *   m8l2-make-examples   THE maker, one example at a time: draw → tap its name →
 *                        check it → it joins its tray. Two circles and two triangles.
 *   m8l2-ready-check     four examples, one wrong name: check every one, tap the right name to fix it
 *
 * Built from the play template library (components/templates) and its parts: nothing is dragged
 * (Suneet 2026-11-12).
 *   m8l2-teach           check my own four, then press Teach: my picture AI
 *
 * The maker and Teach write the child's REAL ledger (lib/doodle/m8l2Activities →
 * ledger reducers → store.doodleApply), so a reload keeps every example and
 * Lesson 3 tests the picture AI made here. The child's OWN picture AI is never
 * asked in this lesson (testing it is Lesson 3); the wrong-name board asks
 * Lesson 1's prepared picture AI, and every answer it shows is the real model.
 */
import { useEffect, useMemo, useRef, useState, type ComponentType, type MutableRefObject } from "react";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank, tooSmall } from "@/lib/trainer/strokes";
import { packPixels, unpackPixels } from "@/lib/trainer/pack64";
import { GRID } from "@/lib/trainer/engine";
import { shapeLooks } from "@/lib/doodle/shapeLooks";
import { INK_SCALE, smoothInkAlpha } from "@/lib/doodle/smoothInk";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { emptyLedger, type DoodleCard, type DoodleLedger } from "@/lib/doodle/types";
import type { Result } from "@/lib/doodle/ledger";
import { CHECK_AGREE, L2_NAMES, L2_PER_NAME, READY_CHECK, WRONG_DEMO, countOf, demoSays, examplesDone, myExamples, saveExample, takeOut, taughtNow, teachMine, truthOf, wrongDemoDrawing, type DemoStage, type Shape } from "@/lib/doodle/m8l2Activities";
import { preparedCards } from "@/lib/doodle/liveMatch";
import { ActivityFrame, Choice, Drawing, NameTag, type HintTone } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { FlowArrow, GroupLabel, Ink, PlayTile } from "./PlayBoard";
import { RoundChoice } from "@/components/templates";
import { sized } from "./stage";
import { TemplateTile } from "@/components/templates/parts";

type Props = { onDone: () => void; projectId?: string };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const INK = "#1e293b";
const MUTED = "#64748b";

const useHint = () => useState<{ tone: HintTone; text: string } | null>(null);
const later = (fn: () => void, ms: number, t: MutableRefObject<number | undefined>) => { window.clearTimeout(t.current); t.current = window.setTimeout(fn, ms); };
function useTimer() { const t = useRef<number>(); useEffect(() => () => window.clearTimeout(t.current), []); return t; }

/** A pack drawing in the activities' ink style. */
export function PackDrawing({ id, size = 150, ring, label }: { id: string; size?: number | string; ring?: string; label?: string }) {
  const card = packCardRef(id);
  if (!card) return <span role="note">Picture missing</span>;
  return <Drawing doodle={card.doodle} size={size} ring={ring} label={label ?? "a drawing"} />;
}
/** An example: a drawing and the name a person gave it, as one card. */
export function ExampleCard({ drawing, tag, ring, testId, checked }: { drawing: React.ReactNode; tag: React.ReactNode; ring?: string; testId?: string; checked?: boolean }) {
  return (
    <span data-testid={testId} className="relative inline-flex flex-col items-center gap-2 rounded-3xl" style={{ padding: 12, background: "#f8fafc", border: `3px solid ${ring ?? "#cbd5e1"}`, boxShadow: ring ? `0 0 0 4px ${ring}33` : undefined }}>
      {drawing}{tag}
      {/* the check mark is a corner badge, so a checked card is no wider than an unchecked one */}
      {checked ? <span aria-label="checked" className="absolute grid place-items-center rounded-full bg-white" style={{ top: -10, right: -10, width: 30, height: 30, fontSize: "var(--play-a, 14px)", boxShadow: "0 1px 3px rgba(0,0,0,.25)" }}>✅</span> : null}
    </span>
  );
}
/** A SAVED example's drawing. A saved card keeps the engine's pixels, not the pen
 *  strokes, so it is drawn from those as smooth ink (lib/doodle/smoothInk): the same
 *  after a reload, and no change to what is saved. */
export function SavedDrawing({ card, size = 72 }: { card: DoodleCard; size?: number | string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !card.b64) return;
    const alpha = smoothInkAlpha(unpackPixels(card.b64), GRID);
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(cv.width, cv.height);
    for (let i = 0; i < alpha.length; i++) { img.data[i * 4] = 30; img.data[i * 4 + 1] = 27; img.data[i * 4 + 2] = 75; img.data[i * 4 + 3] = alpha[i]; }
    ctx.putImageData(img, 0, 0);
  }, [card.b64]);
  return <canvas ref={ref} width={GRID * INK_SCALE} height={GRID * INK_SCALE} role="img" aria-label={`your ${name(card.intendedClassId ?? "")} drawing`} style={{ width: sized(size), height: sized(size), background: "#ffffff", borderRadius: 12, border: "3px solid #e2e8f0" }} />;
}

/** This lesson's ledger, live from the store, and a writer that keeps only an ok result. */
function useMyLedger(projectId?: string) {
  const stored = useStore((s) => (projectId ? s.projects[projectId]?.doodle : undefined));
  const ledger = useMemo(() => stored ?? emptyLedger(projectId ?? "doodle-l2-make-examples"), [stored, projectId]);
  const apply = <T extends object>(fn: (l: DoodleLedger) => Result<T>): Result<T> => {
    if (!projectId) return fn(ledger);
    let r: Result<T> = { ok: false, reason: "not_applied" };
    useStore.getState().doodleApply(projectId, (current) => { r = fn(current); return r.ok ? r.ledger : current; });
    return r;
  };
  return { ledger, apply };
}

/* ── shared: the six layers ─────────────────────────────────────────────── */
// Every board: 1 title (stays the same) · 2 instruction (changes with the part) ·
// 3 display (what to look at, and the drop places) · 4 options (everything the
// child picks, drags or presses) · 5 feedback strip · 6 the player's navigation.
export type Fit = "fits" | "not" | "unsure";
export const FIT_CHOICES: { id: Fit; label: string }[] = [{ id: "fits", label: "👍 Fits" }, { id: "not", label: "👎 Does not fit" }, { id: "unsure", label: "🤚 Not sure" }];
const NOT_SURE = "It's OK not to be sure. Point to the drawing, then the name. Check it with your teacher.";
/** The three checker signals, as the answer bar. */
function fitOptions(pick: { f: Fit; right: boolean } | null, onPick: (f: Fit) => void, disabled?: boolean) {
  return FIT_CHOICES.map((c) => <Choice key={c.id} testId={`fit-${c.id}`} disabled={disabled} on={pick?.f === c.id} tone={pick?.f === c.id ? (pick.right ? "right" : "again") : undefined} onClick={() => onPick(c.id)}>{c.label}</Choice>);
}
/** The two names, as the answer bar: tap the right one (no drag, no gliding demo that would give it away). */
function nameOptions(onPick: (n: Shape) => void, opts: { picked?: Shape | null; miss?: Shape | null; disabled?: boolean } = {}) {
  return L2_NAMES.map((n) => (
    <Choice key={n} testId={`name-${n}`} disabled={opts.disabled} on={opts.picked === n} tone={opts.picked === n ? "right" : opts.miss === n ? "again" : undefined} onClick={() => onPick(n)}>🏷️ {name(n)}</Choice>
  ));
}
/** A pack drawing on the board tile (the drawing, its name under it). */
const PackTile = ({ id, size = 96, label, mark, tag, testId }: { id: string; size?: number; label: string; mark?: "focus" | "pick" | "right" | "wrong"; tag?: React.ReactNode; testId?: string }) => {
  const card = packCardRef(id);
  return <PlayTile testId={testId} mark={mark} name={tag}>{card ? <Ink doodle={card.doodle} size={size} label={label} /> : <span role="note">Picture missing</span>}</PlayTile>;
};

/* ── 1 · could the picture AI ever say it? ──────────────────────────────── */
type SayCard = { id: string; could: boolean; word: string; when?: string };
const SAY_CARDS: SayCard[] = [
  { id: "fish", could: false, word: "fish", when: "if I say “fish” to it" },
  { id: "circle", could: true, word: "Circle" },
  { id: "house", could: false, word: "house", when: "if I draw a house" },
];
/** a word card, as the board shows it: the word, and when it would come up */
const SayView = ({ card }: { card: SayCard }) => (
  <span className="flex flex-col items-center justify-center" style={{ minWidth: 150, minHeight: 72, gap: 4, padding: "6px 10px" }}>
    <span className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>“{card.word}”</span>
    {card.when ? <span className="font-bold text-center" style={{ fontSize: 12, color: MUTED, lineHeight: 1.2 }}>{card.when}</span> : null}
  </span>
);
function CouldItSay({ onDone }: Props) {
  return (
    <RoundChoice task="Could the picture AI ever say it?" subjectLabel="Could it say…" onDone={onDone}
      doneText="It can only say the names in its examples: Circle and Triangle." doneInstruction="It can only say names from its examples."
      boxes={[{ id: "could", icon: "💬", label: "It could say it" }, { id: "never", icon: "🚫", label: "Never" }]}
      rounds={SAY_CARDS.map((c) => ({
        id: c.id, answer: c.could ? "could" : "never", subject: [],
        prompt: `Could the picture AI ever say “${c.word}”? Tap a box.`,
        view: <SayView card={c} />,
        chip: <span className="font-bold" style={{ fontSize: 12, color: INK }}>“{c.word}”</span>,
        right: c.could ? "Yes! Circle is in its examples." : `Right! No example is named “${c.word}”.`,
        wrong: c.could ? "Look again. Circle is a name people gave its examples." : `Look again. Did people give it any example named “${c.word}”?`,
      }))} />
  );
}

/* ── 1b · what does a wrong name do? (for real) ─────────────────────────── */
// "A wrong name teaches it wrong", SHOWN: the child asks Lesson 1's picture AI about a new
// triangle (Triangle), adds one example with a wrong name (a triangle named Circle), asks
// again (Circle!), then fixes the name, and it says Triangle again. Every answer is the
// real model (lib/doodle/m8l2Activities demoSays, pinned by its test).
type DemoPhase = "ask" | "add" | "again" | "fix" | "done";
function WrongNameDemo({ onDone }: Props) {
  const input = useMemo(() => packCardRef(WRONG_DEMO.newRef), []);
  const wrong = useMemo(() => wrongDemoDrawing(), []);
  const says = useMemo(() => ({ before: demoSays("before"), wrong: demoSays("wrong"), fixed: demoSays("fixed") }), []);
  const examples = useMemo(() => preparedCards(), []);
  const [phase, setPhase] = useState<DemoPhase>("ask");
  const [asked, setAsked] = useState<DemoStage | null>(null);
  const [looking, setLooking] = useState(false);
  // the second ask waits for the child's guess: "will it still say Triangle?" (never marked)
  const [waiting, setWaiting] = useState(false);
  const [guess, setGuess] = useState<Shape | null>(null);
  const [miss, setMiss] = useState<Shape | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const added = phase !== "ask" && phase !== "add";
  const fixedName = phase === "done";
  if (!input || !examples.length || Object.values(says).some((a) => !a)) return <div role="note">The picture AI is missing.</div>;
  const ask = (stage: DemoStage, then: () => void) => {
    setAsked(stage); setLooking(true);
    later(() => { setLooking(false); then(); }, 1100, timer);
  };
  // the taps that were drags: give it the new drawing, add the wrong example, give it again, fix the name
  const giveNew = () => {
    if (looking) return;
    if (phase === "ask" && !asked) ask("before", () => { setHint({ tone: "right", text: `It says ${name(says.before!)}. That fits!` }); later(() => { setPhase("add"); setAsked(null); setHint(null); }, 1800, timer); });
    else if (phase === "again" && !waiting && !asked) { setWaiting(true); setHint(null); }
  };
  const addWrong = () => { if (phase === "add") { setPhase("again"); setHint({ tone: "hint", text: "A triangle named Circle. That is a wrong name!" }); } };
  const fixIt = (n: Shape) => {
    if (phase !== "fix") return;
    if (n !== "triangle") { setMiss(n); setHint({ tone: "again", text: "Look again. Is that drawing a circle or a triangle?" }); return; }
    setPhase("done"); setHint({ tone: "hint", text: "Fixed! Let's ask it again." });
    ask("fixed", () => { setHint({ tone: "right", text: `Now it says ${name(says.fixed!)} again. The right name teaches it right.` }); onDone(); });
  };
  const guessIt = (g: Shape) => {
    if (!waiting || guess) return;
    setGuess(g);
    ask("wrong", () => { setWaiting(false); setPhase("fix"); setHint({ tone: "hint", text: `You guessed ${name(g)}. It says ${name(says.wrong!)}! It learned the wrong name.` }); });
  };
  const answer = asked ? says[asked] : null;
  const inSlot = !!asked || waiting;
  const instruction = phase === "ask" ? (asked ? (looking ? "The picture AI is looking at it…" : `It says ${name(answer!)}.`) : "Tap the new drawing to give it to the picture AI.")
    : phase === "add" ? "Someone adds one more example. Its name is WRONG. Tap it to add it."
    : phase === "again" ? (asked ? "The picture AI is looking at it…" : waiting ? "What will it say now? Tap your guess." : "Ask again. Tap the same drawing.")
    : phase === "fix" ? "You fix it. Tap the right name for the wrong example."
    : looking ? "The picture AI is looking at it…" : "A wrong name teaches it wrong. Fix the name!";
  const newTile = <TemplateTile testId="demo-new" state="idle" label="the new drawing" onClick={giveNew} picture={<Ink doodle={input.doodle} size={56} label="the new drawing" />} name="New drawing" width={112} />;
  const wrongTile = <TemplateTile testId="demo-wrong" state="wrong" label="an example: a triangle named Circle" onClick={addWrong} picture={<Ink doodle={wrong} size={56} label="a triangle drawing" />} name="Circle" width={112} />;
  const options = phase === "done" ? null
    : phase === "again" && waiting ? (asked ? null : L2_NAMES.map((g) => <Choice key={g} testId={`guess-${g}`} onClick={() => guessIt(g)}>🤔 {name(g)}</Choice>))
    : phase === "ask" || phase === "again" ? (asked || waiting ? null : newTile)
    : phase === "add" ? wrongTile
    : nameOptions(fixIt, { miss });
  return (
    <ActivityFrame task="What does a wrong name do?" step={phase === "ask" ? 1 : phase === "add" ? 2 : phase === "again" ? 3 : 4} of={4} hint={hint} instruction={instruction} options={options}>
      <div className="flex items-center" style={{ gap: 32 }}>
        <div className="flex items-center" style={{ gap: 14 }}>
          <PlayTile testId="demo-ai-slot" name={inSlot ? "New drawing" : undefined}>
            {inSlot ? <Ink doodle={input.doodle} size={72} label="the new drawing" /> : <span className="grid place-items-center font-bold text-center" style={{ width: 72, height: 72, fontSize: 12, color: MUTED }}>Tap the drawing</span>}
          </PlayTile>
          <FlowArrow />
          <div data-testid="demo-answer">
            <AiBox width={130} lit={!!answer && !looking}
              screen={!asked ? (waiting ? <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span> : null) : looking ? <span className="font-extrabold" style={{ fontSize: 24, color: MUTED, letterSpacing: 4 }}>…</span>
                : <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong data-testid="demo-says" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{name(answer!)}</strong></span>} />
          </div>
        </div>
        {/* its six examples, then the ONE added example in its own place */}
        <div className="flex items-end" style={{ gap: 20 }}>
          <div className="flex flex-col items-center" style={{ gap: 12 }}>
            <GroupLabel>Its examples</GroupLabel>
            <div className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", gap: 8 }}>
              {examples.map(({ card }) => <PlayTile key={card.id} name={name(card.classId)}><Ink doodle={card.doodle} size={30} label={`a ${card.classId} example`} /></PlayTile>)}
            </div>
          </div>
          <div className="flex flex-col items-center" style={{ gap: 12 }}>
            <GroupLabel>{added ? "1 more" : "+ 1 more?"}</GroupLabel>
            {added ? (
              <PlayTile testId="demo-added" mark={fixedName ? "right" : "wrong"} name={fixedName ? "Triangle" : <span style={{ textDecoration: phase === "fix" ? "line-through" : undefined }}>Circle</span>}>
                <Ink doodle={wrong} size={56} label="the added example" />
              </PlayTile>
            ) : (
              <span aria-hidden className="grid place-items-center font-extrabold" style={{ width: 76, height: 96, fontSize: "var(--play-q, 18px)", color: MUTED, borderRadius: "var(--play-radius)", border: "var(--play-border) dashed var(--play-line)" }}>{phase === "add" ? "+" : ""}</span>
            )}
          </div>
        </div>
      </div>
    </ActivityFrame>
  );
}

/* ── 2 · does each name fit its drawing? sort them, then fix the wrong one ── */
// A SORT, not four more fit taps (played audit 2026-11-11: three fit boards in a row):
// the four example cards go into "the name fits" or "fix the name". All four stay in
// view, so cards 3 and 4 (the same drawing, two names) sit side by side: only the name
// changes. Then the child fixes the one in "fix the name" by dragging its right name on.
function CheckAgree({ onDone }: Props) {
  const [sorted, setSorted] = useState(false);
  const [fixed, setFixed] = useState(false);
  const [miss, setMiss] = useState<Shape | null>(null);
  const [hint, setHint] = useHint();
  const wrongCard = CHECK_AGREE.find((c) => truthOf(c.ref) !== c.named)!;
  const truth = truthOf(wrongCard.ref);
  if (!truth) return <div role="note">A drawing is missing.</div>;
  // 1 · sort the four cards, one a round (RoundChoice): the name fits, or fix the name
  if (!sorted) {
    return (
      <RoundChoice task="Does the name fit?" subjectLabel="Does the name fit?" onDone={() => setSorted(true)} size="sm"
        doneText="All sorted! Now fix the wrong name. Keep the drawing." doneInstruction="All sorted. Now fix the wrong name."
        boxes={[{ id: "fits", icon: "👍", label: "The name fits" }, { id: "fix", icon: "👎", label: "Fix the name" }]}
        rounds={CHECK_AGREE.map((c) => {
          const t = truthOf(c.ref);
          const fits = t === c.named;
          return {
            id: c.id, answer: fits ? "fits" : "fix", name: name(c.named),
            subject: [{ type: "drawing" as const, ref: c.ref, alt: "a drawing" }],
            prompt: "Point to the drawing. Point to the name. Tap a box.",
            right: fits ? (c.id === "agree-4" ? "Right! Same drawing as before. This time the name fits." : "Right! The name fits.") : "Good checking! That name does not fit.",
            wrong: fits ? (c.id === "agree-2" ? "Look again. It looks different. Is it still a circle?" : `Look again. Is it a ${t}? Then ${name(c.named)} fits.`) : `Look again. Point to the drawing. Point to the name. Does ${name(c.named)} fit?`,
          };
        })} />
    );
  }
  // 2 · fix it: tap the right name (no gliding demo: it would give the answer away)
  const fix = (n: Shape) => {
    if (fixed) return;
    if (n !== truth) { setMiss(n); setHint({ tone: "again", text: "Look again. Which name fits this drawing?" }); return; }
    setFixed(true); setHint({ tone: "right", text: `Fixed! It's a ${truth}, so its right name is ${name(truth)}. You checked all four.` }); onDone();
  };
  return (
    <ActivityFrame task="Does the name fit?" step={2} of={2} hint={hint}
      instruction={fixed ? "4 of 4 checked. One name was wrong, and you fixed it." : "Tap the right name for this drawing."}
      options={fixed ? null : nameOptions(fix, { miss })}>
      <PackTile id={wrongCard.ref} testId="agree-fix" label="the drawing with the wrong name" mark={fixed ? "right" : "wrong"}
        tag={fixed ? name(truth) : <span style={{ textDecoration: "line-through" }}>{name(wrongCard.named)}</span>} />
    </ActivityFrame>
  );
}

/* ── 3 · make my examples, one at a time ───────────────────────────────── */
/** My two trays, as progress: a column BESIDE the work, filled with what was made
 *  (thumbnails, then dots for what is still to make). Nothing here takes a drop
 *  or a press, so it can never read as a place to drop the name (G6-8 critique). */
function Trays({ cards }: { cards: DoodleCard[] }) {
  return (
    <div data-testid="trays" className="flex flex-col gap-3" style={{ flex: "none" }}>
      <GroupLabel>My trays</GroupLabel>
      {L2_NAMES.map((shape) => {
        const here = cards.filter((c) => c.intendedClassId === shape);
        const full = here.length >= L2_PER_NAME;
        return (
          <div key={shape} data-testid={`tray-${shape}`} className="flex items-center gap-2.5" style={{ padding: "8px 12px", background: "var(--play-surface)", borderRadius: "var(--play-radius)", border: "var(--play-border) solid var(--play-line)", boxShadow: "var(--play-shadow)" }}>
            <span className="font-extrabold" style={{ minWidth: 76, fontSize: "var(--play-a, 14px)", color: "var(--play-ink)" }}>{name(shape)}</span>
            {here.map((c) => <span key={c.id} data-tray-card={c.id}><SavedDrawing card={c} size={44} /></span>)}
            {Array.from({ length: Math.max(0, L2_PER_NAME - here.length) }).map((_, k) => <span key={k} aria-hidden style={{ width: 14, height: 14, margin: "0 15px", borderRadius: 999, background: "var(--play-chip)" }} />)}
            <span className="font-extrabold" style={{ fontSize: 14, color: full ? "var(--play-right-ink)" : "var(--play-muted)" }}>{full ? "✓" : `${here.length}/${L2_PER_NAME}`}</span>
          </div>
        );
      })}
    </div>
  );
}
type MakePhase = "draw" | "name" | "check";
function MakeExamples({ onDone, projectId }: Props) {
  const { ledger, apply } = useMyLedger(projectId);
  const [phase, setPhase] = useState<MakePhase>("draw");
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [named, setNamed] = useState<Shape | null>(null);
  const [pick, setPick] = useState<{ f: Fit; right: boolean } | null>(null);
  const [hint, setHint] = useHint();
  const mine = myExamples(ledger);
  const saved = mine.length;
  const complete = examplesDone(ledger);
  const pixels = useMemo(() => strokesToPixels(strokes), [strokes]);
  const blank = strokes.length === 0 || isBlank(pixels);
  const room = L2_NAMES.filter((n) => countOf(ledger, n) < L2_PER_NAME);
  // a reload with all four already made: the turn is done
  const reported = useRef(false);
  useEffect(() => { if (complete && !reported.current) { reported.current = true; onDone(); } }, [complete]); // eslint-disable-line react-hooks/exhaustive-deps

  const restart = (text?: string, tone: HintTone = "hint") => { setStrokes([]); setNamed(null); setPick(null); setPhase("draw"); setHint(text ? { tone, text } : null); };
  const doneDrawing = () => {
    const small = tooSmall(strokes);
    if (blank || small) { setHint({ tone: "again", text: small ?? "Add a drawing first." }); return; }
    setHint(null); setPhase("name");
  };
  const pickName = (n: Shape) => {
    if (phase !== "name") return;
    // a full tray keeps the drawing (G6-8 L2 critique P1-4)
    if (!room.includes(n)) { setHint({ tone: "again", text: `Your ${name(n)} tray is full. Is this drawing a ${room[0]}? If not, draw it again.` }); return; }
    setNamed(n); setPick(null); setHint(null); setPhase("check");
  };
  const check = (f: Fit) => {
    if (!named) return;
    if (f === "unsure") { setPick(null); setHint({ tone: "hint", text: NOT_SURE }); return; }
    const looks = shapeLooks(pixels);
    if (f === "not") {
      // a drawing that clearly IS its name: the name fits, look again
      if (looks && looks === named) { setPick({ f, right: false }); setHint({ tone: "again", text: `Look again. Point to the drawing. Point to the name. Does ${name(named)} fit?` }); return; }
      // they say it does not fit: keep the drawing, fix the name
      setNamed(null); setPick(null); setPhase("name");
      setHint({ tone: "hint", text: "OK. Keep the drawing. Tap the right name for it." });
      return;
    }
    // "Fits" on a drawing that clearly shows the other shape: look again, never save a wrong name
    if (looks && looks !== named) { setPick({ f, right: false }); setHint({ tone: "again", text: `Look again. Point to the drawing. Point to the name. Does ${name(named)} fit?` }); return; }
    const r = apply((l) => saveExample(l, named, packPixels(pixels)));
    if (!r.ok) { setHint({ tone: "again", text: "That example did not save. Try again." }); return; }
    if (saved + 1 >= L2_PER_NAME * L2_NAMES.length) { restart(); setHint({ tone: "right", text: "Four examples, every name checked! Next: get ready for Teach." }); }
    else restart(`It's an example! It joins your ${name(named)} tray.`, "right");
  };

  const yourDrawing = <Ink doodle={strokes} size={150} label="your drawing" />;
  const instruction = complete ? "Four examples, every name checked."
    : phase === "draw" ? (room.length === 2 ? (saved ? "Draw a circle or a triangle. Make each one look different!" : "Draw a circle or a triangle.")
      : countOf(ledger, room[0]) ? `Draw a ${room[0]}. Make it look different from your first!` : `Draw a ${room[0]}.`)
    : phase === "name" ? "Tap its name."
    : "Point to the drawing. Point to the name. Does the name fit?";
  const options = complete ? null
    : phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "name" ? <>{nameOptions(pickName)}<Choice testId="draw-again" onClick={() => restart()}>↺ Draw it again</Choice></>
    : fitOptions(pick, check);
  return (
    <ActivityFrame task="Make my examples" step={Math.min(saved + 1, 4)} of={4} hint={hint} instruction={instruction} options={options}>
      <div className="flex items-center" style={{ gap: "clamp(24px, 4vw, 56px)" }}>
        {complete ? (
          <div data-testid="my-examples" className="flex flex-wrap justify-center gap-4">
            {mine.map((c) => <ExampleCard key={c.id} ring="#10b981" drawing={<SavedDrawing card={c} size="min(112px, 14vh)" />} tag={<NameTag name={name(c.intendedClassId!)} />} />)}
          </div>
        ) : phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label="Draw your example" size="min(280px, 32vh)" testId="m8l2-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: "#64748b" }} />
          : phase === "name" ? <PlayTile testId="my-drawing" name="Its name?">{yourDrawing}</PlayTile>
          : <PlayTile testId="my-drawing" mark="pick" name={name(named!)}>{yourDrawing}</PlayTile>}
        {complete ? null : <Trays cards={mine} />}
      </div>
    </ActivityFrame>
  );
}

/* ── 4 · ready for Teach? check every name, fix the wrong one ──────────── */
// One example at a time, left to right, and the CHILD decides each one: a tap
// never counts as a check (G6-8 L2 critique P1-1). Only a right "Does not fit"
// leads into fixing the name.
function ReadyCheck({ onDone }: Props) {
  const [i, setI] = useState(0);
  const [pick, setPick] = useState<{ f: Fit; right: boolean } | null>(null);
  const [fixing, setFixing] = useState(false);
  const [fixed, setFixed] = useState<string | null>(null);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const done = i >= READY_CHECK.length;
  const c = READY_CHECK[Math.min(i, READY_CHECK.length - 1)];
  const truth = truthOf(c.ref);
  const nextCard = (text: string) => {
    setHint({ tone: "right", text });
    later(() => { const n = i + 1; setI(n); setPick(null); setFixing(false); if (n >= READY_CHECK.length) { setHint({ tone: "right", text: "You checked every name and fixed the wrong one. Now it's ready for Teach!" }); onDone(); } else setHint(null); }, 1100, timer);
  };
  const [miss, setMiss] = useState<Shape | null>(null);
  if (!truth) return <div role="note">A drawing is missing.</div>;
  const fixName = (n: Shape) => {
    if (!fixing || fixed === c.id) return;
    if (n !== truth) { setMiss(n); setHint({ tone: "again", text: "Look again. Which name fits this drawing?" }); return; }
    setFixed(c.id); setMiss(null); nextCard(`Fixed! It's a ${truth}, so its right name is ${name(truth)}.`);
  };
  const fits = truth === c.named;
  const check = (f: Fit) => {
    if (done || fixing || pick?.right) return;
    if (f === "unsure") { setPick(null); setHint({ tone: "hint", text: NOT_SURE }); return; }
    const right = (f === "fits") === fits;
    setPick({ f, right });
    if (!right) { setHint({ tone: "again", text: fits ? `Look again. Is it a ${truth}? Then ${name(c.named)} fits.` : `Look again. Point to the drawing. Point to the name. Does ${name(c.named)} fit?` }); return; }
    if (fits) nextCard("Right! The name fits.");
    else { setFixing(true); setHint({ tone: "hint", text: `You found it! A ${truth} named ${name(c.named)}. Keep the drawing. Fix the name.` }); }
  };
  return (
    <ActivityFrame task="Ready for Teach?" step={Math.min(i + 1, READY_CHECK.length)} of={READY_CHECK.length} hint={hint}
      instruction={done ? "Every name checked." : fixing ? "Tap the right name for this drawing." : `Example ${i + 1}: does the name fit?`}
      options={done ? null : fixing ? nameOptions(fixName, { picked: fixed === c.id ? truth : null, miss, disabled: fixed === c.id }) : fitOptions(pick, check)}>
      {fixing ? (
        <PackTile id={c.ref} testId="ready-fix" label="the drawing with the wrong name" mark={fixed === c.id ? "right" : "wrong"}
          tag={fixed === c.id ? name(truth) : <span style={{ textDecoration: "line-through" }}>{name(c.named)}</span>} />
      ) : (
        <div className="flex flex-wrap justify-center" style={{ gap: 16 }}>
          {READY_CHECK.map((e, k) => {
            const ok = k < i;
            const now = k === i && !done;
            return (
              <span key={e.id} data-testid={`ready-${k + 1}`} data-ready-state={ok ? "checked" : now ? "now" : "next"} style={{ opacity: ok || now ? 1 : 0.55 }}>
                <PackTile id={e.ref} size={96} label={`example ${k + 1}`} mark={ok ? "right" : now ? "focus" : undefined} tag={name(fixed === e.id ? truthOf(e.ref)! : e.named)} />
              </span>
            );
          })}
        </div>
      )}
    </ActivityFrame>
  );
}

/* ── 5 · one last look at my four, then Teach ──────────────────────────── */
// Each name was checked when it was made (the maker), so this is ONE look at all
// four, not four more fit decisions (played audit 2026-11-11: four fit boards in a row).
// A child who spots a wrong one taps it to take it out and makes another.
function TeachMine({ onDone, projectId }: Props) {
  const { ledger, apply } = useMyLedger(projectId);
  const mine = myExamples(ledger);
  const ready = examplesDone(ledger);
  const taught = taughtNow(ledger);
  const [confirmed, setConfirmed] = useState(taught);
  const [removing, setRemoving] = useState(false);
  const [flying, setFlying] = useState(false);
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const reported = useRef(false);
  useEffect(() => { if (taught && !reported.current) { reported.current = true; onDone(); } }, [taught]); // eslint-disable-line react-hooks/exhaustive-deps
  const teach = () => {
    if (!ready || !confirmed || taught) return;
    setFlying(true);
    later(() => {
      const r = apply(teachMine);
      setFlying(false);
      setHint(r.ok ? { tone: "right", text: `Taught! Your picture AI learned from your ${mine.length} examples.` } : { tone: "again", text: "Teach did not work. Try again." });
    }, 900, timer);
  };
  const out = (id: string) => {
    apply((l) => takeOut(l, id));
    setRemoving(false); setConfirmed(false);
    setHint({ tone: "hint", text: "Taken out. Go back to Make my examples to make another." });
  };
  if (!mine.length) return <ActivityFrame task="Teach my picture AI" step={1} of={2} hint={{ tone: "hint", text: "Make your four examples first, in Make my examples." }} instruction="Make your four examples first."><AiBox /></ActivityFrame>;
  const options = taught || !ready ? null
    : removing ? <Choice testId="keep-all" onClick={() => { setRemoving(false); setHint(null); }}>Keep them all</Choice>
    : !confirmed ? <>
        <Choice testId="all-fit" onClick={() => { setConfirmed(true); setHint({ tone: "right", text: "Every name checked. Now press Teach!" }); }}>👍 Every name fits</Choice>
        <Choice testId="one-wrong" onClick={() => { setRemoving(true); setHint({ tone: "hint", text: "Tap the example with the wrong name to take it out." }); }}>👎 A name is wrong</Choice>
      </>
    : (
      <button type="button" data-testid="m8l2-teach" disabled={flying} onClick={teach}
        className="rounded-full font-extrabold press-bounce" style={{ minHeight: 64, padding: "0 40px", fontSize: "var(--play-a, 14px)", color: "#ffffff", background: INK, boxShadow: "0 4px 0 #0f172a", border: "none", cursor: "pointer" }}>
        {flying ? "Teaching…" : "🧠 Teach"}
      </button>
    );
  return (
    <ActivityFrame task="Teach my picture AI" step={taught || confirmed ? 2 : 1} of={2} hint={hint}
      instruction={taught ? "It learned from my examples." : !ready ? `Each tray needs ${L2_PER_NAME}. Go back to Make my examples to make another.`
        : removing ? "Tap the example with the wrong name." : confirmed ? "Every name is checked. Press Teach." : "Point to each one. Does every name fit?"}
      options={options}>
      <div className="flex items-center justify-center" style={{ gap: "clamp(16px, 3vw, 56px)" }}>
        {taught ? null : (
          // the cards slide into the picture AI: moved and faded, never shrunk (their names stay readable)
          <div className="flex gap-3" style={{ transition: "transform 0.8s ease-in, opacity 0.8s ease-in", transform: flying ? "translateX(160px)" : "none", opacity: flying ? 0 : 1 }}>
            {mine.map((c, k) => {
              const card = <ExampleCard checked={confirmed} ring={confirmed ? "#10b981" : removing ? "#f59e0b" : undefined} drawing={<SavedDrawing card={c} size="min(104px, 13vh, 5.5vw)" />} tag={<NameTag name={name(c.intendedClassId!)} />} />;
              return removing
                ? <button key={c.id} type="button" data-testid={`mine-${k + 1}`} aria-label={`take out example ${k + 1}`} onClick={() => out(c.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}>{card}</button>
                : <span key={c.id} data-testid={`mine-${k + 1}`}>{card}</span>;
            })}
          </div>
        )}
        <div className="flex flex-col items-center gap-3">
          <AiBox width={taught ? "min(280px, 30vh)" : "min(160px, 21vh, 13vw)"} lit={taught} screen={taught ? <div data-testid="taught-examples" className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(4, auto)" }}>{mine.map((c) => <SavedDrawing key={c.id} card={c} size={36} />)}</div> : undefined} />
          <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{taught ? "My picture AI" : "Not taught yet"}</span>
        </div>
      </div>
    </ActivityFrame>
  );
}

export const DOODLE_M8L2_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "m8l2-could-it-say": CouldItSay,
  "m8l2-wrong-name": WrongNameDemo,
  "m8l2-check-agree": CheckAgree,
  "m8l2-make-examples": MakeExamples,
  "m8l2-ready-check": ReadyCheck,
  "m8l2-teach": TeachMine,
};
