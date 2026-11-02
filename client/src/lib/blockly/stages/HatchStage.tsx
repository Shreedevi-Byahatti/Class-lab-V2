/**
 * HatchStage: the My Hatch boards of Module 7 L1-L3 (`stageConfig.owned`).
 *
 * Every board reads ONE world, folded from every lesson's Hatch ledger (this
 * device's rows merged with the carried server rows, lib/hatch/resolve), and
 * writes only through lib/hatch reducers. Nothing a child makes lives in
 * component state past a click: cards, names, teach versions, reserved tests
 * and runs are ledger facts, so a reload, a remount or another device shows
 * the same thing. Prepared Lab experiments and practice copies are named as
 * such on screen and saved as `labs` facts, never as the child's Hatch.
 *
 * Every answer on these boards is the engine's (lib/trainer/engine, k=1). The
 * set-pieces' outcomes are proven in scripts/eval-trainer.ts, not authored.
 *
 * Each board shows three states, not three clicks: Look (orient), Do (act),
 * Check (inspect). Validity is reported up on every change, so the sidebar's
 * forward door and the board's own Next always agree with the CURRENT work.
 */
import { createContext, forwardRef, useCallback, useContext, useEffect, useId, useImperativeHandle, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
import type { MazeStageRef } from "./MazeStage";
import type { StageHandlers } from "../worker";
import { useStore } from "@/store";
import { DrawPad, DrawPadControls } from "@/components/draw/DrawPad";
import { rasterize, type Stroke } from "@/lib/trainer/raster";
import { strokesToPixels, isBlank } from "@/lib/trainer/strokes";
import { packPixels, unpackPixels } from "@/lib/trainer/pack64";
import { classify, makeExample, matchWord } from "@/lib/trainer/engine";
import { getPack, type PackCard } from "@/lib/trainer/packs";
import { cardHash } from "@/lib/hatch/hash";
import { resolveHatchWorld, modelNumber, lessonTaught, type HatchWorld, type HatchCardState } from "@/lib/hatch/fold";
import { comparisonEvidence } from "@/lib/hatch/comparison";
import * as L from "@/lib/hatch/ledger";
import { hatchRows } from "@/lib/hatch/resolve";
import { runOnTestSet, judgeItem, judgmentAgrees } from "@/lib/hatch/model";
import { hatchReport, hatchSecondCheckLabel } from "@/lib/hatch/evidence";
import { HATCH_CLASS_ORDER, emptyHatchLedger, type HatchLedger, type HatchBoardId, type HatchRunItem, type HatchArtist, type HatchNote } from "@/lib/hatch/types";
import { BLIP_LESSON_IDS, type BlipCard } from "@/lib/blipCarry";
import { LabBoardBand, type BandForward, LabBoardStrip, LabBoardSteps, LabBoardTitleBar, LOOK_DO_CHECK } from "@/components/workspace/LabBoardChrome";
import "@/components/workspace/LabBoardChrome.css";
import "./HatchStage.css";

const NOOP = {} as StageHandlers;
const ORDER = HATCH_CLASS_ORDER as unknown as string[];

export type HatchClass = { id: string; label: string; emoji: string };
export type HatchStageProps = {
  board: HatchBoardId;
  classes: HatchClass[];
  lessonId: string;
  taskId: string;
  onWin?: () => void;
  onValidityChange?: (valid: boolean) => void;
  onAdvance?: () => void;
};

/* ─── shared plumbing ─────────────────────────────────────────────────────── */

type Apply = <T extends object>(fn: (l: HatchLedger, w: HatchWorld) => L.HatchResult<T>) => L.HatchResult<T>;
type Ctx = {
  lessonId: string;
  taskId: string;
  world: HatchWorld;
  classes: HatchClass[];
  apply: Apply;
  report: (valid: boolean) => void;
};

const pxCache = new Map<string, Float32Array>();
function pxOfB64(b64: string): Float32Array {
  let p = pxCache.get(b64);
  if (!p) { p = unpackPixels(b64); pxCache.set(b64, p); }
  return p;
}
const packPxCache = new Map<string, Float32Array>();
function pxOfPack(card: PackCard): Float32Array {
  let p = packPxCache.get(card.id);
  if (!p) { p = rasterize(card.doodle); packPxCache.set(card.id, p); }
  return p;
}
const packCards = (id: string): PackCard[] => getPack(id)?.cards ?? [];

/** Ask a PREPARED machine (a Lab or practice copy): examples are passed in,
 *  never read from the child's ledger. */
function labAsk(cards: { id: string; label: string; px: Float32Array }[], px: Float32Array, order: string[] = ORDER) {
  const v = classify(cards.map((c) => makeExample(c.id, c.label, c.px, "pack")), order, px, 1);
  return v ? { answer: v.classId, nearestId: v.nearestId, word: matchWord(v.confidence), closeness: v.confidence } : null;
}
const ORDER4 = [...ORDER, "else"];

/** Every class My Hatch knows, so a card made in a later lesson still has its
 *  name when an earlier lesson (with fewer classes) shows it. */
const MODULE_CLASSES: HatchClass[] = [
  { id: "rocket", label: "Rocket", emoji: "🚀" },
  { id: "robot", label: "Robot", emoji: "🤖" },
  { id: "donut", label: "Donut", emoji: "🍩" },
  { id: "else", label: "Something Else", emoji: "🧺" },
];
const classOf = (classes: HatchClass[], id: string | null | undefined) => classes.find((c) => c.id === id) ?? MODULE_CLASSES.find((c) => c.id === id);
function nameOf(classes: HatchClass[], id: string | null | undefined): string {
  if (!id) return "No name";
  return classOf(classes, id)?.label ?? id;
}
function emojiOf(classes: HatchClass[], id: string | null | undefined): string {
  return classOf(classes, id)?.emoji ?? "❓";
}

/* ─── shared pieces ───────────────────────────────────────────────────────── */

/** A card picture. Prepared cards pass their authored strokes and draw as
 *  crisp vector lines; the engine still reads the same 32x32 grid (`px`).
 *  A child's own drawing has only its grid, so it shows the grid itself. */
function Thumb({ px, size = 64, ring, label, dim, doodle }: { px: Float32Array; size?: number; ring?: string; label?: string; dim?: boolean; doodle?: Stroke[] }) {
  if (doodle) {
    return (
      <svg viewBox="-0.06 -0.06 1.12 1.12" width={size} height={size} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
        className="hb-thumb" style={{ borderColor: ring ?? undefined, opacity: dim ? 0.45 : 1 }}>
        {doodle.map((st, i) => <polyline key={i} points={st.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#2f2950" strokeWidth={0.045} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    );
  }
  return <PixelCanvas px={px} size={size} ring={ring} label={label} dim={dim} />;
}
function PixelCanvas({ px, size, ring, label, dim }: { px: Float32Array; size: number; ring?: string; label?: string; dim?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const ctx = cv.getContext("2d");
    if (!ctx) return;
    const img = ctx.createImageData(32, 32);
    for (let i = 0; i < px.length; i++) {
      const v = Math.round(255 - px[i] * 225);
      img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = Math.min(255, v + 10); img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
  }, [px]);
  return (
    <canvas ref={ref} width={32} height={32} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}
      className="hb-thumb" style={{ width: size, height: size, borderColor: ring ?? undefined, opacity: dim ? 0.45 : 1 }} />
  );
}

type ShelfCard = { id: string; px: Float32Array; label: string | null; badge?: string; tone?: "warn" | "ok" | "focus"; doodle?: Stroke[] };
function Shelf({ title, who, cards, classes, onTap, selected, footer, testId }: {
  title: string; who: string; cards: ShelfCard[]; classes: HatchClass[];
  onTap?: (id: string) => void; selected?: string[]; footer?: ReactNode; testId?: string;
}) {
  return (
    <section className="hb-shelf" data-testid={testId}>
      <header><strong>{title}</strong><span className="hb-who">{who}</span></header>
      {cards.length === 0 ? <p className="hb-empty">No cards yet.</p> : (
        <div className="hb-cards">
          {cards.map((c) => {
            const isSel = selected?.includes(c.id);
            const body = (
              <>
                <Thumb px={c.px} doodle={c.doodle} size={64} ring={c.tone === "warn" ? "#c2410c" : c.tone === "ok" ? "#15803d" : c.tone === "focus" ? "#7c3aed" : undefined} />
                <span className="hb-card-name">{emojiOf(classes, c.label)} {nameOf(classes, c.label)}</span>
                {c.badge && <span className={`hb-badge ${c.tone ? `is-${c.tone}` : ""}`}>{c.badge}</span>}
              </>
            );
            return onTap ? (
              <button key={c.id} type="button" className={`hb-card ${isSel ? "is-selected" : ""}`} aria-pressed={isSel} data-card={c.id} onClick={() => onTap(c.id)}>{body}</button>
            ) : <div key={c.id} className={`hb-card ${isSel ? "is-selected" : ""}`} data-card={c.id}>{body}</div>;
          })}
        </div>
      )}
      {footer}
    </section>
  );
}

export function Choice({ label, selected, verdict, disabled, onClick, testId }: { label: string; selected?: boolean; verdict?: "correct" | "wrong"; disabled?: boolean; onClick: () => void; testId?: string }) {
  return (
    <button type="button" className="hb-choice" aria-pressed={!!selected} data-verdict={selected ? verdict : undefined} disabled={disabled} onClick={onClick} data-testid={testId}>
      {/* The mark's slot is always there, so a tick never widens the button
          and pushes its row onto a new line (L3 judging rows jumped, 2026-10-13). */}
      {label}<span aria-hidden className="hb-mark">{selected ? (verdict === "correct" ? "✓" : verdict === "wrong" ? "↺" : "") : ""}</span>
    </button>
  );
}

function NamePick({ classes, value, onPick, prefix }: { classes: HatchClass[]; value: string | null; onPick: (id: string) => void; prefix: string }) {
  return (
    <div className="hb-row" role="group" aria-label="Choose a name">
      {classes.map((c) => <Choice key={c.id} label={`${c.emoji} ${c.label}`} selected={value === c.id} onClick={() => onPick(c.id)} testId={`${prefix}-${c.id}`} />)}
    </div>
  );
}

/** A pad with its own strokes. `onPixels` sees the rasterized drawing. */
function Pad({ strokes, setStrokes, label, testId }: { strokes: Stroke[]; setStrokes: (s: Stroke[]) => void; label: string; testId: string }) {
  return (
    <div className="hb-pad">
      <DrawPad strokes={strokes} onChange={setStrokes} label={label} size="min(170px, 40vw)" testId={testId} />
      <DrawPadControls strokes={strokes} onChange={setStrokes} />
    </div>
  );
}
const padPixels = (strokes: Stroke[]) => strokesToPixels(strokes);
const padReady = (strokes: Stroke[]) => strokes.length > 0 && !isBlank(padPixels(strokes));

export function Phases({ at }: { at: 0 | 1 | 2 }) {
  return (
    <ol className="hb-phases" aria-label="Steps">
      {["Look", "Do", "Check"].map((p, i) => <li key={p} className={i === at ? "is-on" : i < at ? "is-done" : ""} aria-current={i === at ? "step" : undefined}>{p}</li>)}
    </ol>
  );
}

export function Note({ tone = "info", children }: { tone?: "info" | "ok" | "warn"; children: ReactNode }) {
  return <p className={`hb-note is-${tone}`} role={tone === "warn" ? "alert" : "status"}>{children}</p>;
}

/** Lets a panel inside a board say "the child is checking answers now". */
const PhaseCheck = createContext<((on: boolean) => void) | null>(null);

/** The ONE forward action of the screen the child is on. A board registers it
 *  (BandButton / useBandAction) and the Frame shows it in the band at the
 *  bottom, so it never scrolls away with the board. Disabled: the band says
 *  what is missing (`hint`) instead of a dead button. */
type BandAction = {
  testId: string; label: string; onClick: () => void; disabled?: boolean; hint?: string; busy?: boolean;
  status?: { text: string; testId?: string; tone?: "warn"; note?: string };
};
type BandApi = { set: (id: string, a: BandAction | null) => void; done: boolean };
const BandActionCtx = createContext<BandApi | null>(null);

/** Registers `action` with the nearest Frame (null: nothing to do here). The
 *  newest registered action wins, so a later panel on the screen takes over.
 *  Returns true while the band shows it (false once the step is done: then the
 *  board keeps its own button so a repeat still works).
 *  INVARIANT: an earlier-registered action is hidden ENTIRELY (not in the band,
 *  not in the body) while a later one is registered. A board that needs the
 *  earlier action again must unmount the later panel: every Teach + Run/Ask
 *  pair guards the Run/Ask panel with `!world.stale` (MyFirst, CompareVersions,
 *  VarietyFix, StyleAudit), so adding a card hands the band back to Teach. */
function useBandAction(action: BandAction | null): boolean {
  const api = useContext(BandActionCtx);
  const id = useId();
  const ref = useRef(action);
  ref.current = action;
  const st = action?.status;
  const key = action ? [action.testId, action.label, action.disabled, action.hint, action.busy, st?.text, st?.testId, st?.tone, st?.note].join("\u0001") : "";
  const set = api?.set;
  useEffect(() => {
    set?.(id, ref.current ? { ...ref.current, onClick: () => ref.current?.onClick() } : null);
  }, [key, set, id]);
  useEffect(() => () => set?.(id, null), [set, id]);
  return !!api && !api.done;
}

type BandButtonProps = Omit<BandAction, "label"> & { children: string; bandLabel?: string; primary?: boolean };
/** A board's forward button: in the band while the step is open, in the body once it is done. */
function BandButton({ children, bandLabel, primary = true, ...a }: BandButtonProps) {
  const inBand = useBandAction({ ...a, label: bandLabel ?? children });
  if (inBand) return null;
  return <button type="button" className={`hb-btn${primary ? " is-primary" : ""}`} disabled={a.disabled} onClick={a.onClick} data-testid={a.testId}>{children}</button>;
}

/** A band hint with no button: what the child must do on this screen before there is a way on. */
function BandHint({ children }: { children: string }) {
  useBandAction({ testId: "hb-band-hint", label: children, onClick: () => {}, disabled: true, hint: children });
  return null;
}

function Frame({ title, who, at, children, done, onAdvance }: { title: string; who: string; at: 0 | 1 | 2; children: ReactNode; done: boolean; onAdvance?: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const wasDone = useRef(done);
  // The chips follow what the child is DOING, not only what is saved: a board
  // read "Look" while the child was already answering (L3, L4, L8; 2026-10-13).
  // Look until they act on the board, Do while they work, Check while a run's
  // answers are being judged, and once it is saved.
  const [acted, setActed] = useState(false);
  const [checking, setChecking] = useState(0);
  const markChecking = useCallback((on: boolean) => setChecking((c) => Math.max(0, c + (on ? 1 : -1))), []);
  const onAct = (e: { target: EventTarget }) => {
    if (!acted && e.target instanceof Element && e.target.closest("button, canvas, input, select, textarea, [role='button']")) setActed(true);
  };
  const [actions, setActions] = useState<Map<string, BandAction>>(() => new Map());
  const setAction = useCallback((id: string, a: BandAction | null) => {
    setActions((m) => {
      if (!a && !m.has(id)) return m;
      const n = new Map(m);
      if (a) n.set(id, a); else n.delete(id);
      return n;
    });
  }, []);
  const bandApi = useMemo(() => ({ set: setAction, done }), [setAction, done]);
  const act = [...actions.values()].pop();
  const shown: 0 | 1 | 2 = done || checking > 0 ? 2 : (Math.max(at, acted ? 1 : 0) as 0 | 1 | 2);
  useEffect(() => {
    if (done && !wasDone.current && bodyRef.current) bodyRef.current.scrollTop = 0;
    wasDone.current = done;
  }, [done]);
  const forward: BandForward = done && onAdvance ? { kind: "finish", label: "Next step →", onClick: onAdvance }
    : act ? (act.disabled ? { kind: "hint", label: act.hint ?? "Finish this screen first" } : { kind: "next", label: act.label, onClick: act.onClick, busy: act.busy })
    : { kind: "locked", label: "Finish the training first" };
  // The version stays on screen while a later action (Ask My Hatch, Run) takes the button; its one-time note does not.
  const other = [...actions.values()].reverse().find((a) => a.status)?.status;
  // Once the step is done the board shows its own version line again (the body button is back), so the band keeps only "✓ Saved".
  const st = done ? undefined : act?.status ?? (other && { ...other, note: undefined });
  const status = st || done ? (
    <>
      {st && <span className={`hb-bandstat${st.tone ? ` is-${st.tone}` : ""}`} title={st.note ? `${st.text} · ${st.note}` : st.text}><span data-testid={st.testId}>{st.text}</span>{st.note && <span className="hb-bandnote"> · {st.note}</span>}</span>}
      {done && <span className="hb-saved" role="status">✓ Saved</span>}
    </>
  ) : undefined;
  // The band earns its height only when it holds a live button (Suneet
  // 2026-10-30: "hide the empty bottom bar"). With none (done: the rail's
  // footer finishes; no action; or a disabled one) it shows only where the
  // rail footer is hidden, and its status and hint ride in the title bar.
  const emptyBand = done || !act || !!act.disabled;
  const titleStatus = emptyBand && (status || act?.disabled) ? (
    <>
      {act?.disabled && !done && <span className="hb-bandhint" data-testid="hb-title-hint">{act.hint ?? "Finish this screen first"}</span>}
      {status}
    </>
  ) : undefined;
  // The standard Lab chrome (LabBoardChrome, the LabConcepts zones): strip,
  // title bar, ONE layer for Look · Do · Check, the board, and the band. The
  // band's Next step shows only where the rail hides its footer (touch and
  // <=1024px for focus lessons); elsewhere the rail's button is the one way on.
  return (
    <div className="lab-frame" data-phase={["look", "do", "check"][shown]}>
      <LabBoardStrip count={LOOK_DO_CHECK.length} at={shown} />
      <LabBoardTitleBar title={title} track={{ steps: LOOK_DO_CHECK, at: shown }} status={titleStatus} />
      <LabBoardSteps steps={LOOK_DO_CHECK} at={shown} />
      <div className="hb-board" data-phase={["look", "do", "check"][shown]}>
        {/* Focusable so PageDown/arrow keys scroll a long board (it scrolls on its own since R2-03). */}
        <div className="hb-body" ref={bodyRef} tabIndex={0} role="region" aria-label={title} aria-description={who} onPointerDownCapture={onAct} onKeyDownCapture={onAct}>
          <PhaseCheck.Provider value={markChecking}><BandActionCtx.Provider value={bandApi}>{children}</BandActionCtx.Provider></PhaseCheck.Provider>
        </div>
      </div>
      {/* display:contents keeps the band a direct flex child; the attribute says which board button this is */}
      <div style={{ display: "contents" }} data-band-action={done ? undefined : act?.testId}>
        <LabBoardBand forward={forward} status={emptyBand ? undefined : status} railHiddenOnly={emptyBand} />
      </div>
    </div>
  );
}

/** The last lab fact this step saved, if any. */
function savedLab(world: HatchWorld, taskId: string, kind: string) {
  const all = world.labs.filter((x) => x.taskId === taskId && x.kind === kind);
  return all[all.length - 1];
}

function myCards(world: HatchWorld): ShelfCard[] {
  return world.myHatch.map((c) => ({
    id: c.id, px: pxOfB64(c.b64), label: c.currentLabel,
    badge: !c.included ? "set aside" : c.source === "prepared" ? "crew card" : c.legacy ? "brought back" : undefined,
    tone: !c.included ? "warn" as const : undefined,
  }));
}

/* ─── teaching panel: draw, name, add, teach (used by several boards) ────── */

function TeachPanel({ ctx, classes, review }: { ctx: Ctx; classes: HatchClass[]; review?: boolean }) {
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [decision, setDecision] = useState<"keep" | "aside" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const ready = padReady(strokes) && !!name && (!review || !!decision);
  const add = (reason?: string) => {
    if (!padReady(strokes)) { setMsg("Draw something first."); return; }
    if (!name) { setMsg("Choose its name first."); return; }
    const b64 = packPixels(padPixels(strokes));
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "learner", intent: "teach", label: name, b64 }));
    if (!r.ok) { setMsg(r.reason); return; }
    if (review && decision) {
      const e = ctx.apply((l, w) => L.editHatchCard(l, w, { cardId: r.id, kind: decision === "keep" ? "include" : "exclude", reason }));
      if (!e.ok) { setMsg(e.reason); return; }
    }
    setStrokes([]); setName(null); setDecision(null);
    setMsg(review && decision === "aside" ? "Set aside. It is kept, and it will not be taught." : "Added to My Hatch.");
  };
  return (
    <section className="hb-panel" data-testid="hb-teach-panel">
      <h3>Add a teaching card</h3>
      <div className="hb-split">
        <Pad strokes={strokes} setStrokes={(s) => { setStrokes(s); setMsg(null); }} label="Draw a teaching card" testId="hb-teach-pad" />
        <div className="hb-col">
          <span className="hb-label">Its name</span>
          <NamePick classes={classes} value={name} onPick={setName} prefix="hb-teach-name" />
          {review ? (
            <>
              <span className="hb-label">Your decision</span>
              <div className="hb-row">
                <Choice label="Keep it" selected={decision === "keep"} onClick={() => setDecision("keep")} testId="hb-keep" />
                <Choice label="Set it aside" selected={decision === "aside"} onClick={() => setDecision("aside")} testId="hb-aside" />
              </div>
              {decision && (
                <>
                  <span className="hb-label">Why?</span>
                  <div className="hb-row">
                    {(decision === "keep" ? KEEP_REASONS : ASIDE_REASONS).map((r) => (
                      <button key={r} type="button" className="hb-reason" disabled={!ready} onClick={() => add(r)} data-testid={`hb-reason-${r.split(" ").slice(-1)[0]}`}>{r}</button>
                    ))}
                  </div>
                </>
              )}
            </>
          ) : (
            <button type="button" className="hb-btn" disabled={!ready} onClick={() => add()} data-testid="hb-add">Add to My Hatch</button>
          )}
          {msg && <Note tone={msg.startsWith("Added") || msg.startsWith("Set aside") ? "ok" : "warn"}>{msg}</Note>}
        </div>
      </div>
    </section>
  );
}
const KEEP_REASONS = ["It is clear", "It is a new style", "It shows a missing kind"];
const ASIDE_REASONS = ["It is too unclear", "Its name does not fit", "It repeats another card"];

function TeachButton({ ctx }: { ctx: Ctx }) {
  const { world } = ctx;
  const [msg, setMsg] = useState<string | null>(null);
  const v = world.latestModel ? modelNumber(world, world.latestModel.id) : 0;
  const teach = () => {
    const r = ctx.apply((l, w) => L.teachHatch(l, w, ORDER));
    if (!r.ok) { setMsg(r.reason); return; }
    setMsg(r.reused ? "Nothing changed, so My Hatch keeps the same version." : "Taught. This is a new saved version.");
  };
  const stale = v > 0 && world.stale;
  const inBand = useBandAction({
    testId: "hb-teach", label: "Teach My Hatch", onClick: teach, disabled: !world.teaching.length, hint: "Add a card first",
    status: { text: v ? `My Hatch version ${v}${stale ? " · changed since you taught it" : ""}` : "Not taught yet", testId: "hb-version", tone: stale ? "warn" : undefined, note: msg && !world.stale ? msg : undefined },
  });
  if (inBand) return null;
  return (
    <div className="hb-teach">
      <button type="button" className="hb-btn is-primary" onClick={teach} disabled={!world.teaching.length} data-testid="hb-teach">Teach My Hatch</button>
      <span className="hb-version" data-testid="hb-version">
        {v ? `My Hatch version ${v}` : "Not taught yet"}
        {v > 0 && world.stale && <strong className="hb-stale"> · changed since you taught it</strong>}
      </span>
      {msg && !world.stale && <Note tone="ok">{msg}</Note>}
    </div>
  );
}

/** Reserved but not yet sealed test drawings. A child can take one out and
 *  draw it again: without this, a set the ledger refused (a pixel twin of an
 *  earlier test drawing) was a dead end. Found by hatch-playtest, 2026-10-12. */
function PendingTests({ ctx, cards, title, who, badge, footer, testId }: { ctx: Ctx; cards: HatchCardState[]; title: string; who: string; badge: string; footer?: ReactNode; testId: string }) {
  const [sel, setSel] = useState<string | null>(null);
  const picked = cards.find((c) => c.id === sel);
  return (
    <Shelf title={title} who={who} classes={ctx.classes} testId={testId}
      cards={cards.map((c) => ({ id: c.id, px: pxOfB64(c.b64), label: c.currentLabel, badge }))}
      selected={sel ? [sel] : []}
      onTap={(id) => setSel((x) => (x === id ? null : id))}
      footer={<>
        {footer}
        {picked && (
          <button type="button" className="hb-link" data-testid={`${testId}-remove`}
            onClick={() => { ctx.apply((l, w) => L.editHatchCard(l, w, { cardId: picked.id, kind: "remove" })); setSel(null); }}>
            Take out this drawing
          </button>
        )}
      </>} />
  );
}
/** Pixel twins of drawings already in a test set: a "new" drawing must not be one. */
function testedHashes(world: HatchWorld): Set<string> {
  return new Set(world.testSets.flatMap((t) => t.cardIds.map((id) => world.cards.get(id)?.contentHash ?? "")));
}

/* ─── a judged run of a reserved test set ─────────────────────────────────── */

function RunPanel({ ctx, testSetId, modelId, predict, onDone, caption, autoRun }: {
  ctx: Ctx; testSetId: string; modelId: string; predict?: boolean; onDone?: (runId: string) => void; caption?: string; autoRun?: boolean;
}) {
  const { world, classes } = ctx;
  const set = world.testSets.find((s) => s.id === testSetId);
  const [guess, setGuess] = useState<number | null>(null);
  const [rows, setRows] = useState<Omit<HatchRunItem, "status" | "judgment">[] | null>(null);
  const [judged, setJudged] = useState<Record<string, HatchRunItem["judgment"]>>({});
  const [wrong, setWrong] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const run = () => { setRows(runOnTestSet(world, modelId, testSetId)); setJudged({}); setWrong({}); };
  useEffect(() => { if (autoRun && !predict && set) run(); }, [autoRun, testSetId, modelId]); // eslint-disable-line react-hooks/exhaustive-deps
  // While answers are on screen to judge, the child is checking.
  const markChecking = useContext(PhaseCheck);
  const judging = !!rows;
  useEffect(() => {
    if (!judging || !markChecking) return;
    markChecking(true);
    return () => markChecking(false);
  }, [judging, markChecking]);
  const allJudged = !!rows && rows.every((r) => judged[r.cardId] && !wrong[r.cardId]);
  const save = () => {
    if (!rows) return;
    const items = rows.map((r) => judgeItem(r, judged[r.cardId]!));
    const res = ctx.apply((l, w) => L.recordHatchRun(l, w, { taskId: ctx.taskId, modelId, testSetId, items, predictedMatches: guess ?? undefined }));
    if (!res.ok) { setMsg(res.reason); return; }
    setRows(null);
    onDone?.(res.id);
  };
  // The Run button and, once answers are on screen, Save this test: one at a time, in the band.
  const inBand = useBandAction(!set ? null : rows
    ? { testId: "hb-save-run", label: "Save this test", onClick: save, disabled: !allJudged, hint: "Check every answer first" }
    : { testId: "hb-run-btn", label: `Run My Hatch version ${modelNumber(world, modelId)}`, onClick: run, disabled: predict && guess === null, hint: "Pick your prediction first" });
  if (!set) return null;
  const n = set.cardIds.length;
  const judge = (row: Omit<HatchRunItem, "status" | "judgment">, j: NonNullable<HatchRunItem["judgment"]>) => {
    setJudged((x) => ({ ...x, [row.cardId]: j }));
    setWrong((x) => ({ ...x, [row.cardId]: !judgmentAgrees(row, j) }));
  };
  return (
    <section className="hb-panel" data-testid="hb-run">
      <h3>{caption ?? `Test ${set.name}`}</h3>
      {predict && !rows && (
        <>
          <span className="hb-label">Your prediction: how many of {n} will My Hatch match?</span>
          <div className="hb-row">
            {Array.from({ length: n + 1 }, (_, i) => <Choice key={i} label={String(i)} selected={guess === i} onClick={() => setGuess(i)} testId={`hb-guess-${i}`} />)}
          </div>
        </>
      )}
      {!rows && !inBand && <button type="button" className="hb-btn is-primary" disabled={predict && guess === null} onClick={run} data-testid="hb-run-btn">Run My Hatch version {modelNumber(world, modelId)}</button>}
      {rows && (
        <>
          <p className="hb-hint">Check each answer against what the drawing really is.</p>
          <div className="hb-rows">
            {rows.map((r, i) => {
              const card = world.cards.get(r.cardId);
              const nearest = r.nearestId ? world.cards.get(r.nearestId) : undefined;
              return (
                <div key={r.cardId} className="hb-runrow" data-row={i}>
                  {card && <Thumb px={pxOfB64(card.b64)} size={52} label={`Test drawing ${i + 1}`} />}
                  <div className="hb-col">
                    <span>It is: <strong>{nameOf(classes, r.expected)}</strong></span>
                    <span>My Hatch said: <strong>{r.predicted ? nameOf(classes, r.predicted) : "no answer"}</strong>{r.word ? ` (${r.word})` : ""}</span>
                  </div>
                  {nearest && <div className="hb-near"><span>closest example</span><Thumb px={pxOfB64(nearest.b64)} size={40} /></div>}
                  <div className="hb-row">
                    {(["matches", "different", "unclear"] as const).map((j) => (
                      <Choice key={j} label={j === "matches" ? "Matches" : j === "different" ? "Different" : "Not sure"} selected={judged[r.cardId] === j}
                        verdict={judged[r.cardId] === j ? (wrong[r.cardId] ? "wrong" : "correct") : undefined}
                        onClick={() => judge(r, j)} testId={`hb-judge-${i}-${j}`} />
                    ))}
                  </div>
                  {wrong[r.cardId] && <Note tone="warn">Look again: compare what it is with what My Hatch said.</Note>}
                </div>
              );
            })}
          </div>
          {!inBand && <button type="button" className="hb-btn is-primary" disabled={!allJudged} onClick={save} data-testid="hb-save-run">Save this test</button>}
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </section>
  );
}

function ReportCard({ ctx, runId, title }: { ctx: Ctx; runId: string; title?: string }) {
  const { world, classes } = ctx;
  const run = world.runs.find((r) => r.id === runId);
  const rep = hatchReport(world, runId);
  if (!run || !rep) return null;
  // A repeat on the same version must not ALSO wear the "Fresh test" chip:
  // play (2026-10-12) showed both on one card, which contradicts itself.
  const repeat = world.runs.some((r) => r.id !== run.id && r.at < run.at && r.testSetId === run.testSetId && r.modelId === run.modelId);
  const claim = repeat ? "Repeat: same drawings, same version" : rep.claim === "fresh" ? "Fresh test: drawings My Hatch never learned from" : rep.claim === "repair-check" ? "Repair check: seen before a change, so not a fresh test" : "Prepared tray: a description, not a fresh test";
  return (
    <section className="hb-report" data-testid="hb-report" data-claim={rep.claim} data-repeat={repeat ? "true" : undefined}>
      <header><strong>{title ?? "Test report"}</strong><span>My Hatch version {modelNumber(world, run.modelId)}</span></header>
      <p className="hb-score"><strong>{rep.matched}</strong> out of <strong>{rep.tested}</strong> matched
        {rep.unclear ? ` · ${rep.unclear} not sure` : ""}{rep.noAnswer ? ` · ${rep.noAnswer} no answer` : ""}</p>
      {run.predictedMatches !== undefined && <p className="hb-hint">You predicted {run.predictedMatches}.</p>}
      {repeat && (
        <p className="hb-hint" data-testid="hb-repeat">Same drawings and same version as an earlier test: a repeat, not new evidence.</p>
      )}
      <p className={`hb-claim is-${repeat ? "repair-check" : rep.claim}`}>{claim}</p>
      <div className="hb-mini">
        {run.items.map((it) => {
          const c = world.cards.get(it.cardId);
          return c ? (
            <span key={it.cardId} className={`hb-minirow ${it.status !== "scored" ? "is-unclear" : it.predicted === it.expected ? "is-ok" : "is-miss"}`}>
              <Thumb px={pxOfB64(c.b64)} size={34} />
              {emojiOf(classes, it.predicted)}
            </span>
          ) : null;
        })}
      </div>
    </section>
  );
}

/* ─── L1 · Try and observe: Lab Hatch ─────────────────────────────────────── */

function LabPredict({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const lab = packCards("hatch-l1-lab");
  const probe = packCards("hatch-l1-probe")[0];
  const pool = packCards("hatch-l1-pool");
  const saved = savedLab(world, taskId, "lab-predict");
  const [again, setAgain] = useState(false);
  const [guess, setGuess] = useState<string | null>(null);
  const [before, setBefore] = useState<ReturnType<typeof labAsk>>(null);
  const [added, setAdded] = useState<string | null>(null);
  const [taught, setTaught] = useState(false);
  const show = saved && !again ? (saved.data as { predicted: string; before: NonNullable<ReturnType<typeof labAsk>>; added: string; after: NonNullable<ReturnType<typeof labAsk>> }) : null;
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);

  const labCards = (extra?: string) => [...lab, ...pool.filter((p) => p.id === extra)].map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c), doodle: c.doodle }));
  const ask1 = () => setBefore(labAsk(labCards(), pxOfPack(probe)));
  const ask2 = () => {
    if (!before || !added || !guess) return;
    const after = labAsk(labCards(added), pxOfPack(probe));
    if (!after) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "lab-predict", data: { predicted: guess, before, added, after } }));
    setAgain(false); setGuess(null); setBefore(null); setAdded(null); setTaught(false);
  };
  const near = (id?: string) => [...lab, ...pool].find((c) => c.id === id);
  const at: 0 | 1 | 2 = show ? 2 : before ? 1 : 0;
  const shelf = (focus?: string, extra?: string) => labCards(extra).map((c) => ({ id: c.id, px: c.px, doodle: c.doodle, label: c.label, tone: c.id === focus ? "focus" as const : undefined, badge: c.id === focus ? "closest" : c.id === extra ? "added" : undefined }));

  return (
    <Frame title="Ask Lab Hatch" who="Lab Hatch is a prepared practice machine. My Hatch starts later." at={at} done={done} onAdvance={onAdvance}>
      {show ? (
        <>
          <div className="hb-compare" data-testid="hb-lab-compare">
            {(["before", "after"] as const).map((k) => {
              const r = show[k];
              const n = near(r.nearestId);
              return (
                <div key={k} className="hb-side">
                  <h3>{k === "before" ? "First run" : `After adding one card`}</h3>
                  <p>Lab Hatch said <strong>{nameOf(classes, r.answer)}</strong> ({r.word})</p>
                  {n && <div className="hb-near"><span>closest example</span><Thumb px={pxOfPack(n)} doodle={n.doodle} size={52} /><span>{nameOf(classes, n.classId)}</span></div>}
                </div>
              );
            })}
          </div>
          <Note>Your guess was {nameOf(classes, show.predicted)}. You added the {nameOf(classes, near(show.added)?.classId)} card. Asking did not add a card: adding one and teaching did.</Note>
          <button type="button" className="hb-link" onClick={() => setAgain(true)}>Try the experiment again</button>
        </>
      ) : (
        <>
          <div className="hb-split">
            <Shelf title="Lab Hatch's cards" who="prepared" cards={shelf(before?.nearestId, taught ? added ?? undefined : undefined)} classes={classes} testId="hb-lab-shelf" />
            <section className="hb-panel">
              <h3>A card Lab Hatch has not seen</h3>
              <Thumb px={pxOfPack(probe)} doodle={probe.doodle} size={120} label="The new card" />
              {!before ? (
                <>
                  <span className="hb-label">Which name will Lab Hatch give it?</span>
                  <NamePick classes={classes} value={guess} onPick={setGuess} prefix="hb-guess" />
                  <BandButton testId="hb-ask" disabled={!guess} hint="Pick a name first" onClick={ask1}>Ask Lab Hatch</BandButton>
                </>
              ) : (
                <>
                  <Note tone="info">Lab Hatch said <strong>{nameOf(classes, before.answer)}</strong> ({before.word}). Its closest example is marked on the shelf. You guessed {nameOf(classes, guess)}.</Note>
                  <span className="hb-label">Choose ONE card to add to Lab Hatch</span>
                  <div className="hb-row">
                    {pool.map((p) => (
                      <button key={p.id} type="button" className={`hb-card ${added === p.id ? "is-selected" : ""}`} aria-pressed={added === p.id} disabled={taught} onClick={() => setAdded(p.id)} data-testid={`hb-add-${p.classId}`}>
                        <Thumb px={pxOfPack(p)} doodle={p.doodle} size={52} /><span className="hb-card-name">{emojiOf(classes, p.classId)} {nameOf(classes, p.classId)}</span>
                      </button>
                    ))}
                  </div>
                  {!taught ? (
                    <BandButton primary={false} testId="hb-lab-teach" disabled={!added} hint="Choose a card to add first" onClick={() => setTaught(true)}>Teach Lab Hatch</BandButton>
                  ) : (
                    <BandButton testId="hb-ask-again" bandLabel="Ask the same card again" onClick={ask2}>Ask about the same card again</BandButton>
                  )}
                </>
              )}
            </section>
          </div>
        </>
      )}
    </Frame>
  );
}

