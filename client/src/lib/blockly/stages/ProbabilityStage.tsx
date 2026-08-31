/**
 * ProbabilityStage — the G7 "Is This Coin Lying to You?" board.
 *
 * One scene router, two direct-manipulation scenes, no Blockly. Modelled on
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
import { PB, pct, scriptedSequence, coldOpening, liveSequence, wilson95, hashSeed } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "buildSpinner" | "inspector";
  orderText?: string;
  /** buildSpinner: equal sectors, the target fractions to hit in order, and the
   *  spins each verification run makes. */
  segments?: number;
  targetFractions?: [number, number][];
  /** mystery mode: build the wheel FROM data instead of from a fraction. */
  evidence?: { spins: number; blue: number };
  trials?: number;
  /** inspector: the cabinets the child tests. `truth` is hidden from them.
   *  `coldOpen` makes an HONEST cabinet read far below its claim early. */
  cases?: {
    name: string;
    claim: number;
    truth: number;
    trials: number;
    lesson: string;
    coldOpen?: { window: number; hits: number };
  }[];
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
    const inside = lo <= claim && claim <= hi;
    /* One spin puts the claim inside a [0.2, 1] interval — "checks out" would be
     * a supported call at n = 1, and the whole level could be speed-run in four
     * spins with no red mark. Clearing a cabinet needs the interval to be
     * INFORMATIVE, not merely non-rejecting: width ≤ 0.30 is roughly forty spins,
     * which matches the lesson's own "no prize for being fast". Accusing still
     * only needs the claim outside the interval. */
    const informative = hi - lo <= 0.3;
    const supported = saidHonest ? inside && informative : !inside;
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
  /* Unclamped, the early rate (0% after the first NO WIN) drew the curve below
   * the chart, through the axis label, into the verdict zone. Clamping pegs it
   * visibly at the floor, which is also the honest read of an off-scale value. */
  const cy = (v: number) => CH.y + CH.h - ((Math.min(yBot, Math.max(yTop, v)) - yTop) / (yBot - yTop)) * CH.h;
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
          : last?.supported ? "Sound on the evidence ~"
          : last?.ok ? "Right answer, thin evidence ?" : "That call does not hold ✗"}
      </span>
      <button type="button" onClick={nextCase}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        {lastCase ? "All four judged ✓" : "Next cabinet →"}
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
        ✓ The claim checks out
      </button>
      <button type="button" onClick={() => callIt(false)} disabled={busy || spins === 0}
        className="rounded-2xl font-extrabold press-bounce disabled:opacity-40"
        style={{ background: "#b91c1c", color: "#fff", padding: "11px 20px", fontSize: 15, border: "none" }}>
        ✗ The claim does not hold
      </button>
    </>
  );

  return (
    <SceneShell orderText={config.orderText} actions={actions}>
      <BoardFrame w={1200} h={720} label={`inspecting ${kase.name}, which claims ${Math.round(claim * 100)} percent`}>
        {/* the same dusk carnival as the wheel levels: one world, three levels */}
        <defs>
          <linearGradient id="insp-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c1a4d" /><stop offset="70%" stopColor="#453061" /><stop offset="100%" stopColor="#241536" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="url(#insp-sky)" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${20 + i * 84} 12 l24 34 l24 -34 Z`} fill={["#f4b942", "#e2574c", "#3b82f6", "#22c55e"][i % 4]} opacity={0.75} />
        ))}
        <path d="M0 18 Q600 64 1200 18" fill="none" stroke="#f8e7c8" strokeWidth={4} opacity={0.5} />

        {/* case progress */}
        {cases.map((c, i) => (
          <g key={c.name}>
            <circle cx={60 + i * 34} cy={72} r={12}
                    fill={i < verdicts.length
                      ? (verdicts[i].ok && verdicts[i].supported ? PB.good
                        : verdicts[i].supported ? "#38bdf8"
                        : verdicts[i].ok ? PB.warn : "#b91c1c")
                      : i === idx ? PB.blue : "#33415a"} />
            {i < verdicts.length ? (
              <text x={60 + i * 34} y={79} textAnchor="middle" fontSize={16} fontWeight={900} fill="#fff">
                {verdicts[i].ok && verdicts[i].supported ? "✓" : verdicts[i].supported ? "~" : verdicts[i].ok ? "!" : "✗"}
              </text>
            ) : null}
          </g>
        ))}
        <text x={60 + cases.length * 34 + 12} y={79} fontSize={23} fontWeight={800} fill="#cbb8e6">
          cabinet {idx + 1} of {cases.length}
        </text>

        {/* ── the cabinet ─────────────────────────────────────────────── */}
        <rect x={62} y={96} width={470} height={470} rx={26} fill="#241536" stroke="#f4b942" strokeWidth={5} />
        <rect x={86} y={120} width={422} height={92} rx={14} fill={PB.warn} />
        <text x={297} y={158} textAnchor="middle" fontSize={26} fontWeight={900} fill="#3b2503">{kase.name}</text>
        <text x={297} y={193} textAnchor="middle" fontSize={30} fontWeight={900} fill="#3b2503">
          “WIN {Math.round(claim * 100)}% OF SPINS”
        </text>

        {/* the screen: the most recent result, big */}
        <rect x={104} y={238} width={386} height={196} rx={16} fill="#070d1a" stroke="#0b1120" strokeWidth={5} />
        {spins === 0 ? (
          <text x={297} y={348} textAnchor="middle" fontSize={26} fontWeight={800} fill="#94a3b8">press a spin button</text>
        ) : (
          <g key={spins}>
            <text x={297} y={330} textAnchor="middle" fontSize={64} fontWeight={900}
                  fill={seq[spins - 1] ? PB.warn : "#8b9cb8"} style={{ animation: "insp-pop .26s both" }}>
              {seq[spins - 1] ? "WIN" : "NO WIN"}
            </text>
            <text x={297} y={382} textAnchor="middle" fontSize={25} fontWeight={800} fill="#64748b">
              spin {spins.toLocaleString()} of {N.toLocaleString()}
            </text>
          </g>
        )}

        {/* the last 24 results, so a spin visibly DID something */}
        {(() => {
          const last = seq.slice(Math.max(0, spins - 24), spins);
          const x0 = 297 - (last.length * 15.6) / 2;
          return last.map((hit, i) => (
            <circle key={`${spins}-${i}`} cx={x0 + i * 15.6 + 7.8} cy={470} r={6.2}
                    fill={hit ? PB.warn : "#3d4a63"} />
          ));
        })()}
        {spins > 0 ? (
          <text x={297} y={514} textAnchor="middle" fontSize={23} fontWeight={800} fill="#94a3b8">{spins < 24 ? "your spins so far" : "the last 24 spins"}</text>
        ) : null}

        {/* ── the evidence ────────────────────────────────────────────── */}
        <Marla x={132} y={630} k={0.7} />
        <MarlaSays x={330} y={630} tail={-160} w={300}
                   line={!done ? "Your badge now. Your call."
                     : last?.ok && last.supported ? "Good call, inspector."
                     : last?.supported ? "Sound call. It hid well."
                     : "Your evidence disagrees."} />
        <text x={606} y={118} fontSize={25} fontWeight={900} fill="#94a3b8" letterSpacing={0.6}>THE EVIDENCE</text>
        <text x={1146} y={118} textAnchor="end" fontSize={34} fontWeight={900} fill="#f8fafc" style={{ fontVariantNumeric: "tabular-nums" }}>
          {spins > 0 ? `${wins.toLocaleString()} / ${spins.toLocaleString()}` : "·"}
        </text>
        {spins > 0 ? (
          <text x={1146} y={148} textAnchor="end" fontSize={24} fontWeight={900} fill="#7db7ff" style={{ fontVariantNumeric: "tabular-nums" }}>
            = {(rate * 100).toFixed(1)}%
          </text>
        ) : null}

        {/* chart frame + claim line */}
        <rect x={CH.x} y={CH.y} width={CH.w} height={CH.h} rx={12} fill="#1a1030" stroke="#4a3d7a" strokeWidth={3} />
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

          </>
        ) : null}
        <text x={CH.x} y={CH.y + CH.h + 26} fontSize={23} fontWeight={800} fill="#94a3b8">0 spins</text>
        <text x={CH.x + CH.w} y={CH.y + CH.h + 26} textAnchor="end" fontSize={23} fontWeight={800} fill="#94a3b8">
          {N.toLocaleString()} spins
        </text>

        {/* ── the verdict ─────────────────────────────────────────────── */}
        {!done ? (
          <g>
            <rect x={606} y={496} width={540} height={198} rx={16} fill="#1a1030" stroke="#4a3d7a" strokeWidth={3} />
            <text x={630} y={534} fontSize={22} fontWeight={900} fill="#cbb8e6" letterSpacing={0.6}>INSPECTOR'S NOTES</text>
            {spins > 0 ? (
              <>
                <text x={630} y={578} fontSize={24} fontWeight={800} fill="#e2e8f0">
                  Measured {(rate * 100).toFixed(1)}% against a claimed {Math.round(claim * 100)}%.
                </text>
                <text x={630} y={614} fontSize={24} fontWeight={800} fill="#e2e8f0">
                  Gap: {Math.abs(rate - claim) < 0.0005 ? "none" : `${(Math.abs(rate - claim) * 100).toFixed(1)} points`} · {spins.toLocaleString()} spins used
                </text>
                <text x={630} y={654} fontSize={22} fontWeight={800} fill="#94a3b8">
                  Could an honest game miss by this much?
                </text>
              </>
            ) : (
              <text x={630} y={578} fontSize={24} fontWeight={800} fill="#94a3b8">No evidence yet. Spin it.</text>
            )}
          </g>
        ) : null}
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
              /* The red header must not claim the evidence "said otherwise" when
               * it was merely too thin to say anything — the trap cabinet lands
               * there, and the header and body were contradicting each other. */
              const [vlo, vhi] = wilson95(wins, spins);
              const pointedWrong = last?.saidHonest ? !(vlo <= claim && claim <= vhi) : (vlo <= claim && claim <= vhi) && (vhi - vlo <= 0.3);
              const tone = last?.ok && last.supported
                  ? { bg: "#052e1a", ed: PB.good,  tx: PB.good,   head: "Verdict stands." }
                : last?.ok && !last.supported
                  ? { bg: "#3d2a06", ed: PB.warn,  tx: "#fcd34d", head: "Right answer. Not enough evidence yet." }
                : !last?.ok && last?.supported
                  ? { bg: "#0b2b3d", ed: "#38bdf8", tx: "#7dd3fc", head: "Sound call on what you had." }
                : pointedWrong
                  ? { bg: "#3b0d0d", ed: "#f87171", tx: "#fca5a5", head: "Your evidence points the other way." }
                  : { bg: "#3b0d0d", ed: "#f87171", tx: "#fca5a5", head: "Too thin to call. That was a guess." };
              return (
                <>
                  <rect x={606} y={496} width={540} height={198} rx={16} fill={tone.bg} stroke={tone.ed} strokeWidth={4} />
                  <text x={630} y={534} fontSize={27} fontWeight={900} fill={tone.tx}>{tone.head}</text>
                  <text x={630} y={570} fontSize={24} fontWeight={800} fill="#e2e8f0">
                    {truly ? `It really is ${Math.round(kase.truth * 100)}%.` : `It is really ${Math.round(kase.truth * 100)}%, not ${Math.round(claim * 100)}%.`}
                  </text>
                  {(() => {
                    /* Both blocks wrap; a fixed start for the lesson line collided
                     * with a three-line decided line (garbled overprint, caught on
                     * the c4 verdict shot). The lesson line now starts under
                     * however many lines the decided line took, and both strings
                     * are budgeted to end above the panel's 694 bottom. */
                    const decided = wrapSvg(`You decided after ${spins.toLocaleString()} spin${spins === 1 ? "" : "s"}${
                      last && !last.ok && last.supported ? ", and they pointed that way. More spins turn it."
                      : last && !last.supported ? ", which was not enough to say that."
                      : "."}`, 42);
                    const lessonY = 604 + decided.length * 26 + 8;
                    return (
                      <>
                        {decided.map((ln, i) => (
                          <text key={`d${i}`} x={630} y={604 + i * 26} fontSize={24} fontWeight={800} fill="#94a3b8">{ln}</text>
                        ))}
                        {wrapSvg(kase.lesson, 44).map((ln, i) => (
                          <text key={`l${i}`} x={630} y={lessonY + i * 22} fontSize={21} fontWeight={800} fill="#cbd5e1">{ln}</text>
                        ))}
                      </>
                    );
                  })()}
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

/* ── Marla, the fairground inspector ─────────────────────────────────────────
 *  One coded character across all three levels — the continuity every other
 *  shipped world has (Bella in the candy shop, the builder at the gorge) and
 *  this lesson never did. Flat vector, no generated art, no cost. She sets the
 *  Level 1 and 2 tasks and hands the badge over in Level 3. */
function Marla({ x, y, k = 1 }: { x: number; y: number; k?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <ellipse cx={0} cy={92} rx={40} ry={8} fill="#000" opacity={0.3} />
      {/* coat */}
      <path d="M-30 20 Q-34 88 -26 90 L26 90 Q34 88 30 20 Q16 8 0 8 Q-16 8 -30 20 Z" fill="#3b2d5c" stroke="#241536" strokeWidth={3} />
      <circle cx={0} cy={38} r={3.4} fill="#f4b942" />
      <circle cx={0} cy={56} r={3.4} fill="#f4b942" />
      {/* badge */}
      <circle cx={-16} cy={34} r={7.5} fill="#f4b942" stroke="#241536" strokeWidth={2} />
      <text x={-16} y={38} textAnchor="middle" fontSize={9} fontWeight={900} fill="#241536">★</text>
      {/* clipboard */}
      <rect x={16} y={40} width={22} height={30} rx={3} fill="#fdf2dc" stroke="#241536" strokeWidth={2.5} transform="rotate(8 27 55)" />
      <path d="M22 48 h12 M22 54 h12 M22 60 h8" stroke="#a68a5b" strokeWidth={2} transform="rotate(8 27 55)" />
      {/* head */}
      <circle cx={0} cy={-8} r={19} fill="#ffd9b3" stroke="#241536" strokeWidth={2.5} />
      <circle cx={-6.5} cy={-11} r={2} fill="#241536" />
      <circle cx={6.5} cy={-11} r={2} fill="#241536" />
      <path d="M-6 -1 q6 4.6 12 0" stroke="#241536" strokeWidth={2} fill="none" strokeLinecap="round" />
      <path d="M-10 -19 q3 -2.4 7 -1.6 M3 -20.6 q4 -0.8 7 1.6" stroke="#241536" strokeWidth={2} fill="none" strokeLinecap="round" />
      {/* cap */}
      <path d="M-19 -16 a19 19 0 0 1 38 0 l-2 -1 q-17 -7 -34 0 Z" fill="#241536" />
      <rect x={-21} y={-18} width={42} height={6} rx={3} fill="#f4b942" />
    </g>
  );
}

/** Marla's speech bubble, drawn OUTSIDE her scale group so its type stays at a
 *  legible size however small she is drawn. 16px at k=1 rendered ~11.6px on a
 *  tablet — under every floor this repo has fought for. */
function MarlaSays({ x, y, line, tail = 0, w = 260 }: { x: number; y: number; line: string; tail?: number; w?: number }) {
  return (
    <g>
      <rect x={x - w / 2} y={y - 44} width={w} height={44} rx={13} fill="#fdf6e8" stroke="#241536" strokeWidth={2.5} />
      <path d={`M${x + tail - 8} ${y - 1} l9 14 l5 -14 Z`} fill="#fdf6e8" stroke="#241536" strokeWidth={2} />
      <text x={x} y={y - 14} textAnchor="middle" fontSize={20} fontWeight={800} fill="#241536">{line}</text>
    </g>
  );
}

/* ── scene: buildSpinner ────────────────────────────────────────────────────
 *  Three wheels, three targets: 1/2, then 1/4, then 1/3 of twelve sectors. The
 *  child CONSTRUCTS each one and then verifies it with a live 200-spin run.
 *  One round was "paint until the label says stop"; three targets on the same
 *  twelve sectors force the reduction each time, which is the actual work.
 *  The board never says how many sectors a target needs — the big n/12 readout
 *  and its live reduction are the feedback. */
function BuildSpinnerScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const SEG = config.segments ?? 12;
  /* Two modes, one canvas. Fraction rounds hand the child a target like 1/4;
   * the EVIDENCE round hands them a record — "blue won 150 of 600 spins" — and
   * they must turn the data into a wheel themselves. Converting 150/600 into
   * sectors is the one computation an earlier audit found the lesson never asked
   * anyone to do. The board never does it for them. */
  const EV = config.evidence;
  const TARGETS: [number, number][] = EV
    ? [[Math.round((EV.blue / EV.spins) * SEG), SEG]]
    : config.targetFractions ?? [[1, 2], [1, 4], [1, 3]];
  const spins = config.trials ?? 200;

  const [round, setRound] = useState(0);
  const [on, setOn] = useState<number[]>([]);
  const [shown, setShown] = useState(0);
  const [busy, setBusy] = useState(false);
  const [tested, setTested] = useState(false);
  const [results, setResults] = useState<{ target: string; hits: number }[]>([]);
  const raf = useRef<number | null>(null);
  const guard = useRef<number | null>(null);
  useEffect(() => () => {
    if (raf.current) cancelAnimationFrame(raf.current);
    if (guard.current) window.clearTimeout(guard.current);
  }, []);

  const [num, den] = TARGETS[Math.min(round, TARGETS.length - 1)];
  const need = Math.round((num / den) * SEG);
  const lastRound = round >= TARGETS.length - 1;

  const built = on.length === need;
  const g = (a: number, b: number): number => (b ? g(b, a % b) : a);
  const k = g(on.length, SEG) || 1;
  const reduced = on.length ? `${on.length / k}/${SEG / k}` : `0/${SEG}`;

  /* A real run at the probability the CHILD built — a canned result would prove
     nothing about the wheel they made. */
  const seq = useMemo(() => (built ? liveSequence(spins, need / SEG) : []), [built, spins, need, SEG]);
  const hits = seq.slice(0, shown).filter(Boolean).length;

  const test = () => {
    if (busy || !built || tested) return;
    setBusy(true);
    const dur = 2000, t0 = performance.now();
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      if (raf.current) cancelAnimationFrame(raf.current);
      if (guard.current) window.clearTimeout(guard.current);
      setShown(spins); setBusy(false); setTested(true);
      setResults((r) => [...r, { target: `${num}/${den}`, hits: seq.filter(Boolean).length }]);
      playOrderComplete();
    };
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / dur);
      setShown(Math.max(1, Math.round(p * spins)));
      if (p < 1) { raf.current = requestAnimationFrame(tick); return; }
      finish();
    };
    raf.current = requestAnimationFrame(tick);
    guard.current = window.setTimeout(finish, dur + 400);   // rAF stops in a hidden tab
  };

  const nextWheel = () => {
    if (lastRound) { onSolved(); return; }
    setRound((r) => r + 1); setOn([]); setShown(0); setTested(false);
  };

  const C = { x: 372, y: 400, r: 210 };
  const rad = (d: number) => ((d - 90) * Math.PI) / 180;
  const seg = 360 / SEG;
  const arc = (a: number, b: number) => {
    const p = (d: number) => `${C.x + C.r * Math.cos(rad(d))} ${C.y + C.r * Math.sin(rad(d))} `;
    return `M ${C.x} ${C.y} L ${p(a)}A ${C.r} ${C.r} 0 ${b - a > 180 ? 1 : 0} 1 ${p(b)}Z`;
  };

  const actions = tested ? (
    <button type="button" onClick={nextWheel}
      className="rounded-2xl font-extrabold press-bounce"
      style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
      {lastRound ? "I have seen enough ✓" : "Next wheel →"}
    </button>
  ) : (
    <>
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
      <BoardFrame w={1200} h={720} label={EV
        ? `rebuild the wheel: blue won ${EV.blue} of ${EV.spins} spins`
        : `wheel ${round + 1} of ${TARGETS.length}: make the chance of blue ${num} over ${den}`}>
        <defs>
          <linearGradient id="bw-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c1a4d" /><stop offset="70%" stopColor="#6d3aa0" /><stop offset="100%" stopColor="#b0498b" />
          </linearGradient>
          <radialGradient id="bw-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.35" /><stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="url(#bw-sky)" />
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${20 + i * 84} 34 l24 34 l24 -34 Z`} fill={["#f4b942", "#e2574c", "#3b82f6", "#22c55e"][i % 4]} opacity={0.9} />
        ))}
        <path d="M0 40 Q600 86 1200 40" fill="none" stroke="#f8e7c8" strokeWidth={4} opacity={0.6} />
        <rect x={0} y={632} width={1200} height={88} fill="#241536" />
        <rect x={0} y={632} width={1200} height={5} fill="#4a3d7a" />
        <circle cx={C.x} cy={C.y} r={C.r + 60} fill="url(#bw-glow)" />
        <path d={`M${C.x - 74} 648 L${C.x - 30} ${C.y + 150} h60 L${C.x + 74} 648 h-34 L${C.x} ${C.y + 195} l-40 92 Z`}
              fill="#7c2d12" stroke="#241536" strokeWidth={4} />
        <rect x={C.x - 96} y={644} width={192} height={16} rx={8} fill="#f4b942" stroke="#241536" strokeWidth={3} />

        {/* wheel progress, top-left */}
        {EV ? null : TARGETS.map((t, i) => (
          <g key={i}>
            <circle cx={70 + i * 46} cy={104} r={16}
                    fill={i < results.length ? PB.good : i === round ? "#f4b942" : "rgba(255,255,255,.18)"} />
            <text x={70 + i * 46} y={111} textAnchor="middle" fontSize={20} fontWeight={900}
                  fill={i <= round || i < results.length ? "#241536" : "#cbb8e6"}>
              {i < results.length ? "✓" : i + 1}
            </text>
          </g>
        ))}
        <text x={EV ? 70 : 70 + TARGETS.length * 46 + 10} y={111} fontSize={23} fontWeight={800} fill="#e9d8ff">
          {EV ? "the wheel with no sign" : `wheel ${round + 1} of ${TARGETS.length}`}
        </text>

        {/* THE WHEEL (the hero, left) */}
        <g style={busy ? { transformBox: "view-box", transformOrigin: `${C.x}px ${C.y}px`, animation: "bw-whirl 2s cubic-bezier(.2,.8,.3,1) both" } : undefined}>
        <circle cx={C.x} cy={C.y} r={C.r + 26} fill="#241536" />
        <circle cx={C.x} cy={C.y} r={C.r + 18} fill="#7c2d12" stroke="#f4b942" strokeWidth={6} />
        {Array.from({ length: SEG }, (_, i) => {
          const lit = on.includes(i);
          return (
            <path
              key={i} d={arc(i * seg, (i + 1) * seg)}
              fill={lit ? PB.blue : i % 2 ? "#fbeccb" : "#fff9ec"} stroke="#7c2d12" strokeWidth={3}
              style={{ cursor: tested || busy ? "default" : "pointer", transition: "fill .16s" }}
              onClick={() => { if (busy || tested) return; setOn((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i]); playPlaceTopping(); }}
              onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && !busy && !tested) { e.preventDefault(); setOn((s) => s.includes(i) ? s.filter((x) => x !== i) : [...s, i]); } }}
              tabIndex={tested ? -1 : 0} role="checkbox" aria-checked={lit} aria-label={`sector ${i + 1} of ${SEG}`}
            />
          );
        })}
        {Array.from({ length: SEG }, (_, i) => (
          <circle key={i} cx={C.x + (C.r + 18) * Math.cos(rad(i * seg))} cy={C.y + (C.r + 18) * Math.sin(rad(i * seg))} r={5.5} fill="#f4b942" />
        ))}
        </g>
        <circle cx={C.x} cy={C.y} r={30} fill="#241536" stroke="#f4b942" strokeWidth={4} />
        <path d={`M${C.x} ${C.y - C.r - 40} l-17 30 h34 Z`} fill="#e2574c" stroke="#241536" strokeWidth={3}
              style={busy ? { transformBox: "fill-box", transformOrigin: "center", animation: "bw-wob .16s linear infinite" } : undefined} />
        {tested ? Array.from({ length: 14 }, (_, i) => {
          const a = (i / 14) * Math.PI * 2;
          return (
            <rect key={`c${i}`} x={C.x - 5} y={C.y - 5} width={10} height={10} rx={2}
                  fill={["#f4b942", "#e2574c", "#3b82f6", "#22c55e"][i % 4]}
                  style={{
                    ["--tx" as never]: `${Math.cos(a) * (150 + (i % 3) * 40)}px`,
                    ["--ty" as never]: `${Math.sin(a) * (120 + (i % 4) * 34) - 50}px`,
                    animation: `bw-pop .85s ease-out ${i * 22}ms both`,
                  } as React.CSSProperties} />
          );
        }) : null}
        <style>{`@keyframes bw-whirl { to { transform: rotate(1080deg) } }
@keyframes bw-wob { 0%,100% { transform: rotate(-5deg) } 50% { transform: rotate(5deg) } }
@keyframes bw-pop { from { transform: translate(0,0) scale(.3); opacity: 1 } to { transform: translate(var(--tx),var(--ty)) scale(1); opacity: 0 } }`}</style>

        {/* THE TASK CARD (the one place to read, right). Target on top, progress
          * under it. The old layout said "1/2" in three places and gave the
          * biggest type on screen to an empty counter. */}
        <rect x={640} y={140} width={506} height={296} rx={18} fill="#241536" stroke="#f4b942" strokeWidth={4} />
        {EV ? (
          <>
            <text x={893} y={186} textAnchor="middle" fontSize={25} fontWeight={900} fill="#f8e7c8">THE SIGN FELL OFF THIS WHEEL</text>
            <text x={893} y={232} textAnchor="middle" fontSize={30} fontWeight={900} fill="#f4b942">
              blue won {EV.blue.toLocaleString()} of {EV.spins.toLocaleString()} spins
            </text>
          </>
        ) : (
          <>
            <text x={893} y={186} textAnchor="middle" fontSize={25} fontWeight={900} fill="#f8e7c8">MAKE THE CHANCE OF BLUE</text>
            <text x={893} y={244} textAnchor="middle" fontSize={50} fontWeight={900} fill="#f4b942">{num} / {den}</text>
          </>
        )}
        {/* progress appears with the first tap — at first paint the card asks
          * ONE thing (the target) and the wheel is the only other actor */}
        {on.length > 0 || shown > 0 ? (<>
        <line x1={668} y1={272} x2={1118} y2={272} stroke="#4a3d7a" strokeWidth={3} />
        <text x={668} y={312} fontSize={22} fontWeight={900} fill="#cbb8e6" letterSpacing={0.6}>YOU HAVE BUILT</text>
        <text x={668} y={372} fontSize={48} fontWeight={900} fill={built ? "#7CE38B" : on.length > need ? "#f87171" : "#f8fafc"}
              style={{ fontVariantNumeric: "tabular-nums" }}>{on.length}/{SEG}</text>
        {on.length && reduced !== `${on.length}/${SEG}` ? (
          <text x={830} y={372} fontSize={30} fontWeight={800} fill="#e9d8ff">= {reduced}</text>
        ) : null}
        {built && !tested ? (
          <text x={668} y={414} fontSize={26} fontWeight={900} fill="#7CE38B">✓ that is the target</text>
        ) : on.length > need ? (
          <text x={668} y={414} fontSize={26} fontWeight={900} fill="#f87171">too much blue</text>
        ) : null}
        </>) : null}

        {/* SPIN RESULTS (appears only once there are any) */}
        {shown > 0 ? (
          <>
            <text x={640} y={496} fontSize={22} fontWeight={900} fill="#cbb8e6" letterSpacing={0.6}>WHEN YOU SPIN IT</text>
            <text x={640} y={550} fontSize={44} fontWeight={900} fill="#7db7ff" style={{ fontVariantNumeric: "tabular-nums" }}>
              {hits} / {shown}
            </text>
            <g transform="translate(640 576)">
              <rect x={0} y={0} width={430} height={24} rx={12} fill="rgba(255,255,255,.16)" />
              <rect x={0} y={0} width={Math.max(4, (hits / Math.max(1, shown)) * 430)} height={24} rx={12} fill={PB.blue} />
              <line x1={(need / SEG) * 430} y1={-8} x2={(need / SEG) * 430} y2={32} stroke="#f4b942" strokeWidth={4} />
              <text x={(need / SEG) * 430} y={54} textAnchor="middle" fontSize={20} fontWeight={900} fill="#f4b942">
                built {num}/{den}
              </text>
            </g>
          </>
        ) : null}

        {/* MARLA — the one voice. Everything she says tracks the state, so no
          * second hint line and no third message in the chrome bar. */}
        <Marla x={1140} y={556} />
        <MarlaSays x={1000} y={486} w={320} tail={132}
                   line={tested
                     ? (EV ? "Close to the record. Done." : "Close, never exact.")
                     : busy ? "Round and round it goes…"
                     : built ? "That is it. Spin it!"
                     : on.length > need ? "Too much blue. Take some off."
                     : on.length === 0
                       ? (EV ? "Read the record. Rebuild it." : "Tap sectors to paint them blue.")
                       : (EV ? `What is ${EV.blue} of ${EV.spins}, in twelfths?` : "Keep going to the target.")} />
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
        {config.scene === "buildSpinner" ? (
          <BuildSpinnerScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "inspector" ? (
          <InspectorScene key={resetKey} config={config} onSolved={solve} />
        ) : (
          <ComingSoon scene={config.scene} />
        )}
      </div>
    );
  },
);
