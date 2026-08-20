import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * BridgeStage — "Bridge-Builder" (Grade-4 fractions). Direct-manipulation scene
 * router (like PizzaStage/TowerCrewGame): the child engages IN the stage. Linear
 * plank / number-line model; one engine carries both chapters — cut (equal
 * parts), compare (equivalence + size), span (adding like fractions).
 * Art is hand-drawn vector, leveled up: gradient rock cliffs + grass, a dawn sky
 * with sun, wood-grain planks, a river shimmer, and a rounded hard-hat builder.
 * WebAudio SFX + plank physics + a walker who crosses on success.
 */
export type BridgeConfig = {
  scene?: "ambient" | "cut" | "compare" | "span";
  parts?: number;
  a?: { n: number; m?: number };
  b?: { n: number; m?: number };
  num?: number;
  den?: number;
  orderText?: string;
  sound?: boolean;
};

const NOOP: StageHandlers = {
  say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
  setBackground: async () => {}, showAnswerButtons: async () => false,
  bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
};

const OK = "#2e9e5b", HINT = "#b45309", INK = "#2a2a33", SUB = "#6b7280";
const WOOD_D = "#7c4a1e", WOOD_L = "#f0d3a0";
const CONFETTI = ["#e4572e", "#0e7c7b", "#7a4fa3", "#f5a623", "#3d7dca"];

// ── WebAudio SFX (oscillator chime, mirrors TowerCrewGame) ───────────────────
function useSfx(on: boolean) {
  const ac = useRef<AudioContext | null>(null);
  useEffect(() => () => { ac.current?.close().catch(() => {}); }, []);
  return useCallback((kind: "cut" | "thunk" | "reach" | "ding" | "nope") => {
    if (!on) return;
    try {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!ac.current) ac.current = new Ctx();
      const a = ac.current;
      const spec: Record<string, { notes: number[]; type: OscillatorType; dur: number }> = {
        cut: { notes: [180, 140], type: "sawtooth", dur: 0.09 },
        thunk: { notes: [150], type: "triangle", dur: 0.14 },
        ding: { notes: [660, 990], type: "triangle", dur: 0.2 },
        reach: { notes: [523, 659, 784, 1047], type: "triangle", dur: 0.26 },
        nope: { notes: [160, 120], type: "square", dur: 0.16 },
      };
      const s = spec[kind];
      s.notes.forEach((f, i) => {
        const o = a.createOscillator(), g = a.createGain();
        o.type = s.type; o.frequency.value = f;
        const t = a.currentTime + i * 0.08;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(kind === "cut" || kind === "nope" ? 0.07 : 0.14, t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t + s.dur);
        o.connect(g); g.connect(a.destination); o.start(t); o.stop(t + s.dur + 0.02);
      });
    } catch { /* no audio */ }
  }, [on]);
}

const KEYFRAMES = `
@keyframes bs-drop { 0%{transform:translateY(-70px);opacity:0} 55%{transform:translateY(0);opacity:1} 72%{transform:scaleY(.82) scaleX(1.06)} 86%{transform:scaleY(1.04) scaleX(.99)} 100%{transform:scaleY(1) scaleX(1);opacity:1} }
@keyframes bs-dust { 0%{opacity:.7;transform:translateY(0) scale(.4)} 100%{opacity:0;transform:translateY(-12px) scale(1.6)} }
@keyframes bs-pop { 0%{transform:scale(.2);opacity:0} 60%{transform:scale(1.15)} 100%{transform:scale(1);opacity:1} }
@keyframes bs-glow { 0%,100%{filter:drop-shadow(0 0 0 rgba(46,158,91,0))} 50%{filter:drop-shadow(0 0 7px rgba(46,158,91,.85))} }
@keyframes bs-shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-5px)} 40%{transform:translateX(5px)} 60%{transform:translateX(-4px)} 80%{transform:translateX(3px)} }
@keyframes bs-confetti { 0%{transform:translateY(0) rotate(0);opacity:1} 100%{transform:translateY(130px) rotate(340deg);opacity:0} }
@keyframes bs-cloud { 0%{transform:translateX(0)} 100%{transform:translateX(34px)} }
@keyframes bs-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
@keyframes bs-saw { 0%{transform:translateX(-6px) rotate(-7deg)} 50%{transform:translateX(6px) rotate(7deg)} 100%{transform:translateX(-6px) rotate(-7deg)} }
@keyframes bs-shimmer { 0%,100%{opacity:.35} 50%{opacity:.7} }
`;

