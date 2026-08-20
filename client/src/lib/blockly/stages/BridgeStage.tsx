import { forwardRef, useCallback, useImperativeHandle, useRef, useState } from "react";
import type { StageHandlers } from "../worker";
import type { MazeStageRef } from "./MazeStage";

/**
 * BridgeStage — "Bridge-Builder" (Grade-4 fractions). A SCENE ROUTER like
 * PizzaStage: the child engages IN the stage (tap to cut / compare / lay planks),
 * the stage IS the game. Linear plank/number-line model (4.NF is number-line-
 * centric), one engine carries both chapters:
 *   • "cut"     — tap a plank to cut it into N equal parts → each is 1/N.
 *   • "compare" — two planks at their real fractional lengths; tap the longer,
 *                 or "Same length!" when they're equivalent (1/2 = 2/4).
 *   • "span"    — lay 1/den planks across a gorge to span num/den EXACTLY; it
 *                 reaches (adds like denominators) — too few falls short, and
 *                 an extra can't fit. The "falls short" is the misconception WOW.
 * Solving a scene calls onWin + getResult "win".
 */
export type BridgeConfig = {
  scene?: "ambient" | "cut" | "compare" | "span";
  /** cut: target number of equal parts. */
  parts?: number;
  /** compare: two plank lengths m/n (unit fraction if m omitted). */
  a?: { n: number; m?: number };
  b?: { n: number; m?: number };
  /** span: reach num/den of the gorge, laying 1/den planks. */
  num?: number;
  den?: number;
  /** the instruction shown on the work board. */
  orderText?: string;
};

/** Required StageHandlers, all no-ops — a bridge scene is direct-manipulation,
 *  not worker-driven, so no block RPC ever calls these. */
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

// wood + world tokens (kept in-file; the polished art skin lands later)
const WOOD = "#c58d4e", WOOD_D = "#7c4a1e", WOOD_L = "#e7c99b";
const CLIFF = "#6f5636", CLIFF_D = "#4c3a22";
const OK = "#2e9e5b", HINT = "#b45309";
const INK = "#2a2a33", SUB = "#6b7280";