/* ─── L1 · Find and repair: a mislabelled practice copy ───────────────────── */

function LabelFix({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const cards = packCards("hatch-l1-fix");
  const [check, control] = packCards("hatch-l1-fix-check");
  const other = (id: string) => (id === "rocket" ? "robot" : "rocket");
  const start = useMemo(() => Object.fromEntries(cards.map((c) => [c.id, c.tag === "mislabel" ? other(c.classId) : c.classId])), [cards]);
  const saved = savedLab(world, taskId, "label-fix");
  const [names, setNames] = useState<Record<string, string>>(start);
  const [taughtNames, setTaughtNames] = useState<Record<string, string>>(start);
  const [shown, setShown] = useState(false);
  const [after, setAfter] = useState<{ check: ReturnType<typeof labAsk>; control: ReturnType<typeof labAsk> } | null>(null);
  const [again, setAgain] = useState(false);
  const askWith = (n: Record<string, string>, p: PackCard) => labAsk(cards.map((c) => ({ id: c.id, label: n[c.id], px: pxOfPack(c) })), pxOfPack(p));
  const before = useMemo(() => ({ check: askWith(start, check), control: askWith(start, control) }), [start]); // eslint-disable-line react-hooks/exhaustive-deps
  const changed = cards.some((c) => names[c.id] !== taughtNames[c.id]);
  const allTrue = cards.every((c) => names[c.id] === c.classId);
  const brokeGood = cards.some((c) => c.tag !== "mislabel" && names[c.id] !== c.classId);
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);

  const rerun = () => {
    const a = { check: askWith(taughtNames, check), control: askWith(taughtNames, control) };
    setAfter(a);
    const fixed = cards.every((c) => taughtNames[c.id] === c.classId) && a.check?.answer === check.classId && a.control?.answer === control.classId;
    if (fixed) {
      ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "label-fix", data: { renamed: cards.filter((c) => taughtNames[c.id] !== start[c.id]).map((c) => c.id), before, after: a } }));
      setAgain(false);
    }
  };
  const view = saved && !again;
  const sd = saved?.data as { before: typeof before; after: { check: NonNullable<ReturnType<typeof labAsk>>; control: NonNullable<ReturnType<typeof labAsk>> } } | undefined;
  const wrongCard = cards.find((c) => c.tag === "mislabel")!;
  const at: 0 | 1 | 2 = view ? 2 : shown ? 1 : 0;
  return (
    <Frame title="Repair the practice copy" who="Practice copy. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {view && sd ? (
        <>
          <section className="hb-panel" data-testid="hb-label-fix-saved-evidence">
            <h3>The card behind the wrong answer</h3>
            <div className="hb-runrow">
              <Thumb px={pxOfPack(wrongCard)} doodle={wrongCard.doodle} size={60} label="Teaching card whose name was wrong" />
              <span>It is {nameOf(classes, wrongCard.classId)}. Its name changed from <strong>{nameOf(classes, start[wrongCard.id])}</strong> to <strong>{nameOf(classes, wrongCard.classId)}</strong>.</span>
            </div>
          </section>
          <div className="hb-compare">
            {(["before", "after"] as const).map((k) => (
              <div key={k} className="hb-side">
                <h3>{k === "before" ? "Before the repair" : "After the repair"}</h3>
                <div className="hb-runrow"><Thumb px={pxOfPack(check)} doodle={check.doodle} size={44} label="Rocket check drawing" /><span>Check: <strong>{nameOf(classes, sd[k].check?.answer)}</strong></span></div>
                <div className="hb-runrow"><Thumb px={pxOfPack(control)} doodle={control.doodle} size={44} label="Robot control drawing" /><span>Control: <strong>{nameOf(classes, sd[k].control?.answer)}</strong></span></div>
              </div>
            ))}
          </div>
          <Note tone="ok">The wrong name travelled into the answer. Fixing the name and teaching again fixed the check, and the control stayed right.</Note>
          <button type="button" className="hb-link" onClick={() => { setAgain(true); setNames(start); setTaughtNames(start); setShown(false); setAfter(null); }}>Do the repair again</button>
        </>
      ) : (
        <div className="hb-split">
          <section className="hb-panel">
            <h3>The check drawing</h3>
            <Thumb px={pxOfPack(check)} doodle={check.doodle} size={120} label="Check drawing: a rocket" />
            <p>It is a <strong>rocket</strong>. The practice copy said <strong>{nameOf(classes, before.check?.answer)}</strong>.</p>
            {!shown ? (
              <BandButton testId="hb-show-nearest" onClick={() => setShown(true)}>Show the closest example</BandButton>
            ) : (
              <>
                <Note>The closest example is marked. Check its name against its drawing.</Note>
                {/* Teach only while a name changed, Run once it is taught: one forward action, in the band */}
                {changed
                  ? <BandButton primary={false} testId="hb-fix-teach" onClick={() => { setTaughtNames(names); setAfter(null); }}>Teach the practice copy</BandButton>
                  : <BandButton testId="hb-fix-rerun" onClick={rerun}>Run the check and the control</BandButton>}
                {after && (
                  <Note tone={after.check?.answer === check.classId && after.control?.answer === control.classId && allTrue ? "ok" : "warn"}>
                    Check drawing: {nameOf(classes, after.check?.answer)}. Control drawing (a robot): {nameOf(classes, after.control?.answer)}.
                    {brokeGood ? " One card's name no longer fits its drawing." : after.check?.answer !== check.classId ? " Still wrong: look at the closest example again." : ""}
                  </Note>
                )}
              </>
            )}
          </section>
          <section className="hb-shelf" data-testid="hb-fix-shelf">
            <header><strong>Practice copy's cards</strong><span className="hb-who">prepared</span></header>
            <div className="hb-cards">
              {cards.map((c) => (
                <div key={c.id} className={`hb-card ${shown && c.id === before.check?.nearestId ? "is-focus" : ""}`} data-card={c.id}>
                  <Thumb px={pxOfPack(c)} doodle={c.doodle} size={58} ring={shown && c.id === before.check?.nearestId ? "#7c3aed" : undefined} />
                  {shown && c.id === before.check?.nearestId && <span className="hb-badge is-focus">closest</span>}
                  <div className="hb-row is-tight">
                    {classes.map((k) => <Choice key={k.id} label={k.label} selected={names[c.id] === k.id} disabled={!shown} onClick={() => setNames((n) => ({ ...n, [c.id]: k.id }))} testId={`hb-name-${c.id}-${k.id}`} />)}
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </Frame>
  );
}

/* ─── L1 · My project: begin My Hatch ─────────────────────────────────────── */

function FirstCheck({ ctx, classes }: { ctx: Ctx; classes: HatchClass[] }) {
  const { world } = ctx;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [setId, setSetId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const model = world.latestModel;
  const reserve = () => {
    if (!padReady(strokes) || !name) return;
    const b64 = packPixels(padPixels(strokes));
    const c = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "learner", intent: "test", label: name, b64 }));
    if (!c.ok) { setMsg(c.reason); return; }
    const t = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "my first check", cardIds: [c.id] }));
    if (!t.ok) { setMsg(t.reason); return; }
    setSetId(t.id); setStrokes([]); setName(null); setMsg(null);
  };
  const [fresh, setFresh] = useState(false);
  if (!model) return null;
  if (setId) return <RunPanel ctx={ctx} testSetId={setId} modelId={model.id} caption="Check one new drawing" autoRun onDone={() => setSetId(null)} />;
  const prior = world.testSets.filter((t) => t.lessonId === ctx.lessonId && t.name === "my first check").slice(-1)[0];
  const priorDoneHere = prior && world.runs.some((r) => r.testSetId === prior.id && r.modelId === model.id);
  if (prior && !priorDoneHere && !fresh) {
    return (
      <>
        <RunPanel ctx={ctx} testSetId={prior.id} modelId={model.id} caption={`Check your drawing again on version ${modelNumber(world, model.id)}`} autoRun />
        <button type="button" className="hb-link" onClick={() => setFresh(true)} data-testid="hb-new-check">Or test a new drawing instead</button>
      </>
    );
  }
  return (
    <section className="hb-panel" data-testid="hb-first-check">
      <h3>Test a NEW drawing</h3>
      <p className="hb-hint">Testing does not add it to My Hatch.</p>
      <div className="hb-split">
        <Pad strokes={strokes} setStrokes={setStrokes} label="Draw a test drawing" testId="hb-test-pad" />
        <div className="hb-col">
          <span className="hb-label">What did you draw?</span>
          <NamePick classes={classes} value={name} onPick={setName} prefix="hb-test-name" />
          <BandButton testId="hb-ask-mine" disabled={!padReady(strokes) || !name} hint="Draw it and pick its name first" onClick={reserve}>Ask My Hatch</BandButton>
          {msg && <Note tone="warn">{msg}</Note>}
        </div>
      </div>
    </section>
  );
}

function MyFirst({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const mine = world.teaching.filter((c) => c.source === "learner");
  const has = (k: string) => mine.some((c) => c.currentLabel === k);
  const model = world.latestModel;
  const taught = lessonTaught(world, ctx.lessonId);
  const myRuns = world.runs.filter((r) => r.taskId === taskId && taught.coveringIds.has(r.modelId));
  const lastRun = myRuns[myRuns.length - 1];
  const done = has("rocket") && has("robot") && taught.covered && !!lastRun;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const [adding, setAdding] = useState(false);
  const [checking, setChecking] = useState(false);
  const at: 0 | 1 | 2 = done ? 2 : mine.length ? 1 : 0;
  return (
    <Frame title="Begin My Hatch" who="My Hatch: your own cards, saved for every lesson" at={at} done={done} onAdvance={onAdvance}>
      <Shelf title="My Hatch" who="your cards" cards={myCards(world)} classes={classes} testId="hb-my-shelf"
        footer={<p className="hb-hint">Goal: at least one rocket and one robot. {has("rocket") ? "✓ rocket" : "rocket needed"} · {has("robot") ? "✓ robot" : "robot needed"}</p>} />
      {!(done || (has("rocket") && has("robot") && !!model && !world.stale)) || adding ? <TeachPanel ctx={ctx} classes={classes} /> : <button type="button" className="hb-link" onClick={() => setAdding(true)} data-testid="hb-add-another">Add another card</button>}
      <TeachButton ctx={ctx} />
      {model && !world.stale && (!done || checking) && <FirstCheck ctx={ctx} classes={classes} />}
      {done && !checking && <button type="button" className="hb-link" onClick={() => setChecking(true)} data-testid="hb-check-another">Test another drawing</button>}
      {lastRun && <ReportCard ctx={ctx} runId={lastRun.id} title="Your checked prediction" />}
    </Frame>
  );
}

/* ─── L2 · Try and observe: a mixed Lab queue ─────────────────────────────── */

function MixedQueue({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const queue = packCards("hatch-l2-queue");
  const saved = savedLab(world, taskId, "mixed-queue");
  const savedChoices = (saved?.data as { choices?: Record<string, string> } | undefined)?.choices;
  const [choices, setChoices] = useState<Record<string, string>>(savedChoices ?? {});
  const [tries, setTries] = useState(0);
  const truth = (c: PackCard) => (c.classId === "unclear" ? "aside" : c.classId);
  const allRight = queue.every((c) => choices[c.id] === truth(c));
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  useEffect(() => {
    if (allRight && !saved) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "mixed-queue", data: { choices, wrongTries: tries } }));
  }, [allRight, saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (c: PackCard, v: string) => { if (v !== truth(c)) setTries((t) => t + 1); setChoices((x) => ({ ...x, [c.id]: v })); };
  const at: 0 | 1 | 2 = done ? 2 : Object.keys(choices).length ? 1 : 0;
  return (
    <Frame title="Sort the Lab queue" who="Lab collection: prepared cards, not My Hatch" at={at} done={done} onAdvance={onAdvance}>
      <p className="hb-hint">Name each card by what it shows. If you cannot tell, set it aside.</p>
      <div className="hb-queue" data-testid="hb-queue">
        {queue.map((c, i) => {
          const v = choices[c.id];
          const ok = v === truth(c);
          return (
            <div key={c.id} className="hb-qcard" data-card={c.id}>
              <span className="hb-qn">{i + 1}</span>
              <Thumb px={pxOfPack(c)} doodle={c.doodle} size={78} label={`Queue card ${i + 1}`} />
              <div className="hb-row is-tight">
                {classes.map((k) => <Choice key={k.id} label={`${k.emoji} ${k.label}`} selected={v === k.id} verdict={v === k.id ? (ok ? "correct" : "wrong") : undefined} disabled={done} onClick={() => pick(c, k.id)} testId={`hb-q-${i}-${k.id}`} />)}
                <Choice label="Too unclear: set aside" selected={v === "aside"} verdict={v === "aside" ? (ok ? "correct" : "wrong") : undefined} disabled={done} onClick={() => pick(c, "aside")} testId={`hb-q-${i}-aside`} />
              </div>
              {v && !ok && <Note tone="warn">Look again at the drawing itself, not where it sits in the queue.</Note>}
            </div>
          );
        })}
      </div>
      {done && <Note tone="ok">Three cards named by what they show, one set aside. The unclear card is kept, but it is not a teaching example.</Note>}
    </Frame>
  );
}

/* ─── L2 · Find and repair: a duplicate inflates a claim ──────────────────── */

function Duplicate({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const shelf = packCards("hatch-l2-dupes");
  const checkCard = packCards("hatch-l2-dup-check")[0];
  const saved = savedLab(world, taskId, "duplicate");
  const [again, setAgain] = useState(false);
  const [picked, setPicked] = useState<string[]>([]);
  const [pair, setPair] = useState<[string, string] | null>(null);
  const [verdict, setVerdict] = useState<string | null>(null);
  const [removed, setRemoved] = useState<string | null>(null);
  const [claim, setClaim] = useState<number | null>(null);
  const [retest, setRetest] = useState<ReturnType<typeof labAsk>>(null);
  const live = shelf.filter((c) => c.id !== removed);
  const ask = (cs: PackCard[]) => labAsk(cs.map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) })), pxOfPack(checkCard));
  const first = useMemo(() => ask(shelf), []); // eslint-disable-line react-hooks/exhaustive-deps
  const distinctRobots = new Set(live.filter((c) => c.classId === "robot").map((c) => packPixels(pxOfPack(c)))).size;
  const claimOk = claim === distinctRobots && !!removed;
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const compare = () => {
    if (picked.length !== 2) return;
    const [a, b] = picked.map((id) => shelf.find((c) => c.id === id)!);
    const same = packPixels(pxOfPack(a)) === packPixels(pxOfPack(b));
    setVerdict(same ? "The same drawing, pixel for pixel." : "These two are different drawings.");
    if (same) setPair([a.id, b.id]);
    setPicked([]);
  };
  const doRetest = () => {
    const r = ask(live);
    setRetest(r);
    if (claimOk && r) {
      ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "duplicate", data: { removed, claim, before: first, after: r } }));
      setAgain(false);
    }
  };
  const sd = saved?.data as { removed: string; claim: number; before: NonNullable<ReturnType<typeof labAsk>>; after: NonNullable<ReturnType<typeof labAsk>> } | undefined;
  const removedCard = shelf.find((c) => c.id === sd?.removed);
  const keptTwin = removedCard && shelf.find((c) => c.id !== removedCard.id && packPixels(pxOfPack(c)) === packPixels(pxOfPack(removedCard)));
  const view = saved && !again;
  const at: 0 | 1 | 2 = view ? 2 : pair ? 1 : 0;
  return (
    <Frame title="Check the shelf's claim" who="Practice shelf. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {view && sd ? (
        <>
          <section className="hb-panel" data-testid="hb-dup-saved-evidence">
            <h3>One drawing, two cards</h3>
            <div className="hb-row">
              {removedCard && <div className="hb-card"><Thumb px={pxOfPack(removedCard)} doodle={removedCard.doodle} size={64} label="The duplicate card removed" /><span className="hb-card-name">Removed copy</span></div>}
              {keptTwin && <div className="hb-card"><Thumb px={pxOfPack(keptTwin)} doodle={keptTwin.doodle} size={64} label="The identical card kept" /><span className="hb-card-name">Same drawing kept</span></div>}
            </div>
            <p className="hb-hint">Two cards did not give Hatch two different robot forms.</p>
          </section>
          <div className="hb-compare">
            <div className="hb-side"><h3>Before</h3><p>Shelf claim: <strong>{sd.claim + 1} different robots</strong></p><p>Check drawing: <strong>{nameOf(classes, sd.before.answer)}</strong></p></div>
            <div className="hb-side"><h3>After removing the copy</h3><p>Honest count: <strong>{sd.claim} different robots</strong></p><p>Same check drawing: <strong>{nameOf(classes, sd.after.answer)}</strong></p></div>
          </div>
          <Note tone="ok">The count changed. The answer did not have to.</Note>
          <button type="button" className="hb-link" onClick={() => { setAgain(true); setPicked([]); setPair(null); setVerdict(null); setRemoved(null); setClaim(null); setRetest(null); }}>Do it again</button>
        </>
      ) : (
        <>
          <div className="hb-claimbar"><strong>The shelf says:</strong> “Four different robot examples.” · Check drawing: Practice Hatch says {nameOf(classes, first?.answer)}</div>
          <Shelf title="Practice shelf" who="prepared" classes={classes} testId="hb-dup-shelf"
            cards={live.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId, tone: pair?.includes(c.id) ? "warn" as const : undefined, badge: pair?.includes(c.id) ? "same drawing" : undefined }))}
            selected={picked}
            onTap={removed ? undefined : (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)))} />
          {!removed && !pair && <BandButton primary={false} testId="hb-compare" bandLabel="Compare the two cards" disabled={picked.length !== 2} hint="Pick two cards first" onClick={compare}>Compare the two picked cards</BandButton>}
          {pair && !removed && <BandHint>Remove one copy first</BandHint>}
          {!removed && verdict && <div className="hb-row"><Note tone={pair ? "ok" : "info"}>{verdict}</Note></div>}
          {pair && !removed && (
            <div className="hb-row">
              <span className="hb-label">Remove one copy:</span>
              {pair.map((id, i) => <button key={id} type="button" className="hb-btn" onClick={() => setRemoved(id)} data-testid={`hb-remove-${i}`}>Remove copy {i + 1}</button>)}
            </div>
          )}
          {removed && (
            <section className="hb-panel">
              <span className="hb-label">Fix the claim: how many DIFFERENT robot examples are on the shelf now?</span>
              <div className="hb-row">
                {[2, 3, 4].map((n) => <Choice key={n} label={String(n)} selected={claim === n} verdict={claim === n ? (n === distinctRobots ? "correct" : "wrong") : undefined} onClick={() => setClaim(n)} testId={`hb-claim-${n}`} />)}
              </div>
              <BandButton testId="hb-retest" bandLabel="Teach and test again" disabled={!claimOk} hint="Fix the claim first" onClick={doRetest}>Teach and test the check drawing again</BandButton>
              {retest && <Note tone="ok">Practice Hatch says {nameOf(classes, retest.answer)}.</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/* ─── L2 · My project: continue My Hatch ──────────────────────────────────── */

function legacyCards(): BlipCard[] {
  const st = useStore.getState();
  const out: BlipCard[] = [];
  for (const id of BLIP_LESSON_IDS) {
    const p = st.projects[id] as { aiStudioDrawings?: BlipCard[] } | undefined;
    out.push(...(st.blipCarry[id]?.aiStudioDrawings ?? []), ...(p?.aiStudioDrawings ?? []));
  }
  const seen = new Set<string>();
  return out.filter((c) => ["rocket", "robot", "donut"].includes(c.classId) && !seen.has(c.b64) && (seen.add(c.b64), true));
}

function Recovery({ ctx }: { ctx: Ctx }) {
  const { world, classes, lessonId, taskId } = ctx;
  const [looking, setLooking] = useState(false);
  const legacy = useMemo(() => legacyCards(), [world]); // eslint-disable-line react-hooks/exhaustive-deps
  const look = async () => { setLooking(true); try { await useStore.getState().loadBlipCarry(lessonId); } finally { setLooking(false); } };
  return (
    <section className="hb-panel is-recovery" data-testid="hb-recovery">
      <BandHint>Choose what to do first</BandHint>
      <h3>Your Lesson 1 cards are not on this screen</h3>
      <p>Nothing has been replaced. Choose what to do.</p>
      <div className="hb-row">
        <button type="button" className="hb-btn" onClick={look} disabled={looking} data-testid="hb-look-again">{looking ? "Looking…" : "Look for my cards again"}</button>
        <button type="button" className="hb-btn" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "fresh-start", data: {} }))} data-testid="hb-fresh-start">Start My Hatch here</button>
      </div>
      {legacy.length > 0 && (
        <>
          <span className="hb-label">Older drawings found on this device. Bring back only the ones you made:</span>
          <div className="hb-cards">
            {legacy.slice(0, 12).map((c, i) => {
              const px = pxOfB64(c.b64);
              const back = [...world.cards.values()].some((x) => x.b64 === c.b64 && !x.removed);
              return (
                <div key={i} className="hb-card">
                  <Thumb px={px} size={52} /><span className="hb-card-name">{emojiOf(classes, c.classId)} {nameOf(classes, c.classId)}</span>
                  <button type="button" className="hb-link" disabled={back} onClick={() => ctx.apply((l, w) => L.importLegacyHatchCard(l, w, c))} data-testid={`hb-bring-${i}`}>{back ? "brought back" : "Bring back"}</button>
                </div>
              );
            })}
          </div>
        </>
      )}
    </section>
  );
}