/** Shared gradient + filter palette (identical defs → duplicate ids across the
 *  four preview svgs resolve to the first, which is fine). */
function Defs() {
  return (
    <defs>
      <linearGradient id="bsSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#bfe4ff" /><stop offset="52%" stopColor="#e9f4ff" /><stop offset="100%" stopColor="#fdeccb" />
      </linearGradient>
      <radialGradient id="bsSun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stopColor="#fff4c2" /><stop offset="55%" stopColor="#ffe08a" stopOpacity="0.9" /><stop offset="100%" stopColor="#ffe08a" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="bsRock" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#9a7a52" /><stop offset="45%" stopColor="#7a5c39" /><stop offset="100%" stopColor="#553f27" />
      </linearGradient>
      <linearGradient id="bsGrass" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#8ecb5f" /><stop offset="100%" stopColor="#5b9a3e" />
      </linearGradient>
      <linearGradient id="bsRiver" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#9fd6f0" /><stop offset="100%" stopColor="#4f97c6" />
      </linearGradient>
      <linearGradient id="bsWood" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#e6b06a" /><stop offset="42%" stopColor="#cf9350" /><stop offset="100%" stopColor="#a56d31" />
      </linearGradient>
      <linearGradient id="bsWoodOk" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#5fc487" /><stop offset="100%" stopColor="#2e9e5b" />
      </linearGradient>
      <filter id="bsSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feDropShadow dx="0" dy="2" stdDeviation="2.2" floodColor="#3a2a12" floodOpacity="0.28" />
      </filter>
    </defs>
  );
}

function Frame({ children, sky = "url(#bsSky)" }: { children: React.ReactNode; sky?: string }) {
  return (
    <div className="relative w-full h-full flex items-center justify-center" style={{ background: "#eef7ff" }}>
      <style>{KEYFRAMES}</style>
      <svg viewBox="0 0 520 300" width="100%" height="100%" style={{ display: "block", maxHeight: "100%" }}>
        <Defs />
        <rect x={0} y={0} width={520} height={300} fill={sky} />
        {children}
      </svg>
    </div>
  );
}

function Board({ text, tone = "ink" }: { text: string; tone?: "ink" | "ok" }) {
  return (
    <g filter="url(#bsSoft)">
      <rect x={18} y={12} width={484} height={36} rx={11} fill="#fffaf0" stroke="#e7d6b0" strokeWidth={1.6} />
      <text x={260} y={35} textAnchor="middle" fontSize={16} fontWeight={800} fill={tone === "ok" ? OK : INK}>{text}</text>
    </g>
  );
}

function Sun({ cx = 452, cy = 66 }: { cx?: number; cy?: number }) {
  return (<g><circle cx={cx} cy={cy} r={46} fill="url(#bsSun)" /><circle cx={cx} cy={cy} r={18} fill="#fff2b0" /></g>);
}
function Cloud({ x, y, s = 1, drift = true }: { x: number; y: number; s?: number; drift?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={0.92} style={drift ? { animation: "bs-cloud 10s ease-in-out infinite alternate" } : undefined}>
      <ellipse cx={0} cy={6} rx={26} ry={11} fill="#fff" /><ellipse cx={18} cy={0} rx={17} ry={11} fill="#fff" /><ellipse cx={-16} cy={2} rx={14} ry={9} fill="#fff" />
    </g>
  );
}

