import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * BridgeStage — "Bridge-Builder" (Grade-4 fractions). A direct-manipulation
 * SCENE ROUTER (like PizzaStage/TowerCrewGame): the child engages IN the stage.
 * Linear plank / number-line model (4.NF is number-line-centric); one engine
 * carries both chapters — cut (equal parts), compare (equivalence + size), span
 * (adding like fractions). Built to out-juice the tower: WebAudio SFX, plank
 * physics (drop→squash→dust), a walker who crosses on success, confetti, and a
 * living gorge.
 */
export type BridgeConfig = {
  scene?: "ambient" | "cut" | "compare" | "span";
  parts?: number;
  a?: { n: number; m?: number };
  b?: { n: number; m?: number };
  num?: number;
  den?: number;
  orderText?: string;
  /** sound on unless explicitly false (off in previews/tests). */
  sound?: boolean;
};

const NOOP: StageHandlers = {
  say: async () => {}, showCharacter: async () => {}, hideCharacter: async () => {},
  setBackground: async () => {}, showAnswerButtons: async () => false,
  bumpScore: () => {}, resetScore: () => {}, celebrate: async () => {},
};

// wood + world tokens
const WOOD = "#c58d4e", WOOD_D = "#7c4a1e", WOOD_L = "#e7c99b";
const CLIFF = "#7b5e3b", CLIFF_D = "#4c3a22", CLIFF_TOP = "#8f7047";
const OK = "#2e9e5b", HINT = "#b45309", INK = "#2a2a33", SUB = "#6b7280";
const CONFETTI = ["#e4572e", "#0e7c7b", "#7a4fa3", "#f5a623", "#3d7dca"];

