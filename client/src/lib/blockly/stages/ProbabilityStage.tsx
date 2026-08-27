/**
 * ProbabilityStage — the G7 "Is This Coin Lying to You?" board.
 *
 * One scene router, five direct-manipulation scenes, no Blockly. Modelled on
 * PizzaStage: the maths lessons in this repo carry no toolbox and no blocks, so
 * the StageHandlers are no-ops and nothing here is ever driven by the worker.
 *
 * Everything is drawn, never illustrated. The whole lesson is about counting
 * things exactly — sectors, drops, wins — and a generated image cannot count.
 * (The tower shipped a 12-floor tower under "ten floors make a hundred"; pizza
 * shipped a 6-slice pizza under "4 kids share 1 pizza". A miscounted spinner
 * here would teach the reverse of the lesson.)
 */
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, preloadPuzzleSfx } from "@/lib/sfx";
import { CAP_DROPS, PB, pct, runningPct, scriptedSequence, liveSequence, thin, spinAngle, hashSeed, seeded } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "capDrop" | "lab" | "diceLab" | "designer" | "sealedBox" | "twoCompanies";
  orderText?: string;
  drops?: number;
  revealSet?: { trials: number; up: number };
  target?: number;
  pBlue?: number;
  rounds?: { n: number; blue: number }[];
  startAt?: number;
  freeRun?: boolean;
  price?: number;
  prize?: number;
  plays?: number;
  sliderMax?: number;
  hidden?: number;
  trials?: number;
  blue?: number;
  claim?: number;
  companies?: { name: string; rows: { plays: number; wins: number }[] }[];
  calibration?: number[];
};

/** All no-ops: this is a direct-manipulation board, never a worker-driven one. */
const NOOP: StageHandlers = {
  say: async () => {},
  showCharacter: async () => {},
  hideCharacter: async () => {},
  setBackground: async () => {},
  showAnswerButtons: async () => false,
  bumpScore: () => {},
  resetScore: () => {},
  celebrate: async () => {},
};

/* ── shared chrome ─────────────────────────────────────────────────────────── */

/** The board's instruction line. The source docs asked for no text inside the
 *  interactives, on the assumption that a tutor would be narrating; in a lesson
 *  the child drives alone, so the instruction has to be where the hands are. */
function OrderStrip({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div
      className="w-full text-center font-extrabold shrink-0"
      style={{ background: PB.ink, color: "#f8fafc", fontSize: 14, padding: "8px 16px", lineHeight: 1.35 }}
    >
      {text}
    </div>
  );
}

/** Instruction pinned at the top, content scrolling in the middle, controls
 *  pinned at the bottom.
 *
 *  The controls are pinned because the board height is not ours to choose — it
 *  is whatever the workspace gives it — and the Lab overflowed at a perfectly
 *  ordinary size, putting "Spin 20 times" below the fold after round 1. A child
 *  who cannot see the next action concludes the activity is over. Content may
 *  scroll; the way forward may not. */
function SceneShell({ orderText, actions, children }: { orderText?: string; actions?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="w-full h-full flex flex-col" style={{ background: PB.board }}>
      <OrderStrip text={orderText} />
      <div className="flex-1 min-h-0 flex flex-col items-center justify-center gap-2.5 px-4 py-3 overflow-y-auto thin-scroll">
        {children}
      </div>
      {actions ? (
        <div className="shrink-0 w-full flex items-center justify-center gap-2 flex-wrap px-4 py-3" style={{ borderTop: `1px solid ${PB.line}`, background: PB.card }}>
          {actions}
        </div>
      ) : null}
    </div>
  );
}

/* ── scene: capDrop ────────────────────────────────────────────────────────── */

/** A bottle cap in profile. Asymmetric ON PURPOSE and visibly so: the child is
 *  about to be asked why it isn't 50-50, and "look at the shape" is the answer.
 *  A cap drawn as a tidy symmetrical disc would make the question unanswerable. */
function Cap({ up, size = 96 }: { up: boolean; size?: number }) {
  // Open side = the hollow underside. Up → we see into the cup; down → we see
  // the domed top. The silhouette differs, so a glance is enough to score it.
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={up ? "open side up" : "open side down"}>
      {up ? (
        <g>
          <ellipse cx={50} cy={62} rx={34} ry={12} fill="#9a3412" />
          <path d="M16 62 L16 48 Q50 34 84 48 L84 62 Z" fill="#c2410c" />
          <ellipse cx={50} cy={48} rx={34} ry={12} fill="#7c2d12" />
          <ellipse cx={50} cy={49} rx={27} ry={8.5} fill="#431407" />
        </g>
      ) : (
        <g>
          <ellipse cx={50} cy={64} rx={34} ry={11} fill="#7c2d12" />
          <path d="M16 64 L16 54 Q50 30 84 54 L84 64 Z" fill="#ea580c" />
          <path d="M22 56 Q50 36 78 56" stroke="#fb923c" strokeWidth={3} fill="none" strokeLinecap="round" />
        </g>
      )}
    </svg>
  );
}

function TallyCard({ label, n, tone }: { label: string; n: number; tone: string }) {
  return (
    <div className="flex flex-col items-center rounded-2xl px-4 py-2" style={{ background: PB.card, border: `3px solid ${tone}`, minWidth: 106 }}>
      <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>{label}</span>
      <span style={{ fontSize: 30, fontWeight: 900, color: tone, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{n}</span>
    </div>
  );
}

function CapDropScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const total = Math.min(config.drops ?? 10, CAP_DROPS.length);
  const [done, setDone] = useState(0);
  const [falling, setFalling] = useState(false);
  const [showBig, setShowBig] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const results = CAP_DROPS.slice(0, done);
  const up = results.filter(Boolean).length;
  const finished = done >= total;
  const current = done > 0 ? CAP_DROPS[done - 1] : false;

  const drop = () => {
    if (falling || finished) return;
    setFalling(true);
    playDing();
    timer.current = window.setTimeout(() => {
      setFalling(false);
      setDone((d) => {
        const next = d + 1;
        if (next >= total) {
          // The 40-drop set lands a beat after the child's own ten, so their
          // small sample is corroborated rather than overruled.
          timer.current = window.setTimeout(() => { setShowBig(true); onSolved(); }, 700);
        }
        return next;
      });
    }, 420);
  };

  const actions = !finished ? (
    <button
      type="button"
      onClick={drop}
      disabled={falling}
      className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
      style={{ background: PB.blue, color: "#ffffff", padding: "12px 30px", fontSize: 16, border: "none" }}
    >
      Drop it {done > 0 ? `(${done}/${total})` : ""}
    </button>
  ) : (
    <span className="font-extrabold" style={{ fontSize: 14, color: PB.ink }}>
      {up} up out of {total} — that is {pct(up, total)}. Two outcomes, and not a 50–50 split.
    </span>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
        <style>{`@keyframes cap-fall { 0% { transform: translateY(-60px) rotate(0deg); opacity:.35 } 70% { transform: translateY(6px) rotate(190deg) } 100% { transform: none } }`}</style>
        <div style={{ animation: falling ? "cap-fall .42s cubic-bezier(.34,1.4,.64,1) both" : undefined }}>
          <Cap up={done > 0 && !falling ? current : false} size={showBig ? 62 : 110} />
        </div>
        <div className="flex items-center gap-3">
          <TallyCard label="Open side UP" n={up} tone={PB.blue} />
          <TallyCard label="Open side DOWN" n={done - up} tone={PB.sub} />
        </div>
        <div className="flex items-center gap-1.5 flex-wrap justify-center" style={{ maxWidth: 340, display: showBig ? "none" : undefined }}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              aria-hidden
              style={{
                width: 15, height: 15, borderRadius: 999,
                background: i < done ? (CAP_DROPS[i] ? PB.blue : PB.line) : "transparent",
                border: i < done ? "none" : `2px dashed ${PB.line}`,
                display: "inline-block",
              }}
            />
          ))}
        </div>
        {finished ? (
          <div className="flex flex-col items-center gap-2 shrink-0">
            {showBig && config.revealSet ? (
              <div className="rounded-2xl px-6 py-4 flex flex-col items-center gap-1" style={{ background: PB.card, border: `3px solid ${PB.warn}` }}>
                <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.warn }}>
                  And here are {config.revealSet.trials} drops
                </span>
                <span style={{ fontSize: 26, fontWeight: 900, color: PB.ink, fontVariantNumeric: "tabular-nums" }}>
                  {config.revealSet.up} up · {config.revealSet.trials - config.revealSet.up} down
                </span>
                <span style={{ fontSize: 15, fontWeight: 800, color: PB.warn }}>
                  {pct(config.revealSet.up, config.revealSet.trials)}
                </span>
              </div>
            ) : null}
          </div>
        ) : null}
    </SceneShell>
  );
}


