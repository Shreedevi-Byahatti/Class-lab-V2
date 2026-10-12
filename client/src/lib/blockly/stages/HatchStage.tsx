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
import { HATCH_CLASS_ORDER, emptyHatchLedger, type HatchLedger, type HatchBoardId, type HatchRunItem, type HatchArtist } from "@/lib/hatch/types";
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
          <button type="button" className="hb-btn is-primary" disabled={!full} onClick={seal} data-testid={`${testIdPrefix}-seal`}>Seal {ARTIST_NAME[who]}'s drawings</button>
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
        <Note tone="ok">The leaked drawing was swapped for an independent one. The score went from {data.before} of 3 to {data.after} of 3, and the report now says: “{data.claim}”.</Note>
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
            <button type="button" className="hb-btn is-primary" onClick={() => setSwapped(true)} data-testid="hb-prov-replace">Swap it for an independent drawing by the new artist</button>
          )}
          {swapped && !rerun && <button type="button" className="hb-btn is-primary" onClick={() => setRerun(true)} data-testid="hb-prov-rerun">Run the practice Hatch again</button>}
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
                <button type="button" className="hb-btn" onClick={() => ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "control", data: { ...binding, runId: currentRun?.id, noSharedMatch: true } }))} data-testid="hb-vf-control-none">Record: none matched both times</button>
              </>
            )}
            {!control && sharedMatches.length > 0 && <Note>Pick a drawing that matched in BOTH versions. Your change should not break it.</Note>}
          </section>
          {currentRun && <ReportCard ctx={ctx} runId={currentRun.id} title="After: the same drawings, a repair check" />}
          {control && !freshSet && <OtherHandsPicker ctx={ctx} role="fresh" townPack="hatch-l4-town-fresh" setLabel="fresh other hands" testIdPrefix="hb-vf-fresh" />}
          {control && freshSet && latest && !freshRun && <RunPanel ctx={ctx} testSetId={freshSet.id} modelId={latest.id} caption="Run the fresh other-hands check" />}
          {freshRun && <ReportCard ctx={ctx} runId={freshRun.id} title="Fresh other-hands check" />}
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
          <button type="button" className="hb-btn is-primary" onClick={makeCopy} data-testid="hb-sab-copy">Make a practice copy of version {modelNumber(world, latest.id)}</button>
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
              <button type="button" className="hb-btn is-primary" disabled={!guess} onClick={run} data-testid="hb-sab-run">Run the copy before and after</button>
            </section>
          )}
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
  const ACTIONS = [
    { id: "remove", label: "Take the junk card out", ok: true, why: "Yes. It is not a robot or anything else, so it does not belong in the copy." },
    { id: "rename", label: "Rename the junk card Rocket", ok: false, why: "It is not a rocket either. A wrong name might change the answer, but it hides the problem instead of fixing it." },
    { id: "more", label: "Add more rocket cards", ok: false, why: "More cards leave the junk in place. It can still be someone's closest example." },
  ];
  const done = !!saved;
  useEffect(() => { ctx.report(done); }, [done, ctx]);
  const after = taught ? { check: labAsk(clean, pxOfPack(chk)), control: labAsk(clean, pxOfPack(ctl)) } : null;
  const save = () => {
    if (!after) return;
    ctx.apply((l) => L.recordHatchLab(l, { taskId, kind: "junk-fix", data: { removed: junk.id, before: { check: before?.answer, nearest: before?.nearestId }, after: { check: after.check?.answer, control: after.control?.answer } } }));
  };
  const at: 0 | 1 | 2 = done ? 2 : shown ? 1 : 0;
  return (
    <Frame title="Find the junk" who="Practice copy. My Hatch is not changed here." at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <Note tone="ok">The junk card is out. The rocket now reads {nameOf(classes, (saved!.data as { after: { check: string } }).after.check)}, and the control robot still reads {nameOf(classes, (saved!.data as { after: { control: string } }).after.control)}.</Note>
      ) : (
        <>
          <Shelf title="Practice copy" who="prepared cards" classes={classes}
            cards={pack.map((c) => ({ id: c.id, px: pxOfPack(c), doodle: c.doodle, label: c.classId, badge: shown && c.id === junk.id ? "closest" : action === "remove" && c.id === junk.id ? "taken out" : undefined, tone: shown && c.id === junk.id ? "warn" as const : undefined }))} testId="hb-junk-shelf" />
          <section className="hb-panel">
            <div className="hb-runrow">
              <Thumb px={pxOfPack(chk)} doodle={chk.doodle} size={52} label="The check drawing" />
              <span>It is a <strong>rocket</strong>. The practice copy said <strong>{nameOf(classes, before?.answer)}</strong>.</span>
            </div>
            {!shown && <button type="button" className="hb-btn is-primary" onClick={() => setShown(true)} data-testid="hb-junk-show">Show its closest example</button>}
            {shown && <Note tone="info">Its closest example is a scribble filed under Robot. It is not a robot, a rocket or a donut.</Note>}
          </section>
          {shown && (
            <section className="hb-panel">
              <span className="hb-label">What will you change?</span>
              <div className="hb-col">
                {ACTIONS.map((a) => <Choice key={a.id} label={a.label} selected={action === a.id} verdict={action === a.id ? (a.ok ? "correct" : "wrong") : undefined} onClick={() => { if (!taught) setAction(a.id); }} testId={`hb-junk-${a.id}`} />)}
              </div>
              {action && <Note tone={ACTIONS.find((a) => a.id === action)!.ok ? "ok" : "warn"}>{ACTIONS.find((a) => a.id === action)!.why}</Note>}
              {action === "remove" && !taught && <button type="button" className="hb-btn is-primary" onClick={() => setTaught(true)} data-testid="hb-junk-teach">Teach the practice copy, then run the check and the control</button>}
            </section>
          )}
          {after && (
            <section className="hb-panel">
              <div className="hb-compare">
                <div className="hb-side"><h3>Check drawing</h3><p>It is Rocket. Now: <strong>{nameOf(classes, after.check?.answer)}</strong></p></div>
                <div className="hb-side"><h3>Control drawing</h3><p>It is Robot. Now: <strong>{nameOf(classes, after.control?.answer)}</strong></p></div>
              </div>
              <button type="button" className="hb-btn is-primary" onClick={save} data-testid="hb-junk-save">Save this repair</button>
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
        {!repaired && !done && <button type="button" className="hb-btn is-primary" onClick={() => setRepaired(true)} data-testid="hb-rep5-repair">Repair the copy: put the right name back, then run again</button>}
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
          <button type="button" className="hb-btn is-primary" disabled={!ok} onClick={save} data-testid="hb-rep5-save">Save the sabotage report</button>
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
          <button type="button" className="hb-btn is-primary" onClick={getTray} data-testid="hb-audit-tray">Get the tray and seal it</button>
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
          {!gap && !note && <Note tone="ok">No gap was seen on these drawings: both styles scored the same. That is an honest result to record.</Note>}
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
    <Frame title="Fix the dashboard" who="Practice dashboard from a prepared Hatch" at={at} done={done} onAdvance={onAdvance}>
      {done ? (
        <Note tone="ok">Saved. The dashboard now says: “{(saved!.data as { conclusion: string }).conclusion}”.</Note>
      ) : (
        <>
          <section className="hb-panel is-claim" data-testid="hb-dash-claim">
            <h3>Practice dashboard: “{right(shown)}. Equally good!”</h3>
            {!open && <button type="button" className="hb-btn is-primary" onClick={() => setOpen(true)} data-testid="hb-dash-open">Show how many were tested</button>}
            {open && <GroupTable groups={shown} classes={classes} testId="hb-dash-shown" />}
          </section>
          {open && (
            <section className="hb-panel">
              <span className="hb-label">What should the dashboard say?</span>
              <div className="hb-col">
                {FIRST.map((f) => <Choice key={f.id} label={f.label} selected={c1 === f.id} verdict={c1 === f.id ? (f.ok ? "correct" : "wrong") : undefined} onClick={() => setC1(f.id)} testId={`hb-dash-first-${f.id}`} />)}
              </div>
              {c1 && <Note tone={FIRST.find((f) => f.id === c1)!.ok ? "ok" : "warn"}>{FIRST.find((f) => f.id === c1)!.why}</Note>}
              {c1 === "not-equal" && !recheck && <button type="button" className="hb-btn is-primary" onClick={() => setRecheck(true)} data-testid="hb-dash-recheck">Recheck with equal groups: four of each</button>}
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