// ── WebAudio SFX (mirrors TowerCrewGame's oscillator chime) ──────────────────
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
        cut:   { notes: [180, 140], type: "sawtooth", dur: 0.09 },
        thunk: { notes: [150], type: "triangle", dur: 0.14 },
        ding:  { notes: [660, 990], type: "triangle", dur: 0.2 },
        reach: { notes: [523, 659, 784, 1047], type: "triangle", dur: 0.26 },
        nope:  { notes: [160, 120], type: "square", dur: 0.16 },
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
@keyframes bs-drop { 0%{transform:translateY(-64px);opacity:0} 60%{transform:translateY(0);opacity:1} 75%{transform:scaleY(.82) scaleX(1.06)} 88%{transform:scaleY(1.05) scaleX(.98)} 100%{transform:scaleY(1) scaleX(1);opacity:1} }
@keyframes bs-dust { 0%{opacity:.75;transform:translateY(0) scale(.4)} 100%{opacity:0;transform:translateY(-10px) scale(1.5)} }
@keyframes bs-pop { 0%{transform:scale(.2);opacity:0} 60%{transform:scale(1.15)} 100%{transform:scale(1);opacity:1} }
@keyframes bs-glow { 0%,100%{filter:drop-shadow(0 0 0 rgba(46,158,91,0))} 50%{filter:drop-shadow(0 0 6px rgba(46,158,91,.8))} }
@keyframes bs-shake { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-5px)} 40%{transform:translateX(5px)} 60%{transform:translateX(-4px)} 80%{transform:translateX(3px)} }
@keyframes bs-confetti { 0%{transform:translateY(0) rotate(0);opacity:1} 100%{transform:translateY(120px) rotate(320deg);opacity:0} }
@keyframes bs-cloud { 0%{transform:translateX(0)} 100%{transform:translateX(30px)} }
@keyframes bs-bob { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-3px)} }
@keyframes bs-peek { 0%,100%{transform:translate(0,0) rotate(0)} 50%{transform:translate(3px,2px) rotate(4deg)} }
@keyframes bs-saw { 0%{transform:translateX(-6px) rotate(-6deg)} 50%{transform:translateX(6px) rotate(6deg)} 100%{transform:translateX(-6px) rotate(-6deg)} }
`;

function Frame({ children, sky = "linear-gradient(180deg,#dff0ff 0%,#eef7ff 52%,#fdf3e0 100%)" }: { children: React.ReactNode; sky?: string }) {
  return (
    <div className="relative w-full h-full flex items-center justify-center" style={{ background: sky }}>
      <style>{KEYFRAMES}</style>
      <svg viewBox="0 0 520 300" width="100%" height="100%" style={{ display: "block", maxHeight: "100%" }}>{children}</svg>
    </div>
  );
}

function Board({ text, tone = "ink" }: { text: string; tone?: "ink" | "ok" }) {
  return (
    <g>
      <rect x={18} y={12} width={484} height={36} rx={10} fill="#fff8ec" stroke="#e7d6b0" strokeWidth={1.6} />
      <text x={260} y={35} textAnchor="middle" fontSize={16} fontWeight={800} fill={tone === "ok" ? OK : INK}>{text}</text>
    </g>
  );
}

/** A little hard-hat builder (SVG), gently bobbing. Position is set by the outer
 *  group's transform ATTRIBUTE; the bob lives on an inner group's CSS transform,
 *  so the animation can't override (and reset to 0,0) the position. */
function Builder({ x, y, s = 1, cheer = false }: { x: number; y: number; s?: number; cheer?: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g style={{ animation: cheer ? "bs-bob .5s ease-in-out infinite" : "bs-bob 2.6s ease-in-out infinite" }}>
        <ellipse cx={0} cy={26} rx={12} ry={3} fill="rgba(0,0,0,.14)" />
        <rect x={-7} y={2} width={14} height={20} rx={5} fill="#e8853a" stroke="#b5641f" strokeWidth={1.4} />{/* vest */}
        <circle cx={0} cy={-6} r={9} fill="#f4c99a" stroke="#c98f52" strokeWidth={1} />{/* head */}
        <path d={`M-11 -8 Q0 -22 11 -8 Z`} fill="#f5c518" stroke="#c69a10" strokeWidth={1.2} />{/* hard hat */}
        <circle cx={-3} cy={-6} r={1.3} fill="#33261a" /><circle cx={3} cy={-6} r={1.3} fill="#33261a" />
        {cheer
          ? <><line x1={-7} y1={6} x2={-15} y2={-6} stroke="#e8853a" strokeWidth={4} strokeLinecap="round" /><line x1={7} y1={6} x2={15} y2={-6} stroke="#e8853a" strokeWidth={4} strokeLinecap="round" /></>
          : <><line x1={-7} y1={8} x2={-11} y2={16} stroke="#e8853a" strokeWidth={4} strokeLinecap="round" /><line x1={7} y1={8} x2={11} y2={16} stroke="#e8853a" strokeWidth={4} strokeLinecap="round" /></>}
      </g>
    </g>
  );
}

function Confetti({ show }: { show: boolean }) {
  if (!show) return null;
  return (
    <g>
      {Array.from({ length: 18 }).map((_, i) => {
        const x = 120 + (i * 280 / 18), delay = (i % 6) * 0.06, c = CONFETTI[i % CONFETTI.length];
        return <rect key={i} x={x} y={70} width={7} height={10} rx={1.5} fill={c} style={{ animation: `bs-confetti ${0.9 + (i % 4) * 0.15}s ${delay}s ease-in forwards`, transformOrigin: `${x + 3}px 75px` }} />;
      })}
    </g>
  );
}

/** ─── CUT: tap a plank to divide it into N equal parts (each 1/N). ─── */
function CutScene({ target, orderText, sfx, onSolved }: { target: number; orderText?: string; sfx: (k: "cut" | "ding") => void; onSolved: () => void }) {
  const [parts, setParts] = useState(1);
  const [sawAt, setSawAt] = useState<number | null>(null);
  const done = parts >= target;
  const X = 44, Y = 168, W = 432, H = 60;
  const segW = W / parts;
  const cut = () => {
    if (done) return;
    setParts((p) => {
      const np = Math.min(target, p + 1);
      setSawAt(X + segW * 1); // dust near the newest cut (approx)
      window.setTimeout(() => setSawAt(null), 300);
      if (np >= target) { sfx("ding"); window.setTimeout(onSolved, 420); } else sfx("cut");
      return np;
    });
  };
  return (
    <Frame>
      <Board text={done ? `${target} equal parts — each one is 1/${target}!` : orderText ?? `Tap the plank to cut it into ${target} equal parts`} tone={done ? "ok" : "ink"} />
      <Builder x={62} y={132} s={1.05} cheer={done} />
      {/* saw tool the child taps with */}
      {!done && <g transform={`translate(${X + W - 8} ${Y - 26})`}>
        <g style={{ animation: "bs-saw 1.6s ease-in-out infinite" }}>
          <rect x={-2} y={-2} width={26} height={7} rx={2} fill="#cfd4da" stroke="#8a939c" strokeWidth={1} />
          <rect x={22} y={-4} width={9} height={11} rx={2} fill="#7c4a1e" />
        </g>
      </g>}
      <g onClick={cut} style={{ cursor: done ? "default" : "pointer" }}>
        <rect x={X} y={Y} width={W} height={H} rx={8} fill={WOOD} stroke={WOOD_D} strokeWidth={3.5} style={done ? { animation: "bs-glow 1.4s ease-in-out infinite" } : undefined} />
        <line x1={X + 6} y1={Y + 18} x2={X + W - 6} y2={Y + 18} stroke={WOOD_L} strokeWidth={2} opacity={0.6} />
        {Array.from({ length: parts - 1 }).map((_, i) => (
          <line key={i} x1={X + segW * (i + 1)} y1={Y - 4} x2={X + segW * (i + 1)} y2={Y + H + 4} stroke={WOOD_D} strokeWidth={3} strokeLinecap="round" style={{ animation: "bs-pop .3s ease-out" }} />
        ))}
        {parts > 1 && Array.from({ length: parts }).map((_, i) => (
          <text key={i} x={X + segW * (i + 0.5)} y={Y + H / 2 + 6} textAnchor="middle" fontSize={parts > 6 ? 12 : 16} fontWeight={900} fill="#fff8ec" style={{ animation: "bs-pop .3s ease-out" }}>1/{parts}</text>
        ))}
      </g>
      {sawAt !== null && Array.from({ length: 4 }).map((_, i) => (
        <circle key={i} cx={sawAt + segW * (parts - 1) - 12 + i * 8} cy={Y - 2} r={3} fill={WOOD_L} style={{ animation: "bs-dust .3s ease-out forwards" }} />
      ))}
      <text x={260} y={264} textAnchor="middle" fontSize={13} fontWeight={700} fill={SUB}>{done ? "The whole plank is 1. Each equal piece is a unit fraction." : `so far: ${parts} part${parts > 1 ? "s" : ""}`}</text>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── COMPARE: two planks at real lengths; tap the longer, or "Same". ─── */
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
  const X = 74, W = 372, HB = 38;
  // On "same" success, both planks slide toward a shared centre line to show equal length.
  const slide = done && correct === "same";
  const rows: { key: "a" | "b"; f: { n: number; m?: number }; len: number; y: number }[] = [
    { key: "a", f: a, len: lenA, y: 96 },
    { key: "b", f: b, len: lenB, y: 168 },
  ];
  return (
    <Frame>
      <Board text={done ? (correct === "same" ? "Same length — they're equal!" : "Nice — you read the length, not the number!") : orderText ?? "Which plank is longer? (or Same?)"} tone={done ? "ok" : "ink"} />
      {rows.map((r) => (
        <g key={r.key} onClick={() => pick(r.key)} style={{ cursor: done ? "default" : "pointer", animation: wrong === r.key ? "bs-shake .5s" : undefined }} opacity={wrong === r.key ? 0.55 : 1}>
          <text x={46} y={r.y + HB / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={900} fill={HINT}>{r.f.m ?? 1}/{r.f.n}</text>
          <rect x={X} y={r.y} width={W} height={HB} rx={7} fill="#fff" stroke="#e0c9a0" strokeWidth={1.4} strokeDasharray="4 3" />
          <rect x={X} y={slide ? 132 : r.y} width={W * r.len} height={HB} rx={7} fill={done && (correct === r.key || correct === "same") ? OK : WOOD} stroke={WOOD_D} strokeWidth={3}
                style={{ transition: "y .5s cubic-bezier(.3,1.4,.5,1), fill .3s" }} opacity={slide ? 0.85 : 1} />
          {Array.from({ length: r.f.n - 1 }).map((_, i) => (
            <line key={i} x1={X + (W / r.f.n) * (i + 1)} y1={slide ? 132 : r.y} x2={X + (W / r.f.n) * (i + 1)} y2={(slide ? 132 : r.y) + HB} stroke="#e0c9a0" strokeWidth={1} style={{ transition: "y1 .5s, y2 .5s" }} />
          ))}
        </g>
      ))}
      <g onClick={() => pick("same")} style={{ cursor: done ? "default" : "pointer", animation: wrong === "same" ? "bs-shake .5s" : undefined }}>
        <rect x={196} y={228} width={128} height={36} rx={18} fill={done && correct === "same" ? OK : "#fff8ec"} stroke="#e7d6b0" strokeWidth={1.6} />
        <text x={260} y={251} textAnchor="middle" fontSize={14} fontWeight={800} fill={done && correct === "same" ? "#fff" : INK}>Same length</text>
      </g>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── SPAN: lay 1/den planks across the gorge to reach num/den EXACTLY. ─── */
function SpanScene({ num, den, orderText, sfx, onSolved }: { num: number; den: number; orderText?: string; sfx: (k: "thunk" | "reach" | "nope") => void; onSolved: () => void }) {
  const [laid, setLaid] = useState(0);
  const [over, setOver] = useState(false);
  const [crossing, setCrossing] = useState(false);
  const done = laid === num;
  const GX0 = 66, GX1 = 454, GW = GX1 - GX0;
  const unit = GW / den;
  const gapEnd = GX0 + unit * num;
  const deckY = 176, plankH = 20;
  const lay = () => {
    if (done) return;
    if (laid + 1 > num) { setOver(true); sfx("nope"); window.setTimeout(() => setOver(false), 560); return; }
    const nl = laid + 1;
    setLaid(nl); sfx("thunk");
    if (nl === num) { sfx("reach"); window.setTimeout(() => setCrossing(true), 260); window.setTimeout(onSolved, 700); }
  };
  return (
    <Frame sky="linear-gradient(180deg,#cfe8ff 0%,#e9f5ff 45%,#fdefd6 100%)">
      <Board text={done ? `It reaches! ${num}/${den} spans the gap.` : orderText ?? `Lay 1/${den} planks to span ${num}/${den} of the gap`} tone={done ? "ok" : "ink"} />
      {/* drifting clouds */}
      <g opacity={0.85} style={{ animation: "bs-cloud 9s ease-in-out infinite alternate" }}>
        <ellipse cx={150} cy={78} rx={26} ry={10} fill="#fff" /><ellipse cx={172} cy={72} rx={18} ry={9} fill="#fff" />
        <ellipse cx={370} cy={92} rx={22} ry={9} fill="#fff" opacity={0.9} />
      </g>
      {/* left + right cliffs (right starts at the target edge) */}
      <path d={`M0 ${deckY} L${GX0} ${deckY} L${GX0} 300 L0 300 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      <rect x={0} y={deckY - 6} width={GX0} height={6} fill={CLIFF_TOP} />
      <path d={`M${gapEnd} ${deckY} L520 ${deckY} L520 300 L${gapEnd} 300 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      <rect x={gapEnd} y={deckY - 6} width={520 - gapEnd} height={6} fill={CLIFF_TOP} />
      {/* river shimmer at the bottom of the gorge */}
      <rect x={GX0} y={286} width={gapEnd - GX0} height={8} fill="#5aa9d6" opacity={0.5} />
      {/* target dashed outline */}
      <rect x={GX0} y={deckY - plankH} width={unit * num} height={plankH} rx={4} fill="none" stroke={HINT} strokeWidth={1.6} strokeDasharray="5 4" />
      {/* 1/den tick scale */}
      {Array.from({ length: den + 1 }).map((_, i) => (
        <line key={i} x1={GX0 + unit * i} y1={deckY + 6} x2={GX0 + unit * i} y2={deckY + 12} stroke="#c9b085" strokeWidth={1} opacity={i <= num ? 1 : 0.35} />
      ))}
      {/* laid planks (each drops in) */}
      {Array.from({ length: laid }).map((_, i) => (
        <g key={i} style={{ animation: i === laid - 1 && !done ? "bs-drop .34s ease-out" : undefined, transformOrigin: `${GX0 + unit * (i + 0.5)}px ${deckY - plankH / 2}px` }}>
          <rect x={GX0 + unit * i + 1.5} y={deckY - plankH} width={unit - 3} height={plankH} rx={3} fill={done ? OK : WOOD} stroke={WOOD_D} strokeWidth={2} style={done ? { transition: "fill .3s" } : undefined} />
          <text x={GX0 + unit * (i + 0.5)} y={deckY - plankH / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={900} fill="#fff8ec">1/{den}</text>
        </g>
      ))}
      {/* dust puff under the newest plank */}
      {laid > 0 && !done && <g>{Array.from({ length: 3 }).map((_, i) => (
        <circle key={i} cx={GX0 + unit * (laid - 0.5) - 6 + i * 6} cy={deckY - 1} r={3} fill={WOOD_L} style={{ animation: "bs-dust .34s ease-out forwards" }} />
      ))}</g>}
      {/* the walker/builder: waits on the near cliff, walks across on success */}
      <g style={{ transform: `translateX(${crossing ? gapEnd - GX0 + 6 : 0}px)`, transition: "transform 1.1s ease-in-out" }}>
        <Builder x={GX0 - 24} y={deckY - plankH - 22} s={0.95} cheer={done} />
      </g>
      {/* running total + lay button */}
      <text x={260} y={232} textAnchor="middle" fontSize={15} fontWeight={800} fill={over ? "#c0392b" : INK}>{over ? "Too many — it won't fit!" : `laid: ${laid}/${den}  ·  need: ${num}/${den}`}</text>
      <g onClick={lay} style={{ cursor: done ? "default" : "pointer" }}>
        <rect x={196} y={250} width={128} height={38} rx={19} fill={done ? OK : "#3d7dca"} />
        <text x={260} y={274} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff">{done ? "Done!" : `+ lay 1/${den}`}</text>
      </g>
      <Confetti show={done} />
    </Frame>
  );
}

/** ─── AMBIENT: a calm, living gorge for the story rail (never gates). ─── */
function AmbientScene() {
  const GX0 = 66, GX1 = 454, deckY = 176, plankH = 16, laid = 5;
  return (
    <Frame sky="linear-gradient(180deg,#cfe8ff 0%,#e9f5ff 50%,#fdefd6 100%)">
      <circle cx={430} cy={64} r={22} fill="#ffdf80" opacity={0.9} />
      <g opacity={0.85} style={{ animation: "bs-cloud 9s ease-in-out infinite alternate" }}>
        <ellipse cx={150} cy={80} rx={26} ry={10} fill="#fff" /><ellipse cx={172} cy={74} rx={18} ry={9} fill="#fff" />
      </g>
      <path d={`M0 ${deckY} L${GX0} ${deckY} L${GX0} 300 L0 300 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      <path d={`M${GX1} ${deckY} L520 ${deckY} L520 300 L${GX1} 300 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      <rect x={GX0} y={286} width={GX1 - GX0} height={8} fill="#5aa9d6" opacity={0.5} />
      {Array.from({ length: laid }).map((_, i) => (
        <rect key={i} x={GX0 + ((GX1 - GX0) / 8) * i + 1.5} y={deckY - plankH} width={(GX1 - GX0) / 8 - 3} height={plankH} rx={3} fill={WOOD} stroke={WOOD_D} strokeWidth={2} />
      ))}
      <Builder x={GX0 - 22} y={deckY - plankH - 22} s={0.95} />
      <text x={260} y={262} textAnchor="middle" fontSize={14} fontWeight={700} fill={SUB}>The Bridge Crew — span every gap with fractions.</text>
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