/* ── scene: lab ────────────────────────────────────────────────────────────── */

type Round = { n: number; blue: number; seq: boolean[]; live?: boolean };

/** The spinner itself, with its setting visible on the dial. The child is told
 *  the true probability up front — the Lab's whole design is that we already
 *  know the answer, so we can measure how far an honest experiment strays. */
function Spinner({ p, angle, spinning, size = 150 }: { p: number; angle: number; spinning: boolean; size?: number }) {
  const R = 46, C = 50;
  const sweep = p * 360;
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const arc = (from: number, to: number) => {
    const large = to - from > 180 ? 1 : 0;
    return `M ${C} ${C} L ${C + R * Math.cos(rad(from))} ${C + R * Math.sin(rad(from))} A ${R} ${R} 0 ${large} 1 ${C + R * Math.cos(rad(to))} ${C + R * Math.sin(rad(to))} Z`;
  };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" role="img" aria-label={`spinner, ${Math.round(p * 100)} percent blue`}>
      <circle cx={C} cy={C} r={R + 3} fill={PB.ink} />
      {/* A full-circle setting draws as one disc: an arc from 0 to 360 collapses
          to nothing, which would render the 100% case as an empty spinner. */}
      {p >= 1 ? <circle cx={C} cy={C} r={R} fill={PB.blue} /> : p <= 0 ? <circle cx={C} cy={C} r={R} fill={PB.white} /> : (
        <>
          <path d={arc(0, sweep)} fill={PB.blue} />
          <path d={arc(sweep, 360)} fill={PB.white} />
        </>
      )}
      <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: "50px 50px", transition: spinning ? "transform .07s linear" : "transform .3s cubic-bezier(.34,1.4,.64,1)" }}>
        <path d={`M ${C} ${C - R + 4} L ${C - 5} ${C - 8} L ${C + 5} ${C - 8} Z`} fill={PB.ink} />
      </g>
      <circle cx={C} cy={C} r={6} fill={PB.ink} />
      <circle cx={C} cy={C} r={2.5} fill="#ffffff" />
    </svg>
  );
}

/** Running percentage over the run, against the theoretical value as a fixed
 *  line. Previous rounds stay on the chart in grey: "same spinner, three
 *  different answers" is far more convincing as three lines wandering around one
 *  reference than as three numbers in a sentence. */
function ConvergenceChart({ p, rounds, current, shown, w = 300, h = 132 }: {
  p: number; rounds: Round[]; current: Round | null; shown: number; w?: number; h?: number;
}) {
  const PAD = { l: 30, r: 8, t: 8, b: 16 };
  const iw = w - PAD.l - PAD.r, ih = h - PAD.t - PAD.b;
  const y = (v: number) => PAD.t + ih - (v / 100) * ih;
  const line = (series: number[], upTo: number) => {
    const cut = series.slice(0, Math.max(1, upTo));
    const pts = thin(cut);
    const maxI = Math.max(1, cut.length - 1);
    return pts.map((q) => `${PAD.l + (q.i / maxI) * iw},${y(q.v)}`).join(" ");
  };
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} role="img" aria-label="running percentage against the true setting">
      <rect x={PAD.l} y={PAD.t} width={iw} height={ih} fill="#ffffff" stroke={PB.line} />
      {[0, 50, 100].map((g) => (
        <g key={g}>
          <line x1={PAD.l} y1={y(g)} x2={PAD.l + iw} y2={y(g)} stroke="#eef2f7" />
          <text x={PAD.l - 5} y={y(g) + 3.5} textAnchor="end" fontSize={9} fontWeight={800} fill={PB.sub}>{g}%</text>
        </g>
      ))}
      {/* the theoretical value, always on screen — "how close are we?" has to be
          answerable at a glance, not from memory */}
      <line x1={PAD.l} y1={y(p * 100)} x2={PAD.l + iw} y2={y(p * 100)} stroke={PB.warn} strokeWidth={2} strokeDasharray="5 4" />
      <text x={PAD.l + iw - 2} y={y(p * 100) - 4} textAnchor="end" fontSize={9.5} fontWeight={900} fill={PB.warn}>
        {Math.round(p * 100)}% — the true setting
      </text>
      {rounds.map((r, i) => (
        <polyline key={i} points={line(runningPct(r.seq), r.seq.length)} fill="none" stroke="#cbd5e1" strokeWidth={1.5} />
      ))}
      {current && shown > 0 ? (
        <polyline points={line(runningPct(current.seq), shown)} fill="none" stroke={PB.blue} strokeWidth={2.5} strokeLinejoin="round" />
      ) : null}
    </svg>
  );
}

function RoundChip({ r, p, i }: { r: Round; p: number; i: number }) {
  const expected = Math.round(r.n * p);
  const off = Math.abs(r.blue - expected);
  return (
    <div className="rounded-xl px-2 py-1 flex flex-col items-center" style={{ background: PB.card, border: `2px solid ${r.live ? PB.good : PB.line}`, minWidth: 76 }}>
      <span style={{ fontSize: 9, fontWeight: 900, letterSpacing: ".04em", textTransform: "uppercase", color: r.live ? PB.good : PB.sub, whiteSpace: "nowrap" }}>
        {r.live ? "your run" : `round ${i + 1}`} · {r.n.toLocaleString()}
      </span>
      <span style={{ fontSize: 15, fontWeight: 900, color: PB.ink, lineHeight: 1.15, fontVariantNumeric: "tabular-nums" }}>{r.blue}</span>
      <span style={{ fontSize: 9.5, fontWeight: 800, color: PB.sub, whiteSpace: "nowrap", fontVariantNumeric: "tabular-nums" }}>
        {pct(r.blue, r.n)} · off {off}
      </span>
    </div>
  );
}

function LabScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const p = config.pBlue ?? 0.7;
  const spec = config.rounds ?? [];
  const seed = hashSeed(`lab:${p}:${spec.map((r) => `${r.n}x${r.blue}`).join(",")}`);
  const scripted = spec.map((r, i) => ({ n: r.n, blue: r.blue, seq: scriptedSequence(r.n, r.blue, seed + i * 7919) }));
  const startAt = Math.min(config.startAt ?? 0, scripted.length);

  const [done, setDone] = useState<Round[]>(() => scripted.slice(0, startAt));
  // `current` is the round the readout is DESCRIBING, and it deliberately
  // survives the end of the run: clearing it on completion blanked the tally to
  // "0 blue of 20 — 0%" the instant the child was shown 12, which reads as the
  // board contradicting itself. `busy` is the separate "is it animating" flag.
  const [current, setCurrent] = useState<Round | null>(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(0);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const nextIdx = done.filter((r) => !r.live).length;
  const nextSpec = nextIdx < scripted.length ? scripted[nextIdx] : null;
  const allScriptedDone = !nextSpec;

  const play = (round: Round) => {
    setCurrent(round);
    setBusy(true);
    setShown(0);
    // Linear, not eased: every spin should take the same time as every other one.
    // Easing would quietly imply the later spins matter less, which is the exact
    // misreading ("randomness settles down") the lesson is trying to prevent.
    const dur = round.n <= 20 ? 1600 : round.n <= 100 ? 2000 : 2600;
    const t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) { cancelAnimationFrame(raf.current); raf.current = null; }
      if (guard.current) { window.clearTimeout(guard.current); guard.current = null; }
      setShown(round.n);
      setDone((d) => [...d, round]);
      setBusy(false);
      playDing();
      if (round.live || nextIdx + 1 >= scripted.length) onSolved();
    };
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setShown(Math.max(1, Math.round(k * round.n)));
      if (k < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    // Safety net. requestAnimationFrame STOPS in a hidden tab, so a child who
    // switches away mid-spin comes back to a board frozen on "Spinning..." with
    // no way forward -- and to a teacher or parent looking over their shoulder
    // that reads as the lesson being broken. The result is scripted either way,
    // so completing the round costs nothing and hanging costs everything.
    guard.current = window.setTimeout(finish, dur + 400);
  };

  const liveRound = () => {
    const n = 20;
    const seq = liveSequence(n, p);
    play({ n, blue: seq.filter(Boolean).length, seq, live: true });
  };

  const shownSeq = current ? current.seq.slice(0, shown) : [];
  const shownBlue = shownSeq.filter(Boolean).length;
  const angle = current && shown > 0 ? spinAngle(current.seq[shown - 1], p, shown - 1) : 0;

  const actions = (
    <>
      {nextSpec ? (
        <button
          type="button"
          onClick={() => play(nextSpec)}
          disabled={busy}
          className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
          style={{ background: PB.blue, color: "#ffffff", padding: "11px 26px", fontSize: 15, border: "none" }}
        >
          {busy ? "Spinning…" : `Spin ${nextSpec.n.toLocaleString()} times`}
        </button>
      ) : null}
      {/* The one genuinely random run in the lesson. Everything the lesson
          TEACHES from is scripted, because an unlucky live round in front of a
          class teaches the opposite; but a child told "identical runs give
          different answers" by a recording that gives the same answer every time
          is being asked to take it on trust. This is where they can check. */}
      {config.freeRun && allScriptedDone ? (
        <button
          type="button"
          onClick={liveRound}
          disabled={busy}
          className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
          style={{ background: PB.card, color: PB.good, padding: "11px 22px", fontSize: 14, border: `3px solid ${PB.good}` }}
        >
          🎲 Run 20 more of your own
        </button>
      ) : null}
      {!nextSpec && !config.freeRun ? (
        <span className="font-extrabold" style={{ fontSize: 13.5, color: PB.good }}>All rounds run ✓</span>
      ) : null}
    </>
  );

  /* ── the bench, as one scene ─────────────────────────────────────────────
   *  It was a 104px spinner, two number cards and a 330x110 chart — a dashboard
   *  for the ten minutes that carry the whole lesson. One SVG now, so the
   *  spinner is the size of the thing you are actually watching, the estimate
   *  is the biggest number on screen, and every finished round stays pinned to
   *  a rail (Appendix D: the discovery IS the comparison across rounds, so a
   *  child who cannot see round 1 while looking at round 5 cannot make it).   */
  const VB = { w: 470, h: 300 };
  const SP = { x: 92, y: 124, r: 62 };
  const CH = { x: 180, y: 34, w: 274, h: 122 };
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const sweep = p * 360;
  const arc = (from: number, to: number) => {
    const large = to - from > 180 ? 1 : 0;
    return `M ${SP.x} ${SP.y} L ${SP.x + SP.r * Math.cos(rad(from))} ${SP.y + SP.r * Math.sin(rad(from))} A ${SP.r} ${SP.r} 0 ${large} 1 ${SP.x + SP.r * Math.cos(rad(to))} ${SP.y + SP.r * Math.sin(rad(to))} Z`;
  };
  const cy = (v: number) => CH.y + CH.h - (v / 100) * CH.h;
  const linePts = (series: number[], upTo: number) => {
    const cut = series.slice(0, Math.max(1, upTo));
    const maxI = Math.max(1, cut.length - 1);
    return thin(cut).map((q) => `${CH.x + (q.i / maxI) * CH.w},${cy(q.v)}`).join(" ");
  };
  const shownPct = shown ? pct(shownBlue, shown) : "—";
  const cards = done.slice(-5);

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <svg viewBox={`0 0 ${VB.w} ${VB.h}`} width="100%" style={{ maxWidth: 470 }} role="img" aria-label="the probability lab bench">
        {/* ── the spinner, on a stand ─────────────────────────────────────── */}
        <text x={SP.x} y={40} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={PB.sub}>
          SET TO {Math.round(p * 100)}% BLUE
        </text>
        <rect x={SP.x - 26} y={SP.y + SP.r + 14} width={52} height={9} rx={4} fill="#94a3b8" />
        <rect x={SP.x - 5} y={SP.y + SP.r - 2} width={10} height={20} fill="#94a3b8" />
        <circle cx={SP.x} cy={SP.y} r={SP.r + 6} fill={PB.ink} />
        {p >= 1 ? <circle cx={SP.x} cy={SP.y} r={SP.r} fill={PB.blue} />
          : p <= 0 ? <circle cx={SP.x} cy={SP.y} r={SP.r} fill={PB.white} />
          : <><path d={arc(0, sweep)} fill={PB.blue} /><path d={arc(sweep, 360)} fill={PB.white} /></>}
        <circle cx={SP.x} cy={SP.y} r={SP.r} fill="none" stroke="#ffffff" strokeWidth={1.5} />
        <g style={{ transform: `rotate(${angle}deg)`, transformOrigin: `${SP.x}px ${SP.y}px`, transition: busy ? "transform .07s linear" : "transform .3s cubic-bezier(.34,1.4,.64,1)" }}>
          <path d={`M ${SP.x} ${SP.y - SP.r + 5} L ${SP.x - 6} ${SP.y - 9} L ${SP.x + 6} ${SP.y - 9} Z`} fill={PB.ink} />
        </g>
        <circle cx={SP.x} cy={SP.y} r={8} fill={PB.ink} />
        <circle cx={SP.x} cy={SP.y} r={3} fill="#ffffff" />


        {/* ── the live estimate: the biggest number on the bench ──────────── */}
        <rect x={16} y={212} width={152} height={76} rx={12} fill={PB.card} stroke={shown ? PB.blue : PB.line} strokeWidth={3} />
        <text x={92} y={231} textAnchor="middle" fontSize={10.5} fontWeight={900} letterSpacing=".06em" fill={PB.sub}>THIS RUN</text>
        <text x={92} y={264} textAnchor="middle" fontSize={32} fontWeight={900} fill={shown ? PB.blue : PB.line} style={{ fontVariantNumeric: "tabular-nums" }}>{shownPct}</text>
        <text x={92} y={281} textAnchor="middle" fontSize={12} fontWeight={800} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
          {shownBlue} blue of {shown}
        </text>

        {/* ── the chart ───────────────────────────────────────────────────── */}
        <rect x={CH.x} y={CH.y} width={CH.w} height={CH.h} rx={8} fill="#ffffff" stroke={PB.line} strokeWidth={1.8} />
        {[0, 50, 100].map((g) => (
          <g key={g}>
            <line x1={CH.x} y1={cy(g)} x2={CH.x + CH.w} y2={cy(g)} stroke="#f1f5f9" />
            <text x={CH.x + 5} y={cy(g) - 3} fontSize={9} fontWeight={800} fill="#94a3b8">{g}%</text>
          </g>
        ))}
        {/* the theoretical value, pinned — "how close are we?" must be answerable
            at a glance and never from memory */}
        <line x1={CH.x} y1={cy(p * 100)} x2={CH.x + CH.w} y2={cy(p * 100)} stroke={PB.warn} strokeWidth={2.4} strokeDasharray="6 4" />
        <text x={CH.x + CH.w - 4} y={cy(p * 100) - 6} textAnchor="end" fontSize={10.5} fontWeight={900} fill={PB.warn}>
          {Math.round(p * 100)}% — the true setting
        </text>
        {done.filter((r) => r !== current).map((r, i) => (
          <polyline key={i} points={linePts(runningPct(r.seq), r.seq.length)} fill="none" stroke="#cbd5e1" strokeWidth={1.6} />
        ))}
        {current && shown > 0 ? (
          <polyline points={linePts(runningPct(current.seq), shown)} fill="none" stroke={PB.blue} strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" />
        ) : null}
        <text x={CH.x + 4} y={CH.y + CH.h + 13} fontSize={9.5} fontWeight={800} fill="#94a3b8">few spins</text>
        <text x={CH.x + CH.w - 4} y={CH.y + CH.h + 13} textAnchor="end" fontSize={9.5} fontWeight={800} fill="#94a3b8">many spins</text>

        {/* ── the results rail: every finished round stays up ─────────────── */}
        <line x1={CH.x} y1={184} x2={CH.x + CH.w} y2={184} stroke="#cbd5e1" strokeWidth={3} strokeLinecap="round" />
        {cards.map((r, i) => {
          const w = 48, gap = 5;
          const x = CH.x + i * (w + gap);
          const off = Math.abs(r.blue - Math.round(r.n * p));
          return (
            <g key={i}>
              <line x1={x + w / 2} y1={184} x2={x + w / 2} y2={192} stroke="#94a3b8" strokeWidth={2} />
              <rect x={x} y={192} width={w} height={74} rx={7} fill={PB.card} stroke={r.live ? PB.good : PB.line} strokeWidth={2} />
              <text x={x + w / 2} y={205} textAnchor="middle" fontSize={8} fontWeight={900} letterSpacing=".03em" fill={r.live ? PB.good : PB.sub}>
                {r.live ? "YOURS" : `RUN ${i + 1}`}
              </text>
              <text x={x + w / 2} y={224} textAnchor="middle" fontSize={17} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>{r.blue}</text>
              <text x={x + w / 2} y={236} textAnchor="middle" fontSize={8.5} fontWeight={800} fill={PB.sub}>of {r.n.toLocaleString()}</text>
              <text x={x + w / 2} y={249} textAnchor="middle" fontSize={9.5} fontWeight={900} fill={PB.blue} style={{ fontVariantNumeric: "tabular-nums" }}>{pct(r.blue, r.n)}</text>
              <text x={x + w / 2} y={261} textAnchor="middle" fontSize={9.5} fontWeight={900} fill={PB.warn}>off {off}</text>
            </g>
          );
        })}
        {!done.length ? (
          <text x={CH.x + CH.w / 2} y={224} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="#94a3b8">
            finished runs get pinned here
          </text>
        ) : null}
      </svg>
    </SceneShell>
  );
}