/** Frame: a fixed 520×280 SVG scene scaled to fit the container. */
function Frame({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full h-full flex items-center justify-center" style={{ background: "linear-gradient(180deg,#dff0ff 0%,#eef7ff 55%,#fdf3e0 100%)" }}>
      <svg viewBox="0 0 520 280" width="100%" height="100%" style={{ display: "block", maxHeight: "100%" }}>{children}</svg>
    </div>
  );
}

function Board({ text, tone = "ink" }: { text: string; tone?: "ink" | "ok" }) {
  return (
    <g>
      <rect x={20} y={14} width={480} height={34} rx={9} fill="#fff8ec" stroke="#e7d6b0" strokeWidth={1.6} />
      <text x={260} y={36} textAnchor="middle" fontSize={16} fontWeight={800} fill={tone === "ok" ? OK : INK}>{text}</text>
    </g>
  );
}

/** ─── CUT: tap a plank to divide it into N equal parts (each 1/N). ─── */
function CutScene({ target, orderText, onSolved }: { target: number; orderText?: string; onSolved: () => void }) {
  const [parts, setParts] = useState(1);
  const done = parts >= target;
  const cut = () => {
    if (done) return;
    setParts((p) => {
      const np = Math.min(target, p + 1);
      if (np >= target) window.setTimeout(onSolved, 380);
      return np;
    });
  };
  const X = 40, Y = 150, W = 440, H = 64;
  const segW = W / parts;
  return (
    <Frame>
      <Board text={done ? `${target} equal parts — each one is 1/${target}!` : orderText ?? `Tap the plank to cut it into ${target} equal parts`} tone={done ? "ok" : "ink"} />
      {/* the plank */}
      <g onClick={cut} style={{ cursor: done ? "default" : "pointer" }}>
        <rect x={X} y={Y} width={W} height={H} rx={8} fill={WOOD} stroke={WOOD_D} strokeWidth={3.5} />
        {/* wood grain */}
        <line x1={X + 6} y1={Y + 20} x2={X + W - 6} y2={Y + 20} stroke={WOOD_L} strokeWidth={2} opacity={0.6} />
        <line x1={X + 6} y1={Y + 44} x2={X + W - 6} y2={Y + 44} stroke={WOOD_D} strokeWidth={1.5} opacity={0.35} />
        {/* cut lines between equal parts */}
        {Array.from({ length: parts - 1 }).map((_, i) => (
          <line key={i} x1={X + segW * (i + 1)} y1={Y - 4} x2={X + segW * (i + 1)} y2={Y + H + 4} stroke={WOOD_D} strokeWidth={3} strokeLinecap="round" />
        ))}
        {/* per-part label once cut */}
        {parts > 1 && Array.from({ length: parts }).map((_, i) => (
          <text key={i} x={X + segW * (i + 0.5)} y={Y + H / 2 + 6} textAnchor="middle" fontSize={parts > 6 ? 12 : 16} fontWeight={900} fill="#fff8ec">1/{parts}</text>
        ))}
      </g>
      <text x={260} y={244} textAnchor="middle" fontSize={13} fontWeight={700} fill={SUB}>{done ? "The whole plank is 1. Cut it up and each piece is a unit fraction." : `so far: ${parts} part${parts > 1 ? "s" : ""}`}</text>
      {done && <text x={260} y={110} textAnchor="middle" fontSize={26}>✅</text>}
    </Frame>
  );
}

/** ─── COMPARE: two planks at real lengths; tap the longer, or "Same". ─── */
function CompareScene({ a, b, orderText, onSolved }: { a: { n: number; m?: number }; b: { n: number; m?: number }; orderText?: string; onSolved: () => void }) {
  const lenA = (a.m ?? 1) / a.n, lenB = (b.m ?? 1) / b.n;
  const correct: "a" | "b" | "same" = Math.abs(lenA - lenB) < 1e-9 ? "same" : lenA > lenB ? "a" : "b";
  const [done, setDone] = useState(false);
  const [wrong, setWrong] = useState<string | null>(null);
  const pick = (c: "a" | "b" | "same") => {
    if (done) return;
    if (c === correct) { setDone(true); window.setTimeout(onSolved, 420); }
    else { setWrong(c); window.setTimeout(() => setWrong(null), 620); }
  };
  const X = 60, W = 400, HB = 40;
  const rows: { key: "a" | "b"; f: { n: number; m?: number }; len: number; y: number }[] = [
    { key: "a", f: a, len: lenA, y: 92 },
    { key: "b", f: b, len: lenB, y: 160 },
  ];
  return (
    <Frame>
      <Board text={done ? (correct === "same" ? "Same length — they're equal!" : "Nice — you read the length, not the number!") : orderText ?? "Which plank is longer? (or Same?)"} tone={done ? "ok" : "ink"} />
      {rows.map((r) => (
        <g key={r.key} onClick={() => pick(r.key)} style={{ cursor: done ? "default" : "pointer" }} opacity={wrong === r.key ? 0.5 : 1}>
          <text x={40} y={r.y + HB / 2 + 6} textAnchor="middle" fontSize={17} fontWeight={900} fill={HINT}>{r.f.m ?? 1}/{r.f.n}</text>
          {/* full-length faint outline = the whole (1) */}
          <rect x={X} y={r.y} width={W} height={HB} rx={7} fill="#fff" stroke="#e0c9a0" strokeWidth={1.4} strokeDasharray="4 3" />
          {/* the actual plank at its fractional length */}
          <rect x={X} y={r.y} width={W * r.len} height={HB} rx={7} fill={done && (correct === r.key) ? OK : WOOD} stroke={WOOD_D} strokeWidth={3} />
          {/* unit divisions */}
          {Array.from({ length: r.f.n - 1 }).map((_, i) => (
            <line key={i} x1={X + (W / r.f.n) * (i + 1)} y1={r.y} x2={X + (W / r.f.n) * (i + 1)} y2={r.y + HB} stroke="#e0c9a0" strokeWidth={1} />
          ))}
        </g>
      ))}
      {/* "Same length" control */}
      <g onClick={() => pick("same")} style={{ cursor: done ? "default" : "pointer" }} opacity={wrong === "same" ? 0.5 : 1}>
        <rect x={196} y={224} width={128} height={34} rx={17} fill={done && correct === "same" ? OK : "#fff8ec"} stroke="#e7d6b0" strokeWidth={1.6} />
        <text x={260} y={246} textAnchor="middle" fontSize={14} fontWeight={800} fill={done && correct === "same" ? "#fff" : INK}>Same length</text>
      </g>
    </Frame>
  );
}

/** ─── SPAN: lay 1/den planks across the gorge to reach num/den EXACTLY. ─── */
function SpanScene({ num, den, orderText, onSolved }: { num: number; den: number; orderText?: string; onSolved: () => void }) {
  const [laid, setLaid] = useState(0);
  const [over, setOver] = useState(false);
  const done = laid === num;
  const lay = () => {
    if (done) return;
    if (laid + 1 > num) { setOver(true); window.setTimeout(() => setOver(false), 560); return; }
    const nl = laid + 1;
    setLaid(nl);
    if (nl === num) window.setTimeout(onSolved, 480);
  };
  // geometry: the crossing (0..1) spans GX0..GX1; the gap to fill is 0..num/den.
  const GX0 = 60, GX1 = 460, GW = GX1 - GX0;
  const unit = GW / den;                 // one 1/den plank
  const gapEnd = GX0 + unit * num;        // far edge of the gap (the target)
  const deckY = 150, plankH = 22;
  return (
    <Frame>
      <Board text={done ? `It reaches! ${num}/${den} spans the gap.` : orderText ?? `Lay 1/${den} planks to span ${num}/${den} of the gap`} tone={done ? "ok" : "ink"} />
      {/* left cliff */}
      <path d={`M0 ${deckY} L${GX0} ${deckY} L${GX0} 280 L0 280 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      {/* right cliff starts at the target edge */}
      <path d={`M${gapEnd} ${deckY} L520 ${deckY} L520 280 L${gapEnd} 280 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      {/* target dashed outline of the whole gap */}
      <rect x={GX0} y={deckY - plankH} width={unit * num} height={plankH} rx={4} fill="none" stroke={HINT} strokeWidth={1.6} strokeDasharray="5 4" />
      {/* faint 1/den tick scale under the gap */}
      {Array.from({ length: den + 1 }).map((_, i) => (
        <line key={i} x1={GX0 + unit * i} y1={deckY + 6} x2={GX0 + unit * i} y2={deckY + 12} stroke="#c9b085" strokeWidth={1} opacity={i <= num ? 1 : 0.35} />
      ))}
      {/* laid planks */}
      {Array.from({ length: laid }).map((_, i) => (
        <g key={i}>
          <rect x={GX0 + unit * i + 1.5} y={deckY - plankH} width={unit - 3} height={plankH} rx={3} fill={done ? OK : WOOD} stroke={WOOD_D} strokeWidth={2} />
          <text x={GX0 + unit * (i + 0.5)} y={deckY - plankH / 2 + 4} textAnchor="middle" fontSize={11} fontWeight={900} fill="#fff8ec">1/{den}</text>
        </g>
      ))}
      {/* the walker crosses on success */}
      <text x={done ? gapEnd - 10 : GX0 - 26} y={deckY - plankH - 6} textAnchor="middle" fontSize={22} style={{ transition: "all .5s" }}>🚶</text>
      {/* running total + lay button */}
      <text x={260} y={210} textAnchor="middle" fontSize={15} fontWeight={800} fill={over ? "#c0392b" : INK}>{over ? "Too many — it won't fit!" : `laid: ${laid}/${den}  ·  need: ${num}/${den}`}</text>
      <g onClick={lay} style={{ cursor: done ? "default" : "pointer" }}>
        <rect x={196} y={228} width={128} height={36} rx={18} fill={done ? OK : "#3d7dca"} />
        <text x={260} y={251} textAnchor="middle" fontSize={15} fontWeight={800} fill="#fff">{done ? "Done!" : `+ lay 1/${den}`}</text>
      </g>
    </Frame>
  );
}

/** ─── AMBIENT: a calm gorge with a half-built bridge + builder, for the story
 *  rail (never gates). Kept simple; the polished art skin lands later. ─── */
function AmbientScene({ done = 0 }: { done?: number }) {
  const GX0 = 60, GX1 = 460, GW = GX1 - GX0, deckY = 150, plankH = 18;
  const laid = Math.max(0, Math.min(8, done));
  return (
    <Frame>
      {/* sun */}
      <circle cx={430} cy={62} r={22} fill="#ffdf80" opacity={0.85} />
      {/* cliffs */}
      <path d={`M0 ${deckY} L${GX0} ${deckY} L${GX0} 280 L0 280 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      <path d={`M${GX1} ${deckY} L520 ${deckY} L520 280 L${GX1} 280 Z`} fill={CLIFF} stroke={CLIFF_D} strokeWidth={2} />
      {/* rope lines */}
      <path d={`M${GX0} ${deckY - 8} Q260 ${deckY + 24} ${GX1} ${deckY - 8}`} fill="none" stroke="#a9895f" strokeWidth={2} opacity={0.7} />
      {/* planks laid so far */}
      {Array.from({ length: laid }).map((_, i) => (
        <rect key={i} x={GX0 + (GW / 8) * i + 1.5} y={deckY - plankH} width={GW / 8 - 3} height={plankH} rx={3} fill={WOOD} stroke={WOOD_D} strokeWidth={2} />
      ))}
      <text x={GX0 - 24} y={deckY - plankH - 4} textAnchor="middle" fontSize={20}>👷</text>
      <text x={260} y={250} textAnchor="middle" fontSize={14} fontWeight={700} fill={SUB}>The Bridge Crew — span every gap with fractions.</text>
    </Frame>
  );
}

export const BridgeStage = forwardRef<MazeStageRef, { config: BridgeConfig; onWin?: () => void }>(
  function BridgeStage({ config, onWin }, ref) {
    const scene = config.scene ?? "span";
    const wonRef = useRef(false);
    const [resetKey, setResetKey] = useState(0);

    const solve = useCallback(() => {
      if (wonRef.current) return;
      wonRef.current = true;
      onWin?.();
    }, [onWin]);

    const reset = useCallback(() => {
      wonRef.current = false;
      setResetKey((k) => k + 1);
    }, []);

    useImperativeHandle(ref, () => ({
      handlers: NOOP,
      reset,
      getResult: () => (wonRef.current ? "win" : "running"),
    }), [reset]);

    return (
      <div className="relative w-full h-full overflow-hidden">
        {scene === "ambient" ? (
          <AmbientScene />
        ) : scene === "cut" ? (
          <CutScene key={resetKey} target={config.parts ?? 4} orderText={config.orderText} onSolved={solve} />
        ) : scene === "compare" ? (
          <CompareScene key={resetKey} a={config.a ?? { n: 2, m: 1 }} b={config.b ?? { n: 4, m: 2 }} orderText={config.orderText} onSolved={solve} />
        ) : (
          <SpanScene key={resetKey} num={config.num ?? 5} den={config.den ?? 8} orderText={config.orderText} onSolved={solve} />
        )}
      </div>
    );
  },
);
