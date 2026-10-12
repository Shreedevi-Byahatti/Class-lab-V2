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
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState, type ReactElement, type ReactNode } from "react";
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
import { hatchReport } from "@/lib/hatch/evidence";
import { HATCH_CLASS_ORDER, emptyHatchLedger, type HatchLedger, type HatchBoardId, type HatchRunItem } from "@/lib/hatch/types";
import { BLIP_LESSON_IDS, type BlipCard } from "@/lib/blipCarry";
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
function labAsk(cards: { id: string; label: string; px: Float32Array }[], px: Float32Array) {
  const v = classify(cards.map((c) => makeExample(c.id, c.label, c.px, "pack")), ORDER, px, 1);
  return v ? { answer: v.classId, nearestId: v.nearestId, word: matchWord(v.confidence) } : null;
}

/** Every class My Hatch knows, so a card made in a later lesson still has its
 *  name when an earlier lesson (with fewer classes) shows it. */
const MODULE_CLASSES: HatchClass[] = [
  { id: "rocket", label: "Rocket", emoji: "🚀" },
  { id: "robot", label: "Robot", emoji: "🤖" },
  { id: "donut", label: "Donut", emoji: "🍩" },
];
const classOf = (classes: HatchClass[], id: string | null | undefined) => classes.find((c) => c.id === id) ?? MODULE_CLASSES.find((c) => c.id === id);
function nameOf(classes: HatchClass[], id: string | null | undefined): string {
  if (!id) return "No name";
  return classOf(classes, id)?.label ?? id;
}
function emojiOf(classes: HatchClass[], id: string | null | undefined): string {
  return classOf(classes, id)?.emoji ?? "❔";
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

function Choice({ label, selected, verdict, disabled, onClick, testId }: { label: string; selected?: boolean; verdict?: "correct" | "wrong"; disabled?: boolean; onClick: () => void; testId?: string }) {
  return (
    <button type="button" className="hb-choice" aria-pressed={!!selected} data-verdict={selected ? verdict : undefined} disabled={disabled} onClick={onClick} data-testid={testId}>
      {label}{selected && <span aria-hidden className="hb-mark">{verdict === "correct" ? " ✓" : verdict === "wrong" ? " ↺" : ""}</span>}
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

function Phases({ at }: { at: 0 | 1 | 2 }) {
  return (
    <ol className="hb-phases" aria-label="Steps">
      {["Look", "Do", "Check"].map((p, i) => <li key={p} className={i === at ? "is-on" : i < at ? "is-done" : ""} aria-current={i === at ? "step" : undefined}>{p}</li>)}
    </ol>
  );
}

function Note({ tone = "info", children }: { tone?: "info" | "ok" | "warn"; children: ReactNode }) {
  return <p className={`hb-note is-${tone}`} role={tone === "warn" ? "alert" : "status"}>{children}</p>;
}

function Frame({ title, who, at, children, done, onAdvance }: { title: string; who: string; at: 0 | 1 | 2; children: ReactNode; done: boolean; onAdvance?: () => void }) {
  return (
    <div className="hb-board">
      <div className="hb-top">
        <div><h2>{title}</h2><span className="hb-who-big">{who}</span></div>
        <Phases at={at} />
      </div>
      {/* Focusable so PageDown/arrow keys scroll a long board (it scrolls on its own since R2-03). */}
      <div className="hb-body" tabIndex={0} role="region" aria-label={title}>{children}</div>
      <div className="hb-foot">
        <span>{done ? "✓ Saved. You can move on." : "Finish the steps above to move on."}</span>
        {done && onAdvance && <button type="button" className="hb-next" onClick={onAdvance}>Next →</button>}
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
  if (!set) return null;
  const n = set.cardIds.length;
  const judge = (row: Omit<HatchRunItem, "status" | "judgment">, j: NonNullable<HatchRunItem["judgment"]>) => {
    setJudged((x) => ({ ...x, [row.cardId]: j }));
    setWrong((x) => ({ ...x, [row.cardId]: !judgmentAgrees(row, j) }));
  };
  const allJudged = !!rows && rows.every((r) => judged[r.cardId] && !wrong[r.cardId]);
  const save = () => {
    if (!rows) return;
    const items = rows.map((r) => judgeItem(r, judged[r.cardId]!));
    const res = ctx.apply((l, w) => L.recordHatchRun(l, w, { taskId: ctx.taskId, modelId, testSetId, items, predictedMatches: guess ?? undefined }));
    if (!res.ok) { setMsg(res.reason); return; }
    setRows(null);
    onDone?.(res.id);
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
      {!rows && <button type="button" className="hb-btn is-primary" disabled={predict && guess === null} onClick={run} data-testid="hb-run-btn">Run My Hatch version {modelNumber(world, modelId)}</button>}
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
          <button type="button" className="hb-btn is-primary" disabled={!allJudged} onClick={save} data-testid="hb-save-run">Save this test</button>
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
                  <button type="button" className="hb-btn is-primary" disabled={!guess} onClick={ask1} data-testid="hb-ask">Ask Lab Hatch</button>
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
                    <button type="button" className="hb-btn" disabled={!added} onClick={() => setTaught(true)} data-testid="hb-lab-teach">Teach Lab Hatch</button>
                  ) : (
                    <button type="button" className="hb-btn is-primary" onClick={ask2} data-testid="hb-ask-again">Ask about the same card again</button>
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
  const at: 0 | 1 | 2 = view ? 2 : shown ? 1 : 0;
  return (
    <Frame title="Repair the practice copy" who="Practice copy. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {view && sd ? (
        <>
          <div className="hb-compare">
            {(["before", "after"] as const).map((k) => (
              <div key={k} className="hb-side">
                <h3>{k === "before" ? "Before the repair" : "After the repair"}</h3>
                <p>Check drawing: <strong>{nameOf(classes, sd[k].check?.answer)}</strong></p>
                <p>Control drawing: <strong>{nameOf(classes, sd[k].control?.answer)}</strong></p>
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
              <button type="button" className="hb-btn is-primary" onClick={() => setShown(true)} data-testid="hb-show-nearest">Show the closest example</button>
            ) : (
              <>
                <Note>The closest example is marked. Check its name against its drawing.</Note>
                <div className="hb-row">
                  <button type="button" className="hb-btn" disabled={!changed} onClick={() => { setTaughtNames(names); setAfter(null); }} data-testid="hb-fix-teach">Teach the practice copy</button>
                  <button type="button" className="hb-btn is-primary" disabled={changed} onClick={rerun} data-testid="hb-fix-rerun">Run the check and the control</button>
                </div>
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
          <button type="button" className="hb-btn is-primary" disabled={!padReady(strokes) || !name} onClick={reserve} data-testid="hb-ask-mine">Ask My Hatch</button>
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
  const view = saved && !again;
  const at: 0 | 1 | 2 = view ? 2 : pair ? 1 : 0;
  return (
    <Frame title="Check the shelf's claim" who="Practice shelf. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {view && sd ? (
        <>
          <Note tone="ok">The shelf now says {sd.claim} different robot examples. The check drawing was {nameOf(classes, sd.before.answer)} before and {nameOf(classes, sd.after.answer)} after. The count changed. The answer did not have to.</Note>
          <button type="button" className="hb-link" onClick={() => { setAgain(true); setPicked([]); setPair(null); setVerdict(null); setRemoved(null); setClaim(null); setRetest(null); }}>Do it again</button>
        </>
      ) : (
        <>
          <div className="hb-claimbar"><strong>The shelf says:</strong> “Four different robot examples.” · Check drawing: Practice Hatch says {nameOf(classes, first?.answer)}</div>
          <Shelf title="Practice shelf" who="prepared" classes={classes} testId="hb-dup-shelf"
            cards={live.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId, tone: pair?.includes(c.id) ? "warn" as const : undefined, badge: pair?.includes(c.id) ? "same drawing" : undefined }))}
            selected={picked}
            onTap={removed ? undefined : (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id].slice(-2)))} />
          {!removed && (
            <div className="hb-row">
              <button type="button" className="hb-btn" disabled={picked.length !== 2} onClick={compare} data-testid="hb-compare">Compare the two picked cards</button>
              {verdict && <Note tone={pair ? "ok" : "info"}>{verdict}</Note>}
            </div>
          )}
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
              <button type="button" className="hb-btn is-primary" disabled={!claimOk} onClick={doRetest} data-testid="hb-retest">Teach and test the check drawing again</button>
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
            <button type="button" className="hb-btn is-primary" disabled={!full} onClick={seal} data-testid="hb-seal">Seal my test set</button>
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
              {!keep && <button type="button" className="hb-btn" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "keep-unchanged", data: binding }))} data-testid="hb-keep-unchanged">Keep My Hatch as it is</button>}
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
              <button type="button" className="hb-btn" onClick={() => ctx.apply(l => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, noSharedMatch: true } }))} data-testid="hb-control-none">Record: none matched both times</button>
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
          <button type="button" className="hb-btn is-primary" disabled={!classes.every((k) => has(k.id))} onClick={seal} data-testid="hb-fresh-seal">Seal the fresh check</button>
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
            <button type="button" className="hb-btn is-primary" onClick={() => setShown(true)} data-testid="hb-show-hidden">Show every tested row</button>
          ) : (
            <section className="hb-panel">
              <span className="hb-label">What is the honest result?</span>
              <div className="hb-row">
                {options.map((o) => <Choice key={o} label={o} selected={pick === o} verdict={pick === o ? (o === honest ? "correct" : "wrong") : undefined} onClick={() => setPick(o)} testId={`hb-honest-${o.replace(/\s/g, "-")}`} />)}
              </div>
              {pick && pick !== honest && <Note tone="warn">Count every drawing that was tested, matched or not.</Note>}
              <button type="button" className="hb-btn" disabled={pick !== honest} onClick={confirm} data-testid="hb-honest-ok">{round === 0 ? "Fix it, then try the next report" : "Fix the second report"}</button>
            </section>
          )}
        </>
      )}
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