/* ── scene: diceLab ────────────────────────────────────────────────────────── */

/** Two dice, the 6x6 sample space, and the Monopoly question underneath it.
 *
 *  This replaced a 70% spinner. The spinner could only ANNOUNCE its truth —
 *  "it is 70% blue, I am not hiding anything" — and a child had to take that on
 *  trust before watching an experiment stray from it. With two dice the truth is
 *  DERIVED: six ways to make seven out of thirty-six, on a grid a Grade 7 can
 *  draw and count. One of the very few sample spaces that is fully enumerable at
 *  this age.
 *
 *  The grid then does a second job. Every roll lights its own cell, so across
 *  1,200 rolls the seven-diagonal visibly darkens: the theoretical picture and
 *  the experimental record become the SAME object. That is the lesson's whole
 *  thesis in one image, and it is why this is a grid rather than a tally.
 *
 *  Phase one is a real puzzle, not a warm-up. Almost every child says three ways
 *  make seven — 1+6, 2+5, 3+4 — because they do not count order. Tapping the
 *  grid is what kills that, and the coaching names it rather than just refusing.
 */
type Cell = { a: number; b: number };
const PIP: Record<number, number[][]> = {
  1: [[0, 0]],
  2: [[-1, -1], [1, 1]],
  3: [[-1, -1], [0, 0], [1, 1]],
  4: [[-1, -1], [1, -1], [-1, 1], [1, 1]],
  5: [[-1, -1], [1, -1], [0, 0], [-1, 1], [1, 1]],
  6: [[-1, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [1, 1]],
};

/** A die face, drawn from the pip map so 6 always looks like 6. */
function Die({ x, y, size, n, tint = "#ffffff" }: { x: number; y: number; size: number; n: number; tint?: string }) {
  const r = size * 0.09, step = size * 0.26, c = size / 2;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={size * 0.18} fill={tint} stroke={PB.ink} strokeWidth={size * 0.06} />
      {(PIP[n] ?? []).map(([px, py], i) => (
        <circle key={i} cx={x + c + px * step} cy={y + c + py * step} r={r} fill={PB.ink} />
      ))}
    </g>
  );
}

function DiceLabScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const target = config.target ?? 7;
  const spec = config.rounds ?? [];
  const seed = hashSeed(`dice:${target}:${spec.map((r) => `${r.n}x${r.blue}`).join(",")}`);
  const scripted = spec.map((r, i) => ({ n: r.n, blue: r.blue, seq: scriptedSequence(r.n, r.blue, seed + i * 7919) }));
  const startAt = Math.min(config.startAt ?? 0, scripted.length);

  // every ordered pair that makes the target — SIX of them for 7, not three
  const winners: Cell[] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === target) winners.push({ a, b });
  const P = winners.length / 36;

  // phase 1 is skipped on the second board: the child already counted it
  const [counted, setCounted] = useState<string[]>(startAt > 0 ? winners.map((w) => `${w.a}-${w.b}`) : []);
  const [wrongCell, setWrongCell] = useState<{ a: number; b: number; sum: number } | null>(null);
  // the sum the child is backing. Pre-set on the second board — they chose it on
  // the first, and re-asking would read as the lesson forgetting.
  const [picked, setPicked] = useState<number | null>((config.startAt ?? 0) > 0 ? target : null);
  const [shake, setShake] = useState(0);
  const countingDone = counted.length === winners.length;

  const [done, setDone] = useState<Round[]>(() => scripted.slice(0, startAt));
  const [current, setCurrent] = useState<Round | null>(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(0);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const tapCell = (a: number, b: number) => {
    if (countingDone || busy) return;
    const key = `${a}-${b}`;
    if (a + b !== target) {
      setWrongCell({ a, b, sum: a + b });
      setShake((s) => s + 1);
      return;
    }
    setWrongCell(null);
    setCounted((prev) => (prev.includes(key) ? prev : [...prev, key]));
  };

  const nextIdx = done.filter((r) => !r.live).length;
  const nextSpec = nextIdx < scripted.length ? scripted[nextIdx] : null;
  const allScriptedDone = !nextSpec;

  /* Which cell each roll landed on. Deterministic from the trial index, so a
     replayed round heats the same cells — the run is scripted and the picture
     must not quietly disagree with it. */
  const cellFor = (hit: boolean, i: number): Cell => {
    const rnd = seeded(0x85ebca6b ^ (i * 2246822519))();
    if (hit) return winners[Math.floor(rnd * winners.length)];
    const others: Cell[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b !== target) others.push({ a, b });
    return others[Math.floor(rnd * others.length)];
  };

  const play = (round: Round) => {
    setCurrent(round); setBusy(true); setShown(0);
    const dur = round.n <= 30 ? 1900 : round.n <= 120 ? 2300 : 2800;
    const t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(round.n); setDone((d) => [...d, round]); setBusy(false); playDing();
      if (round.live || nextIdx + 1 >= scripted.length) onSolved();
    };
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setShown(Math.max(1, Math.round(k * round.n)));
      if (k < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400); // rAF stops in a hidden tab
  };
  const liveRound = () => {
    const n = 30;
    const seq = liveSequence(n, P);
    play({ n, blue: seq.filter(Boolean).length, seq, live: true });
  };

  /* ── the race ─────────────────────────────────────────────────────────────
   *  This board used to be: press "Roll 30 times", watch two numbers change.
   *  Instrumented, and not a game — no goal, no stake, nothing to lose.
   *
   *  Now the child BACKS A SUM before any dice move, and the eleven sums race.
   *  Every roll advances one bar. Backing 7 is the obvious choice after counting
   *  the grid, and the first scripted run is deliberately one where 7 does not
   *  win — which is the entire lesson landing on somebody who has money on it.
   *
   *  The ghost outline behind each bar is where the counted odds say it SHOULD
   *  reach. Solid versus ghost is theoretical versus experimental, in the same
   *  object, growing in front of them — the line chart said the same thing and
   *  nobody had anything riding on it. */
  const SUMS = Array.from({ length: 11 }, (_, i) => i + 2);
  const WAYS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

  const VB = { w: 470, h: 300 };
  const cell = countingDone ? 17 : 32;
  const G = { x: countingDone ? 12 : 132, y: countingDone ? 40 : 40, s: cell };
  const gx = (i: number) => G.x + 20 + i * G.s;
  const gy = (i: number) => G.y + 20 + i * G.s;

  /* every sum's count so far, across everything run */
  const tally: Record<number, number> = {};
  SUMS.forEach((n) => { tally[n] = 0; });
  let rolledTotal = 0;
  const addRun = (seq: boolean[], upTo: number) => {
    for (let i = 0; i < upTo; i++) {
      const c = cellFor(seq[i], i);
      tally[c.a + c.b] = (tally[c.a + c.b] ?? 0) + 1;
      rolledTotal++;
    }
  };
  done.forEach((r) => addRun(r.seq, r.seq.length));
  if (current && busy) addRun(current.seq, shown);

  const R = { x: 128, y: 42, w: 330, h: 116 };
  const barW = R.w / SUMS.length;
  const peak = Math.max(4, ...SUMS.map((n) => tally[n]), Math.ceil((rolledTotal * 6) / 36));
  const barH = (v: number) => (v / peak) * R.h;

  const lastCell = current && shown > 0 ? cellFor(current.seq[shown - 1], shown - 1) : null;
  const shownHits = current ? current.seq.slice(0, shown).filter(Boolean).length : 0;
  const leader = SUMS.reduce((a, b) => (tally[b] > tally[a] ? b : a), 2);
  const myCount = picked ? tally[picked] : 0;

  const actions = !countingDone ? (
    <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.ink, maxWidth: 440 }}>
      Found {counted.length} of {winners.length} ways to roll {target}.
    </span>
  ) : !picked ? (
    <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.blue, maxWidth: 440 }}>
      Tap a sum to back it. You counted the odds — now bet on them.
    </span>
  ) : (
    <>
      {nextSpec ? (
        <button type="button" onClick={() => play(nextSpec)} disabled={busy}
          className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
          style={{ background: PB.blue, color: "#fff", padding: "11px 26px", fontSize: 15, border: "none" }}>
          {busy ? "Racing…" : `Race ${nextSpec.n.toLocaleString()} rolls`}
        </button>
      ) : null}
      {config.freeRun && allScriptedDone ? (
        <button type="button" onClick={liveRound} disabled={busy}
          className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
          style={{ background: PB.card, color: PB.good, padding: "11px 22px", fontSize: 14, border: `3px solid ${PB.good}` }}>
          🎲 Race 30 of your own
        </button>
      ) : null}
      {!nextSpec && !config.freeRun ? <span className="font-extrabold" style={{ fontSize: 13.5, color: PB.good }}>Every race run ✓</span> : null}
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <svg viewBox={`0 0 ${VB.w} ${VB.h}`} width="100%" style={{ maxWidth: 470 }} role="img" aria-label="two dice and the 6 by 6 sample space">
        {/* ── the sample space ─────────────────────────────────────────────── */}
        <g key={`g${shake}`}>
          {Array.from({ length: 6 }, (_, i) => (
            <g key={`h${i}`}>
              <Die x={gx(i) + 2} y={G.y + 16 - (G.s - 5)} size={G.s - 5} n={i + 1} tint="#eef2f7" />
              <Die x={G.x + 16 - (G.s - 5)} y={gy(i) + 2} size={G.s - 5} n={i + 1} tint="#eef2f7" />
            </g>
          ))}
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 6 }, (_, c) => {
              const a = c + 1, b = r + 1, sum = a + b;
              const key = `${a}-${b}`;
              const isWin = sum === target;
              const pick = counted.includes(key);
              const lit = lastCell && lastCell.a === a && lastCell.b === b;
              const mine = countingDone && picked === sum;
              return (
                <g key={key} onClick={() => tapCell(a, b)} style={{ cursor: countingDone ? "default" : "pointer" }}>
                  <rect x={gx(c)} y={gy(r)} width={G.s - 2} height={G.s - 2} rx={3}
                        fill={countingDone ? (mine ? "rgba(59,130,246,.75)" : isWin ? "rgba(59,130,246,.28)" : "#eef2f7") : pick ? PB.blue : "#ffffff"}
                        stroke={lit ? PB.warn : "#dbe2ea"} strokeWidth={lit ? 2.6 : 1.2} />
                  {!countingDone ? (
                    <text x={gx(c) + (G.s - 2) / 2} y={gy(r) + (G.s - 2) / 2 + 5} textAnchor="middle"
                          fontSize={14} fontWeight={900} fill={pick ? "#ffffff" : "#64748b"}>{sum}</text>
                  ) : null}
                </g>
              );
            }),
          )}
        </g>

        {/* ── phase 1: the counting puzzle ─────────────────────────────────── */}
        {!countingDone ? (
          <g>
            <text x={VB.w / 2} y={22} textAnchor="middle" fontSize={14.5} fontWeight={900} fill={PB.ink}>
              Tap every way two dice can make {target}.
            </text>
            <text x={68} y={150} textAnchor="middle" fontSize={12} fontWeight={800} fill={PB.sub}>every</text>
            <text x={68} y={166} textAnchor="middle" fontSize={12} fontWeight={800} fill={PB.sub}>possible</text>
            <text x={68} y={182} textAnchor="middle" fontSize={12} fontWeight={800} fill={PB.sub}>roll</text>
            <text x={68} y={206} textAnchor="middle" fontSize={26} fontWeight={900} fill={PB.ink}>36</text>
            {wrongCell ? (
              <text x={VB.w / 2} y={288} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={PB.warn}>
                {wrongCell.a} and {wrongCell.b} makes {wrongCell.sum}, not {target}.
              </text>
            ) : counted.length === 3 ? (
              <text x={VB.w / 2} y={288} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={PB.blue}>
                Three so far. Careful — rolling a 2 then a 5 is a different roll from a 5 then a 2.
              </text>
            ) : null}
          </g>
        ) : null}

        {/* ── phase 2+: the race ───────────────────────────────────────────── */}
        {countingDone ? (
          <g>
            <text x={R.x + R.w / 2} y={26} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={PB.ink}>
              {!picked ? "Which sum will come up most? Back one." : busy ? "Racing…" : rolledTotal ? `${leader} is out in front` : `You backed ${picked}`}
            </text>
            <line x1={R.x} y1={R.y + R.h} x2={R.x + R.w} y2={R.y + R.h} stroke={PB.ink} strokeWidth={2} />
            {SUMS.map((n, i) => {
              const x = R.x + i * barW;
              const v = tally[n] ?? 0;
              const ghost = rolledTotal ? (WAYS[n] / 36) * rolledTotal : 0;
              const mine = picked === n;
              return (
                <g key={n} onClick={() => { if (countingDone && !picked && !busy) setPicked(n); }}
                   style={{ cursor: !picked && !busy ? "pointer" : "default" }}>
                  {/* the whole column is the tap target while choosing */}
                  <rect x={x + 1} y={R.y} width={barW - 2} height={R.h} fill={mine ? "rgba(59,130,246,.10)" : "transparent"} />
                  {/* where the counted odds say it should reach */}
                  {ghost > 0 ? (
                    <rect x={x + 3} y={R.y + R.h - barH(ghost)} width={barW - 6} height={barH(ghost)}
                          fill="none" stroke={PB.warn} strokeWidth={1.6} strokeDasharray="3 3" />
                  ) : null}
                  <rect x={x + 4} y={R.y + R.h - barH(v)} width={barW - 8} height={barH(v)} rx={2}
                        fill={mine ? PB.blue : n === leader && rolledTotal ? "#93c5fd" : "#cbd5e1"} />
                  <text x={x + barW / 2} y={R.y + R.h + 13} textAnchor="middle" fontSize={10.5}
                        fontWeight={900} fill={mine ? PB.blue : PB.sub}>{n}</text>
                  <text x={x + barW / 2} y={R.y + R.h + 24} textAnchor="middle" fontSize={8}
                        fontWeight={800} fill="#94a3b8">{WAYS[n]}w</text>
                  {v > 0 ? (
                    <text x={x + barW / 2} y={R.y + R.h - barH(v) - 4} textAnchor="middle" fontSize={9}
                          fontWeight={900} fill={mine ? PB.blue : "#94a3b8"} style={{ fontVariantNumeric: "tabular-nums" }}>{v}</text>
                  ) : null}
                </g>
              );
            })}
            <text x={R.x + R.w} y={R.y - 4} textAnchor="end" fontSize={9} fontWeight={800} fill={PB.warn}>
              ⌐ ⌐ what the odds predict
            </text>

            {/* the dice, and how your pick is doing */}
            <Die x={14} y={192} size={40} n={lastCell ? lastCell.a : 1} />
            <Die x={60} y={192} size={40} n={lastCell ? lastCell.b : 6} />
            <text x={60} y={248} textAnchor="middle" fontSize={11.5} fontWeight={900}
                  fill={lastCell && lastCell.a + lastCell.b === picked ? PB.blue : PB.sub}>
              {lastCell ? `${lastCell.a} + ${lastCell.b} = ${lastCell.a + lastCell.b}` : "two dice"}
            </text>

            <rect x={116} y={192} width={150} height={54} rx={10} fill={PB.card} stroke={PB.warn} strokeWidth={2.2} />
            <text x={191} y={208} textAnchor="middle" fontSize={9.5} fontWeight={900} letterSpacing=".05em" fill={PB.warn}>YOU COUNTED</text>
            <text x={191} y={232} textAnchor="middle" fontSize={17} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
              {winners.length}/36 = 1 in {Math.round(1 / P)}
            </text>

            <rect x={276} y={192} width={180} height={54} rx={10} fill={PB.card} stroke={shown ? PB.blue : PB.line} strokeWidth={2.2} />
            <text x={366} y={208} textAnchor="middle" fontSize={9.5} fontWeight={900} letterSpacing=".05em" fill={PB.sub}>
              YOUR SUM · {picked ?? "—"}
            </text>
            <text x={366} y={232} textAnchor="middle" fontSize={17} fontWeight={900} fill={shown ? PB.blue : PB.line} style={{ fontVariantNumeric: "tabular-nums" }}>
              {rolledTotal ? `${myCount} of ${rolledTotal.toLocaleString()} · ${pct(myCount, rolledTotal)}` : "not raced yet"}
            </text>

            {/* every race so far */}
            {done.map((r, i) => {
              const w = 46, gap = 5, x = 14 + i * (w + gap);
              const off = Math.abs(r.blue - Math.round(r.n * P));
              return (
                <g key={i}>
                  <rect x={x} y={256} width={w} height={30} rx={6} fill={PB.card} stroke={r.live ? PB.good : PB.line} strokeWidth={1.8} />
                  <text x={x + w / 2} y={269} textAnchor="middle" fontSize={11.5} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>{r.blue}/{r.n}</text>
                  <text x={x + w / 2} y={281} textAnchor="middle" fontSize={8.5} fontWeight={900} fill={PB.warn}>off {off}</text>
                </g>
              );
            })}
            {done.length ? (
              <text x={14 + done.length * 51 + 6} y={275} fontSize={10} fontWeight={800} fill="#94a3b8">
                sevens per race
              </text>
            ) : null}
          </g>
        ) : null}
      </svg>
    </SceneShell>
  );
}