function CrewCandidates({ ctx }: { ctx: Ctx }) {
  const { world, classes } = ctx;
  const crew = packCards("hatch-l2-crew");
  const reviewed = new Set([...world.cards.values()].filter((c) => c.pack?.id === "hatch-l2-crew").map((c) => c.pack!.cardId));
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const decide = (c: PackCard, keep: boolean, reason: string) => {
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "prepared", intent: "teach", label: name, b64: packPixels(pxOfPack(c)), pack: { id: "hatch-l2-crew", cardId: c.id } }));
    if (!r.ok) { setMsg(r.reason); return; }
    const e = ctx.apply((l, w) => L.editHatchCard(l, w, { cardId: r.id, kind: keep ? "include" : "exclude", reason }));
    if (!e.ok) { setMsg(e.reason); return; }
    setOpen(null); setName(null); setMsg(null);
  };
  const left = crew.filter((c) => !reviewed.has(c.id));
  if (!left.length) return null;
  return (
    <section className="hb-panel" data-testid="hb-crew">
      <h3>Crew suggestions to review</h3>
      <p className="hb-hint">Crew cards are prepared. If you keep one, My Hatch says it is a crew card.</p>
      <div className="hb-row">
        {left.map((c) => (
          <div key={c.id} className={`hb-card ${open === c.id ? "is-selected" : ""}`}>
            <Thumb px={pxOfPack(c)} doodle={c.doodle} size={64} label="Crew suggestion" />
            {open === c.id ? (
              <div className="hb-col">
                <NamePick classes={classes} value={name} onPick={setName} prefix={`hb-crew-name-${c.id}`} />
                <div className="hb-row">
                  {KEEP_REASONS.map((r) => <button key={r} type="button" className="hb-reason" disabled={!name} onClick={() => decide(c, true, r)}>Keep: {r}</button>)}
                </div>
                <div className="hb-row">
                  {ASIDE_REASONS.map((r) => <button key={r} type="button" className="hb-reason" onClick={() => decide(c, false, r)} data-testid={`hb-crew-aside-${r.split(" ").slice(-1)[0]}`}>Set aside: {r}</button>)}
                </div>
              </div>
            ) : <button type="button" className="hb-btn" onClick={() => { setOpen(c.id); setName(null); }} data-testid={`hb-crew-open-${c.id}`}>Review</button>}
          </div>
        ))}
      </div>
      {msg && <Note tone="warn">{msg}</Note>}
    </section>
  );
}

function MyCollection({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, lessonId, taskId } = ctx;
  const fromL1 = world.myHatch.some((c) => c.lessonId === BLIP_LESSON_IDS[0]);
  const freshStart = world.labs.some((x) => x.lessonId === lessonId && x.kind === "fresh-start");
  const hereCards = world.myHatch.some((c) => c.lessonId === lessonId);
  const needRecovery = !fromL1 && !freshStart && !hereCards;
  const per = (k: string) => world.teaching.filter((c) => c.currentLabel === k).length;
  const learnerDonut = world.teaching.some((c) => c.currentLabel === "donut" && c.source === "learner");
  const edits = [...world.cards.values()];
  const keptHere = edits.some((c) => c.lessonId === lessonId && c.included && c.includeReason);
  const asideHere = edits.some((c) => c.lessonId === lessonId && !c.included && !c.removed && c.excludeReason);
  const done = !needRecovery && classes.every((k) => per(k.id) >= 2) && learnerDonut && keptHere && asideHere && !!world.latestModel && lessonTaught(world, lessonId).covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  void taskId;
  const at: 0 | 1 | 2 = done ? 2 : hereCards ? 1 : 0;
  return (
    <Frame title="Grow My Hatch" who="My Hatch: your own cards, carried from Lesson 1" at={at} done={done} onAdvance={onAdvance}>
      {needRecovery ? <Recovery ctx={ctx} /> : (
        <>
          <Shelf title="My Hatch collection" who="teaching cards and set-aside cards" cards={myCards(world)} classes={classes} testId="hb-my-shelf"
            footer={<p className="hb-hint">Target: 2 of each. {classes.map((k) => `${k.emoji} ${per(k.id)}/2`).join(" · ")} · a donut you drew {learnerDonut ? "✓" : "needed"} · one kept and one set aside with a reason {keptHere && asideHere ? "✓" : "needed"}</p>} />
          <TeachPanel ctx={ctx} classes={classes} review />
          <CrewCandidates ctx={ctx} />
          <TeachButton ctx={ctx} />
        </>
      )}
    </Frame>
  );
}

/* ─── L3 · Try and observe: reserve a fair test ───────────────────────────── */

function ReserveTest({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const model = world.latestModel;
  const sealedIds = new Set(world.testSets.flatMap((s) => s.cardIds));
  const pending = world.tests.filter((c) => !sealedIds.has(c.id) && c.lessonId === ctx.lessonId);
  const mySets = world.testSets.filter((s) => s.lessonId === ctx.lessonId && s.role === "check");
  const set = mySets[mySets.length - 1];
  const runs = world.runs.filter((r) => r.taskId === taskId);
  const lastRun = runs[runs.length - 1];
  const done = !!lastRun;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const per = (k: string) => pending.filter((c) => c.currentLabel === k).length;
  const full = classes.every((k) => per(k.id) >= 2);
  const reserve = () => {
    if (!padReady(strokes) || !name) return;
    if (per(name) >= 2) { setMsg(`You already have two ${nameOf(classes, name).toLowerCase()} drawings.`); return; }
    const b64 = packPixels(padPixels(strokes));
    if (pending.some((c) => c.b64 === b64) || testedHashes(world).has(cardHash(b64))) { setMsg("You already have this exact drawing. Draw a new one."); return; }
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "learner", intent: "test", label: name, b64 }));
    if (!r.ok) { setMsg(r.reason); return; }
    setStrokes([]); setName(null); setMsg(null);
  };
  const seal = () => {
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "my test set", cardIds: pending.map((c) => c.id) }));
    if (!r.ok) setMsg(r.reason);
  };
  const usePrepared = () => {
    const ids: string[] = [];
    for (const c of packCards("hatch-l3-fallback")) {
      const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "prepared", intent: "test", label: c.classId, b64: packPixels(pxOfPack(c)), pack: { id: "hatch-l3-fallback", cardId: c.id } }));
      if (r.ok) ids.push(r.id);
    }
    const t = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "the prepared test tray", cardIds: ids }));
    if (!t.ok) setMsg(t.reason);
  };
  const at: 0 | 1 | 2 = done ? 2 : set ? 1 : 0;
  return (
    <Frame title="A fair test for My Hatch" who="Test drawings stay out of teaching" at={at} done={done} onAdvance={onAdvance}>
      {!model ? (
        <>
          <Note tone="warn">My Hatch has no taught version on this screen yet. Add a card of each kind and teach it first. Nothing is replaced.</Note>
          <Shelf title="My Hatch" who="your cards" cards={myCards(world)} classes={classes} />
          <TeachPanel ctx={ctx} classes={classes} />
          <TeachButton ctx={ctx} />
        </>
      ) : !set ? (
        <>
          <PendingTests ctx={ctx} title="Reserved test drawings" who="never taught · tap one to take it out" badge="test" testId="hb-reserved" cards={pending}
            footer={<p className="hb-hint">Two of each. {classes.map((k) => `${k.emoji} ${per(k.id)}/2`).join(" · ")}</p>} />
          {!full && (
            <section className="hb-panel">
              <h3>Draw a NEW test drawing</h3>
              <div className="hb-split">
                <Pad strokes={strokes} setStrokes={setStrokes} label="Draw a test drawing" testId="hb-reserve-pad" />
                <div className="hb-col">
                  <span className="hb-label">What is it?</span>
                  <NamePick classes={classes} value={name} onPick={setName} prefix="hb-reserve-name" />
                  <button type="button" className="hb-btn is-primary" disabled={!padReady(strokes) || !name} onClick={reserve} data-testid="hb-reserve">Reserve it for testing</button>
                </div>
              </div>
            </section>
          )}
          {msg && <Note tone="warn">{msg}</Note>}
          <div className="hb-row">
            <BandButton testId="hb-seal" disabled={!full} hint="Reserve two of each kind first" onClick={seal}>Seal my test set</BandButton>
            <button type="button" className="hb-link" onClick={usePrepared} data-testid="hb-use-prepared">Use the prepared test tray instead</button>
          </div>
        </>
      ) : (
        <>
          {(!lastRun || lastRun.testSetId !== set.id) && <RunPanel ctx={ctx} testSetId={set.id} modelId={model.id} predict caption={`Test ${set.name}`} />}
          {lastRun && <ReportCard ctx={ctx} runId={lastRun.id} />}
        </>
      )}
    </Frame>
  );
}

/* ─── L3 · My project: two versions, one test set, one fresh check ────────── */

