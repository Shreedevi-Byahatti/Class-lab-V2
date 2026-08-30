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
import { forwardRef, useCallback, useEffect, useImperativeHandle, useMemo, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";
import { playDing, playOrderComplete, playPlaceTopping, playCrowdAww, preloadPuzzleSfx } from "@/lib/sfx";
import { ProbLine } from "@/components/concepts/ProbabilityDiagrams";
import { CAP_DROPS, PB, pct, runningPct, scriptedSequence, coldOpening, liveSequence, wilson95, thin, spinAngle, hashSeed, seeded } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "capDrop" | "diceLab" | "designer" | "sealedBox" | "twoCompanies" | "inspector" | "race" | "buildSpinner";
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
  /** inspector: the cabinets the child tests. `truth` is hidden from them, and
   *  is what the verdict is scored against. `coldOpen` makes an HONEST cabinet
   *  read far below its claim early, which is the trap the lesson turns on. */
  cases?: {
    name: string;
    claim: number;
    truth: number;
    trials: number;
    lesson: string;
    coldOpen?: { window: number; hits: number };
  }[];
  /** race: steps to the summit. */
  toWin?: number;
  /** buildSpinner: how many equal sectors, and the fraction to hit. */
  segments?: number;
  targetFraction?: [number, number];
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
        /* Was role="img", which makes EVERY descendant presentational — so the 36
         * interactive sum cells inside were hidden from assistive tech on top of
         * being unfocusable. A board with controls in it is a group, not a
         * picture. */
        role="group"
        aria-label={label}
      >
        {children}
      </svg>
    </div>
  );
}

/** A fixed design space scaled uniformly to fit, exactly as BridgeGame's
 *  `GorgeFrame` does (`BridgeGame.tsx:118-132`) and CandyStage/TowerCrewGame
 *  before it. The three HTML boards had no scaling at all: their type was
 *  absolute CSS px, so it rendered at the SAME size on every screen, which meant
 *  9.5px table headers on an iPad and content filling 12-21% of the board while
 *  the two SVG boards filled 92-93%. Authoring inside a fixed box and scaling the
 *  box is the only pattern in this repo that solves both at once. */
