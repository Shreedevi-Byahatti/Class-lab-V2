/**
 * Paid Lesson 1 Studio puzzles (doodle-l1-name-check, build contract 13 +
 * manuscript 19 + rubric 22).
 *
 *   namer   Puzzle A: be the human namer: name, then mark a clue (no model run)
 *   inspect Puzzle B: pick a visitor's drawing, predict the NAME, run, inspect
 *                     the actual card, judge, mark a clue
 *   compare Puzzle C: find the drawing Concy's AI calls Triangle: the child
 *                     chooses which drawings to run; each run is checked
 *   debug   Debug:    fix a person's wrong tick, rerun the same drawing
 *   pair    Puzzle D: same name, different look (two of the child's drawings)
 *
 * Every answer on screen is a real run (lib/doodle/l1Puzzles.runPrepared).
 * No confidence, no closeness word, no "why that card won": the margins are
 * too small to explain (DoodleBench.tsx:21-23). A prediction is never marked.
 * Every sentence about the child's own mark is computed from the mark
 * (snapClue), never assumed.
 *
 * Screen order: question → drawing → standard choices. Verdicts and actions
 * occupy fixed strips below the board; these puzzles do not score guesses.
 *
 * The host (DoodleStudioTask, G6-8) persists each onEvidence item outside the
 * ledger and hands this task's items back as `saved` after a reload.
 */
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import type { Doodle, Stroke } from "@/lib/trainer/raster";
import { tooSmall } from "@/lib/trainer/strokes";
import {
  CHANGE_LOOK_AGAIN, L1_FIND_CHANGES, L1_FIND_OFFER, L1_FIND_TRIES, L1_FIXTURES, L1_INSPECT_OFFER, L1_LESSON_VERSION, cardLabel, cardNumber, changeWord, clueContradicts, compact, evidenceId, fixtureDoodle, hasFlatSide, hasInk, judgmentFeedback, markAt, nameWord, noteLine, pairCheck, pairFeedback, preparedCards, runIdFor, runPrepared, sameName, sameResult, signFeedback, signWord, snapClue, snapLine,
  type Clue, type ClueKind, type CompareEvidence, type DebugEvidence, type FindChange, type FindTry, type FitJudgment, type InspectEvidence, type L1Evidence, type L1Name, type L1PuzzleId, type L1Run, type NameChoice, type NamerEvidence, type PairEvidence, type SignChoice, type SignEvidence, type SignMark,
} from "@/lib/doodle/l1Puzzles";
import type { DoodleL1PuzzleProps } from "./DoodleL1PuzzleSlot";
import "./DoodleL1Puzzles.css";

type Ctx = { taskId: string; save: (e: L1Evidence) => boolean; done: () => void; say: (s: string) => void; saved: L1Evidence[]; lessonSaved: L1Evidence[]; light: (cardId: string | null) => void };

const KINDS: readonly L1PuzzleId[] = ["namer", "inspect", "compare", "debug", "pair", "sign"];
/** The host stores evidence opaque, so read it back defensively. */
const isEvidence = (x: unknown): x is L1Evidence =>
  !!x && typeof x === "object" && typeof (x as L1Evidence).id === "string" && KINDS.includes((x as L1Evidence).kind);

export function DoodleL1Puzzle({ puzzle, taskId, onDone, onMentorText, onNote, onEvidence, saved = [], lessonSaved = [] }: DoodleL1PuzzleProps) {
  // local copy so a just-saved item shows before the host echoes it back
  const [items, setItems] = useState<L1Evidence[]>(() => saved.filter(isEvidence));
  // stable across renders, so the puzzles' "finished" effects fire on a change,
  // not on every render; the slot owns the once-only rule and may withhold it
  const onDoneRef = useRef(onDone);
  onDoneRef.current = onDone;
  const done = useCallback(() => onDoneRef.current(), []);
  // the card the run on screen matched, lit in the machine bar
  const [lit, setLit] = useState<string | null>(null);
  const ctx: Ctx = {
    taskId, saved: items, done, lessonSaved: lessonSaved.filter(isEvidence), light: setLit,
    save: (e) => {
      // a refused save must not look done: nothing advances until the host keeps it
      const why = onEvidence?.(e);
      if (why) { onMentorText?.("That didn't save. Tell your teacher."); return false; }
      const next = [...items.filter((x) => x.id !== e.id), e];
      setItems(next);
      onNote?.(next.map(noteLine));
      return true;
    },
    say: (s) => onMentorText?.(s),
  };
  const body = puzzle === "namer" ? <Namer {...ctx} /> : puzzle === "inspect" ? <Inspect {...ctx} /> : puzzle === "compare" ? <Find {...ctx} /> : puzzle === "debug" ? <Debug {...ctx} /> : puzzle === "sign" ? <Sign {...ctx} /> : <Pair {...ctx} />;
  return <div className="l1p" data-testid={`l1-puzzle-${puzzle}`}><MachineBar lit={lit} />{body}</div>;
}

/** Studio is the machine: the picture AI and its six named cards are always
 *  on show, and the card a run matched lights up. Learn never shows this bar. */
function MachineBar({ lit }: { lit: string | null }) {
  return <div className="l1p-machine" data-testid="l1p-machine" aria-label="The picture AI and its six named cards">
    <span className="l1p-machine-label"><span aria-hidden>🤖</span> The picture AI's cards</span>
    <ol className="l1p-machine-cards">{preparedCards().map((card, i) => <li key={card.id} className={card.id === lit ? "is-lit" : ""} data-testid={`machine-card-${i + 1}`} aria-current={card.id === lit ? "true" : undefined}>
      <svg viewBox="0 0 100 100" role="img" aria-label={cardLabel(card.id) ?? `Card ${i + 1}`}>
        <rect x="3" y="3" width="94" height="94" rx="12" className="l1p-paper" />
        {card.doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")} className="l1p-ink" />)}
      </svg>
      <span>{i + 1} · {nameWord(card.classId)}</span>
    </li>)}</ol>
  </div>;
}
/** Light the matched card while this run is on screen; unlight when it goes. */
function useLit(light: Ctx["light"], run: L1Run | null | undefined) {
  const id = run?.matchedCardId ?? null;
  useEffect(() => { light(id); return () => light(null); }, [light, id]);
}

/* ── shared pieces ─────────────────────────────────────────────────────── */
const now = () => Date.now();
const base = (taskId: string, id: string) => ({ id, at: now(), taskId, lessonVersion: L1_LESSON_VERSION });

/** The step's one question, with where the child is in it: "Part 2 of 4" in
 *  words (a Grade 1 reader and the teacher both read it) and the same as dots. */
function Title({ children, step, of }: { children: ReactNode; step?: number; of?: number }) {
  return <div className="l1p-title">{step && of ? <div className="l1p-progress" data-testid="l1p-progress">
    <span className="l1p-progress-word">Part {step} of {of}</span>
    <span className="l1p-progress-dots" aria-hidden="true">{Array.from({ length: of }, (_, i) => <i key={i} className={i + 1 < step ? "is-done" : i + 1 === step ? "is-now" : ""} />)}</span>
  </div> : null}<h3>{children}</h3></div>;
}
/** Tones are meanings, the same on every board: `go` = Next (LabConcepts'
 *  own Next look), `run` = the engine runs now (purple ▶, Studio only),
 *  `save` = keep this result (green), `soft` = a quiet second choice. */
function Pick({ label, on, onClick, tone, disabled, testId }: { label: string; on?: boolean; onClick: () => void; tone?: "go" | "run" | "save" | "soft"; disabled?: boolean; testId?: string }) {
  return <button type="button" className={`l1p-pick${on ? " is-on" : ""}${tone ? ` is-${tone}` : ""}`} aria-pressed={on} disabled={disabled} onClick={onClick} data-testid={testId}>{label}</button>;
}
function Row({ children }: { children: ReactNode }) { return <div className="l1p-row">{children}</div>; }
function FooterAction({ children }: { children: ReactNode }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => { setTarget(document.getElementById("l1-puzzle-action-target")); }, []);
  return target ? createPortal(<div className="l1p-action-row">{children}</div>, target) : null;
}

