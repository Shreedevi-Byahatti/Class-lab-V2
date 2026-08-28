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
import { playDing, playOrderComplete, playPlaceTopping, playCrowdAww, preloadPuzzleSfx } from "@/lib/sfx";
import { ProbLine } from "@/components/concepts/ProbabilityDiagrams";
import { CAP_DROPS, PB, pct, runningPct, scriptedSequence, liveSequence, thin, spinAngle, hashSeed, seeded } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "capDrop" | "diceLab" | "designer" | "sealedBox" | "twoCompanies";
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
/** A FIXED design space scaled uniformly to whatever room the board area gives.
 *
 *  Every other maths canvas in this repo already does this — BridgeGame
 *  (DESIGN_W 1024 + a ResizeObserver, `BridgeGame.tsx:15,123`), TowerCrewGame
 *  (1200x726, `:22,111`), CandyStage (1280x720, `:115`). This board did not: it
 *  pinned itself to `maxWidth: 470` inside a container roughly twice that wide,
 *  so it rendered at half size in an ocean of white AND every label had to be
 *  shrunk to survive the crush — 11 of its 17 type sizes ended up under 13px,
 *  with the smallest at 8px.
 *
 *  An SVG scales its own viewBox uniformly for free, so no ResizeObserver is
 *  needed here: give it the whole slot and let `preserveAspectRatio` letterbox.
 *  Same coordinates, roughly double the rendered size, and the 8px label becomes
 *  a legible 16px without a single number changing. */
function BoardFrame({ w, h, label, children }: { w: number; h: number; label: string; children: React.ReactNode }) {
  return (
    <div className="flex-1 min-h-0 w-full flex items-center justify-center">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block" }}
        role="img"
        aria-label={label}
      >
        {children}
      </svg>
    </div>
  );
}

/** `scene` paints a coded backdrop behind the board's own content.
 *
 *  capDrop, sealedBox and twoCompanies are HTML layouts, not SVG, so they cannot
 *  simply move into the 1200x720 design space the way diceLab and the booth did.
 *  They do not need to: their type never scaled, so it never grew. What they
 *  lacked was a PLACE — three of the four blank `#f1f5f9` boards were these.
 *  A backdrop layer gives them one without touching their layout, and the
 *  content keeps its own light surface so every existing contrast holds. */
function SceneShell({ orderText, actions, scene, children }: { orderText?: string; actions?: React.ReactNode; scene?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="w-full h-full flex flex-col" style={{ background: PB.board }}>
      <OrderStrip text={orderText} />
      <div className="flex-1 min-h-0 w-full relative flex flex-col items-center justify-center gap-2.5 px-4 py-3 overflow-y-auto thin-scroll">
        {scene ? <div aria-hidden className="absolute inset-0" style={{ pointerEvents: "none" }}>{scene}</div> : null}
        <div
          className="relative z-10 flex flex-col items-center justify-center gap-2.5"
          style={
            scene
              ? { background: "rgba(248,250,252,.92)", borderRadius: 22, padding: "16px 22px",
                  boxShadow: "0 10px 34px rgba(15,23,42,.34)", maxWidth: "min(100%, 760px)" }
              : { width: "100%" }
          }
        >
          {children}
        </div>
      </div>
      {actions ? (
        <div className="shrink-0 w-full flex items-center justify-center gap-2 flex-wrap px-4 py-3" style={{ borderTop: `1px solid ${PB.line}`, background: PB.card }}>
          {actions}
        </div>
      ) : null}
    </div>
  );
}

/* ── the three coded backdrops ───────────────────────────────────────────────
 *  Each one is a place, and each has at least one thing moving at rest — G7
 *  shipped ZERO ambient loops against 4-6 in every other world, which is why a
 *  well-drawn board still read as a diagram. */

const BACKDROP_KEYFRAMES = `
@keyframes bd-flicker { 0%,100%{ opacity:.85 } 43%{ opacity:.62 } 47%{ opacity:.9 } }
@keyframes bd-drift   { 0%{ transform:translateX(-4%) } 100%{ transform:translateX(4%) } }
@keyframes bd-swing   { 0%,100%{ transform:rotate(-1.2deg) } 50%{ transform:rotate(1.2deg) } }
@keyframes bd-dust    { 0%,100%{ transform:translate(0,0); opacity:.2 } 50%{ transform:translate(10px,-16px); opacity:.55 } }
`;

/** A school lunch table by a window — where somebody would actually drop a cap. */
function CapDropScenery() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
      <style>{BACKDROP_KEYFRAMES}</style>
      <defs>
        <linearGradient id="cd-win" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#cfe3f5" /><stop offset="100%" stopColor="#eef4fb" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1200} height={470} fill="#e7e2d8" />
      {/* window + the light it throws on the table */}
      <rect x={760} y={60} width={360} height={300} rx={10} fill="url(#cd-win)" stroke="#b7ae9d" strokeWidth={10} />
      <line x1={940} y1={60} x2={940} y2={360} stroke="#b7ae9d" strokeWidth={8} />
      <line x1={760} y1={210} x2={1120} y2={210} stroke="#b7ae9d" strokeWidth={8} />
      <path d="M760 360 L1120 360 L1200 470 L680 470 Z" fill="#fdf6e3" opacity={0.55}
            style={{ animation: "bd-flicker 9s ease-in-out infinite" }} />
      {/* table */}
      <rect x={0} y={462} width={1200} height={26} fill="#b98a52" />
      <rect x={0} y={488} width={1200} height={232} fill="#d8a86a" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => (
        <line key={i} x1={0} y1={520 + i * 30} x2={1200} y2={520 + i * 30} stroke="#c9975c" strokeWidth={3} />
      ))}
      {/* a tray and a carton, so it is somebody's table */}
      <rect x={60} y={498} width={230} height={120} rx={14} fill="#9fb8c9" opacity={0.85} />
      <rect x={74} y={510} width={202} height={96} rx={10} fill="#b9cedb" opacity={0.9} />
      <rect x={330} y={470} width={74} height={130} rx={7} fill="#f2f0e6" stroke="#c9c3b2" strokeWidth={4} />
      <path d="M330 470 L367 440 L404 470 Z" fill="#e6e2d4" />
    </svg>
  );
}

/** The back room where the prizes live — the box comes from somewhere. */
function SealedBoxScenery() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
      <style>{BACKDROP_KEYFRAMES}</style>
      <defs>
        <radialGradient id="sb-lamp" cx="50%" cy="50%">
          <stop offset="0%" stopColor="#ffe6b0" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ffe6b0" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect x={0} y={0} width={1200} height={720} fill="#3a3340" />
      {/* shelving in shadow, stacked with crates */}
      {[0, 1, 2].map((r) => (
        <g key={r} opacity={0.5}>
          <rect x={40} y={120 + r * 150} width={330} height={12} fill="#241f29" />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={60 + c * 105} y={60 + r * 150} width={84} height={60} rx={5} fill="#4d4455" />
          ))}
        </g>
      ))}
      {[0, 1, 2].map((r) => (
        <g key={r} opacity={0.5}>
          <rect x={830} y={120 + r * 150} width={330} height={12} fill="#241f29" />
          {[0, 1, 2].map((c) => (
            <rect key={c} x={850 + c * 105} y={60 + r * 150} width={84} height={60} rx={5} fill="#4d4455" />
          ))}
        </g>
      ))}
      {/* the lamp over the bench */}
      <g style={{ animation: "bd-swing 8s ease-in-out infinite", transformOrigin: "600px 0px", transformBox: "fill-box" }}>
        <line x1={600} y1={0} x2={600} y2={46} stroke="#241f29" strokeWidth={5} />
        <path d="M548 92 L600 46 L652 92 Z" fill="#524a5c" />
        <ellipse cx={600} cy={92} rx={52} ry={10} fill="#ffe6b0" opacity={0.9}
                 style={{ animation: "bd-flicker 6s ease-in-out infinite" }} />
      </g>
      <ellipse cx={600} cy={400} rx={480} ry={300} fill="url(#sb-lamp)" />
      {/* the bench it stands on */}
      <rect x={0} y={596} width={1200} height={20} fill="#6b4423" />
      <rect x={0} y={616} width={1200} height={104} fill="#7d5230" />
    </svg>
  );
}