/** A wood-grain plank: gradient body, top highlight, grain lines, nail dots. */
function Plank({ x, y, w, h, done = false, label }: { x: number; y: number; w: number; h: number; done?: boolean; label?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={4} fill={done ? "url(#bsWoodOk)" : "url(#bsWood)"} stroke={done ? "#1f7d45" : WOOD_D} strokeWidth={2} />
      <rect x={x + 2} y={y + 2} width={w - 4} height={2.4} rx={1.2} fill="#fff" opacity={0.35} />{/* top highlight */}
      {!done && w > 20 && <><path d={`M${x + 4} ${y + h * 0.42} q${w / 2} 3 ${w - 8} 0`} fill="none" stroke={WOOD_D} strokeWidth={0.8} opacity={0.3} />
        <path d={`M${x + 6} ${y + h * 0.68} q${w / 2} -2 ${w - 12} 0`} fill="none" stroke={WOOD_D} strokeWidth={0.7} opacity={0.22} /></>}
      {w > 26 && <><circle cx={x + 5} cy={y + h / 2} r={1.3} fill={WOOD_D} opacity={0.5} /><circle cx={x + w - 5} cy={y + h / 2} r={1.3} fill={WOOD_D} opacity={0.5} /></>}
      {label && <text x={x + w / 2} y={y + h / 2 + 4} textAnchor="middle" fontSize={w > 40 ? 12 : 10.5} fontWeight={900} fill="#fff8ec">{label}</text>}
    </g>
  );
}

/** A rock cliff with a grassy cap, striations, and moss at the gap edge.
 *  `side` shades the gap-facing edge for depth. */
function Cliff({ x0, x1, top, gapSide }: { x0: number; x1: number; top: number; gapSide: "left" | "right" | null }) {
  const w = x1 - x0;
  return (
    <g>
      <rect x={x0} y={top} width={w} height={300 - top} fill="url(#bsRock)" />
      {/* striations */}
      <path d={`M${x0 + 4} ${top + 22} q${w / 3} 5 ${w - 8} -2`} fill="none" stroke="#4a371f" strokeWidth={1.2} opacity={0.4} />
      <path d={`M${x0 + 8} ${top + 46} q${w / 3} -4 ${w - 14} 3`} fill="none" stroke="#4a371f" strokeWidth={1} opacity={0.3} />
      <circle cx={x0 + w * 0.35} cy={top + 34} r={2} fill="#3d2d19" opacity={0.35} />
      {/* grassy cap */}
      <rect x={x0} y={top - 8} width={w} height={11} rx={3} fill="url(#bsGrass)" />
      {Array.from({ length: Math.max(2, Math.floor(w / 26)) }).map((_, i) => (
        <path key={i} d={`M${x0 + 10 + i * 26} ${top - 7} l-2 -6 l4 0 z`} fill="#5b9a3e" />
      ))}
      {/* gap-edge shadow for depth */}
      {gapSide === "right" && <rect x={x0} y={top - 8} width={5} height={300 - top + 8} fill="#3a2a17" opacity={0.28} />}
      {gapSide === "left" && <rect x={x1 - 5} y={top - 8} width={5} height={300 - top + 8} fill="#3a2a17" opacity={0.28} />}
    </g>
  );
}

/** A rounded, friendly hard-hat builder. Position via the outer transform
 *  ATTRIBUTE; bob via an inner CSS group so the animation can't reset position. */