function CompareVersions({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const { set, baseRun, keep, control, currentRun, compared, freshRun, binding, sharedMatches } = comparisonEvidence(world, lessonId, taskId);
  const baseModel = baseRun?.modelId;
  const latest = world.latestModel;
  const newerRun = currentRun?.modelId !== baseModel ? currentRun : undefined;
  const misses = baseRun ? baseRun.items.filter((i) => i.status === "scored" && i.predicted !== i.expected) : [];
  const [weak, setWeak] = useState<string | null>(null);
  const done = !!set && compared && !!control && !!freshRun && !!latest && lessonTaught(world, lessonId).covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const at: 0 | 1 | 2 = done ? 2 : compared ? 1 : 0;
  if (!set || !baseRun || !baseModel) {
    return (
      <Frame title="Compare two versions" who="My Hatch" at={0} done={false} onAdvance={onAdvance}>
        <Note tone="warn">This step needs the test set you ran in the step before. Go back to “A fair test for My Hatch”.</Note>
      </Frame>
    );
  }
  const items = set.cardIds;
  const answer = (runId: string | undefined, cardId: string) => world.runs.find((r) => r.id === runId)?.items.find((i) => i.cardId === cardId);
  const bothMatched = sharedMatches;
  const controlId = (control?.data as { cardId?: string } | undefined)?.cardId;
  return (
    <Frame title="Compare two versions" who="My Hatch: the same test drawings on both versions" at={at} done={done} onAdvance={onAdvance}>
      <ReportCard ctx={ctx} runId={baseRun.id} title={`Before: version ${modelNumber(world, baseModel)}`} />
      {!compared && (
        <section className="hb-panel">
          <h3>Choose what to do</h3>
          {misses.length > 0 ? (
            <>
              <span className="hb-label">Pick a weakness: a drawing My Hatch got wrong.</span>
              <div className="hb-row">
                {misses.map((m) => {
                  const c = world.cards.get(m.cardId);
                  return c ? <button key={m.cardId} type="button" className={`hb-card ${weak === m.cardId ? "is-selected" : ""}`} aria-pressed={weak === m.cardId} onClick={() => setWeak(m.cardId)} data-testid="hb-weak"><Thumb px={pxOfB64(c.b64)} size={52} /><span className="hb-card-name">It is {nameOf(classes, m.expected)} · said {nameOf(classes, m.predicted)}</span></button> : null;
                })}
              </div>
            </>
          ) : (
            <>
              <Note>{baseRun.items.some(i => i.status === "scored") ? "Every scored drawing matched. You can keep My Hatch as it is." : "None of these drawings could be scored. Keep this version and check clearer drawings next."}</Note>
              {!keep && <BandButton primary={false} testId="hb-keep-unchanged" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "keep-unchanged", data: binding }))}>Keep My Hatch as it is</BandButton>}
            </>
          )}
          {weak && (
            <>
              <p className="hb-hint">Add a DIFFERENT teaching example of that kind, then teach.</p>
              <Shelf title="My Hatch" who="your cards" cards={myCards(world)} classes={classes} />
              <TeachPanel ctx={ctx} classes={classes} />
              <TeachButton ctx={ctx} />
            </>
          )}
          {latest && (latest.id !== baseModel || keep) && !world.stale && (
            <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Run version ${modelNumber(world, latest.id)} on the SAME ${items.length} drawings`} />
          )}
        </section>
      )}
      {compared && (
        <>
          <section className="hb-panel" data-testid="hb-side-by-side">
            <h3>{newerRun ? "Same drawings, two versions" : "Same drawings, same version, run again"}</h3>
            <div className="hb-rows">
              {items.map((id, i) => {
                const c = world.cards.get(id);
                const a = answer(baseRun.id, id), b = answer(currentRun?.id, id);
                const isControl = controlId === id;
                return (
                  <div key={id} className={`hb-runrow ${isControl ? "is-focus" : ""}`}>
                    {c && <Thumb px={pxOfB64(c.b64)} size={44} label={`Test drawing ${i + 1}`} />}
                    <span>It is {nameOf(classes, a?.expected)}</span>
                    <span>v{modelNumber(world, baseModel)}: <strong>{nameOf(classes, a?.predicted)}</strong></span>
                    <span>v{modelNumber(world, currentRun?.modelId ?? "")}: <strong>{nameOf(classes, b?.predicted)}</strong></span>
                    {!control && bothMatched.includes(id) && <button type="button" className="hb-link" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, cardId: id } }))} data-testid={`hb-control-${i}`}>Inspect as a control</button>}
                    {isControl && <span className="hb-badge is-ok">control: matched in both</span>}
                  </div>
                );
              })}
            </div>
            {!control && bothMatched.length === 0 && <>
              <Note>No drawing matched in both runs. Record that result; do not invent a successful control.</Note>
              <BandButton primary={false} testId="hb-control-none" bandLabel="Record: none matched" onClick={() => ctx.apply(l => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, noSharedMatch: true } }))}>Record: none matched both times</BandButton>
            </>}
            {!control && bothMatched.length > 0 && <Note>{newerRun ? "Pick one drawing that matched in BOTH versions as your control. A change you made should not break it." : "Pick one drawing that matched both times as your control. Nothing changed, so it should match again."}</Note>}
          </section>
          {currentRun && <ReportCard ctx={ctx} runId={currentRun.id} title="After" />}
          {control && <FreshCheck ctx={ctx} done={!!freshRun} />}
          {freshRun && <ReportCard ctx={ctx} runId={freshRun.id} title="Fresh check" />}
        </>
      )}
    </Frame>
  );
}

function FreshCheck({ ctx, done }: { ctx: Ctx; done: boolean }) {
  const { world, classes, lessonId } = ctx;
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const sealedIds = new Set(world.testSets.flatMap((s) => s.cardIds));
  const pending = world.tests.filter((c) => !sealedIds.has(c.id) && c.lessonId === lessonId);
  const freshSet = world.testSets.filter((s) => s.role === "fresh" && s.lessonId === lessonId && !world.tunedAt.has(s.id)).slice(-1)[0];
  const latest = world.latestModel;
  if (done || !latest) return null;
  if (freshSet) return <RunPanel ctx={ctx} testSetId={freshSet.id} modelId={latest.id} caption="Run the fresh check" />;
  const has = (k: string) => pending.some((c) => c.currentLabel === k);
  const reserve = () => {
    if (!padReady(strokes) || !name) return;
    if (has(name)) { setMsg("One of each kind is enough for this check."); return; }
    const b64 = packPixels(padPixels(strokes));
    if (testedHashes(world).has(cardHash(b64))) { setMsg("You already tested this exact drawing. A fresh check needs a new one."); return; }
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "learner", intent: "test", label: name, b64 }));
    if (!r.ok) { setMsg(r.reason); return; }
    setStrokes([]); setName(null); setMsg(null);
  };
  const seal = () => {
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "fresh check", cardIds: pending.map((c) => c.id), role: "fresh" }));
    if (!r.ok) setMsg(r.reason);
  };
  return (
    <section className="hb-panel" data-testid="hb-fresh">
      <h3>A fresh check: 3 NEW drawings</h3>
      <p className="hb-hint">These have not guided any change, so they can show something new.</p>
      <PendingTests ctx={ctx} title="Fresh drawings" who="never taught, never tested · tap one to take it out" badge="fresh" testId="hb-fresh-shelf" cards={pending} />
      <div className="hb-split">
        <Pad strokes={strokes} setStrokes={setStrokes} label="Draw a fresh drawing" testId="hb-fresh-pad" />
        <div className="hb-col">
          <NamePick classes={classes} value={name} onPick={setName} prefix="hb-fresh-name" />
          <button type="button" className="hb-btn" disabled={!padReady(strokes) || !name} onClick={reserve} data-testid="hb-fresh-add">Reserve it</button>
          <BandButton testId="hb-fresh-seal" disabled={!classes.every((k) => has(k.id))} hint="Reserve one of each kind first" onClick={seal}>Seal the fresh check</BandButton>
          {msg && <Note tone="warn">{msg}</Note>}
        </div>
      </div>
    </section>
  );
}

/* ─── L3 · Find and repair: the report that hid its misses ────────────────── */

function ReportDenominator({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const train = packCards("hatch-l3-practice").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) }));
  const tray = packCards("hatch-l3-practice-tray");
  const rows = useMemo(() => tray.map((c) => ({ card: c, got: labAsk(train, pxOfPack(c))?.answer ?? null })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const matched = rows.filter((r) => r.got === r.card.classId).length;
  const honest = `${matched} out of ${rows.length}`;
  const orders = [rows, [...rows.slice(3), ...rows.slice(0, 3)].reverse()];
  const saved = savedLab(world, taskId, "report-denominator");
  const [round, setRound] = useState(0);
  const [shown, setShown] = useState(false);
  const [pick, setPick] = useState<string | null>(null);
  const [answers, setAnswers] = useState<string[]>([]);
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const options = [`${matched} out of ${matched}`, honest, `${rows.length - matched} out of ${rows.length}`, `${rows.length} out of ${rows.length}`];
  const confirm = () => {
    if (pick !== honest) return;
    const next = [...answers, pick];
    if (round === 0) { setAnswers(next); setRound(1); setShown(false); setPick(null); return; }
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "report-denominator", data: { answers: next, matched, tested: rows.length } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : shown ? 1 : 0;
  const list = orders[round];
  return (
    <Frame title="Fix the practice report" who="Practice report from a prepared Hatch" at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <Note tone="ok">Both reports now say {honest}. Every tested drawing counts, in any order.</Note>
      ) : (
        <>
          <div className="hb-claimbar"><strong>{round === 0 ? "Practice report" : "Practice report, rows in a new order"}:</strong> “{matched} / {matched} matched!”</div>
          <div className="hb-rows" data-testid="hb-practice-rows">
            {list.map((r, i) => {
              const ok = r.got === r.card.classId;
              if (!ok && !shown) return null;
              return (
                <div key={r.card.id} className={`hb-runrow ${ok ? "" : "is-hidden-row"}`} data-row={i}>
                  <Thumb px={pxOfPack(r.card)} doodle={r.card.doodle} size={44} />
                  <span>It is {nameOf(classes, r.card.classId)}</span>
                  <span>Practice Hatch said <strong>{nameOf(classes, r.got)}</strong></span>
                  <span className={`hb-badge ${ok ? "is-ok" : "is-warn"}`}>{ok ? "matched" : "hidden: did not match"}</span>
                </div>
              );
            })}
          </div>
          {!shown ? (
            <BandButton testId="hb-show-hidden" onClick={() => setShown(true)}>Show every tested row</BandButton>
          ) : (
            <section className="hb-panel">
              <span className="hb-label">What is the honest result?</span>
              <div className="hb-row">
                {options.map((o) => <Choice key={o} label={o} selected={pick === o} verdict={pick === o ? (o === honest ? "correct" : "wrong") : undefined} onClick={() => setPick(o)} testId={`hb-honest-${o.replace(/\s/g, "-")}`} />)}
              </div>
              {pick && pick !== honest && <Note tone="warn">Count every drawing that was tested, matched or not.</Note>}
              <BandButton primary={false} testId="hb-honest-ok" bandLabel={round === 0 ? "Fix it, then next report" : undefined} disabled={pick !== honest} hint="Pick the honest result first" onClick={confirm}>{round === 0 ? "Fix it, then try the next report" : "Fix the second report"}</BandButton>
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/* ─── L4 · New Eyes ───────────────────────────────────────────────────────── */

const ARTIST_NAME: Record<HatchArtist, string> = {
  me: "you", "partner-1": "Partner 1", "partner-2": "Partner 2", "partner-3": "Partner 3", "partner-4": "Partner 4",
  "town-set": "the town set", juno: "Juno", vik: "Vik", bo: "Bo",
};
const PARTNERS: HatchArtist[] = ["partner-1", "partner-2", "partner-3", "partner-4"];

/** Somebody else draws one of each, names it first, and the set is sealed
 *  before My Hatch answers. A child on their own uses the TOWN SET, which is
 *  named as prepared drawings and reported descriptively, never as a partner.
 *  `role` "check" is the other-hands tray; "fresh" is L4's later fresh check. */
function OtherHandsPicker({ ctx, role, townPack, setLabel, testIdPrefix }: { ctx: Ctx; role: "check" | "fresh"; townPack: string; setLabel: string; testIdPrefix: string }) {
  const { world, classes, lessonId } = ctx;
  const [artist, setArtist] = useState<HatchArtist | null>(null);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [name, setName] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const sealed = new Set(world.testSets.flatMap((s) => s.cardIds));
  const pending = world.tests.filter((c) => !sealed.has(c.id) && c.lessonId === lessonId && !!c.artist && c.artist !== "me" && c.artist !== "town-set");
  const who = (artist ?? pending[0]?.artist) as HatchArtist | undefined;
  const has = (k: string) => pending.some((c) => c.currentLabel === k);
  const full = classes.every((k) => has(k.id));
  const reserve = () => {
    if (!who || !padReady(strokes) || !name) return;
    if (has(name)) { setMsg("One of each kind is enough."); return; }
    const b64 = packPixels(padPixels(strokes));
    if (pending.some((c) => c.b64 === b64) || testedHashes(world).has(cardHash(b64))) { setMsg("That exact drawing was already used. Draw a new one."); return; }
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "learner", intent: "test", label: name, b64, artist: who }));
    if (!r.ok) { setMsg(r.reason); return; }
    setStrokes([]); setName(null); setMsg(null);
  };
  const seal = () => {
    if (!who) return;
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: `${setLabel}: ${ARTIST_NAME[who]}`, cardIds: pending.map((c) => c.id), role }));
    if (!r.ok) setMsg(r.reason);
  };
  const useTown = () => {
    const ids: string[] = [];
    for (const c of packCards(townPack)) {
      const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "prepared", intent: "test", label: c.classId, b64: packPixels(pxOfPack(c)), pack: { id: townPack, cardId: c.id }, artist: "town-set" }));
      if (r.ok) ids.push(r.id); else { setMsg(r.reason); return; }
    }
    const t = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: `${setLabel}: the town set`, cardIds: ids, role }));
    if (!t.ok) setMsg(t.reason);
  };
  return (
    <section className="hb-panel" data-testid={`${testIdPrefix}-picker`}>
      {!who ? (
        <>
          <h3>Who is drawing?</h3>
          <p className="hb-hint">A partner draws, not you. Pick a partner name; no real names are saved.</p>
          <div className="hb-row">
            {PARTNERS.map((p) => <Choice key={p} label={ARTIST_NAME[p]} selected={artist === p} onClick={() => setArtist(p)} testId={`${testIdPrefix}-artist-${p}`} />)}
          </div>
          <button type="button" className="hb-link" onClick={useTown} data-testid={`${testIdPrefix}-town`}>On my own: use the town set (prepared drawings, not a partner's)</button>
        </>
      ) : (
        <>
          <h3>{ARTIST_NAME[who]}: draw one of each</h3>
          <p className="hb-hint">Say the name BEFORE you draw. The name is saved first, so it cannot change after My Hatch answers.</p>
          <PendingTests ctx={ctx} title={`${ARTIST_NAME[who]}'s drawings`} who="sealed before testing · tap one to take it out" badge={ARTIST_NAME[who]} testId={`${testIdPrefix}-pending`} cards={pending}
            footer={<p className="hb-hint">{classes.map((k) => `${k.emoji} ${has(k.id) ? 1 : 0}/1`).join(" · ")}</p>} />
          {!full && (
            <div className="hb-split">
              <Pad strokes={strokes} setStrokes={setStrokes} label={`${ARTIST_NAME[who]} draws here`} testId={`${testIdPrefix}-pad`} />
              <div className="hb-col">
                <span className="hb-label">Its name (say it first)</span>
                <NamePick classes={classes} value={name} onPick={setName} prefix={`${testIdPrefix}-name`} />
                <button type="button" className="hb-btn" disabled={!padReady(strokes) || !name} onClick={reserve} data-testid={`${testIdPrefix}-reserve`}>Save it for testing</button>
              </div>
            </div>
          )}
          <BandButton testId={`${testIdPrefix}-seal`} disabled={!full} hint="Save one of each kind first" onClick={seal}>{`Seal ${ARTIST_NAME[who]}'s drawings`}</BandButton>
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </section>
  );
}

/** The last test set of a role in this lesson, by name prefix. */
function lessonSet(world: HatchWorld, lessonId: string, role: "check" | "fresh", prefix: string) {
  return world.testSets.filter((s) => s.lessonId === lessonId && s.role === role && s.name.startsWith(prefix)).slice(-1)[0];
}

function OtherHands({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const model = world.latestModel;
  const set = lessonSet(world, lessonId, "check", "other hands");
  const run = set ? world.runs.filter((r) => r.testSetId === set.id && r.taskId === taskId).slice(-1)[0] : undefined;
  const done = !!run;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const at: 0 | 1 | 2 = done ? 2 : set ? 1 : 0;
  const artist = set ? world.cards.get(set.cardIds[0])?.artist : undefined;
  return (
    <Frame title="Other hands" who="Somebody else draws. My Hatch is tested." at={at} done={done} onAdvance={onAdvance}>
      {!model ? (
        <>
          <Note tone="warn">My Hatch has no taught version on this screen yet. Add a card of each kind and teach it first. Nothing is replaced.</Note>
          <Shelf title="My Hatch" who="your cards" cards={myCards(world)} classes={classes} />
          <TeachPanel ctx={ctx} classes={classes} />
          <TeachButton ctx={ctx} />
        </>
      ) : !set ? (
        <OtherHandsPicker ctx={ctx} role="check" townPack="hatch-l4-town" setLabel="other hands" testIdPrefix="hb-oh" />
      ) : (
        <>
          {!run && <RunPanel ctx={ctx} testSetId={set.id} modelId={model.id} predict caption={`Test My Hatch version ${modelNumber(world, model.id)} on ${artist ? ARTIST_NAME[artist] : "these"} drawings`} />}
          {run && <ReportCard ctx={ctx} runId={run.id} title={`Other hands: ${artist ? ARTIST_NAME[artist] : ""}`} />}
          {run && <Note tone="info">This is about these three drawings, by {artist ? ARTIST_NAME[artist] : "this artist"}, on My Hatch version {modelNumber(world, run.modelId)}. Not every drawing they could make.</Note>}
        </>
      )}
    </Frame>
  );
}

/** "Find and repair": a practice report claims "a new artist", but one of its
 *  drawings is a crop of a practice teaching card. Open where each came from,
 *  swap the leaked one for an independent drawing, run again, fix the claim.
 *  All prepared; saved as a labs fact. */
function ProvenanceFix({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "provenance-fix");
  const prac = useMemo(() => packCards("hatch-l4-practice").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) })), []);
  const tray = packCards("hatch-l4-claim");
  const rep = packCards("hatch-l4-replace")[0];
  const [opened, setOpened] = useState<Record<string, boolean>>({});
  const [picked, setPicked] = useState<string | null>(null);
  const [swapped, setSwapped] = useState(false);
  const [rerun, setRerun] = useState(false);
  const [claim, setClaim] = useState<string | null>(null);
  const leaked = tray.find((c) => c.tag?.startsWith("leaked:"))!;
  const source = packCards("hatch-l4-practice").find((c) => c.id === leaked.tag!.slice("leaked:".length))!;
  const now = swapped ? tray.map((c) => (c.id === leaked.id ? rep : c)) : tray;
  const results = (cards: PackCard[]) => cards.map((c) => ({ c, a: labAsk(prac, pxOfPack(c)) }));
  const before = results(tray), after = results(now);
  const nBefore = before.filter((r) => r.a?.answer === r.c.classId).length;
  const nAfter = after.filter((r) => r.a?.answer === r.c.classId).length;
  const claims = [
    { id: "keep", label: `New-artist test: ${nBefore} of 3`, ok: false, why: "That count used a drawing cut from a teaching card. It is not a new artist's drawing." },
    { id: "honest", label: `Practice report: ${nAfter} of 3 on these drawings`, ok: true, why: "Yes. Every drawing is now independent, and the claim says only what was tested." },
    { id: "all", label: "Hatch works for every new artist", ok: false, why: "Three drawings cannot show every artist. Say what was tested." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const finish = (id: string) => {
    setClaim(id);
    if (!claims.find((c) => c.id === id)?.ok) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "provenance-fix", data: { leaked: leaked.id, source: source.id, replacedWith: rep.id, before: nBefore, after: nAfter, claim: claims.find((c) => c.id === id)!.label } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : picked ? 1 : 0;
  const data = saved?.data as { before: number; after: number; claim: string } | undefined;
  return (
    <Frame title="Check the new-artist claim" who="Practice report from a prepared Hatch" at={at} done={done} onAdvance={onAdvance}>
      {data ? (
        <>
          <section className="hb-panel" data-testid="hb-prov-saved-evidence">
            <h3>Why the first report was misleading</h3>
            <div className="hb-runrow">
              <Thumb px={pxOfPack(source)} doodle={source.doodle} size={54} label="Original teaching card" />
              <span>Teaching card</span><span aria-hidden>→</span>
              <Thumb px={pxOfPack(leaked)} doodle={leaked.doodle} size={54} label="The cropped test drawing" />
              <span>Its crop was counted as new.</span>
            </div>
          </section>
          <div className="hb-compare">
            {([{ title: "Before: one drawing leaked", rows: before }, { title: "After: independent replacement", rows: after }] as const).map(({ title, rows }) => (
              <section className="hb-side" key={title}>
                <h3>{title}</h3>
                <div className="hb-rows">
                  {rows.map(({ c, a }) => <div className="hb-runrow" key={c.id}>
                    <Thumb px={pxOfPack(c)} doodle={c.doodle} size={44} label="Practice test drawing" />
                    <span>It is {nameOf(classes, c.classId)} · said <strong>{nameOf(classes, a?.answer)}</strong></span>
                  </div>)}
                </div>
              </section>
            ))}
          </div>
          <Note tone="ok">The score changed from {data.before} of 3 to {data.after} of 3. Honest claim: “{data.claim}”.</Note>
        </>
      ) : (
        <>
          <section className="hb-panel is-claim" data-testid="hb-prov-report">
            <h3>Practice report: “Tested on a NEW artist's drawings. {nBefore} of 3 matched!”</h3>
            <div className="hb-rows">
              {(rerun ? after : before).map(({ c, a }, i) => {
                const isLeak = c.id === leaked.id;
                return (
                  <div key={c.id} className={`hb-runrow ${picked === c.id ? "is-focus" : ""}`}>
                    <Thumb px={pxOfPack(c)} doodle={c.doodle} size={52} label={`Report drawing ${i + 1}`} />
                    <span>It is {nameOf(classes, c.classId)} · Practice Hatch said <strong>{nameOf(classes, a?.answer)}</strong></span>
                    {!opened[c.id] ? (
                      <button type="button" className="hb-link" onClick={() => setOpened((o) => ({ ...o, [c.id]: true }))} data-testid={`hb-prov-open-${i}`}>Where did it come from?</button>
                    ) : isLeak && !swapped ? (
                      <span className="hb-prov">Cut from a teaching card <Thumb px={pxOfPack(source)} doodle={source.doodle} size={40} label="The teaching card it was cut from" /></span>
                    ) : (
                      <span className="hb-prov">Drawn by the new artist</span>
                    )}
                    {opened[c.id] && !swapped && (
                      <Choice label="Not independent" selected={picked === c.id} verdict={picked === c.id ? (isLeak ? "correct" : "wrong") : undefined} onClick={() => setPicked(c.id)} testId={`hb-prov-pick-${i}`} />
                    )}
                  </div>
                );
              })}
            </div>
            {picked && picked !== leaked.id && <Note tone="warn">That one was drawn by the new artist. Open the others: one was cut from a teaching card.</Note>}
          </section>
          {picked === leaked.id && !swapped && (
            <BandButton testId="hb-prov-replace" bandLabel="Swap in an independent drawing" onClick={() => setSwapped(true)}>Swap it for an independent drawing by the new artist</BandButton>
          )}
          {swapped && !rerun && <BandButton testId="hb-prov-rerun" onClick={() => setRerun(true)}>Run the practice Hatch again</BandButton>}
          {rerun && (
            <section className="hb-panel">
              <h3>Now {nAfter} of 3 matched. Which claim is honest?</h3>
              <div className="hb-col">
                {claims.map((c) => <Choice key={c.id} label={c.label} selected={claim === c.id} verdict={claim === c.id ? (c.ok ? "correct" : "wrong") : undefined} onClick={() => finish(c.id)} testId={`hb-prov-claim-${c.id}`} />)}
              </div>
              {claim && <Note tone={claims.find((c) => c.id === claim)!.ok ? "ok" : "warn"}>{claims.find((c) => c.id === claim)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/** "My project": if the other-hands test found a missed style, add a
 *  DIFFERENT example of it, teach, recheck the SAME tray with a control, then a
 *  separate fresh other-hands check. If nothing was missed, say why no change
 *  is needed. Comparison evidence is bound (lib/hatch/comparison). */
function VarietyFix({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const { set, baseRun, keep, control, currentRun, compared, binding, sharedMatches } = comparisonEvidence(world, lessonId, taskId);
  const latest = world.latestModel;
  const [weak, setWeak] = useState<string | null>(null);
  const misses = baseRun ? baseRun.items.filter((i) => i.status === "scored" && i.predicted !== i.expected) : [];
  const freshSet = lessonSet(world, lessonId, "fresh", "fresh other hands");
  const freshRun = freshSet && latest ? world.runs.filter((r) => r.testSetId === freshSet.id && r.modelId === latest.id && r.taskId === taskId).slice(-1)[0] : undefined;
  const freshTown = !!freshSet && world.cards.get(freshSet.cardIds[0])?.artist === "town-set";
  const reason = keep ? (keep.data as { reason?: string }).reason : undefined;
  const keptDone = !!keep && !!reason && misses.length === 0;
  const done = !!set && !!latest && lessonTaught(world, lessonId).covered && (keptDone || (compared && !!control && !!freshRun));
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  if (!set || !baseRun) {
    return (
      <Frame title="Fix a missing style" who="My Hatch" at={0} done={false} onAdvance={onAdvance}>
        <Note tone="warn">This step needs the other-hands test from before. Go back to “Other hands”.</Note>
      </Frame>
    );
  }
  const at: 0 | 1 | 2 = done ? 2 : compared || keep ? 1 : 0;
  const answer = (runId: string | undefined, cardId: string) => world.runs.find((r) => r.id === runId)?.items.find((i) => i.cardId === cardId);
  const controlId = (control?.data as { cardId?: string } | undefined)?.cardId;
  const KEEP_WHY = ["All three matched, so nothing is missing on these drawings", "I will test more drawings before changing anything"];
  return (
    <Frame title="Fix a missing style" who="My Hatch: same other-hands drawings, then fresh ones" at={at} done={done} onAdvance={onAdvance}>
      <ReportCard ctx={ctx} runId={baseRun.id} title={`Before: version ${modelNumber(world, baseRun.modelId)}`} />
      {misses.length === 0 ? (
        <section className="hb-panel">
          <h3>Nothing was missed on these drawings</h3>
          <p className="hb-hint">Say why no change is needed now.</p>
          <div className="hb-col">
            {KEEP_WHY.map((w, i) => <Choice key={w} label={w} selected={reason === w} onClick={() => !keep && ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "keep-unchanged", data: { ...binding, reason: w } }))} testId={`hb-vf-why-${i}`} />)}
          </div>
          {keep && <Note tone="ok">Saved. My Hatch stays as it is, and the reason is in your record.</Note>}
        </section>
      ) : !compared ? (
        <section className="hb-panel">
          <h3>Pick a drawing My Hatch missed</h3>
          <div className="hb-row">
            {misses.map((m) => {
              const c = world.cards.get(m.cardId);
              return c ? <button key={m.cardId} type="button" className={`hb-card ${weak === m.cardId ? "is-selected" : ""}`} aria-pressed={weak === m.cardId} onClick={() => setWeak(m.cardId)} data-testid="hb-vf-weak"><Thumb px={pxOfB64(c.b64)} size={52} /><span className="hb-card-name">It is {nameOf(classes, m.expected)} · said {nameOf(classes, m.predicted)}</span></button> : null;
            })}
          </div>
          {weak && (
            <>
              <p className="hb-hint">Draw a DIFFERENT {nameOf(classes, world.cards.get(weak)?.currentLabel).toLowerCase()} in that style and teach it. Never teach the test drawing itself.</p>
              <TeachPanel ctx={ctx} classes={classes} />
              <TeachButton ctx={ctx} />
            </>
          )}
          {latest && latest.id !== baseRun.modelId && !world.stale && (
            <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Run version ${modelNumber(world, latest.id)} on the SAME other-hands drawings`} />
          )}
        </section>
      ) : (
        <>
          <section className="hb-panel" data-testid="hb-vf-side-by-side">
            <h3>Same drawings, two versions</h3>
            <div className="hb-rows">
              {set.cardIds.map((id, i) => {
                const c = world.cards.get(id);
                const a = answer(baseRun.id, id), b = answer(currentRun?.id, id);
                return (
                  <div key={id} className={`hb-runrow ${controlId === id ? "is-focus" : ""}`}>
                    {c && <Thumb px={pxOfB64(c.b64)} size={44} label={`Other-hands drawing ${i + 1}`} />}
                    <span>It is {nameOf(classes, a?.expected)}</span>
                    <span>v{modelNumber(world, baseRun.modelId)}: <strong>{nameOf(classes, a?.predicted)}</strong></span>
                    <span>v{modelNumber(world, currentRun?.modelId ?? "")}: <strong>{nameOf(classes, b?.predicted)}</strong></span>
                    {!control && sharedMatches.includes(id) && <button type="button" className="hb-link" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, cardId: id } }))} data-testid={`hb-vf-control-${i}`}>Inspect as a control</button>}
                    {controlId === id && <span className="hb-badge is-ok">control: matched in both</span>}
                  </div>
                );
              })}
            </div>
            {!control && sharedMatches.length === 0 && (
              <>
                <Note>No drawing matched in both runs. Record that; do not invent a successful control.</Note>
                <BandButton primary={false} testId="hb-vf-control-none" bandLabel="Record: none matched" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, noSharedMatch: true } }))}>Record: none matched both times</BandButton>
              </>
            )}
            {!control && sharedMatches.length > 0 && <Note>Pick a drawing that matched in BOTH versions. Your change should not break it.</Note>}
          </section>
          {currentRun && <ReportCard ctx={ctx} runId={currentRun.id} title="After: the same drawings, a repair check" />}
          {control && !freshSet && (
            <>
              <Note>A partner's NEW drawings make a fresh check. The town set is prepared practice: it is reported as that, never as a fresh test.</Note>
              <OtherHandsPicker ctx={ctx} role="fresh" townPack="hatch-l4-town-fresh" setLabel="fresh other hands" testIdPrefix="hb-vf-fresh" />
            </>
          )}
          {control && freshSet && latest && !freshRun && <RunPanel ctx={ctx} testSetId={freshSet.id} modelId={latest.id} caption={freshTown ? `Run version ${modelNumber(world, latest.id)} on more town-set drawings (prepared practice)` : "Run the fresh other-hands check"} />}
          {freshRun && <ReportCard ctx={ctx} runId={freshRun.id} title={hatchSecondCheckLabel(hatchReport(world, freshRun.id)?.claim ?? "descriptive", freshTown)} />}
        </>
      )}
    </Frame>
  );
}

/* ─── L5 · Break and Repair ───────────────────────────────────────────────── */

type CopyCard = { id: string; label: string; px: Float32Array };
type FixedItem = { id: string; expected: string; px: Float32Array; b64?: string; doodle?: Stroke[] };
type RowResult = { id: string; expected: string; got: string | null; nearestId: string | null };

/** The latest fact of a kind anywhere in this lesson (another step may read it). */
function lessonLab(world: HatchWorld, lessonId: string, kind: string) {
  return world.labs.filter((x) => x.lessonId === lessonId && x.kind === kind).slice(-1)[0];
}
/** The fixed test the copy is run on: the child's own L3 test set if this
 *  device has one, else a prepared tray, named as such. */
function fixedTest(world: HatchWorld): { source: "mine" | "prepared"; testSetId?: string; items: FixedItem[] } {
  const set = world.testSets.filter((s) => s.lessonId === "blip-l3-train-test" && s.role === "check").slice(-1)[0];
  if (set && set.cardIds.every((id) => world.cards.get(id))) {
    return { source: "mine", testSetId: set.id, items: set.cardIds.map((id) => { const c = world.cards.get(id)!; return { id, expected: set.labels[id], px: pxOfB64(c.b64), b64: c.b64 }; }) };
  }
  return { source: "prepared", items: packCards("hatch-l5-fixed").map((c) => ({ id: c.id, expected: c.classId, px: pxOfPack(c), doodle: c.doodle })) };
}
function copyCardsOf(world: HatchWorld, datasetId: string): CopyCard[] {
  const ds = world.datasets.get(datasetId);
  if (!ds) return [];
  return ds.cardIds.filter((id) => world.cards.get(id)).map((id) => ({ id, label: ds.labels[id], px: pxOfB64(world.cards.get(id)!.b64) }));
}
function runCopy(cards: CopyCard[], items: FixedItem[]): RowResult[] {
  return items.map((it) => { const a = labAsk(cards, it.px); return { id: it.id, expected: it.expected, got: a?.answer ?? null, nearestId: a?.nearestId ?? null }; });
}
/** My Hatch is untouched by anything on these boards: show it, don't promise it. */
function MyHatchUnchanged({ world, copy }: { world: HatchWorld; copy: { modelId: string; fingerprint: string } }) {
  const latest = world.latestModel;
  const fp = latest ? world.datasets.get(latest.datasetId)?.fingerprint : undefined;
  const same = !!latest && latest.id === copy.modelId && fp === copy.fingerprint;
  return same
    ? <Note tone="ok">My Hatch is still version {modelNumber(world, copy.modelId)}, with the same examples. Only the practice copy was changed.</Note>
    : <Note tone="info">My Hatch is now version {latest ? modelNumber(world, latest.id) : 0}: you taught it again in another step. The practice copy never touched it.</Note>;
}

function SandboxSabotage({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const copyFact = savedLab(world, taskId, "practice-copy");
  const sab = savedLab(world, taskId, "sabotage");
  const copy = copyFact?.data as { modelId: string; datasetId: string; fingerprint: string } | undefined;
  const cards = useMemo(() => (copy ? copyCardsOf(world, copy.datasetId) : []), [copy?.datasetId, world]); // eslint-disable-line react-hooks/exhaustive-deps
  const fixed = useMemo(() => fixedTest(world), [world]);
  const [pick, setPick] = useState<string | null>(null);
  const [to, setTo] = useState<string | null>(null);
  const [guess, setGuess] = useState<string | null>(null);
  const done = !!sab;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const makeCopy = () => {
    if (!latest) return;
    const ds = world.datasets.get(latest.datasetId)!;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "practice-copy", data: { modelId: latest.id, datasetId: ds.id, fingerprint: ds.fingerprint } }));
  };
  const run = () => {
    if (!pick || !to || !guess || !copy) return;
    const from = cards.find((c) => c.id === pick)!.label;
    const before = runCopy(cards, fixed.items);
    const after = runCopy(cards.map((c) => (c.id === pick ? { ...c, label: to } : c)), fixed.items);
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "sabotage", data: { copyOf: copy.modelId, fingerprint: copy.fingerprint, damaged: { cardId: pick, from, to }, predicted: guess, source: fixed.source, testSetId: fixed.testSetId ?? null, before, after } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : copy ? 1 : 0;
  const s = sab?.data as { damaged: { cardId: string; from: string; to: string }; predicted: string; before: RowResult[]; after: RowResult[]; source: string } | undefined;
  const changed = s ? s.after.filter((r, i) => r.got !== s.before[i].got).map((r) => r.id) : [];
  return (
    <Frame title="Break a practice copy" who="A labelled copy of My Hatch. Your real Hatch is never touched." at={at} done={done} onAdvance={onAdvance}>
      {!latest ? (
        <Note tone="warn">My Hatch has no taught version on this screen yet. Teach it in an earlier lesson first. Nothing is replaced.</Note>
      ) : !copy ? (
        <section className="hb-panel">
          <h3>Make a practice copy first</h3>
          <p className="hb-hint">Bad labels are tried on a COPY, never on My Hatch.</p>
          <BandButton testId="hb-sab-copy" bandLabel="Make a practice copy" onClick={makeCopy}>{`Make a practice copy of version ${modelNumber(world, latest.id)}`}</BandButton>
        </section>
      ) : !s ? (
        <>
          <MyHatchUnchanged world={world} copy={copy} />
          <Shelf title={`Practice copy of version ${modelNumber(world, copy.modelId)}`} who="tap ONE card to give it a wrong name" classes={classes}
            cards={cards.map((c) => ({ id: c.id, px: c.px, label: c.id === pick && to ? to : c.label, badge: c.id === pick ? "wrong name" : undefined, tone: c.id === pick ? "warn" as const : undefined }))}
            selected={pick ? [pick] : []} onTap={(id) => { setPick(id); setTo(null); }} testId="hb-sab-shelf" />
          {pick && (
            <section className="hb-panel">
              <span className="hb-label">Give it a WRONG name</span>
              <div className="hb-row">
                {classes.filter((k) => k.id !== cards.find((c) => c.id === pick)?.label).map((k) => <Choice key={k.id} label={`${k.emoji} ${k.label}`} selected={to === k.id} onClick={() => setTo(k.id)} testId={`hb-sab-to-${k.id}`} />)}
              </div>
            </section>
          )}
          {to && (
            <section className="hb-panel">
              <span className="hb-label">Predict first: which test drawing might change?</span>
              <p className="hb-hint">{fixed.source === "mine" ? "Your six test drawings from Lesson 3." : "A prepared fixed test (no saved test set on this screen)."}</p>
              <div className="hb-row">
                {fixed.items.map((it, i) => (
                  <button key={it.id} type="button" className={`hb-card ${guess === it.id ? "is-selected" : ""}`} aria-pressed={guess === it.id} onClick={() => setGuess(it.id)} data-testid={`hb-sab-guess-${i}`}>
                    <Thumb px={it.px} doodle={it.doodle} size={44} /><span className="hb-card-name">{emojiOf(classes, it.expected)}</span>
                  </button>
                ))}
                <Choice label="None will change" selected={guess === "none"} onClick={() => setGuess("none")} testId="hb-sab-guess-none" />
              </div>
            </section>
          )}
          <BandButton testId="hb-sab-run" disabled={!pick || !to || !guess} hint={!pick ? "Tap a card to rename first" : !to ? "Pick a wrong name first" : "Predict first"} onClick={run}>Run the copy before and after</BandButton>
        </>
      ) : (
        <>
          <MyHatchUnchanged world={world} copy={copy} />
          <section className="hb-panel" data-testid="hb-sab-result">
            <h3>{nameOf(classes, s.damaged.from)} card renamed {nameOf(classes, s.damaged.to)}: {changed.length ? `${changed.length} answer${changed.length === 1 ? "" : "s"} changed` : "no answer changed"}</h3>
            <div className="hb-rows">
              {s.before.map((b, i) => {
                const a = s.after[i];
                const it = fixed.items.find((x) => x.id === b.id);
                return (
                  <div key={b.id} className={`hb-runrow ${changed.includes(b.id) ? "is-hidden-row" : ""}`}>
                    {it && <Thumb px={it.px} doodle={it.doodle} size={40} />}
                    <span>It is {nameOf(classes, b.expected)}</span>
                    <span>before: <strong>{nameOf(classes, b.got)}</strong></span>
                    <span>after: <strong>{nameOf(classes, a.got)}</strong></span>
                    {changed.includes(b.id) && <span className="hb-badge is-warn">changed</span>}
                  </div>
                );
              })}
            </div>
            <Note tone={changed.length ? "info" : "ok"}>
              {changed.length
                ? `The wrong name travelled to ${changed.length === 1 ? "the drawing" : "drawings"} whose closest example was that card.`
                : "No test drawing had that card as its closest example, so nothing changed on this test. That is a real result: report it."}
              {" "}You predicted {s.predicted === "none" ? "no change" : "one drawing"}{s.predicted !== "none" ? (changed.includes(s.predicted) ? ", and it did change." : ", and it did not change.") : changed.length ? ", but one did." : ", and that was right."}
            </Note>
          </section>
        </>
      )}
    </Frame>
  );
}

function JunkFault({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "junk-fix");
  const pack = packCards("hatch-l5-fault");
  const [chk, ctl] = packCards("hatch-l5-fault-check");
  const junk = pack.find((c) => c.tag === "junk")!;
  const [shown, setShown] = useState(false);
  const [action, setAction] = useState<string | null>(null);
  const [taught, setTaught] = useState(false);
  const toCopy = (cards: PackCard[], label?: (c: PackCard) => string) => cards.map((c) => ({ id: c.id, label: label ? label(c) : c.classId, px: pxOfPack(c) }));
  const dirty = useMemo(() => toCopy(pack), []); // eslint-disable-line react-hooks/exhaustive-deps
  const clean = useMemo(() => toCopy(pack.filter((c) => c.tag !== "junk")), []); // eslint-disable-line react-hooks/exhaustive-deps
  const before = labAsk(dirty, pxOfPack(chk));
  const beforeControl = labAsk(dirty, pxOfPack(ctl));
  const ACTIONS = [
    { id: "remove", label: "Take the junk card out", ok: true, why: "Yes. It is not a robot or anything else, so it does not belong in the copy." },
    { id: "rename", label: "Rename the junk card Rocket", ok: false, why: "It is not a rocket either. A wrong name might change the answer, but it hides the problem instead of fixing it." },
    { id: "more", label: "Add more rocket cards", ok: false, why: "More cards leave the junk in place. It can still be someone's closest example." },
  ];
  const done = !!saved;
  const savedResult = saved?.data as { after: { check: string; control: string } } | undefined;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const after = taught ? { check: labAsk(clean, pxOfPack(chk)), control: labAsk(clean, pxOfPack(ctl)) } : null;
  const save = () => {
    if (!after) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "junk-fix", data: { removed: junk.id, before: { check: before?.answer, nearest: before?.nearestId }, after: { check: after.check?.answer, control: after.control?.answer } } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : shown ? 1 : 0;
  return (
    <Frame title="Find the junk" who="Practice copy. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {savedResult ? (
        <>
          <section className="hb-panel" data-testid="hb-junk-saved-evidence">
            <h3>The cause you removed</h3>
            <div className="hb-runrow"><Thumb px={pxOfPack(junk)} doodle={junk.doodle} size={60} label="Unrelated scribble in the practice copy" /><span>This scribble was filed under <strong>Robot</strong>. It is not a robot.</span></div>
          </section>
          <div className="hb-compare">
            <section className="hb-side"><h3>Before: junk in the copy</h3>
              <div className="hb-runrow"><Thumb px={pxOfPack(chk)} doodle={chk.doodle} size={44} label="Rocket check drawing" /><span>Rocket check: <strong>{nameOf(classes, before?.answer)}</strong></span></div>
              <div className="hb-runrow"><Thumb px={pxOfPack(ctl)} doodle={ctl.doodle} size={44} label="Robot control drawing" /><span>Robot control: <strong>{nameOf(classes, beforeControl?.answer)}</strong></span></div>
            </section>
            <section className="hb-side"><h3>After: junk removed and retested</h3>
              <div className="hb-runrow"><Thumb px={pxOfPack(chk)} doodle={chk.doodle} size={44} label="Same rocket check drawing" /><span>Same check: <strong>{nameOf(classes, savedResult.after.check)}</strong></span></div>
              <div className="hb-runrow"><Thumb px={pxOfPack(ctl)} doodle={ctl.doodle} size={44} label="Same robot control drawing" /><span>Same control: <strong>{nameOf(classes, savedResult.after.control)}</strong></span></div>
            </section>
          </div>
          <Note tone="ok">The rocket is fixed, and the control robot still reads Robot.</Note>
        </>
      ) : (
        <>
          <Shelf title="Practice copy" who="prepared cards" classes={classes}
            cards={pack.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId, badge: shown && c.id === junk.id ? "closest" : action === "remove" && c.id === junk.id ? "taken out" : undefined, tone: shown && c.id === junk.id ? "warn" as const : undefined }))} testId="hb-junk-shelf" />
          <section className="hb-panel">
            <div className="hb-runrow">
              <Thumb px={pxOfPack(chk)} doodle={chk.doodle} size={52} label="The check drawing" />
              <span>It is a <strong>rocket</strong>. The practice copy said <strong>{nameOf(classes, before?.answer)}</strong>.</span>
            </div>
            {!shown && <BandButton testId="hb-junk-show" onClick={() => setShown(true)}>Show its closest example</BandButton>}
            {shown && <Note tone="info">Its closest example is a scribble filed under Robot. It is not a robot, a rocket or a donut.</Note>}
          </section>
          {shown && (
            <section className="hb-panel">
              <span className="hb-label">What will you change?</span>
              <div className="hb-col">
                {ACTIONS.map((a) => <Choice key={a.id} label={a.label} selected={action === a.id} verdict={action === a.id ? (a.ok ? "correct" : "wrong") : undefined} onClick={() => { if (!taught) setAction(a.id); }} testId={`hb-junk-${a.id}`} />)}
              </div>
              {action && <Note tone={ACTIONS.find((a) => a.id === action)!.ok ? "ok" : "warn"}>{ACTIONS.find((a) => a.id === action)!.why}</Note>}
              {action === "remove" && !taught && <BandButton testId="hb-junk-teach" bandLabel="Teach, then run the check" onClick={() => setTaught(true)}>Teach the practice copy, then run the check and the control</BandButton>}
              {action !== "remove" && !taught && <BandHint>Pick the fix that works first</BandHint>}
            </section>
          )}
          {after && (
            <section className="hb-panel">
              <div className="hb-compare">
                <div className="hb-side"><h3>Check drawing</h3><p>It is Rocket. Now: <strong>{nameOf(classes, after.check?.answer)}</strong></p></div>
                <div className="hb-side"><h3>Control drawing</h3><p>It is Robot. Now: <strong>{nameOf(classes, after.control?.answer)}</strong></p></div>
              </div>
              <BandButton testId="hb-junk-save" onClick={save}>Save this repair</BandButton>
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

function SabotageReport({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const sab = lessonLab(world, lessonId, "sabotage");
  const copyFact = lessonLab(world, lessonId, "practice-copy");
  const saved = savedLab(world, taskId, "sabotage-report");
  const [repaired, setRepaired] = useState(false);
  const [reason, setReason] = useState<string | null>(null);
  const [fate, setFate] = useState<string | null>(null);
  const [watch, setWatch] = useState<string | null>(null);
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  if (!sab || !copyFact) {
    return (
      <Frame title="Sabotage report" who="Practice copy" at={0} done={false} onAdvance={onAdvance}>
        <Note tone="warn">This report needs the practice copy you broke before. Go back to “Break a practice copy”.</Note>
      </Frame>
    );
  }
  const s = sab.data as { damaged: { cardId: string; from: string; to: string }; before: RowResult[]; after: RowResult[]; source: string; copyOf: string };
  const copy = copyFact.data as { modelId: string; datasetId: string; fingerprint: string };
  const fixed = fixedTest(world);
  const items = s.before.map((b) => fixed.items.find((x) => x.id === b.id)).filter((x): x is FixedItem => !!x);
  const repairRows = repaired ? runCopy(copyCardsOf(world, copy.datasetId), items) : null;
  const changed = s.after.filter((r, i) => r.got !== s.before[i].got).length;
  const REASONS = changed
    ? [{ id: "travel", label: "The wrong name travelled to drawings whose closest example was that card", ok: true }, { id: "tired", label: "Hatch got tired of the test", ok: false }, { id: "bad", label: "The test drawings were drawn badly", ok: false }]
    : [{ id: "far", label: "No test drawing had that card as its closest example", ok: true }, { id: "tired", label: "Hatch ignored the wrong name on purpose", ok: false }, { id: "bad", label: "Wrong names can never change answers", ok: false }];
  const WATCH = ["A wrong name can travel into answers", "Junk cards can become a closest example", "Change one thing at a time, then check"];
  const v = modelNumber(world, copy.modelId);
  const ok = repaired && !!reason && REASONS.find((r) => r.id === reason)?.ok && !!fate && !!watch;
  const save = () => {
    if (!ok || !repairRows) return;
    const latest = world.latestModel;
    const fp = latest ? world.datasets.get(latest.datasetId)?.fingerprint : null;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "sabotage-report", data: {
      versions: [`My Hatch v${v} (practice copy)`, "copy with one wrong name", "copy repaired"],
      rows: s.before.map((b, i) => ({ id: b.id, expected: b.expected, before: b.got, damaged: s.after[i].got, repaired: repairRows[i]?.got ?? null })),
      reason: REASONS.find((r) => r.id === reason)!.label, copyFate: fate, watchOut: watch,
      myHatch: { modelId: latest?.id ?? null, sameAsCopy: !!latest && latest.id === copy.modelId && fp === copy.fingerprint },
    } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : repaired ? 1 : 0;
  const d = saved?.data as { rows: { id: string; expected: string; before: string; damaged: string; repaired: string }[]; reason: string; copyFate: string; watchOut: string } | undefined;
  const rows = d?.rows ?? s.before.map((b, i) => ({ id: b.id, expected: b.expected, before: b.got, damaged: s.after[i].got, repaired: repairRows?.[i]?.got ?? null }));
  return (
    <Frame title="Sabotage report" who="Same test drawings: before, after damage, after repair" at={at} done={done} onAdvance={onAdvance}>
      <MyHatchUnchanged world={world} copy={copy} />
      <section className="hb-panel" data-testid="hb-rep5-table">
        <h3>Practice copy of version {v} · one {nameOf(classes, s.damaged.from).toLowerCase()} card renamed {nameOf(classes, s.damaged.to)}</h3>
        <div className="hb-rows">
          {rows.map((r) => {
            const it = items.find((x) => x.id === r.id);
            return (
              <div key={r.id} className="hb-runrow">
                {it && <Thumb px={it.px} doodle={it.doodle} size={36} />}
                <span>It is {nameOf(classes, r.expected)}</span>
                <span>before damage: <strong>{nameOf(classes, r.before)}</strong></span>
                <span>after damage: <strong>{nameOf(classes, r.damaged)}</strong></span>
                <span>after repair: <strong>{r.repaired === null ? "not run yet" : nameOf(classes, r.repaired)}</strong></span>
              </div>
            );
          })}
        </div>
        {!repaired && !done && <BandButton testId="hb-rep5-repair" bandLabel="Repair the copy and run again" onClick={() => setRepaired(true)}>Repair the copy: put the right name back, then run again</BandButton>}
      </section>
      {d ? (
        <Note tone="ok">Saved. Reason: “{d.reason}”. Practice copy: {d.copyFate === "discard" ? "discarded" : "kept as a practice example"}. Watch-out note: “{d.watchOut}”.</Note>
      ) : repaired && (
        <>
          <section className="hb-panel">
            <span className="hb-label">Why did the answers do that?</span>
            <div className="hb-col">
              {REASONS.map((r) => <Choice key={r.id} label={r.label} selected={reason === r.id} verdict={reason === r.id ? (r.ok ? "correct" : "wrong") : undefined} onClick={() => setReason(r.id)} testId={`hb-rep5-why-${r.id}`} />)}
            </div>
          </section>
          <section className="hb-panel">
            <span className="hb-label">The practice copy: decide what happens to it</span>
            <div className="hb-row">
              <Choice label="Discard the practice copy" selected={fate === "discard"} onClick={() => setFate("discard")} testId="hb-rep5-discard" />
              <Choice label="Keep the repaired copy as a practice example" selected={fate === "keep"} onClick={() => setFate("keep")} testId="hb-rep5-keep" />
            </div>
          </section>
          <section className="hb-panel">
            <span className="hb-label">A watch-out note for your exhibit</span>
            <div className="hb-col">
              {WATCH.map((w, i) => <Choice key={w} label={w} selected={watch === w} onClick={() => setWatch(w)} testId={`hb-rep5-watch-${i}`} />)}
            </div>
          </section>
          <BandButton testId="hb-rep5-save" disabled={!ok} hint="Answer all three questions first" onClick={save}>Save the sabotage report</BandButton>
        </>
      )}
    </Frame>
  );
}

/* ─── L6 · Who Is Missing? ────────────────────────────────────────────────── */

const STYLE_NAME: Record<string, string> = { boxy: "boxy robots", "round head": "round robots", round: "round robots" };
const styleOf = (c: PackCard) => (c.kind === "round head" ? "round" : c.kind ?? "");
/** matched / tested per style for a prepared practice Hatch. */
function groupScore(prac: CopyCard[], cards: PackCard[]) {
  const out: Record<string, { m: number; t: number; rows: { c: PackCard; got: string | null }[] }> = {};
  for (const c of cards) {
    const g = styleOf(c);
    const got = labAsk(prac, pxOfPack(c))?.answer ?? null;
    out[g] ??= { m: 0, t: 0, rows: [] };
    out[g].t++; if (got === c.classId) out[g].m++;
    out[g].rows.push({ c, got });
  }
  return out;
}
function GroupTable({ groups, classes, testId }: { groups: ReturnType<typeof groupScore>; classes: HatchClass[]; testId: string }) {
  return (
    <div className="hb-compare" data-testid={testId}>
      {Object.entries(groups).map(([g, s]) => (
        <div key={g} className="hb-side">
          <h3>{STYLE_NAME[g] ?? g}: {s.m} out of {s.t} matched</h3>
          <div className="hb-mini">
            {s.rows.map(({ c, got }) => (
              <span key={c.id} className={`hb-minirow ${got === c.classId ? "is-ok" : "is-miss"}`}>
                <Thumb px={pxOfPack(c)} doodle={c.doodle} size={34} />{emojiOf(classes, got)}
              </span>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function StyleCase({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "style-case");
  const shelf = packCards("hatch-l6-case");
  const prac = useMemo(() => shelf.map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const groups = useMemo(() => groupScore(prac, packCards("hatch-l6-case-tests")), [prac]);
  const entries = Object.entries(groups);
  const weaker = entries.reduce((a, b) => (b[1].m / b[1].t < a[1].m / a[1].t ? b : a))[0];
  const [pick, setPick] = useState<string | null>(null);
  const [add, setAdd] = useState<string | null>(null);
  const ADDS = [
    { id: "boxy", label: "A boxy robot example, named Robot", ok: weaker === "boxy", why: "Yes. It gives boxy robots a close example, correctly named." },
    { id: "round", label: "More round robots, the biggest pile", ok: weaker === "round", why: "The shelf already has round robots. Add the style that is missing." },
    { id: "wrong", label: "A boxy robot example, named Rocket", ok: false, why: "That adds a wrong name. A boxy robot is still a Robot." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const choose = (id: string) => {
    setAdd(id);
    const a = ADDS.find((x) => x.id === id)!;
    if (a.ok && pick === weaker) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "style-case", data: { groups: Object.fromEntries(entries.map(([g, s]) => [g, { m: s.m, t: s.t }])), weaker, addition: a.label } }));
  };
  const robots = shelf.filter((c) => c.classId === "robot");
  const at: 0 | 1 | 2 = done ? 2 : pick ? 1 : 0;
  return (
    <Frame title="Who is missed?" who="Practice case from a prepared Hatch" at={at} done={done} onAdvance={onAdvance}>
      <Shelf title="Practice Hatch's teaching cards" who={`robots: ${robots.length}, all ${robots.every((c) => styleOf(c) === "round") ? "round" : "mixed"}`} classes={classes}
        cards={shelf.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId }))} testId="hb-case-shelf" />
      <section className="hb-panel">
        <h3>Tested on four of each style</h3>
        <GroupTable groups={groups} classes={classes} testId="hb-case-groups" />
      </section>
      {done ? (
        <Note tone="ok">Saved: {STYLE_NAME[weaker]} were poorly served on these drawings, and the useful addition is “{(saved!.data as { addition: string }).addition}”.</Note>
      ) : (
        <>
          <section className="hb-panel">
            <span className="hb-label">Which style is poorly served on these drawings?</span>
            <div className="hb-row">
              {entries.map(([g]) => <Choice key={g} label={STYLE_NAME[g] ?? g} selected={pick === g} verdict={pick === g ? (g === weaker ? "correct" : "wrong") : undefined} onClick={() => setPick(g)} testId={`hb-case-pick-${g}`} />)}
            </div>
            {pick && pick !== weaker && <Note tone="warn">Compare matched out of tested for each style: that one did better.</Note>}
          </section>
          {pick === weaker && (
            <section className="hb-panel">
              <span className="hb-label">What would help most?</span>
              <div className="hb-col">
                {ADDS.map((a) => <Choice key={a.id} label={a.label} selected={add === a.id} verdict={add === a.id ? (a.ok ? "correct" : "wrong") : undefined} onClick={() => choose(a.id)} testId={`hb-case-add-${a.id}`} />)}
              </div>
              {add && <Note tone={ADDS.find((a) => a.id === add)!.ok ? "ok" : "warn"}>{ADDS.find((a) => a.id === add)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/** "My project": audit My Hatch with a named, style-labelled prepared tray,
 *  per-group results; a justified example or a no-gap record; the claim stays
 *  "on these drawings". */
function StyleAudit({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const set = lessonSet(world, lessonId, "check", "style audit");
  const runs = set ? world.runs.filter((r) => r.testSetId === set.id && r.taskId === taskId) : [];
  const base = runs[0];
  const after = base ? runs.filter((r) => r.modelId !== base.modelId).slice(-1)[0] : undefined;
  const note = savedLab(world, taskId, "style-audit-note");
  const [pickNote, setPickNote] = useState<string | null>(null);
  const per = (runId: string | undefined) => {
    const run = world.runs.find((r) => r.id === runId);
    const out: Record<string, { m: number; t: number }> = {};
    for (const it of run?.items ?? []) {
      const g = world.cards.get(it.cardId)?.style ?? "?";
      out[g] ??= { m: 0, t: 0 };
      if (it.status === "scored") { out[g].t++; if (it.predicted === it.expected) out[g].m++; }
    }
    return out;
  };
  const b = per(base?.id), a = per(after?.id);
  const gap = !!base && Object.values(b).some((s) => s.m !== Object.values(b)[0].m || s.t !== Object.values(b)[0].t);
  const weaker = base ? Object.entries(b).reduce((x, y) => (y[1].m / Math.max(1, y[1].t) < x[1].m / Math.max(1, x[1].t) ? y : x))[0] : null;
  const shown = after ? a : b;
  const fmt = (o: Record<string, { m: number; t: number }>) => Object.entries(o).map(([g, s]) => `${STYLE_NAME[g] ?? g} ${s.m} of ${s.t}`).join(", ");
  const NOTES = [
    { id: "these", label: `On these drawings: ${fmt(shown)}`, ok: true, why: "Yes. It says what was tested, and nothing more." },
    // The person-claim names whoever drew the weaker style on THIS child's
    // results (Juno drew the boxy robots, Vik the round ones), never a fixed name.
    { id: "person", label: gap ? `Hatch is unfair to ${weaker === "boxy" ? "Juno" : "Vik"}` : "Hatch is fair to everyone", ok: false, why: "That is a claim about a person or everyone. Say what happened on these drawings." },
    { id: "all", label: "All AI works like this", ok: false, why: "Six drawings cannot show what all AI does. Say: on these drawings." },
  ];
  const ready = !!base && (!gap || !!after);
  const done = ready && !!note && !!latest && lessonTaught(world, lessonId).covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const getTray = () => {
    const ids: string[] = [];
    for (const c of packCards("hatch-l6-audit")) {
      const artist = styleOf(c) === "boxy" ? "juno" : "vik";
      const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "prepared", intent: "test", label: c.classId, b64: packPixels(pxOfPack(c)), pack: { id: "hatch-l6-audit", cardId: c.id }, artist, style: styleOf(c) }));
      if (r.ok) ids.push(r.id);
    }
    ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "style audit: Juno's boxy robots and Vik's round robots", cardIds: ids }));
  };
  const saveNote = (id: string) => {
    setPickNote(id);
    const n = NOTES.find((x) => x.id === id)!;
    if (n.ok && ready) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "style-audit-note", data: { before: b, after: after ? a : null, gap, weaker, note: n.label } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : base ? 1 : 0;
  return (
    <Frame title="Audit My Hatch by style" who="My Hatch on a named tray: three of each style" at={at} done={done} onAdvance={onAdvance}>
      {!latest ? (
        <Note tone="warn">My Hatch has no taught version on this screen yet. Teach it in an earlier lesson first. Nothing is replaced.</Note>
      ) : !set ? (
        <section className="hb-panel">
          <h3>Get the named tray</h3>
          <p className="hb-hint">Three of Juno's boxy robots and three of Vik's round robots. Prepared drawings, named by style.</p>
          <BandButton testId="hb-audit-tray" onClick={getTray}>Get the tray and seal it</BandButton>
        </section>
      ) : !base ? (
        <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Test My Hatch version ${modelNumber(world, latest.id)} on the style tray`} />
      ) : (
        <>
          <section className="hb-panel" data-testid="hb-audit-groups">
            <h3>Version {modelNumber(world, base.modelId)}: {fmt(b)}</h3>
            {after && <h3>Version {modelNumber(world, after.modelId)}, same tray: {fmt(a)}</h3>}
            {after && Object.keys(b).map((g) => (a[g] && a[g].m !== b[g].m) && <Note key={g} tone="info">{STYLE_NAME[g] ?? g} changed from {b[g].m} to {a[g].m}{g !== weaker ? ": a side effect on the other style." : "."}</Note>)}
          </section>
          {gap && !after && (
            <section className="hb-panel">
              <h3>{STYLE_NAME[weaker ?? ""] ?? weaker} did worse on these drawings</h3>
              <p className="hb-hint">Draw a {weaker === "boxy" ? "boxy" : "round"} robot, name it Robot, add it and teach. Then test the SAME tray again and check BOTH styles.</p>
              <TeachPanel ctx={ctx} classes={classes} />
              <TeachButton ctx={ctx} />
              {latest.id !== base.modelId && !world.stale && <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Run version ${modelNumber(world, latest.id)} on the SAME tray`} />}
            </section>
          )}
          {!gap && <Note tone="info">No gap was seen on these drawings: both styles matched {Object.values(b)[0]?.m} of {Object.values(b)[0]?.t}. Equal results can still need improvement; they do not prove fairness for everyone.</Note>}
          {ready && (
            <section className="hb-panel">
              <span className="hb-label">Your audit note</span>
              <div className="hb-col">
                {NOTES.map((n) => <Choice key={n.id} label={n.label} selected={pickNote === n.id || (note && (note.data as { note: string }).note === n.label) || false} verdict={pickNote === n.id ? (n.ok ? "correct" : "wrong") : undefined} onClick={() => saveNote(n.id)} testId={`hb-audit-note-${n.id}`} />)}
              </div>
              {pickNote && <Note tone={NOTES.find((n) => n.id === pickNote)!.ok ? "ok" : "warn"}>{NOTES.find((n) => n.id === pickNote)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

function DenominatorDashboard({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "dashboard-fix");
  const prac = useMemo(() => packCards("hatch-l6-dash").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) })), []);
  const shown = useMemo(() => groupScore(prac, packCards("hatch-l6-dash-shown")), [prac]);
  const fresh = useMemo(() => groupScore(prac, packCards("hatch-l6-dash-fresh")), [prac]);
  const [open, setOpen] = useState(false);
  const [c1, setC1] = useState<string | null>(null);
  const [recheck, setRecheck] = useState(false);
  const [c2, setC2] = useState<string | null>(null);
  const fmt = (o: typeof shown) => Object.entries(o).map(([g, s]) => `${STYLE_NAME[g] ?? g} ${s.m} of ${s.t}`).join(", ");
  const FIRST = [
    { id: "not-equal", label: `Not equal: ${fmt(shown)}`, ok: true, why: "Right. The matched counts are the same, but different numbers were tested." },
    { id: "equal", label: "Equally good: both got two right", ok: false, why: "Two right out of two is not the same as two right out of four." },
    { id: "more", label: "Round robots did better: more were tested", ok: false, why: "Testing more does not make a score better. Compare matched out of tested." },
  ];
  const SECOND = [
    { id: "honest", label: `On these drawings: ${fmt(fresh)}`, ok: true, why: "Yes. Equal groups, and the claim says exactly what was tested." },
    { id: "equal", label: "Equally good after all", ok: false, why: "Read the numbers again: the groups did not match equally." },
    { id: "always", label: "Boxy robots are always easier", ok: false, why: "Eight drawings cannot show always. Say: on these drawings." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const finish = (id: string) => {
    setC2(id);
    if (SECOND.find((x) => x.id === id)!.ok) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "dashboard-fix", data: { shown: fmt(shown), fresh: fmt(fresh), conclusion: SECOND.find((x) => x.id === id)!.label } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : open ? 1 : 0;
  const right = (o: typeof shown) => Object.entries(o).map(([g, s]) => `${STYLE_NAME[g] ?? g}: ${s.m} right`).join(" · ");
  return (
    <Frame title="Fix the dashboard" who="Another prepared case. Not My Hatch." at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <>
          <section className="hb-panel" data-testid="hb-dash-saved-evidence">
            <h3>Old dashboard: the missing numbers</h3>
            <div className="hb-claimbar">“{right(shown)}. Equally good!”</div>
            <GroupTable groups={shown} classes={classes} testId="hb-dash-saved-shown" />
            <Note tone="warn">Both got two right, but different numbers were tested.</Note>
          </section>
          <section className="hb-panel">
            <h3>Fresh check: four of each style</h3>
            <GroupTable groups={fresh} classes={classes} testId="hb-dash-saved-fresh" />
          </section>
          <Note tone="ok">The repaired dashboard says: “{(saved!.data as { conclusion: string }).conclusion}”.</Note>
        </>
      ) : (
        <>
          <section className="hb-panel is-claim" data-testid="hb-dash-claim">
            <h3>Practice dashboard: “{right(shown)}. Equally good!”</h3>
            {!open && <BandButton testId="hb-dash-open" onClick={() => setOpen(true)}>Show how many were tested</BandButton>}
            {open && <GroupTable groups={shown} classes={classes} testId="hb-dash-shown" />}
          </section>
          {open && (
            <section className="hb-panel">
              <span className="hb-label">What should the dashboard say?</span>
              <div className="hb-col">
                {FIRST.map((f) => <Choice key={f.id} label={f.label} selected={c1 === f.id} verdict={c1 === f.id ? (f.ok ? "correct" : "wrong") : undefined} onClick={() => setC1(f.id)} testId={`hb-dash-first-${f.id}`} />)}
              </div>
              {c1 && <Note tone={FIRST.find((f) => f.id === c1)!.ok ? "ok" : "warn"}>{FIRST.find((f) => f.id === c1)!.why}</Note>}
              {c1 === "not-equal" && !recheck && <BandButton testId="hb-dash-recheck" bandLabel="Recheck with equal groups" onClick={() => setRecheck(true)}>Recheck with equal groups: four of each</BandButton>}
              {c1 !== "not-equal" && !recheck && <BandHint>Pick what it should say first</BandHint>}
            </section>
          )}
          {recheck && (
            <section className="hb-panel">
              <GroupTable groups={fresh} classes={classes} testId="hb-dash-fresh" />
              <span className="hb-label">What can you say now?</span>
              <div className="hb-col">
                {SECOND.map((f) => <Choice key={f.id} label={f.label} selected={c2 === f.id} verdict={c2 === f.id ? (f.ok ? "correct" : "wrong") : undefined} onClick={() => finish(f.id)} testId={`hb-dash-second-${f.id}`} />)}
              </div>
              {c2 && <Note tone={SECOND.find((f) => f.id === c2)!.ok ? "ok" : "warn"}>{SECOND.find((f) => f.id === c2)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/* ─── L7 · Ghosts in Its Eyes ─────────────────────────────────────────────── */

/** "What is it really?": the child's own read, before Hatch answers. */
type Read = "rocket" | "robot" | "donut" | "else" | "unclear";
const READS: { id: Read; label: string }[] = [
  { id: "rocket", label: "🚀 Rocket" }, { id: "robot", label: "🤖 Robot" }, { id: "donut", label: "🍩 Donut" },
  // ❓ not ❔: the white question mark vanished on the pale choice buttons.
  { id: "else", label: "🧺 None of these" }, { id: "unclear", label: "❓ Can't tell" },
];
const OBJECT_NAME: Record<string, string> = { mailbox: "mailbox", ball: "ball", house: "house", fridge: "fridge", tv: "TV", presents: "present", chair: "chair", lamp: "lamp", scribble: "scribble" };
/** The correct read of a prepared card. A scribble nobody can name is
 *  "can't tell", never "definitely something else". */
const readOf = (c: PackCard): Read => (c.tag === "unclear" ? "unclear" : (c.classId as Read));

/** Closeness to ONE stored example, shown as a bar. Never a percentage and
 *  never "how sure": the plan forbids presenting similarity as confidence. */
function ClosenessBar({ value, word }: { value: number; word: string }) {
  return (
    <span className="hb-close" title="How close this drawing is to its closest example">
      <span className="hb-close-track" aria-hidden><span className="hb-close-fill" style={{ width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }} /></span>
      <span className="hb-close-word">{word} to its closest example</span>
    </span>
  );
}

function GhostTray({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "ghost-tray");
  const lab = packCards("hatch-l7-lab");
  const belt = packCards("hatch-l7-ghosts");
  const labCopy = useMemo(() => lab.map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) })), []); // eslint-disable-line react-hooks/exhaustive-deps
  const answers = useMemo(() => belt.map((c) => labAsk(labCopy, pxOfPack(c))), [labCopy]); // eslint-disable-line react-hooks/exhaustive-deps
  const [reads, setReads] = useState<Record<string, Read>>({});
  const [ran, setRan] = useState(false);
  const [judged, setJudged] = useState<Record<string, "matches" | "different" | "unclear">>({});
  const [why, setWhy] = useState<string | null>(null);
  const readOk = (c: PackCard) => reads[c.id] === readOf(c);
  const allRead = belt.every(readOk);
  const judgeOk = (c: PackCard, i: number) => {
    const j = judged[c.id];
    if (!j) return false;
    if (readOf(c) === "unclear") return j === "unclear";
    return j === (answers[i]?.answer === c.classId ? "matches" : "different");
  };
  const allJudged = ran && belt.every(judgeOk);
  const mailbox = belt.findIndex((c) => c.kind === "mailbox");
  const robot = belt.findIndex((c) => c.classId === "robot");
  const WHY = [
    { id: "closeness", label: "The bar shows how close it is to ONE example, not whether the name is right", ok: true, why: "Yes. A close match can still have the wrong name." },
    { id: "long-right", label: "A long bar means the answer is right", ok: false, why: `Look at the ${OBJECT_NAME.mailbox}: a long bar, and the wrong name.` },
    { id: "knows", label: "Lab Hatch knows mailboxes are robots", ok: false, why: "It was never taught mailboxes. It can only pick one of its three names." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const pickWhy = (id: string) => {
    setWhy(id);
    if (!WHY.find((w) => w.id === id)!.ok || !allJudged) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "ghost-tray", data: {
      rows: belt.map((c, i) => ({ id: c.id, kind: c.kind, read: reads[c.id], answer: answers[i]?.answer ?? null, word: answers[i]?.word ?? null, closeness: answers[i]?.closeness ?? null, nearestId: answers[i]?.nearestId ?? null, judgment: judged[c.id] })),
      reason: WHY.find((w) => w.id === id)!.label,
    } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : ran ? 1 : 0;
  const sd = saved?.data as { rows: { id: string; kind: string; read: string; answer: string; word: string; closeness?: number | null; nearestId?: string | null; judgment: string }[]; reason: string } | undefined;
  return (
    <Frame title="Can a close match be wrong?" who="Lab Hatch: a prepared practice machine with three names" at={at} done={done} onAdvance={onAdvance}>
      <Shelf title="Lab Hatch's examples" who="rockets, robots and donuts only" classes={classes}
        cards={lab.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId }))} testId="hb-ghost-lab" />
      {done ? (
        <section className="hb-panel" data-testid="hb-ghost-saved-belt">
          <h3>Your six checks</h3>
          <div className="hb-rows">
            {sd!.rows.map((row, i) => {
              const card = belt.find((c) => c.id === row.id)!;
              const near = lab.find((c) => c.id === (row.nearestId ?? answers[i]?.nearestId));
              return <div key={row.id} className="hb-runrow">
                <Thumb px={pxOfPack(card)} doodle={card.doodle} size={44} />
                <span>You said: <strong>{READS.find((r) => r.id === row.read)?.label}</strong></span>
                <span>Hatch said: <strong>{nameOf(classes, row.answer)}</strong></span>
                {(row.closeness != null || answers[i]) && <ClosenessBar value={row.closeness ?? answers[i]!.closeness} word={row.word} />}
                {near && <div className="hb-near"><span>closest example</span><Thumb px={pxOfPack(near)} doodle={near.doodle} size={34} /></div>}
                <span className={`hb-badge ${row.judgment === "different" ? "is-warn" : "is-ok"}`}>{row.judgment === "different" ? "Wrong name" : row.judgment === "unclear" ? "Not sure" : "Matches"}</span>
              </div>;
            })}
          </div>
          <Note tone="ok">Your reason: {sd!.reason}</Note>
        </section>
      ) : (
        <section className="hb-panel" data-testid="hb-ghost-belt">
          <h3>{ran ? "Now check each answer" : "Six cards on the belt. First say what each one really is."}</h3>
          <div className="hb-rows">
            {belt.map((c, i) => {
              const a = answers[i];
              const near = a ? lab.find((x) => x.id === a.nearestId) : undefined;
              return (
                <div key={c.id} className="hb-runrow" data-row={i}>
                  <Thumb px={pxOfPack(c)} doodle={c.doodle} size={52} label={`Belt card ${i + 1}`} />
                  {!ran ? (
                    <div className="hb-col">
                      <span className="hb-label">What is it really?</span>
                      <div className="hb-row">
                        {READS.map((r) => <Choice key={r.id} label={r.label} selected={reads[c.id] === r.id} verdict={reads[c.id] === r.id ? (r.id === readOf(c) ? "correct" : "wrong") : undefined} onClick={() => setReads((x) => ({ ...x, [c.id]: r.id }))} testId={`hb-ghost-read-${i}-${r.id}`} />)}
                      </div>
                      {reads[c.id] && !readOk(c) && <Note tone="warn">{readOf(c) === "unclear" ? "Nobody can tell what this is. “Can't tell” is the honest answer: do not file it as something it might not be." : c.classId === "else" ? `Look again: it is a ${OBJECT_NAME[c.kind ?? ""] ?? "thing"}, not a rocket, robot or donut.` : "Look again at its shape."}</Note>}
                    </div>
                  ) : (
                    <>
                      <div className="hb-col">
                        <span>You said: <strong>{READS.find((r) => r.id === reads[c.id])?.label}</strong></span>
                        <span>Lab Hatch said: <strong>{nameOf(classes, a?.answer)}</strong></span>
                        {a && <ClosenessBar value={a.closeness} word={a.word} />}
                      </div>
                      {near && <div className="hb-near"><span>closest example</span><Thumb px={pxOfPack(near)} doodle={near.doodle} size={40} /></div>}
                      <div className="hb-row">
                        {(["matches", "different", "unclear"] as const).map((j) => (
                          <Choice key={j} label={j === "matches" ? "Matches" : j === "different" ? "Wrong name" : "Not sure"} selected={judged[c.id] === j}
                            verdict={judged[c.id] === j ? (judgeOk(c, i) ? "correct" : "wrong") : undefined}
                            onClick={() => setJudged((x) => ({ ...x, [c.id]: j }))} testId={`hb-ghost-judge-${i}-${j}`} />
                        ))}
                      </div>
                      {judged[c.id] && !judgeOk(c, i) && <Note tone="warn">{readOf(c) === "unclear" ? "You could not tell what it is, so you cannot say Hatch was right or wrong: not sure." : "Compare what you said it is with what Lab Hatch said, not the bar."}</Note>}
                    </>
                  )}
                </div>
              );
            })}
          </div>
          {!ran && <BandButton testId="hb-ghost-run" disabled={!allRead} hint="Say what each card really is first" onClick={() => setRan(true)}>Run Lab Hatch on all six</BandButton>}
          {ran && <BandHint>{allJudged ? "Pick the reason first" : "Check every answer first"}</BandHint>}
          {allJudged && mailbox >= 0 && robot >= 0 && (
            <div className="hb-col">
              <span className="hb-label">The {OBJECT_NAME.mailbox} got a {answers[mailbox]?.word} bar and the wrong name. The robot got a {answers[robot]?.word} bar and the right name. Why?</span>
              {WHY.map((w) => <Choice key={w.id} label={w.label} selected={why === w.id} verdict={why === w.id ? (w.ok ? "correct" : "wrong") : undefined} onClick={() => pickWhy(w.id)} testId={`hb-ghost-why-${w.id}`} />)}
              {why && <Note tone={WHY.find((w) => w.id === why)!.ok ? "ok" : "warn"}>{WHY.find((w) => w.id === why)!.why}</Note>}
            </div>
          )}
        </section>
      )}
    </Frame>
  );
}

function ElseRepair({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "else-repair");
  const pack = packCards("hatch-l7-else-practice");
  const [robotChk, otherChk] = packCards("hatch-l7-else-check");
  const [moved, setMoved] = useState<string[]>([]);
  const [refused, setRefused] = useState<string | null>(null);
  const [taught, setTaught] = useState(false);
  const [obs, setObs] = useState<string | null>(null);
  const copy = (ids: string[]) => pack.map((c) => ({ id: c.id, label: ids.includes(c.id) ? "robot" : c.classId, px: pxOfPack(c) }));
  const before = useMemo(() => ({ robot: labAsk(copy([]), pxOfPack(robotChk), ORDER4), other: labAsk(copy([]), pxOfPack(otherChk), ORDER4) }), []); // eslint-disable-line react-hooks/exhaustive-deps
  const after = taught ? { robot: labAsk(copy(moved), pxOfPack(robotChk), ORDER4), other: labAsk(copy(moved), pxOfPack(otherChk), ORDER4) } : null;
  const misfiled = pack.filter((c) => c.tag === "misfiled").map((c) => c.id);
  const allMoved = misfiled.every((id) => moved.includes(id));
  const otherName = OBJECT_NAME[otherChk.kind ?? ""] ?? "object";
  const OBS = after ? [
    { id: "both", label: `The robot now reads ${nameOf(classes, after.robot?.answer)}; the ${otherName} reads ${nameOf(classes, after.other?.answer)}`, ok: true, why: "Yes: both results, exactly as they came out." },
    { id: "all-fixed", label: "Now every unknown object will land in Something Else", ok: false, why: `Look at the ${otherName}: the repair fixed the robots' names, not every object it has never seen.` },
    { id: "robot-only", label: "The robot is fixed, so nothing else needs checking", ok: false, why: "A change can move other answers too. That is why the second drawing was checked." },
  ] : [];
  const tap = (id: string) => {
    const c = pack.find((x) => x.id === id)!;
    if (c.classId !== "else" || taught) return;
    if (c.tag !== "misfiled") { setRefused(`That is a ${OBJECT_NAME[c.kind ?? ""] ?? "thing"}, not a robot. It belongs in Something Else.`); return; }
    setRefused(null);
    setMoved((m) => (m.includes(id) ? m.filter((x) => x !== id) : [...m, id]));
  };
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const pickObs = (id: string) => {
    setObs(id);
    if (!after || !OBS.find((o) => o.id === id)!.ok) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "else-repair", data: { moved, before: { robot: before.robot?.answer, other: before.other?.answer }, after: { robot: after.robot?.answer, other: after.other?.answer }, otherKind: otherChk.kind } }));
  };
  const shelves = (["rocket", "robot", "donut", "else"] as const).map((k) => ({ k, cards: pack.filter((c) => (moved.includes(c.id) ? "robot" : c.classId) === k) }));
  const at: 0 | 1 | 2 = done ? 2 : moved.length ? 1 : 0;
  const sd = saved?.data as { moved: string[]; before: { robot: string; other: string }; after: { robot: string; other: string }; otherKind: string } | undefined;
  return (
    <Frame title="Fix the Something Else shelf" who="Practice copy with four names. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      <section className="hb-panel">
        <div className="hb-runrow">
          <Thumb px={pxOfPack(robotChk)} doodle={robotChk.doodle} size={52} label="The robot check drawing" />
          <span>A clear robot. The practice copy says <strong>{nameOf(classes, before.robot?.answer)}</strong>.</span>
        </div>
      </section>
      {done ? (
        <section className="hb-panel" data-testid="hb-else-saved-compare">
          <h3>Three robot examples moved out of Something Else</h3>
          <div className="hb-mini">{pack.filter((c) => sd!.moved.includes(c.id)).map((c) => <span key={c.id} className="hb-minirow"><Thumb px={pxOfPack(c)} doodle={c.doodle} size={40} />Robot</span>)}</div>
          <div className="hb-compare">
            <div className="hb-side"><h3>Robot check</h3><Thumb px={pxOfPack(robotChk)} doodle={robotChk.doodle} size={48} /><p>Before: {nameOf(classes, sd!.before.robot)} · Now: <strong>{nameOf(classes, sd!.after.robot)}</strong></p></div>
            <div className="hb-side"><h3>Outside object: a {OBJECT_NAME[sd!.otherKind] ?? sd!.otherKind}</h3><Thumb px={pxOfPack(otherChk)} doodle={otherChk.doodle} size={48} /><p>Before: {nameOf(classes, sd!.before.other)} · Now: <strong>{nameOf(classes, sd!.after.other)}</strong></p></div>
          </div>
          <Note tone="info">These are the two drawings you rechecked. The repair does not prove how every other drawing will behave.</Note>
        </section>
      ) : (
        <>
          {shelves.map(({ k, cards }) => (
            <Shelf key={k} title={`${emojiOf(classes, k)} ${nameOf(classes, k)}`} who={k === "else" ? (taught ? "taught" : "tap a card that is really a robot") : ""} classes={classes} testId={`hb-else-shelf-${k}`}
              cards={cards.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: moved.includes(c.id) ? "robot" : c.classId, badge: moved.includes(c.id) ? "moved" : undefined, tone: moved.includes(c.id) ? "ok" as const : undefined }))}
              onTap={k === "else" || k === "robot" ? tap : undefined} />
          ))}
          {refused && <Note tone="warn">{refused}</Note>}
          {allMoved && !taught && <BandButton testId="hb-else-teach" bandLabel="Teach, then recheck" onClick={() => setTaught(true)}>Teach the practice copy, then recheck a robot and an outside object</BandButton>}
          {!allMoved && !taught && <BandHint>Tap each robot in Something Else first</BandHint>}
          {taught && <BandHint>Pick what the recheck showed</BandHint>}
          {after && (
            <section className="hb-panel">
              <div className="hb-compare">
                <div className="hb-side"><h3>Robot check</h3><p>Before: {nameOf(classes, before.robot?.answer)} · Now: <strong>{nameOf(classes, after.robot?.answer)}</strong></p></div>
                <div className="hb-side"><h3>Outside object: a {otherName}</h3><Thumb px={pxOfPack(otherChk)} doodle={otherChk.doodle} size={44} /><p>Now: <strong>{nameOf(classes, after.other?.answer)}</strong></p></div>
              </div>
              <span className="hb-label">What did the recheck show?</span>
              <div className="hb-col">
                {OBS.map((o) => <Choice key={o.id} label={o.label} selected={obs === o.id} verdict={obs === o.id ? (o.ok ? "correct" : "wrong") : undefined} onClick={() => pickObs(o.id)} testId={`hb-else-obs-${o.id}`} />)}
              </div>
              {obs && <Note tone={OBS.find((o) => o.id === obs)!.ok ? "ok" : "warn"}>{OBS.find((o) => o.id === obs)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/** Add prepared cards from a pack to My Hatch (teach or test), skipping any
 *  already added by an earlier visit. Returns the card ids in pack order. */
function addPrepared(ctx: Ctx, packId: string, intent: "teach" | "test", only?: (c: PackCard) => boolean): string[] {
  const ids: string[] = [];
  for (const c of packCards(packId).filter((x) => !only || only(x))) {
    const have = [...ctx.world.cards.values()].find((x) => x.pack?.id === packId && x.pack.cardId === c.id && !x.removed && x.lessonId === ctx.lessonId);
    if (have) { ids.push(have.id); continue; }
    const r = ctx.apply((l, w) => L.addHatchCard(l, w, { source: "prepared", intent, label: c.classId, b64: packPixels(pxOfPack(c)), pack: { id: packId, cardId: c.id }, artist: "town-set" }));
    if (r.ok) ids.push(r.id);
  }
  return ids;
}
const notesOf = (world: HatchWorld, taskId: string, kind: string) => world.notes.filter((n) => n.taskId === taskId && n.kind === kind);
const objectOf = (world: HatchWorld, cardId: string) => {
  const c = world.cards.get(cardId);
  const p = c?.pack ? packCards(c.pack.id).find((x) => x.id === c.pack!.cardId) : undefined;
  return p?.classId === "else" ? OBJECT_NAME[p.kind ?? ""] ?? "object" : null;
};

const JOURNAL_REASONS = [
  { id: "close-example", label: "It looks close to one of its examples", ok: true },
  { id: "never-taught", label: "It was never taught this kind of thing", ok: true },
  { id: "only-its-names", label: "It can only pick one of its own names", ok: true },
  { id: "careless", label: "Hatch was being careless", ok: false },
];

function MyGhosts({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const set = lessonSet(world, lessonId, "check", "visitor objects");
  const runs = set ? world.runs.filter((r) => r.testSetId === set.id && r.taskId === taskId) : [];
  const base = runs[0];
  const last = runs[runs.length - 1];
  const journal = notesOf(world, taskId, "journal");
  const limit = notesOf(world, taskId, "limit").filter((n) => n.modelId === latest?.id).slice(-1)[0];
  const historicalLimit = notesOf(world, taskId, "limit").filter((n) => n.modelId === last?.modelId).slice(-1)[0];
  // A pick belongs to ONE run: keyed run + card, so an answer chosen for
  // version 4 never shows as ticked on version 5's rerun (it is not saved there).
  const [reasonPicks, setReasonPicks] = useState<Record<string, string>>({});
  const pickKey = (cardId: string) => `${last?.id ?? ""}:${cardId}`;
  const reasonPick = (cardId: string): string | undefined => reasonPicks[pickKey(cardId)];
  const [skipElse, setSkipElse] = useState(false);
  const [limitPick, setLimitPick] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const elseTaught = !!latest && latest.classOrder.includes("else");
  const wrongOf = (runId?: string) => world.runs.find((r) => r.id === runId)?.items.filter((i) => i.status === "scored" && i.predicted !== i.expected) ?? [];
  const wrong = wrongOf(last?.id);
  const journalled = (cardId: string) => journal.some((n) => n.runId === last?.id && n.cardId === cardId);
  const reasonFits = (cardId: string, id: string) => {
    const item = last?.items.find((i) => i.cardId === cardId);
    if (!item) return false;
    if (id === "close-example") return true;
    if (id === "never-taught") return item.expected === "else";
    return id === "only-its-names" && item.expected === "else" && !world.models.find((m) => m.id === last?.modelId)?.classOrder.includes("else");
  };
  const journalDone = !!last && wrong.every((w) => journalled(w.cardId));
  const decidedElse = elseTaught || skipElse || runs.length > 1;
  const covered = lessonTaught(world, lessonId).covered;
  const done = !!last && last.modelId === latest?.id && journalDone && !!limit && covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);

  const getTray = () => {
    const ids = addPrepared(ctx, "hatch-l7-visitors", "test");
    if (ids.length !== packCards("hatch-l7-visitors").length) { setMsg("Some visitor objects could not be added."); return; }
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "visitor objects: a mailbox, a ball, a house and a robot", cardIds: ids }));
    if (!r.ok) setMsg(r.reason);
  };
  const saveReason = (cardId: string, id: string) => {
    setReasonPicks((x) => ({ ...x, [pickKey(cardId)]: id }));
    const reason = JOURNAL_REASONS.find((r) => r.id === id)!;
    if (!reason.ok || !last || journalled(cardId) || !reasonFits(cardId, id)) return;
    const item = last.items.find((i) => i.cardId === cardId)!;
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "journal", runId: last.id, modelId: last.modelId, cardId, choice: id, data: { answer: item.predicted, expected: item.expected, judgment: item.judgment } }));
    if (!r.ok) setMsg(r.reason);
  };
  const addElse = () => {
    const ids = addPrepared(ctx, "hatch-l7-else-crate", "teach");
    if (ids.length !== 4) { setMsg("The Something Else examples could not all be added."); return; }
    const t = ctx.apply((l, w) => L.teachHatch(l, w, ORDER));
    if (!t.ok) setMsg(t.reason);
  };
  const lastWrongObjects = wrong.map((w) => objectOf(world, w.cardId)).filter((x): x is string => !!x);
  const LIMITS = [
    ...(lastWrongObjects.length ? [{ id: "outside-named", label: `It gives things it was never taught one of its names, like the ${lastWrongObjects[0]}`, ok: true }] : []),
    ...(elseTaught ? [{ id: "else-only-shown", label: "Something Else only covers kinds like the examples it was shown", ok: true }] : [{ id: "no-else", label: "It has no Something Else name, so it must pick rocket, robot or donut", ok: true }]),
    { id: "small-tray", label: `It was checked on only ${set?.cardIds.length ?? 4} visitor drawings`, ok: true },
    { id: "knows-all", label: "It now knows every object", ok: false },
    { id: "never-wrong", label: "It is never wrong", ok: false },
  ];
  const pickLimit = (id: string) => {
    setLimitPick(id);
    if (!LIMITS.find((x) => x.id === id)!.ok || !latest) return;
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "limit", modelId: latest.id, choice: id, data: { label: LIMITS.find((x) => x.id === id)!.label } }));
    if (!r.ok) setMsg(r.reason);
  };
  const at: 0 | 1 | 2 = done ? 2 : base ? 1 : 0;
  return (
    <Frame title="My Ghost Journal" who="My Hatch on the visitor tray, including one robot" at={at} done={done} onAdvance={onAdvance}>
      {!latest ? (
        <Note tone="warn">My Hatch has no taught version on this screen yet. Teach it in an earlier lesson first. Nothing is replaced.</Note>
      ) : !set ? (
        <section className="hb-panel">
          <h3>Get the visitor objects</h3>
          <p className="hb-hint">A mailbox, a ball and a house (things My Hatch was never taught), and one robot. Prepared drawings from the town set.</p>
          <BandButton testId="hb-ghosts-tray" onClick={getTray}>Get them and seal the tray</BandButton>
        </section>
      ) : !base ? (
        <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Test My Hatch version ${modelNumber(world, latest.id)} on the visitor objects`} />
      ) : (
        <>
          {last.modelId !== latest.id && !world.stale && (
            <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Run version ${modelNumber(world, latest.id)} on the SAME visitor objects`} />
          )}
          <ReportCard ctx={ctx} runId={last.id} title={`Visitor objects on version ${modelNumber(world, last.modelId)}`} />
          {runs.length > 1 && (
            <section className="hb-panel" data-testid="hb-ghosts-compare">
              <h3>Same drawings, two versions</h3>
              <div className="hb-rows">
                {base.items.map((b) => {
                  const a = last.items.find((x) => x.cardId === b.cardId);
                  const c = world.cards.get(b.cardId);
                  return (
                    <div key={b.cardId} className="hb-runrow">
                      {c && <Thumb px={pxOfB64(c.b64)} size={36} />}
                      <span>It is a {objectOf(world, b.cardId) ?? nameOf(classes, b.expected).toLowerCase()}</span>
                      <span>version {modelNumber(world, base.modelId)}: <strong>{nameOf(classes, b.predicted)}</strong></span>
                      <span>version {modelNumber(world, last.modelId)}: <strong>{nameOf(classes, a?.predicted)}</strong></span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
          {last.modelId !== latest.id && !world.stale && (
            <>
              <section className="hb-panel" data-testid="hb-ghosts-history">
                <h3>Ghost Journal for version {modelNumber(world, last.modelId)} · history</h3>
                {wrong.length ? wrong.map((w) => {
                  const card = world.cards.get(w.cardId);
                  const entry = journal.find((n) => n.runId === last.id && n.cardId === w.cardId);
                  return <div key={w.cardId} className="hb-runrow">
                    {card && <Thumb px={pxOfB64(card.b64)} size={40} />}
                    <span>A {objectOf(world, w.cardId) ?? nameOf(classes, w.expected).toLowerCase()}, named <strong>{nameOf(classes, w.predicted)}</strong></span>
                    {entry && <span>Why: {JOURNAL_REASONS.find((r) => r.id === entry.choice)?.label}</span>}
                  </div>;
                }) : <p className="hb-hint">Every scored visitor drawing matched on that version.</p>}
                {historicalLimit && <p className="hb-hint">Limit: {(historicalLimit.data as { label: string }).label}</p>}
                <p className="hb-hint">These were version {modelNumber(world, last.modelId)}'s results. A newer version needs its own check.</p>
              </section>
            </>
          )}
          {last.modelId === latest.id && (
            <>
              {wrong.length > 0 && (
                <section className="hb-panel" data-testid="hb-ghosts-journal">
                  <h3>Ghost Journal: why did it give these the wrong name?</h3>
                  {wrong.map((w, i) => {
                    const c = world.cards.get(w.cardId);
                    return (
                      <div key={w.cardId} className="hb-runrow">
                        {c && <Thumb px={pxOfB64(c.b64)} size={40} />}
                        <span>A {objectOf(world, w.cardId) ?? nameOf(classes, w.expected).toLowerCase()}, named <strong>{nameOf(classes, w.predicted)}</strong></span>
                        {journalled(w.cardId) ? <span className="hb-badge is-ok">In the journal: {JOURNAL_REASONS.find((r) => r.id === journal.find((n) => n.runId === last.id && n.cardId === w.cardId)?.choice)?.label}</span> : (
                          <div className="hb-row">
                            {JOURNAL_REASONS.map((r) => <Choice key={r.id} label={r.label} selected={reasonPick(w.cardId) === r.id} verdict={reasonPick(w.cardId) === r.id ? (reasonFits(w.cardId, r.id) ? "correct" : "wrong") : undefined} onClick={() => saveReason(w.cardId, r.id)} testId={`hb-ghosts-why-${i}-${r.id}`} />)}
                          </div>
                        )}
                        {reasonPick(w.cardId) === "careless" && <Note tone="warn">Hatch has no feelings or effort. It compared shapes and picked the closest example's name.</Note>}
                        {reasonPick(w.cardId) && reasonPick(w.cardId) !== "careless" && !reasonFits(w.cardId, reasonPick(w.cardId)!) && <Note tone="warn">That reason does not explain this card. Check the drawing and this version's names.</Note>}
                      </div>
                    );
                  })}
                </section>
              )}
              {!journalDone && <BandHint>Say why for every wrong answer first</BandHint>}
              {wrong.length === 0 && <Note tone="ok">Every scored visitor drawing matched on this version. That is a real result, and it is still only {set.cardIds.length} drawings.</Note>}
              {journalDone && !decidedElse && (
                <section className="hb-panel" data-testid="hb-ghosts-else">
                  <h3>Optional: try a Something Else name</h3>
                  <p className="hb-hint">Add four clearly labelled Something Else examples (a fridge, a TV, a present and a chair) and teach. That makes a new version with four names. Then test the SAME visitor objects again.</p>
                  <div className="hb-row">
                    <BandButton testId="hb-ghosts-add-else" onClick={addElse}>Add them and teach</BandButton>
                    <button type="button" className="hb-link" onClick={() => setSkipElse(true)} data-testid="hb-ghosts-skip-else">Keep My Hatch as it is</button>
                  </div>
                </section>
              )}
              {journalDone && decidedElse && (
                <section className="hb-panel" data-testid="hb-ghosts-limit">
                  <span className="hb-label">One honest limit of version {modelNumber(world, latest.id)}</span>
                  {limit ? <Note tone="ok">Saved: “{(limit.data as { label: string }).label}”.</Note> : (
                    <div className="hb-col">
                      {LIMITS.map((x) => <Choice key={x.id} label={x.label} selected={limitPick === x.id} verdict={limitPick === x.id ? (x.ok ? "correct" : "wrong") : undefined} onClick={() => pickLimit(x.id)} testId={`hb-ghosts-limit-${x.id}`} />)}
                    </div>
                  )}
                  {!limit && <BandHint>Pick one honest limit first</BandHint>}
                  {limitPick && !LIMITS.find((x) => x.id === limitPick)!.ok && <Note tone="warn">Your evidence does not show that. A limit says what it can still get wrong.</Note>}
                </section>
              )}
            </>
          )}
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </Frame>
  );
}

/* ─── L8 · The Ghost Map ──────────────────────────────────────────────────── */

type Cell = { intended: string; predicted: string; ids: string[] };
/** Scored rows only: unclear and no-answer rows are counted beside the grid. */
function gridOf(world: HatchWorld, runId: string | undefined) {
  const run = world.runs.find((r) => r.id === runId);
  const model = run ? world.models.find((m) => m.id === run.modelId) : undefined;
  const cols = model?.classOrder ?? ORDER;
  const rows = [...ORDER, "else"];
  const cells: Record<string, Cell> = {};
  for (const it of run?.items ?? []) {
    if (it.status !== "scored" || !it.predicted) continue;
    const k = `${it.expected}>${it.predicted}`;
    (cells[k] ??= { intended: it.expected, predicted: it.predicted, ids: [] }).ids.push(it.cardId);
  }
  const off = Object.values(cells).filter((c) => c.intended !== c.predicted).sort((a, b) => b.ids.length - a.ids.length);
  return { run, cols, rows, cells, off, unclear: (run?.items ?? []).filter((i) => i.status !== "scored").length };
}

function Grid({ ctx, runId, opened, onOpen, testId }: { ctx: Ctx; runId: string; opened?: string[]; onOpen?: (k: string) => void; testId: string }) {
  const { world, classes } = ctx;
  const g = gridOf(world, runId);
  const [show, setShow] = useState<string | null>(null);
  const cell = show ? g.cells[show] : undefined;
  return (
    <div className="hb-grid-wrap" data-testid={testId}>
      <table className="hb-grid">
        <thead><tr><th scope="col">It is ↓ · Hatch said →</th>{g.cols.map((c) => <th key={c} scope="col">{emojiOf(classes, c)} {nameOf(classes, c)}</th>)}</tr></thead>
        <tbody>
          {g.rows.map((r) => (
            <tr key={r}>
              <th scope="row">{emojiOf(classes, r)} {nameOf(classes, r)}</th>
              {g.cols.map((c) => {
                const k = `${r}>${c}`;
                const n = g.cells[k]?.ids.length ?? 0;
                return (
                  <td key={c} className={`${r === c ? "is-diag" : n ? "is-off" : ""} ${opened?.includes(k) ? "is-opened" : ""}`}>
                    {n ? <button type="button" className="hb-cell" onClick={() => { setShow(k); onOpen?.(k); }} data-testid={`hb-cell-${r}-${c}`} aria-label={`${n} drawing${n === 1 ? "" : "s"} that ${n === 1 ? "is" : "are"} ${nameOf(classes, r)}, named ${nameOf(classes, c)}`}>{n}</button> : <span className="hb-cell-zero">0</span>}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {g.unclear > 0 && <p className="hb-hint" data-testid={`${testId}-unclear`}>Not in the grid: {g.unclear} marked not sure.</p>}
      {cell && (
        <div className="hb-cellshow" data-testid={`${testId}-cell`}>
          <strong>{nameOf(classes, cell.intended)}, named {nameOf(classes, cell.predicted)}:</strong>
          {cell.ids.map((id) => { const c = world.cards.get(id); return c ? <Thumb key={id} px={pxOfB64(c.b64)} size={40} /> : null; })}
        </div>
      )}
    </div>
  );
}

const MAP_SET = "Ghost Map tray";
function GridRun({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const set = lessonSet(world, lessonId, "check", MAP_SET);
  const run = set ? world.runs.filter((r) => r.testSetId === set.id && r.taskId === taskId).slice(-1)[0] : undefined;
  const read = notesOf(world, taskId, "grid-read").filter((n) => n.runId === run?.id).slice(-1)[0];
  const [opened, setOpened] = useState<string[]>([]);
  const [pick, setPick] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const g = gridOf(world, run?.id);
  const allOpened = g.off.every((c) => opened.includes(`${c.intended}>${c.predicted}`));
  const worst = g.off[0];
  const diagOpened = opened.some((k) => { const [a, b] = k.split(">"); return a === b; });
  const name = (id: string) => nameOf(classes, id).toLowerCase();
  const kind = (id: string) => (id === "else" ? "Something Else" : name(id));
  const EXPLAIN = worst ? (worst.intended === "else" ? [
    { id: "never-taught", label: `It was never taught these objects, so it gave them its closest name: ${name(worst.predicted)}`, ok: true },
    { id: "labels-wrong", label: "The drawings were labelled wrong", ok: false, why: "Their names were fixed before the run. They really are outside objects." },
    { id: "grid-guess", label: "The grid guessed these itself", ok: false, why: "The grid only counts what Hatch answered. It makes no guesses." },
  ] : [
    // "Something Else" is a name, not a noun to pluralise ("something elses").
    { id: "closer-example", label: `Some ${kind(worst.intended)} drawings sit closer to a ${kind(worst.predicted)} example than to any ${kind(worst.intended)} example`, ok: true },
    { id: "prefers", label: `Hatch prefers the name ${nameOf(classes, worst.predicted)}`, ok: false, why: "Hatch has no likes. It names the closest example." },
    { id: "grid-guess", label: "The grid guessed these itself", ok: false, why: "The grid only counts what Hatch answered. It makes no guesses." },
  ]) : [
    { id: "sample", label: `Every scored drawing matched, but only ${run?.items.length ?? 9} drawings were tested`, ok: true },
    { id: "perfect", label: "It will never make a mistake", ok: false, why: "Nine drawings cannot show never. Say what was tested." },
  ];
  const ready = !!run && (worst ? allOpened : diagOpened);
  const covered = lessonTaught(world, lessonId).covered;
  const done = !!read && covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const getTray = () => {
    const ids = addPrepared(ctx, "hatch-l8-map", "test");
    if (ids.length !== 9) { setMsg("Some drawings could not be added: a drawing that is already a teaching card cannot be a fair test."); return; }
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: `${MAP_SET}: 2 rockets, 2 robots, 2 donuts and 3 outside objects (town set)`, cardIds: ids }));
    if (!r.ok) setMsg(r.reason);
  };
  const choose = (id: string) => {
    setPick(id);
    const e = EXPLAIN.find((x) => x.id === id)!;
    if (!e.ok || !run || !ready) return;
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "grid-read", runId: run.id, modelId: run.modelId, choice: id, data: { cell: worst ? `${worst.intended}>${worst.predicted}` : opened.find((k) => { const [a, b] = k.split(">"); return a === b; }), label: e.label } }));
    if (!r.ok) setMsg(r.reason);
  };
  const at: 0 | 1 | 2 = done ? 2 : run ? 1 : 0;
  return (
    <Frame title="Run the Ghost Map" who="My Hatch on a named tray: where does it get confused?" at={at} done={done} onAdvance={onAdvance}>
      {!latest ? (
        <Note tone="warn">My Hatch has no taught version on this screen yet. Teach it in an earlier lesson first. Nothing is replaced.</Note>
      ) : !set ? (
        <section className="hb-panel">
          <h3>Get the Ghost Map tray</h3>
          <p className="hb-hint">Nine prepared drawings from the town set: 2 rockets, 2 robots, 2 donuts, and a mailbox, a ball and a house. None of them is one of My Hatch's teaching cards.</p>
          <BandButton testId="hb-map-tray" onClick={getTray}>Get the tray and seal it</BandButton>
        </section>
      ) : !run ? (
        <RunPanel ctx={ctx} testSetId={set.id} modelId={latest.id} caption={`Test My Hatch version ${modelNumber(world, latest.id)} on the Ghost Map tray`} />
      ) : (
        <>
          <section className="hb-panel">
            <h3>Version {modelNumber(world, run.modelId)} on the {MAP_SET} · {hatchReport(world, run.id)?.matched} of {hatchReport(world, run.id)?.tested} on the diagonal</h3>
            <p className="hb-hint">{worst ? "Open every number off the diagonal (the shaded squares) to see its drawings." : "Every scored drawing is on the diagonal. Open one diagonal number to see its drawings."}</p>
            <Grid ctx={ctx} runId={run.id} opened={opened} onOpen={(k) => setOpened((o) => (o.includes(k) ? o : [...o, k]))} testId="hb-map-grid" />
          </section>
          {!read && <BandHint>{ready ? "Pick why first" : "Open every shaded number first"}</BandHint>}
          {read ? <Note tone="ok">Saved: “{(read.data as { label: string }).label}”.</Note> : ready && (
            <section className="hb-panel">
              <span className="hb-label">{worst ? `${g.off[1] && g.off[1].ids.length === worst.ids.length ? "One of the biggest numbers off the diagonal" : "The biggest number off the diagonal"}: ${worst.ids.length} ${worst.intended === "else" ? "outside object" : name(worst.intended)}${worst.ids.length === 1 ? "" : "s"} named ${kind(worst.predicted)}. Why?` : "What can you say?"}</span>
              <div className="hb-col">
                {EXPLAIN.map((e) => <Choice key={e.id} label={e.label} selected={pick === e.id} verdict={pick === e.id ? (e.ok ? "correct" : "wrong") : undefined} onClick={() => choose(e.id)} testId={`hb-map-why-${e.id}`} />)}
              </div>
              {pick && !EXPLAIN.find((e) => e.id === pick)!.ok && <Note tone="warn">{(EXPLAIN.find((e) => e.id === pick) as { why?: string }).why}</Note>}
            </section>
          )}
          {latest.id !== run.modelId && <Note tone="info">My Hatch is now version {modelNumber(world, latest.id)}. This map describes version {modelNumber(world, run.modelId)}: it is history now.</Note>}
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </Frame>
  );
}

const WATCH_FALSE = [
  { id: "every-drawing", label: "It works on every drawing" },
  { id: "never-confused", label: "It never mixes up any names" },
];
/** Watch-outs a run's grid SUPPORTS, and the full list with two it does not.
 *  Shared by the L8 report and the L9 exhibit, so both judge the same way. */
function watchOptionsFor(world: HatchWorld, runId: string | undefined, classes: HatchClass[]) {
  const rg = gridOf(world, runId);
  const run = world.runs.find((r) => r.id === runId);
  const model = run ? world.models.find((m) => m.id === run.modelId) : undefined;
  const name = (id: string) => (id === "else" ? "Something Else" : nameOf(classes, id).toLowerCase());
  const supported = [
    ...rg.off.map((c) => ({ id: `cell:${c.intended}>${c.predicted}`, label: c.intended === "else" ? `Things it was never taught can be named ${name(c.predicted)}` : `${nameOf(classes, c.intended)} drawings can be named ${name(c.predicted)}` })),
    { id: "small-tray", label: `Tested on only ${run?.items.length ?? 9} prepared drawings` },
    ...(model && !model.classOrder.includes("else") ? [{ id: "no-else", label: "It has no Something Else name: outside objects get one of its three names" }] : []),
  ];
  const all = [...supported, ...WATCH_FALSE.filter((f) => !(f.id === "never-confused" && rg.off.length === 0))];
  return { supported, all };
}
function MyReport({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const mapSet = lessonSet(world, lessonId, "check", MAP_SET);
  const freshSet = lessonSet(world, lessonId, "fresh", "fresh tray");
  const mapRuns = mapSet ? world.runs.filter((r) => r.testSetId === mapSet.id) : [];
  const base = mapRuns[0];
  const g = gridOf(world, base?.id);
  const worst = g.off[0];
  const [decision, setDecision] = useState<"repair" | "keep" | null>(null);
  const [watch, setWatch] = useState<string[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const reports = notesOf(world, taskId, "report");
  const current = reports.filter((n) => n.modelId === latest?.id).slice(-1)[0];
  const history = reports.filter((n) => n !== current);
  const repaired = !!base && !!latest && latest.id !== base.modelId;
  const mapNow = latest ? mapRuns.filter((r) => r.modelId === latest.id).slice(-1)[0] : undefined;
  const freshNow = latest && freshSet ? world.runs.filter((r) => r.testSetId === freshSet.id && r.modelId === latest.id).slice(-1)[0] : undefined;
  // The report's run: a fresh-tray run after a repair (the map tray is
  // familiar now), or the map run when the version is unchanged.
  const reportRun = repaired ? freshNow : mapNow;
  const name = (id: string) => nameOf(classes, id).toLowerCase();
  const { supported, all: WATCH } = watchOptionsFor(world, reportRun?.id, classes);
  const watchOk = watch.length === 2 && watch.every((w) => supported.some((s) => s.id === w));
  const covered = lessonTaught(world, lessonId).covered;
  const done = !!current && covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const repair = () => {
    if (!worst) return;
    const ids = addPrepared(ctx, "hatch-l8-crate", "teach", (c) => c.classId === worst.intended);
    if (ids.length !== 2) { setMsg("The repair examples could not be added."); return; }
    const t = ctx.apply((l, w) => L.teachHatch(l, w, ORDER));
    if (!t.ok) setMsg(t.reason);
  };
  const getFresh = () => {
    const ids = addPrepared(ctx, "hatch-l8-fresh", "test");
    if (ids.length !== 9) { setMsg("Some fresh drawings could not be added."); return; }
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: "fresh tray: 9 new town-set drawings, the same mix", cardIds: ids, role: "fresh" }));
    if (!r.ok) setMsg(r.reason);
  };
  const toggle = (id: string) => setWatch((w) => (w.includes(id) ? w.filter((x) => x !== id) : w.length >= 2 ? [w[1], id] : [...w, id]));
  const save = () => {
    if (!reportRun || !latest || !watchOk) return;
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "report", modelId: latest.id, testSetId: reportRun.testSetId, runId: reportRun.id, choice: repaired ? "repair" : "keep", choices: watch, data: { labels: watch.map((id) => WATCH.find((x) => x.id === id)!.label), matched: hatchReport(world, reportRun.id)?.matched, tested: hatchReport(world, reportRun.id)?.tested } }));
    if (!r.ok) setMsg(r.reason);
  };
  const v = (id?: string) => (id ? modelNumber(world, id) : 0);
  const at: 0 | 1 | 2 = done ? 2 : decision || repaired ? 1 : 0;
  return (
    <Frame title="Make my report" who="My Hatch: one version, one named tray, one run" at={at} done={done} onAdvance={onAdvance}>
      {!latest || !base ? (
        <Note tone="warn">This report needs your Ghost Map run. Go back to “Run the Ghost Map” first.</Note>
      ) : (
        <>
          {current ? (
            <section className="hb-report hb-report-current" data-testid="hb-report-current">
              <header><strong>Current report · My Hatch version {v(current.modelId)}</strong><span>{world.testSets.find((t) => t.id === current.testSetId)?.name.split(":")[0]}</span></header>
              <p className="hb-score"><strong>{String((current.data as { matched: number }).matched)}</strong> out of <strong>{String((current.data as { tested: number }).tested)}</strong> matched</p>
              <Grid ctx={ctx} runId={current.runId!} testId="hb-report-grid" />
              <ul className="hb-watch">{((current.data as { labels: string[] }).labels).map((l) => <li key={l}><strong>Watch out:</strong> {l}</li>)}</ul>
            </section>
          ) : (
            <>
              {!repaired && !decision && (
                <section className="hb-panel">
                  <h3>Version {v(base.modelId)} on the Ghost Map tray: {hatchReport(world, base.id)?.matched} of {hatchReport(world, base.id)?.tested} matched</h3>
                  <Grid ctx={ctx} runId={base.id} testId="hb-report-base" />
                  <BandHint>Choose repair or keep first</BandHint>
                  <span className="hb-label">Repair the biggest confusion, or keep My Hatch as it is?</span>
                  <div className="hb-row">
                    {worst && <Choice label={`Repair: add two ${worst.intended === "else" ? "Something Else" : name(worst.intended)} examples`} selected={false} onClick={() => setDecision("repair")} testId="hb-report-repair" />}
                    <Choice label="Keep My Hatch as it is" selected={false} onClick={() => setDecision("keep")} testId="hb-report-keep" />
                  </div>
                </section>
              )}
              {decision === "repair" && !repaired && (
                <section className="hb-panel">
                  <p className="hb-hint">Adds two prepared {worst?.intended === "else" ? "Something Else" : name(worst?.intended ?? "")} examples to My Hatch and teaches a new version. The Ghost Map tray stays exactly the same.</p>
                  <BandButton testId="hb-report-teach" onClick={repair}>Add them and teach</BandButton>
                </section>
              )}
              {repaired && !mapNow && !world.stale && <RunPanel ctx={ctx} testSetId={mapSet!.id} modelId={latest.id} caption={`Repair check: version ${v(latest.id)} on the SAME Ghost Map tray`} />}
              {repaired && mapNow && (
                <section className="hb-panel" data-testid="hb-report-compare">
                  <h3>Same tray, item by item</h3>
                  {(() => {
                    const b0 = hatchReport(world, base.id), a0 = hatchReport(world, mapNow.id);
                    if (!b0 || !a0) return null;
                    const verdict = a0.matched < b0.matched ? "worse" : a0.matched > b0.matched ? "better" : "the same";
                    return (
                      <p className="hb-hint" data-testid="hb-report-compare-score" data-verdict={verdict}>
                        Version {v(base.modelId)}: {b0.matched} of {b0.tested} matched. Version {v(mapNow.modelId)}: {a0.matched} of {a0.tested} matched.
                        {verdict === "worse" ? " The repair made this tray WORSE: new examples can pull other drawings to the wrong name. Your report must show what really happened." : verdict === "the same" ? " The score did not change." : ""}
                      </p>
                    );
                  })()}
                  <div className="hb-rows">
                    {base.items.map((b) => {
                      const a = mapNow.items.find((x) => x.cardId === b.cardId);
                      const c = world.cards.get(b.cardId);
                      const changed = a?.predicted !== b.predicted;
                      return (
                        <div key={b.cardId} className="hb-runrow">
                          {c && <Thumb px={pxOfB64(c.b64)} size={34} />}
                          <span>It is {nameOf(classes, b.expected)}</span>
                          <span>version {v(base.modelId)}: <strong>{nameOf(classes, b.predicted)}</strong></span>
                          <span>version {v(mapNow.modelId)}: <strong>{nameOf(classes, a?.predicted)}</strong></span>
                          {changed && <span className="hb-badge is-warn">changed</span>}
                        </div>
                      );
                    })}
                  </div>
                  <Note tone="info">This tray guided the repair, so this is a repair check, not a fresh test. Check fresh drawings next.</Note>
                </section>
              )}
              {repaired && mapNow && !freshSet && (
                <section className="hb-panel">
                  <h3>A separately reserved fresh tray</h3>
                  <BandButton testId="hb-report-fresh" bandLabel="Get nine new drawings" onClick={getFresh}>Get nine new drawings and seal them</BandButton>
                </section>
              )}
              {/* Repair check first, then fresh: after a later lesson teaches a
                  new version, only one run is offered at a time. */}
              {repaired && mapNow && freshSet && !freshNow && <RunPanel ctx={ctx} testSetId={freshSet.id} modelId={latest.id} caption={`Version ${v(latest.id)} on the fresh tray`} />}
              {reportRun && (
                <section className="hb-panel" data-testid="hb-report-draft">
                  <h3>Your report: version {v(reportRun.modelId)}, {repaired ? "fresh tray" : "Ghost Map tray"}: {hatchReport(world, reportRun.id)?.matched} of {hatchReport(world, reportRun.id)?.tested} matched</h3>
                  <Grid ctx={ctx} runId={reportRun.id} testId="hb-report-draft-grid" />
                  <span className="hb-label">Choose TWO watch-outs your evidence supports</span>
                  <div className="hb-col">
                    {WATCH.map((w) => {
                      const sel = watch.includes(w.id);
                      const ok = supported.some((s) => s.id === w.id);
                      return <Choice key={w.id} label={w.label} selected={sel} verdict={sel ? (ok ? "correct" : "wrong") : undefined} onClick={() => toggle(w.id)} testId={`hb-report-watch-${w.id.replace(/[^a-z-]/g, "-")}`} />;
                    })}
                  </div>
                  {watch.some((w) => !supported.some((s) => s.id === w)) && <Note tone="warn">Your grid does not show that. A watch-out must come from your saved results.</Note>}
                  <BandButton testId="hb-report-save" disabled={!watchOk} hint="Choose two watch-outs first" onClick={save}>{`Save the report for version ${v(reportRun.modelId)}`}</BandButton>
                </section>
              )}
            </>
          )}
          {history.length > 0 && (
            <section className="hb-panel" data-testid="hb-report-history">
              <h3>Earlier reports (history)</h3>
              {history.map((n) => {
                const d = n.data as { matched: number; tested: number; labels: string[] };
                return <div key={n.id} className="hb-report hb-report-history-item">
                  <header><strong>Version {v(n.modelId)} · history</strong><span>{world.testSets.find((t) => t.id === n.testSetId)?.name.split(":")[0]}</span></header>
                  <p className="hb-score"><strong>{d.matched}</strong> out of <strong>{d.tested}</strong> matched</p>
                  {n.runId && <Grid ctx={ctx} runId={n.runId} testId={`hb-report-history-grid-${n.id}`} />}
                  <ul className="hb-watch">{(d.labels ?? []).map((l) => <li key={l}><strong>Watch out:</strong> {l}</li>)}</ul>
                  <p className="hb-hint">This report still describes version {v(n.modelId)}; My Hatch has changed since.</p>
                </div>;
              })}
            </section>
          )}
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </Frame>
  );
}

/** A practice report that pools two versions and counts one run twice. Its
 *  rows are computed by the engine (two prepared Hatches on the Ghost Map
 *  tray), never typed in. */
function ReportFix({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "report-fix");
  const runs = useMemo(() => {
    const tray = packCards("hatch-l8-map");
    const v2 = packCards("hatch-l7-lab").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) }));
    const v3 = [...v2, ...packCards("hatch-l8-crate").filter((c) => c.classId === "robot").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) }))];
    const rowsFor = (m: typeof v2) => tray.map((c) => ({ id: c.id, expected: c.classId, got: labAsk(m, pxOfPack(c))?.answer ?? null, doodle: c.doodle }));
    const a = rowsFor(v2), b = rowsFor(v3);
    return [
      { id: "A", label: "Run A · version 2", version: 2, rows: a },
      { id: "B", label: "Run B · version 3", version: 3, rows: b },
      { id: "B2", label: "Run B · version 3 (the same run, added again)", version: 3, rows: b },
    ];
  }, []);
  const tally = (ids: string[]) => { const rs = runs.filter((r) => ids.includes(r.id)).flatMap((r) => r.rows); return { m: rs.filter((x) => x.got === x.expected).length, t: rs.length }; };
  const all = tally(["A", "B", "B2"]);
  const [kept, setKept] = useState<string[]>(["A", "B", "B2"]);
  const [built, setBuilt] = useState(false);
  const [claim, setClaim] = useState<string | null>(null);
  const keptOk = kept.length === 1 && (kept[0] === "B" || kept[0] === "B2");
  const why = kept.includes("A") ? "Run A was on version 2. A report describes ONE version." : kept.includes("B") && kept.includes("B2") ? "That counts the same nine drawings twice." : kept.length === 0 ? "Keep the run for the version you are reporting." : null;
  const t = tally(kept);
  const CLAIMS = keptOk ? [
    { id: "exact", label: `Version 3, run B: ${t.m} of ${t.t} matched`, ok: true },
    { id: "double", label: `Version 3: ${t.m * 2} of ${t.t * 2} matched`, ok: false, why: "Doubling both numbers still counts one run twice." },
    { id: "pooled", label: `${all.m} of ${all.t} matched`, ok: false, why: "That is the old pooled total: two versions and a duplicate." },
  ] : [];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const pick = (id: string) => {
    setClaim(id);
    const c = CLAIMS.find((x) => x.id === id)!;
    if (c.ok) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "report-fix", data: { pooled: `${all.m} of ${all.t}`, fixed: `${t.m} of ${t.t}`, version: 3, kept: kept[0] } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : built ? 1 : 0;
  return (
    <Frame title="Fix the practice report" who="A prepared report with two mistakes in its totals" at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <section className="hb-panel" data-testid="hb-fix-saved-runs">
          <h3>Which run belongs in the report?</h3>
          <div className="hb-rows">{runs.map((r) => <div key={r.id} className="hb-runrow">
            <strong>{r.label}</strong><span>{r.rows.filter((x) => x.got === x.expected).length} of {r.rows.length} matched</span>
            <span className={`hb-badge ${r.id === (saved!.data as { kept: string }).kept ? "is-ok" : "is-warn"}`}>{r.id === (saved!.data as { kept: string }).kept ? "Kept once" : r.id === "A" ? "Different version" : "Duplicate run"}</span>
          </div>)}</div>
          <div className="hb-compare">
            <div className="hb-side"><h3>Before: mixed report</h3><p>{String((saved!.data as { pooled: string }).pooled)} matched across two versions and a duplicate.</p></div>
            <div className="hb-side"><h3>After: version 3, run B</h3><p><strong>{String((saved!.data as { fixed: string }).fixed)}</strong> matched on one run.</p></div>
          </div>
        </section>
      ) : (
        <>
          <section className="hb-panel is-claim" data-testid="hb-fix-claim">
            <h3>Practice report: “Hatch matched {all.m} of {all.t}!”</h3>
            <p className="hb-hint">It adds up every row below. Keep only the rows that belong in ONE report.</p>
          </section>
          {runs.map((r) => (
            <section key={r.id} className={`hb-panel ${kept.includes(r.id) ? "" : "is-dropped"}`} data-testid={`hb-fix-run-${r.id}`}>
              <div className="hb-row">
                <strong>{r.label}</strong>
                <span className="hb-hint">{r.rows.filter((x) => x.got === x.expected).length} of {r.rows.length} matched</span>
                {!built && <Choice label={kept.includes(r.id) ? "In the report" : "Left out"} selected={kept.includes(r.id)} onClick={() => setKept((k) => (k.includes(r.id) ? k.filter((x) => x !== r.id) : [...k, r.id]))} testId={`hb-fix-keep-${r.id}`} />}
              </div>
              <div className="hb-mini">
                {r.rows.map((x) => <span key={x.id} className={`hb-minirow ${x.got === x.expected ? "is-ok" : "is-miss"}`}><Thumb px={new Float32Array(1024)} doodle={x.doodle} size={30} />{emojiOf(classes, x.got)}</span>)}
              </div>
            </section>
          ))}
          {!built && (
            <section className="hb-panel">
              {why && <Note tone="warn">{why}</Note>}
              <BandButton testId="hb-fix-rebuild" disabled={!keptOk} hint="Keep just one run first" onClick={() => setBuilt(true)}>Rebuild the totals</BandButton>
            </section>
          )}
          {built && (
            <section className="hb-panel">
              <BandHint>Pick what the report should say</BandHint>
              <span className="hb-label">What should the report say now?</span>
              <div className="hb-col">
                {CLAIMS.map((c) => <Choice key={c.id} label={c.label} selected={claim === c.id} verdict={claim === c.id ? (c.ok ? "correct" : "wrong") : undefined} onClick={() => pick(c.id)} testId={`hb-fix-claim-${c.id}`} />)}
              </div>
              {claim && !CLAIMS.find((c) => c.id === claim)!.ok && <Note tone="warn">{(CLAIMS.find((c) => c.id === claim) as { why?: string }).why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}


/* ─── L9 · Drop Day: the Module 7 capstone ────────────────────────────────── */

/** A visitor tests My Hatch: a partner (pseudonym) names, then draws, one of
 *  each; or a child on their own uses the labelled practice set. Visitor
 *  drawings are TEST drawings: they are never taught. */
function VisitorTest({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, taskId, lessonId } = ctx;
  const model = world.latestModel;
  const set = lessonSet(world, lessonId, "check", "visitors");
  const run = set ? world.runs.filter((r) => r.testSetId === set.id && r.taskId === taskId).slice(-1)[0] : undefined;
  const artist = set ? world.cards.get(set.cardIds[0])?.artist : undefined;
  const solo = artist === "town-set";
  const done = !!run;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const at: 0 | 1 | 2 = done ? 2 : set ? 1 : 0;
  return (
    <Frame title="The visitor test" who="A visitor draws. You predict, then check." at={at} done={done} onAdvance={onAdvance}>
      {!model ? (
        <Note tone="warn">My Hatch has no taught version on this screen yet. Teach it in an earlier lesson first. Nothing is replaced.</Note>
      ) : !set ? (
        <OtherHandsPicker ctx={ctx} role="check" townPack="hatch-l9-visitors" setLabel="visitors" testIdPrefix="hb-vis" />
      ) : !run ? (
        <RunPanel ctx={ctx} testSetId={set.id} modelId={model.id} predict caption={`Show My Hatch version ${modelNumber(world, model.id)} to ${solo ? "the practice drawings" : artist ? ARTIST_NAME[artist] : "the visitor"}`} />
      ) : (
        <>
          <ReportCard ctx={ctx} runId={run.id} title={solo ? "Solo practice: prepared visitor drawings" : `${artist ? ARTIST_NAME[artist] : "The visitor"}'s drawings`} />
          <Note tone="info">{solo
            ? "These are prepared practice drawings, not a real visitor's. Your exhibit will say so."
            : "The visitor's drawings were tested, not taught: My Hatch did not learn anything from them."}</Note>
        </>
      )}
    </Frame>
  );
}

/** A prepared exhibit with a stale report: version 3 on display, version 2's
 *  report pinned beside it. Real engine results for both (eval-trainer L9). */
function StaleExhibit({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId } = ctx;
  const saved = savedLab(world, taskId, "stale-exhibit");
  const tray = packCards("hatch-l8-map");
  const { oldScore, rows } = useMemo(() => {
    const v2 = packCards("hatch-l7-lab").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) }));
    const v3 = [...v2, ...packCards("hatch-l7-else-crate").map((c) => ({ id: c.id, label: c.classId, px: pxOfPack(c) }))];
    const old = tray.filter((c) => labAsk(v2, pxOfPack(c))?.answer === c.classId).length;
    return { oldScore: old, rows: tray.map((c) => ({ c, got: labAsk(v3, pxOfPack(c), ORDER4)?.answer ?? null })) };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const now = rows.filter((r) => r.got === r.c.classId).length;
  const [spot, setSpot] = useState<string | null>(null);
  const [ran, setRan] = useState(false);
  const [claim, setClaim] = useState<string | null>(null);
  const SPOT = [
    { id: "versions", label: "The report is about version 2, but version 3 is on display", ok: true, why: "Yes. A report describes the version it tested, and that is not the one on display." },
    { id: "match", label: "They match: same exhibit, same report", ok: false, why: "Read the version on each label." },
    { id: "tray", label: "The tray is wrong", ok: false, why: "Both name the same Ghost Map tray. It is the VERSION that differs." },
  ];
  const CLAIMS = [
    { id: "current", label: `Version 3, Ghost Map tray: ${now} of 9 matched`, ok: true, why: "Yes. That is what the Hatch on display really did." },
    { id: "keep-old", label: `Keep version 2's ${oldScore} of 9: it was tested already`, ok: false, why: "That number describes version 2, not the Hatch on display." },
    { id: "both", label: `Show both as one score: ${oldScore + now} of 18`, ok: false, why: "Two versions never become one score." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const pick = (id: string) => {
    setClaim(id);
    if (CLAIMS.find((c) => c.id === id)!.ok) ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "stale-exhibit", data: { old: `${oldScore} of 9`, now: `${now} of 9` } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : spot === "versions" ? 1 : 0;
  return (
    <Frame title="Fix the stale exhibit" who="A prepared practice exhibit. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <section className="hb-panel" data-testid="hb-stale-saved-compare">
          <h3>The report now matches the version on display</h3>
          <div className="hb-compare">
            <div className="hb-side"><h3>Before: version 2 report</h3><p>Ghost Map tray · {String((saved!.data as { old: string }).old)} matched</p></div>
            <div className="hb-side"><h3>After: version 3 on display</h3><p>Ghost Map tray · <strong>{String((saved!.data as { now: string }).now)}</strong> matched</p></div>
          </div>
          <div className="hb-mini">{rows.map(({ c, got }) => <span key={c.id} className={`hb-minirow ${got === c.classId ? "is-ok" : "is-miss"}`}><Thumb px={pxOfPack(c)} doodle={c.doodle} size={34} />{emojiOf(classes, got)}</span>)}</div>
          <Note tone="info">The nine drawings were run on version 3. Version 2's score stays history, not part of this report.</Note>
        </section>
      ) : (
        <>
          <section className="hb-panel is-claim" data-testid="hb-stale-exhibit">
            <h3>On display: Practice Hatch version 3 (it has a Something Else name)</h3>
            <p className="hb-hint">Report pinned beside it: <strong>version 2</strong> · Ghost Map tray · {oldScore} of 9 matched</p>
          </section>
          <section className="hb-panel">
            <span className="hb-label">What is wrong with this exhibit?</span>
            <div className="hb-col">
              {SPOT.map((o) => <Choice key={o.id} label={o.label} selected={spot === o.id} verdict={spot === o.id ? (o.ok ? "correct" : "wrong") : undefined} onClick={() => setSpot(o.id)} testId={`hb-stale-spot-${o.id}`} />)}
            </div>
            {spot && <Note tone={SPOT.find((o) => o.id === spot)!.ok ? "ok" : "warn"}>{SPOT.find((o) => o.id === spot)!.why}</Note>}
            {spot === "versions" && !ran && <BandButton testId="hb-stale-run" bandLabel="Run version 3 on the tray" onClick={() => setRan(true)}>Run version 3 on the Ghost Map tray</BandButton>}
            {spot !== "versions" && !ran && <BandHint>Find what is wrong first</BandHint>}
          </section>
          {ran && (
            <section className="hb-panel" data-testid="hb-stale-result">
              <h3>Version 3 on the Ghost Map tray: {now} of 9 matched</h3>
              <div className="hb-mini">
                {rows.map(({ c, got }) => <span key={c.id} className={`hb-minirow ${got === c.classId ? "is-ok" : "is-miss"}`}><Thumb px={pxOfPack(c)} doodle={c.doodle} size={34} />{emojiOf(classes, got)}</span>)}
              </div>
              <BandHint>Pick what it should say first</BandHint>
              <span className="hb-label">What should the exhibit say now?</span>
              <div className="hb-col">
                {CLAIMS.map((o) => <Choice key={o.id} label={o.label} selected={claim === o.id} verdict={claim === o.id ? (o.ok ? "correct" : "wrong") : undefined} onClick={() => pick(o.id)} testId={`hb-stale-claim-${o.id}`} />)}
              </div>
              {claim && <Note tone={CLAIMS.find((o) => o.id === claim)!.ok ? "ok" : "warn"}>{CLAIMS.find((o) => o.id === claim)!.why}</Note>}
            </section>
          )}
        </>
      )}
    </Frame>
  );
}

/** "My Exhibit", the Module 7 capstone artefact. Read only from saved records. */
function ExhibitCard({ ctx, note }: { ctx: Ctx; note: HatchNote }) {
  const { world } = ctx;
  const d = note.data as { version: number; matched: number; tested: number; tray: string; watchOuts: string[]; visitor: string; repairCheck?: string | null; decision: string; observation: string; explanation: string };
  return (
    <section className="hb-report hb-exhibit" data-testid="hb-exhibit-card">
      <header><strong>My Exhibit · My Hatch version {d.version}</strong><span>{d.tray}</span></header>
      <p className="hb-score"><strong>{d.matched}</strong> out of <strong>{d.tested}</strong> matched</p>
      {note.runId && world.runs.some((r) => r.id === note.runId) && <Grid ctx={ctx} runId={note.runId} testId="hb-exhibit-grid" />}
      <ul className="hb-watch">
        {d.watchOuts.map((w) => <li key={w}><strong>Watch out:</strong> {w}</li>)}
        <li><strong>Visitor test:</strong> {d.visitor}</li>
        {d.repairCheck && <li data-testid="hb-exhibit-repair"><strong>Repair check:</strong> {d.repairCheck}</li>}
        <li><strong>Decision:</strong> {d.decision}</li>
        <li><strong>Observation:</strong> {d.observation}</li>
        <li><strong>Limit:</strong> {d.explanation}</li>
      </ul>
    </section>
  );
}

const EXHIBIT_SET = "exhibit tray";
function MyExhibit({ ctx, onAdvance }: { ctx: Ctx; onAdvance?: () => void }) {
  const { world, classes, taskId, lessonId } = ctx;
  const latest = world.latestModel;
  const visSet = lessonSet(world, lessonId, "check", "visitors");
  const visRuns = visSet ? world.runs.filter((r) => r.testSetId === visSet.id) : [];
  const visBase = visRuns[0];
  const visNow = latest ? visRuns.filter((r) => r.modelId === latest.id).slice(-1)[0] : undefined;
  const artist = visSet ? world.cards.get(visSet.cardIds[0])?.artist : undefined;
  const solo = artist === "town-set";
  const changed = !!visBase && !!latest && latest.id !== visBase.modelId;
  const checkSet = lessonSet(world, lessonId, "fresh", EXHIBIT_SET);
  const checkNow = latest && checkSet ? world.runs.filter((r) => r.testSetId === checkSet.id && r.modelId === latest.id).slice(-1)[0] : undefined;
  // The report the exhibit stands on: the latest report for THIS version
  // (made in L8 or here). After a change here it must come from the exhibit tray.
  const current = latest ? world.notes.filter((n) => n.kind === "report" && n.modelId === latest.id).slice(-1)[0] : undefined;
  const exhibit = latest ? notesOf(world, taskId, "exhibit").filter((n) => n.modelId === latest.id).slice(-1)[0] : undefined;
  const [decision, setDecision] = useState<"keep" | "change" | null>(null);
  const [watch, setWatch] = useState<string[]>([]);
  const [obs, setObs] = useState<string | null>(null);
  const [why, setWhy] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);
  const covered = lessonTaught(world, lessonId).covered;
  const done = !!exhibit && covered;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const v = (id?: string) => (id ? modelNumber(world, id) : 0);
  const wrongVisit = visBase?.items.filter((i) => i.status === "scored" && i.predicted !== i.expected) ?? [];
  const target = wrongVisit[0]?.expected;
  const who = solo ? "the practice drawings" : artist ? ARTIST_NAME[artist] : "the visitor";
  const change = () => {
    if (!target) return;
    const ids = addPrepared(ctx, "hatch-l9-crate", "teach", (c) => c.classId === target);
    if (ids.length !== 2) { setMsg("The change examples could not be added."); return; }
    const t = ctx.apply((l, w) => L.teachHatch(l, w, ORDER));
    if (!t.ok) setMsg(t.reason);
  };
  const getTray = () => {
    const ids = addPrepared(ctx, "hatch-l9-check", "test");
    if (ids.length !== 9) { setMsg("Some exhibit drawings could not be added."); return; }
    const r = ctx.apply((l, w) => L.reserveHatchTestSet(l, w, { name: `${EXHIBIT_SET}: 9 new town-set drawings, the Ghost Map mix`, cardIds: ids, role: "fresh" }));
    if (!r.ok) setMsg(r.reason);
  };
  const { supported, all: WATCH } = watchOptionsFor(world, checkNow?.id, classes);
  const watchOk = watch.length === 2 && watch.every((w) => supported.some((s) => s.id === w));
  const toggle = (id: string) => setWatch((w) => (w.includes(id) ? w.filter((x) => x !== id) : w.length >= 2 ? [w[1], id] : [...w, id]));
  const saveReport = () => {
    if (!checkNow || !latest || !watchOk) return;
    const rep = hatchReport(world, checkNow.id);
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "report", modelId: latest.id, testSetId: checkNow.testSetId, runId: checkNow.id, choice: changed ? "repair" : "keep", choices: watch, data: { labels: watch.map((id) => WATCH.find((x) => x.id === id)!.label), matched: rep?.matched, tested: rep?.tested } }));
    if (!r.ok) setMsg(r.reason);
  };
  const cr = current?.data as { labels: string[]; matched: number; tested: number } | undefined;
  const trayName = current ? world.testSets.find((t) => t.id === current.testSetId)?.name.split(":")[0] ?? "a named tray" : "";
  // The visitor test is the FIRST run on the visitor drawings. After a change,
  // rerunning those same drawings is a repair check (they guided the change),
  // never a second, independent visitor test: it is saved and shown as such.
  const visitorRun = visBase;
  const visRep = visitorRun ? hatchReport(world, visitorRun.id) : null;
  const repairRun = changed && visNow && visNow.id !== visBase?.id ? visNow : undefined;
  const repairRep = repairRun ? hatchReport(world, repairRun.id) : null;
  const visitorMiss = visitorRun?.items.find((i) => i.status === "scored" && i.predicted !== i.expected);
  const visitSource = solo ? "solo practice" : `${who}'s test`;
  const OBS = visRep ? [
    { id: "observed", label: visitorMiss
      ? `In ${visitSource}, a drawing marked ${nameOf(classes, visitorMiss.expected)} was named ${nameOf(classes, visitorMiss.predicted)} by version ${v(visitorRun?.modelId)}.`
      : `In ${visitSource}, all ${visRep.tested} scored drawings matched on version ${v(visitorRun?.modelId)}.`, ok: true },
    { id: "overclaim", label: visitorMiss ? "Every drawing in that test matched." : "This proves My Hatch will name every future drawing correctly.", ok: false },
  ] : [];
  const WHY = cr ? [
    { id: "bounded", label: cr.matched < cr.tested ? `It matched ${cr.matched} of ${cr.tested} on the ${trayName}, and it can still get some drawings wrong.` : `It matched all ${cr.tested} on the ${trayName}, but that is only ${cr.tested} drawings.`, ok: true },
    { id: "untested", label: "We have not tested every kind of drawing, so we cannot say how it does on those.", ok: true },
    { id: "every", label: "It works on every drawing now.", ok: false, why: "Your report shows only the drawings you tested." },
    { id: "visitors-taught", label: "The visitor's drawings taught it, so it is better now.", ok: false, why: "Visitor drawings were tested, never taught. Only a change you taught makes a new version." },
  ] : [];
  const saveExhibit = (id: string) => {
    setWhy(id);
    const e = WHY.find((x) => x.id === id)!;
    if (!e.ok || !latest || !current || !obs || !cr) return;
    const o = OBS.find((x) => x.id === obs)!;
    if (!o.ok) return;
    const r = ctx.apply((l, w) => L.addHatchNote(l, w, { taskId, kind: "exhibit", modelId: latest.id, runId: current.runId, testSetId: current.testSetId, choice: id, data: {
      version: v(latest.id), matched: cr.matched, tested: cr.tested, tray: trayName, watchOuts: cr.labels,
      visitor: visRep ? `${solo ? "practice drawings (solo)" : ARTIST_NAME[artist!]}: ${visRep.matched} of ${visRep.tested} matched on version ${v(visitorRun?.modelId)}` : "not run",
      // Where the visitor drawings came from, as a field: recaps read this,
      // never the wording of a sentence.
      visitorSource: solo ? "solo-practice" : "partner", visitorArtist: artist ?? null,
      repairCheck: repairRep ? `the same visitor drawings on version ${v(repairRun?.modelId)}: ${repairRep.matched} of ${repairRep.tested} matched (seen before the change, not a fresh test)` : null,
      decision: changed ? `changed: added two ${nameOf(classes, target).toLowerCase()} examples, then checked again` : "kept My Hatch as it is",
      observation: o.label, explanation: e.label, visitorRunId: visitorRun?.id, repairRunId: repairRun?.id ?? null, reportNoteId: current.id,
    } }));
    if (!r.ok) setMsg(r.reason);
  };
  const at: 0 | 1 | 2 = done ? 2 : current ? 1 : 0;
  const needReport = !current;
  const needVisitorRecheck = changed && !visNow && !world.stale;
  return (
    <Frame title="My Exhibit" who="My Hatch, its report, and its limits" at={at} done={done} onAdvance={onAdvance}>
      {!latest || !visBase || !visSet ? (
        <Note tone="warn">The exhibit needs your visitor test. Go back to “The visitor test” first.</Note>
      ) : exhibit ? (
        <ExhibitCard ctx={ctx} note={exhibit} />
      ) : (
        <>
          <section className="hb-panel" data-testid="hb-ex-status">
            <h3>On display: My Hatch version {v(latest.id)}</h3>
            <p className="hb-hint">{current && cr ? `Its report: ${trayName}, ${cr.matched} of ${cr.tested} matched.` : `No report for version ${v(latest.id)} yet: it needs one before it is shown.`}</p>
            <p className="hb-hint">Visitor test ({solo ? "solo practice" : who}): {hatchReport(world, visBase.id)?.matched} of {hatchReport(world, visBase.id)?.tested} matched on version {v(visBase.modelId)}.</p>
          </section>
          {!changed && !decision && (
            <section className="hb-panel">
              <BandHint>Choose keep or change first</BandHint>
              <span className="hb-label">Does the visitor test show something worth changing?</span>
              <div className="hb-row">
                <Choice label="Keep My Hatch as it is" selected={false} onClick={() => setDecision("keep")} testId="hb-ex-keep" />
                {target && <Choice label={`Change it: add two ${nameOf(classes, target).toLowerCase()} examples`} selected={false} onClick={() => setDecision("change")} testId="hb-ex-change" />}
              </div>
              {!target && <p className="hb-hint">Every visitor drawing matched, so there is nothing to repair. Keeping it is the honest choice.</p>}
            </section>
          )}
          {decision === "change" && !changed && (
            <section className="hb-panel">
              <p className="hb-hint">Adds two prepared {nameOf(classes, target).toLowerCase()} examples to My Hatch and teaches a new version. The visitor's drawings stay test drawings.</p>
              <BandButton testId="hb-ex-teach" onClick={change}>Add them and teach</BandButton>
            </section>
          )}
          {needVisitorRecheck && <RunPanel ctx={ctx} testSetId={visSet.id} modelId={latest.id} caption={`Repair check: version ${v(latest.id)} on the SAME visitor drawings`} />}
          {(decision === "keep" || changed) && !needVisitorRecheck && needReport && (
            !checkSet ? (
              <section className="hb-panel">
                <h3>A separately reserved exhibit tray</h3>
                <p className="hb-hint">Nine new town-set drawings with the Ghost Map mix: 2 rockets, 2 robots, 2 donuts, 3 outside objects.</p>
                <BandButton testId="hb-ex-tray" onClick={getTray}>Get the tray and seal it</BandButton>
              </section>
            ) : !checkNow ? (
              <RunPanel ctx={ctx} testSetId={checkSet.id} modelId={latest.id} caption={`Version ${v(latest.id)} on the exhibit tray`} />
            ) : (
              <section className="hb-panel" data-testid="hb-ex-report">
                <h3>Report for version {v(latest.id)}: exhibit tray, {hatchReport(world, checkNow.id)?.matched} of {hatchReport(world, checkNow.id)?.tested} matched</h3>
                <Grid ctx={ctx} runId={checkNow.id} testId="hb-ex-grid" />
                <span className="hb-label">Choose TWO watch-outs your evidence supports</span>
                <div className="hb-col">
                  {WATCH.map((w) => {
                    const sel = watch.includes(w.id);
                    const ok = supported.some((s) => s.id === w.id);
                    return <Choice key={w.id} label={w.label} selected={sel} verdict={sel ? (ok ? "correct" : "wrong") : undefined} onClick={() => toggle(w.id)} testId={`hb-ex-watch-${w.id.replace(/[^a-z-]/g, "-")}`} />;
                  })}
                </div>
                {watch.some((w) => !supported.some((s) => s.id === w)) && <Note tone="warn">Your grid does not show that. A watch-out must come from your saved results.</Note>}
                <BandButton testId="hb-ex-report-save" disabled={!watchOk} hint="Choose two watch-outs first" onClick={saveReport}>{`Save the report for version ${v(latest.id)}`}</BandButton>
              </section>
            )
          )}
          {current && (decision === "keep" || changed) && !needVisitorRecheck && (
            <section className="hb-panel" data-testid="hb-ex-final">
              <BandHint>Answer both questions first</BandHint>
              <span className="hb-label">What did the visitor test show?</span>
              <div className="hb-col">
                {OBS.map((o) => <Choice key={o.id} label={o.label} selected={obs === o.id} verdict={obs === o.id ? (o.ok ? "correct" : "wrong") : undefined} onClick={() => setObs(o.id)} testId={`hb-ex-obs-${o.id}`} />)}
              </div>
              {obs && !OBS.find((o) => o.id === obs)?.ok && <Note tone="warn">Look at the visitor test. Describe only the drawings that were checked.</Note>}
              {obs && OBS.find((o) => o.id === obs)?.ok && (
                <>
                  <span className="hb-label">One honest line about its limits</span>
                  <div className="hb-col">
                    {WHY.map((o) => <Choice key={o.id} label={o.label} selected={why === o.id} verdict={why === o.id ? (o.ok ? "correct" : "wrong") : undefined} onClick={() => saveExhibit(o.id)} testId={`hb-ex-why-${o.id}`} />)}
                  </div>
                  {why && !WHY.find((o) => o.id === why)!.ok && <Note tone="warn">{(WHY.find((o) => o.id === why) as { why?: string }).why}</Note>}
                </>
              )}
            </section>
          )}
        </>
      )}
      {msg && <Note tone="warn">{msg}</Note>}
    </Frame>
  );
}

/* ─── the stage ───────────────────────────────────────────────────────────── */

const BOARDS: Record<HatchBoardId, (p: { ctx: Ctx; onAdvance?: () => void }) => ReactElement> = {
  "lab-predict": LabPredict,
  "label-fix": LabelFix,
  "my-first": MyFirst,
  "mixed-queue": MixedQueue,
  "duplicate": Duplicate,
  "my-collection": MyCollection,
  "reserve-test": ReserveTest,
  "compare-versions": CompareVersions,
  "report-denominator": ReportDenominator,
  "other-hands": OtherHands,
  "provenance-fix": ProvenanceFix,
  "variety-fix": VarietyFix,
  "sandbox-sabotage": SandboxSabotage,
  "junk-fault": JunkFault,
  "sabotage-report": SabotageReport,
  "style-case": StyleCase,
  "style-audit": StyleAudit,
  "denominator-dashboard": DenominatorDashboard,
  "ghost-tray": GhostTray,
  "else-repair": ElseRepair,
  "my-ghosts": MyGhosts,
  "grid-run": GridRun,
  "my-report": MyReport,
  "report-fix": ReportFix,
  "visitor-test": VisitorTest,
  "stale-exhibit": StaleExhibit,
  "my-exhibit": MyExhibit,
};

export const HatchStage = forwardRef<MazeStageRef, HatchStageProps>(function HatchStage(
  { board, classes, lessonId, taskId, onWin, onValidityChange, onAdvance },
  ref,
) {
  const projects = useStore((s) => s.projects);
  const carry = useStore((s) => s.blipCarry);
  const world = useMemo(() => resolveHatchWorld(hatchRows(projects, carry), ORDER), [projects, carry]);
  const wonRef = useRef(false);
  const validRef = useRef<boolean | null>(null);
  const [resetKey, setResetKey] = useState(0);

  const apply = useCallback<Apply>((fn) => {
    const st = useStore.getState();
    const rows = hatchRows(st.projects, st.blipCarry);
    const w = resolveHatchWorld(rows, ORDER);
    const own = rows[lessonId] ?? emptyHatchLedger(lessonId);
    const r = fn(own, w);
    if (r.ok && r.ledger !== own) st.hatchApply(lessonId, () => r.ledger);
    return r;
  }, [lessonId]);

  const report = useCallback((valid: boolean) => {
    if (validRef.current === valid) return;
    validRef.current = valid;
    onValidityChange?.(valid);
    if (valid && !wonRef.current) { wonRef.current = true; onWin?.(); }
    if (!valid) wonRef.current = false;
  }, [onValidityChange, onWin]);

  const reset = useCallback(() => { setResetKey((k) => k + 1); }, []);
  useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (validRef.current ? "win" : "running") }), [reset]);

  const ctx = useMemo<Ctx>(() => ({ lessonId, taskId, world, classes, apply, report }), [lessonId, taskId, world, classes, apply, report]);
  const Board = BOARDS[board];
  return (
    <div className="hb-root" data-board={board} data-testid="hatch-stage">
      <Board key={`${taskId}:${resetKey}`} ctx={ctx} onAdvance={onAdvance} />
    </div>
  );
});

export type { HatchCardState };