/* ── scene: designer ───────────────────────────────────────────────────────── */

/** The carnival booth — an actual booth.
 *
 *  It used to be an HTML range input beside two stat boxes, sitting under a
 *  beautiful illustration of a stall. The picture promised a place and the
 *  interaction delivered a form, which is the gap this whole lesson kept
 *  falling into.
 *
 *  So the wheel IS the control: the child drags on it to grow or shrink the
 *  winning wedge, which means the thing they manipulate and the thing the
 *  probability MEANS are the same object. A slider abstracts that away — you
 *  set "20%" and trust it maps to something. Here 20% is visibly a fifth of
 *  the wheel, and making it bigger visibly costs you prizes.
 *
 *  Scope guard, unchanged and enforced by what is on screen: expected wins =
 *  probability x plays is the only quantity computed. There is no control that
 *  solves backwards from a target profit — a Grade 11 idea, and a box for it
 *  would invite exactly the formalisation the source material rules out.
 */
const BOOTH_PRIZES = ["#ef7d7d", "#f2c14e", "#7dc4a5", "#9c8adf", "#f0946a"];

function DesignerScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const price = config.price ?? 1;
  const prize = config.prize ?? 5;
  const plays = config.plays ?? 1000;
  const max = config.sliderMax ?? 0.5;

  const [win, setWin] = useState(0.2);
  const [played, setPlayed] = useState(0);
  const [wins, setWins] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  const wheelRef = useRef<SVGSVGElement | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const expWins = Math.round(win * plays);
  const expProfit = plays * price - expWins * prize;
  const takings = played * price - wins * prize;
  const frac = (() => {
    const d = Math.round(win * 100);
    const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
    const k = g(d, 100) || 1;
    return `${d / k}/${100 / k}`;
  })();

  /* the wheel is the control ------------------------------------------------ */
  const WC = { x: 168, y: 132, r: 66 };
  const setFromPointer = (e: React.PointerEvent) => {
    if (busy || done) return;
    const svg = wheelRef.current; if (!svg) return;
    const r = svg.getBoundingClientRect();
    // pointer -> viewBox coords (the svg scales, so map through its own box)
    const vx = ((e.clientX - r.left) / r.width) * 460;
    const vy = ((e.clientY - r.top) / r.height) * 300;
    const ang = (Math.atan2(vy - WC.y, vx - WC.x) * 180) / Math.PI + 90;
    const norm = ((ang % 360) + 360) % 360;
    setWin(Math.max(0.02, Math.min(max, norm / 360)));
  };

  const run = () => {
    if (busy || done) return;
    setBusy(true); setPlayed(0); setWins(0);
    // Scripted around the model plus a fixed drift: the day must land NEAR the
    // expectation and never ON it, because "today is not the model" is the only
    // thing this scene teaches. A live roll could hand them exact break-even.
    const drift = ((hashSeed(`booth:${Math.round(win * 100)}`) % 21) - 10);
    const target = Math.max(0, Math.min(plays, expWins + drift));
    const seq = scriptedSequence(plays, target, hashSeed(`day:${Math.round(win * 100)}`));
    const dur = 2600, t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setPlayed(plays); setWins(target); setBusy(false); setDone(true);
      playOrderComplete(); onSolved();
    };
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      const n = Math.max(1, Math.round(k * plays));
      setPlayed(n); setWins(seq.slice(0, n).filter(Boolean).length);
      if (k < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400); // rAF stops in a hidden tab
  };

  /* the wheel's wedges ------------------------------------------------------ */
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const sweep = win * 360;
  const arc = (from: number, to: number) => {
    const large = to - from > 180 ? 1 : 0;
    return `M ${WC.x} ${WC.y} L ${WC.x + WC.r * Math.cos(rad(from))} ${WC.y + WC.r * Math.sin(rad(from))} A ${WC.r} ${WC.r} 0 ${large} 1 ${WC.x + WC.r * Math.cos(rad(to))} ${WC.y + WC.r * Math.sin(rad(to))} Z`;
  };
  const handleAng = rad(sweep);
  // takings drive the tin's fill, clamped so a bad day still shows something
  const tinFill = Math.max(0, Math.min(1, 0.5 + takings / (plays * price)));

  const actions = (
    <>
      <button
        type="button"
        onClick={run}
        disabled={busy}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
        style={{ background: PB.blue, color: "#ffffff", padding: "11px 26px", fontSize: 15, border: "none" }}
      >
        {busy ? "The carnival is open…" : done ? "Run the day again" : `Open the booth · ${plays.toLocaleString()} plays`}
      </button>
      {done ? (
        <button
          type="button"
          onClick={() => { setDone(false); setPlayed(0); setWins(0); }}
          className="rounded-2xl font-extrabold press-bounce"
          style={{ background: PB.card, color: PB.ink, padding: "11px 20px", fontSize: 14, border: `3px solid ${PB.line}` }}
        >
          Change my slice
        </button>
      ) : null}
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <svg
        ref={wheelRef}
        viewBox="0 0 460 300"
        width="100%"
        style={{ maxWidth: 460, touchAction: "none", cursor: busy || done ? "default" : "grab" }}
        onPointerDown={(e) => { (e.currentTarget as unknown as HTMLElement).setPointerCapture?.(e.pointerId); setFromPointer(e); }}
        onPointerMove={(e) => { if (e.buttons) setFromPointer(e); }}
        role="img"
        aria-label="your carnival booth"
      >
        {/* ── canopy ─────────────────────────────────────────────────────── */}
        <g>
          {Array.from({ length: 10 }, (_, i) => (
            <rect key={i} x={8 + i * 44.4} y={6} width={44.4} height={26} fill={i % 2 ? "#e2574c" : "#f6f1e4"} />
          ))}
          <path d={`M8 32 ${Array.from({ length: 10 }, (_, i) => `q 11.1 14 22.2 0`).join(" ")}`} fill="#e2574c" opacity={0.9} />
          <rect x={8} y={2} width={444} height={8} rx={4} fill="#8a5a3a" />
        </g>
        {/* string lights */}
        {Array.from({ length: 12 }, (_, i) => (
          <circle key={i} cx={26 + i * 37} cy={48} r={3.6} fill={i % 3 === 0 ? "#ffd166" : i % 3 === 1 ? "#fca5a5" : "#a7f3d0"} opacity={0.95} />
        ))}
        <path d="M8 44 Q230 58 452 44" stroke="#8a5a3a" strokeWidth={1.6} fill="none" />

        {/* ── prize shelf ────────────────────────────────────────────────── */}
        <rect x={10} y={72} width={78} height={120} rx={6} fill="#c99b6a" />
        <rect x={14} y={76} width={70} height={112} rx={4} fill="#e8cba4" />
        {[0, 1, 2].map((row) => (
          <g key={row}>
            <rect x={14} y={112 + row * 38} width={70} height={4} fill="#c99b6a" />
            {[0, 1].map((c) => (
              <g key={c}>
                <circle cx={31 + c * 36} cy={100 + row * 38} r={11} fill={BOOTH_PRIZES[(row * 2 + c) % BOOTH_PRIZES.length]} />
                <circle cx={26 + c * 36} cy={92 + row * 38} r={4.5} fill={BOOTH_PRIZES[(row * 2 + c) % BOOTH_PRIZES.length]} />
                <circle cx={36 + c * 36} cy={92 + row * 38} r={4.5} fill={BOOTH_PRIZES[(row * 2 + c) % BOOTH_PRIZES.length]} />
              </g>
            ))}
          </g>
        ))}

        {/* ── THE WHEEL — the control ────────────────────────────────────── */}
        <g>
          <circle cx={WC.x} cy={WC.y} r={WC.r + 7} fill="#8a5a3a" />
          <circle cx={WC.x} cy={WC.y} r={WC.r + 3} fill="#f6f1e4" />
          <path d={arc(0, sweep)} fill={PB.blue} />
          <path d={arc(sweep, 360)} fill="#e9edf3" />
          {/* spokes, so the wedge reads as a slice of a wheel and not a pie chart */}
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={WC.x} y1={WC.y}
                  x2={WC.x + WC.r * Math.cos(rad(i * 30))} y2={WC.y + WC.r * Math.sin(rad(i * 30))}
                  stroke="#ffffff" strokeWidth={1.2} opacity={0.55} />
          ))}
          <circle cx={WC.x} cy={WC.y} r={WC.r} fill="none" stroke={PB.ink} strokeWidth={2.4} />
          {/* the draggable handle sits on the wedge's edge */}
          <g style={{ cursor: busy || done ? "default" : "grab" }}>
            <line x1={WC.x} y1={WC.y} x2={WC.x + WC.r * Math.cos(handleAng)} y2={WC.y + WC.r * Math.sin(handleAng)} stroke={PB.ink} strokeWidth={3} />
            <circle cx={WC.x + WC.r * Math.cos(handleAng)} cy={WC.y + WC.r * Math.sin(handleAng)} r={11} fill="#ffffff" stroke={PB.blue} strokeWidth={4} />
          </g>
          <circle cx={WC.x} cy={WC.y} r={9} fill={PB.ink} />
          {/* pointer at the top */}
          <path d={`M${WC.x} ${WC.y - WC.r - 12} l-7 12 l14 0 z`} fill={PB.ink} />

        </g>

        {/* ── the sign: the model, written where a booth would write it ──── */}
        <g>
          <rect x={258} y={70} width={190} height={96} rx={8} fill="#2f4f4a" stroke="#8a5a3a" strokeWidth={5} />
          <text x={353} y={92} textAnchor="middle" fontSize={12.5} fontWeight={900} fill="#f6f1e4" letterSpacing="0.06em">SPIN TO WIN</text>
          <text x={353} y={122} textAnchor="middle" fontSize={26} fontWeight={900} fill="#ffd166" style={{ fontVariantNumeric: "tabular-nums" }}>
            {Math.round(win * 100)}%
          </text>
          <text x={353} y={140} textAnchor="middle" fontSize={11.5} fontWeight={800} fill="#cfe3df">{frac} · {win.toFixed(2)}</text>
          <text x={353} y={157} textAnchor="middle" fontSize={11} fontWeight={800} fill="#cfe3df">${price} a spin · ${prize} a prize</text>
        </g>

        {/* ── the counter ────────────────────────────────────────────────── */}
        <rect x={8} y={200} width={444} height={14} rx={4} fill="#a9713f" />
        <rect x={8} y={214} width={444} height={36} fill="#c08a52" />
        {Array.from({ length: 14 }, (_, i) => (
          <line key={i} x1={16 + i * 32} y1={214} x2={16 + i * 32} y2={250} stroke="#a9713f" strokeWidth={1.5} />
        ))}

        {/* ── the cash tin, filling as the day runs ──────────────────────── */}
        <g>
          <rect x={356} y={170} width={78} height={38} rx={5} fill="#8f9aa8" stroke={PB.ink} strokeWidth={2} />
          <rect x={360} y={174 + (30 - 30 * tinFill)} width={70} height={30 * tinFill} fill={takings < 0 ? "#fca5a5" : "#ffd166"} />
          <rect x={356} y={170} width={78} height={11} rx={5} fill="#6b7684" />
          <text x={395} y={201} textAnchor="middle" fontSize={13} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
            {takings < 0 ? "-" : ""}${Math.abs(takings).toLocaleString()}
          </text>
        </g>

        {/* ── the readouts, ON the counter face where a stallholder writes ── */}
        {played === 0 ? (
          <g>
            <rect x={16} y={220} width={214} height={24} rx={7} fill="#ffffff" stroke={PB.blue} strokeWidth={2} />
            <text x={123} y={237} textAnchor="middle" fontSize={12} fontWeight={900} fill={PB.blue}>drag the handle to size your slice</text>
          </g>
        ) : (
          <g>
            <rect x={16} y={220} width={214} height={24} rx={7} fill="#ffffff" stroke={PB.line} strokeWidth={2} />
            <text x={123} y={237} textAnchor="middle" fontSize={12.5} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
              {played.toLocaleString()} plays · {wins.toLocaleString()} wins
            </text>
          </g>
        )}
        <g>
          <rect x={244} y={220} width={200} height={24} rx={7} fill="#fff7ed" stroke={PB.warn} strokeWidth={2} />
          <text x={344} y={237} textAnchor="middle" fontSize={12} fontWeight={900} fill={PB.warn} style={{ fontVariantNumeric: "tabular-nums" }}>
            model: {expWins} wins · {expProfit < 0 ? "-" : "+"}${Math.abs(expProfit).toLocaleString()}
          </text>
        </g>

        {/* ── the queue, in its OWN band in front of the stall ───────────── */}
        {Array.from({ length: 8 }, (_, i) => {
          const shown = played > 0 ? Math.min(8, Math.ceil((played / plays) * 8)) : 0;
          if (i >= shown) return null;
          const x = 42 + i * 48;
          return (
            <g key={i}>
              <path d={`M${x - 13} 300 q0 -30 13 -30 q13 0 13 30 z`} fill={["#5b8dd9", "#5fae86", "#d97e6a", "#8a7ad9"][i % 4]} />
              <circle cx={x} cy={266} r={10} fill={["#f6d0b0", "#d8a37a", "#b97c4f", "#f0c8a0"][i % 4]} />
            </g>
          );
        })}
      </svg>

      {done ? (
        <div className="rounded-2xl px-5 py-2 flex flex-col items-center shrink-0" style={{ background: PB.card, border: `3px solid ${PB.warn}`, marginTop: -4 }}>
          <span style={{ fontSize: 13.5, fontWeight: 900, color: PB.ink }}>
            Your model said {expProfit < 0 ? "-" : "+"}${Math.abs(expProfit).toLocaleString()}. Today you took {takings < 0 ? "-" : "+"}${Math.abs(takings).toLocaleString()}.
          </span>
          <span style={{ fontSize: 11.5, fontWeight: 800, color: PB.sub }}>Today is not the model.</span>
        </div>
      ) : null}
    </SceneShell>
  );
}

