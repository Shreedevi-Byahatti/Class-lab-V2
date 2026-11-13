/**
 * Teach the Machine Lesson 2 ("What Do Examples Teach It?", doodle-l2-make-examples):
 * the hands-on turns, all in ActivityFrame so they read like Lesson 1's.
 *
 * Every board uses the six layers: title · instruction · display (with the drop
 * places) · options (what the child picks, drags or presses) · feedback · navigation.
 *
 *   m8l2-could-it-say    RoundChoice: three cards, one a round: could the picture AI ever say it? tap its box
 *   m8l2-wrong-name      watch a wrong name teach it wrong, for real: a picture AI with two stickered cards
 *                        (its TV in the rail): ask, put the Circle sticker on the triangle card, ask, fix it, ask
 *   m8l2-check-agree     RoundChoice: the deck's four cards (the name fits / fix the name), then tap the right name
 *   m8l2-make-examples   THE maker, one example at a time: draw → tap its name →
 *                        check it → it is saved. Two circles and two triangles.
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
import { createPortal } from "react-dom";
import { useRailClaim } from "@/lib/railLive";
import { RailTv, type TvScreen } from "./RailTv";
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
import { CHECK_AGREE, L2_NAMES, L2_PER_NAME, READY_CHECK, STICKER_DEMO, countOf, examplesDone, myExamples, saveExample, stickerSays, takeOut, taughtNow, teachMine, truthOf, type Shape } from "@/lib/doodle/m8l2Activities";
import { preparedCards } from "@/lib/doodle/liveMatch";
import { ActivityFrame, Choice, Drawing, NameTag, type HintTone } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { FlowArrow, GroupLabel, Ink, PlayTile, Shelf } from "./PlayBoard";
import { RoundChoice, RunStage, Says } from "@/components/templates";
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
export function SavedDrawing({ card, size = 72, bare }: { card: DoodleCard; size?: number | string; bare?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv || !card.b64) return;
    const alpha = smoothInkAlpha(unpackPixels(card.b64), GRID);
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(cv.width, cv.height);
    for (let i = 0; i < alpha.length; i++) { img.data[i * 4] = 30; img.data[i * 4 + 1] = 27; img.data[i * 4 + 2] = 75; img.data[i * 4 + 3] = alpha[i]; }
    ctx.putImageData(img, 0, 0);
  }, [card.b64]);
  return <canvas ref={ref} width={GRID * INK_SCALE} height={GRID * INK_SCALE} role="img" aria-label={`your ${name(card.intendedClassId ?? "")} drawing`} style={bare ? { width: sized(size), height: sized(size) } : { width: sized(size), height: sized(size), background: "#ffffff", borderRadius: 12, border: "3px solid #e2e8f0" }} />;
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
        prompt: `Could the picture AI ever say “${c.word}”?`,
        view: <SayView card={c} />,
        chip: <span className="font-bold" style={{ fontSize: 12, color: INK }}>“{c.word}”</span>,
        right: c.could ? "Yes! Circle is in its examples." : `Right! No example is named “${c.word}”.`,
        wrong: c.could ? "Look again. Circle is a name people gave its examples." : `Look again. Did people give it any example named “${c.word}”?`,
      }))} />
  );
}

/* ── 1b · what does a wrong name do? (for real) ─────────────────────────── */
// "A wrong name teaches it wrong", SHOWN with stickers (Suneet 2026-11-13: one step a screen; the picture AI's
// TV in the rail, only for this activity, with Ask under it). The picture AI learned from TWO cards, a circle
// and a triangle, each with a name sticker. The child asks it about a new triangle (Triangle), puts the Circle
// sticker on the triangle card and asks again (Circle!), then puts the right sticker back (Triangle again).
// Every answer is the real model (lib/doodle/m8l2Activities stickerSays, pinned by its test).
// One thing on the board at a time (Suneet 2026-11-14, "think about student"): step 1 shows only the new
// triangle; steps 2-3 show only the picture AI's two cards, with the one sticker to tap. Rail (right): the TV
// and Ask. Sizes stay those of a central drawing, never poster-big.
type StickerPart = "ask" | "stick" | "ask2" | "fix" | "ask3" | "done";
const ASKS: StickerPart[] = ["ask", "ask2", "ask3"];
/** A card to LOOK AT: the quiet tint, no border, no white box. A box (border, white) is kept for things the
 *  child taps, and only for them (Suneet 2026-11-13: "they look clickable again … because they have a box"). */