/** A drawing as vector strokes, optionally tappable to place a clue mark. */
function Pic({ doodle, size = "lg", mark, pin, onTap, caption, label }: { doodle: Doodle | null; size?: "lg" | "md" | "sm"; mark?: Clue | null; pin?: { x: number; y: number } | null; onTap?: (x: number, y: number) => void; caption?: ReactNode; label: string }) {
  const tap = (ev: React.PointerEvent<SVGSVGElement>) => {
    if (!onTap) return;
    const r = ev.currentTarget.getBoundingClientRect();
    onTap(Math.min(1, Math.max(0, (ev.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (ev.clientY - r.top) / r.height)));
  };
  return <figure className={`l1p-pic is-${size}${onTap ? " is-tappable" : ""}`}>
    <svg viewBox="0 0 100 100" role="img" aria-label={label} onPointerDown={tap}>
      <rect x="1" y="1" width="98" height="98" rx="9" className="l1p-paper" />
      {(doodle ?? []).map((s, i) => <polyline key={i} points={s.map(([x, y]) => `${x * 100},${y * 100}`).join(" ")} className="l1p-ink" />)}
      {mark && <g className={`l1p-mark is-${mark.kind}`}><circle cx={mark.x * 100} cy={mark.y * 100} r="9" /><text x={mark.x * 100} y={mark.y * 100 + 4}>{mark.kind === "corner" ? "📐" : mark.kind === "flat" ? "📏" : "◯"}</text></g>}
      {/* a plain pin: where the child pointed, with no claim about what is there */}
      {pin && <g className="l1p-mark is-pin"><circle cx={pin.x * 100} cy={pin.y * 100} r="7" /></g>}
    </svg>
    {caption && <figcaption>{caption}</figcaption>}
  </figure>;
}
const cardDoodle = (cardId: string) => preparedCards().find((c) => c.id === cardId)?.doodle ?? null;
/** The actual matched card, by number and name. Never a score. */
function Matched({ run, label, size = "md" }: { run: L1Run; label?: string; size?: "md" | "sm" }) {
  return <div className="l1p-match">
    <Pic doodle={cardDoodle(run.matchedCardId)} size={size} label={`${cardLabel(run.matchedCardId)}, the prepared card it matched`} caption={<>Matched card {cardNumber(run.matchedCardId)}</>} />
    <p className="l1p-said">{label ?? "The picture AI says"} <strong>{nameWord(run.returned)}</strong></p>
  </div>;
}
const FITS: [FitJudgment, string][] = [["fits", "👍 Fits"], ["doesnt-fit", "👎 Doesn't fit"], ["unsure", "🤷 Not sure"]];
const fitWord = (j: FitJudgment) => FITS.find(([k]) => k === j)![1];

/** A drawing beside the card it matched, in one row, so two of them fit side by side. */
function Duo({ doodle, run, label, caption, size = "sm" }: { doodle: Doodle | null; run: L1Run; label: string; caption: ReactNode; size?: "sm" | "md" }) {
  return <div className="l1p-duo-wrap">
    <div className="l1p-duo">
      <Pic doodle={doodle} size={size} label={label} caption={caption} />
      <span className="l1p-arrow" aria-hidden>→</span>
      <Pic doodle={cardDoodle(run.matchedCardId)} size={size} label={`${cardLabel(run.matchedCardId)}, the prepared card it matched`} caption={<>Card {cardNumber(run.matchedCardId)}</>} />
    </div>
    <p className="l1p-said">The picture AI says <strong>{nameWord(run.returned)}</strong></p>
  </div>;
}

/** Puzzle B's record, three panels a child can tell apart: what I guessed (not
 *  marked), what the AI actually matched, and my own check. */
function Strip({ doodle, mark, guess, run, check }: { doodle: Doodle | null; mark?: Clue | null; guess: NameChoice; run: L1Run; check: ReactNode }) {
  return <div className="l1p-strip">
    <section className="l1p-panel"><h4>🤔 Your guess</h4><Pic doodle={doodle} mark={mark} size="sm" label="The drawing you chose" /><p className="l1p-big">{nameWord(guess)}</p><p className="l1p-small">A guess. It is not marked.</p></section>
    <section className="l1p-panel is-ai"><h4>🤖 The picture AI</h4><Pic doodle={cardDoodle(run.matchedCardId)} size="sm" label={`${cardLabel(run.matchedCardId)}, the prepared card it matched`} caption={<>Card {cardNumber(run.matchedCardId)}</>} /><p className="l1p-said">says <strong>{nameWord(run.returned)}</strong></p></section>
    <section className="l1p-panel is-check"><h4>🧐 Your check</h4>{check}</section>
  </div>;
}
type FeedbackLine = { ok: boolean; neutral?: boolean; text: string };
/** A verdict lives in the same fixed strip as LabConcepts feedback. */
function Feedback({ f }: { f: FeedbackLine | null }) {
  const [target, setTarget] = useState<HTMLElement | null>(null);
  useEffect(() => { setTarget(document.getElementById("l1-puzzle-feedback-target")); }, []);
  if (!f || !target) return null;
  // neutral: a prompt to look, with no ✓, for a drawing whose fit nothing here can know
  const tone = f.neutral ? "is-neutral" : f.ok ? "is-ok" : "is-look";
  return createPortal(<p className={`l1p-feedback ${tone}`} role="status">{f.neutral ? "👉 " : f.ok ? "✓ " : "👀 "}{f.text}</p>, target);
}

/* ── clue marks: choose a kind, tap the drawing, the mark snaps to the line ── */
export type Mark = { clue: Clue; onFeature: boolean; snapped: boolean };
/** A mark is accepted when it is on the clue the child named, or on the
 *  second try (the page has said what is really there; the child may keep it). */
function useClue(doodle: Doodle | null, initial: Clue | null = null) {
  const [kind, setKindRaw] = useState<ClueKind | null>(initial?.kind ?? null);
  const [mark, setMark] = useState<Mark | null>(initial ? { clue: initial, onFeature: true, snapped: false } : null);
  const [line, setLine] = useState<FeedbackLine | null>(null);
  const [misses, setMisses] = useState(0);
  const setKind = (k: ClueKind | null) => { setKindRaw(k); setMark(null); setLine(null); setMisses(0); };
  const tap = (x: number, y: number) => {
    if (!kind || !doodle) return;
    const r = snapClue(doodle, kind, x, y);
    setLine({ ok: r.ok && r.onFeature, text: snapLine(kind, r) });
    if (!r.ok) return;
    if (!r.onFeature) setMisses((n) => n + 1);
    setMark({ clue: r.clue, onFeature: r.onFeature, snapped: Math.hypot(r.clue.x - x, r.clue.y - y) > 0.02 });
  };
  const ready = !!mark && (mark.onFeature || misses >= 2);
  const prompt = kind ? (mark ? (ready ? "Your clue is marked. Tap again to move it." : "Tap again to move your mark.") : `Tap the line where you see ${kind === "edge" ? "a round edge" : kind === "flat" ? "a flat side" : "a corner"}.`) : "Choose a clue first.";
  return { kind, setKind, mark, line, ready, tap: kind ? tap : undefined, prompt };
}
type ClueState = ReturnType<typeof useClue>;

/** The two clue kinds. A picture becomes tappable once one is chosen. */
function ClueChips({ kind, choose, allowNone, flat }: { kind: ClueKind | null; choose: (k: ClueKind | null) => void; allowNone?: () => void; flat?: boolean }) {
  return <Row>
    <Pick label="◯ Round edge" on={kind === "edge"} onClick={() => choose("edge")} testId="clue-edge" />
    <Pick label="📐 Corner" on={kind === "corner"} onClick={() => choose("corner")} testId="clue-corner" />
    {flat && <Pick label="📏 Flat side" on={kind === "flat"} onClick={() => choose("flat")} testId="clue-flat" />}
    {allowNone && <Pick label="I can't find one" tone="soft" onClick={allowNone} testId="clue-none" />}
  </Row>;
}
/** See the drawing first, then choose the clue to mark on that drawing. */
function ClueMarker({ doodle, c, allowNone, label, size = "lg", flat }: { doodle: Doodle | null; c: ClueState; allowNone?: () => void; label: string; size?: "lg" | "md"; flat?: boolean }) {
  return <>
    <Pic doodle={doodle} mark={c.mark?.clue} size={size} label={label} onTap={c.tap} caption={c.prompt} />
    <ClueChips kind={c.kind} choose={c.setKind} allowNone={allowNone} flat={flat} />
    <Feedback f={c.line} />
  </>;
}

/** A row of drawings to choose from: big tap targets, the chosen one ringed. */
function Choices({ refs, chosen, choose, captions, disabled }: { refs: readonly string[]; chosen: string | null; choose: (ref: string) => void; captions?: (ref: string) => ReactNode; disabled?: (ref: string) => boolean }) {
  return <div className="l1p-choices" role="radiogroup">
    {refs.map((ref, i) => <button key={ref} type="button" role="radio" aria-checked={chosen === ref} disabled={disabled?.(ref)} className={`l1p-choice${chosen === ref ? " is-on" : ""}`} onClick={() => choose(ref)} data-testid={`choose-${i + 1}`}>
      <Pic doodle={fixtureDoodle(ref)} size="md" label={`Drawing ${i + 1}`} caption={captions?.(ref) ?? <>Drawing {i + 1}</>} />
    </button>)}
  </div>;
}
const NAMES: [NameChoice, string][] = [["circle", "⭕ Circle"], ["triangle", "🔺 Triangle"], ["unsure", "🤷 Not sure"]];

/* ── A · be the human namer ─────────────────────────────────────────────── */
/* "You and the picture AI": for each drawing the child names it and marks a
   clue (a person uses a rule), then runs the picture AI on the SAME drawing
   (it copies the name of the most alike card). The two answers sit in one
   row. On the circle and the triangle the row says Same or Different by
   itself; only on her drawing does the child answer it. */
const SAME_DIFF: ["same" | "different", string][] = [["same", "Same name"], ["different", "Different names"]];
function Namer({ taskId, save, done, saved, light }: Ctx) {
  const pics = L1_FIXTURES.namer;
  const doneItems = saved.filter((e): e is NamerEvidence => e.kind === "namer");
  const idx = pics.findIndex((p) => !doneItems.some((e) => e.pictureId === p));
  useEffect(() => { if (idx < 0) done(); }, [idx, done]);
  if (idx < 0) return <><Title>You and the picture AI</Title><div className="l1p-grid">{pics.map((p) => {
    const e = doneItems.find((x) => x.pictureId === p)!;
    const hers = p === L1_FIXTURES.herDrawing;
    // an older record has no run: it shows the child's name only
    return <div key={p} className="l1p-col"><Pic doodle={fixtureDoodle(p)} size="sm" mark={e.clue} label={hers ? "Her drawing, which you named" : "A drawing you named"} caption={<>{hers ? "Her drawing" : "The drawing"}</>} />
      <p className="l1p-said">You: <strong>{nameWord(e.name)}</strong></p>
      {e.run && <p className="l1p-said">AI: <strong>{nameWord(e.run.returned)}</strong></p>}
    </div>;
  })}</div><Feedback f={{ ok: true, neutral: true, text: "You used a clue. The picture AI copied the name of the most alike card." }} /></>;
  // one component per picture, so nothing from the last drawing carries over
  return <NamerOne key={pics[idx]} pic={pics[idx]} n={idx + 1} of={pics.length} taskId={taskId} save={save} light={light} />;
}
type NamerDraft = Omit<NamerEvidence, "run" | "observed">;
function NamerOne({ pic, n, of, taskId, save, light }: { pic: string; n: number; of: number; taskId: string; save: Ctx["save"]; light: Ctx["light"] }) {
  const doodle = fixtureDoodle(pic);
  const hers = pic === L1_FIXTURES.herDrawing;
  const id = evidenceId(taskId, "namer", pic.split("/")[1]);
  const [name, setName] = useState<NameChoice | null>(null);
  const [stage, setStage] = useState<"name" | "clue" | "ask" | "run" | "result">("name");
  const [revisions, setRevisions] = useState(0);
  const [revisedFrom, setRevisedFrom] = useState<NameChoice | null>(null);
  // the child's own answer is fixed before the picture AI runs
  const [draft, setDraft] = useState<NamerDraft | null>(null);
  const [run, setRun] = useState<L1Run | null>(null);
  const [said, setSaid] = useState<"same" | "different" | null>(null);
  const [firstSaid, setFirstSaid] = useState<"same" | "different" | null>(null);
  useLit(light, run);
  const c = useClue(doodle);
  const finish = (nm: NameChoice, contradiction: boolean, none = false) => {
    const clue = none ? null : c.mark?.clue ?? null;
    setDraft({ ...base(taskId, id), kind: "namer", pictureId: pic, name: nm, clue, snapped: !!c.mark?.snapped && !none, onFeature: !!c.mark?.onFeature && !none, contradiction, revisions, revisedFrom });
    setStage("run");
  };
  const label = hers ? "Her drawing" : "A drawing to name";
  const yourName = (d: NamerDraft) => <>{nameWord(d.name)}{d.clue ? <span className="l1p-small"> ({d.clue.kind === "corner" ? "corner" : d.clue.kind === "flat" ? "flat side" : "round edge"})</span> : null}</>;
  if (stage === "run" && draft) return <>
    <Title step={n} of={of}>Now run the picture AI on {hers ? "her drawing" : "this drawing"}</Title>
    <Pic doodle={doodle} mark={draft.clue} label={`${label} with your clue`} caption={<>You said <strong>{yourName(draft)}</strong></>} />
    <Feedback f={{ ok: true, neutral: true, text: "It looks for the most alike card and copies its name." }} />
    <FooterAction><Pick tone="run" label="▶ Run the picture AI" onClick={() => { const at = now(); const r = runPrepared({ ref: pic }, runIdFor(id, 1, at), at); if (!r) return; setRun(r); setStage("result"); }} testId="namer-run" /></FooterAction>
  </>;
  if (stage === "result" && draft && run) {
    const actual = sameName(draft.name, run);
    const keep = () => save({ ...draft, at: now(), run, ...(hers ? { observed: firstSaid ?? said! } : {}) });
    const row = <div className="l1p-vs" data-testid="namer-row">
      <section className="l1p-panel"><h4>🧒 You</h4><Pic doodle={doodle} mark={draft.clue} size="sm" label={`${label} with your clue`} /><p className="l1p-big">{yourName(draft)}</p></section>
      <section className="l1p-panel is-ai"><h4>🤖 The picture AI</h4><Pic doodle={cardDoodle(run.matchedCardId)} size="sm" label={`${cardLabel(run.matchedCardId)}, the card it matched`} caption={<>Card {cardNumber(run.matchedCardId)}</>} /><p className="l1p-big">{nameWord(run.returned)}</p></section>
    </div>;
    if (!hers) return <>
      <Title step={n} of={of}>You and the picture AI</Title>
      {row}
      <p className={`l1p-verdict is-${actual}`} data-testid="namer-same">{actual === "same" ? "Same name" : "Different names"}</p>
      <Feedback f={{ ok: true, neutral: true, text: `It matched card ${cardNumber(run.matchedCardId)}, a ${nameWord(run.returned)} card, so it says ${nameWord(run.returned)}.` }} />
      <FooterAction><Pick tone="save" label="Save →" onClick={keep} testId="namer-save" /></FooterAction>
    </>;
    const f: FeedbackLine | null = !said ? null : said === actual ? { ok: true, text: actual === "same" ? `Yes. You both said ${nameWord(run.returned)}.` : `Yes. You said ${nameWord(draft.name)}. It copied ${nameWord(run.returned)} from card ${cardNumber(run.matchedCardId)}.` } : { ok: false, text: `Look at both names again: ${nameWord(draft.name)} and ${nameWord(run.returned)}.` };
    return <>
      <Title step={n} of={of}>Did you and the picture AI say the same name?</Title>
      {row}
      <Row>{SAME_DIFF.map(([k, l]) => <Pick key={k} label={l} on={said === k} onClick={() => { setSaid(k); setFirstSaid((x) => x ?? k); }} testId={`namer-said-${k}`} />)}</Row>
      <Feedback f={f} />
      <FooterAction><Pick tone="save" label="Save →" disabled={said !== actual} onClick={keep} testId="namer-save" /></FooterAction>
    </>;
  }
  if (stage === "name") return <>
    <Title step={n} of={of}>{hers ? "This is her drawing. What would you call it?" : "What would you name this drawing?"}</Title>
    <Pic doodle={doodle} label={label} />
    <Row>{NAMES.map(([k, l]) => <Pick key={k} label={l} on={name === k} onClick={() => setName(k)} testId={`name-${k}`} />)}</Row>
    <Feedback f={null} />
    <FooterAction><Pick tone="go" label="Use this name →" disabled={!name} onClick={() => setStage("clue")} testId="namer-submit" /></FooterAction>
  </>;
  if (stage === "clue" && name) return <>
    <Title step={n} of={of}>{name === "unsure" ? "What makes it hard? Mark a clue." : `Why ${nameWord(name)}? Mark your clue.`}</Title>
    {/* a flat-side clue is offered where the drawing really has one (her drawing's long sides) */}
    <ClueMarker doodle={doodle} c={c} label={`${label}: tap to mark your clue`} allowNone={name === "unsure" ? () => finish(name, false, true) : undefined} flat={hers && !!doodle && hasFlatSide(doodle)} />
    <FooterAction><Pick tone="go" label="Next →" disabled={!c.ready} onClick={() => clueContradicts(name, c.mark?.clue ?? null) ? setStage("ask") : finish(name, false)} testId="namer-next" /></FooterAction>
  </>;
  if (stage === "ask" && name && c.mark) return <>
    <Title step={n} of={of}>Does your clue fit your name?</Title>
    <Pic doodle={doodle} mark={c.mark.clue} size="lg" label={`${label} with your clue`} />
    {/* the two answers are choices, so they sit under the drawing like every other board */}
    <Row>
      <Pick label="Keep my name" onClick={() => finish(name, true)} testId="namer-keep" />
      <Pick label="Change my name" onClick={() => { setRevisedFrom(name); setRevisions((r) => r + 1); setName(null); c.setKind(null); setStage("name"); }} testId="namer-change" />
    </Row>
    <Feedback f={{ ok: false, text: `You marked a ${c.mark.clue.kind === "corner" ? "corner" : c.mark.clue.kind === "flat" ? "flat side" : "round edge"} and said ${nameWord(name)}.` }} />
  </>;
  return null;
}

/* ── B · inspect one guess ─────────────────────────────────────────────── */
function Inspect({ taskId, save, done, say, saved, light }: Ctx) {
  const id = evidenceId(taskId, "inspect");
  const prev = saved.find((e): e is InspectEvidence => e.id === id);
  const [ref, setRef] = useState<string | null>(null);
  const [chosen, setChosen] = useState<string | null>(null);
  const [predictionDraft, setPredictionDraft] = useState<NameChoice | null>(null);
  const [predicted, setPredicted] = useState<NameChoice | null>(null);
  const [run, setRun] = useState<L1Run | null>(null);
  const [judgment, setJudgment] = useState<FitJudgment | null>(null);
  const [revisedFrom, setRevisedFrom] = useState<FitJudgment | null>(null);
  useEffect(() => { if (prev) done(); }, [prev, done]);
  useLit(light, prev?.run ?? run);
  if (prev) return <><Title>You checked the picture AI's guess</Title>
    <Strip doodle={fixtureDoodle(prev.run.inputId)} mark={prev.clue} guess={prev.predictedName} run={prev.run}
      check={<p className="l1p-big">{fitWord(prev.judgment)}</p>} />
    <Feedback f={judgmentFeedback(prev.run.inputId, prev.run, prev.judgment)} /></>;
  if (!ref) return <><Title step={1} of={4}>Choose a new guest drawing</Title>
    <Choices refs={L1_INSPECT_OFFER} chosen={chosen} choose={setChosen} />
    <Feedback f={null} />
    <FooterAction><Pick tone="go" label="Check this one →" disabled={!chosen} onClick={() => setRef(chosen)} testId="inspect-choose" /></FooterAction></>;
  if (!predicted) return <><Title step={2} of={4}>What will the picture AI call it?</Title>
    <Pic doodle={fixtureDoodle(ref)} label="The drawing you chose" />
    <Row>{NAMES.map(([k, l]) => <Pick key={k} label={l} on={predictionDraft === k} onClick={() => setPredictionDraft(k)} testId={`predict-${k}`} />)}</Row>
    <Feedback f={{ ok: true, neutral: true, text: "This is a guess. There is no wrong guess." }} />
    <FooterAction><Pick tone="go" label="Keep my prediction →" disabled={!predictionDraft} onClick={() => setPredicted(predictionDraft)} testId="predict-submit" /></FooterAction></>;
  if (!run) return <><Title step={3} of={4}>Run the picture AI</Title>
    <Pic doodle={fixtureDoodle(ref)} label="The drawing you chose" caption={<>Your guess: <strong>{nameWord(predicted)}</strong></>} />
    <Feedback f={{ ok: true, neutral: true, text: "It will look for the most alike card." }} />
    <FooterAction><Pick tone="run" label="▶ Run the picture AI" onClick={() => { const at = now(); const r = runPrepared({ ref }, runIdFor(id, 1, at), at); setRun(r); if (r) say("It found the card most like it. You check the name."); }} testId="run" /></FooterAction></>;
  {
    const f = judgment ? judgmentFeedback(ref, run, judgment) : null;
    const keep = () => save({ ...base(taskId, id), kind: "inspect", offeredIds: [...L1_INSPECT_OFFER], predictedName: predicted, run, judgment: judgment!, clue: null, revisedFrom });
    return <><Title step={4} of={4}>Does the name fit this drawing?</Title>
      <p className="l1p-note">You guessed {nameWord(predicted)}. Look at the card it really matched.</p>
      <Duo doodle={fixtureDoodle(ref)} run={run} size="md" label="The drawing you chose" caption="The drawing" />
      <Row>{FITS.map(([k, l]) => <Pick key={k} label={l} on={judgment === k} onClick={() => setJudgment(k)} testId={`fit-${k}`} />)}</Row>
      <Feedback f={f} />
      {judgment && (f!.ok ? <FooterAction><Pick tone="save" label="Save my check" onClick={keep} testId="inspect-save" /></FooterAction>
        : <FooterAction><Pick label="Change my answer" onClick={() => { setRevisedFrom(judgment); setJudgment(null); }} testId="inspect-change" /><Pick tone="soft" label="Keep my answer" onClick={keep} testId="inspect-keep" /></FooterAction>)}</>;
  }
}

/* ── C · one change, new name (N7) ─────────────────────────────────────── */
/* Two triangles; one has its corners rounded off. The child predicts same or
   different, runs both (either order), says what the AI really did, then
   finds the one change. Both names are real runs; nothing is scripted. */
type Same = "same" | "different" | "unsure";
const SAMES: [Same, string][] = [["same", "Same name"], ["different", "Different names"], ["unsure", "🤷 Not sure"]];
const findCaption = (ref: string) => ref === L1_FIXTURES.findTriangle ? "Pointy corners" : "Round corners";
function Find({ taskId, save, done, say, saved, light }: Ctx) {
  const id = evidenceId(taskId, "compare");
  const prev = saved.find((e): e is CompareEvidence => e.id === id && Array.isArray((e as CompareEvidence).tries));
  const [prediction, setPrediction] = useState<Same | null>(null);
  const [predictionDraft, setPredictionDraft] = useState<Same | null>(null);
  const [tries, setTries] = useState<FindTry[]>([]);
  const [chosen, setChosen] = useState<string | null>(null);
  const [comparison, setComparison] = useState<Same | null>(null);
  // the teacher sees the child's FIRST reading of the two names, not the corrected one
  const [firstComparison, setFirstComparison] = useState<Same | null>(null);
  const [compared, setCompared] = useState(false);
  const [changedTries, setChangedTries] = useState<FindChange[]>([]);
  useEffect(() => { if (prev) done(); }, [prev, done]);
  useLit(light, (prev?.tries ?? tries)[(prev?.tries ?? tries).length - 1]?.run);
  const runOf = (ref: string) => tries.find((t) => t.inputId === ref)?.run ?? null;
  // both drawings side by side; a drawing that has run shows its matched card under it
  const both = (list: readonly string[], runs: (ref: string) => L1Run | null) => <div className="l1p-pair">{list.map((ref) => {
    const r = runs(ref);
    return <div key={ref} className="l1p-col">{r ? <Duo doodle={fixtureDoodle(ref)} run={r} label={findCaption(ref)} caption={findCaption(ref)} /> : <Pic doodle={fixtureDoodle(ref)} size="md" label={findCaption(ref)} caption={findCaption(ref)} />}</div>;
  })}</div>;
  if (prev) {
    const savedRuns = (ref: string) => prev.tries.find((t) => t.inputId === ref)?.run ?? null;
    // the two drawings keep one place on every screen: the offer's order, not the run order
    const order = [...L1_FIND_OFFER.filter((r) => savedRuns(r)), ...prev.tries.map((t) => t.inputId).filter((r) => !(L1_FIND_OFFER as readonly string[]).includes(r))];
    return <><Title>{prev.changed ? "One change, new name" : "You compared two results"}</Title>
      {both(order, savedRuns)}
      <Feedback f={{ ok: true, neutral: true, text: prev.changed ? "Rounding the corners changed the most alike card, so the name changed." : "Each name came from the card it matched." }} /></>;
  }
  if (!prediction) return <><Title step={1} of={4}>Two triangles. Will the picture AI give them the same name?</Title>
    {both(L1_FIND_OFFER, () => null)}
    <Row>{SAMES.map(([k, l]) => <Pick key={k} label={l} on={predictionDraft === k} onClick={() => setPredictionDraft(k)} testId={`predict-${k}`} />)}</Row>
    <Feedback f={{ ok: true, neutral: true, text: "This is a guess. There is no wrong guess." }} />
    <FooterAction><Pick tone="go" label="Keep my guess →" disabled={!predictionDraft} onClick={() => setPrediction(predictionDraft)} testId="compare-predict" /></FooterAction></>;
  if (tries.length < L1_FIND_TRIES) {
    const left = L1_FIND_OFFER.filter((r) => !runOf(r));
    const pick = chosen && left.includes(chosen as (typeof L1_FIND_OFFER)[number]) ? chosen : null;
    const last = tries[tries.length - 1];
    return <><Title step={2} of={4}>{tries.length ? "Now run the other triangle" : "Tap a triangle. Run the picture AI."}</Title>
      <div className="l1p-choices" role="radiogroup">{L1_FIND_OFFER.map((ref, i) => {
        const r = runOf(ref);
        return r ? <div key={ref} className="l1p-col"><Duo doodle={fixtureDoodle(ref)} run={r} label={findCaption(ref)} caption={findCaption(ref)} /></div>
          : <button key={ref} type="button" role="radio" aria-checked={pick === ref} className={`l1p-choice${pick === ref ? " is-on" : ""}`} onClick={() => setChosen(ref)} data-testid={`choose-${i + 1}`}><Pic doodle={fixtureDoodle(ref)} size="md" label={findCaption(ref)} caption={findCaption(ref)} /></button>;
      })}</div>
      <Feedback f={last ? { ok: true, neutral: true, text: `${findCaption(last.inputId)}: it matched card ${cardNumber(last.run.matchedCardId)}, so it says ${nameWord(last.run.returned)}.` } : null} />
      <FooterAction><Pick tone="run" label="▶ Run the picture AI" disabled={!pick} onClick={() => { const at = now(); const r = runPrepared({ ref: pick! }, runIdFor(id, tries.length + 1, at), at); if (!r) return; setTries([...tries, { inputId: pick!, run: r }]); setChosen(null); say(`It says ${nameWord(r.returned)}. Look at the card it matched.`); }} testId="find-run" /></FooterAction></>;
  }
  const actual: Same = tries[0].run.returned === tries[1].run.returned ? "same" : "different";
  const facts = `It said ${nameWord(tries[0].run.returned)} and ${nameWord(tries[1].run.returned)}.`;
  if (!compared) {
    const f: FeedbackLine | null = !comparison ? null : comparison === actual ? { ok: true, text: `Yes. ${facts} ${actual === "same" ? "The same name." : "Two different names."}` } : { ok: false, text: `Look at both names again. ${facts}` };
    return <><Title step={3} of={4}>Did the picture AI give them the same name?</Title>
      {both(L1_FIND_OFFER, runOf)}
      <Row>{SAMES.map(([k, l]) => <Pick key={k} label={l} on={comparison === k} onClick={() => { setComparison(k); setFirstComparison((x) => x ?? k); }} testId={`compare-${k}`} />)}</Row>
      <Feedback f={f} />
      <FooterAction><Pick tone="go" label="Next →" disabled={comparison !== actual} onClick={() => setCompared(true)} testId="compare-next" /></FooterAction></>;
  }
  const latest = changedTries[changedTries.length - 1] ?? null;
  const changeLine: FeedbackLine | null = !latest ? null : latest === "corners" ? { ok: true, text: "Yes. One has pointy corners, one has round corners. That one change gave a new name." }
    : latest === "sides" ? { ok: false, text: CHANGE_LOOK_AGAIN } : { ok: false, text: "Both lines are the same color. Look at the corners: one is pointy, one is round." };
  // the fact is on screen, so the child may move on after looking twice
  const ready = latest === "corners" || changedTries.length >= 2;
  return <><Title step={4} of={4}>What changed between the two triangles?</Title>
    {both(L1_FIND_OFFER, () => null)}
    <Row>{L1_FIND_CHANGES.map((k) => <Pick key={k} label={changeWord(k)} on={latest === k} onClick={() => setChangedTries((c) => [...c, k])} testId={`changed-${k}`} />)}</Row>
    <Feedback f={changeLine} />
    <FooterAction><Pick tone="save" label="Save what I found" disabled={!ready} onClick={() => save({ ...base(taskId, id), kind: "compare", offeredIds: [...L1_FIND_OFFER], tries, prediction: prediction!, comparison: firstComparison ?? comparison!, changed: changedTries[0], changedTries })} testId="compare-save" /></FooterAction></>;
}

/* ── Debug · fix the checker ───────────────────────────────────────────── */
function Debug({ taskId, save, done, say, saved, light }: Ctx) {
  const ref = L1_FIXTURES.debugCircle;
  const doodle = fixtureDoodle(ref);
  const id = evidenceId(taskId, "debug");
  const prev = saved.find((e): e is DebugEvidence => e.id === id);
  // the run on Sam's sheet is a REAL run, made when the sheet is shown
  const first = useMemo(() => { const at = now(); return runPrepared({ ref }, runIdFor(id, 1, at), at); }, [id, ref]);
  const c = useClue(doodle);
  const [tick, setTick] = useState<FitJudgment | null>(null);
  const [stage, setStage] = useState<"clue" | "tick" | "rerun">("clue");
  useEffect(() => { if (prev) done(); }, [prev, done]);
  useLit(light, prev?.rerun ?? first);
  if (!first) return <p className="l1p-note">The picture AI did not answer. Ask your teacher.</p>;
  // the child marks the clue on the checker's own sheet: one drawing on screen, not two
  const marking = stage === "clue" && !prev;
  const sheet = (run: L1Run, tickNow: FitJudgment | "seeded") => <div className="l1p-sheet">
    <p className="l1p-sheet-head">📋 The checker's sheet</p>
    <div className="l1p-pair"><Pic doodle={doodle} size="md" mark={prev?.clue ?? c.mark?.clue} label="The drawing the checker checked" onTap={marking ? c.tap : undefined} caption={marking ? c.prompt : undefined} /><Matched run={run} /></div>
    <p className={`l1p-tick${tickNow === "seeded" ? " is-seeded" : ""}`}>{tickNow === "seeded" ? <>The checker ticked: <strong>👎 Doesn't fit</strong> “It is not a perfect circle.”</> : <>Your fix: <strong>{fitWord(tickNow)}</strong></>}</p>
  </div>;
  if (prev) return <><Title>You fixed the check</Title>{sheet(prev.rerun, prev.correctedTick)}<Feedback f={prev.sameResult ? { ok: true, neutral: true, text: "Same drawing, same answer. You changed the person's check. The AI did not change." } : { ok: false, text: "The rerun gave a different result. Tell your teacher." }} /></>;
  if (stage === "clue") return <><Title step={1} of={3}>The checker made a mistake. Find a clue.</Title>
    {sheet(first, "seeded")}
    <ClueChips kind={c.kind} choose={c.setKind} />
    <Feedback f={c.line} />
    <FooterAction><Pick tone="go" label="Next →" disabled={!c.ready} onClick={() => setStage("tick")} testId="debug-next" /></FooterAction></>;
  if (stage === "tick") {
    // Sam's error kept on purpose gets a look-again naming the clue; the child may still keep it
    const f: FeedbackLine | null = !tick ? null : tick === "doesnt-fit" ? { ok: false, text: "That is what the checker said. Look at your clue: round edge, no corners." } : tick === "fits" ? { ok: true, text: "Yes. Round edge, no corners. The name fits." } : { ok: false, text: "Look again. Can you find a corner?" };
    return <><Title step={2} of={3}>Fix the tick: does {nameWord(first.returned)} fit?</Title>
      {sheet(first, "seeded")}
      <Row>{FITS.map(([k, l]) => <Pick key={k} label={l} on={tick === k} onClick={() => setTick(k)} testId={`tick-${k}`} />)}</Row>
      <Feedback f={f} />
      <FooterAction><Pick tone="go" label={tick && tick !== "fits" ? "Keep my answer →" : "Next →"} disabled={!tick} onClick={() => setStage("rerun")} testId="debug-tick-next" /></FooterAction></>;
  }
  return <><Title step={3} of={3}>Run the same drawing again</Title>{sheet(first, tick!)}
    <Feedback f={null} />
    <FooterAction><Pick tone="run" label="▶ Run it again" onClick={() => { const at = now(); const again = runPrepared({ ref }, runIdFor(id, 2, at), at); if (!again) return; if (save({ ...base(taskId, id), kind: "debug", fixtureId: ref, seededTick: "doesnt-fit", correctedTick: tick!, clue: c.mark?.clue ?? null, onFeature: !!c.mark?.onFeature, run: first, rerun: again, sameResult: sameResult(first, again) })) say("Same drawing, same answer. People check the name."); }} testId="rerun" /></FooterAction></>;
}

/* ── D · same name, different look ─────────────────────────────────────── */
/* Minimum size is the app's own rule (strokes.tooSmall, MIN_INK_BOX): a tiny
   drawing loses its shape on the app pen (a tiny triangle reads Circle). The
   words are this lesson's: the child knows "Concy's AI", not "the learner". */
const BIGGER = "Draw it bigger, so the picture AI can see its shape.";
function Pair({ taskId, save, done, say, saved, light }: Ctx) {
  const id = evidenceId(taskId, "pair");
  const prev = saved.find((e): e is PairEvidence => e.id === id);
  const [intent, setIntent] = useState<L1Name | null>(null);
  const [first, setFirst] = useState<Stroke[]>([]);
  const [second, setSecond] = useState<Stroke[]>([]);
  const [stage, setStage] = useState<"intent" | "draw1" | "clue" | "draw2" | "predict" | "judge1" | "judge2">("intent");
  const c = useClue(stage === "clue" ? first : null);
  const [problem, setProblem] = useState<string | null>(null);
  const [prediction, setPrediction] = useState<"same" | "different" | null>(null);
  const [runs, setRuns] = useState<[L1Run, L1Run] | null>(null);
  const [judgments, setJudgments] = useState<(FitJudgment | null)[]>([null, null]);
  const [geo, setGeo] = useState<{ moved: number; sizeRatio: number } | null>(null);
  const [revisedFrom, setRevisedFrom] = useState<[FitJudgment | null, FitJudgment | null]>([null, null]);
  // the child's own drawing has no "right" check, so a change is recorded as a fact, not a correction
  const pickD = (i: number, k: FitJudgment) => {
    const before = judgments[i];
    if (before && before !== k) setRevisedFrom((r) => r.map((x, n) => (n === i && !x ? before : x)) as [FitJudgment | null, FitJudgment | null]);
    setJudgments((j) => j.map((x, n) => (n === i ? k : x)));
  };
  useEffect(() => { if (prev) done(); }, [prev, done]);
  useLit(light, prev ? null : runs?.[stage === "judge2" ? 1 : 0]);
  const shape = nameWord(intent);
  const pad = (s: Stroke[], set: (s: Stroke[]) => void, label: string) => <div className="l1p-pad"><DrawPad strokes={s} onChange={(x) => { set(x); setProblem(null); }} label={label} size="min(320px, 42vh)" testId="l1-pair-pad" /><DrawPadControls strokes={s} onChange={set} /></div>;
  const result = (r: [L1Run, L1Run], drawings: (Doodle | null)[], js: (FitJudgment | null)[], judging: boolean) => <div className="l1p-pair">{r.map((run, i) => <div key={run.runId} className="l1p-col">
    <Duo doodle={drawings[i]} run={run} label={`Your drawing ${i + 1}`} caption={<>Your drawing {i + 1}</>} />
    <div className="l1p-panel is-check is-inline"><h4>🧐 Your check</h4>
      {judging ? <Row>{FITS.map(([k, l]) => <Pick key={k} label={l} on={js[i] === k} onClick={() => pickD(i, k)} testId={`fit-${i + 1}-${k}`} />)}</Row> : js[i] && <p className="l1p-big">{fitWord(js[i]!)}</p>}
    </div>
  </div>)}</div>;
  // one line for both drawings, once both are checked: the facts, and a prompt to find the clue
  const pairLine = (r: [L1Run, L1Run], js: (FitJudgment | null)[], meant: L1Name | null): FeedbackLine | null =>
    meant && js.every(Boolean) ? pairFeedback(meant, r) : null;
  if (prev) return <><Title>Same name, different look?</Title>{result(prev.runs, prev.drawings, prev.judgments, false)}<Feedback f={{ ok: true, neutral: true, text: `You meant ${nameWord(prev.intent)}. Concy's AI gave ${prev.observed === "same" ? "the same name to both." : "two different names. That is a real result, not your mistake."}` }} /></>;
  if (stage === "intent") return <><Title step={1} of={7}>Which shape would you like to try?</Title><Row><Pick label="⭕ Circle" onClick={() => { setIntent("circle"); setStage("draw1"); }} testId="intent-circle" /><Pick label="🔺 Triangle" onClick={() => { setIntent("triangle"); setStage("draw1"); }} testId="intent-triangle" /></Row></>;
  // the child's drawing is what they MEANT; nothing here says what shape it is
  if (stage === "draw1") return <><Title step={2} of={7}>Draw your idea of a {shape}</Title>{pad(first, setFirst, `Draw your idea of a ${shape}`)}
    <Feedback f={problem ? { ok: false, text: problem } : null} />
    <FooterAction><Pick tone="go" label="I'm done →" disabled={!hasInk(first)} onClick={() => { if (tooSmall(first)) { setProblem(BIGGER); return; } setStage("clue"); }} testId="pair-draw1-done" /></FooterAction></>;
  if (stage === "clue") return <><Title step={3} of={7}>Mark one clue you can see</Title><ClueMarker doodle={first} c={c} label="Your drawing: tap to mark a clue you can see" /><FooterAction><Pick tone="go" label="Next →" disabled={!c.ready} onClick={() => setStage("draw2")} testId="pair-clue-next" /></FooterAction></>;
  if (stage === "draw2") return <><Title step={4} of={7}>Draw your {shape} idea again, in a new place</Title>
    <div className="l1p-pair"><Pic doodle={first} size="sm" label="Your first drawing" caption={<>You meant {shape}</>} />{pad(second, setSecond, "Draw it again in a different place")}</div>
    <Feedback f={problem ? { ok: false, text: problem } : { ok: true, neutral: true, text: "Move it to another part of the pad. Keep it the same way up, and big." }} />
    <FooterAction><Pick tone="go" label="I'm done →" disabled={!hasInk(second)} onClick={() => { if (tooSmall(second)) { setProblem(BIGGER); return; } const r = pairCheck(first, second); if (!r.ok) { setProblem(r.reason === "too-small" ? "Make it bigger: at least half as big as your first one." : r.reason === "not-moved" ? "Move it to a different part of the pad." : "Draw it first."); return; } setGeo({ moved: r.moved, sizeRatio: r.sizeRatio }); setStage("predict"); }} testId="pair-draw2-done" /></FooterAction></>;
  if (stage === "predict") return <><Title step={5} of={7}>Will the picture AI say the same name?</Title>
    <div className="l1p-pair"><Pic doodle={first} size="md" label="Your drawing 1" caption={<>Drawing 1 · you meant {shape}</>} /><Pic doodle={second} size="md" label="Your drawing 2" caption={<>Drawing 2 · you meant {shape}</>} /></div>
    <Row><Pick label="Same name" on={prediction === "same"} onClick={() => setPrediction("same")} testId="predict-same" /><Pick label="Different names" on={prediction === "different"} onClick={() => setPrediction("different")} testId="predict-different" /></Row>
    <Feedback f={null} />
    <FooterAction><Pick tone="run" label="▶ Test both" disabled={!prediction} onClick={() => { const at = now(); const a = runPrepared({ childId: `${id}:drawing1`, strokes: first }, runIdFor(id, 1, at), at), b = runPrepared({ childId: `${id}:drawing2`, strokes: second }, runIdFor(id, 2, at), at); if (a && b) { setRuns([a, b]); setStage("judge1"); say(a.returned === b.returned ? "Both matched cards with the same name." : "Two different names. Look closely at both."); } }} testId="pair-run" /></FooterAction></>;
  if (!runs) return null;
  const observed = runs[0].returned === runs[1].returned ? "same" : "different";
  const which = stage === "judge1" ? 0 : 1;
  return <><Title step={which + 6} of={7}>Does the name fit drawing {which + 1}?</Title>
    <Duo doodle={which === 0 ? first : second} run={runs[which]} label={`Your drawing ${which + 1}`} caption={<>Drawing {which + 1} · you meant {shape}</>} size="md" />
    <Row>{FITS.map(([k, l]) => <Pick key={k} label={l} on={judgments[which] === k} onClick={() => pickD(which, k)} testId={`fit-${which + 1}-${k}`} />)}</Row>
    <Feedback f={which === 0 ? { ok: true, neutral: true, text: "Check the AI's name against your drawing, not just your prediction." } : pairLine(runs, judgments, intent)} />
    <FooterAction>{which === 0
      ? <Pick tone="go" label="Check drawing 2 →" disabled={!judgments[0]} onClick={() => setStage("judge2")} testId="pair-next-judge" />
      : <Pick tone="save" label="Save both checks" disabled={!judgments[1]} onClick={() => save({ ...base(taskId, id), kind: "pair", intent: intent!, clue: c.mark?.clue ?? null, onFeature: !!c.mark?.onFeature, prediction: prediction!, runs, sizeRatio: geo!.sizeRatio, moved: geo!.moved, observed, drawings: [compact(first), compact(second)], revisedFrom, judgments: judgments as [FitJudgment, FitJudgment] })} testId="pair-save" />}</FooterAction></>;
}

/* ── D · make her sign (N8) ─────────────────────────────────────────────── */
/* Her drawing, what the child called it in Step 4, and the picture AI's REAL
   name for it (a run made here). The child decides the sign and points to a
   clue; the board says what is really under the mark. The AI's name is advice;
   "ask her" is an honest answer. */
const SIGNS: [SignChoice, string][] = [["circle", "⭕ Circle"], ["triangle", "🔺 Triangle"], ["ask", "🙋 Ask her"]];
function Sign({ taskId, save, done, saved, lessonSaved, light }: Ctx) {
  const ref = L1_FIXTURES.herDrawing;
  const doodle = fixtureDoodle(ref);
  const id = evidenceId(taskId, "sign");
  const prev = saved.find((e): e is SignEvidence => e.id === id && e.kind === "sign");
  // the run is REAL, made when the board is shown; a saved sign shows its own run
  const live = useMemo(() => { const at = now(); return runPrepared({ ref }, runIdFor(id, 1, at), at); }, [id, ref]);
  const earlierName = useMemo(() => lessonSaved.filter((e): e is NamerEvidence => e.kind === "namer" && e.pictureId === ref).sort((a, b) => b.at - a.at)[0]?.name ?? null, [lessonSaved, ref]);
  const [choice, setChoiceRaw] = useState<SignChoice | null>(null);
  const [mark, setMark] = useState<SignMark | null>(null);
  const [offLine, setOffLine] = useState(false);
  const [revisedFrom, setRevisedFrom] = useState<SignChoice | null>(null);
  const [revisions, setRevisions] = useState(0);
  useEffect(() => { if (prev) done(); }, [prev, done]);
  const run = prev?.run ?? live;
  useLit(light, run);
  if (!run || !doodle) return <p className="l1p-note">The picture AI did not answer. Ask your teacher.</p>;
  const facts = (said: NameChoice | null) => <div className="l1p-sign-facts">
    {said && <p className="l1p-said" data-testid="sign-earlier">In Step 4 you said <strong>{nameWord(said)}</strong></p>}
    <Matched run={run} size="sm" />
  </div>;
  if (prev) return <><Title>Her sign is up</Title>
    <div className="l1p-sign-board">
      <Pic doodle={doodle} size="md" pin={prev.mark} label="Her drawing, with your clue" caption="Her drawing" />
      <div className="l1p-sign" data-testid="sign-final"><span className="l1p-sign-post" aria-hidden />{signWord(prev.choice)}</div>
      {facts(prev.earlierName)}
    </div>
    <Feedback f={{ ok: true, neutral: true, text: `You decided. The picture AI said ${nameWord(prev.run.returned)}. A person checked it.` }} /></>;
  // changing the sign after a clue line is a revision the teacher sees (the first one is kept)
  const setChoice = (k: SignChoice) => {
    if (choice && choice !== k && mark) { setRevisedFrom((r) => r ?? choice); setRevisions((n) => n + 1); }
    setChoiceRaw(k);
  };
  const tap = (x: number, y: number) => { const m = markAt(doodle, x, y); setOffLine(!m); if (m) setMark(m); };
  const line = !choice ? null : offLine ? { ok: false, text: "Tap on the line of her drawing." } : mark ? signFeedback(choice, mark) : { ok: true, neutral: true as const, text: "Now tap a clue on her drawing." };
  return <><Title>What should her sign say?</Title>
    <div className="l1p-sign-board">
      <Pic doodle={doodle} size="lg" pin={mark} label="Her drawing: tap to show your clue" onTap={choice ? tap : undefined} caption={choice ? (mark ? "Tap again to move your clue." : "Tap a clue on her drawing.") : "Her drawing"} />
      {facts(earlierName)}
    </div>
    <Row>{SIGNS.map(([k, l]) => <Pick key={k} label={l} on={choice === k} onClick={() => setChoice(k)} testId={`sign-${k}`} />)}</Row>
    <Feedback f={line} />
    <FooterAction><Pick tone="save" label="Put up the sign" disabled={!choice || !mark} onClick={() => save({ ...base(taskId, id), kind: "sign", fixtureId: ref, run, earlierName, choice: choice!, mark, revisedFrom, revisions })} testId="sign-save" /></FooterAction></>;
}