/* ── scene: sealedBox ──────────────────────────────────────────────────────── */

/** The lesson run backwards: results are visible, the model is not. Everything
 *  before this told the child the spinner and asked for the results; here they
 *  have the results and must infer the spinner. That reversal is what statistics
 *  actually is, and it is rehearsed here so the Final Challenge is a second go
 *  rather than a first. */
function SealedBoxScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const trials = config.trials ?? 500;
  const blue = config.blue ?? 404;
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const seq = scriptedSequence(trials, blue, hashSeed(`box:${trials}:${blue}`));
  const hits = seq.slice(0, shown).filter(Boolean).length;
  const done = shown >= trials;

  const run = () => {
    if (busy || done) return;
    setBusy(true);
    const dur = 2400, t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(trials);
      setBusy(false);
      playOrderComplete();
      onSolved();
    };
    const tick = (t: number) => {
      const k = Math.min(1, (t - t0) / dur);
      setShown(Math.max(1, Math.round(k * trials)));
      if (k < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400); // rAF stops in a hidden tab
  };

  return (
    <SceneShell
      orderText={config.orderText}
      actions={
        done ? (
          <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.ink, maxWidth: 420 }}>
            {blue} blue out of {trials}. The box never opens — what do you think is inside?
          </span>
        ) : (
          <button
            type="button"
            onClick={run}
            disabled={busy}
            className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
            style={{ background: PB.blue, color: "#ffffff", padding: "11px 26px", fontSize: 15, border: "none" }}
          >
            {busy ? "Spinning…" : `Spin it ${trials} times`}
          </button>
        )
      }
    >
      {/* A sealed box, not a spinner: the setting is the one thing the child does
          NOT get to see, and showing a dial here would give away the answer. */}
      <svg width={132} height={112} viewBox="0 0 120 100" role="img" aria-label="a sealed box" className="shrink-0">
        <rect x={16} y={30} width={88} height={58} rx={6} fill="#94a3b8" />
        <rect x={16} y={30} width={88} height={14} rx={5} fill="#64748b" />
        <path d="M16 44 h88" stroke="#475569" strokeWidth={2} />
        <rect x={52} y={26} width={16} height={22} rx={3} fill="#334155" />
        <text x={60} y={72} textAnchor="middle" fontSize={26} fontWeight={900} fill="#f8fafc">?</text>
      </svg>
      <div className="flex items-center gap-2 shrink-0">
        <TallyCard label="Blue" n={hits} tone={PB.blue} />
        <div className="flex flex-col items-center rounded-2xl px-4 py-2" style={{ background: PB.card, border: `3px solid ${PB.line}`, minWidth: 96 }}>
          <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>Of</span>
          <span style={{ fontSize: 30, fontWeight: 900, color: PB.ink, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
        </div>
      </div>
      <div className="font-extrabold shrink-0" style={{ fontSize: 22, color: shown ? PB.blue : PB.line, fontVariantNumeric: "tabular-nums" }}>
        {shown ? pct(hits, shown) : "—"}
      </div>
    </SceneShell>
  );
}

