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
import { CAP_DROPS, PB, pct, runningPct, scriptedSequence, liveSequence, thin, spinAngle, hashSeed } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "capDrop" | "lab" | "designer" | "sealedBox" | "twoCompanies";
  orderText?: string;
  drops?: number;
  revealSet?: { trials: number; up: number };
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

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
        <div className="flex items-start gap-4 flex-wrap justify-center shrink-0">
          <div className="flex flex-col items-center gap-1">
            <Spinner p={p} angle={angle} spinning={busy} size={104} />
            <div className="font-extrabold" style={{ fontSize: 12.5, color: PB.sub }}>
              {Math.round(p * 100)}% blue · {Math.round((1 - p) * 100)}% white
            </div>
          </div>
          <div className="flex flex-col items-center gap-1.5">
            <div className="flex items-center gap-2">
              <TallyCard label="Blue so far" n={shownBlue} tone={PB.blue} />
              <div className="flex flex-col items-center rounded-2xl px-4 py-2" style={{ background: PB.card, border: `3px solid ${PB.line}`, minWidth: 96 }}>
                <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>Of</span>
                <span style={{ fontSize: 30, fontWeight: 900, color: PB.ink, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
              </div>
            </div>
            <div className="font-extrabold" style={{ fontSize: 20, color: shown ? PB.blue : PB.line, fontVariantNumeric: "tabular-nums" }}>
              {shown ? pct(shownBlue, shown) : "—"}
            </div>
          </div>
        </div>
        <div className="shrink-0">
          <ConvergenceChart p={p} rounds={done.filter((r) => r !== current)} current={current} shown={shown} w={330} h={110} />
        </div>
        {done.length ? (
          <div className="flex items-center gap-2 flex-wrap justify-center">
            {done.map((r, i) => <RoundChip key={i} r={r} p={p} i={i} />)}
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
        ) : (
          <ComingSoon scene={config.scene} />
        )}
      </div>
    );
  },
);