function PaperCard({ children, tag, testId }: { children: React.ReactNode; tag?: React.ReactNode; testId?: string }) {
  return (
    <span data-testid={testId} className="inline-flex flex-col items-center" style={{ gap: 10, padding: "14px 18px 14px", background: "var(--play-chip)", borderRadius: 12 }}>
      {children}{tag}
    </span>
  );
}
/** A name sticker on a card: the lesson's yellow tag; a wrong name is the red one. With `onTap` it is the ONE
 *  thing on the board to tap (a pulsing dashed ring says so): the child changes the name on the card itself,
 *  so there is no separate row of answers sitting on the picture's line (Suneet 2026-11-13). */
function CardSticker({ named, wrongName, testId, onTap }: { named: Shape; wrongName?: boolean; testId?: string; onTap?: () => void }) {
  // a sticker to look at: its fill only; the one to TAP also gets the border and the dashed ring
  const look = { padding: "4px 14px", fontSize: "var(--play-a, 14px)", color: wrongName ? "#991B1B" : "#713F12", background: wrongName ? "#FECACA" : "#FDE68A", animation: "quizplay-pop 360ms ease-out" };
  if (!onTap) return <span key={named} data-testid={testId} data-named={named} className="rounded-full font-extrabold" style={{ ...look, border: "2px solid transparent" }}>{name(named)}</span>;
  return (
    <button key={named} type="button" data-testid={testId} data-named={named} aria-label={`the ${name(named)} sticker: tap to change it`} onClick={onTap}
      className="rounded-full font-extrabold press-bounce" style={{ ...look, border: `2px solid ${wrongName ? "#EF4444" : "#EAB308"}`, boxShadow: `0 3px 0 ${wrongName ? "#DC2626" : "#D4A017"}`, cursor: "pointer", outline: "2px dashed var(--play-pick)", outlineOffset: 5, animation: "sticker-pulse 1.4s ease-in-out infinite" }}>
      <style>{`@keyframes sticker-pulse { 0%, 100% { outline-color: var(--play-pick); } 50% { outline-color: transparent; } }`}</style>
      {name(named)}
    </button>
  );
}
function WrongNameDemo({ onDone }: Props) {
  const circle = useMemo(() => packCardRef(STICKER_DEMO.circleRef), []);
  const triangle = useMemo(() => packCardRef(STICKER_DEMO.triangleRef), []);
  const input = useMemo(() => packCardRef(STICKER_DEMO.newRef), []);
  const [part, setPart] = useState<StickerPart>("ask");
  // the name sticker on the triangle card (the circle card always says Circle)
  const [triName, setTriName] = useState<Shape>("triangle");
  const [screen, setScreen] = useState<TvScreen>({ kind: "idle" });
  const [hint, setHint] = useHint();
  const timer = useTimer();
  const rail = useRailClaim();
  if (!circle || !triangle || !input || !stickerSays("triangle")) return <div role="note">The picture AI is missing.</div>;
  const looking = screen.kind === "looking";
  const canAsk = ASKS.includes(part) && !looking && screen.kind !== "says";

  const ask = () => {
    if (!canAsk) return;
    setHint(null);
    setScreen({ kind: "looking" });
    later(() => {
      const said = stickerSays(triName)!.says;
      setScreen({ kind: "says", word: name(said) });
      if (part === "ask") {
        setHint({ tone: "right", text: `It says ${name(said)}. That fits!` });
        later(() => { setPart("stick"); setScreen({ kind: "idle" }); setHint(null); }, 2000, timer);
      } else if (part === "ask2") {
        setHint({ tone: "hint", text: `It says ${name(said)}! It learned the name on its card.` });
        later(() => { setPart("fix"); setScreen({ kind: "idle" }); setHint(null); }, 2400, timer);
      } else {
        setPart("done");
        setHint({ tone: "right", text: `${name(said)} again! The right name teaches it right.` });
        onDone();
      }
    }, 1200, timer);
  };
  // the one tap on the board: the triangle card's sticker (Circle, then back to Triangle)
  const stick = () => {
    if (part === "stick") {
      setTriName("circle"); setPart("ask2");
      setHint({ tone: "hint", text: "Now the triangle card says Circle. That is a wrong name!" });
    } else if (part === "fix") {
      setTriName("triangle"); setPart("ask3"); setHint(null);
    }
  };

  const instruction = looking ? "The picture AI is looking…"
    : screen.kind === "says" ? (part === "ask2" ? `It says ${screen.word}!` : `It says ${screen.word}.`)
    : part === "ask" ? "Here is a new triangle. What will the picture AI say? Guess, then tap Ask."
    : part === "stick" ? "These are the picture AI's cards. What if the triangle said Circle? Tap its sticker."
    : part === "ask2" ? "Ask about the new triangle again. What will it say now?"
    : part === "fix" ? "Fix it. Tap the sticker to put the right name back."
    : part === "ask3" ? "Fixed! Ask it again."
    : "The right name teaches it right.";
  const how = looking || screen.kind === "says" || part === "done" ? undefined
    : part === "stick" || part === "fix" ? "tap the sticker" : "tap Ask";
  const tv = <RailTv screen={screen} canAsk={canAsk} onAsk={ask} />;

  return (
    <ActivityFrame task="What does a wrong name do?" step={part === "ask" ? 1 : part === "stick" || part === "ask2" ? 2 : 3} of={3} hint={hint} instruction={instruction} how={how}>
      <div className="flex items-center justify-center flex-wrap" style={{ gap: 48 }}>
        {part === "ask" ? (
          <PaperCard testId="sticker-new"><Ink doodle={input.doodle} size={120} label="the new triangle" /></PaperCard>
        ) : (
          <span className="flex items-end" style={{ gap: 28 }}>
            <PaperCard tag={<CardSticker named="circle" />}><Ink doodle={circle.doodle} size={96} label="the picture AI's circle card" /></PaperCard>
            <PaperCard testId="sticker-card" tag={<CardSticker named={triName} wrongName={triName !== "triangle"} testId="sticker-tag" onTap={part === "stick" || part === "fix" ? stick : undefined} />}><Ink doodle={triangle.doodle} size={96} label="the picture AI's triangle card" /></PaperCard>
          </span>
        )}
        {/* the TV lives in the rail; with no rail on screen (a narrow layout), it stands here instead */}
        {rail ? null : <span style={{ width: 240, height: 360 }}>{tv}</span>}
      </div>
      {rail ? createPortal(tv, rail) : null}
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
            prompt: "Point to the drawing. Point to the name. Does it fit?",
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
      instruction={fixed ? "4 of 4 checked. One name was wrong, and you fixed it." : "What is this drawing really?"}
      how={fixed ? undefined : "tap its name"}
      options={fixed ? null : nameOptions(fix, { miss })}>
      <PackTile id={wrongCard.ref} testId="agree-fix" label="the drawing with the wrong name" mark={fixed ? "right" : "wrong"}
        tag={fixed ? name(truth) : <span style={{ textDecoration: "line-through" }}>{name(wrongCard.named)}</span>} />
    </ActivityFrame>
  );
}