/** Two lit shopfronts on a street at night — the claim is on the signs. */
function TwoCompaniesScenery() {
  return (
    <svg width="100%" height="100%" viewBox="0 0 1200 720" preserveAspectRatio="xMidYMid slice" style={{ display: "block" }}>
      <style>{BACKDROP_KEYFRAMES}</style>
      <defs>
        <linearGradient id="tc-night" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1d1b33" /><stop offset="100%" stopColor="#3b2f4e" />
        </linearGradient>
      </defs>
      <rect x={0} y={0} width={1200} height={720} fill="url(#tc-night)" />
      {[110, 300, 520, 760, 1010].map((x, i) => (
        <circle key={i} cx={x} cy={40 + (i % 3) * 26} r={2} fill="#fff6e0" opacity={0.7}
                style={{ animation: `bd-flicker ${5 + i}s ease-in-out ${i * 0.6}s infinite` }} />
      ))}
      {/* two facades, warm on the left, cooler on the right */}
      {[{ x: 40, c: "#7a5230", g: "#ffd166" }, { x: 640, c: "#4a4468", g: "#a5b4fc" }].map((f, i) => (
        <g key={i}>
          <rect x={f.x} y={110} width={520} height={470} fill={f.c} opacity={0.55} />
          <rect x={f.x + 30} y={150} width={460} height={80} rx={10} fill="#241f29" />
          <rect x={f.x + 44} y={164} width={432} height={52} rx={6} fill={f.g} opacity={0.32}
                style={{ animation: `bd-flicker ${7 + i * 2}s ease-in-out infinite` }} />
          {[0, 1, 2].map((w) => (
            <rect key={w} x={f.x + 46 + w * 156} y={276} width={116} height={150} rx={8} fill={f.g} opacity={0.22} />
          ))}
        </g>
      ))}
      {/* pavement */}
      <rect x={0} y={580} width={1200} height={140} fill="#2a2436" />
      <rect x={0} y={580} width={1200} height={10} fill="#3d3550" />
      <g style={{ animation: "bd-drift 26s ease-in-out infinite alternate" }} opacity={0.16}>
        <ellipse cx={600} cy={640} rx={520} ry={54} fill="#c9b8e8" />
      </g>
    </svg>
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
      {up} up out of {total}, that is {pct(up, total)}. Two outcomes, and not a 50-50 split.
    </span>
  );

  return (
    <SceneShell scene={<CapDropScenery />} orderText={config.orderText} actions={actions}>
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


/** One recorded run: how many trials, how many hits, and the fixed sequence
 *  they arrive in. `live` marks the one round the child rolls for real. */
type Round = { n: number; blue: number; seq: boolean[]; live?: boolean };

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

/* ── the race, rebuilt ────────────────────────────────────────────────────────
 *
 *  What was here was an instrument with a bet attached, and it failed on its own
 *  terms in four ways that a simulation of the shipped code confirmed:
 *
 *  1. The axis maximum WAS the leader's count (`peak = max(...tally)`), so the
 *     leading bar sat at full height from roll 35 of 1,410 onward. A race whose
 *     leader is permanently on the finish line is not a race — it is a bar chart
 *     re-normalising itself, and on the 1,200-roll run the child watched 2.8
 *     seconds of nothing moving.
 *  2. The grid — the object the scene is named after — was inert. The header
 *     comment claimed "across 1,200 rolls the seven-diagonal visibly darkens";
 *     there was no per-cell counter anywhere in the file. It also HALVED itself
 *     at the phase change and jumped 120 units left, with no transition.
 *  3. Nothing was at stake and nothing resolved. The terminal state was the
 *     string "Every race run ✓".
 *  4. The leader was announced from n=1 ("11 is out in front" after one roll) in
 *     the lesson about not trusting small samples.
 *
 *  The fix rests on what the scripted data already does. Simulating the shipped
 *  rounds: race 1 (30 rolls, 3 sevens) 7 LOSES to sum 4; races 2-5 7 wins, by
 *  more and more. The drama was in the data the whole time and the board never
 *  told anybody. So:
 *
 *  · The finish line is the count the counted odds PREDICT for the backed sum in
 *    this race (n x ways/36) — stationary, drawn once, and the bars grow toward
 *    it. Race 1 visibly falls short of it. Races 2-5 cross it.
 *  · Each race shows only ITS OWN bars, so every race is a discrete game.
 *  · The grid accumulates EVERY roll ever as heat, so the seven-diagonal really
 *    does darken — the long-run record and the short-run race now do different
 *    jobs instead of competing for the same one.
 *  · Chips ride on it: reach the line and the odds paid, fall short and they did
 *    not. Race 1 costs the child chips, which is the lesson landing on somebody
 *    who has something on it. */

const DICE_KEYFRAMES = `
@keyframes pb-shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-7px)} 60%{transform:translateX(7px)} }
@keyframes pb-pop   { 0%{transform:scale(.55);opacity:0} 70%{transform:scale(1.12);opacity:1} 100%{transform:scale(1);opacity:1} }
@keyframes pb-flash { 0%{filter:brightness(1)} 40%{filter:brightness(1.85)} 100%{filter:brightness(1)} }
@keyframes pb-rise  { from{opacity:0;transform:translateY(9px)} to{opacity:1;transform:none} }
@keyframes pb-tumble{ 0%{transform:rotate(-15deg) scale(.84)} 100%{transform:none} }
@keyframes pb-cross { 0%{transform:scale(1)} 45%{transform:scale(1.35)} 100%{transform:scale(1)} }
@keyframes dl-sway  { 0%,100%{ transform:rotate(-.7deg) } 50%{ transform:rotate(.7deg) } }
@keyframes dl-mote  { 0%,100%{ transform:translate(0,0); opacity:.18 } 50%{ transform:translate(14px,-22px); opacity:.6 } }
`;

/** Dust in the lamplight — fixed positions so they never reshuffle on a render. */
const MOTES = [
  { x: 210, y: 250, r: 3 }, { x: 380, y: 180, r: 2.2 }, { x: 520, y: 300, r: 2.6 },
  { x: 700, y: 210, r: 3.1 }, { x: 860, y: 320, r: 2.4 }, { x: 1010, y: 240, r: 2.8 },
  { x: 300, y: 430, r: 2.5 }, { x: 930, y: 460, r: 2.2 },
];

function DiceLabScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const target = config.target ?? 7;
  const spec = config.rounds ?? [];
  const seed = hashSeed(`dice:${target}:${spec.map((r) => `${r.n}x${r.blue}`).join(",")}`);
  const scripted = spec.map((r, i) => ({ n: r.n, blue: r.blue, seq: scriptedSequence(r.n, r.blue, seed + i * 7919) }));
  const startAt = Math.min(config.startAt ?? 0, scripted.length);

  const SUMS = Array.from({ length: 11 }, (_, i) => i + 2);
  const WAYS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

  // every ordered pair that makes the target — SIX of them for 7, not three
  const winners: Cell[] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === target) winners.push({ a, b });
  const P = winners.length / 36;

  const [counted, setCounted] = useState<string[]>(startAt > 0 ? winners.map((w) => `${w.a}-${w.b}`) : []);
  const [wrongCell, setWrongCell] = useState<{ a: number; b: number; sum: number } | null>(null);
  const [picked, setPicked] = useState<number | null>((config.startAt ?? 0) > 0 ? target : null);
  const [shake, setShake] = useState(0);
  const countingDone = counted.length === winners.length;

  const [done, setDone] = useState<Round[]>(() => scripted.slice(0, startAt));
  const [current, setCurrent] = useState<Round | null>(null);
  const [busy, setBusy] = useState(false);
  const [shown, setShown] = useState(0);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  const lastTick = useRef(0);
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
      playCrowdAww();
      return;
    }
    setWrongCell(null);
    setCounted((prev) => {
      if (prev.includes(key)) return prev;
      playDing();
      return [...prev, key];
    });
  };

  const nextIdx = done.filter((r) => !r.live).length;
  const nextSpec = nextIdx < scripted.length ? scripted[nextIdx] : null;
  const allScriptedDone = !nextSpec;

  /* Which cell each roll landed on. Seeded on the trial index AND the round, so
     the five races draw five different pictures — seeding on the index alone
     meant every 30-roll race replayed the identical draw. */
  const cellFor = (hit: boolean, i: number, round: number): Cell => {
    const rnd = seeded((0x85ebca6b ^ (i * 2246822519) ^ (round * 0x9e3779b1)) >>> 0)();
    if (hit) return winners[Math.floor(rnd * winners.length)];
    const others: Cell[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b !== target) others.push({ a, b });
    return others[Math.floor(rnd * others.length)];
  };

  /* ── two different records, doing two different jobs ──────────────────────
     `heat` is every roll ever, per CELL — the long-run picture that darkens.
     `race` is this race only, per SUM — the short-run game with a finish line. */
  const heat: Record<string, number> = {};
  let heatTotal = 0;
  const soak = (seq: boolean[], upTo: number, round: number) => {
    for (let i = 0; i < upTo; i++) {
      const c = cellFor(seq[i], i, round);
      const k = `${c.a}-${c.b}`;
      heat[k] = (heat[k] ?? 0) + 1;
      heatTotal++;
    }
  };
  done.forEach((r, i) => soak(r.seq, r.seq.length, i));
  if (current) soak(current.seq, shown, done.length);

  const tallyOf = (seq: boolean[], upTo: number, round: number) => {
    const t: Record<number, number> = {};
    SUMS.forEach((n) => { t[n] = 0; });
    for (let i = 0; i < upTo; i++) { const c = cellFor(seq[i], i, round); t[c.a + c.b]++; }
    return t;
  };
  const liveRoundIdx = current ? done.length : done.length - 1;
  const liveRound_ = current ?? done[done.length - 1] ?? null;
  const raceUpTo = current ? shown : liveRound_?.seq.length ?? 0;
  const race = liveRound_ ? tallyOf(liveRound_.seq, raceUpTo, liveRoundIdx) : Object.fromEntries(SUMS.map((n) => [n, 0]));
  const raceN = liveRound_?.n ?? 0;

  /* The finish line: what the counted odds PREDICT for the backed sum over this
     race. Stationary for the whole race, which is the entire point. */
  const shownSum = picked ?? target;
  const line = raceN ? (raceN * WAYS[shownSum]) / 36 : 0;
  const peak = Math.max(4, line * 1.45);
  const maxBar = Math.max(0, ...SUMS.map((n) => race[n] ?? 0));

  /* Chips. Reach the line the odds predicted and they paid; fall short and they
     did not. Derived from `done` so a replay recomputes it rather than drifting. */
  const CHIPS0 = 10, STAKE = 2;
  const paid = (r: Round, i: number) => {
    const t = tallyOf(r.seq, r.seq.length, i);
    return (t[shownSum] ?? 0) >= (r.n * WAYS[shownSum]) / 36;
  };
  const chips = done.reduce((c, r, i) => c + (paid(r, i) ? STAKE : -STAKE), CHIPS0);
  const lastPaid = done.length && !busy ? paid(done[done.length - 1], done.length - 1) : null;

  /* ── the simulation, at a pace a person can actually watch ────────────────
   *
   *  This board used to be one button. "Race 1,200 rolls" ran the whole round in
   *  2,800ms — 429 rolls per second, against the 4-8 discrete events a second a
   *  person can follow. Nothing on it was observable: you pressed once and
   *  numbers smeared. Then `onSolved()` fired on the SAME FRAME the sweep ended,
   *  so the level-up splash landed on top of the result before you could read it.
   *
   *  The house answer is two-part and both halves are shipped elsewhere:
   *    · PizzaStage names the physical action and shows the stock draining
   *      ("Deal a round (one to each)", `PizzaStage.tsx:1716`), one press = one
   *      round, rather than a generic Run.
   *    · The child presses Confirm to finish (`PizzaStage.tsx:635`), so THEY
   *      choose when the splash arrives. Candy calls onWin at 0ms and its own
   *      payoff animation plays underneath the splash; that is the bug here.
   *
   *  So: `Roll once` is one roll at the house STEP_MS, and the dice tumble.
   *  `Roll 10` paces at 5/second. The long sweep stays, but as a choice. */
  const STEP_MS = 600;          // MazeStage.tsx:530 / SinkStage.tsx:45 — "deliberately slow so kids can read along"
  const BURST_MS = 200;         // 5 rolls a second

  /** Advance the visible cursor by `k` rolls, animated. Never completes the step
   *  on its own — that is the Confirm button's job. */
  const roll = (k: number) => {
    if (busy) return;
    const round = current ?? nextSpec;
    if (!round) return;
    const from = current ? shown : 0;
    const to = Math.min(round.n, from + k);
    if (to <= from) return;
    setCurrent(round); setBusy(true);
    /* One roll gets the full house step. A burst of ten paces at 5/second. A
       "roll the rest" is a deliberate fast sweep the child ASKED for, capped so
       it never becomes the 21-second crawl the first version of this produced
       (109 rolls x 200ms), nor the 429-rolls-a-second smear it replaced. */
    const span = to - from;
    const dur = span === 1 ? STEP_MS
      : span <= 10 ? span * BURST_MS
      : Math.min(3000, 600 + span * 8);
    const t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(to); setBusy(false);
      if (to >= round.n) {
        setDone((d) => [...d, round]); setCurrent(null);
        if (paid(round, done.length)) playOrderComplete(); else playCrowdAww();
      } else {
        playDing();
      }
    };
    const tick = (t: number) => {
      const f = Math.min(1, (t - t0) / dur);
      setShown(from + Math.max(1, Math.round(f * (to - from))));
      if (f < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400); // rAF stops in a hidden tab
  };

  const liveRound = () => {
    if (busy) return;
    const n = 30;
    const seq = liveSequence(n, P);
    setCurrent({ n, blue: seq.filter(Boolean).length, seq, live: true });
    setShown(0);
  };

  /* ── layout ───────────────────────────────────────────────────────────────
     640x380 rather than 470x300. The board is not width-capped any more, so the
     extra design space costs nothing on screen and buys back the type: what were
     8-10px labels are now 13-15px, above the readable floor rather than under
     it, and the grid never has to shrink to make room. */
  /* 1200x720 — the CandyStage/TowerCrewGame design space (`CandyStage.tsx:115`,
     `TowerCrewGame.tsx:22`). At 640 wide the board scaled up 1.59x on a 1440
     screen and 2.17x on a 1920 one, because nothing capped it: authored 32px
     landed at 51 and then 69. Per unit of board width G7's body type was 2.34%
     against the house 1.17-1.25%. Widening the space is what fixes that, and it
     is also what buys the room for a scene. */
  const VB = { w: 1200, h: 720 };
  const GS = countingDone ? 45 : 64;               // never halves itself now
  const G = { x: countingDone ? 52 : 356, y: countingDone ? 196 : 150, s: GS };
  const gx = (i: number) => G.x + 49 + i * G.s;
  const gy = (i: number) => G.y + 49 + i * G.s;

  const R = { x: 470, y: 186, w: 690, h: 300 };
  const barW = R.w / SUMS.length;
  const barH = (v: number) => Math.min(R.h, (v / peak) * R.h);
  const lineY = R.y + R.h - barH(line);

  const dieCell = current && shown > 0
    ? cellFor(current.seq[shown - 1], shown - 1, done.length)
    : liveRound_ && !busy ? cellFor(liveRound_.seq[liveRound_.n - 1], liveRound_.n - 1, done.length - 1) : null;
  const leader = SUMS.reduce((a, b) => ((race[b] ?? 0) > (race[a] ?? 0) ? b : a), 2);
  /* Only crown a leader when there IS one. `reduce` silently hands ties to the
     lowest sum, so race 1 — a five-way tie on 4 — used to pin the crown on sum 4
     as if it had won outright. */
  const leadTied = SUMS.filter((n) => (race[n] ?? 0) === (race[leader] ?? 0)).length > 1;
  const crowned = raceUpTo >= 25 && !leadTied ? leader : null;
  const myCount = race[shownSum] ?? 0;
  const maxHeat = Math.max(1, ...Object.values(heat));
  /* the room registers how much evidence is on the table */
  const lampWarm = Math.min(1, heatTotal / 900);

  const headline = !picked
    ? "Which sum will come up most? Back one."
    : busy
      ? raceUpTo < 25 ? `${raceUpTo} rolls in, too early to call` : crowned ? `${crowned} is out in front` : "too close to call"
      : lastPaid === null
        ? `You backed ${picked}`
        : lastPaid
          ? `${shownSum} reached the line. The odds paid.`
          : `${shownSum} fell short of the line. The odds did not pay.`;

  /* Every scripted race run AND the child has pressed Confirm. Until they do,
     the result stays on screen — the splash cannot be delayed from outside
     (LevelCompleteSplash is z-[200], mounts on `mazeWinTaskId` and never
     auto-dismisses), so the only lever is not calling onSolved yet. */
  const roundOver = !!current && shown >= (current?.n ?? 0);
  const rollsLeft = current ? current.n - shown : nextSpec?.n ?? 0;
  const everythingRun = allScriptedDone && !current;

  const btn = (label: string, on: () => void, tone: "primary" | "ghost" = "primary", off = false) => (
    <button type="button" onClick={on} disabled={busy || off}
      className="rounded-2xl font-extrabold press-bounce disabled:opacity-50"
      style={tone === "primary"
        ? { background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }
        : { background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 14, border: `3px solid ${PB.line}` }}>
      {label}
    </button>
  );

  const actions = !countingDone ? (
    <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.ink, maxWidth: 440 }}>
      Found {counted.length} of {winners.length} ways to roll {target}.
    </span>
  ) : !picked ? (
    <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.blue, maxWidth: 440 }}>
      Tap a sum to back it. You counted the odds, now bet on them.
    </span>
  ) : everythingRun ? (
    <>
      {config.freeRun ? btn("🎲 Roll 30 of your own", liveRound, "ghost") : null}
      {/* the child chooses the moment, the way PizzaStage does */}
      {btn("I have seen enough ✓", () => onSolved())}
    </>
  ) : (
    <>
      <span className="font-extrabold" style={{ fontSize: 13, color: PB.sub, alignSelf: "center" }}>
        {current ? `${rollsLeft.toLocaleString()} rolls left in this race` : `next race: ${nextSpec?.n.toLocaleString()} rolls`}
      </span>
      {btn("Roll once", () => roll(1))}
      {btn("Roll 10", () => roll(10), "ghost", rollsLeft < 1)}
      {rollsLeft > 10 ? btn(`Roll the rest (${rollsLeft.toLocaleString()})`, () => roll(rollsLeft), "ghost") : null}
      {roundOver ? btn("Next race →", () => roll(1), "ghost", true) : null}
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={VB.w} h={VB.h} label="two dice and the 6 by 6 sample space">
        <style>{DICE_KEYFRAMES}</style>

        {/* ── the room this game is played in ──────────────────────────────────
         *  Four of the five G7 boards put their mechanic on a blank #f1f5f9
         *  rectangle, against 11 scenery elements on Bridge, 24 on Tower and ~42
         *  on Candy. This is a games table in a back room: panelled wall, a lamp
         *  hung over it, a wooden table, and a PALE felt — pale because every
         *  label on this board is dark ink, and a green baize would have cost the
         *  legibility the last pass just bought.
         *
         *  The lamp is bound to the DATA: its pool warms as the rolls pile up, so
         *  the room itself registers how much evidence is on the table. */}
        <defs>
          <radialGradient id="dl-lamp" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#ffe6b0" stopOpacity={0.5 + 0.35 * lampWarm} />
            <stop offset="100%" stopColor="#ffe6b0" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="dl-felt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eef3ea" />
            <stop offset="100%" stopColor="#dbe4d6" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="#2f2a35" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={i * 150} y={0} width={4} height={120} fill="#26212c" />
        ))}
        {/* the hanging lamp, swaying */}
        <g style={{ animation: "dl-sway 7.5s ease-in-out infinite", transformOrigin: "600px 0px", transformBox: "fill-box" }}>
          <line x1={600} y1={0} x2={600} y2={54} stroke="#1c1820" strokeWidth={4} />
          <path d="M552 96 L600 54 L648 96 Z" fill="#3f3847" />
          <ellipse cx={600} cy={96} rx={48} ry={9} fill="#ffe6b0" opacity={0.85} />
        </g>
        <ellipse cx={600} cy={400} rx={560} ry={330} fill="url(#dl-lamp)" />
        {/* the table */}
        <rect x={20} y={100} width={1160} height={612} rx={26} fill="#6b4423" />
        <rect x={20} y={100} width={1160} height={16} rx={8} fill="#8a5a3a" />
        <rect x={34} y={112} width={1132} height={590} rx={18} fill="url(#dl-felt)" />
        <rect x={34} y={112} width={1132} height={590} rx={18} fill="none" stroke="#c3cfbc" strokeWidth={3} />
        {/* dust in the lamplight */}
        {MOTES.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={m.r} fill="#fff6e0" opacity={0.5}
                  style={{ animation: `dl-mote ${9 + (i % 5) * 2.5}s ease-in-out ${i * 0.8}s infinite` }} />
        ))}

        {/* ── the sample space: the counting puzzle, then the record ───────── */}
        <g
          key={`g${shake}`}
          style={{ animation: shake ? "pb-shake .38s ease both" : undefined, transformBox: "fill-box", transformOrigin: "center" }}
        >
          {Array.from({ length: 6 }, (_, i) => (
            <g key={`h${i}`}>
              <Die x={gx(i) + 4} y={G.y + 41 - (G.s - 9)} size={G.s - 9} n={i + 1} tint="#eef2f7" />
              <Die x={G.x + 41 - (G.s - 9)} y={gy(i) + 4} size={G.s - 9} n={i + 1} tint="#eef2f7" />
            </g>
          ))}
          {Array.from({ length: 6 }, (_, r) =>
            Array.from({ length: 6 }, (_, c) => {
              const a = c + 1, b = r + 1, sum = a + b;
              const key = `${a}-${b}`;
              const isWin = sum === target;
              const pick = counted.includes(key);
              const lit = dieCell && dieCell.a === a && dieCell.b === b;
              const mine = countingDone && picked === sum;
              // THE heat: every roll ever recorded, per cell. This is the claim
              // the file used to make in a comment and never implement.
              const h = heat[key] ?? 0;
              const soaked = countingDone && h > 0;
              return (
                <g key={key} onClick={() => tapCell(a, b)} style={{ cursor: countingDone ? "default" : "pointer" }}>
                  <rect
                    x={gx(c)} y={gy(r)} width={G.s - 4} height={G.s - 4} rx={5}
                    fill={
                      !countingDone
                        ? pick ? PB.blue : "#ffffff"
                        : soaked
                          ? `rgba(37,99,235,${(0.1 + 0.78 * (h / maxHeat)).toFixed(3)})`
                          : mine ? "rgba(37,99,235,.13)" : "#ffffff"
                    }
                    stroke={lit ? PB.warn : mine ? "#1d4ed8" : "#dbe2ea"}
                    strokeWidth={lit ? 2.8 : mine ? 2.6 : 1.1}
                  />
                  {!countingDone ? (
                    <text x={gx(c) + (G.s - 4) / 2} y={gy(r) + (G.s - 4) / 2 + 8} textAnchor="middle"
                          fontSize={22} fontWeight={900} fill={pick ? "#ffffff" : PB.sub}>{sum}</text>
                  ) : null}
                </g>
              );
            }),
          )}
        </g>

        {/* ── phase 1: the counting puzzle ─────────────────────────────────── */}
        {!countingDone ? (
          <g>
            <text x={VB.w / 2} y={56} textAnchor="middle" fontSize={20} fontWeight={900} fill="#f8fafc">
              Tap every way two dice can make {target}.
            </text>
            <text x={172} y={330} textAnchor="middle" fontSize={15} fontWeight={800} fill={PB.sub}>every</text>
            <text x={172} y={364} textAnchor="middle" fontSize={15} fontWeight={800} fill={PB.sub}>possible</text>
            <text x={172} y={398} textAnchor="middle" fontSize={15} fontWeight={800} fill={PB.sub}>roll</text>
            <text x={172} y={462} textAnchor="middle" fontSize={44} fontWeight={900} fill={PB.ink}>36</text>
            {wrongCell ? (
              <text x={VB.w / 2} y={660} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.warn}>
                {wrongCell.a} and {wrongCell.b} makes {wrongCell.sum}, not {target}.
              </text>
            ) : counted.length === 3 ? (
              /* split across two lines: as one string at 12.5px this was 525px
                 of text in a 470px viewBox, clipped at BOTH ends at every metric */
              <g>
                <text x={VB.w / 2} y={638} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.blue}>
                  Three so far. Careful:
                </text>
                <text x={VB.w / 2} y={676} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.blue}>
                  rolling a 2 then a 5 is a different roll from a 5 then a 2.
                </text>
              </g>
            ) : null}
          </g>
        ) : null}

        {/* ── phase 2: the race ────────────────────────────────────────────── */}
        {countingDone ? (
          <g>
            <text x={R.x + R.w / 2} y={56} textAnchor="middle" fontSize={20} fontWeight={900}
                  fill={lastPaid === false ? "#fca5a5" : lastPaid ? "#86efac" : "#f8fafc"}>
              {headline}
            </text>
            <text x={G.x + 8} y={56} fontSize={15} fontWeight={900} fill="#b9b2c4" letterSpacing=".04em">
              EVERY ROLL, RECORDED
            </text>
            {/* The heat is deliberately NOT a "the seven-diagonal darkens" picture,
             *  because that would be false: all 36 cells are equally likely, and
             *  7 wins by owning SIX of them, not by owning darker ones. What the
             *  heat does show is the cells starting uneven and evening out as the
             *  rolls pile up — the law of large numbers, in the object the child
             *  counted on. */}
            <text x={G.x + 8} y={G.y + 49 + 6 * G.s + 34} fontSize={15} fontWeight={800} fill={PB.sub}>
              {heatTotal.toLocaleString()} rolls · all 36 land about equally
            </text>
            {picked ? (
              <text x={G.x + 8} y={G.y + 49 + 6 * G.s + 62} fontSize={15} fontWeight={900} fill="#2563eb">
                sum {picked} owns {WAYS[picked]} of them
              </text>
            ) : null}

            {/* the plot floor */}
            <line x1={R.x} y1={R.y + R.h} x2={R.x + R.w} y2={R.y + R.h} stroke={PB.ink} strokeWidth={4} />

            {SUMS.map((n, i) => {
              const x = R.x + i * barW;
              const v = race[n] ?? 0;
              const mine = picked === n;
              const crossed = mine && v >= line && line > 0;
              return (
                <g key={n} onClick={() => { if (countingDone && !picked && !busy) { setPicked(n); playPlaceTopping(); } }}
                   style={{ cursor: !picked && !busy ? "pointer" : "default" }}>
                  <rect x={x + 2} y={R.y} width={barW - 4} height={R.h} fill={mine ? "rgba(37,99,235,.07)" : "transparent"} />
                  <rect
                    x={x + 8} y={R.y + R.h - barH(v)} width={barW - 16} height={barH(v)} rx={4}
                    fill={mine ? "#2563eb" : "#e2e8f0"}
                    stroke={!mine && n === crowned ? PB.ink : "none"}
                    strokeWidth={2}
                    style={crossed ? { animation: "pb-flash .4s ease" } : undefined}
                  />
                  {/* the leader gets a SHAPE, not a tint — #93c5fd against #cbd5e1
                      was a 1.21:1 difference, invisible on a classroom projector */}
                  {!mine && n === crowned ? (
                    <path d={`M${x + barW / 2 - 11} ${R.y + R.h - barH(v) - 15} L${x + barW / 2} ${R.y + R.h - barH(v) - 32} L${x + barW / 2 + 11} ${R.y + R.h - barH(v) - 15} Z`} fill={PB.ink} />
                  ) : null}
                  <text x={x + barW / 2} y={R.y + R.h + 34} textAnchor="middle" fontSize={17}
                        fontWeight={900} fill={mine ? "#2563eb" : PB.sub}>{n}</text>
                  {v > 0 ? (
                    <text x={x + barW / 2} y={R.y + R.h - barH(v) - (!mine && n === crowned ? 39 : 11)} textAnchor="middle" fontSize={15}
                          fontWeight={900} fill={mine ? "#2563eb" : PB.sub} style={{ fontVariantNumeric: "tabular-nums" }}>{v}</text>
                  ) : null}
                </g>
              );
            })}

            {/* THE FINISH LINE — stationary for the whole race. The old axis
                maximum WAS the leader's count, so the leading bar never moved. */}
            {line > 0 ? (
              <g style={{ animation: "pb-rise .4s ease both" }}>
                <line x1={R.x - 11} y1={lineY} x2={R.x + R.w} y2={lineY}
                      stroke="#b45309" strokeWidth={5} strokeDasharray="17 11" strokeLinecap="round" />
                <line x1={R.x + R.w - 300} y1={R.y - 26} x2={R.x + R.w - 262} y2={R.y - 26}
                      stroke="#b45309" strokeWidth={5} strokeDasharray="11 7" strokeLinecap="round" />
                <text x={R.x + R.w} y={R.y - 19} textAnchor="end" fontSize={15} fontWeight={900} fill="#b45309">
                  the odds predict {Math.round(line)} for {shownSum}
                </text>
              </g>
            ) : null}

            {/* the dice, the chips, and how the backed sum is doing */}
            <g key={`d${dieCell ? `${dieCell.a}${dieCell.b}` : "x"}`} style={{ animation: "pb-tumble .13s cubic-bezier(.34,1.4,.64,1)", transformBox: "fill-box", transformOrigin: "center" }}>
              <Die x={44} y={512} size={86} n={dieCell ? dieCell.a : 1} />
              <Die x={146} y={512} size={86} n={dieCell ? dieCell.b : 6} />
            </g>
            <text x={137} y={634} textAnchor="middle" fontSize={17} fontWeight={900}
                  fill={dieCell && dieCell.a + dieCell.b === shownSum ? "#2563eb" : PB.sub}>
              {dieCell ? `${dieCell.a} + ${dieCell.b} = ${dieCell.a + dieCell.b}` : "two dice"}
            </text>

            <rect x={274} y={512} width={311} height={116} rx={20} fill={PB.card} stroke="#b45309" strokeWidth={4} />
            <text x={430} y={550} textAnchor="middle" fontSize={15} fontWeight={900} letterSpacing=".05em" fill="#b45309">YOU COUNTED</text>
            <text x={430} y={602} textAnchor="middle" fontSize={26} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
              {winners.length}/36 = 1 in {Math.round(1 / P)}
            </text>

            <rect x={608} y={512} width={281} height={116} rx={20} fill={PB.card} stroke={raceUpTo ? "#2563eb" : PB.line} strokeWidth={4} />
            <text x={748} y={550} textAnchor="middle" fontSize={15} fontWeight={900} letterSpacing=".05em" fill={PB.sub}>
              SUM {picked ?? "?"} THIS RACE
            </text>
            <text x={748} y={602} textAnchor="middle" fontSize={26} fontWeight={900} fill={raceUpTo ? "#2563eb" : PB.line} style={{ fontVariantNumeric: "tabular-nums" }}>
              {raceUpTo ? `${myCount} of ${raceUpTo.toLocaleString()}` : "not raced yet"}
            </text>

            <rect x={911} y={512} width={248} height={116} rx={20} fill={PB.card}
                  stroke={lastPaid === false ? PB.bad : lastPaid ? PB.good : PB.line} strokeWidth={4} />
            <text x={1035} y={550} textAnchor="middle" fontSize={15} fontWeight={900} letterSpacing=".05em" fill={PB.sub}>CHIPS</text>
            <g key={`c${chips}`} style={{ animation: "pb-cross .45s ease", transformBox: "fill-box", transformOrigin: "center" }}>
              <text x={1035} y={604} textAnchor="middle" fontSize={30} fontWeight={900}
                    fill={lastPaid === false ? PB.bad : lastPaid ? PB.good : PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
                {chips}
              </text>
            </g>

            {/* every race so far — last six, so the rail cannot walk off the canvas */}
            {done.slice(-6).map((r, i) => {
              const absolute = done.length - Math.min(6, done.length) + i;
              const w = 116, gap = 13, x = 44 + i * (w + gap);
              const ok = paid(r, absolute);
              return (
                <g key={absolute} style={{ animation: "pb-pop .3s cubic-bezier(.34,1.56,.64,1) both", transformBox: "fill-box", transformOrigin: "center" }}>
                  <rect x={x} y={646} width={w} height={56} rx={13} fill={PB.card} stroke={ok ? PB.good : PB.bad} strokeWidth={4} />
                  <text x={x + w / 2} y={682} textAnchor="middle" fontSize={17} fontWeight={900}
                        fill={ok ? PB.good : PB.bad} style={{ fontVariantNumeric: "tabular-nums" }}>
                    {ok ? "+" : "−"}{STAKE} · {r.n}
                  </text>
                </g>
              );
            })}
          </g>
        ) : null}
      </BoardFrame>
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

/** Ambient life for the midway. G7 shipped SEVEN keyframes and every one was a
 *  one-shot reaction — nothing on any board drifted, idled, spun or twinkled,
 *  against 4-6 always-on loops in every other world (Tower even turns its
 *  cement-mixer wheels, `TowerCrewGame.tsx:615`). A still board reads as a
 *  diagram however well it is drawn. */
const BOOTH_KEYFRAMES = `
@keyframes bo-twinkle { 0%,100% { opacity:.35 } 50% { opacity:1 } }
@keyframes bo-sway    { 0%,100% { transform:rotate(-.5deg) } 50% { transform:rotate(.5deg) } }
@keyframes bo-ferris  { from { transform:rotate(0deg) } to { transform:rotate(360deg) } }
@keyframes bo-bob     { 0%,100% { transform:translateY(0) } 50% { transform:translateY(-5px) } }
`;

/** A fixed starfield — seeded by hand so it never reshuffles between renders. */
const STARS = [
  { x: 60, y: 40, r: 2 }, { x: 210, y: 26, r: 1.6 }, { x: 350, y: 62, r: 2.2 },
  { x: 500, y: 30, r: 1.7 }, { x: 640, y: 70, r: 2 }, { x: 780, y: 36, r: 1.5 },
  { x: 910, y: 64, r: 2.1 }, { x: 1050, y: 28, r: 1.8 }, { x: 1160, y: 74, r: 2 },
  { x: 420, y: 108, r: 1.5 }, { x: 700, y: 120, r: 1.7 }, { x: 990, y: 130, r: 1.6 },
];

function DesignerScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const price = config.price ?? 1;
  const prize = config.prize ?? 5;
  const plays = config.plays ?? 1000;
  const max = config.sliderMax ?? 0.5;

  const [win, setWin] = useState(0.2);
  const winRef = useRef(0.2);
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
  const WC = { x: 420, y: 390, r: 126 };
  const setFromPointer = (e: React.PointerEvent) => {
    if (busy || done) return;
    const svg = wheelRef.current; if (!svg) return;
    const r = svg.getBoundingClientRect();
    // pointer -> viewBox coords (the svg scales, so map through its own box)
    const vx = ((e.clientX - r.left) / r.width) * 1200;
    const vy = ((e.clientY - r.top) / r.height) * 720;
    const ang = (Math.atan2(vy - WC.y, vx - WC.x) * 180) / Math.PI + 90;
    const norm = ((ang % 360) + 360) % 360;
    /* `Math.min(max, norm/360)` looks harmless and is not. With max = 0.5 every
       angle past 6 o'clock — HALF the wheel — clamped to 0.50, the one setting
       that bankrupts the booth; and 359 deg against 1 deg put 0.50 and 0.02
       either side of a seam sitting directly under the pointer triangle the
       child aims at. Only the arc the slice can actually occupy is live: a
       little grace past the top end, a little before the bottom, and the rest of
       the wheel simply does not answer. There is no slice value down there, so
       inventing one by clamping was the bug. */
    const maxDeg = max * 360;
    let cand: number;
    if (norm <= maxDeg) cand = Math.max(0.02, norm / 360);
    else if (norm <= maxDeg + 30) cand = max;          // overshot the top end
    else if (norm >= 336) cand = 0.02;                 // dragged below the start
    else return;                                       // outside the arc entirely
    winRef.current = cand;
    setWin(cand);
  };

  const run = () => {
    if (busy) return;
    setDone(false); setBusy(true); setPlayed(0); setWins(0);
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
  /* The tin used to start at 0.5 — visibly half full beside a label reading $0,
     two encodings of the same number disagreeing on screen. Empty means empty. */
  const tinFill = Math.max(0, Math.min(1, takings / (plays * price * 0.3)));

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
      <div className="flex-1 min-h-0 w-full flex items-center justify-center">
      <svg
        ref={wheelRef}
        viewBox="0 0 1200 720"
        width="100%"
        height="100%"
        preserveAspectRatio="xMidYMid meet"
        style={{ display: "block", touchAction: "none" }}
        role="img"
        aria-label="your carnival booth on the midway"
      >
        <style>{BOOTH_KEYFRAMES}</style>
        <defs>
          <linearGradient id="bo-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2b2a5e" />
            <stop offset="55%" stopColor="#7b4a72" />
            <stop offset="100%" stopColor="#e2825c" />
          </linearGradient>
          <linearGradient id="bo-ground" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#4a3b52" />
            <stop offset="100%" stopColor="#2e2536" />
          </linearGradient>
          <radialGradient id="bo-glow" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* ── 1 · dusk sky ─────────────────────────────────────────────────── */}
        <rect x={0} y={0} width={1200} height={230} fill="url(#bo-sky)" />
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#fff6e0"
                  style={{ animation: `bo-twinkle ${2.4 + (i % 5) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
        ))}

        {/* ── 2 · the midway behind: a ferris wheel that actually turns ───── */}
        <g opacity={0.5}>
          <g style={{ animation: "bo-ferris 34s linear infinite", transformOrigin: "150px 110px", transformBox: "fill-box" }}>
            <circle cx={150} cy={110} r={68} fill="none" stroke="#f0c8a0" strokeWidth={3} />
            {Array.from({ length: 10 }, (_, i) => (
              <line key={i} x1={150} y1={110}
                    x2={150 + 68 * Math.cos((i * 36 * Math.PI) / 180)}
                    y2={110 + 68 * Math.sin((i * 36 * Math.PI) / 180)}
                    stroke="#f0c8a0" strokeWidth={2} />
            ))}
          </g>
          <path d="M150 178 L120 232 M150 178 L180 232" stroke="#f0c8a0" strokeWidth={4} />
          {/* a couple of distant tents */}
          <path d="M900 232 L960 118 L1020 232 Z" fill="#f0c8a0" />
          <path d="M1020 232 L1074 136 L1128 232 Z" fill="#e2b489" />
        </g>

        {/* ── 3 · the ground the midway stands on ──────────────────────────── */}
        <rect x={0} y={230} width={1200} height={490} fill="url(#bo-ground)" />
        <rect x={0} y={610} width={1200} height={110} fill="#241d2b" opacity={0.55} />

        {/* ── 4 · the booth: canopy, posts, back wall ──────────────────────── */}
        <rect x={40} y={212} width={1120} height={328} fill="#3a2f45" />
        <rect x={40} y={212} width={1120} height={328} fill="#000" opacity={0.18} />
        <g>
          {Array.from({ length: 12 }, (_, i) => (
            <rect key={i} x={20 + i * 96.7} y={150} width={96.7} height={62} fill={i % 2 ? "#e2574c" : "#f6f1e4"} />
          ))}
          <path d={`M20 212 ${Array.from({ length: 12 }, () => "q 48.3 32 96.7 0").join(" ")}`} fill="#e2574c" opacity={0.92} />
          <rect x={20} y={140} width={1160} height={18} rx={9} fill="#8a5a3a" />
        </g>
        {/* posts */}
        <rect x={40} y={212} width={16} height={328} fill="#8a5a3a" />
        <rect x={1144} y={212} width={16} height={328} fill="#8a5a3a" />

        {/* ── 5 · string lights, hung and swaying ──────────────────────────── */}
        <g style={{ animation: "bo-sway 6.5s ease-in-out infinite", transformOrigin: "600px 76px", transformBox: "fill-box" }}>
          <path d="M20 70 Q600 104 1180 70" stroke="#8a5a3a" strokeWidth={3} fill="none" />
          {Array.from({ length: 16 }, (_, i) => {
            const t = (i + 0.5) / 16, u = 1 - t;
            const bx = u * u * 20 + 2 * u * t * 600 + t * t * 1180;
            const by = u * u * 70 + 2 * u * t * 104 + t * t * 70;
            const c = ["#ffd166", "#fca5a5", "#a7f3d0"][i % 3];
            return (
              <g key={i}>
                <line x1={bx} y1={by} x2={bx} y2={by + 9} stroke="#8a5a3a" strokeWidth={2} />
                <circle cx={bx} cy={by + 18} r={9} fill="url(#bo-glow)" />
                <circle cx={bx} cy={by + 18} r={5} fill={c}
                        style={{ animation: `bo-twinkle ${2.8 + (i % 4) * 0.6}s ease-in-out ${i * 0.22}s infinite` }} />
              </g>
            );
          })}
        </g>

        {/* ── 6 · prize shelf ──────────────────────────────────────────────── */}
        <rect x={70} y={250} width={190} height={250} rx={10} fill="#c99b6a" />
        <rect x={80} y={260} width={170} height={230} rx={8} fill="#e8cba4" />
        {[0, 1, 2].map((row) => (
          <g key={row}>
            <rect x={80} y={332 + row * 76} width={170} height={9} fill="#c99b6a" />
            {[0, 1].map((c) => {
              const px = 122 + c * 86, py = 306 + row * 76;
              const col = BOOTH_PRIZES[(row * 2 + c) % BOOTH_PRIZES.length];
              return (
                <g key={c} style={{ animation: `bo-bob ${3.2 + ((row + c) % 3) * 0.5}s ease-in-out ${(row + c) * 0.4}s infinite`, transformBox: "fill-box", transformOrigin: "center" }}>
                  <circle cx={px} cy={py} r={19} fill={col} />
                  <circle cx={px - 13} cy={py - 15} r={8} fill={col} />
                  <circle cx={px + 13} cy={py - 15} r={8} fill={col} />
                  <circle cx={px - 6} cy={py + 2} r={2.6} fill="#3a2f45" />
                  <circle cx={px + 6} cy={py + 2} r={2.6} fill="#3a2f45" />
                </g>
              );
            })}
          </g>
        ))}

        {/* ── 7 · THE WHEEL — the control ──────────────────────────────────── */}
        <g>
          <circle cx={WC.x} cy={WC.y} r={WC.r + 18} fill="#8a5a3a" />
          <circle cx={WC.x} cy={WC.y} r={WC.r + 8} fill="#f6f1e4" />
          <path d={arc(0, sweep)} fill={PB.blue} />
          <path d={arc(sweep, 360)} fill="#e9edf3" />
          {Array.from({ length: 12 }, (_, i) => (
            <line key={i} x1={WC.x} y1={WC.y}
                  x2={WC.x + WC.r * Math.cos(rad(i * 30))} y2={WC.y + WC.r * Math.sin(rad(i * 30))}
                  stroke="#ffffff" strokeWidth={3} opacity={0.55} />
          ))}
          <circle cx={WC.x} cy={WC.y} r={WC.r} fill="none" stroke={PB.ink} strokeWidth={6} />
          {/* THE control surface. These handlers used to live on the root <svg>,
           *  which made the entire booth a radial slider: tapping the prize
           *  shelf, the sign or the takings readout re-sized the winning wedge.
           *  It is a ring on the wheel now, and nothing else is draggable. */}
          <circle
            cx={WC.x} cy={WC.y} r={WC.r + 28}
            fill="transparent"
            style={{ cursor: busy ? "default" : "grab", pointerEvents: busy ? "none" : "auto" }}
            onPointerDown={(e) => { (e.currentTarget as unknown as HTMLElement).setPointerCapture?.(e.pointerId); setFromPointer(e); }}
            onPointerMove={(e) => { if (e.buttons) setFromPointer(e); }}
          />
          <g style={{ pointerEvents: "none" }}>
            <line x1={WC.x} y1={WC.y} x2={WC.x + WC.r * Math.cos(handleAng)} y2={WC.y + WC.r * Math.sin(handleAng)} stroke={PB.ink} strokeWidth={7} />
            <circle cx={WC.x + WC.r * Math.cos(handleAng)} cy={WC.y + WC.r * Math.sin(handleAng)} r={26} fill="#ffffff" stroke={PB.blue} strokeWidth={9} />
          </g>
          <circle cx={WC.x} cy={WC.y} r={22} fill={PB.ink} />
          <path d={`M${WC.x} ${WC.y - WC.r - 30} l-16 30 l32 0 z`} fill={PB.ink} />
        </g>

        {/* ── 8 · the sign: the model, written where a booth writes it ─────── */}
        <g>
          <rect x={676} y={268} width={396} height={184} rx={16} fill="#2f4f4a" stroke="#8a5a3a" strokeWidth={11} />
          <text x={874} y={312} textAnchor="middle" fontSize={20} fontWeight={900} fill="#f6f1e4" letterSpacing="0.06em">SPIN TO WIN</text>
          <text x={874} y={378} textAnchor="middle" fontSize={46} fontWeight={900} fill="#ffd166" style={{ fontVariantNumeric: "tabular-nums" }}>
            {Math.round(win * 100)}%
          </text>
          <text x={874} y={412} textAnchor="middle" fontSize={15} fontWeight={800} fill="#cfe3df">{frac} · {win.toFixed(2)}</text>
          <text x={874} y={440} textAnchor="middle" fontSize={15} fontWeight={800} fill="#cfe3df">${price} a spin · ${prize} a prize</text>
        </g>

        {/* ── 9 · the cash tin, filling as the day runs ────────────────────── */}
        <g>
          <rect x={912} y={462} width={186} height={78} rx={9} fill="#8f9aa8" stroke={PB.ink} strokeWidth={4} />
          <rect x={922} y={472 + (60 - 60 * tinFill)} width={166} height={60 * tinFill} fill={takings < 0 ? "#fca5a5" : "#ffd166"} />
          <rect x={912} y={462} width={186} height={24} rx={9} fill="#6b7684" />
          <text x={1005} y={524} textAnchor="middle" fontSize={20} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
            {takings < 0 ? "-" : ""}${Math.abs(takings).toLocaleString()}
          </text>
        </g>

        {/* ── 10 · the counter ─────────────────────────────────────────────── */}
        <rect x={20} y={540} width={1160} height={18} rx={6} fill="#a9713f" />
        <rect x={20} y={558} width={1160} height={52} fill="#c08a52" />
        {Array.from({ length: 15 }, (_, i) => (
          <line key={i} x1={40 + i * 78} y1={558} x2={40 + i * 78} y2={610} stroke="#a9713f" strokeWidth={2.5} />
        ))}

        {/* ── 11 · the readouts, ON the counter face ───────────────────────── */}
        {played === 0 ? (
          <g>
            <rect x={44} y={562} width={520} height={40} rx={12} fill="#ffffff" stroke={PB.blue} strokeWidth={4} />
            <text x={304} y={589} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.blue}>drag the handle to size your slice</text>
          </g>
        ) : (
          <g>
            <rect x={44} y={562} width={520} height={40} rx={12} fill="#ffffff" stroke={PB.line} strokeWidth={4} />
            <text x={304} y={589} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.ink} style={{ fontVariantNumeric: "tabular-nums" }}>
              {played.toLocaleString()} plays · {wins.toLocaleString()} wins
            </text>
          </g>
        )}
        <g>
          <rect x={620} y={562} width={536} height={40} rx={12} fill="#fff7ed" stroke={PB.warn} strokeWidth={4} />
          <text x={888} y={589} textAnchor="middle" fontSize={15} fontWeight={900} fill={PB.warn} style={{ fontVariantNumeric: "tabular-nums" }}>
            model: {expWins} wins · {expProfit < 0 ? "-" : "+"}${Math.abs(expProfit).toLocaleString()}
          </text>
        </g>

        {/* ── 12 · the queue — the scene element bound to the DATA ──────────
         *  The crowd answers to the OFFER as well as the progress, so a stingy
         *  slice visibly empties the midway. That is the counter-pressure that
         *  makes "shrink the slice" a real trade instead of a free win, and it
         *  is the background doing a job no lesson 1-6 background does. */}
        {Array.from({ length: 10 }, (_, i) => {
          const draw = Math.max(0.15, Math.min(1, 0.25 + 1.6 * win));
          const shown = played > 0 ? Math.round(10 * draw * (played / plays)) : 0;
          if (i >= shown) return null;
          const x = 96 + i * 108;
          const body = ["#5b8dd9", "#5fae86", "#d97e6a", "#8a7ad9"][i % 4];
          const skin = ["#f6d0b0", "#d8a37a", "#b97c4f", "#f0c8a0"][i % 4];
          return (
            <g key={i} style={{ animation: `bo-bob ${2.6 + (i % 4) * 0.45}s ease-in-out ${i * 0.3}s infinite`, transformBox: "fill-box", transformOrigin: "center bottom" }}>
              <ellipse cx={x} cy={716} rx={26} ry={6} fill="#000" opacity={0.28} />
              <path d={`M${x - 27} 716 q0 -46 27 -46 q27 0 27 46 z`} fill={body} />
              <circle cx={x} cy={654} r={21} fill={skin} />
            </g>
          );
        })}
      </svg>
      </div>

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
  /* checkpoints for the trail — spaced so the early wild swings are all visible */
  const CHECKS = [5, 10, 25, 50, 100, 250].filter((c) => c < trials);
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
      scene={<SealedBoxScenery />}
      orderText={config.orderText}
      actions={
        done ? (
          <span className="font-extrabold text-center" style={{ fontSize: 13.5, color: PB.ink, maxWidth: 420 }}>
            {blue} blue out of {trials}. The box never opens. What do you think is inside?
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
          NOT get to see, and showing a dial here would give away the answer.
          The ? was #f8fafc on #94a3b8 — 2.43:1, the least legible mark on the
          board it is the subject of. */}
      <svg width={116} height={98} viewBox="0 0 120 100" role="img" aria-label="a sealed box" className="shrink-0">
        <rect x={16} y={30} width={88} height={58} rx={6} fill="#64748b" />
        <rect x={16} y={30} width={88} height={14} rx={5} fill="#475569" />
        <path d="M16 44 h88" stroke="#334155" strokeWidth={2} />
        <rect x={52} y={26} width={16} height={22} rx={3} fill="#1e293b" />
        <text x={60} y={73} textAnchor="middle" fontSize={28} fontWeight={900} fill="#ffffff">?</text>
      </svg>
      <div className="flex items-center gap-2 shrink-0">
        <TallyCard label="Blue" n={hits} tone={PB.blue} />
        <div className="flex flex-col items-center rounded-2xl px-4 py-2" style={{ background: PB.card, border: `3px solid ${PB.line}`, minWidth: 96 }}>
          <span style={{ fontSize: 11.5, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>Of</span>
          <span style={{ fontSize: 30, fontWeight: 900, color: PB.ink, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
        </div>
      </div>
      {/* The one board in the lesson that is ABOUT inference used to show no data
       *  at all — a static box, two numbers and a percentage. The child was asked
       *  to name the hidden setting with nothing to read it off.
       *
       *  So the estimate lands on the SAME 0-to-1 line they were taught in step 3
       *  and dragged a marker along in step 4, and the earlier estimates stay as
       *  a fading trail. The swing is enormous at 10 spins and almost nothing by
       *  500 — which is the answer to "would you guess after only 5 spins?"
       *  happening in front of them instead of being asserted at them. */}
      <div className="w-full shrink-0" style={{ maxWidth: 470 }}>
        <ProbLine
          value={shown ? hits / shown : undefined}
          state={done ? "correct" : shown ? "set" : "empty"}
          valueLabel={shown ? pct(hits, shown) : undefined}
          trail={CHECKS.filter((c) => c <= shown).map((c) => seq.slice(0, c).filter(Boolean).length / c)}
        />
      </div>
      <div className="font-extrabold text-center shrink-0" style={{ fontSize: 13, color: PB.sub, maxWidth: 430 }}>
        {shown === 0
          ? "The box never opens. All you will get is the spins."
          : done
            ? `Every earlier guess is still on the line. At 10 spins it was ${pct(seq.slice(0, 10).filter(Boolean).length, 10)}.`
            : "watch the estimate stop swinging"}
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
      scene={<TwoCompaniesScenery />}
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
                  // It used to be #f8fafc on a #ffffff card -- a 1.03:1 step, i.e.
                  // nothing. The emphasis this comment describes was never on
                  // screen; it needs a tint you can actually see plus a rule.
                  const last = i === c.rows.length - 1;
                  return (
                    <tr key={i} style={{ background: out && last ? "#e8eef7" : undefined, boxShadow: out && last ? `inset 3px 0 0 ${PB.ink}` : undefined }}>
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
          <span style={{ fontSize: 11, fontWeight: 800, color: PB.sub }}>Not zero, and not a hundred.</span>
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
          <CapDropScene key={resetKey} config={config} onSolved={solve} />        ) : config.scene === "diceLab" ? (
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
