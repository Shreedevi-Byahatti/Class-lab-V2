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
import { PB, pct, scriptedSequence, coldOpening, liveSequence, wilson95, hashSeed } from "./probabilityEngine";

export type ProbabilityConfig = {
  scene: "race" | "buildSpinner" | "inspector";
  orderText?: string;
  /** race: steps to the summit. */
  toWin?: number;
  /** buildSpinner: equal sectors, the target fractions to hit in order, and the
   *  spins each verification run makes. */
  segments?: number;
  targetFractions?: [number, number][];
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

/** Pip layout per face, in cell offsets from the die centre. */
const PIP: Record<number, [number, number][]> = {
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
            <stop offset="0%" stopColor="#1e2a52" /><stop offset="55%" stopColor="#4a3d7a" /><stop offset="100%" stopColor="#c96f4a" />
          </linearGradient>
          <linearGradient id="rc-peak" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#39325f" /><stop offset="100%" stopColor="#241f42" />
          </linearGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="url(#rc-sky)" />
        {[...Array(12)].map((_, i) => (
          <circle key={i} cx={54 + i * 103} cy={44 + ((i * 37) % 70)} r={i % 3 ? 1.8 : 2.6} fill="#ffe9c9" opacity={0.7}
                  style={{ animation: `rc-twinkle ${2.2 + (i % 4) * 0.7}s ease-in-out ${i * 0.3}s infinite` }} />
        ))}
        {/* mountain range behind the lanes, summit band at the finish line */}
        <path d="M0 300 L150 130 L300 260 L470 90 L640 250 L810 120 L980 240 L1200 100 L1200 720 L0 720 Z"
              fill="url(#rc-peak)" opacity={0.85} />
        <path d="M420 128 L470 90 L520 128 Z M760 158 L810 120 L860 158 Z M1150 138 L1200 100 L1200 138 Z"
              fill="#efe6f7" opacity={0.9} />
        <style>{`@keyframes rc-twinkle { 0%,100%{opacity:.25} 50%{opacity:.85} }
@keyframes rc-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-4px)} }`}</style>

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
              {/* the climber: a small character in its lane hue, its sum on the pack */}
              <g style={{ transition: "transform .18s", animation: busy ? `rc-bob .6s ease-in-out ${i * 0.07}s infinite` : undefined }}
                 transform={`translate(0 ${climberY(pos[s]) - BOT})`}>
                {(() => {
                  const hue = lead ? "#fbbf24" : mine ? PB.blue : `hsl(${180 + i * 17} 38% 62%)`;
                  return (
                    <>
                      <ellipse cx={x} cy={BOT - 2} rx={16} ry={4.5} fill="#0b1120" opacity={0.35} />
                      <rect x={x - 13} y={BOT - 34} width={26} height={30} rx={11} fill={hue} stroke="#241f42" strokeWidth={2.5} />
                      <circle cx={x} cy={BOT - 42} r={11.5} fill="#ffd9b3" stroke="#241f42" strokeWidth={2.5} />
                      <circle cx={x - 4} cy={BOT - 44} r={1.7} fill="#241f42" />
                      <circle cx={x + 4} cy={BOT - 44} r={1.7} fill="#241f42" />
                      <path d={`M${x - 4} ${BOT - 39} q4 3.4 8 0`} stroke="#241f42" strokeWidth={1.7} fill="none" strokeLinecap="round" />
                      <path d={`M${x - 12} ${BOT - 50} a12 12 0 0 1 24 0 Z`} fill={hue} stroke="#241f42" strokeWidth={2.5} />
                      <rect x={x - 9} y={BOT - 28} width={18} height={15} rx={5} fill="#241f42" opacity={0.25} />
                      <text x={x} y={BOT - 16} textAnchor="middle" fontSize={15} fontWeight={900} fill="#fff">{s}</text>
                      {lead ? <path d={`M${x + 10} ${BOT - 58} v-16 l14 5 l-14 5`} stroke="#fbbf24" strokeWidth={3} fill="#fbbf24" /> : null}
                    </>
                  );
                })()}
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
 *  Three wheels, three targets: 1/2, then 1/4, then 1/3 of twelve sectors. The
 *  child CONSTRUCTS each one and then verifies it with a live 200-spin run.
 *  One round was "paint until the label says stop"; three targets on the same
 *  twelve sectors force the reduction each time, which is the actual work.
 *  The board never says how many sectors a target needs — the big n/12 readout
 *  and its live reduction are the feedback. */
function BuildSpinnerScene({ config, onSolved }: { config: ProbabilityConfig; onSolved: () => void }) {
  const SEG = config.segments ?? 12;
  const TARGETS: [number, number][] = config.targetFractions ?? [[1, 2], [1, 4], [1, 3]];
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
    <>
      <span className="font-extrabold text-center" style={{ fontSize: 15, color: PB.good, maxWidth: 430 }}>
        Built {num}/{den}, spun {hits} of {spins}. Close, never exact.
      </span>
      <button type="button" onClick={nextWheel}
        className="rounded-2xl font-extrabold press-bounce"
        style={{ background: PB.blue, color: "#fff", padding: "11px 22px", fontSize: 15, border: "none" }}>
        {lastRound ? "I have seen enough ✓" : "Next wheel →"}
      </button>
    </>
  ) : (
    <>
      <span className="font-extrabold" style={{ fontSize: 15, color: built ? PB.good : PB.ink, alignSelf: "center", maxWidth: 290 }}>
        {built ? `That is ${num}/${den}. Test it.` : on.length > need ? "Too much blue. Take some off." : "Paint until blue is the target."}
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
      <BoardFrame w={1200} h={720} label={`wheel ${round + 1} of ${TARGETS.length}: make the chance of blue ${num} over ${den}`}>
        <defs>
          <linearGradient id="bw-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2c1a4d" /><stop offset="70%" stopColor="#6d3aa0" /><stop offset="100%" stopColor="#b0498b" />
          </linearGradient>
          <radialGradient id="bw-glow" cx="0.5" cy="0.5" r="0.5">
            <stop offset="0%" stopColor="#ffd166" stopOpacity="0.35" /><stop offset="100%" stopColor="#ffd166" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect x={0} y={0} width={1200} height={720} fill="url(#bw-sky)" />
        {/* bunting */}
        {Array.from({ length: 14 }, (_, i) => (
          <path key={i} d={`M${20 + i * 84} 34 l24 34 l24 -34 Z`} fill={["#f4b942", "#e2574c", "#3b82f6", "#22c55e"][i % 4]} opacity={0.9} />
        ))}
        <path d="M0 40 Q600 86 1200 40" fill="none" stroke="#f8e7c8" strokeWidth={4} opacity={0.6} />
        <circle cx={C.x} cy={C.y} r={C.r + 60} fill="url(#bw-glow)" />

        {/* round chips */}
        {TARGETS.map((t, i) => (
          <g key={i}>
            <circle cx={70 + i * 46} cy={104} r={16}
                    fill={i < results.length ? PB.good : i === round ? "#f4b942" : "rgba(255,255,255,.18)"} />
            <text x={70 + i * 46} y={111} textAnchor="middle" fontSize={17} fontWeight={900}
                  fill={i <= round || i < results.length ? "#241536" : "#cbb8e6"}>
              {i < results.length ? "✓" : i + 1}
            </text>
          </g>
        ))}
        <text x={70 + TARGETS.length * 46 + 10} y={111} fontSize={23} fontWeight={800} fill="#e9d8ff">
          wheel {round + 1} of {TARGETS.length}
        </text>

        {/* the target, as a marquee sign */}
        <rect x={606} y={132} width={540} height={104} rx={18} fill="#241536" stroke="#f4b942" strokeWidth={5} />
        <text x={876} y={176} textAnchor="middle" fontSize={30} fontWeight={900} fill="#f8e7c8">MAKE THE CHANCE OF BLUE</text>
        <text x={876} y={222} textAnchor="middle" fontSize={44} fontWeight={900} fill="#f4b942">{num} / {den}</text>

        {/* the wheel: rim, pegs, sectors, pointer, hub */}
        <circle cx={C.x} cy={C.y} r={C.r + 26} fill="#241536" />
        <circle cx={C.x} cy={C.y} r={C.r + 18} fill="#7c2d12" stroke="#f4b942" strokeWidth={6} />
        {Array.from({ length: SEG }, (_, i) => {
          const lit = on.includes(i);
          return (
            <path
              key={i} d={arc(i * seg, (i + 1) * seg)}
              fill={lit ? PB.blue : i % 2 ? "#fdf2dc" : "#fff9ec"} stroke="#7c2d12" strokeWidth={3}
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
        <circle cx={C.x} cy={C.y} r={30} fill="#241536" stroke="#f4b942" strokeWidth={4} />
        <path d={`M${C.x} ${C.y - C.r - 40} l-17 30 h34 Z`} fill="#e2574c" stroke="#241536" strokeWidth={3} />

        {/* readout column */}
        <text x={640} y={306} fontSize={24} fontWeight={900} fill="#cbb8e6" letterSpacing={0.6}>YOU HAVE BUILT</text>
        <text x={640} y={378} fontSize={68} fontWeight={900} fill={built ? "#7CE38B" : "#f8fafc"}
              style={{ fontVariantNumeric: "tabular-nums" }}>{on.length}/{SEG}</text>
        {on.length && reduced !== `${on.length}/${SEG}` ? (
          <text x={640} y={422} fontSize={29} fontWeight={800} fill="#e9d8ff">which is {reduced}</text>
        ) : null}
        {built && !tested ? <text x={640} y={462} fontSize={27} fontWeight={900} fill="#7CE38B">✓ that is the target</text> : null}

        {shown > 0 ? (
          <>
            <text x={640} y={508} fontSize={24} fontWeight={900} fill="#cbb8e6" letterSpacing={0.6}>WHEN YOU SPIN IT</text>
            <text x={640} y={568} fontSize={54} fontWeight={900} fill="#7db7ff" style={{ fontVariantNumeric: "tabular-nums" }}>
              {hits} / {shown}
            </text>
            <g transform="translate(640 596)">
              <rect x={0} y={0} width={430} height={24} rx={12} fill="rgba(255,255,255,.16)" />
              <rect x={0} y={0} width={Math.max(4, (hits / Math.max(1, shown)) * 430)} height={24} rx={12} fill={PB.blue} />
              <line x1={(need / SEG) * 430} y1={-8} x2={(need / SEG) * 430} y2={32} stroke="#f4b942" strokeWidth={4} />
              <text x={(need / SEG) * 430} y={54} textAnchor="middle" fontSize={20} fontWeight={900} fill="#f4b942">
                built {num}/{den}
              </text>
            </g>
          </>
        ) : (
          <text x={640} y={508} fontSize={24} fontWeight={800} fill="#cbb8e6">
            {built ? "Now spin it and watch it behave." : "Tap sectors to paint them blue."}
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
        {config.scene === "race" ? (
          <RaceScene key={resetKey} config={config} onSolved={solve} />
        ) : config.scene === "buildSpinner" ? (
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