function SceneFrame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.5);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min((el.clientWidth || 1) / w, (el.clientHeight || 1) / h));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [w, h]);
  return (
    <div ref={wrapRef} className="w-full h-full relative flex items-center justify-center overflow-hidden">
      <div
        className="flex flex-col items-center justify-center gap-4"
        style={{ position: "relative", flex: "0 0 auto", width: w, height: h, transform: `scale(${scale})`, transformOrigin: "center center" }}
      >
        {children}
      </div>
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
function SceneShell({ orderText, actions, scene, design, children }: { orderText?: string; actions?: React.ReactNode; scene?: React.ReactNode; design?: [number, number]; children: React.ReactNode }) {
  if (design) {
    /* Scene boards: the content lives IN the scene at a fixed design size. No
     * slab. The previous version floated an rgba(248,250,252,.92) panel capped at
     * 760px on top of the backdrop, so roughly 8% of the scene showed around the
     * thing sitting on it, and every one of these boards read as a wireframe with
     * wallpaper behind it. Nothing in Bridge, Candy or Tower has an equivalent:
     * there, readouts attach to the object they describe. */
    return (
      <div className="w-full h-full flex flex-col" style={{ background: PB.board }}>
        <OrderStrip text={orderText} />
        <div className="flex-1 min-h-0 w-full relative overflow-hidden">
          {scene ? <div aria-hidden className="absolute inset-0" style={{ pointerEvents: "none" }}>{scene}</div> : null}
          <div className="absolute inset-0 z-10">
            <SceneFrame w={design[0]} h={design[1]}>{children}</SceneFrame>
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
  return (
    <div className="w-full h-full flex flex-col" style={{ background: PB.board }}>
      <OrderStrip text={orderText} />
      <div className="flex-1 min-h-0 w-full relative flex flex-col items-center justify-center gap-2.5 px-4 py-3 overflow-y-auto thin-scroll">
        {scene ? <div aria-hidden className="absolute inset-0" style={{ pointerEvents: "none" }}>{scene}</div> : null}
        {/* Without `flex-1 min-h-0` here the height chain breaks: BoardFrame's own
         *  flex-1 resolves against an auto-height parent, its svg falls back to
         *  the viewBox's intrinsic aspect at 100% width, and a 1200x720 board in
         *  a 1460px-wide slot renders 876px tall inside ~770px — overflowing and
         *  cutting off the bottom. Adding this wrapper for the scene backdrops is
         *  what broke it. */}
        <div
          className={`relative z-10 flex flex-col items-center justify-center gap-2.5${scene ? "" : " flex-1 min-h-0 w-full"}`}
          style={
            scene
              ? { background: "rgba(248,250,252,.92)", borderRadius: 22, padding: "16px 22px",
                  boxShadow: "0 10px 34px rgba(15,23,42,.34)", maxWidth: "min(100%, 760px)" }
              : undefined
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
    <div className="flex flex-col items-center rounded-2xl px-6 py-3" style={{ background: PB.card, border: `4px solid ${tone}`, minWidth: 196, boxShadow: "0 6px 18px rgba(15,23,42,.18)" }}>
      <span style={{ fontSize: 19, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>{label}</span>
      <span style={{ fontSize: 54, fontWeight: 900, color: tone, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{n}</span>
    </div>
  );
}

function CapDropScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const total = Math.min(config.drops ?? 10, CAP_DROPS.length);
  const [done, setDone] = useState(0);
  const [falling, setFalling] = useState(false);
  const [showBig, setShowBig] = useState(false);
  const timer = useRef<number | null>(null);
  const reveal = useRef<number | null>(null);
  useEffect(() => () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (reveal.current) window.clearTimeout(reveal.current);   // the 700ms 40-drop reveal
  }, []);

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
      /* The reveal timer used to be scheduled from INSIDE this setDone updater.
       * StrictMode double-invokes updaters, so two timers were created and
       * `timer.current` kept only the second — the first escaped the unmount
       * cleanup. Same defect class as the race loop and the sector panel. The
       * next value is computed here, in the handler, and the updater is pure. */
      const next = done + 1;
      setDone(next);
      if (next >= total) {
        // The 40-drop set lands a beat after the child's own ten, so their
        // small sample is corroborated rather than overruled.
        reveal.current = window.setTimeout(() => setShowBig(true), 700);
      }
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
    <>
      {/* This used to read "…that is 40%. Two outcomes, and not a 50-50 split."
        * CAP_DROPS always gives 4 up in 10, and 4 in 10 is entirely ordinary for
        * a fair 50-50 process (two-sided p = 0.75). So the board asserted, from
        * ten trials, exactly the conclusion this lesson spends the next three
        * steps teaching a child NOT to draw. The ten drops raise the question;
        * the forty-drop card answers it. */}
      <span className="font-extrabold" style={{ fontSize: 14, color: PB.ink }}>
        {up} up out of {total}. Ten drops is not enough to be sure. Look at forty.
      </span>
      {/* The child ends the step, not a timer. capDrop used to call onSolved()
       *  from inside a 700ms setTimeout, so the level-up splash landed 1.1s after
       *  the last drop with no input — the reported complaint, and it reproduced
       *  on four of the five boards. Only diceLab waited for a press. */}
      <button type="button" onClick={() => onSolved()}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        I have seen enough ✓
      </button>
    </>
  );

  return (
    <SceneShell scene={<CapDropScenery />} design={[900, 560]} orderText={config.orderText} actions={actions}>
        <style>{`@keyframes cap-fall { 0% { transform: translateY(-60px) rotate(0deg); opacity:.35 } 70% { transform: translateY(6px) rotate(190deg) } 100% { transform: none } }`}</style>
        <div style={{ animation: falling ? "cap-fall .42s cubic-bezier(.34,1.4,.64,1) both" : undefined }}>
          <Cap up={done > 0 && !falling ? current : false} size={showBig ? 118 : 208} />
        </div>
        <div className="flex items-center gap-3">
          <TallyCard label="Open side UP" n={up} tone={PB.blue} />
          <TallyCard label="Open side DOWN" n={done - up} tone={PB.sub} />
        </div>
        <div className="flex items-center gap-2.5 flex-wrap justify-center" style={{ maxWidth: 620, display: showBig ? "none" : undefined }}>
          {Array.from({ length: total }, (_, i) => (
            <span
              key={i}
              aria-hidden
              style={{
                width: 28, height: 28, borderRadius: 999,
                background: i < done ? (CAP_DROPS[i] ? PB.blue : PB.line) : "transparent",
                border: i < done ? `3px solid ${PB.card}` : `3px dashed ${PB.line}`,
                boxShadow: i < done ? "0 2px 6px rgba(15,23,42,.25)" : undefined,
                display: "inline-block",
              }}
            />
          ))}
        </div>
        {finished ? (
          <div className="flex flex-col items-center gap-2 shrink-0">
            {showBig && config.revealSet ? (
              <div className="rounded-2xl px-9 py-6 flex flex-col items-center gap-1.5" style={{ background: PB.card, border: `4px solid ${PB.warn}`, boxShadow: "0 8px 24px rgba(15,23,42,.22)" }}>
                <span style={{ fontSize: 19, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.warn }}>
                  And here are {config.revealSet.trials} drops
                </span>
                <span style={{ fontSize: 46, fontWeight: 900, color: PB.ink, fontVariantNumeric: "tabular-nums" }}>
                  {config.revealSet.up} up · {config.revealSet.trials - config.revealSet.up} down
                </span>
                <span style={{ fontSize: 26, fontWeight: 800, color: PB.warn }}>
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

/* ── scene: diceLab — ONE idea, and only one ─────────────────────────────────
 *
 *  Every previous version of this board carried twelve mechanics at once: count
 *  the ways, back a sum, race, chips, a finish line, a leader crown, a heat grid,
 *  a race rail and three stat cards. Each round of review I added something
 *  instead of making one thing clear, and the result taught nothing — a reviewer
 *  backed sum 2, which set the "finish line" to 0.8 of a roll and made the race,
 *  the chips and the payoff simultaneously meaningless.
 *
 *  What steps 7-8 actually teach is one sentence: SMALL SAMPLES VARY, BIG SAMPLES
 *  SETTLE. So the board is now exactly that and nothing else — roll two dice,
 *  watch a bar grow for each sum, and watch the jagged shape settle into the
 *  outline of the true one. No stake, no score, no winner.
 *
 *  Phase 1 keeps the counting puzzle (tap the six ways to make 7) because the
 *  lesson's own beats refer to it and because tapping six cells is unambiguous.
 *  Phase 2 is the simulation. Nothing carries over except the number 6/36. */

const DICE_KEYFRAMES = `
@keyframes pb-shake { 0%,100% { transform:translateX(0) } 20% { transform:translateX(-7px) } 60% { transform:translateX(7px) } }
@keyframes pb-tumble{ 0%{transform:rotate(-15deg) scale(.84)} 100%{transform:none} }
@keyframes pb-rise  { from{opacity:0;transform:translateY(9px)} to{opacity:1;transform:none} }
@keyframes dl-sway  { 0%,100%{ transform:rotate(-.7deg) } 50%{ transform:rotate(.7deg) } }
@keyframes dl-mote  { 0%,100%{ transform:translate(0,0); opacity:.18 } 50%{ transform:translate(14px,-22px); opacity:.6 } }
`;

const MOTES = [
  { x: 210, y: 250, r: 3 }, { x: 380, y: 180, r: 2.2 }, { x: 520, y: 300, r: 2.6 },
  { x: 700, y: 210, r: 3.1 }, { x: 860, y: 320, r: 2.4 }, { x: 1010, y: 240, r: 2.8 },
];

function DiceLabScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const target = config.target ?? 7;
  const spec = config.rounds ?? [];
  const seed = hashSeed(`dice:${target}:${spec.map((r) => `${r.n}x${r.blue}`).join(",")}`);
  const scripted = spec.map((r, i) => ({ n: r.n, blue: r.blue, seq: scriptedSequence(r.n, r.blue, seed + i * 7919) }));
  const startAt = Math.min(config.startAt ?? 0, scripted.length);

  const SUMS = Array.from({ length: 11 }, (_, i) => i + 2);
  const WAYS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

  const winners: Cell[] = [];
  for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b === target) winners.push({ a, b });

  /* ── phase 1: count the ways ─────────────────────────────────────────────── */
  const [counted, setCounted] = useState<string[]>(startAt > 0 ? winners.map((w) => `${w.a}-${w.b}`) : []);
  const [wrongCell, setWrongCell] = useState<{ a: number; b: number; sum: number } | null>(null);
  const [shake, setShake] = useState(0);
  const countingDone = counted.length === winners.length;

  const tapCell = (a: number, b: number) => {
    if (countingDone) return;
    if (a + b !== target) { setWrongCell({ a, b, sum: a + b }); setShake((s) => s + 1); playCrowdAww(); return; }
    setWrongCell(null);
    setCounted((prev) => { if (prev.includes(`${a}-${b}`)) return prev; playDing(); return [...prev, `${a}-${b}`]; });
  };

  /* ── phase 2: the simulation ─────────────────────────────────────────────── */
  const [done, setDone] = useState<Round[]>(() => scripted.slice(0, startAt));
  const [current, setCurrent] = useState<Round | null>(null);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const nextIdx = done.length;
  const nextSpec = nextIdx < scripted.length ? scripted[nextIdx] : null;

  /** Which pair each roll landed on. Seeded on the trial AND the round so the
   *  runs draw different pictures. */
  const cellFor = (hit: boolean, i: number, round: number): Cell => {
    const rnd = seeded((0x85ebca6b ^ (i * 2246822519) ^ (round * 0x9e3779b1)) >>> 0)();
    if (hit) return winners[Math.floor(rnd * winners.length)];
    const others: Cell[] = [];
    for (let a = 1; a <= 6; a++) for (let b = 1; b <= 6; b++) if (a + b !== target) others.push({ a, b });
    return others[Math.floor(rnd * others.length)];
  };

  /* the bars: THIS run only, because the lesson's question is what one run of 30
     looks like against what one run of 1,200 looks like */
  const runRound = current ?? done[done.length - 1] ?? null;
  const runIdx = current ? done.length : done.length - 1;
  const upTo = current ? shown : runRound?.n ?? 0;
  const bars: Record<number, number> = {};
  SUMS.forEach((n) => { bars[n] = 0; });
  if (runRound) for (let i = 0; i < upTo; i++) { const c = cellFor(runRound.seq[i], i, runIdx); bars[c.a + c.b]++; }

  const dieCell = runRound && upTo > 0 ? cellFor(runRound.seq[upTo - 1], upTo - 1, runIdx) : null;
  const sevens = bars[target] ?? 0;
  const expected = (upTo * WAYS[target]) / 36;

  const STEP_MS = 600, BURST_MS = 200;
  const roll = (k: number) => {
    if (busy) return;
    const round = current ?? nextSpec;
    if (!round) return;
    const from = current ? shown : 0;
    const to = Math.min(round.n, from + k);
    if (to <= from) return;
    setCurrent(round); setBusy(true);
    const span = to - from;
    const dur = span === 1 ? STEP_MS : span <= 10 ? span * BURST_MS : Math.min(3000, 600 + span * 8);
    const t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(to); setBusy(false);
      if (to >= round.n) { setDone((d) => [...d, round]); setCurrent(null); playOrderComplete(); }
      else playDing();
    };
    const tick = (t: number) => {
      const f = Math.min(1, (t - t0) / dur);
      setShown(from + Math.max(1, Math.round(f * span)));
      if (f < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400); // rAF stops in a hidden tab
  };

  /* ── layout: 1200x720, the CandyStage/TowerCrewGame design space ─────────── */
  const VB = { w: 1200, h: 720 };
  const GS = 64;
  const G = { x: 506, y: 150, s: GS };
  const gx = (i: number) => G.x + 49 + i * G.s;
  const gy = (i: number) => G.y + 49 + i * G.s;

  const R = { x: 300, y: 170, w: 840, h: 330 };
  const barW = R.w / SUMS.length;
  /* the axis is the TRUE shape's peak for this run, so the outline is always the
     same height and only the bars move against it */
  const peak = Math.max(3, (upTo * 6) / 36 * 1.9);
  const bh = (v: number) => Math.min(R.h, (v / peak) * R.h);

  const rollsLeft = current ? current.n - shown : nextSpec?.n ?? 0;
  const allRun = !current && !nextSpec;

  const btn = (label: string, on: () => void, primary = true, off = false) => (
    <button type="button" onClick={on} disabled={busy || off}
      className="rounded-2xl font-extrabold press-bounce disabled:opacity-50"
      style={primary
        ? { background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }
        : { background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 14, border: `3px solid ${PB.line}` }}>
      {label}
    </button>
  );

  const actions = !countingDone ? (
    <span className="font-extrabold text-center" style={{ fontSize: 14, color: PB.ink, maxWidth: 460 }}>
      Found {counted.length} of {winners.length} ways to roll {target}.
    </span>
  ) : allRun ? (
    btn("I have seen enough ✓", () => onSolved())
  ) : (
    <>
      <span className="font-extrabold" style={{ fontSize: 13, color: PB.sub, alignSelf: "center" }}>
        {current ? `${rollsLeft.toLocaleString()} rolls left in this run` : `next run: ${nextSpec?.n.toLocaleString()} rolls`}
      </span>
      {btn("Roll once", () => roll(1))}
      {btn("Roll 10", () => roll(10), false)}
      {rollsLeft > 10 ? btn(`Roll the rest (${rollsLeft.toLocaleString()})`, () => roll(rollsLeft), false) : null}
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={VB.w} h={VB.h} label="two dice and the shape their sums make">
        <style>{DICE_KEYFRAMES}</style>
        <defs>
          <linearGradient id="dl-felt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#eef3ea" /><stop offset="100%" stopColor="#dbe4d6" />
          </linearGradient>
          <radialGradient id="dl-lamp" cx="50%" cy="50%">
            <stop offset="0%" stopColor="#ffe6b0" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#ffe6b0" stopOpacity="0" />
          </radialGradient>
        </defs>

        {/* the room */}
        <rect x={0} y={0} width={1200} height={720} fill="#2f2a35" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => <rect key={i} x={i * 150} y={0} width={4} height={112} fill="#26212c" />)}
        <g style={{ animation: "dl-sway 7.5s ease-in-out infinite", transformOrigin: "600px 0px", transformBox: "fill-box" }}>
          <line x1={600} y1={0} x2={600} y2={54} stroke="#1c1820" strokeWidth={4} />
          <path d="M552 96 L600 54 L648 96 Z" fill="#3f3847" />
          <ellipse cx={600} cy={96} rx={48} ry={9} fill="#ffe6b0" opacity={0.85} />
        </g>
        <ellipse cx={600} cy={400} rx={560} ry={330} fill="url(#dl-lamp)" />
        <rect x={20} y={100} width={1160} height={612} rx={26} fill="#6b4423" />
        <rect x={20} y={100} width={1160} height={16} rx={8} fill="#8a5a3a" />
        <rect x={34} y={112} width={1132} height={590} rx={18} fill="url(#dl-felt)" />
        {MOTES.map((m, i) => (
          <circle key={i} cx={m.x} cy={m.y} r={m.r} fill="#fff6e0" opacity={0.45}
                  style={{ animation: `dl-mote ${9 + (i % 5) * 2.5}s ease-in-out ${i * 0.8}s infinite` }} />
        ))}

        {/* ── PHASE 1 · count the ways ──────────────────────────────────────── */}
        {!countingDone ? (
          <g key={`g${shake}`} style={{ animation: shake ? "pb-shake .38s ease both" : undefined, transformBox: "fill-box", transformOrigin: "center" }}>
            <text x={600} y={56} textAnchor="middle" fontSize={26} fontWeight={900} fill="#f8fafc">
              Tap every way two dice can make {target}.
            </text>
            {Array.from({ length: 6 }, (_, i) => (
              <g key={`h${i}`}>
                <Die x={gx(i) + 4} y={G.y + 41 - (G.s - 9)} size={G.s - 9} n={i + 1} tint="#eef2f7" />
                <Die x={G.x + 41 - (G.s - 9)} y={gy(i) + 4} size={G.s - 9} n={i + 1} tint="#eef2f7" />
              </g>
            ))}
            {Array.from({ length: 6 }, (_, r) => Array.from({ length: 6 }, (_, c) => {
              const a = c + 1, b = r + 1, sum = a + b;
              const pick = counted.includes(`${a}-${b}`);
              return (
                <g
                  key={`${a}-${b}`}
                  onClick={() => tapCell(a, b)}
                  onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); tapCell(a, b); } }}
                  tabIndex={countingDone ? -1 : 0}
                  role="button"
                  aria-pressed={pick}
                  aria-label={`${a} and ${b}, makes ${sum}`}
                  style={{ cursor: "pointer" }}
                >
                  <rect x={gx(c)} y={gy(r)} width={G.s - 4} height={G.s - 4} rx={5}
                        fill={pick ? PB.blue : "#ffffff"} stroke="#dbe2ea" strokeWidth={1.1} />
                  <text x={gx(c) + (G.s - 4) / 2} y={gy(r) + (G.s - 4) / 2 + 8} textAnchor="middle"
                        fontSize={28} fontWeight={900} fill={pick ? "#ffffff" : PB.sub}>{sum}</text>
                </g>
              );
            }))}
            <text x={322} y={330} textAnchor="middle" fontSize={23} fontWeight={800} fill={PB.sub}>every</text>
            <text x={322} y={364} textAnchor="middle" fontSize={23} fontWeight={800} fill={PB.sub}>possible</text>
            <text x={322} y={398} textAnchor="middle" fontSize={23} fontWeight={800} fill={PB.sub}>roll</text>
            <text x={322} y={462} textAnchor="middle" fontSize={48} fontWeight={900} fill={PB.ink}>36</text>
            {wrongCell ? (
              <text x={600} y={660} textAnchor="middle" fontSize={23} fontWeight={900} fill={PB.warn}>
                {wrongCell.a} and {wrongCell.b} makes {wrongCell.sum}, not {target}.
              </text>
            ) : counted.length === 3 ? (
              <g>
                <text x={600} y={640} textAnchor="middle" fontSize={23} fontWeight={900} fill={PB.blue}>Three so far. Careful:</text>
                <text x={600} y={666} textAnchor="middle" fontSize={23} fontWeight={900} fill={PB.blue}>
                  a 2 then a 5 is a different roll from a 5 then a 2.
                </text>
              </g>
            ) : null}
          </g>
        ) : null}

        {/* ── PHASE 2 · the simulation, and nothing else ────────────────────── */}
        {countingDone ? (
          <g>
            <text x={600} y={56} textAnchor="middle" fontSize={26} fontWeight={900} fill="#f8fafc">
              Roll the dice. Watch the shape appear.
            </text>

            {/* the two dice, left, showing the roll that just landed */}
            <g key={`d${dieCell ? `${dieCell.a}${dieCell.b}` : "x"}`}
               style={{ animation: "pb-tumble .13s cubic-bezier(.34,1.4,.64,1)", transformBox: "fill-box", transformOrigin: "center" }}>
              <Die x={70} y={196} size={82} n={dieCell ? dieCell.a : 1} />
              <Die x={164} y={196} size={82} n={dieCell ? dieCell.b : 6} />
            </g>
            <text x={158} y={310} textAnchor="middle" fontSize={25} fontWeight={900} fill={PB.ink}>
              {dieCell ? `${dieCell.a} + ${dieCell.b} = ${dieCell.a + dieCell.b}` : "two dice"}
            </text>

            {/* the true shape, behind: what 6/36 predicts for each sum at this n */}
            {SUMS.map((n, i) => {
              const x = R.x + i * barW;
              const want = (upTo * WAYS[n]) / 36;
              return want > 0 ? (
                <rect key={`w${n}`} x={x + 6} y={R.y + R.h - bh(want)} width={barW - 12} height={bh(want)}
                      rx={4} fill="none" stroke="#b45309" strokeWidth={2.5} strokeDasharray="7 5" />
              ) : null;
            })}
            {/* the bars: what actually happened */}
            {SUMS.map((n, i) => {
              const x = R.x + i * barW, v = bars[n] ?? 0;
              const mine = n === target;
              return (
                <g key={n}>
                  <rect x={x + 10} y={R.y + R.h - bh(v)} width={barW - 20} height={bh(v)} rx={4}
                        fill={mine ? "#2563eb" : "#9db4d4"} />
                  <text x={x + barW / 2} y={R.y + R.h + 34} textAnchor="middle" fontSize={24}
                        fontWeight={900} fill={mine ? "#2563eb" : PB.sub}>{n}</text>
                  {v > 0 ? (
                    <text x={x + barW / 2} y={R.y + R.h - bh(v) - 11} textAnchor="middle" fontSize={23}
                          fontWeight={900} fill={mine ? "#2563eb" : PB.sub}>{v}</text>
                  ) : null}
                </g>
              );
            })}
            <line x1={R.x} y1={R.y + R.h} x2={R.x + R.w} y2={R.y + R.h} stroke={PB.ink} strokeWidth={4} />
            <g>
              <rect x={R.x + R.w - 250} y={R.y - 40} width={22} height={13} rx={3} fill="none" stroke="#b45309" strokeWidth={2.5} strokeDasharray="7 5" />
              <text x={R.x + R.w - 218} y={R.y - 28} fontSize={23} fontWeight={900} fill="#b45309">what 6 in 36 predicts</text>
            </g>

            {/* ONE readout, one sentence */}
            <text x={600} y={600} textAnchor="middle" fontSize={28} fontWeight={900} fill={PB.ink}>
              After {upTo.toLocaleString()} roll{upTo === 1 ? "" : "s"}: sevens {sevens}, expected {Math.round(expected)}.
            </text>
            {done.length ? (
              <text x={600} y={638} textAnchor="middle" fontSize={23} fontWeight={800} fill={PB.sub}>
                runs so far: {done.map((r, i) => `${tallyOfSevens(r, i)} in ${r.n.toLocaleString()}`).join("  ·  ")}
              </text>
            ) : null}
          </g>
        ) : null}
      </BoardFrame>
    </SceneShell>
  );

  /** sevens in a completed run — the lesson's beats quote these ("3, 7, 6"). */
  function tallyOfSevens(r: Round, i: number) {
    let k = 0;
    for (let j = 0; j < r.n; j++) { const c = cellFor(r.seq[j], j, i); if (c.a + c.b === target) k++; }
    return k;
  }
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
  const SEGMENTS = 20;   // the wheel's real, countable, equally likely outcomes

  const [win, setWin] = useState(0.35);   // 7/20. NOT the break-even 4/20: the step is "design your own"
  const winRef = useRef(0.32);
  const [played, setPlayed] = useState(0);
  const [wins, setWins] = useState(0);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [runs, setRuns] = useState(0);   // so "run the day again" is a different day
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
  /* The sign used to print the reduced fraction of a value snapped to 1/100, so
   * a 32% slice read "8/25" over a wheel drawn with 12 decorative spokes and an
   * arc that could stop anywhere. Three different totals on one object, twenty
   * minutes after `the-spinner` taught that "the bottom of the fraction is
   * always the number of equally likely outcomes: 8 sectors, never the number of
   * colors." The wheel now HAS 20 real segments, the arc snaps to them, and the
   * fraction is printed over 20 and never reduced, so every number on the board
   * names something countable on it. 20 also makes the break-even slice exactly
   * 4/20 and the maximum exactly 10/20. */
  const slice = Math.round(win * SEGMENTS);
  const frac = `${slice}/${SEGMENTS}`;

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
    const MIN = 1 / SEGMENTS;
    let cand: number;
    if (norm <= maxDeg) cand = Math.max(MIN, norm / 360);
    else if (norm <= maxDeg + 30) cand = max;          // overshot the top end
    else if (norm >= 336) cand = MIN;                  // dragged below the start
    else return;                                       // outside the arc entirely
    const snapped = Math.min(max, Math.max(MIN, Math.round(cand * SEGMENTS) / SEGMENTS));
    winRef.current = snapped;
    setWin(snapped);
  };

  const run = () => {
    if (busy) return;
    setDone(false); setBusy(true); setPlayed(0); setWins(0); setRuns((r) => r + 1);
    // Scripted around the model plus a fixed drift: the day must land NEAR the
    // expectation and never ON it, because "today is not the model" is the only
    // thing this scene teaches. A live roll could hand them exact break-even.
    const d0 = (hashSeed(`booth:${Math.round(win * 100)}:${runs}`) % 19) - 9;
    const drift = d0 === 0 ? 4 : d0;        // never 0: "today is not the model"
    const target = Math.max(0, Math.min(plays, expWins + drift));
    const seq = scriptedSequence(plays, target, hashSeed(`day:${Math.round(win * 100)}:${runs}`));
    const dur = 2600, t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setPlayed(plays); setWins(target); setBusy(false); setDone(true);
      playOrderComplete();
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
        <>
          <button
            type="button"
            onClick={() => { setDone(false); setPlayed(0); setWins(0); }}
            className="rounded-2xl font-extrabold press-bounce"
            style={{ background: PB.card, color: PB.ink, padding: "11px 20px", fontSize: 14, border: `3px solid ${PB.line}` }}
          >
            Change my slice
          </button>
        <button type="button" onClick={() => onSolved()}
          className="rounded-2xl font-extrabold press-bounce"
          style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
          I have seen enough ✓
        </button>
        </>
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
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <line key={i} x1={WC.x} y1={WC.y}
                  x2={WC.x + WC.r * Math.cos(rad(i * (360 / SEGMENTS)))} y2={WC.y + WC.r * Math.sin(rad(i * (360 / SEGMENTS)))}
                  stroke="#ffffff" strokeWidth={i <= slice ? 3.4 : 2.4} opacity={i <= slice ? 0.95 : 0.5} />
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
      /* The coded backdrop here was 18 identical rects at 50% opacity, and the
       * "sealed box" itself was a grey rounded rect, a black square and a "?" —
       * no tape, no seal, no crank, on the board whose whole mechanic is "turn
       * the crank 500 times". `sealed-box.jpg` was generated for exactly this and
       * has all three, so it becomes the place and the drawn box retires. The
       * scrim keeps the white readouts legible over a photographic ground. */
      scene={
        <div className="absolute inset-0">
          <img src="/tiny/prob/sealed-box.jpg" alt="" className="w-full h-full" style={{ objectFit: "cover" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(15,23,42,.28) 0%, rgba(15,23,42,.52) 100%)" }} />
        </div>
      }
      design={[900, 560]}
      orderText={config.orderText}
      actions={
        done ? (
          <>
            <span className="font-extrabold text-center" style={{ fontSize: 15, color: PB.ink, maxWidth: 460 }}>
              {blue} blue out of {trials}. The box never opens. What do you think is inside?
            </span>
        <button type="button" onClick={() => onSolved()}
          className="rounded-2xl font-extrabold press-bounce"
          style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
          I have seen enough ✓
        </button>
          </>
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
      <div className="flex items-center gap-4 shrink-0">
        <TallyCard label="Blue" n={hits} tone={PB.blue} />
        <div className="flex flex-col items-center rounded-2xl px-6 py-3" style={{ background: PB.card, border: `4px solid ${PB.line}`, minWidth: 196, boxShadow: "0 6px 18px rgba(15,23,42,.18)" }}>
          <span style={{ fontSize: 19, fontWeight: 900, letterSpacing: ".05em", textTransform: "uppercase", color: PB.sub }}>Of</span>
          <span style={{ fontSize: 54, fontWeight: 900, color: PB.ink, lineHeight: 1.1, fontVariantNumeric: "tabular-nums" }}>{shown}</span>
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
      <div className="w-full shrink-0 rounded-2xl px-5 py-3" style={{ maxWidth: 760, background: "rgba(255,255,255,.94)", boxShadow: "0 8px 24px rgba(15,23,42,.24)" }}>
        <ProbLine
          value={shown ? hits / shown : undefined}
          state={done ? "correct" : shown ? "set" : "empty"}
          valueLabel={shown ? pct(hits, shown) : undefined}
          trail={CHECKS.filter((c) => c <= shown).map((c) => seq.slice(0, c).filter(Boolean).length / c)}
        />
      </div>
      <div className="font-extrabold text-center shrink-0 rounded-full px-5 py-2" style={{ fontSize: 22, color: "#f8fafc", maxWidth: 760, background: "rgba(15,23,42,.62)" }}>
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
  const [busy, setBusy] = useState(false);

  /* The reveal button had NO debounce and was never disabled: four taps 35ms
     apart walked the board from nothing revealed to complete in 115ms, and the
     "after 20 plays they look identical" beat — which only renders at
     revealed === 1 — was never seen at all. */
  const next = () => {
    if (busy) return;
    setBusy(true);
    window.setTimeout(() => setBusy(false), 320);
    if (revealed < rowCount) {
      const r = revealed + 1;
      setRevealed(r);
      playDing();
      return;
    }
    if (!calib && config.calibration?.length) { setCalib(true); playOrderComplete(); return; }
  };
  const allOut = revealed >= rowCount && (calib || !config.calibration?.length);

  return (
    <SceneShell
      /* The coded backdrop was two flat rounded rects at 0.55 opacity that never
       * resolved into shops. `two-shops.jpg` is the establishing frame this step
       * already opens on, so the board becomes the same street the story showed. */
      scene={
        <div className="absolute inset-0">
          <img src="/tiny/prob/two-shops.jpg" alt="" className="w-full h-full" style={{ objectFit: "cover" }} />
          <div className="absolute inset-0" style={{ background: "linear-gradient(180deg, rgba(15,23,42,.34) 0%, rgba(15,23,42,.58) 100%)" }} />
        </div>
      }
      design={[900, 560]}
      orderText={config.orderText}
      actions={
        allOut ? (
          <>
            <span className="font-extrabold" style={{ fontSize: 13.5, color: PB.good }}>All the evidence is on the table ✓</span>
            <button type="button" onClick={() => onSolved()}
              className="rounded-2xl font-extrabold press-bounce"
              style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
              I have seen enough ✓
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={next}
            disabled={busy}
            className="rounded-2xl font-extrabold press-bounce disabled:opacity-60"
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
      <div className="font-extrabold shrink-0 rounded-full px-6 py-2" style={{ fontSize: 24, color: "#f8fafc", background: "rgba(15,23,42,.66)" }}>
        Both claim: {Math.round(claim * 100)}% chance to win, every spin.
      </div>
      <div className="flex items-start gap-3 flex-wrap justify-center shrink-0">
        {companies.map((c) => (
          <div key={c.name} className="rounded-xl overflow-hidden" style={{ background: PB.card, border: `3px solid ${PB.line}`, minWidth: 300, boxShadow: "0 8px 24px rgba(15,23,42,.3)" }}>
            <div className="text-center font-extrabold" style={{ background: PB.ink, color: "#f8fafc", fontSize: 23, padding: "8px 14px" }}>{c.name}</div>
            <table style={{ borderCollapse: "collapse", width: "100%", fontVariantNumeric: "tabular-nums" }}>
              <thead>
                <tr>
                  {["Plays", "Wins", "Rate"].map((h, i) => (
                    <th key={h} style={{ fontSize: 18, fontWeight: 900, color: PB.sub, padding: "6px 14px", textAlign: i ? "right" : "left" }}>{h}</th>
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
                      <td style={{ fontSize: 22, fontWeight: 800, color: PB.ink, padding: "7px 14px" }}>{r.plays.toLocaleString()}</td>
                      <td style={{ fontSize: 22, fontWeight: 900, color: PB.ink, padding: "7px 14px", textAlign: "right" }}>{out ? r.wins : "·"}</td>
                      <td style={{ fontSize: 22, fontWeight: 800, color: out ? PB.sub : PB.line, padding: "7px 14px", textAlign: "right" }}>
                        {out ? pct(r.wins, r.plays) : "·"}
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
        <div className="font-extrabold text-center shrink-0 rounded-2xl px-6 py-3" style={{ fontSize: 23, color: "#fff7e6", maxWidth: 700, background: "rgba(120,53,15,.82)" }}>
          After 20 plays they look identical. There is nothing here to tell them apart.
        </div>
      ) : null}
      {calib && config.calibration?.length ? (
        <div className="rounded-xl px-7 py-4 flex flex-col items-center gap-1.5 shrink-0" style={{ background: PB.card, border: `3px dashed ${PB.warn}`, boxShadow: "0 8px 24px rgba(15,23,42,.3)" }}>
          <span style={{ fontSize: 18, fontWeight: 900, letterSpacing: ".04em", textTransform: "uppercase", color: PB.warn }}>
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

/* ── scene: inspector ───────────────────────────────────────────────────────
 *  The child is the inspector. A cabinet claims a win rate; they spin it as
 *  many times as they choose, and then they COMMIT to a verdict.
 *
 *  Every other board in this lesson is "press a button and watch numbers move" —
 *  across five of them the child made exactly zero decisions, which is why none
 *  of them taught anything. Here the decision IS the standard (7.SP.C.7b): how
 *  much evidence do you need before you are willing to say so out loud. Calling
 *  a game rigged after twenty spins gets you burned by case 3, and being burned
 *  is the lesson. Nothing is asserted at the child; they find out.
 */
/** SVG <text> does not wrap, so a sentence longer than its panel is silently
 *  clipped mid-word. Budgeted by character count at the sizes used here. */
function wrapSvg(text: string, perLine: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const w of text.split(" ")) {
    if (line && (line + " " + w).length > perLine) { out.push(line); line = w; }
    else line = line ? line + " " + w : w;
  }
  if (line) out.push(line);
  return out;
}

function InspectorScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const cases = config.cases ?? [];
  const [idx, setIdx] = useState(0);
  const [spins, setSpins] = useState(0);
  const [busy, setBusy] = useState(false);
  const [verdicts, setVerdicts] = useState<{ ok: boolean; supported: boolean; spins: number; saidHonest: boolean }[]>([]);
  const [called, setCalled] = useState<null | boolean>(null);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);

  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const kase = cases[idx];
  const N = kase?.trials ?? 400;

  /* Deterministic, because the lesson has to land. Case 3 uses a cold opening:
     an honest game that reads far below its claim for the first twenty spins. */
  const seq = useMemo(() => {
    if (!kase) return [];
    const hits = Math.round(kase.truth * N);
    const seed = hashSeed(`inspector:${kase.name}:${N}:${hits}`);
    return kase.coldOpen
      ? coldOpening(N, hits, kase.coldOpen.window, kase.coldOpen.hits, seed)
      : scriptedSequence(N, hits, seed);
  }, [kase, N]);

  const wins = seq.slice(0, spins).filter(Boolean).length;
  const rate = spins ? wins / spins : 0;
  const claim = kase?.claim ?? 0.4;
  const done = called !== null;
  const lastCase = idx >= cases.length - 1;

  const spin = (k: number) => {
    if (busy || done || !kase) return;
    const to = Math.min(N, spins + k);
    if (to === spins) return;
    if (k === 1) { setSpins(to); playPlaceTopping(); return; }
    setBusy(true);
    const from = spins, dur = Math.min(1400, 260 + k * 9), t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setSpins(to); setBusy(false); playDing();
    };
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setSpins(Math.round(from + (to - from) * p));
      if (p < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400);   // rAF stops in a hidden tab
  };

  const callIt = (saidHonest: boolean) => {
    if (busy || done || !kase || spins === 0) return;
    const truly = Math.abs(kase.truth - kase.claim) < 0.02;
    const ok = saidHonest === truly;
    /* Graded on the EVIDENCE IN FRONT OF THEM, not on a spin count. If the claim
     * sits inside their 95% interval, their spins cannot reject it, so "the claim
     * checks out" is the call their data supports — whatever the hidden truth is. */
    const [lo, hi] = wilson95(wins, spins);
    const evidenceSaysHonest = lo <= claim && claim <= hi;
    const supported = saidHonest === evidenceSaysHonest;
    setCalled(saidHonest);
    setVerdicts((v) => [...v, { ok, supported, spins, saidHonest }]);
    ok && supported ? playOrderComplete() : playCrowdAww();
  };

  const nextCase = () => {
    if (lastCase) { onSolved(); return; }
    setIdx((i) => i + 1); setSpins(0); setCalled(null);
  };

  if (!kase) return <ComingSoon scene="inspector" />;

  const truly = Math.abs(kase.truth - kase.claim) < 0.02;
  const last = verdicts[verdicts.length - 1];

  /* ── the running-rate chart: the mathematical heart of the board ───────────
     Every spin moves the measured rate; the claim is a fixed dashed line. A
     rigged game's curve settles somewhere else and STAYS there. An honest one
     that opened cold climbs back. That is the law of large numbers happening in
     front of the child rather than being told to them. */
  const CH = { x: 606, y: 150, w: 540, h: 300 };
  /* Fixed to the CLAIM, not to the live rate. These were derived from `rate`,
   * so the dashed "claimed 40%" line slid up to 110 units down the chart as the
   * measurement wandered — the fixed reference the curve is supposed to settle
   * onto was moving while the curve was being drawn, which is the one thing this
   * chart exists to show. The window is wide enough to hold any cabinet's truth. */
  const yTop = Math.max(0, claim - 0.3);
  const yBot = Math.min(1, claim + 0.3);
  const cy = (v: number) => CH.y + CH.h - ((v - yTop) / (yBot - yTop)) * CH.h;
  const cx = (i: number) => CH.x + (i / Math.max(1, N)) * CH.w;
  const path = (() => {
    if (spins < 2) return "";
    const step = Math.max(1, Math.floor(spins / 240));
    let d = "", run = 0;
    for (let i = 0; i < spins; i++) {
      if (seq[i]) run++;
      if (i % step && i !== spins - 1) continue;
      if (i < 2) continue;
      d += `${d ? "L" : "M"}${cx(i).toFixed(1)} ${cy(run / (i + 1)).toFixed(1)} `;
    }
    return d;
  })();

  const actions = done ? (
    <>
      <span className="font-extrabold text-center"
            style={{ fontSize: 15, maxWidth: 470,
                     color: last?.ok && last.supported ? PB.good
                          : last?.supported ? "#0284c7"
                          : last?.ok ? PB.warn : "#b91c1c" }}>
        {last?.ok && last.supported ? "Verdict stands ✓"
          : last?.supported ? "Fair on the evidence ~"
          : last?.ok ? "Right answer, thin evidence ?" : "Against your own evidence ✗"}
      </span>
      <button type="button" onClick={nextCase}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        {lastCase ? "Close the file ✓" : "Next cabinet →"}
      </button>
    </>
  ) : (
    <>
      {[1, 10, 50].map((k) => (
        <button key={k} type="button" onClick={() => spin(k)} disabled={busy || spins >= N}
          className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
          style={{ background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 15, border: `3px solid ${PB.line}` }}>
          {k === 1 ? "Spin once" : `Spin ${k}`}
        </button>
      ))}
      <span style={{ width: 14 }} />
      <button type="button" onClick={() => callIt(true)} disabled={busy || spins === 0}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
        style={{ background: PB.good, color: "#fff", padding: "11px 20px", fontSize: 15, border: "none" }}>
        The claim checks out
      </button>
      <button type="button" onClick={() => callIt(false)} disabled={busy || spins === 0}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
        style={{ background: "#b91c1c", color: "#fff", padding: "11px 20px", fontSize: 15, border: "none" }}>
        The claim does not hold
      </button>
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={1200} h={720} label={`inspecting ${kase.name}, which claims ${Math.round(claim * 100)} percent`}>
        <rect x={0} y={0} width={1200} height={720} fill="#101728" />
        <rect x={0} y={0} width={1200} height={720} fill="url(#insp-floor)" opacity={0.5} />
        <defs>
          <linearGradient id="insp-floor" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1e2a44" /><stop offset="100%" stopColor="#0b1120" />
          </linearGradient>
        </defs>

        {/* case progress */}
        {cases.map((c, i) => (
          <g key={c.name}>
            <circle cx={60 + i * 34} cy={44} r={12}
                    fill={i < verdicts.length
                      ? (verdicts[i].ok && verdicts[i].supported ? PB.good
                        : verdicts[i].supported ? "#38bdf8"
                        : verdicts[i].ok ? PB.warn : "#b91c1c")
                      : i === idx ? PB.blue : "#33415a"} />
            {i < verdicts.length ? (
              <text x={60 + i * 34} y={51} textAnchor="middle" fontSize={16} fontWeight={900} fill="#fff">
                {verdicts[i].ok && verdicts[i].supported ? "✓" : verdicts[i].supported ? "~" : "?"}
              </text>
            ) : null}
          </g>
        ))}
        <text x={60 + cases.length * 34 + 12} y={51} fontSize={23} fontWeight={800} fill="#94a3b8">
          cabinet {idx + 1} of {cases.length}
        </text>

        {/* ── the cabinet ─────────────────────────────────────────────── */}
        <rect x={62} y={96} width={470} height={470} rx={26} fill="#243149" stroke="#0b1120" strokeWidth={7} />
        <rect x={86} y={120} width={422} height={92} rx={14} fill={PB.warn} />
        <text x={297} y={158} textAnchor="middle" fontSize={26} fontWeight={900} fill="#3b2503">{kase.name}</text>
        <text x={297} y={193} textAnchor="middle" fontSize={30} fontWeight={900} fill="#3b2503">
          “WIN {Math.round(claim * 100)}% OF SPINS”
        </text>

        {/* the screen: the most recent result, big */}
        <rect x={104} y={238} width={386} height={196} rx={16} fill="#070d1a" stroke="#0b1120" strokeWidth={5} />
        {spins === 0 ? (
          <text x={297} y={348} textAnchor="middle" fontSize={26} fontWeight={800} fill="#64748b">press a spin button</text>
        ) : (
          <g key={spins}>
            <text x={297} y={330} textAnchor="middle" fontSize={64} fontWeight={900}
                  fill={seq[spins - 1] ? PB.warn : "#475569"} style={{ animation: "insp-pop .26s both" }}>
              {seq[spins - 1] ? "WIN" : "NO WIN"}
            </text>
            <text x={297} y={382} textAnchor="middle" fontSize={25} fontWeight={800} fill="#64748b">
              spin {spins.toLocaleString()} of {N.toLocaleString()}
            </text>
          </g>
        )}

        {/* the last 24 results, so a spin visibly DID something */}
        {seq.slice(Math.max(0, spins - 24), spins).map((hit, i) => (
          <circle key={`${spins}-${i}`} cx={122 + i * 15.6} cy={470} r={6.2}
                  fill={hit ? PB.warn : "#3d4a63"} />
        ))}
        <text x={297} y={514} textAnchor="middle" fontSize={23} fontWeight={800} fill="#64748b">the last 24 spins</text>

        {/* ── the evidence ────────────────────────────────────────────── */}
        <text x={606} y={118} fontSize={25} fontWeight={900} fill="#94a3b8" letterSpacing={0.6}>THE EVIDENCE</text>
        <text x={1146} y={118} textAnchor="end" fontSize={34} fontWeight={900} fill="#f8fafc" style={{ fontVariantNumeric: "tabular-nums" }}>
          {wins.toLocaleString()} / {spins.toLocaleString()}
        </text>

        {/* chart frame + claim line */}
        <rect x={CH.x} y={CH.y} width={CH.w} height={CH.h} rx={12} fill="#0b1220" stroke="#243149" strokeWidth={3} />
        <line x1={CH.x} y1={cy(claim)} x2={CH.x + CH.w} y2={cy(claim)} stroke={PB.warn} strokeWidth={3} strokeDasharray="9 7" />
        <text x={CH.x + CH.w - 8} y={cy(claim) - 12} textAnchor="end" fontSize={23} fontWeight={900} fill={PB.warn}>
          claimed {Math.round(claim * 100)}%
        </text>
        {done && !truly ? (
          <>
            <line x1={CH.x} y1={cy(kase.truth)} x2={CH.x + CH.w} y2={cy(kase.truth)}
                  stroke="#f87171" strokeWidth={3} />
            <text x={CH.x + 10} y={cy(kase.truth) + (kase.truth > claim ? 30 : -12)} fontSize={23} fontWeight={900} fill="#f87171">
              really {Math.round(kase.truth * 100)}%
            </text>
          </>
        ) : null}
        {done && truly ? (
          <text x={CH.x + CH.w - 8} y={cy(claim) + 30} textAnchor="end" fontSize={23} fontWeight={900} fill={PB.good}>
            and that is the truth
          </text>
        ) : null}
        {path ? <path d={path} fill="none" stroke={PB.blue} strokeWidth={4} strokeLinejoin="round" /> : null}
        {spins > 1 ? (
          <>
            <circle cx={cx(spins - 1)} cy={cy(rate)} r={8} fill="#fff" stroke={PB.blue} strokeWidth={4} />
            {!done ? (
              <text x={Math.min(cx(spins - 1) + 14, CH.x + CH.w - 96)} y={cy(rate) - 16} fontSize={26} fontWeight={900} fill="#fff">
                {(rate * 100).toFixed(1)}%
              </text>
            ) : null}
          </>
        ) : null}
        <text x={CH.x} y={CH.y + CH.h + 26} fontSize={23} fontWeight={800} fill="#64748b">0 spins</text>
        <text x={CH.x + CH.w} y={CH.y + CH.h + 26} textAnchor="end" fontSize={23} fontWeight={800} fill="#64748b">
          {N.toLocaleString()} spins
        </text>

        {/* ── the verdict ─────────────────────────────────────────────── */}
        {done ? (
          <g style={{ animation: "insp-pop .3s both" }}>
            {(() => {
              /* THREE outcomes, not two. A right call made on forty spins is a
               * guess that happened to land, and calling it simply "right" would
               * teach the exact habit this lesson exists to break. */
              /* FOUR outcomes. "Wrong" used to collapse two completely different
               * situations: a child who read their own data correctly and still
               * missed the hidden truth, and one who called it against their own
               * evidence. In a lesson about judging a claim BY its evidence, the
               * first of those is not a mistake and must not be marked as one. */
              const tone = last?.ok && last.supported
                  ? { bg: "#052e1a", ed: PB.good,  tx: PB.good,   head: "Verdict stands." }
                : last?.ok && !last.supported
                  ? { bg: "#3d2a06", ed: PB.warn,  tx: "#fcd34d", head: "Right answer. Your evidence did not say so yet." }
                : !last?.ok && last?.supported
                  ? { bg: "#0b2b3d", ed: "#38bdf8", tx: "#7dd3fc", head: "Fair call on what you had." }
                  : { bg: "#3b0d0d", ed: "#f87171", tx: "#fca5a5", head: "Your own evidence said otherwise." };
              return (
                <>
                  <rect x={606} y={496} width={540} height={198} rx={16} fill={tone.bg} stroke={tone.ed} strokeWidth={4} />
                  <text x={630} y={534} fontSize={27} fontWeight={900} fill={tone.tx}>{tone.head}</text>
                  <text x={630} y={570} fontSize={24} fontWeight={800} fill="#e2e8f0">
                    {truly ? `It really is ${Math.round(kase.truth * 100)}%.` : `It is really ${Math.round(kase.truth * 100)}%, not ${Math.round(claim * 100)}%.`}
                  </text>
                  {wrapSvg(`You decided after ${spins.toLocaleString()} spin${spins === 1 ? "" : "s"}${
                    last && !last.ok && last.supported ? ", and they honestly pointed that way. Spin further and it turns."
                    : last && !last.supported ? ", which was not enough to say that."
                    : "."}`, 46)
                    .map((ln, i) => (
                      <text key={`d${i}`} x={630} y={604 + i * 26} fontSize={24} fontWeight={800} fill="#94a3b8">{ln}</text>
                    ))}
                  {wrapSvg(kase.lesson, 50).map((ln, i) => (
                    <text key={`l${i}`} x={630} y={658 + i * 24} fontSize={22} fontWeight={800} fill="#cbd5e1">{ln}</text>
                  ))}
                </>
              );
            })()}
          </g>
        ) : null}
        <style>{`@keyframes insp-pop { 0% { opacity:0; transform: translateY(7px) } 100% { opacity:1; transform:none } }`}</style>
      </BoardFrame>
    </SceneShell>
  );
}

/* ── scene: race ────────────────────────────────────────────────────────────
 *  Eleven climbers, one per dice sum, racing to the top. The child PICKS one
 *  before the race starts, and that pick is the whole activity: almost every
 *  twelve-year-old picks 12 or 2 because they "feel" special, and watching 7
 *  walk away from the field is how the 6-of-36 sample space stops being a grid
 *  of numbers and becomes a reason.
 *
 *  Rolls are live, not scripted. A rigged race would teach that the teacher
 *  decides who wins; the point is that 7 wins because of how many ways make it,
 *  and it has to be allowed to actually happen — including the rare race where
 *  6 or 8 sneaks it, which is worth more than a guaranteed result.
 */
function RaceScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const TO_WIN = config.toWin ?? 12;
  const SUMS = Array.from({ length: 11 }, (_, i) => i + 2);
  const WAYS: Record<number, number> = { 2: 1, 3: 2, 4: 3, 5: 4, 6: 5, 7: 6, 8: 5, 9: 4, 10: 3, 11: 2, 12: 1 };

  const [pick, setPick] = useState<number | null>(null);
  /* One race is one sample. At toWin 12, 7 takes only ~44% of races (200,000-race
   * simulation), so a lesson that concludes "7 wins" from a single race is doing
   * the exact thing it spends the next step warning against. The child races
   * repeatedly and the board tallies the winners, which turns one anecdote into a
   * distribution — and only then does the copy's claim become something they have
   * actually seen. */
  const [tally, setTally] = useState<Record<number, number>>({});
  const [races, setRaces] = useState(0);
  const [pos, setPos] = useState<Record<number, number>>(() => Object.fromEntries(SUMS.map((s) => [s, 0])));
  const [roll, setRoll] = useState<[number, number] | null>(null);
  const [rolls, setRolls] = useState(0);
  const [busy, setBusy] = useState(false);
  const timer = useRef<number | null>(null);
  useEffect(() => () => { if (timer.current) window.clearInterval(timer.current); }, []);   // unmount mid-race

  const winner = SUMS.find((s) => pos[s] >= TO_WIN) ?? null;
  const done = winner !== null;

  /* The positions are mirrored into a ref because the race loop has to know,
   * synchronously, whether the previous roll already ended it. The first version
   * did that check INSIDE a setPos updater and called clearInterval, setBusy and
   * the win sound from in there — React runs updaters twice under StrictMode, so
   * the sound double-fired and state was being set during render; and because
   * step() ran unconditionally afterwards, one extra roll always landed after a
   * climber had already reached the top. */
  const posRef = useRef(pos);
  useEffect(() => { posRef.current = pos; }, [pos]);

  const stopTimer = () => {
    if (timer.current) { window.clearInterval(timer.current); timer.current = null; }
  };

  /** Rolls once. Returns true if THIS roll finished the race. */
  const step = (): boolean => {
    if (SUMS.some((s) => posRef.current[s] >= TO_WIN)) return true;
    const a = 1 + Math.floor(Math.random() * 6), b = 1 + Math.floor(Math.random() * 6);
    const next = { ...posRef.current, [a + b]: posRef.current[a + b] + 1 };
    posRef.current = next;
    setRoll([a, b]); setRolls((r) => r + 1); setPos(next);
    return SUMS.some((s) => next[s] >= TO_WIN);
  };

  const finish = () => {
    stopTimer(); setBusy(false); playOrderComplete();
    const w = SUMS.find((x) => posRef.current[x] >= TO_WIN);
    if (w != null) { setTally((t) => ({ ...t, [w]: (t[w] ?? 0) + 1 })); setRaces((r) => r + 1); }
  };

  const again = () => {
    const fresh = Object.fromEntries(SUMS.map((x) => [x, 0]));
    posRef.current = fresh; setPos(fresh); setRoll(null); setRolls(0);
  };

  const rollOnce = () => { if (!busy && !done && pick !== null && step()) finish(); };

  const go = (fast: boolean) => {
    if (busy || done || pick === null) return;
    setBusy(true);
    /* 260ms is inside the 4-8 events/second a person can actually follow; the
       "run it out" speed is faster but still visible, never a blur. */
    timer.current = window.setInterval(() => { if (step()) finish(); }, fast ? 70 : 260);
  };
  const stop = () => { stopTimer(); setBusy(false); };

  const LANE_W = 92, X0 = 96, TOP = 150, BOT = 566;
  const laneX = (i: number) => X0 + i * LANE_W;
  const climberY = (n: number) => BOT - (Math.min(n, TO_WIN) / TO_WIN) * (BOT - TOP);

  const enough = races >= 3;
  const actions = done ? (
    <>
      <span className="font-extrabold text-center" style={{ fontSize: 15, maxWidth: 420, color: pick === winner ? PB.good : PB.sub }}>
        {winner} won that one.{races < 3 ? " One race proves nothing. Run it again." : " Look at the tally."}
      </span>
      <button type="button" onClick={again}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: enough ? PB.card : PB.blue, color: enough ? PB.ink : "#fff",
                 padding: "11px 20px", fontSize: 15, border: enough ? `3px solid ${PB.line}` : "none" }}>
        Race again
      </button>
      {enough ? (
        <button type="button" onClick={() => onSolved()}
          className="rounded-2xl font-extrabold press-bounce"
          style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
          I have seen enough ✓
        </button>
      ) : null}
    </>
  ) : pick === null ? (
    <span className="font-extrabold text-center" style={{ fontSize: 15, color: PB.ink, maxWidth: 480 }}>
      Tap the sum you think will reach the top first.
    </span>
  ) : busy ? (
    <button type="button" onClick={stop}
      className="rounded-2xl font-extrabold press-bounce"
      style={{ background: PB.card, color: PB.ink, padding: "11px 20px", fontSize: 15, border: `3px solid ${PB.line}` }}>
      Pause
    </button>
  ) : (
    <>
      <span className="font-extrabold" style={{ fontSize: 14, color: PB.sub, alignSelf: "center" }}>
        backing <strong style={{ color: PB.blue, fontSize: 17 }}>{pick}</strong> · {rolls} rolls
      </span>
      <button type="button" onClick={rollOnce}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 15, border: `3px solid ${PB.line}` }}>
        Roll once
      </button>
      <button type="button" onClick={() => go(false)}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        Race
      </button>
      <button type="button" onClick={() => go(true)}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 15, border: `3px solid ${PB.line}` }}>
        Run it out
      </button>
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={1200} h={720} label="eleven dice sums racing to the top">
        <defs>
          <linearGradient id="rc-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1b2a4a" /><stop offset="100%" stopColor="#3b5a86" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="url(#rc-sky)" />
        {[...Array(9)].map((_, i) => (
          <circle key={i} cx={70 + i * 137} cy={60 + (i % 3) * 26} r={2.4} fill="#e8eefb" opacity={0.5} />
        ))}

        {/* the summit */}
        <line x1={X0 - 26} y1={TOP} x2={X0 + 11 * LANE_W - 30} y2={TOP} stroke="#fbbf24" strokeWidth={5} strokeDasharray="14 10" />
        <text x={X0 - 34} y={TOP - 14} fontSize={24} fontWeight={900} fill="#fbbf24">THE TOP · {TO_WIN} steps</text>

        {SUMS.map((s, i) => {
          const x = laneX(i), lead = pos[s] >= TO_WIN, mine = pick === s;
          return (
            <g key={s}>
              <rect x={x - 34} y={TOP - 6} width={68} height={BOT - TOP + 10} rx={10}
                    fill={mine ? "rgba(59,130,246,.22)" : "rgba(255,255,255,.05)"}
                    stroke={mine ? PB.blue : "rgba(255,255,255,.12)"} strokeWidth={mine ? 4 : 2} />
              {/* the climber */}
              <g style={{ transition: "transform .18s" }} transform={`translate(0 ${climberY(pos[s]) - BOT})`}>
                <circle cx={x} cy={BOT - 16} r={20}
                        fill={lead ? "#fbbf24" : mine ? PB.blue : "#94a3b8"} stroke="#0b1120" strokeWidth={3} />
                <text x={x} y={BOT - 9} textAnchor="middle" fontSize={22} fontWeight={900} fill="#0b1120">{s}</text>
              </g>
              {/* how many of the 36 pairs make this sum — the reason, on the lane */}
              {/* 22 units between a 25px baseline and a 20px one is not enough:
                  their boxes overlapped on all eleven lanes. */}
              <rect x={x - 32} y={BOT + 12} width={64} height={72} rx={9} fill="rgba(255,255,255,.08)" />
              <text x={x} y={BOT + 44} textAnchor="middle" fontSize={25} fontWeight={900} fill="#e2e8f0">{s}</text>
              <text x={x} y={BOT + 74} textAnchor="middle" fontSize={20} fontWeight={800}
                    fill={mine ? "#bfdbfe" : "#94a3b8"}>{WAYS[s]}/36</text>
              {/* tap target for the prediction */}
              {pick === null ? (
                <rect x={x - 34} y={TOP - 6} width={68} height={BOT - TOP + 96} fill="transparent"
                      style={{ cursor: "pointer" }} onClick={() => { setPick(s); playDing(); }}
                      onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setPick(s); playDing(); } }}
                      tabIndex={0} role="button" aria-label={`back the sum ${s}, which ${WAYS[s]} of 36 pairs make`} />
              ) : null}
            </g>
          );
        })}

        {/* the dice that just rolled */}
        {roll ? (
          <g key={rolls}>
            <Die x={1016} y={112} size={62} n={roll[0]} />
            <Die x={1090} y={112} size={62} n={roll[1]} />
            <text x={1078} y={210} textAnchor="middle" fontSize={30} fontWeight={900} fill="#fbbf24">
              {roll[0] + roll[1]}
            </text>
          </g>
        ) : null}
        <text x={1078} y={252} textAnchor="middle" fontSize={22} fontWeight={800} fill="#94a3b8">
          {rolls.toLocaleString()} roll{rolls === 1 ? "" : "s"}
        </text>

        {pick === null ? (
          <text x={600} y={694} textAnchor="middle" fontSize={27} fontWeight={900} fill="#fbbf24">
            Back a sum before the race starts.
          </text>
        ) : races > 0 ? (
          <g>
            <text x={96} y={676} fontSize={23} fontWeight={900} fill="#94a3b8">
              WINNERS SO FAR · {races} race{races === 1 ? "" : "s"}
            </text>
            {SUMS.map((sm, i) => {
              const n = tally[sm] ?? 0;
              return (
                <g key={sm}>
                  <text x={laneX(i)} y={676} textAnchor="middle" fontSize={24} fontWeight={900}
                        fill={n ? "#fbbf24" : "#3d4a63"}>{n}</text>
                  <rect x={laneX(i) - 20} y={686} width={40} height={7} rx={3.5} fill="#25324c" />
                  <rect x={laneX(i) - 20} y={686} width={Math.max(0, (n / Math.max(1, races)) * 40)} height={7} rx={3.5}
                        fill={sm === 7 ? "#fbbf24" : "#7f92b3"} />
                </g>
              );
            })}
          </g>
        ) : null}
      </BoardFrame>
    </SceneShell>
  );
}

/* ── scene: buildSpinner ────────────────────────────────────────────────────
 *  The child BUILDS a spinner to hit a target probability, then tests whether
 *  it behaves. Construction first, verification second — which is the order the
 *  maths actually goes in, and the opposite of every other board in this lesson,
 *  where a finished object was handed over and spun at them.
 *
 *  Twelve sectors, because twelve is the smallest count that makes 1/2, 1/3,
 *  1/4 and 1/6 all buildable, so the same board can ask for a target the child
 *  has to REDUCE rather than count straight off.
 */
function BuildSpinnerScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const SEG = config.segments ?? 12;
  const [num, den] = config.targetFraction ?? [1, 3];
  const need = Math.round((num / den) * SEG);
  const spins = config.trials ?? 300;

  const [on, setOn] = useState<number[]>([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [tested, setTested] = useState(false);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const built = on.length === need;
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const k = g(on.length, SEG) || 1;
  const reduced = on.length ? `${on.length / k}/${SEG / k}` : `0/${SEG}`;

  /* The test is a real run at the probability the CHILD built, not a scripted
     one: the whole claim is that the wheel they made behaves like the fraction
     they made, and a canned result would prove nothing. */
  const seq = useMemo(() => (built ? liveSequence(spins, need / SEG) : []), [built, spins, need, SEG]);
  const hits = seq.slice(0, shown).filter(Boolean).length;

  const test = () => {
    if (busy || !built || tested) return;
    setBusy(true);
    const dur = 2200, t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(spins); setBusy(false); setTested(true); playOrderComplete();
    };
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setShown(Math.max(1, Math.round(p * spins)));
      if (p < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400);
  };

  const C = { x: 372, y: 384, r: 214 };
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const seg = 360 / SEG;
  const arc = (a: number, b: number) => {
    const p = (d: number) => `${C.x + C.r * Math.cos(rad(d))} ${C.y + C.r * Math.sin(rad(d))}`;
    return `M ${C.x} ${C.y} L ${p(a)} A ${C.r} ${C.r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)} Z`;
  };

  const actions = tested ? (
    <>
      <span className="font-extrabold text-center" style={{ fontSize: 15, color: PB.good, maxWidth: 470 }}>
        Built {reduced}, spun {hits} of {spins}. That is what {reduced} looks like.
      </span>
      <button type="button" onClick={() => onSolved()}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        I have seen enough ✓
      </button>
    </>
  ) : (
    <>
      <span className="font-extrabold" style={{ fontSize: 15, color: built ? PB.good : PB.ink, alignSelf: "center", maxWidth: 300 }}>
        {/* This printed `Paint ${need - on.length} more`, i.e. it announced "Paint 4
          * more" before the child had touched anything — handing over the one
          * conversion the step exists to teach (1/3 of 12) — and then counted it
          * down for them. It also read "Paint -1 more" past the target. The big
          * n/12 readout beside the wheel is the feedback; this line only says
          * which direction to go. */}
        {built
          ? `That is ${num}/${den}. Now test it.`
          : on.length > need
            ? "That is too much blue. Take some off."
            : "Keep painting until the fraction is right."}
      </span>
      <button type="button" onClick={() => { setOn([]); setShown(0); }} disabled={busy || !on.length}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
        style={{ background: PB.card, color: PB.ink, padding: "11px 18px", fontSize: 15, border: `3px solid ${PB.line}` }}>
        Clear
      </button>
      <button type="button" onClick={test} disabled={busy || !built}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        Spin it {spins} times
      </button>
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={1200} h={720} label={`build a spinner where the chance of blue is ${num} over ${den}`}>
        <rect x={0} y={0} width={1200} height={720} fill="#f6f8fc" />
        <rect x={0} y={0} width={1200} height={92} fill={PB.ink} />
        <text x={40} y={60} fontSize={32} fontWeight={900} fill="#f8fafc">
          Build a spinner where P(blue) = {num}/{den}
        </text>

        {/* the wheel the child paints */}
        {Array.from({ length: SEG }, (_, i) => {
          const lit = on.includes(i);
          return (
            <path
              key={i} d={arc(i * seg, (i + 1) * seg)}
              fill={lit ? PB.blue : "#ffffff"} stroke={PB.ink} strokeWidth={3}
              style={{ cursor: tested ? "default" : "pointer", transition: "fill .16s" }}
              onClick={() => { if (busy || tested) return; setOn((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i]); playPlaceTopping(); }}
              onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !busy && !tested) { e.preventDefault(); setOn((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i]); } }}
              tabIndex={tested ? -1 : 0} role="checkbox" aria-checked={lit} aria-label={`sector ${i + 1} of ${SEG}`}
            />
          );
        })}
        <circle cx={C.x} cy={C.y} r={18} fill={PB.ink} />

        {/* what they have built, in the language of the lesson */}
        <text x={742} y={196} fontSize={26} fontWeight={900} fill={PB.sub} letterSpacing={0.6}>YOU HAVE BUILT</text>
        <text x={742} y={272} fontSize={72} fontWeight={900} fill={built ? PB.good : PB.ink}
              style={{ fontVariantNumeric: "tabular-nums" }}>{on.length}/{SEG}</text>
        {on.length && reduced !== `${on.length}/${SEG}` ? (
          <text x={742} y={318} fontSize={30} fontWeight={800} fill={PB.sub}>which is {reduced}</text>
        ) : null}
        {built ? <text x={742} y={360} fontSize={28} fontWeight={900} fill={PB.good}>✓ that is the target</text> : null}

        {/* the test */}
        {shown > 0 ? (
          <>
            <text x={742} y={444} fontSize={26} fontWeight={900} fill={PB.sub} letterSpacing={0.6}>AND WHEN YOU SPIN IT</text>
            <text x={742} y={516} fontSize={64} fontWeight={900} fill={PB.blue} style={{ fontVariantNumeric: "tabular-nums" }}>
              {hits} / {shown}
            </text>
            <text x={742} y={562} fontSize={30} fontWeight={800} fill={PB.ink}>
              {pct(hits, shown)} against {Math.round((need / SEG) * 100)}% built
            </text>
            <g transform="translate(742 592)">
              <rect x={0} y={0} width={396} height={26} rx={13} fill="#e2e8f0" />
              <rect x={0} y={0} width={Math.max(4, (hits / Math.max(1, shown)) * 396)} height={26} rx={13} fill={PB.blue} />
              <line x1={(need / SEG) * 396} y1={-8} x2={(need / SEG) * 396} y2={34} stroke={PB.warn} strokeWidth={4} />
              <text x={(need / SEG) * 396} y={54} textAnchor="middle" fontSize={21} fontWeight={900} fill={PB.warn}>built</text>
            </g>
          </>
        ) : (
          <text x={742} y={470} fontSize={25} fontWeight={800} fill={PB.sub}>
            {built ? "Spin it and see whether it behaves." : "Tap sectors to paint them blue."}
          </text>
        )}
      </BoardFrame>
    </SceneShell>
  );
}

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
        ) : config.scene === "race" ? (
          <RaceScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "buildSpinner" ? (
          <BuildSpinnerScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "inspector" ? (
          <InspectorScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "twoCompanies" ? (
          <TwoCompaniesScene key={resetKey} config={config} onSolved={solve} />
        ) : (
          <ComingSoon scene={config.scene} />
        )}
      </div>
    );
  },
);