/* ── 3 · make my examples, one at a time ───────────────────────────────── */
// Draw → name it → check it, four times. One thing on the board at a time (Suneet 2026-11-14): the pad, or the
// child's drawing with its name spot under it. The drawing is bare (no card, no tint, no box: a tinted or boxed
// drawing read as picked); only what is tapped looks tappable: the pad, the name stickers, the answers. No
// "trays": that word was taught nowhere, and the instruction says what is still to make.
/** A name sticker to tap: the lesson's yellow tag, raised like a button. */
const NameSticker = ({ n, miss, onPick }: { n: Shape; miss?: boolean; onPick: (n: Shape) => void }) => (
  <button type="button" data-testid={`name-${n}`} onClick={() => onPick(n)} className="rounded-full font-extrabold press-bounce"
    style={{ padding: "8px 26px", fontSize: "var(--play-a, 14px)", color: miss ? "#991B1B" : "#713F12", background: miss ? "#FECACA" : "#FDE68A",
      border: `2px solid ${miss ? "#EF4444" : "#EAB308"}`, boxShadow: `0 3px 0 ${miss ? "#DC2626" : "#D4A017"}`, cursor: "pointer" }}>
    {name(n)}
  </button>
);
/** Under the drawing: the empty spot a name goes on, then the name (flat: a label, not a button). */
const NameSpot = ({ named, testId = "my-name" }: { named: Shape | null; testId?: string }) => named
  ? <span data-testid={testId} className="rounded-full font-extrabold" style={{ padding: "4px 18px", fontSize: "var(--play-a, 14px)", color: "#713F12", background: "#FDE68A", animation: "quizplay-pop 360ms ease-out" }}>{name(named)}</span>
  : <span data-testid="my-name-spot" className="rounded-full font-bold" style={{ padding: "4px 18px", fontSize: "var(--play-a, 14px)", color: "#94a3b8", border: "2px dashed #cbd5e1" }}>its name?</span>;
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
    if (!room.includes(n)) { setHint({ tone: "again", text: `You made two ${n}s already. Is this drawing a ${room[0]}? If not, draw it again.` }); return; }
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
    else restart(`It's an example! A ${named} with its right name.`, "right");
  };

  // what is still to make, in words (the frame's pill counts 1 of 4)
  const left = L2_PER_NAME * L2_NAMES.length - saved;
  const need = room.length === 1 ? L2_PER_NAME - countOf(ledger, room[0]) : 0;
  const instruction = complete ? "Four examples, every name checked."
    : phase === "draw" ? (room.length === 2 ? (saved ? `Draw a circle or a triangle. Make each one look different! ${left} more to go.` : "Draw a circle or a triangle.")
      : need === 1 ? `Draw a ${room[0]}. One more ${room[0]} to go!` : `Draw a ${room[0]}. Two ${room[0]}s to go!`)
    : phase === "name" ? "What is its name? Tap a name sticker."
    : "Point to the drawing. Point to the name. Does the name fit?";
  const how = complete ? undefined : phase === "draw" ? "draw it, then tap done" : phase === "name" ? "tap its name" : "tap an answer";
  const options = complete ? null
    : phase === "draw" ? <><DrawPadControls strokes={strokes} onChange={setStrokes} /><Choice testId="done-drawing" disabled={blank} onClick={doneDrawing}>✓ My drawing is done</Choice></>
    : phase === "name" ? L2_NAMES.map((n) => <NameSticker key={n} n={n} onPick={pickName} />)
    : fitOptions(pick, check);
  return (
    <ActivityFrame task="Make my examples" step={Math.min(saved + 1, 4)} of={4} hint={hint} instruction={instruction} how={how} options={options}>
      {complete ? (
        // the four, by name: two plain groups to look at (no boxes, no rings)
        <div data-testid="my-examples" className="flex flex-wrap justify-center" style={{ gap: sized(56) }}>
          {L2_NAMES.map((shape) => (
            <div key={shape} className="flex flex-col items-center" style={{ gap: 10 }}>
              <GroupLabel>{name(shape)}s</GroupLabel>
              <div className="flex" style={{ gap: sized(24) }}>
                {mine.filter((c) => c.intendedClassId === shape).map((c) => (
                  <span key={c.id} className="flex flex-col items-center" style={{ gap: 8 }}><SavedDrawing card={c} size={sized(96)} bare /><NameSpot named={shape} testId={`saved-${c.id}`} /></span>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : phase === "draw" ? <DrawPad strokes={strokes} onChange={setStrokes} label="Draw your example" size={sized(222)} testId="m8l2-pad" placeholderStyle={{ fontSize: "var(--play-a, 14px)", color: "#64748b" }} />
        // the drawing bare on the board, its name spot under it; the answers keep their own row below
        : <div data-testid="my-drawing" className="flex flex-col items-center" style={{ gap: 14, marginBottom: sized(20) }}>
            <Ink doodle={strokes} size={160} label="your drawing" />
            <NameSpot named={phase === "check" ? named : null} />
            {phase === "name" ? <button type="button" data-testid="draw-again" onClick={() => restart()} className="font-bold underline" style={{ fontSize: 14, color: "var(--play-pick)", background: "none", border: "none", cursor: "pointer" }}>↺ Draw it again</button> : null}
          </div>}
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
      instruction={done ? "Every name checked." : fixing ? "What is this drawing really?" : `Example ${i + 1}: does the name fit?`}
      how={done ? undefined : fixing ? "tap its name" : "tap an answer"}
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
        <Choice testId="one-wrong" onClick={() => { setRemoving(true); setHint({ tone: "hint", text: "Find the example with the wrong name." }); }}>👎 A name is wrong</Choice>
      </>
    : (
      <button type="button" data-testid="m8l2-teach" disabled={flying} onClick={teach}
        className="rounded-full font-extrabold press-bounce" style={{ minHeight: 64, padding: "0 40px", fontSize: "var(--play-a, 14px)", color: "#ffffff", background: INK, boxShadow: "0 4px 0 #0f172a", border: "none", cursor: "pointer" }}>
        {flying ? "Teaching…" : "🧠 Teach"}
      </button>
    );
  return (
    <ActivityFrame task="Teach my picture AI" step={taught || confirmed ? 2 : 1} of={2} hint={hint}
      instruction={taught ? "It learned from my examples." : !ready ? `It needs ${L2_PER_NAME} of each. Go back to Make my examples to make another.`
        : removing ? "Which example has the wrong name?" : confirmed ? "Every name is checked. Now teach it." : "Point to each one. Does every name fit?"}
      how={taught || !ready ? undefined : removing ? "tap it to take it out" : confirmed ? "tap Teach" : "tap an answer"}
      options={options}>
      <div className="flex items-center justify-center" style={{ gap: sized(44) }}>
        {taught ? null : (
          // the cards slide into the picture AI: moved and faded, never shrunk (their names stay readable)
          <div className="flex gap-3" style={{ transition: "transform 0.8s ease-in, opacity 0.8s ease-in", transform: flying ? "translateX(160px)" : "none", opacity: flying ? 0 : 1 }}>
            {mine.map((c, k) => {
              const card = <ExampleCard checked={confirmed} ring={confirmed ? "#10b981" : removing ? "#f59e0b" : undefined} drawing={<SavedDrawing card={c} size={sized(81)} />} tag={<NameTag name={name(c.intendedClassId!)} />} />;
              return removing
                ? <button key={c.id} type="button" data-testid={`mine-${k + 1}`} aria-label={`take out example ${k + 1}`} onClick={() => out(c.id)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer" }}>{card}</button>
                : <span key={c.id} data-testid={`mine-${k + 1}`}>{card}</span>;
            })}
          </div>
        )}
        <div className="flex flex-col items-center gap-3">
          <AiBox width={taught ? 280 : 160} lit={taught} screen={taught ? <div data-testid="taught-examples" className="grid gap-1.5" style={{ gridTemplateColumns: "repeat(4, auto)" }}>{mine.map((c) => <SavedDrawing key={c.id} card={c} size={36} />)}</div> : undefined} />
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