function Builder({ x, y, s = 1, cheer = false }: { x: number; y: number; s?: number; cheer?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g style={{ animation: cheer ? "bs-bob .5s ease-in-out infinite" : "bs-bob 2.8s ease-in-out infinite" }}>
        <ellipse cx={0} cy={30} rx={13} ry={3.2} fill="rgba(0,0,0,.16)" />
        {/* legs + boots */}
        <rect x={-6} y={18} width={5} height={9} rx={2} fill="#3f5871" /><rect x={1} y={18} width={5} height={9} rx={2} fill="#3f5871" />
        <ellipse cx={-4} cy={28} rx={4} ry={2.4} fill="#5a3b22" /><ellipse cx={4} cy={28} rx={4} ry={2.4} fill="#5a3b22" />
        {/* teal shirt */}
        <rect x={-8} y={3} width={16} height={17} rx={6} fill="#2f9e97" />
        {/* hi-vis vest with reflective stripes */}
        <path d="M-8 4 q8 5 16 0 l0 15 q-8 4 -16 0 z" fill="#f08a2c" stroke="#c1651a" strokeWidth={1} />
        <rect x={-8} y={9} width={16} height={2.4} fill="#ffe3a8" opacity={0.85} /><rect x={-2} y={4} width={2.4} height={15} fill="#ffe3a8" opacity={0.85} />
        {/* arms */}
        {cheer
          ? <><path d="M-7 6 Q-15 0 -15 -9" fill="none" stroke="#2f9e97" strokeWidth={4.5} strokeLinecap="round" /><path d="M7 6 Q15 0 15 -9" fill="none" stroke="#2f9e97" strokeWidth={4.5} strokeLinecap="round" /><circle cx={-15} cy={-10} r={2.6} fill="#f4c99a" /><circle cx={15} cy={-10} r={2.6} fill="#f4c99a" /></>
          : <><path d="M-7 7 Q-12 12 -11 17" fill="none" stroke="#2f9e97" strokeWidth={4.5} strokeLinecap="round" /><path d="M7 7 Q12 12 11 17" fill="none" stroke="#2f9e97" strokeWidth={4.5} strokeLinecap="round" /><circle cx={-11} cy={18} r={2.6} fill="#f4c99a" /><circle cx={11} cy={18} r={2.6} fill="#f4c99a" /></>}
        {/* head */}
        <circle cx={0} cy={-6} r={9.5} fill="#f6cea2" stroke="#d8a978" strokeWidth={0.8} />
        <circle cx={-4.5} cy={-3} r={1.8} fill="#f0a58a" opacity={0.6} /><circle cx={4.5} cy={-3} r={1.8} fill="#f0a58a" opacity={0.6} />{/* cheeks */}
        <circle cx={-3} cy={-6.5} r={1.4} fill="#33261a" /><circle cx={3} cy={-6.5} r={1.4} fill="#33261a" />
        <path d="M-3 -2 q3 3 6 0" fill="none" stroke="#9c5a3c" strokeWidth={1.2} strokeLinecap="round" />{/* smile */}
        {/* hard hat: dome + brim + ridge */}
        <path d="M-10 -9 q10 -13 20 0 z" fill="#f6c518" stroke="#c99a10" strokeWidth={1} />
        <rect x={-12} y={-10} width={24} height={3.4} rx={1.7} fill="#f6c518" stroke="#c99a10" strokeWidth={0.8} />
        <rect x={-1.4} y={-19} width={2.8} height={8} rx={1.2} fill="#e0ac10" />
      </g>
    </g>
  );
}

function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <g>
      {Array.from({ length: 20 }).map((_, i) => {
        const x = 110 + (i * 300 / 20), delay = (i % 6) * 0.05, c = CONFETTI[i % CONFETTI.length];
        return <rect key={i} x={x} y={64} width={7} height={11} rx={1.5} fill={c} style={{ animation: `bs-confetti ${0.9 + (i % 4) * 0.15}s ${delay}s ease-in forwards`, transformOrigin: `${x + 3}px 70px` }} />;
      })}
    </g>
  );
}