/* ── scene: twoCompanies ───────────────────────────────────────────────────── */

/** Both companies claim the same win rate; one is consistent with its data and
 *  one is not. Rows reveal SMALLEST SAMPLE FIRST and one at a time, because the
 *  point of the whole section is that at 20 plays the two are indistinguishable.
 *  Showing the 1,000-play rows up front does not merely spoil it — it removes
 *  the finding. */
function TwoCompaniesScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const claim = config.claim ?? 0.4;
  const companies = config.companies ?? [];
  const rowCount = Math.max(...companies.map((c) => c.rows.length), 0);
  const [revealed, setRevealed] = useState(0);
  const [calib, setCalib] = useState(false);

  const next = () => {
    if (revealed < rowCount) {
      const r = revealed + 1;
      setRevealed(r);
      playDing();
      return;
    }
    if (!calib && config.calibration?.length) { setCalib(true); playOrderComplete(); onSolved(); return; }
    onSolved();
  };
  const allOut = revealed >= rowCount && (calib || !config.calibration?.length);

  return (
    <SceneShell
      orderText={config.orderText}
      actions={
        allOut ? (
          <span className="font-extrabold" style={{ fontSize: 13.5, color: PB.good }}>All the evidence is on the table ✓</span>
        ) : (
          <button
            type="button"
            onClick={next}
            className="rounded-2xl font-extrabold press-bounce"
            style={{ background: PB.blue, color: "#ffffff", padding: "11px 24px", fontSize: 14.5, border: "none" }}
          >
            {revealed === 0
              ? "Show the first 20 plays"
              : revealed < rowCount
                ? `Show ${companies[0]?.rows[revealed]?.plays.toLocaleString()} plays`
                : "Now show three HONEST 40% runs"}
          </button>
        )
      }
    >
      <div className="font-extrabold shrink-0" style={{ fontSize: 13, color: PB.ink }}>
        Both claim: {Math.round(claim * 100)}% chance to win, every spin.
      </div>
      <div className="flex items-start gap-3 flex-wrap justify-center shrink-0">
        {companies.map((c) => (
          <div key={c.name} className="rounded-xl overflow-hidden" style={{ background: PB.card, border: `2px solid ${PB.line}`, minWidth: 158 }}>
            <div className="text-center font-extrabold" style={{ background: PB.ink, color: "#f8fafc", fontSize: 12, padding: "4px 8px" }}>{c.name}</div>
            <table style={{ borderCollapse: "collapse", width: "100%", fontVariantNumeric: "tabular-nums" }}>
              <thead>
                <tr>
                  {["Plays", "Wins", "Rate"].map((h, i) => (
                    <th key={h} style={{ fontSize: 9.5, fontWeight: 900, color: PB.sub, padding: "3px 7px", textAlign: i ? "right" : "left" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.rows.map((r, i) => {
                  const out = i < revealed;
                  // NO colour verdict on these rows. Tinting one company green and
                  // the other red hands the child the exact conclusion the next
                  // five questions exist to make them reach -- and it makes the
                  // board, not the evidence, the thing they are reading. The only
                  // emphasis is on the largest sample, because that is a fact
                  // about the data rather than a judgement about the company.
                  const last = i === c.rows.length - 1;
                  return (
                    <tr key={i} style={{ background: out && last ? "#f8fafc" : undefined }}>
                      <td style={{ fontSize: 11.5, fontWeight: 800, color: PB.ink, padding: "3px 7px" }}>{r.plays.toLocaleString()}</td>
                      <td style={{ fontSize: 11.5, fontWeight: 900, color: PB.ink, padding: "3px 7px", textAlign: "right" }}>{out ? r.wins : "—"}</td>
                      <td style={{ fontSize: 11.5, fontWeight: 800, color: out ? PB.sub : PB.line, padding: "3px 7px", textAlign: "right" }}>
                        {out ? pct(r.wins, r.plays) : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
      </div>
      {revealed === 1 ? (
        <div className="font-extrabold text-center shrink-0" style={{ fontSize: 12.5, color: PB.warn, maxWidth: 340 }}>
          After 20 plays they look identical. There is nothing here to tell them apart.
        </div>
      ) : null}
      {calib && config.calibration?.length ? (
        <div className="rounded-xl px-3 py-2 flex flex-col items-center gap-1 shrink-0" style={{ background: PB.card, border: `2px dashed ${PB.warn}` }}>
          <span style={{ fontSize: 9.5, fontWeight: 900, letterSpacing: ".04em", textTransform: "uppercase", color: PB.warn }}>
            Three HONEST {Math.round(claim * 100)}% spinners · 1,000 plays each
          </span>
          <div className="flex items-center gap-2">
            {config.calibration.map((w, i) => (
              <div key={i} className="flex flex-col items-center">
                <span style={{ fontSize: 15, fontWeight: 900, color: PB.ink, fontVariantNumeric: "tabular-nums" }}>{w}</span>
                <span style={{ fontSize: 9.5, fontWeight: 800, color: PB.sub }}>off {Math.abs(w - Math.round(claim * 1000))}</span>
              </div>
            ))}
          </div>
          <span style={{ fontSize: 11, fontWeight: 800, color: PB.sub }}>Not zero — and not a hundred.</span>
        </div>
      ) : null}
    </SceneShell>
  );
}

/* ── placeholder scenes (built in order; see the plan's build order) ────────── */

function ComingSoon({ scene }: { scene: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center gap-2 text-center px-8" style={{ background: PB.board }}>
      <div style={{ fontSize: 44 }}>🎲</div>
      <div className="font-extrabold" style={{ color: PB.ink, fontSize: 16 }}>The “{scene}” board is not built yet</div>
      <div style={{ color: PB.sub, fontSize: 13, maxWidth: 320, lineHeight: 1.5 }}>
        Visible on purpose. A silent empty board would look like a rendering bug in a live classroom.
      </div>
    </div>
  );
}

export const ProbabilityStage = forwardRef<MazeStageRef, { config: ProbabilityConfig; onWin?: () => void }>(
  function ProbabilityStage({ config, onWin }, ref) {
    const [won, setWon] = useState(false);
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      setWon(true);
      playOrderComplete();
      onWin?.();
    }, [onWin]);

    useEffect(() => { preloadPuzzleSfx(); }, []);

    const reset = useCallback(() => {
      wonRef.current = false;
      setWon(false);
      setResetKey((k) => k + 1);
    }, []);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);
    void won;

    return (
      <div className="relative w-full h-full overflow-hidden" style={{ background: PB.board }}>
        {config.scene === "capDrop" ? (
          <CapDropScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "lab" ? (
          <LabScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "diceLab" ? (
          <DiceLabScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "designer" ? (
          <DesignerScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "sealedBox" ? (
          <SealedBoxScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "twoCompanies" ? (
          <TwoCompaniesScene key={resetKey} config={config} onSolved={solve} />
        ) : (
          <ComingSoon scene={config.scene} />
        )}
      </div>
    );
  },
);