/** ─── CUT ─── */
function CutScene({ target, orderText, sfx, onSolved }: { target: number; orderText?: string; sfx: (k: "cut" | "ding") => void; onSolved: () => void }) {
  const [parts, setParts] = useState(1);
  const [dust, setDust] = useState(false);
  const done = parts >= target;
  const X = 44, Y = 172, W = 432, H = 56;
  const segW = W / parts;
  const cut = () => {
    if (done) return;
    setParts((p) => {
      const np = Math.min(target, p + 1);
      setDust(true); window.setTimeout(() => setDust(false), 320);
      if (np >= target) { sfx("ding"); window.setTimeout(onSolved, 420); } else sfx("cut");
      return np;
    });
  };
  return (
    <Frame>
      <Sun cx={468} cy={70} /><Cloud x={140} y={92} s={0.9} /><Cloud x={340} y={110} s={0.7} />
      <Board text={done ? `${target} equal parts. Each one is 1/${target}!` : orderText ?? `Tap the plank to cut it into ${target} equal parts`} tone={done ? "ok" : "ink"} />
      {/* work bench */}
      <rect x={30} y={Y + H} width={460} height={10} rx={4} fill="#a9784a" /><rect x={30} y={Y + H + 8} width={460} height={5} fill="#835a32" />
      <Builder x={70} y={Y - 40} s={1.1} cheer={done} />
      {!done && <g transform={`translate(${X + W - 10} ${Y - 22})`}>
        <g style={{ animation: "bs-saw 1.5s ease-in-out infinite" }}>
          <rect x={-1} y={-3} width={28} height={7} rx={2} fill="#dfe3e8" stroke="#8a939c" strokeWidth={1} />
          <path d={`M-1 4 l4 3 l4 -3 l4 3 l4 -3 l4 3 l4 -3`} fill="none" stroke="#b7bcc4" strokeWidth={1} />
          <rect x={26} y={-5} width={9} height={12} rx={2} fill="#7c4a1e" />
        </g>
      </g>}
      <g onClick={cut} style={{ cursor: done ? "default" : "pointer", animation: done ? "bs-glow 1.4s ease-in-out infinite" : undefined }} filter="url(#bsSoft)">
        <Plank x={X} y={Y} w={W} h={H} done={done} />
        {Array.from({ length: parts - 1 }).map((_, i) => (
          <line key={i} x1={X + segW * (i + 1)} y1={Y - 3} x2={X + segW * (i + 1)} y2={Y + H + 3} stroke={WOOD_D} strokeWidth={2.6} strokeLinecap="round" style={{ animation: "bs-pop .3s ease-out" }} />
        ))}
        {parts > 1 && Array.from({ length: parts }).map((_, i) => (
          <text key={i} x={X + segW * (i + 0.5)} y={Y + H / 2 + 5} textAnchor="middle" fontSize={parts > 6 ? 12 : 15} fontWeight={900} fill="#fff8ec" style={{ animation: "bs-pop .3s ease-out" }}>1/{parts}</text>
        ))}
      </g>
      {dust && Array.from({ length: 4 }).map((_, i) => (
        <circle key={i} cx={X + segW * (parts - 1) - 8 + i * 7} cy={Y - 2} r={3} fill={WOOD_L} style={{ animation: "bs-dust .32s ease-out forwards" }} />
      ))}
      <text x={260} y={272} textAnchor="middle" fontSize={13} fontWeight={700} fill={SUB}>{done ? "The whole plank is 1. Each equal piece is a unit fraction." : `so far: ${parts} part${parts > 1 ? "s" : ""}`}</text>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── COMPARE ─── */
function CompareScene({ a, b, orderText, sfx, onSolved }: { a: { n: number; m?: number }; b: { n: number; m?: number }; orderText?: string; sfx: (k: "ding" | "nope") => void; onSolved: () => void }) {
  const lenA = (a.m ?? 1) / a.n, lenB = (b.m ?? 1) / b.n;
  const correct: "a" | "b" | "same" = Math.abs(lenA - lenB) < 1e-9 ? "same" : lenA > lenB ? "a" : "b";
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const pick = (c: "a" | "b" | "same") => {
    if (done) return;
    if (c === correct) { setDone(true); sfx("ding"); window.setTimeout(onSolved, 520); }
    else { setWrong(c); sfx("nope"); window.setTimeout(() => setWrong(null), 640); }
  };
  const X = 74, W = 372, HB = 36;
  const slide = done && correct === "same";
  const rows: { key: "a" | "b"; f: { n: number; m?: number }; len: number; y: number }[] = [
    { key: "a", f: a, len: lenA, y: 98 }, { key: "b", f: b, len: lenB, y: 168 },
  ];
  return (
    <Frame>
      <Cloud x={130} y={78} s={0.8} /><Cloud x={380} y={96} s={0.6} />
      <Board text={done ? (correct === "same" ? "Same length. They're equal!" : "Nice! You read the length, not the number.") : orderText ?? "Which plank is longer? (or Same?)"} tone={done ? "ok" : "ink"} />
      {rows.map((r) => (
        <g key={r.key} onClick={() => pick(r.key)} style={{ cursor: done ? "default" : "pointer", animation: wrong === r.key ? "bs-shake .5s" : undefined }} opacity={wrong === r.key ? 0.55 : 1}>
          <text x={46} y={r.y + HB / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={900} fill={HINT}>{r.f.m ?? 1}/{r.f.n}</text>
          <rect x={X} y={r.y} width={W} height={HB} rx={7} fill="#fffdf8" stroke="#e0c9a0" strokeWidth={1.4} strokeDasharray="4 3" />
          <g style={{ transition: "transform .5s cubic-bezier(.3,1.4,.5,1)", transform: slide ? `translateY(${132 - r.y}px)` : "translateY(0)" }} filter="url(#bsSoft)">
            <Plank x={X} y={r.y} w={W * r.len} h={HB} done={done && (correct === r.key || correct === "same")} />
            {Array.from({ length: r.f.n - 1 }).map((_, i) => (
              <line key={i} x1={X + (W / r.f.n) * (i + 1)} y1={r.y} x2={X + (W / r.f.n) * (i + 1)} y2={r.y + HB} stroke={WOOD_D} strokeWidth={1.4} opacity={0.5} />
            ))}
          </g>
        </g>
      ))}
      <g onClick={() => pick("same")} style={{ cursor: done ? "default" : "pointer", animation: wrong === "same" ? "bs-shake .5s" : undefined }} filter="url(#bsSoft)">
        <rect x={196} y={230} width={128} height={36} rx={18} fill={done && correct === "same" ? OK : "#fffaf0"} stroke="#e7d6b0" strokeWidth={1.6} />
        <text x={260} y={253} textAnchor="middle" fontSize={14} fontWeight={800} fill={done && correct === "same" ? "#fff" : INK}>Same length</text>
      </g>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── SPAN ─── */
function SpanScene({ num, den, orderText, sfx, onSolved }: { num: number; den: number; orderText?: string; sfx: (k: "thunk" | "reach" | "nope") => void; onSolved: () => void }) {
  const [laid, setLaid] = useState(0);
  const [over, setOver] = useState(false);
  const [crossing, setCrossing] = useState(false);
  const done = laid === num;
  const GX0 = 74, GX1 = 446, GW = GX1 - GX0;
  const unit = GW / den, gapEnd = GX0 + unit * num, deckY = 182, plankH = 18, cliffTop = deckY;
  const lay = () => {
    if (done) return;
    if (laid + 1 > num) { setOver(true); sfx("nope"); window.setTimeout(() => setOver(false), 560); return; }
    const nl = laid + 1; setLaid(nl); sfx("thunk");
    if (nl === num) { sfx("reach"); window.setTimeout(() => setCrossing(true), 260); window.setTimeout(onSolved, 720); }
  };
  return (
    <Frame>
      <Sun cx={452} cy={62} /><Cloud x={150} y={84} s={0.95} /><Cloud x={360} y={104} s={0.7} />
      <Board text={done ? `It reaches! ${num}/${den} spans the gap.` : orderText ?? `Lay 1/${den} planks to span ${num}/${den} of the gap`} tone={done ? "ok" : "ink"} />
      {/* river at the bottom of the gorge */}
      <rect x={GX0 - 30} y={288} width={gapEnd - GX0 + 90} height={12} fill="url(#bsRiver)" />
      <path d={`M${GX0} 293 q40 3 90 0 t100 0`} fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.5} style={{ animation: "bs-shimmer 3s ease-in-out infinite" }} />
      {/* cliffs (right starts at the target edge) */}
      <Cliff x0={0} x1={GX0} top={cliffTop} gapSide="right" />
      <Cliff x0={gapEnd} x1={520} top={cliffTop} gapSide="left" />
      {/* target dashed outline + 1/den tick scale */}
      <rect x={GX0} y={deckY - plankH} width={unit * num} height={plankH} rx={4} fill="none" stroke={HINT} strokeWidth={1.6} strokeDasharray="5 4" />
      {Array.from({ length: den + 1 }).map((_, i) => (
        <line key={i} x1={GX0 + unit * i} y1={deckY + 4} x2={GX0 + unit * i} y2={deckY + 10} stroke="#efe0c4" strokeWidth={1} opacity={i <= num ? 0.9 : 0.3} />
      ))}
      {/* laid planks (each drops in) */}
      {Array.from({ length: laid }).map((_, i) => (
        <g key={i} filter="url(#bsSoft)" style={{ animation: i === laid - 1 && !done ? "bs-drop .34s ease-out" : undefined, transformOrigin: `${GX0 + unit * (i + 0.5)}px ${deckY - plankH / 2}px` }}>
          <Plank x={GX0 + unit * i + 1} y={deckY - plankH} w={unit - 2} h={plankH} done={done} label={`1/${den}`} />
        </g>
      ))}
      {laid > 0 && !done && Array.from({ length: 3 }).map((_, i) => (
        <circle key={i} cx={GX0 + unit * (laid - 0.5) - 6 + i * 6} cy={deckY - 1} r={3} fill={WOOD_L} style={{ animation: "bs-dust .34s ease-out forwards" }} />
      ))}
      {/* the walker: waits on the near cliff, walks across on success */}
      <g style={{ transform: `translateX(${crossing ? gapEnd - GX0 + 4 : 0}px)`, transition: "transform 1.1s ease-in-out" }}>
        <Builder x={GX0 - 22} y={deckY - plankH - 24} s={0.95} cheer={done} />
      </g>
      <text x={260} y={236} textAnchor="middle" fontSize={15} fontWeight={800} fill={over ? "#c0392b" : INK}>{over ? "Too many. It won't fit!" : `laid: ${laid}/${den}  ·  need: ${num}/${den}`}</text>
      <g onClick={lay} style={{ cursor: done ? "default" : "pointer" }} filter="url(#bsSoft)">
        <rect x={196} y={252} width={128} height={38} rx={19} fill={done ? OK : "#3d7dca"} />
        <text x={260} y={276} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff">{done ? "Done!" : `+ lay 1/${den}`}</text>
      </g>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── AMBIENT (story rail) ─── */
function AmbientScene() {
  const GX0 = 74, GX1 = 446, deckY = 182, plankH = 16, laid = 5;
  return (
    <Frame>
      <Sun cx={452} cy={62} /><Cloud x={150} y={84} s={0.95} /><Cloud x={350} y={104} s={0.7} />
      <rect x={GX0 - 30} y={288} width={GX1 - GX0 + 90} height={12} fill="url(#bsRiver)" />
      <path d={`M${GX0} 293 q40 3 90 0 t100 0`} fill="none" stroke="#fff" strokeWidth={1.4} opacity={0.5} style={{ animation: "bs-shimmer 3s ease-in-out infinite" }} />
      <Cliff x0={0} x1={GX0} top={deckY} gapSide="right" />
      <Cliff x0={GX1} x1={520} top={deckY} gapSide="left" />
      {Array.from({ length: laid }).map((_, i) => (
        <g key={i} filter="url(#bsSoft)"><Plank x={GX0 + ((GX1 - GX0) / 8) * i + 1} y={deckY - plankH} w={(GX1 - GX0) / 8 - 2} h={plankH} /></g>
      ))}
      <Builder x={GX0 - 20} y={deckY - plankH - 24} s={0.95} />
      <text x={260} y={264} textAnchor="middle" fontSize={14} fontWeight={700} fill={SUB}>The Bridge Crew. Span every gap with fractions.</text>
    </Frame>
  );
}

export const BridgeStage = forwardRef<MazeStageRef, { config: BridgeConfig; onWin?: () => void }>(
  function BridgeStage({ config, onWin }, ref) {
    const scene = config.scene ?? "span";
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);
    const sfx = useSfx(config.sound !== false && scene !== "ambient");
    const solve = useCallback(() => { if (wonRef.current) return; wonRef.current = true; onWin?.(); }, [onWin]);
    const reset = useCallback(() => { wonRef.current = false; setResetKey((k) => k + 1); }, []);
    useImperativeHandle(ref, () => ({ handlers: NOOP, reset, getResult: () => (wonRef.current ? "win" : "running") }), [reset]);

    return (
      <div className="relative w-full h-full overflow-hidden">
        {scene === "ambient" ? (
          <AmbientScene />
        ) : scene === "cut" ? (
          <CutScene key={resetKey} target={config.parts ?? 4} orderText={config.orderText} sfx={sfx} onSolved={solve} />
        ) : scene === "compare" ? (
          <CompareScene key={resetKey} a={config.a ?? { n: 2, m: 1 }} b={config.b ?? { n: 4, m: 2 }} orderText={config.orderText} sfx={sfx} onSolved={solve} />
        ) : (
          <SpanScene key={resetKey} num={config.num ?? 5} den={config.den ?? 8} orderText={config.orderText} sfx={sfx} onSolved={solve} />
        )}
      </div>
    );
  },
);
