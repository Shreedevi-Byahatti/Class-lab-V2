/* ── LessonDiagrams — coded, emoji-free teaching visuals for explainer slides.
 *  A slide opts in via `explainer.diagram: "<key>"` (schema-enumed); the card
 *  then renders the keyed component in place of the ✓ checklist. Visuals are
 *  drawn in code (SVG + the lesson's real sprite sheets) so they stay crisp at
 *  any size: each diagram is a FIXED design-space canvas sized to fit the
 *  4:3 fitbox floor (~512px of content width) and the whole card scales
 *  uniformly via the deck's contentScale — nothing inside ever rewraps or
 *  breaks. Add a diagram = add a component + registry line + schema enum.
 *
 *  Motion (V2.1): every diagram plays a ≤1.2s CSS-only entry sequence that
 *  animates the TEACHING beat (tiles drop into boxes, the old value ejects,
 *  kick paths flow, the lives X stamps) plus at most a couple of subtle idle
 *  loops. The deck remounts each slide per beat (key={safeIdx} in
 *  ConceptBeats), so entries re-fire on every visit for free. SVG groups
 *  animate with transform-box: fill-box (the PizzaStage idiom); there is
 *  deliberately no reduced-motion guard (house policy — the motion IS the
 *  lesson).
 *
 *  Shared palette mirrors the app: ink outlines, Blockly-family block colours
 *  (variables purple, loops orange, events yellow, sensor teal, shoot green).
 */
import type { ComponentType, CSSProperties, ReactNode } from "react";
import { FootballSprite, KEEPER_POSE, KEEPER_MIRA_POSE } from "@/lib/blockly/stages/footballScene";
import { FD, NL_COLORS } from "@/lib/fractions/FractionDiagrams";
import { useStore } from "@/store";

export const INK = "#2b3350";
export const OPEN_GREEN = "#2b8a3e";
export const COVER_RED = "#be2032";
export const BLOCK_PURPLE = "#8839ef";
export const LOOP_ORANGE = "#e8862f";
export const EVENT_YELLOW = "#d9a012";
export const SENSE_TEAL = "#0e9488";
const GRAY = "#64748b";
export const SUB = "#475069";

/**
 * The concept colors, brightened for legibility as text/tint on a DARK
 * celebration card (the diagram palette above is tuned for white-on-fill; on
 * a #101532 card those saturated fills read muddy). Keep the hue, lift the
 * value.
 */
export const CONCEPT_BRIGHT = {
  variables: "#b794f6",
  loops: "#f4a259",
  events: "#f2c94c",
  ifelse: "#2dd4bf",
} as const;

/**
 * A ClassLab pill on a dark card: a tinted fill + accent-color text + a thin
 * accent ring — the SAME language as the gold stat chips and the pale concept
 * icons, not a flat saturated swatch. `earned=false` renders the muted,
 * dashed "not yet" state. `color` is a 6-digit hex (alpha suffixes appended).
 */
export const CONCEPT_CHIP = (color: string, earned = true): CSSProperties =>
  earned
    ? { color, background: `${color}1f`, border: `1.5px solid ${color}59` }
    : { color: "rgba(255,255,255,0.4)", background: "rgba(255,255,255,0.05)", border: "1.5px dashed rgba(255,255,255,0.22)" };

/* ─── motion kit ─────────────────────────────────────────────────────────── */

const OVERSHOOT = "cubic-bezier(.34,1.56,.64,1)"; // the app's pop curve
const EASE = "cubic-bezier(.22,.8,.36,1)";

/** One keyframe set shared by every diagram (injected by <Frame>; duplicate
 *  <style> tags are harmless — one diagram mounts at a time). */
export const LD_KEYFRAMES = `
@keyframes ld-pop { 0% { opacity:0; transform:scale(.5) } 70% { opacity:1; transform:scale(1.08) } 100% { opacity:1; transform:scale(1) } }
@keyframes ld-rise { from { opacity:0; transform:translateY(9px) } to { opacity:1; transform:none } }
@keyframes ld-drop { 0% { opacity:0; transform:translateY(-16px) } 70% { opacity:1; transform:translateY(3px) } 100% { opacity:1; transform:none } }
@keyframes ld-flow { from { opacity:0; stroke-dashoffset:27 } to { opacity:1; stroke-dashoffset:0 } }
@keyframes ld-ants { to { stroke-dashoffset:-18 } }
@keyframes ld-stamp { 0% { opacity:0; transform:scale(2.1) } 100% { opacity:1; transform:scale(1) } }
@keyframes ld-fly { from { opacity:0; transform:translate(34px,30px) rotate(10deg) } to { opacity:1; transform:none } }
@keyframes ld-pulse { from { opacity:.35 } to { opacity:1 } }
@keyframes ld-wiggle { 0%,100% { transform:rotate(-6deg) } 50% { transform:rotate(8deg) } }
`;

/** Entry-animation style for an SVG group or HTML element. Pops/drops/stamps
 *  get the overshoot curve; everything else eases out. fill:both keeps the
 *  pre-delay state invisible. */
export function fx(name: string, delay: number, dur = 0.38): CSSProperties {
  const curve = name === "ld-pop" || name === "ld-drop" || name === "ld-stamp" ? OVERSHOOT : EASE;
  return {
    animation: `${name} ${dur}s ${curve} ${delay}s both`,
    transformBox: "fill-box",
    transformOrigin: "center",
  } as CSSProperties;
}

/* ─── primitives (exported for LessonInteractions reuse) ─────────────────── */

export function BlockPill({ x, y, w, label, color, h = 30, fs = 12.5 }: { x: number; y: number; w: number; label: string; color: string; h?: number; fs?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={h / 3.2} fill={color} />
      <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#ffffff">{label}</text>
    </>
  );
}

export function Tile({ cx, y, label, w = 36 }: { cx: number; y: number; label: string; w?: number }) {
  return (
    <>
      <rect x={cx - w / 2} y={y} width={w} height={21} rx={5} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
      <text x={cx} y={y + 15} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>{label}</text>
    </>
  );
}

/** Open cardboard box with a name plate; top edge of the flaps is y. */
export function CardBox({ cx, y, label }: { cx: number; y: number; label: string }) {
  const fx0 = cx - 42; // front-left
  return (
    <>
      <polygon points={`${fx0 + 4},${y + 20} ${fx0 + 12},${y} ${fx0 + 40},${y} ${fx0 + 42},${y + 20}`} fill="#d9a066" stroke="#8a5a2b" strokeWidth={1.5} />
      <polygon points={`${fx0 + 42},${y + 20} ${fx0 + 44},${y} ${fx0 + 72},${y} ${fx0 + 80},${y + 20}`} fill="#d9a066" stroke="#8a5a2b" strokeWidth={1.5} />
      <rect x={fx0} y={y + 20} width={84} height={30} rx={6} fill="#e9c69b" stroke="#8a5a2b" strokeWidth={2} />
      <rect x={cx - 28} y={y + 27} width={56} height={17} rx={4} fill="#ffffff" stroke="#8a5a2b" strokeWidth={1.2} />
      <text x={cx} y={y + 40} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{label}</text>
    </>
  );
}

export function HArrow({ x1, x2, y, color = GRAY }: { x1: number; x2: number; y: number; color?: string }) {
  // The head points the way the arrow TRAVELS. It used to be hard-coded to
  // point right, so an arrow drawn right-to-left (x2 < x1) carried a head
  // pointing back the way it came — which is how module 7's "the model does not
  // act, it ASKS" reply ended up pointing at the model instead of at your code.
  const dir = x2 >= x1 ? 1 : -1;
  return (
    <>
      <line x1={x1} y1={y} x2={x2 - 8 * dir} y2={y} stroke={color} strokeWidth={2.5} />
      <polygon points={`${x2},${y} ${x2 - 10 * dir},${y - 5} ${x2 - 10 * dir},${y + 5}`} fill={color} />
    </>
  );
}

export function VArrow({ x, y1, y2, color = GRAY }: { x: number; y1: number; y2: number; color?: string }) {
  return (
    <>
      <line x1={x} y1={y1} x2={x} y2={y2 - 8} stroke={color} strokeWidth={2.5} />
      <polygon points={`${x},${y2} ${x - 5},${y2 - 10} ${x + 5},${y2 - 10}`} fill={color} />
    </>
  );
}

export function Ball({ cx, cy, r = 10 }: { cx: number; cy: number; r?: number }) {
  return (
    <>
      <circle cx={cx} cy={cy} r={r} fill="#ffffff" stroke={INK} strokeWidth={1.8} />
      <circle cx={cx} cy={cy - r * 0.2} r={r * 0.26} fill={INK} />
      <circle cx={cx - r * 0.5} cy={cy + r * 0.4} r={r * 0.2} fill={INK} />
      <circle cx={cx + r * 0.5} cy={cy + r * 0.4} r={r * 0.2} fill={INK} />
    </>
  );
}

/** Small goal-net rectangle (grid) used by the mini scenes. */
export function NetPatch({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
  const vs = Math.floor(w / 16), hs = Math.floor(h / 14);
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={4} fill="#eef3fb" stroke={INK} strokeWidth={2} />
      {Array.from({ length: vs }, (_, i) => (
        <line key={`v${i}`} x1={x + (i + 1) * 16} y1={y} x2={x + (i + 1) * 16} y2={y + h} stroke="#ccd6ea" strokeWidth={1} />
      ))}
      {Array.from({ length: hs }, (_, i) => (
        <line key={`h${i}`} x1={x} y1={y + (i + 1) * 14} x2={x + w} y2={y + (i + 1) * 14} stroke="#ccd6ea" strokeWidth={1} />
      ))}
    </>
  );
}

export function TagPill({ cx, y, label, color, fs = 10.5 }: { cx: number; y: number; label: string; color: string; fs?: number }) {
  const w = label.length * fs * 0.62 + 18;
  return (
    <>
      <rect x={cx - w / 2} y={y} width={w} height={20} rx={10} fill={color} />
      <text x={cx} y={y + 14} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#ffffff">{label}</text>
    </>
  );
}

export function Caption({ cx, y, text, fs = 11.5 }: { cx: number; y: number; text: string; fs?: number }) {
  return <text x={cx} y={y} textAnchor="middle" fontSize={fs} fontWeight="700" fill={SUB}>{text}</text>;
}

/** A diagram's drawing surface. `w`/`h` are its NATURAL size — the size it wants
 *  when there is room — not a fixed one. It used to be `shrink-0` with a hard
 *  pixel width, which is safe only while every figure is narrower than every
 *  container it can land in; the moment one grew past that it overflowed and drew
 *  straight over its neighbours instead of scaling down. Capped by max-width and
 *  held to shape by aspect-ratio, so the SVG's own viewBox does the scaling and a
 *  narrow or portrait panel gets a smaller figure rather than a broken one. */
export function Frame({ w, h, children }: { w: number; h: number; children: ReactNode }) {
  return (
    // width:w (a DEFINITE basis) capped by max-width:100%. `width:100%` alone
    // collapses to 0 inside a shrink-to-fit parent such as `grid place-items-center`,
    // which is exactly what FigureSlide uses — the figure vanished rather than scaled.
    <div aria-hidden className="relative" style={{ width: w, maxWidth: "100%", aspectRatio: `${w} / ${h}` }}>
      <style>{LD_KEYFRAMES}</style>
      {children}
    </div>
  );
}

/* ─── step 1 · variables: two named boxes ────────────────────────────────── */

function VariableBoxesDiagram() {
  return (
    <Frame w={500} h={192}>
      <svg viewBox="0 0 500 192" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><BlockPill x={75} y={14} w={150} label="set power to 3" color={BLOCK_PURPLE} /></g>
        <g style={fx("ld-rise", 0.08)}><BlockPill x={280} y={14} w={140} label="set aim to left" color={BLOCK_PURPLE} /></g>
        <g style={fx("ld-rise", 0.18)}><VArrow x={150} y1={48} y2={66} /></g>
        <g style={fx("ld-rise", 0.24)}><VArrow x={350} y1={48} y2={66} /></g>
        <g style={fx("ld-pop", 0.18)}><CardBox cx={150} y={100} label="power" /></g>
        <g style={fx("ld-pop", 0.26)}><CardBox cx={350} y={100} label="aim" /></g>
        <g style={fx("ld-drop", 0.5, 0.45)}><Tile cx={150} y={70} label="3" /></g>
        <g style={fx("ld-drop", 0.62, 0.45)}><Tile cx={350} y={70} label="left" /></g>
        <g style={fx("ld-rise", 0.78)}><Caption cx={150} y={180} text="a NUMBER variable" /></g>
        <g style={fx("ld-rise", 0.84)}><Caption cx={350} y={180} text="a CHOICE variable" /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 2 · SET: put, replace, and shoot uses the box ─────────────────── */

function SetReplaceDiagram() {
  return (
    <Frame w={500} h={192}>
      <svg viewBox="0 0 500 192" width="100%" height="100%" className="absolute inset-0">
        {/* 1 · put */}
        <g style={fx("ld-rise", 0)}>
          <BlockPill x={24} y={16} w={132} label="set power to 3" color={BLOCK_PURPLE} fs={11.5} />
          <VArrow x={90} y1={50} y2={66} />
          <CardBox cx={90} y={100} label="power" />
        </g>
        <g style={fx("ld-drop", 0.22, 0.45)}><Tile cx={90} y={72} label="3" /></g>
        <g style={fx("ld-rise", 0.32)}><Caption cx={90} y={180} text="3 goes in" /></g>
        <g style={fx("ld-rise", 0.4)}><HArrow x1={172} x2={200} y={105} /></g>
        {/* 2 · replace — the 5 drops in, the 3 is pushed out */}
        <g style={fx("ld-rise", 0.45)}>
          <BlockPill x={198} y={16} w={132} label="set power to 5" color={BLOCK_PURPLE} fs={11.5} />
          <VArrow x={264} y1={50} y2={66} />
          <CardBox cx={264} y={100} label="power" />
        </g>
        <g style={fx("ld-drop", 0.62, 0.45)}><Tile cx={264} y={72} label="5" /></g>
        <g transform="rotate(-14 224 56)" opacity={0.7}>
          <g style={fx("ld-fly", 0.62, 0.5)}>
            <Tile cx={224} y={46} label="3" />
          </g>
        </g>
        <g style={fx("ld-stamp", 0.95, 0.3)}>
          <line x1={210} y1={48} x2={238} y2={66} stroke={COVER_RED} strokeWidth={2.5} />
          <line x1={238} y1={48} x2={210} y2={66} stroke={COVER_RED} strokeWidth={2.5} />
        </g>
        <g style={fx("ld-rise", 0.85)}><Caption cx={264} y={180} text="5 replaces 3" /></g>
        <g style={fx("ld-rise", 0.75)}><HArrow x1={346} x2={374} y={105} /></g>
        {/* 3 · shoot reads the box */}
        <g style={fx("ld-rise", 0.8)}><BlockPill x={385} y={16} w={90} label="shoot" color={OPEN_GREEN} /><VArrow x={430} y1={50} y2={70} /></g>
        <g style={fx("ld-pop", 0.98)}>
          <line x1={398} y1={112} x2={416} y2={104} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
          <line x1={396} y1={122} x2={414} y2={114} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
          <line x1={400} y1={132} x2={418} y2={124} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
          <Ball cx={438} cy={112} r={11} />
        </g>
        <g style={fx("ld-rise", 1.05)}><TagPill cx={430} y={140} label="kick power = 5" color={BLOCK_PURPLE} /><Caption cx={430} y={180} text="shoot uses the variable" /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 5 · loops: write once, runs three times, power climbs ─────────── */

function RepeatKicksDiagram() {
  return (
    <Frame w={500} h={154}>
      <svg viewBox="0 0 500 154" width="100%" height="100%" className="absolute inset-0">
        {/* the loop block (C-shape) */}
        <g style={fx("ld-rise", 0)}>
          <rect x={24} y={34} width={190} height={26} rx={8} fill={LOOP_ORANGE} />
          <text x={119} y={52} textAnchor="middle" fontSize={12.5} fontWeight="800" fill="#ffffff">repeat 3 times</text>
          <rect x={24} y={58} width={12} height={70} fill={LOOP_ORANGE} />
          <rect x={24} y={126} width={190} height={12} rx={6} fill={LOOP_ORANGE} />
        </g>
        <g style={fx("ld-rise", 0.14)}><BlockPill x={48} y={66} w={150} h={24} label="shoot" color={OPEN_GREEN} fs={11} /></g>
        <g style={fx("ld-rise", 0.24)}><BlockPill x={48} y={96} w={150} h={24} label="change power by 1" color={BLOCK_PURPLE} fs={11} /></g>
        {/* loop-back arc: draws in, then idles as marching ants — the "again" */}
        <path
          d="M 222 120 A 26 26 0 0 0 222 62" fill="none" stroke={LOOP_ORANGE} strokeWidth={2.5} strokeDasharray="4 3"
          style={{ animation: `ld-flow .5s ${EASE} .35s both, ld-ants 1.2s linear 1s infinite` }}
        />
        <g style={fx("ld-pop", 0.5, 0.3)}><polygon points="222,58 216,68 229,68" fill={LOOP_ORANGE} /></g>
        <g style={fx("ld-rise", 0.42)}><HArrow x1={244} x2={274} y={92} /></g>
        {/* three kicks, climbing */}
        {[0, 1, 2].map((i) => (
          <g key={i} style={fx("ld-pop", 0.55 + i * 0.18)}>
            <Caption cx={306} y={53 + i * 42} text={`kick ${i + 1}`} fs={10.5} />
            <Ball cx={348} cy={48 + i * 42} r={10} />
            <TagPill cx={412} y={38 + i * 42} label={`power ${i + 1}`} color={BLOCK_PURPLE} />
          </g>
        ))}
        <g style={fx("ld-pop", 0.82, 0.3)}><TagPill cx={470} y={59} label="+1" color={LOOP_ORANGE} fs={10} /></g>
        <g style={fx("ld-pop", 1.0, 0.3)}><TagPill cx={470} y={101} label="+1" color={LOOP_ORANGE} fs={10} /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 6 · the value matters: the green band on the power meter ──────── */

function ValueBandDiagram() {
  const cell = (n: number) => 150 - (n - 1) * 34;
  return (
    <Frame w={500} h={186}>
      <svg viewBox="0 0 500 186" width="100%" height="100%" className="absolute inset-0">
        {/* the meter, green band 2–4 */}
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n} style={fx("ld-rise", 0.04 * (n - 1))}>
            <rect x={38} y={cell(n)} width={30} height={26} rx={6}
              fill={n >= 2 && n <= 4 ? "#c9ecc4" : "#f6d5d8"} stroke={n >= 2 && n <= 4 ? OPEN_GREEN : COVER_RED} strokeWidth={1.6} />
            <text x={26} y={cell(n) + 18} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={SUB}>{n}</text>
          </g>
        ))}
        {/* power 5 → over the low bar */}
        <g style={fx("ld-rise", 0.3)}>
          <HArrow x1={76} x2={120} y={cell(5) + 13} />
          <rect x={286} y={36} width={100} height={5} rx={2.5} fill="#ffffff" stroke={INK} strokeWidth={1.4} />
        </g>
        <path d="M 130 30 Q 240 -6 330 24" fill="none" stroke={COVER_RED} strokeWidth={2} strokeDasharray="5 4"
          style={{ animation: `ld-flow .5s ${EASE} .45s both` }} />
        <g style={fx("ld-pop", 0.75)}><Ball cx={336} cy={22} r={9} /></g>
        <g style={fx("ld-rise", 0.82)}><TagPill cx={444} y={19} label="over the bar" color={COVER_RED} /></g>
        {/* power 3 → goal */}
        <g style={fx("ld-rise", 0.45)}>
          <HArrow x1={76} x2={120} y={cell(3) + 13} />
          <NetPatch x={286} y={78} w={100} h={44} />
        </g>
        <g style={fx("ld-pop", 0.66)}><Ball cx={336} cy={100} r={9} /></g>
        <g style={fx("ld-pop", 0.74, 0.3)}><TagPill cx={444} y={90} label="GOAL" color={OPEN_GREEN} /></g>
        {/* power 1 → too soft, caught */}
        <g style={fx("ld-rise", 0.6)}><HArrow x1={76} x2={120} y={cell(1) + 13} /></g>
        <g style={fx("ld-rise", 0.95)}><TagPill cx={444} y={153} label="too soft, caught" color={COVER_RED} /></g>
      </svg>
      {/* the keeper snatches the soft one (real sheet pose) */}
      <div className="absolute" style={{ left: 300, top: 122, zIndex: 10, ...fx("ld-pop", 0.85, 0.4) }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.caught} height={52} />
      </div>
    </Frame>
  );
}

/* ─── step 7 · events: the whistle runs your blocks ──────────────────────── */

function WhistleEventDiagram() {
  return (
    <Frame w={500} h={166}>
      <svg viewBox="0 0 500 166" width="100%" height="100%" className="absolute inset-0">
        {/* whistle */}
        <g style={fx("ld-pop", 0)}>
          <rect x={40} y={52} width={58} height={32} rx={16} fill="#f2c14e" stroke={INK} strokeWidth={2} />
          <rect x={94} y={60} width={24} height={13} rx={4} fill="#f2c14e" stroke={INK} strokeWidth={2} />
          <circle cx={52} cy={92} r={9} fill="none" stroke={INK} strokeWidth={2.4} />
          <circle cx={68} cy={68} r={5} fill={INK} />
        </g>
        {/* sound arcs: enter, then keep pulsing — the whistle keeps blowing */}
        <path d="M 126 48 A 14 14 0 0 1 126 84" fill="none" stroke={EVENT_YELLOW} strokeWidth={2.4}
          style={{ animation: `ld-rise .35s ${EASE} .15s both, ld-pulse .9s ease-in-out 1s infinite alternate` }} />
        <path d="M 134 40 A 24 24 0 0 1 134 92" fill="none" stroke={EVENT_YELLOW} strokeWidth={2.4}
          style={{ animation: `ld-rise .35s ${EASE} .22s both, ld-pulse .9s ease-in-out 1.15s infinite alternate` }} />
        <g style={fx("ld-rise", 0.2)}><Caption cx={80} y={122} text="the whistle blows" fs={10.5} /></g>
        <g style={fx("ld-rise", 0.28)}><HArrow x1={150} x2={176} y={92} /></g>
        {/* the hat rule with your kick inside */}
        <g style={fx("ld-rise", 0.34)}>
          <path d="M 186 56 Q 258 26 330 56 L 330 60 L 186 60 Z" fill={EVENT_YELLOW} />
          <rect x={186} y={58} width={144} height={26} rx={5} fill={EVENT_YELLOW} />
          <text x={258} y={76} textAnchor="middle" fontSize={11} fontWeight="800" fill="#ffffff">when the whistle blows</text>
        </g>
        <g style={fx("ld-rise", 0.46)}><BlockPill x={198} y={88} w={120} h={20} label="aim left" color={BLOCK_PURPLE} fs={10.5} /></g>
        <g style={fx("ld-rise", 0.56)}><BlockPill x={198} y={112} w={120} h={20} label="set power 3" color={BLOCK_PURPLE} fs={10.5} /></g>
        <g style={fx("ld-rise", 0.66)}><BlockPill x={198} y={136} w={120} h={20} label="shoot" color={OPEN_GREEN} fs={10.5} /></g>
        <g style={fx("ld-rise", 0.72)}><HArrow x1={342} x2={368} y={92} /></g>
        {/* it runs round after round */}
        <g style={fx("ld-rise", 0.76)}><NetPatch x={374} y={52} w={104} h={54} /></g>
        <g style={fx("ld-pop", 0.88)}><Ball cx={400} cy={80} r={9} /><Caption cx={400} y={126} text="round 1" fs={9.5} /></g>
        <g style={fx("ld-pop", 1.02)}><Ball cx={448} cy={68} r={9} /><Caption cx={448} y={126} text="round 2" fs={9.5} /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 8 · if / else: one question, two answers ──────────────────────── */

function IfElseForkDiagram() {
  return (
    <Frame w={500} h={202}>
      <svg viewBox="0 0 500 202" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-drop", 0, 0.45)}>
          <rect x={140} y={8} width={220} height={30} rx={15} fill={SENSE_TEAL} />
          <text x={250} y={28} textAnchor="middle" fontSize={12} fontWeight="800" fill="#ffffff">is the keeper on the left?</text>
        </g>
        <g style={fx("ld-rise", 0.22)}>
          <line x1={215} y1={40} x2={140} y2={62} stroke={OPEN_GREEN} strokeWidth={2.5} />
          <polygon points="134,64 146,60 142,70" fill={OPEN_GREEN} />
        </g>
        <g style={fx("ld-rise", 0.28)}>
          <line x1={285} y1={40} x2={360} y2={62} stroke={GRAY} strokeWidth={2.5} />
          <polygon points="366,64 354,60 358,70" fill={GRAY} />
        </g>
        <g style={fx("ld-pop", 0.3, 0.3)}><TagPill cx={158} y={38} label="YES" color={OPEN_GREEN} fs={10} /></g>
        <g style={fx("ld-pop", 0.36, 0.3)}><TagPill cx={342} y={38} label="NO" color={GRAY} fs={10} /></g>
        {/* YES: he IS left → the right side is open */}
        <g style={fx("ld-rise", 0.42)}><NetPatch x={55} y={70} w={150} h={68} /></g>
        <g style={fx("ld-rise", 0.48)}><NetPatch x={295} y={70} w={150} h={68} /></g>
        <path d="M 130 150 Q 165 120 185 96" fill="none" stroke={OPEN_GREEN} strokeWidth={2.2} strokeDasharray="5 4"
          style={{ animation: `ld-flow .45s ${EASE} .68s both` }} />
        <path d="M 370 150 Q 335 120 315 96" fill="none" stroke={OPEN_GREEN} strokeWidth={2.2} strokeDasharray="5 4"
          style={{ animation: `ld-flow .45s ${EASE} .76s both` }} />
        <g style={fx("ld-pop", 0.92)}><Ball cx={188} cy={92} r={9} /></g>
        <g style={fx("ld-pop", 1.0)}><Ball cx={312} cy={92} r={9} /></g>
        <g style={fx("ld-rise", 0.9)}><BlockPill x={75} y={148} w={110} h={26} label="aim right" color={BLOCK_PURPLE} fs={11.5} /></g>
        <g style={fx("ld-rise", 0.98)}><BlockPill x={315} y={148} w={110} h={26} label="aim left" color={BLOCK_PURPLE} fs={11.5} /></g>
        <g style={fx("ld-rise", 1.06)}><Caption cx={130} y={192} text="THEN branch" fs={10} /><Caption cx={370} y={192} text="ELSE branch" fs={10} /></g>
      </svg>
      <div className="absolute" style={{ left: 62, top: 82, zIndex: 10, ...fx("ld-pop", 0.56, 0.4) }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.set} height={54} />
      </div>
      <div className="absolute" style={{ left: 396, top: 82, zIndex: 10, ...fx("ld-pop", 0.62, 0.4) }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.set} height={54} />
      </div>
    </Frame>
  );
}

/* ─── step 10 · Mira: two branches cover all three corners ───────────────── */

function ElseCoversDiagram() {
  return (
    <Frame w={500} h={172}>
      <svg viewBox="0 0 500 172" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><NetPatch x={30} y={22} w={130} h={62} /><Caption cx={95} y={16} text="on the LEFT" fs={10} /></g>
        <g style={fx("ld-rise", 0.14)}><NetPatch x={185} y={22} w={130} h={62} /><Caption cx={250} y={16} text="in the MIDDLE" fs={10} /></g>
        <g style={fx("ld-rise", 0.28)}><NetPatch x={340} y={22} w={130} h={62} /><Caption cx={405} y={16} text="on the RIGHT" fs={10} /></g>
        {/* left case → aim right; the other two → ELSE → aim left */}
        <g style={fx("ld-rise", 0.55)}>
          <line x1={95} y1={90} x2={95} y2={128} stroke={OPEN_GREEN} strokeWidth={2.5} />
          <polygon points="95,134 90,124 100,124" fill={OPEN_GREEN} />
          <text x={110} y={114} fontSize={9.5} fontWeight="700" fill={OPEN_GREEN}>YES</text>
        </g>
        <g style={fx("ld-rise", 0.68)}>
          <line x1={250} y1={90} x2={330} y2={128} stroke={GRAY} strokeWidth={2.5} />
          <polygon points="335,131 323,129 329,120" fill={GRAY} />
          <text x={288} y={106} fontSize={9.5} fontWeight="700" fill={GRAY}>else</text>
        </g>
        <g style={fx("ld-rise", 0.78)}>
          <line x1={405} y1={90} x2={360} y2={128} stroke={GRAY} strokeWidth={2.5} />
          <polygon points="355,131 361,120 367,129" fill={GRAY} />
          <text x={392} y={106} fontSize={9.5} fontWeight="700" fill={GRAY}>else</text>
        </g>
        <g style={fx("ld-pop", 0.72)}><BlockPill x={40} y={136} w={110} h={26} label="aim right" color={BLOCK_PURPLE} fs={11.5} /></g>
        <g style={fx("ld-pop", 0.95)}><BlockPill x={290} y={136} w={110} h={26} label="aim left" color={BLOCK_PURPLE} fs={11.5} /></g>
      </svg>
      <div className="absolute" style={{ left: 40, top: 34, zIndex: 10, ...fx("ld-pop", 0.08, 0.35) }}>
        <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={48} />
      </div>
      <div className="absolute" style={{ left: 230, top: 34, zIndex: 10, ...fx("ld-pop", 0.22, 0.35) }}>
        <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={48} />
      </div>
      <div className="absolute" style={{ left: 426, top: 34, zIndex: 10, ...fx("ld-pop", 0.36, 0.35) }}>
        <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={48} />
      </div>
    </Frame>
  );
}

/* ─── step 11 · five lives ───────────────────────────────────────────────── */

function FiveLivesDiagram() {
  const slot = (x: number, y: number, empty = false) => (
    <rect x={x} y={y} width={34} height={26} rx={8}
      fill={empty ? "#ffffff" : "#c9ecc4"} stroke={empty ? COVER_RED : OPEN_GREEN}
      strokeWidth={1.8} strokeDasharray={empty ? "4 3" : undefined} />
  );
  return (
    <Frame w={500} h={150}>
      <svg viewBox="0 0 500 150" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}><text x={20} y={30} fontSize={11} fontWeight="800" fill={SUB} letterSpacing="0.08em">LIVES</text></g>
        {[0, 1, 2, 3, 4].map((i) => <g key={i} style={fx("ld-pop", 0.08 + i * 0.06, 0.3)}>{slot(84 + i * 44, 12)}</g>)}
        {[0, 1, 2, 3].map((i) => <g key={i} style={fx("ld-rise", 0.42 + i * 0.04, 0.3)}>{slot(84 + i * 44, 58)}</g>)}
        <g style={fx("ld-rise", 0.58, 0.3)}>{slot(84 + 4 * 44, 58, true)}</g>
        <g style={fx("ld-stamp", 0.72, 0.32)}>
          <line x1={264} y1={60} x2={290} y2={82} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />
          <line x1={290} y1={60} x2={264} y2={82} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />
        </g>
        <g style={fx("ld-rise", 0.82)}><TagPill cx={392} y={61} label="a save or a miss = −1" color={COVER_RED} /></g>
        <g style={fx("ld-rise", 0.95)}><TagPill cx={148} y={110} label="0 left: the final is lost" color={COVER_RED} /></g>
        <g style={fx("ld-rise", 1.05)}><TagPill cx={368} y={110} label="read her right, keep all five" color={OPEN_GREEN} /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 13 · AI as a tool: words in, kit out ──────────────────────────── */

function KitFlowDiagram() {
  return (
    <Frame w={500} h={170}>
      <svg viewBox="0 0 500 170" width="100%" height="100%" className="absolute inset-0">
        {/* your words */}
        <g style={fx("ld-rise", 0)}><rect x={20} y={26} width={150} height={112} rx={10} fill="#ffffff" stroke={INK} strokeWidth={1.6} /></g>
        <g style={fx("ld-rise", 0.14)}><text x={95} y={56} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"blue + gold"</text></g>
        <g style={fx("ld-rise", 0.24)}><text x={95} y={82} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"lightning stripes"</text></g>
        <g style={fx("ld-rise", 0.34)}><text x={95} y={108} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"star badge"</text></g>
        <g style={fx("ld-rise", 0.4)}><Caption cx={95} y={158} text="your words" /></g>
        <g style={fx("ld-rise", 0.36)}><HArrow x1={180} x2={208} y={82} /></g>
        {/* the computer draws — brush pops in, then keeps painting */}
        <g style={{ animation: `ld-pop .4s ${OVERSHOOT} .46s both, ld-wiggle 1.4s ease-in-out 1.1s infinite`, transformBox: "fill-box", transformOrigin: "70% 80%" } as CSSProperties}>
          <line x1={244} y1={30} x2={268} y2={54} stroke={INK} strokeWidth={5} strokeLinecap="round" />
          <polygon points="268,54 280,66 262,72 256,60" fill={EVENT_YELLOW} stroke={INK} strokeWidth={1.4} />
        </g>
        <g style={fx("ld-rise", 0.52)}><BlockPill x={212} y={70} w={124} h={28} label="the computer draws" color={BLOCK_PURPLE} fs={10.5} /></g>
        <g style={fx("ld-rise", 0.6)}><Caption cx={274} y={158} text="press Play" /></g>
        <g style={fx("ld-rise", 0.62)}><HArrow x1={344} x2={370} y={82} /></g>
        {/* your kit */}
        <g style={fx("ld-pop", 0.72, 0.4)}>
          <path d="M 400 42 L 425 30 L 450 42 L 466 58 L 452 70 L 452 128 Q 425 137 398 128 L 398 70 L 384 58 Z"
            fill="#dbeafe" stroke={INK} strokeWidth={2} />
        </g>
        <g style={fx("ld-rise", 0.9, 0.3)}>
          <rect x={396} y={84} width={58} height={8} rx={3} fill={EVENT_YELLOW} opacity={0.9} transform="rotate(-8 425 88)" />
          <rect x={396} y={100} width={58} height={8} rx={3} fill={EVENT_YELLOW} opacity={0.9} transform="rotate(-8 425 104)" />
        </g>
        <g style={fx("ld-pop", 1.0, 0.3)}>
          <path d="M 425 52 l 3.5 7.5 8 1 -5.8 5.6 1.4 8 -7.1 -3.8 -7.1 3.8 1.4 -8 -5.8 -5.6 8 -1 Z" fill={EVENT_YELLOW} stroke={INK} strokeWidth={1} />
        </g>
        <g style={fx("ld-rise", 1.02)}><Caption cx={425} y={158} text="your kit" /></g>
      </svg>
    </Frame>
  );
}

/* ─── step 3 · the aim CHOICE box beats the centre keeper ────────────────── */

function AimChoiceDiagram() {
  return (
    <Frame w={500} h={232}>
      <svg viewBox="0 0 500 232" width="100%" height="100%" className="absolute inset-0">
        {/* lane tints inside the goal mouth: sides open, centre covered */}
        <rect x="84" y="24" width="106" height="122" fill="rgba(43,138,62,0.08)" />
        <rect x="194" y="24" width="112" height="122" fill="rgba(190,32,50,0.10)" />
        <rect x="310" y="24" width="106" height="122" fill="rgba(43,138,62,0.08)" />
        {/* net */}
        {Array.from({ length: 14 }, (_, i) => (
          <line key={`v${i}`} x1={84 + i * 24} y1="24" x2={84 + i * 24} y2="146" stroke="#ccd6ea" strokeWidth="1" opacity="0.85" />
        ))}
        {Array.from({ length: 6 }, (_, i) => (
          <line key={`h${i}`} x1="84" y1={26 + i * 24} x2="416" y2={26 + i * 24} stroke="#ccd6ea" strokeWidth="1" opacity="0.85" />
        ))}
        {/* lane dividers */}
        <line x1="192" y1="26" x2="192" y2="146" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
        <line x1="308" y1="26" x2="308" y2="146" stroke="#94a3b8" strokeWidth="1.5" strokeDasharray="5 5" />
        {/* goal frame */}
        <rect x="78" y="18" width="344" height="6" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        <rect x="78" y="18" width="6" height="134" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        <rect x="416" y="18" width="6" height="134" rx="3" fill="#ffffff" stroke={INK} strokeWidth="1.5" />
        {/* goal line + grass strip */}
        <rect x="60" y="148" width="380" height="14" rx="7" fill="#dff0d8" />
        <line x1="66" y1="148" x2="434" y2="148" stroke="#b8d4ab" strokeWidth="2" />
        {/* lane words — no "centre": the aim box + tile occupy that slot, and
            the middle lane is already labelled by the covered pill + KOVA tag */}
        <g style={fx("ld-rise", 0.15)}><text x="135" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">left</text></g>
        <g style={fx("ld-rise", 0.25)}><text x="365" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">right</text></g>

        {/* the SET block feeding the box */}
        <g style={fx("ld-rise", 0.35)}>
          <rect x="18" y="196" width="138" height="30" rx="9" fill={BLOCK_PURPLE} />
          <text x="87" y="216" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#ffffff">set aim to left</text>
          <line x1="160" y1="211" x2="192" y2="211" stroke="#64748b" strokeWidth="2.5" />
          <polygon points="200,211 190,206 190,216" fill="#64748b" />
        </g>

        {/* the AIM box — open flaps, name plate, the choice tile dropping in */}
        <g style={fx("ld-rise", 0.42)}>
          <polygon points="212,196 220,176 248,176 250,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
          <polygon points="250,196 252,176 280,176 288,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
          <rect x="208" y="196" width="84" height="30" rx="6" fill="#e9c69b" stroke="#8a5a2b" strokeWidth="2" />
          <rect x="222" y="203" width="56" height="17" rx="4" fill="#ffffff" stroke="#8a5a2b" strokeWidth="1.2" />
          <text x="250" y="216" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>aim</text>
        </g>
        <g style={fx("ld-drop", 0.6, 0.45)}>
          <rect x="232" y="166" width="36" height="21" rx="5" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
          <text x="250" y="181" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={INK}>left</text>
        </g>

        {/* the kick follows the box: dashed path from the box to the OPEN side */}
        <path d="M 232 170 C 205 140, 180 122, 150 102" fill="none" stroke={OPEN_GREEN} strokeWidth="2.5" strokeDasharray="5 4"
          style={{ animation: `ld-flow .5s ${EASE} .85s both` }} />
        <g style={fx("ld-pop", 1.0, 0.3)}><polygon points="146,96 158,100 150,110" fill={OPEN_GREEN} /></g>
        {/* ball in the open-left net */}
        <g style={fx("ld-pop", 1.08)}>
          <circle cx="134" cy="88" r="10" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
          <circle cx="134" cy="86" r="2.6" fill={INK} />
          <circle cx="129" cy="92" r="2" fill={INK} />
          <circle cx="139" cy="92" r="2" fill={INK} />
        </g>
      </svg>

      {/* the real Kova sprite, planted in the centre lane (art continuity with
          the stage the child plays two clicks later) */}
      <div className="absolute" style={{ left: 210, top: 48, zIndex: 10, ...fx("ld-pop", 0.05, 0.4) }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.centre} height={100} />
      </div>
      <div
        className="absolute rounded-full font-extrabold text-white"
        style={{ left: 250, top: 142, transform: "translateX(-50%)", zIndex: 20, background: "rgba(30,36,60,0.85)", fontSize: 9.5, padding: "1.5px 8px", letterSpacing: "0.05em", animation: `ld-rise .35s ${EASE} .2s both` }}
      >
        KOVA
      </div>

      {/* lane verdict pills */}
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 135, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px", animation: `ld-drop .4s ${OVERSHOOT} .3s both` }}>
        open
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 250, top: 28, transform: "translateX(-50%)", zIndex: 20, background: COVER_RED, fontSize: 10, padding: "2px 9px", animation: `ld-drop .4s ${OVERSHOOT} .38s both` }}>
        covered
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 365, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px", animation: `ld-drop .4s ${OVERSHOOT} .46s both` }}>
        open
      </div>
    </Frame>
  );
}

/* ─── step 6 · the qualifier: best-of-5 vs the Rivals, low bar ───────────── */

function QualifierBoardDiagram() {
  const pip = (x: number, y: number, tone: "you" | "rival") => (
    <rect x={x} y={y} width={30} height={22} rx={7}
      fill={tone === "you" ? "#eef7ee" : "#fdf1f2"} stroke={tone === "you" ? OPEN_GREEN : COVER_RED} strokeWidth={1.7} strokeDasharray="4 3" />
  );
  return (
    <Frame w={500} h={205}>
      <svg viewBox="0 0 500 205" width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          <rect x={60} y={8} width={380} height={30} rx={10} fill={INK} />
          <text x={250} y={28} textAnchor="middle" fontSize={13} fontWeight={800} fill="#ffe066" letterSpacing="0.12em">THE QUALIFIER · BEST OF 5</text>
        </g>
        {/* your five kicks vs theirs */}
        <g style={fx("ld-rise", 0.18)}><text x={78} y={72} textAnchor="end" fontSize={12} fontWeight={800} fill={SUB}>YOU</text></g>
        {[0, 1, 2, 3, 4].map((i) => <g key={i} style={fx("ld-pop", 0.24 + i * 0.05, 0.3)}>{pip(92 + i * 40, 56, "you")}</g>)}
        <g style={fx("ld-rise", 0.3)}><TagPill cx={392} y={57} label="score 4 to be sure" color={OPEN_GREEN} fs={10} /></g>
        <g style={fx("ld-rise", 0.42)}><text x={78} y={112} textAnchor="end" fontSize={12} fontWeight={800} fill={SUB}>RIVALS</text></g>
        {[0, 1, 2, 3, 4].map((i) => <g key={i} style={fx("ld-pop", 0.48 + i * 0.05, 0.3)}>{pip(92 + i * 40, 96, "rival")}</g>)}
        <g style={fx("ld-rise", 0.55)}><TagPill cx={392} y={97} label="they bag 3" color={COVER_RED} fs={10} /></g>
        {/* the LOW crossbar warning */}
        <g style={fx("ld-rise", 0.72)}>
          <NetPatch x={92} y={138} w={120} h={44} />
          <rect x={92} y={134} width={120} height={6} rx={3} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
          <text x={152} y={198} textAnchor="middle" fontSize={10.5} fontWeight={700} fill={SUB}>their crossbar is LOW</text>
        </g>
        <g style={fx("ld-pop", 0.9)}><TagPill cx={330} y={152} label="power 2, 3 or 4 fits under it" color={BLOCK_PURPLE} /></g>
      </svg>
    </Frame>
  );
}

/* ─── the CHAMPIONS hero — the lesson's closing celebration ───────────────
 *  A clean, full-bleed celebration image (the trophy lift) with just the
 *  "WORLD CHAMPIONS!" title over a bottom scrim. No summary panel: the NEXT
 *  beat ("what we've learned") names the four coding ideas. */
export const WcChampionsScene = ({ projectId }: { projectId?: string }) => {
  // The finale hero matches the player the child picked: a girl-picker lifts the
  // cup as the girl striker, everyone else as the boy. Falls back to the boy when
  // no pick is stored (older saves / the boy default).
  const picked = useStore((s) => (projectId ? s.projects[projectId]?.characterSheet?.strikerSheet : undefined));
  const heroSrc = picked === "strikerGirl" ? "/tiny/football/girl-trophy.png" : "/tiny/football/gold-trophy.png";
  return (
  <div className="absolute inset-0 overflow-hidden" style={{ background: "#101532" }} aria-label="World Champions">
    <style>{LD_KEYFRAMES}</style>
    <style>{`@keyframes ld-hero { from { transform: scale(1) } to { transform: scale(1.06) } }`}</style>
    {/* the celebration image, full-bleed with a slow proud zoom */}
    <img
      src={heroSrc}
      alt=""
      draggable={false}
      className="absolute inset-0 w-full h-full object-cover"
      style={{ animation: "ld-hero 16s ease-in-out 0s infinite alternate" }}
    />
    {/* bottom scrim so the title stays legible over the confetti */}
    <div
      className="absolute inset-x-0 bottom-0"
      style={{ height: "52%", background: "linear-gradient(180deg, transparent 0%, rgba(16,21,50,0.55) 50%, rgba(16,21,50,0.92) 100%)" }}
    />
    {/* the title, placed in the lower third — clear of the trophy lift */}
    <div className="absolute inset-x-0 flex flex-col items-center px-6" style={{ bottom: "8%" }}>
      <div
        style={{
          ...fx("ld-drop", 0.2, 0.55),
          fontSize: 46, fontWeight: 900, letterSpacing: "0.03em", lineHeight: 1.04, textAlign: "center",
          background: "linear-gradient(180deg, #fff7d6 0%, #ffd54a 55%, #e8a412 100%)",
          WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent",
          filter: "drop-shadow(0 4px 16px rgba(0,0,0,0.65))",
        }}
      >
        WORLD CHAMPIONS!
      </div>
      <div style={{ ...fx("ld-rise", 0.55), marginTop: 5, color: "rgba(255,255,255,0.94)", fontSize: 15, fontWeight: 800, textShadow: "0 2px 12px rgba(0,0,0,0.7)" }}>
        The World Cup is yours
      </div>
    </div>
  </div>
  );
};

/* ─── journey stop icons (emoji-free discs for the road/recap slides) ────── */

type IconProps = { size?: number };

function IconStadium({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <path d="M 3 12 A 10 8 0 0 1 23 12 L 23 15 A 10 7 0 0 1 3 15 Z" fill="#e6ebf5" stroke={INK} strokeWidth="1.6" />
      <ellipse cx="13" cy="16.5" rx="7.5" ry="3.6" fill="#b7e0a8" stroke="#2b8a3e" strokeWidth="1.4" />
      <line x1="13" y1="13" x2="13" y2="20" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
}
function IconTicket({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <rect x="3" y="7" width="20" height="12" rx="2.5" fill="#fde68a" stroke={INK} strokeWidth="1.6" />
      <circle cx="3" cy="13" r="2.2" fill="#ffffff" stroke={INK} strokeWidth="1.2" />
      <circle cx="23" cy="13" r="2.2" fill="#ffffff" stroke={INK} strokeWidth="1.2" />
      <line x1="16.5" y1="8" x2="16.5" y2="18" stroke={INK} strokeWidth="1.3" strokeDasharray="2 2" />
    </svg>
  );
}
function IconBell({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <path d="M 13 3.5 C 8.5 3.5 6.5 7 6.5 11 L 6.5 15.5 L 4.5 18.5 L 21.5 18.5 L 19.5 15.5 L 19.5 11 C 19.5 7 17.5 3.5 13 3.5 Z" fill="#fde68a" stroke={INK} strokeWidth="1.6" strokeLinejoin="round" />
      <circle cx="13" cy="21.3" r="1.8" fill={INK} />
    </svg>
  );
}
function IconTrophy({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <path d="M 8 4 H 18 V 10 C 18 14 15.5 16 13 16 C 10.5 16 8 14 8 10 Z" fill="#fbd34d" stroke={INK} strokeWidth="1.6" />
      <path d="M 8 5.5 C 4.5 5.5 4.5 10.5 8 10.5" fill="none" stroke={INK} strokeWidth="1.5" />
      <path d="M 18 5.5 C 21.5 5.5 21.5 10.5 18 10.5" fill="none" stroke={INK} strokeWidth="1.5" />
      <rect x="11.6" y="16" width="2.8" height="3.2" fill="#fbd34d" stroke={INK} strokeWidth="1.2" />
      <rect x="8.5" y="19.2" width="9" height="2.8" rx="1.4" fill="#fbd34d" stroke={INK} strokeWidth="1.4" />
    </svg>
  );
}
function IconCube({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <polygon points="6,10 11,5 22,5 17,10" fill="#f0e3ff" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <polygon points="17,10 22,5 22,16 17,21" fill="#dcc4fa" stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <rect x="6" y="10" width="11" height="11" fill="#e9d5ff" stroke={INK} strokeWidth="1.5" />
    </svg>
  );
}
function IconLoop({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <path d="M 20.5 13 A 7.5 7.5 0 1 1 13 5.5" fill="none" stroke={LOOP_ORANGE} strokeWidth="2.4" strokeLinecap="round" />
      <polygon points="13,1.8 13,9.2 18.4,5.5" fill={LOOP_ORANGE} />
    </svg>
  );
}
function IconPuzzle({ size = 26 }: IconProps) {
  return (
    <svg width={size} height={size} viewBox="0 0 26 26" aria-hidden>
      <rect x="5" y="9" width="16" height="12" rx="2" fill="#d1fae5" stroke={INK} strokeWidth="1.6" />
      <circle cx="13" cy="8.6" r="3" fill="#d1fae5" stroke={INK} strokeWidth="1.6" />
      <rect x="10.6" y="8.2" width="4.8" height="2.4" fill="#d1fae5" />
      <circle cx="21.2" cy="15" r="2.8" fill="#d1fae5" stroke={INK} strokeWidth="1.6" />
      <rect x="19" y="12.8" width="2.2" height="4.4" fill="#d1fae5" />
    </svg>
  );
}

/** Emoji → icon map for JourneyStrip stop discs: the authored point strings
 *  keep their compact emoji keys, but the DISC renders a coded icon (the
 *  visual-first rule: no emoji as artwork). Unknown keys fall back to the
 *  raw glyph. */
export const JOURNEY_ICONS: Record<string, ComponentType<IconProps>> = {
  "🏟️": IconStadium,
  "🎫": IconTicket,
  "🔔": IconBell,
  "🏆": IconTrophy,
  "📦": IconCube,
  "🔁": IconLoop,
  "🧩": IconPuzzle,
};

/* ─── place value (Maya's Tower) — one colour per PLACE, so the three are distinct ──
 *  Each place has its OWN colour (ones = clay, tens = teal, hundreds = grape) — the
 *  three read apart at a glance. The clay ones match the game's clay rooms; teal and
 *  grape distinguish the bigger units. Grouping/×10 arrows are NEUTRAL grey (an
 *  operation, not a place, so they never read as a phantom fourth colour); no green
 *  anywhere. Block sizes never lie: a rod is ten unit-segments, a flat is ten rods. */
const PV_O = "#e4572e", PV_O_S = "#a5361a"; // ones — clay
const PV_T = "#0e7c7b", PV_T_S = "#0a5a58"; // tens — teal
const PV_H = "#7a4fa3", PV_H_S = "#553475"; // hundreds — grape
const PV_ARROW = GRAY;                        // neutral grouping / operation marks (no green)

function pvUnit(x: number, y: number, s = 16, fill = PV_O, stroke = PV_O_S, key?: number) {
  return <rect key={key} x={x} y={y} width={s} height={s} rx={Math.max(2, s * 0.16)} fill={fill} stroke={stroke} strokeWidth={1.3} />;
}
function pvUnitsGrid(n: number, cx: number, y: number, cols = 5, s = 16, gap = 4, fill = PV_O, stroke = PV_O_S) {
  const rowW = Math.min(n, cols) * (s + gap) - gap;
  const x0 = cx - rowW / 2;
  return <>{Array.from({ length: n }, (_, i) => pvUnit(x0 + (i % cols) * (s + gap), y + Math.floor(i / cols) * (s + gap), s, fill, stroke, i))}</>;
}
function pvRod(x: number, y: number, w = 12, segH = 8.2, key?: number) {
  const h = segH * 10;
  return (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} rx={2.5} fill={PV_T} stroke={PV_T_S} strokeWidth={1.3} />
      {Array.from({ length: 9 }, (_, i) => <line key={i} x1={x} y1={y + (i + 1) * segH} x2={x + w} y2={y + (i + 1) * segH} stroke={PV_T_S} strokeWidth={0.7} opacity={0.6} />)}
    </g>
  );
}
function pvRodsRow(n: number, cx: number, y: number, w = 11, gap = 4, segH = 8.2) {
  const rowW = n * (w + gap) - gap;
  const x0 = cx - rowW / 2;
  return <>{Array.from({ length: n }, (_, i) => pvRod(x0 + i * (w + gap), y, w, segH, i))}</>;
}
function pvFlat(x: number, y: number, size = 88) {
  const cell = size / 10;
  return (
    <g>
      <rect x={x} y={y} width={size} height={size} rx={4} fill={PV_H} stroke={PV_H_S} strokeWidth={1.6} />
      {Array.from({ length: 9 }, (_, i) => <line key={`v${i}`} x1={x + (i + 1) * cell} y1={y} x2={x + (i + 1) * cell} y2={y + size} stroke={PV_H_S} strokeWidth={0.6} opacity={0.5} />)}
      {Array.from({ length: 9 }, (_, i) => <line key={`h${i}`} x1={x} y1={y + (i + 1) * cell} x2={x + size} y2={y + (i + 1) * cell} stroke={PV_H_S} strokeWidth={0.6} opacity={0.5} />)}
    </g>
  );
}
// A TEN drawn as the crane game draws it: a horizontal teal FLOOR bar with lit windows
// (not a vertical Dienes rod), so the diagram matches the thing the child builds.
/** A TEN drawn as a floor of exactly TEN rooms. The segment count used to be
 *  derived from the WIDTH (round(w / 6.5)), so a floor rendered 5-7 rooms
 *  depending on how big it was drawn — and the reviewer counted them. At this age
 *  the picture beats the caption, so a floor that isn't ten rooms teaches against
 *  the rule the whole lesson rests on. Ten, always. */
function pvFloor(x: number, y: number, w = 30, h = 11, key?: number) {
  const segs = 10, pad = 1.8, sw = (w - pad * 2) / segs;
  return (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} rx={2.4} fill={PV_T} stroke={PV_T_S} strokeWidth={1.2} />
      {Array.from({ length: segs }, (_, i) => <rect key={i} x={x + pad + i * sw + Math.min(0.7, sw * 0.14)} y={y + pad} width={Math.max(0.8, sw - Math.min(1.4, sw * 0.28))} height={h - pad * 2} rx={0.9} fill="#37b0a5" />)}
    </g>
  );
}
function pvFloorsStack(n: number, cx: number, yBottom: number, w = 30, fh = 8, gap = 1.6) {
  return <>{Array.from({ length: n }, (_, i) => pvFloor(cx - w / 2, yBottom - (i + 1) * (fh + gap), w, fh, i))}</>;
}
// A HUNDRED drawn as a tall purple TOWER with a window grid (not a square Dienes flat).
/** A HUNDRED drawn as a tower of exactly TEN floors — and, when there is room to
 *  draw them, ten rooms per floor, so a child who counts finds 100. The window
 *  grid used to be 3 columns by however many rows fitted the height, which made a
 *  hundred countable as roughly a dozen. Rows are always 10; columns become 10
 *  once the tower is wide enough for them to read as separate rooms. */
function pvTower(x: number, y: number, w = 18, h = 34, key?: number) {
  const rows = 10, cols = w >= 30 ? 10 : 3;
  const pad = 2.4, cw = (w - pad * 2) / cols, ch = (h - pad * 2) / rows;
  return (
    <g key={key}>
      <rect x={x} y={y} width={w} height={h} rx={2.8} fill={PV_H} stroke={PV_H_S} strokeWidth={1.4} />
      {Array.from({ length: cols * rows }, (_, i) => { const c = i % cols, r = Math.floor(i / cols); return <rect key={i} x={x + pad + c * cw + cw * 0.18} y={y + pad + r * ch + ch * 0.18} width={Math.max(0.7, cw * 0.64)} height={Math.max(0.7, ch * 0.64)} rx={0.6} fill={cols === 10 ? "#ecd9ff" : ((r + c) % 3 ? "#6a41a2" : "#ecd9ff")} />; })}
    </g>
  );
}

/** 10 small units group into 1 bigger unit (make a ten / make a hundred).
 *
 *  BOTH sides carry their value. The left used to read a bare "10 tens" against a
 *  right reading "1 hundred = 100", so the two amounts were never SHOWN to be
 *  equal — the child had to work the equivalence out, which is the thing the
 *  picture exists to demonstrate.
 *
 *  `leftover` draws N clay rooms beside the finished floor. The make-a-ten beat is
 *  captioned "Now 4 more rooms to finish 14" and those 4 rooms appeared nowhere,
 *  so the screen still closed on the ten and never came back to the order. */
function PvGroup({ unit, leftover = 0 }: { unit: "ten" | "hundred"; leftover?: number }) {
  const isTen = unit === "ten";
  const yC = 82;                  // shared vertical centre: input, arrow and output line up
  const capY = isTen ? 138 : 158; // captions sit a fixed gap under each (short floor vs tall tower)
  const lo = isTen ? leftover : 0;
  // with a leftover group the row has a fourth item, so the first three slide left
  const W = lo > 0 ? 580 : 512;
  const inCx = lo > 0 ? 94 : 104;
  const arrX1 = lo > 0 ? 186 : 200, arrX2 = lo > 0 ? 292 : 314;
  const outX = lo > 0 ? 336 : 378;   // left edge of the finished floor / tower
  const outCx = outX + 33;           // both units are drawn 66 wide about this centre
  const loCx = 500;
  return (
    <Frame w={W} h={198}>
      <svg viewBox={`0 0 ${W} 198`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>
          {isTen ? pvUnitsGrid(10, inCx, yC - 21, 5, 18, 5) : pvFloorsStack(10, inCx, yC + 48, 34, 8)}
          <Caption cx={inCx} y={capY} text={isTen ? "10 ones (10 rooms) = 10" : "10 tens (10 floors) = 100"} />
        </g>
        <g style={fx("ld-rise", 0.35)}>
          <TagPill cx={(arrX1 + arrX2) / 2} y={yC - 34} label="group 10" color={PV_ARROW} />
          <HArrow x1={arrX1} x2={arrX2} y={yC} color={PV_ARROW} />
        </g>
        <g style={fx("ld-pop", 0.55)}>
          {isTen ? pvFloor(outX, yC - 11, 66, 22) : pvTower(outX + 15, yC - 49, 36, 98)}
          <Caption cx={outCx} y={capY} text={isTen ? "1 ten (1 floor) = 10" : "1 hundred (1 tower) = 100"} />
        </g>
        {lo > 0 ? (
          <g style={fx("ld-pop", 0.75)}>
            <text x={loCx - 62} y={yC + 9} textAnchor="middle" fontSize={26} fontWeight={900} fill={SUB}>+</text>
            {pvUnitsGrid(lo, loCx, yC - 9, lo, 18, 5)}
            <Caption cx={loCx} y={capY} text={`${lo} more rooms`} />
          </g>
        ) : null}
      </svg>
    </Frame>
  );
}

function pvPlaceIcon(place: "hundreds" | "tens" | "ones", cx: number, topY: number) {
  if (place === "hundreds") return pvTower(cx - 8, topY, 16, 32);
  if (place === "tens") return pvFloor(cx - 15, topY + 13, 30, 11);
  return pvUnit(cx - 9, topY + 9, 18);
}

/** One place of a number. Composition notes, because this took two passes:
 *  the VALUE is the card — a row of these joined by + and = has to read
 *  "200 + 30 + 4 = 234" in its largest type, since a Grade-2 child reads the big
 *  numerals and the operators first. The digit and the unit icon are provenance,
 *  so they sit UNDER the card as one quiet line, not stacked on top of it: icon
 *  above chip above card gave every place a bottle-with-a-cap silhouette and
 *  pushed the cards into the bottom half of an otherwise empty frame.
 */
/* ── Place-value chart + expanded form ──────────────────────────────────────
 *  Rebuilt around what a Grade-2 classroom actually uses, rather than a bespoke
 *  row of cards. Two standard artefacts, kept as two separate things:
 *
 *    1. THE PLACE-VALUE CHART — columns headed Hundreds | Tens | Ones with the
 *       digit sitting in its column, and base-ten style blocks above it so the
 *       quantity is countable. This is the chart a teacher draws on the board.
 *    2. THE EXPANDED FORM — written underneath as a number sentence,
 *       200 + 30 + 4 = 234, which is what 2.NBT.A.3 actually asks for.
 *
 *  The earlier version fused the two: value cards joined by + and = with digit
 *  chips stuck on them. That is not a form any classroom uses, and fusing them is
 *  exactly what let the original bug happen — a row of DIGITS joined by + and =
 *  reads as "2 + 3 + 4 = 234". Separated, a digit sits in a column (where digits
 *  belong) and the values appear only in the sentence (where values belong), so
 *  the wrong reading has nowhere to form.
 */
const PVC = { headH: 46, blockH: 74, digitH: 62, colW: 150, pad: 14 };

/** The blocks for one place, drawn as `n` countable units — scaled DOWN if that
 *  many will not fit the cell, never up. Tall units (a tower is 1:3) wrap to a
 *  second row past three, and at natural size two rows overflowed the band into
 *  the column header. Fit first, then draw. */
function pvPlaceBlocks(place: "hundreds" | "tens" | "ones", n: number, cx: number, cy: number) {
  if (n === 0) return null;
  const nat = place === "hundreds" ? { w: 15, h: 46, per: 5 }
            : place === "tens" ? { w: 34, h: 13, per: 5 }
            : { w: 15, h: 15, per: 5 };
  const gap = 4, bandH = PVC.blockH - 6, bandW = PVC.colW - 22;
  const per = Math.min(n, nat.per);
  const rows = Math.ceil(n / per), cols = per;
  // shrink to whichever of height or width is the tighter constraint
  const fitH = (bandH - (rows - 1) * gap) / rows / nat.h;
  const fitW = (bandW - (cols - 1) * gap) / cols / nat.w;
  const k = Math.min(1, fitH, fitW);
  const w = nat.w * k, h = nat.h * k;
  const totalW = cols * w + (cols - 1) * gap;
  const totalH = rows * h + (rows - 1) * gap;
  const x0 = cx - totalW / 2, y0 = cy - totalH / 2;
  return <>{Array.from({ length: n }, (_, i) => {
    const c = i % per, r = Math.floor(i / per);
    const x = x0 + c * (w + gap), y = y0 + r * (h + gap);
    return place === "hundreds" ? pvTower(x, y, w, h, i)
         : place === "tens" ? pvFloor(x, y, w, h, i)
         : pvUnit(x, y, w, PV_O, PV_O_S, i);
  })}</>;
}

function PvNumber({ h, t, o, zero }: { h: number; t: number; o: number; zero?: boolean }) {
  const cells: { digit: number; place: "hundreds" | "tens" | "ones"; color: string; stroke: string; value: number; ph?: boolean }[] = [];
  if (h > 0) cells.push({ digit: h, place: "hundreds", color: PV_H, stroke: PV_H_S, value: h * 100 });
  cells.push({ digit: t, place: "tens", color: PV_T, stroke: PV_T_S, value: t * 10, ph: zero && t === 0 });
  cells.push({ digit: o, place: "ones", color: PV_O, stroke: PV_O_S, value: o });
  const total = h * 100 + t * 10 + o;
  const story: Record<string, string> = { hundreds: "towers", tens: "floors", ones: "rooms" };

  const chartW = cells.length * PVC.colW;
  const chartH = PVC.headH + PVC.blockH + PVC.digitH;
  const FW = Math.max(chartW + 2 * PVC.pad, 420);
  const FH = chartH + 74;                       // chart + the expanded-form sentence
  const x0 = (FW - chartW) / 2, y0 = 8;

  return (
    <Frame w={FW} h={FH}>
      <svg viewBox={`0 0 ${FW} ${FH}`} width="100%" height="100%" className="absolute inset-0">
        <rect x={x0} y={y0} width={chartW} height={chartH} rx={14} fill="#fff" stroke={INK} strokeWidth={2.6} />
        {cells.map((c, i) => {
          const cx = x0 + i * PVC.colW + PVC.colW / 2;
          const headY = y0 + PVC.headH;
          return (
            <g key={i} style={fx("ld-rise", 0.08 + i * 0.08)}>
              {/* column header — the maths word, with the lesson's word under it */}
              <rect x={x0 + i * PVC.colW} y={y0} width={PVC.colW} height={PVC.headH}
                    fill={c.ph ? "#fdecec" : `${c.color}1a`} rx={0}
                    style={{ clipPath: i === 0 ? "inset(0 0 0 0)" : undefined }} />
              <text x={cx} y={y0 + 22} textAnchor="middle" fontSize={15} fontWeight={900} letterSpacing={0.6} fill={c.ph ? COVER_RED : c.color}>{c.place.toUpperCase()}</text>
              <text x={cx} y={y0 + 38} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#7a8296">({story[c.place]})</text>
              {/* countable blocks: as many as the digit says */}
              <g style={fx("ld-pop", 0.2 + i * 0.08)}>{pvPlaceBlocks(c.place, c.digit, cx, headY + PVC.blockH / 2)}</g>
              {/* the empty place carries a NUMBER like every other column ("0 floors",
                  not the word "none"), inside a dashed outline so the child sees a
                  place that EXISTS and is empty rather than a place that is absent. */}
              {c.ph ? <>
                <rect x={x0 + i * PVC.colW + 3} y={y0 + 3} width={PVC.colW - 6} height={chartH - 6} rx={9}
                      fill="none" stroke={COVER_RED} strokeWidth={2.2} strokeDasharray="8 5" opacity={0.85} />
                <text x={cx} y={headY + PVC.blockH / 2 + 6} textAnchor="middle" fontSize={14} fontWeight={900} fill={COVER_RED}>0 {story[c.place]}</text>
              </> : null}
              {/* the DIGIT, in its column — this is the numeral you write */}
              <text x={cx} y={headY + PVC.blockH + 46} textAnchor="middle" fontSize={46} fontWeight={900} fill={c.ph ? COVER_RED : INK}>{c.digit}</text>
              {i > 0 ? <line x1={x0 + i * PVC.colW} y1={y0} x2={x0 + i * PVC.colW} y2={y0 + chartH} stroke={INK} strokeWidth={2} opacity={0.85} /> : null}
            </g>
          );
        })}
        <line x1={x0} y1={y0 + PVC.headH} x2={x0 + chartW} y2={y0 + PVC.headH} stroke={INK} strokeWidth={2} opacity={0.85} />
        {/* the expanded form, as a written number sentence */}
        <g style={fx("ld-rise", 0.5)}>
          <text x={FW / 2} y={y0 + chartH + 50} textAnchor="middle" fontSize={30} fontWeight={900} fill={INK}>
            {cells.map((c, i) => (
              <tspan key={i} fill={c.ph ? COVER_RED : c.color}>{c.value}{i < cells.length - 1 ? <tspan fill="#7a8296">{"  +  "}</tspan> : null}</tspan>
            ))}
            <tspan fill="#7a8296">{"  =  "}</tspan>
            <tspan fill={INK}>{total}</tspan>
          </text>
        </g>
      </svg>
    </Frame>
  );
}

/** Two numbers compared by the biggest place first; the first differing place
 *  is ringed and the larger number is tagged. */
function PvCompare({ a, b }: { a: number; b: number }) {
  // Comparison in the SAME chart, two rows deep — which is how it is taught:
  // line the numbers up by place and walk left to right until a column differs.
  const dig = (n: number) => [Math.floor(n / 100) % 10, Math.floor(n / 10) % 10, n % 10];
  const da = dig(a), db = dig(b);
  const places = ["hundreds", "tens", "ones"] as const;
  const story = ["towers", "floors", "rooms"];
  const cc = [PV_H, PV_T, PV_O];
  const diffIdx = [0, 1, 2].find((i) => da[i] !== db[i]) ?? 2;
  const numW = 96, colW = 108, headH = PVC.headH, rowH = 62;
  const chartW = numW + 3 * colW, chartH = headH + 2 * rowH;
  const FW = chartW + 2 * PVC.pad + 92, FH = chartH + 48;   // +92 for the tag, +48 clears the marker
  const x0 = PVC.pad, y0 = 8;
  const rows = [{ d: da, n: a, big: a > b }, { d: db, n: b, big: b > a }];
  return (
    <Frame w={FW} h={FH}>
      <svg viewBox={`0 0 ${FW} ${FH}`} width="100%" height="100%" className="absolute inset-0">
        {/* the deciding column, marked before the rows so it sits behind them */}
        <g style={fx("ld-pop", 0.45)}>
          <rect x={x0 + numW + diffIdx * colW} y={y0} width={colW} height={chartH} fill={PV_ARROW} opacity={0.12} />
        </g>
        <rect x={x0} y={y0} width={chartW} height={chartH} rx={14} fill="none" stroke={INK} strokeWidth={2.6} />
        {places.map((p, i) => {
          const cx = x0 + numW + i * colW + colW / 2;
          return (
            <g key={p} style={fx("ld-rise", 0.08 + i * 0.08)}>
              <text x={cx} y={y0 + 22} textAnchor="middle" fontSize={14} fontWeight={900} letterSpacing={0.5} fill={cc[i]}>{p.toUpperCase()}</text>
              <text x={cx} y={y0 + 38} textAnchor="middle" fontSize={11} fontWeight={700} fill="#7a8296">({story[i]})</text>
              <line x1={x0 + numW + i * colW} y1={y0} x2={x0 + numW + i * colW} y2={y0 + chartH} stroke={INK} strokeWidth={2} opacity={0.85} />
            </g>
          );
        })}
        <line x1={x0} y1={y0 + headH} x2={x0 + chartW} y2={y0 + headH} stroke={INK} strokeWidth={2} opacity={0.85} />
        {rows.map((row, r) => {
          const cy = y0 + headH + r * rowH + rowH / 2;
          return (
            <g key={r} style={fx("ld-rise", 0.16 + r * 0.12)}>
              <text x={x0 + numW / 2} y={cy + 12} textAnchor="middle" fontSize={34} fontWeight={900} fill={INK}>{row.n}</text>
              {row.d.map((d, i) => (
                <text key={i} x={x0 + numW + i * colW + colW / 2} y={cy + 11} textAnchor="middle" fontSize={30} fontWeight={900} fill={INK}>{d}</text>
              ))}
              {row.big ? <g style={fx("ld-pop", 0.7)}><TagPill cx={x0 + chartW + 46} y={cy - 11} label="greater" color={PV_ARROW} /></g> : null}
              {r === 0 ? <line x1={x0} y1={y0 + headH + rowH} x2={x0 + chartW} y2={y0 + headH + rowH} stroke={INK} strokeWidth={1.4} opacity={0.5} /> : null}
            </g>
          );
        })}
        {/* just the column marker — the beat's own text already walks the method,
            and the two lines were colliding 16px apart at the bottom edge */}
        <g style={fx("ld-rise", 0.55)}>
          <Caption cx={x0 + numW + diffIdx * colW + colW / 2} y={y0 + chartH + 24} text="compare here" />
        </g>
      </svg>
    </Frame>
  );
}

function PvRecap({ top }: { top: "ten" | "hundred" }) {
  // The review made this a Major TWICE: countability was fixed (a floor really does
  // draw ten rooms, a tower ten floors) but the DRAWN SIZES did not grow x10, so the
  // ladder said "x 10" over a floor that was ~1.5x a room's area and a tower ~4x a
  // floor's. The whole point of the ladder is that the growth is visible without
  // counting, so the units are now built from one shared module: a room is u, a floor
  // is 10 rooms wide, a tower is 10 floors. 1 : 10 : 100 by construction.
  const U = 13;                       // one room
  const W10 = U * 10;                 // a floor: ten rooms across
  const Y_BASE = 158;                 // every unit sits on the same ground line
  const geo = {
    one:     { w: U,   h: U   },
    ten:     { w: W10, h: U   },
    hundred: { w: W10, h: W10 },
  } as const;
  // centres chosen so the widest LABEL ("hundred (tower) = 100", ~96px) still clears
  // the 512 viewBox, which clips rather than overflows.
  const cxs = top === "hundred" ? [56, 200, 400] : [150, 340];
  const kinds = top === "hundred" ? (["one", "ten", "hundred"] as const) : (["one", "ten"] as const);
  // one label per unit, on ONE line, maths word first: "ten (floor) = 10".
  const label = (cx: number, math: string, story: string, val: string, c: string) => (
    <text x={cx} y={182} textAnchor="middle" fontSize={12} fontWeight={800} fill={SUB}>
      <tspan fontWeight={900} fill={c}>{math}</tspan>{` (${story}) = `}<tspan fontWeight={900} fill={c}>{val}</tspan>
    </text>
  );
  const draw = (k: "one" | "ten" | "hundred", cx: number) => {
    const { w, h } = geo[k];
    const x = cx - w / 2, y = Y_BASE - h;
    if (k === "one") return <>{pvUnit(x, y, w)}{label(cx, "one", "room", "1", PV_O)}</>;
    if (k === "ten") return <>{pvFloor(x, y, w, h)}{label(cx, "ten", "floor", "10", PV_T)}</>;
    return <>{pvTower(x, y, w, h)}{label(cx, "hundred", "tower", "100", PV_H)}</>;
  };
  return (
    <Frame w={512} h={198}>
      <svg viewBox="0 0 512 198" width="100%" height="100%" className="absolute inset-0">
        {kinds.map((k, i) => <g key={i} style={fx("ld-pop", i * 0.15)}>{draw(k, cxs[i])}</g>)}
        {cxs.slice(1).map((cx, i) => {
          const prev = cxs[i];
          // anchor the arrow to each unit's real edge, since they are now very
          // different widths; the pill rides just above it, clear of both.
          const x1 = prev + geo[kinds[i]].w / 2 + 8;
          const x2 = cx - geo[kinds[i + 1]].w / 2 - 8;
          return (
            <g key={`a${i}`} style={fx("ld-rise", 0.25 + i * 0.15)}>
              <TagPill cx={(x1 + x2) / 2} y={122} label="× 10" color={PV_ARROW} />
              <HArrow x1={x1} x2={x2} y={151} color={PV_ARROW} />
            </g>
          );
        })}
      </svg>
    </Frame>
  );
}

/** Place-value chart: the three PLACES named (HUNDREDS, TENS, ONES) with the
 *  crane-game model under each (tower, floor, room) and its worth. The
 *  "what you'll learn" anchor for the maths vocabulary. */
function PvPlaces() {
  // The SAME chart the child meets on every later screen, empty of a number:
  // headers, columns, one unit per place with what it is worth. It used to be
  // three headings over hairline dividers — chart-like but a different artefact,
  // so the lesson showed the child two different "charts" and expected them to
  // connect. One visual language: meet it here, fill it in from now on.
  const cols = [
    { place: "hundreds", story: "towers", val: "100", unit: "a tower", c: PV_H, draw: (cx: number, cy: number) => pvTower(cx - 13, cy - 27, 26, 54) },
    { place: "tens", story: "floors", val: "10", unit: "a floor", c: PV_T, draw: (cx: number, cy: number) => pvFloor(cx - 34, cy - 8, 68, 16) },
    { place: "ones", story: "rooms", val: "1", unit: "a room", c: PV_O, draw: (cx: number, cy: number) => pvUnit(cx - 12, cy - 12, 24) },
  ];
  const colW = PVC.colW, chartW = cols.length * colW, headH = PVC.headH, bodyH = 96;
  const chartH = headH + bodyH;
  const FW = chartW + 2 * PVC.pad, FH = chartH + 54;   // clearance for the rule line below
  const x0 = PVC.pad, y0 = 8;
  return (
    <Frame w={FW} h={FH}>
      <svg viewBox={`0 0 ${FW} ${FH}`} width="100%" height="100%" className="absolute inset-0">
        <rect x={x0} y={y0} width={chartW} height={chartH} rx={14} fill="#fff" stroke={INK} strokeWidth={2.6} />
        {cols.map((col, i) => {
          const cx = x0 + i * colW + colW / 2;
          return (
            <g key={i} style={fx("ld-rise", 0.1 + i * 0.1)}>
              <rect x={x0 + i * colW} y={y0} width={colW} height={headH} fill={`${col.c}1a`} />
              <text x={cx} y={y0 + 22} textAnchor="middle" fontSize={15} fontWeight={900} letterSpacing={0.6} fill={col.c}>{col.place.toUpperCase()}</text>
              <text x={cx} y={y0 + 38} textAnchor="middle" fontSize={11.5} fontWeight={700} fill="#7a8296">({col.story})</text>
              {col.draw(cx, y0 + headH + 40)}
              <text x={cx} y={y0 + headH + 82} textAnchor="middle" fontSize={13.5} fontWeight={800} fill={SUB}>{col.unit} = <tspan fontWeight={900} fill={col.c}>{col.val}</tspan></text>
              {i > 0 ? <line x1={x0 + i * colW} y1={y0} x2={x0 + i * colW} y2={y0 + chartH} stroke={INK} strokeWidth={2} opacity={0.85} /> : null}
            </g>
          );
        })}
        <line x1={x0} y1={y0 + headH} x2={x0 + chartW} y2={y0 + headH} stroke={INK} strokeWidth={2} opacity={0.85} />
        <g style={fx("ld-rise", 0.5)}>
          <text x={FW / 2} y={y0 + chartH + 30} textAnchor="middle" fontSize={15} fontWeight={800} fill={INK}>
            10 rooms make 1 floor, and 10 floors make 1 tower.
          </text>
        </g>
      </svg>
    </Frame>
  );
}

/* ─── fraction operations (G4) — animated 0..1 bars in the number-line kit ────
 *  Three looping teaching bars for equivalence / add / subtract. They reuse the
 *  fraction kit's palette (NL_COLORS: cream track, tomato fill, green "correct",
 *  red "incorrect") so a child sees the SAME colours here as on every number
 *  line and puzzle board. Modest single-bar figures (~340px) that sit in a
 *  text-forward ExplainerSlide slot — the motion carries the idea, so each is a
 *  clean 0..1 bar, not a dense scene. CSS-only loops (no reduced-motion guard,
 *  house policy — the motion IS the lesson). */

// shared bar geometry (design space; the whole 340px Frame renders at natural
// size in the centred card). One bar spans FB_X → FB_X+FB_W.
const FB_X = 30, FB_W = 280, FB_Y = 60, FB_H = 40;

/** The n-1 equal cut lines across the whole bar, drawn ON TOP of any fill so a
 *  filled length visibly reads as `n` equal pieces (the teaching point of every
 *  one of these). */
function FracDividers({ n }: { n: number }) {
  const cw = FB_W / n;
  return (
    <>
      {Array.from({ length: n - 1 }, (_, i) => {
        const px = FB_X + cw * (i + 1);
        return <line key={i} x1={px} y1={FB_Y} x2={px} y2={FB_Y + FB_H} stroke={FD.ink} strokeWidth={1.4} opacity={0.5} />;
      })}
    </>
  );
}

/** The 0 and 1 endpoint numerals under the bar. */
function FracEnds() {
  return (
    <g textAnchor="middle" fontSize={12} fontWeight={800} fill={FD.ink}>
      <text x={FB_X} y={FB_Y + FB_H + 20}>0</text>
      <text x={FB_X + FB_W} y={FB_Y + FB_H + 20}>1</text>
    </g>
  );
}

/** Keyframes for the three fraction bars. Cross-fades and grows/slides that
 *  loop cleanly (each cycle ends back at its own start). Injected per-diagram
 *  via a local <style> (one mounts at a time, so duplicate tags are harmless). */
const FRAC_KEYFRAMES = `
@keyframes eq-p1 { 0%,26% { opacity:1 } 34%,92% { opacity:0 } 100% { opacity:1 } }
@keyframes eq-p2 { 0%,26% { opacity:0 } 34%,59% { opacity:1 } 67%,100% { opacity:0 } }
@keyframes eq-p3 { 0%,59% { opacity:0 } 67%,92% { opacity:1 } 100% { opacity:0 } }
@keyframes add-a { 0% { transform:scaleX(0) } 8% { transform:scaleX(1) } 94% { transform:scaleX(1) } 100% { transform:scaleX(0) } }
@keyframes add-b { 0%,34% { transform:scaleX(0) } 44% { transform:scaleX(1) } 94% { transform:scaleX(1) } 100% { transform:scaleX(0) } }
@keyframes add-l1 { 0% { opacity:0 } 8%,34% { opacity:1 } 42%,100% { opacity:0 } }
@keyframes add-l2 { 0%,40% { opacity:0 } 46%,92% { opacity:1 } 98%,100% { opacity:0 } }
@keyframes add-plus { 0%,40% { opacity:0 } 48%,92% { opacity:1 } 98%,100% { opacity:0 } }
@keyframes sub-go { 0%,38% { opacity:1; transform:translateX(0) } 52% { opacity:0; transform:translateX(26px) } 88% { opacity:0; transform:translateX(26px) } 94% { opacity:0; transform:translateX(0) } 100% { opacity:1; transform:translateX(0) } }
@keyframes sub-l1 { 0%,38% { opacity:1 } 48%,92% { opacity:0 } 100% { opacity:1 } }
@keyframes sub-l2 { 0%,46% { opacity:0 } 54%,86% { opacity:1 } 92%,100% { opacity:0 } }
@keyframes sub-tag { 0%,38% { opacity:0; transform:scale(.5) } 46% { opacity:1; transform:scale(1.12) } 52%,84% { opacity:1; transform:scale(1) } 92% { opacity:0; transform:scale(.9) } 100% { opacity:0; transform:scale(.5) } }
`;

const FILL_ORIGIN: CSSProperties = { transformBox: "fill-box", transformOrigin: "left" };
const CENTER_ORIGIN: CSSProperties = { transformBox: "fill-box", transformOrigin: "center" };

/** EQUIVALENCE: one bar, the SAME filled length (left half, tomato) held constant
 *  while the cut re-slices 1/2 → 2/4 → 4/8. More dividers, identical fill — the
 *  three fractions are the same amount. Loops ~4.5s. */
function EquivRecutDiagram() {
  const halfW = FB_W / 2;
  return (
    <Frame w={340} h={152}>
      <style>{FRAC_KEYFRAMES}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        {/* the constant filled length — never changes, only the cut does */}
        <rect x={FB_X} y={FB_Y} width={halfW} height={FB_H} fill={NL_COLORS.set} />
        <g style={{ animation: "eq-p1 4.5s ease-in-out infinite" }}><FracDividers n={2} /></g>
        <g style={{ animation: "eq-p2 4.5s ease-in-out infinite" }}><FracDividers n={4} /></g>
        <g style={{ animation: "eq-p3 4.5s ease-in-out infinite" }}><FracDividers n={8} /></g>
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        {/* current fraction (cross-fading) */}
        <g textAnchor="middle" fontWeight={900} fontSize={25} fill={NL_COLORS.set}>
          <text x={170} y={35} style={{ animation: "eq-p1 4.5s ease-in-out infinite" }}>1/2</text>
          <text x={170} y={35} style={{ animation: "eq-p2 4.5s ease-in-out infinite" }}>2/4</text>
          <text x={170} y={35} style={{ animation: "eq-p3 4.5s ease-in-out infinite" }}>4/8</text>
        </g>
        <text x={170} y={140} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={FD.ink} opacity={0.72}>Same length. More pieces.</text>
      </svg>
    </Frame>
  );
}

/** ADD: a 0..1 bar in eighths. 3 pieces fill (3/8, tomato), pause, then 2 more
 *  fill on (green, +2/8) to land on 5/8. The bottom number (8) never changes —
 *  only the top counts up. Loops ~5s. */
function AddCombineDiagram() {
  const n = 8, cw = FB_W / n;
  const threeW = cw * 3, twoW = cw * 2, twoStart = FB_X + threeW;
  return (
    <Frame w={340} h={152}>
      <style>{FRAC_KEYFRAMES}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        {/* the first 3/8 grow in */}
        <rect x={FB_X} y={FB_Y} width={threeW} height={FB_H} fill={NL_COLORS.set} style={{ animation: "add-a 5s ease-in-out infinite", ...FILL_ORIGIN }} />
        {/* the added 2/8 grow in after a pause */}
        <rect x={twoStart} y={FB_Y} width={twoW} height={FB_H} fill={NL_COLORS.correct} style={{ animation: "add-b 5s ease-in-out infinite", ...FILL_ORIGIN }} />
        <text x={twoStart + twoW / 2} y={FB_Y + FB_H / 2 + 4} textAnchor="middle" fontSize={11.5} fontWeight={900} fill="#fff" style={{ animation: "add-plus 5s ease-in-out infinite" }}>+2/8</text>
        <FracDividers n={n} />
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        {/* running total (cross-fading) */}
        <g textAnchor="middle" fontWeight={900} fontSize={25}>
          <text x={170} y={35} fill={NL_COLORS.set} style={{ animation: "add-l1 5s ease-in-out infinite" }}>3/8</text>
          <text x={170} y={35} fill={FD.ink} style={{ animation: "add-l2 5s ease-in-out infinite" }}>5/8</text>
        </g>
        <text x={170} y={140} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={FD.ink} opacity={0.72}>The bottom stays 8.</text>
      </svg>
    </Frame>
  );
}

/** SUBTRACT ("how much more"): a 0..1 bar in TENTHS filled to 9/10 (tomato). The
 *  6/10 already there slide out and fade, leaving 3/10 — i.e. 9/10 take away 6/10
 *  is 3/10, the amount still needed. Matches the step (9/10 − 6/10). Loops ~5s. */
function SubTakeawayDiagram() {
  const n = 10, cw = FB_W / n;
  const stayW = cw * 3, goW = cw * 6, goStart = FB_X + stayW;
  return (
    <Frame w={340} h={152}>
      <style>{FRAC_KEYFRAMES}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        {/* the 3/10 that stay */}
        <rect x={FB_X} y={FB_Y} width={stayW} height={FB_H} fill={NL_COLORS.set} />
        {/* the 6/10 taken away — slide right and fade out */}
        <rect x={goStart} y={FB_Y} width={goW} height={FB_H} fill={NL_COLORS.set} style={{ animation: "sub-go 5s ease-in-out infinite", ...CENTER_ORIGIN }} />
        <FracDividers n={n} />
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        {/* the take-away amount pops as the pieces leave */}
        <g style={{ animation: "sub-tag 5s ease-in-out infinite", ...CENTER_ORIGIN }}>
          <TagPill cx={goStart + goW / 2} y={44} label="− 6/10" color={NL_COLORS.incorrect} fs={11} />
        </g>
        {/* current value (cross-fading) */}
        <g textAnchor="middle" fontWeight={900} fontSize={24}>
          <text x={96} y={35} fill={NL_COLORS.set} style={{ animation: "sub-l1 5s ease-in-out infinite" }}>9/10</text>
          <text x={96} y={35} fill={FD.ink} style={{ animation: "sub-l2 5s ease-in-out infinite" }}>3/10</text>
        </g>
        <text x={170} y={140} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={FD.ink} opacity={0.72}>9/10 take away 6/10 leaves 3/10.</text>
      </svg>
    </Frame>
  );
}

/** UNIT FRACTION: a bar in fourths where the four 1/4 pieces light up one by
 *  one (tomato), the running count crossfading 1/4 → 2/4 → 3/4 → 4/4. Teaches
 *  "one part is 1/4 (a unit fraction), the top number counts the parts". ~5.5s. */
function UnitFractionDiagram() {
  const n = 4, cw = FB_W / n;
  return (
    <Frame w={340} h={152}>
      <style>{`
        @keyframes uf-q1 {0%,3%{opacity:0}9%,100%{opacity:1}}
        @keyframes uf-q2 {0%,27%{opacity:0}33%,100%{opacity:1}}
        @keyframes uf-q3 {0%,51%{opacity:0}57%,100%{opacity:1}}
        @keyframes uf-q4 {0%,75%{opacity:0}81%,100%{opacity:1}}
        @keyframes uf-l1 {0%,3%{opacity:0}9%,26%{opacity:1}32%,100%{opacity:0}}
        @keyframes uf-l2 {0%,27%{opacity:0}33%,50%{opacity:1}56%,100%{opacity:0}}
        @keyframes uf-l3 {0%,51%{opacity:0}57%,74%{opacity:1}80%,100%{opacity:0}}
        @keyframes uf-l4 {0%,75%{opacity:0}81%,97%{opacity:1}100%{opacity:0}}
      `}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <rect x={FB_X} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "uf-q1 5.5s ease-in-out infinite" }} />
        <rect x={FB_X + cw} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "uf-q2 5.5s ease-in-out infinite" }} />
        <rect x={FB_X + cw * 2} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "uf-q3 5.5s ease-in-out infinite" }} />
        <rect x={FB_X + cw * 3} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "uf-q4 5.5s ease-in-out infinite" }} />
        <text x={FB_X + cw / 2} y={FB_Y + FB_H / 2 + 4} textAnchor="middle" fontSize={12} fontWeight={900} fill="#fff">1/4</text>
        <FracDividers n={n} />
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        <g textAnchor="middle" fontWeight={900} fontSize={25} fill={NL_COLORS.set}>
          <text x={170} y={35} style={{ animation: "uf-l1 5.5s ease-in-out infinite" }}>1/4</text>
          <text x={170} y={35} style={{ animation: "uf-l2 5.5s ease-in-out infinite" }}>2/4</text>
          <text x={170} y={35} style={{ animation: "uf-l3 5.5s ease-in-out infinite" }}>3/4</text>
          <text x={170} y={35} style={{ animation: "uf-l4 5.5s ease-in-out infinite" }}>4/4</text>
        </g>
        <text x={170} y={140} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={FD.ink} opacity={0.72}>One part is 1/4. The top counts the parts.</text>
      </svg>
    </Frame>
  );
}

/** EQUAL vs UNEQUAL (the misconception): two stacked bars. The top is cut into
 *  fair fourths (✓); the bottom into ragged, unequal pieces (✗) — a fraction only
 *  works when the parts are EQUAL. Static (the contrast is the teaching). */
function EqualVsUnequalDiagram() {
  const n = 4, cw = FB_W / n;
  const topY = 34, botY = 92, h = 32;
  const segs = [0.16, 0.42, 0.13, 0.29];
  const uDiv: number[] = [];
  let acc = 0;
  for (let i = 0; i < segs.length - 1; i++) { acc += segs[i]; uDiv.push(FB_X + FB_W * acc); }
  return (
    <Frame w={340} h={152}>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        {/* equal fourths */}
        <text x={FB_X} y={topY - 7} fontSize={11.5} fontWeight={800} fill={NL_COLORS.correct} textAnchor="start">Equal parts = real fourths</text>
        <rect x={FB_X} y={topY} width={FB_W} height={h} fill={NL_COLORS.set} opacity={0.9} />
        {Array.from({ length: n - 1 }, (_, i) => <line key={i} x1={FB_X + cw * (i + 1)} y1={topY} x2={FB_X + cw * (i + 1)} y2={topY + h} stroke="#fff" strokeWidth={2} />)}
        <rect x={FB_X} y={topY} width={FB_W} height={h} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <text x={FB_X + FB_W + 11} y={topY + h / 2 + 6} fontSize={17} fontWeight={900} fill={NL_COLORS.correct}>✓</text>
        {/* ragged, unequal pieces */}
        <text x={FB_X} y={botY - 7} fontSize={11.5} fontWeight={800} fill={NL_COLORS.incorrect} textAnchor="start">Unequal pieces = NOT fourths</text>
        <rect x={FB_X} y={botY} width={FB_W} height={h} fill={NL_COLORS.incorrect} opacity={0.28} />
        {uDiv.map((x, i) => <line key={i} x1={x} y1={botY} x2={x} y2={botY + h} stroke={NL_COLORS.incorrect} strokeWidth={2} opacity={0.7} />)}
        <rect x={FB_X} y={botY} width={FB_W} height={h} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <text x={FB_X + FB_W + 11} y={botY + h / 2 + 6} fontSize={17} fontWeight={900} fill={NL_COLORS.incorrect}>✗</text>
      </svg>
    </Frame>
  );
}

/** COMPARE (same numerator): two stacked bars from the SAME whole — 2/3 (thirds,
 *  tomato) above 2/5 (fifths, faded). Same 2 on top, but fifths are smaller, so
 *  2/5 falls short of the dashed line dropped from 2/3's end. ~ static. */
function ComparePartsDiagram() {
  const topY = 42, botY = 94, h = 30;
  const w3 = FB_W / 3, w5 = FB_W / 5;
  const fillA = w3 * 2, fillB = w5 * 2;
  return (
    <Frame w={340} h={152}>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <text x={170} y={24} textAnchor="middle" fontSize={11.5} fontWeight={800} fill={FD.ink} opacity={0.75}>Same top number — 2/3 reaches farther</text>
        {/* 2/3 (longer) */}
        <rect x={FB_X} y={topY} width={FB_W} height={h} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <rect x={FB_X} y={topY} width={fillA} height={h} fill={NL_COLORS.set} />
        {Array.from({ length: 2 }, (_, i) => <line key={i} x1={FB_X + w3 * (i + 1)} y1={topY} x2={FB_X + w3 * (i + 1)} y2={topY + h} stroke="#fff" strokeWidth={2} />)}
        <rect x={FB_X} y={topY} width={FB_W} height={h} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <text x={FB_X + fillA + 8} y={topY + h / 2 + 5} fontSize={16} fontWeight={900} fill={NL_COLORS.set}>2/3</text>
        {/* 2/5 (shorter) */}
        <rect x={FB_X} y={botY} width={FB_W} height={h} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <rect x={FB_X} y={botY} width={fillB} height={h} fill={NL_COLORS.set} opacity={0.5} />
        {Array.from({ length: 4 }, (_, i) => <line key={i} x1={FB_X + w5 * (i + 1)} y1={botY} x2={FB_X + w5 * (i + 1)} y2={botY + h} stroke="#fff" strokeWidth={2} />)}
        <rect x={FB_X} y={botY} width={FB_W} height={h} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <text x={FB_X + fillB + 8} y={botY + h / 2 + 5} fontSize={16} fontWeight={900} fill={FD.ink} opacity={0.65}>2/5</text>
        {/* dashed guide from 2/3's end: 2/5 falls short of it */}
        <line x1={FB_X + fillA} y1={topY} x2={FB_X + fillA} y2={botY + h} stroke={NL_COLORS.set} strokeWidth={1.5} strokeDasharray="3 3" opacity={0.55} />
      </svg>
    </Frame>
  );
}

/** BENCHMARK 1/2: one bar in eighths with a dashed half-line. It crossfades
 *  3/8 (tomato, stops UNDER the line) ↔ 5/8 (green, passes OVER it) — one half as
 *  a yardstick for comparing. ~5s. */
function BenchmarkHalfDiagram() {
  const n = 8, cw = FB_W / n, mid = FB_X + FB_W / 2;
  return (
    <Frame w={340} h={152}>
      <style>{`
        @keyframes bh-a {0%,44%{opacity:1}50%,94%{opacity:0}100%{opacity:1}}
        @keyframes bh-b {0%,44%{opacity:0}50%,94%{opacity:1}100%{opacity:0}}
      `}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <rect x={FB_X} y={FB_Y} width={cw * 3} height={FB_H} fill={NL_COLORS.set} style={{ animation: "bh-a 5s ease-in-out infinite" }} />
        <rect x={FB_X} y={FB_Y} width={cw * 5} height={FB_H} fill={NL_COLORS.correct} style={{ animation: "bh-b 5s ease-in-out infinite" }} />
        <FracDividers n={n} />
        <line x1={mid} y1={FB_Y - 12} x2={mid} y2={FB_Y + FB_H + 6} stroke={FD.ink} strokeWidth={2} strokeDasharray="4 3" />
        <text x={mid} y={FB_Y - 16} textAnchor="middle" fontSize={12} fontWeight={900} fill={FD.ink}>1/2</text>
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        <g textAnchor="middle" fontWeight={900} fontSize={16}>
          <text x={170} y={138} fill={NL_COLORS.set} style={{ animation: "bh-a 5s ease-in-out infinite" }}>3/8 is under 1/2</text>
          <text x={170} y={138} fill={NL_COLORS.correct} style={{ animation: "bh-b 5s ease-in-out infinite" }}>5/8 is over 1/2</text>
        </g>
      </svg>
    </Frame>
  );
}

/** COUNT PARTS: a bar in eighths where three 1/8 pieces light up one at a time,
 *  the count crossfading 1/8 → 2/8 → 3/8 — a fraction is a COUNT of unit parts
 *  (the hinge for adding). ~5s. */
function CountPartsDiagram() {
  const n = 8, cw = FB_W / n;
  return (
    <Frame w={340} h={152}>
      <style>{`
        @keyframes cp-1 {0%,6%{opacity:0}14%,100%{opacity:1}}
        @keyframes cp-2 {0%,34%{opacity:0}42%,100%{opacity:1}}
        @keyframes cp-3 {0%,62%{opacity:0}70%,100%{opacity:1}}
        @keyframes cp-l1 {0%,6%{opacity:0}14%,33%{opacity:1}41%,100%{opacity:0}}
        @keyframes cp-l2 {0%,34%{opacity:0}42%,61%{opacity:1}69%,100%{opacity:0}}
        @keyframes cp-l3 {0%,62%{opacity:0}70%,96%{opacity:1}100%{opacity:0}}
      `}</style>
      <svg viewBox="0 0 340 152" width="100%" height="100%" className="absolute inset-0">
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="#fff" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <rect x={FB_X} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "cp-1 5s ease-in-out infinite" }} />
        <rect x={FB_X + cw} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "cp-2 5s ease-in-out infinite" }} />
        <rect x={FB_X + cw * 2} y={FB_Y} width={cw} height={FB_H} fill={NL_COLORS.set} style={{ animation: "cp-3 5s ease-in-out infinite" }} />
        <FracDividers n={n} />
        <rect x={FB_X} y={FB_Y} width={FB_W} height={FB_H} fill="none" stroke={NL_COLORS.track} strokeWidth={2.5} />
        <FracEnds />
        <g textAnchor="middle" fontWeight={900} fontSize={25} fill={NL_COLORS.set}>
          <text x={170} y={35} style={{ animation: "cp-l1 5s ease-in-out infinite" }}>1/8</text>
          <text x={170} y={35} style={{ animation: "cp-l2 5s ease-in-out infinite" }}>2/8</text>
          <text x={170} y={35} style={{ animation: "cp-l3 5s ease-in-out infinite" }}>3/8</text>
        </g>
        <text x={170} y={140} textAnchor="middle" fontSize={11.5} fontWeight={700} fill={FD.ink} opacity={0.72}>3/8 is three 1/8 planks.</text>
      </svg>
    </Frame>
  );
}

/* ─── coordinate geometry (G5 "Meet Me Here"): first-quadrant city grid ──────
 *  A coded coordinate plane in the warm coord-board palette, so the teaching
 *  beat SHOWS across-then-up instead of describing it. One component, five
 *  variants: the two axes, plotting (3,2), reading a point back, order-matters
 *  (5,3)≠(3,5), and "one number names a whole line". */
const CG_INK = "#2e2116", CG_TEAL = "#0e8f79", CG_CORAL = "#e0603c", CG_GOLD = "#e0a01a", CG_GOLDD = "#9c7517";
const CG_GRID = "#e6d8ba", CG_PANEL = "#fdf7ea", CG_PANELB = "#d3c09a", CG_NUM = "#94815e";

/** Duolingo-style coordinate PLANE, ClassLab-warm: a distinct cream panel with a
 *  crisp grid, bold ink axes + arrowheads, numerals OUTSIDE the live area, teal
 *  disc points with a white halo, and across-then-up guides. One component drives
 *  every coordinate teaching slide — Q1 (0–6) for G5, all-four-quadrants for G6.
 *  Rendered at the house w=500 footprint so the plane is the star of the card. */
type CgVariant = "axes" | "origin" | "plot" | "read" | "order" | "line" | "rect" | "route"
  | "quadrants" | "negative" | "reflect-x" | "reflect-y" | "reflect-both" | "distance";

function CoordDiagram({ variant }: { variant: CgVariant }) {
  // Height capped (~190px rendered) so the concept card never clips its term
  // heading or first line — the explainer stacks term+text+diagram+points into a
  // ~420px budget; a taller diagram pushes the top of the group off-screen. Keep
  // the beat `text` to ~2 short lines to stay inside it.
  const W = 360, H = 176;
  const q4 = variant === "quadrants" || variant === "negative" || variant.startsWith("reflect") || variant === "distance";
  const xmin = q4 ? -6 : 0, xmax = 6, ymin = q4 ? -4 : 0, ymax = q4 ? 4 : 6;
  const CELL = q4 ? 16 : 21;
  const gw = (xmax - xmin) * CELL, gh = (ymax - ymin) * CELL;
  const padL = 40, padR = 22, padT = 16, padB = 30;
  const panelW = gw + padL + padR, panelH = gh + padT + padB;
  const panelX = (W - panelW) / 2, panelY = (H - panelH) / 2;
  const OX = panelX + padL - xmin * CELL, OY = panelY + padT + ymax * CELL;
  const P = (x: number, y: number): [number, number] => [OX + x * CELL, OY - y * CELL];
  const el: ReactNode[] = [];

  // panel — the coordinate system reads as its own crisp surface
  el.push(<rect key="panel" x={panelX} y={panelY} width={panelW} height={panelH} rx={14} fill={CG_PANEL} stroke={CG_PANELB} strokeWidth={2} />);
  // grid
  for (let x = xmin; x <= xmax; x++) el.push(<line key={`gv${x}`} x1={P(x, ymin)[0]} y1={P(x, ymin)[1]} x2={P(x, ymax)[0]} y2={P(x, ymax)[1]} stroke={CG_GRID} strokeWidth={x === 0 ? 0 : 1.2} />);
  for (let y = ymin; y <= ymax; y++) el.push(<line key={`gh${y}`} x1={P(xmin, y)[0]} y1={P(xmin, y)[1]} x2={P(xmax, y)[0]} y2={P(xmax, y)[1]} stroke={CG_GRID} strokeWidth={y === 0 ? 0 : 1.2} />);
  // axes (bold) + arrowheads
  const arrow = (x1: number, y1: number, x2: number, y2: number) => {
    el.push(<line key={`ax${x1}${y1}${x2}${y2}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={CG_INK} strokeWidth={2.6} strokeLinecap="round" />);
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, px = -uy, py = ux;
    el.push(<polygon key={`ah${x1}${y1}${x2}${y2}`} points={`${x2},${y2} ${x2 - ux * 9 + px * 5},${y2 - uy * 9 + py * 5} ${x2 - ux * 9 - px * 5},${y2 - uy * 9 - py * 5}`} fill={CG_INK} />);
  };
  arrow(P(xmin, 0)[0] - (q4 ? 8 : 0), P(0, 0)[1], P(xmax, 0)[0] + 12, P(0, 0)[1]);   // x-axis →
  arrow(P(0, ymin)[0], P(0, ymin)[1] + (q4 ? 8 : 0), P(0, 0)[0], P(0, ymax)[1] - 12); // y-axis ↑
  if (q4) { arrow(P(0, 0)[0], P(0, 0)[1], P(xmin, 0)[0] - 12, P(0, 0)[1]); arrow(P(0, 0)[0], P(0, 0)[1], P(0, 0)[0], P(0, ymax)[1]); } // negatives get the reverse arrows drawn under
  // numerals — OUTSIDE the plane
  const step = q4 ? 2 : 1;
  for (let x = xmin; x <= xmax; x += 1) { if (x === 0 || (q4 && x % step !== 0)) continue; el.push(<text key={`nx${x}`} x={P(x, 0)[0]} y={P(x, ymin)[1] + 16} textAnchor="middle" fontSize={11} fontWeight={700} fill={CG_NUM}>{x}</text>); }
  for (let y = ymin; y <= ymax; y += 1) { if (y === 0 || (q4 && y % step !== 0)) continue; el.push(<text key={`ny${y}`} x={P(xmin, 0)[0] - 12} y={P(0, y)[1] + 4} textAnchor="middle" fontSize={11} fontWeight={700} fill={CG_NUM}>{y}</text>); }
  el.push(<text key="o0" x={P(0, 0)[0] - 12} y={P(0, ymin)[1] + 16} textAnchor="middle" fontSize={11} fontWeight={800} fill={CG_INK}>0</text>);
  el.push(<text key="xl" x={P(xmax, 0)[0] + 16} y={P(0, 0)[1] + 4} textAnchor="start" fontSize={13} fontWeight={800} fontStyle="italic" fill={CG_INK}>x</text>);
  el.push(<text key="yl" x={P(0, ymax)[0] + 6} y={P(0, ymax)[1] - 8} textAnchor="middle" fontSize={13} fontWeight={800} fontStyle="italic" fill={CG_INK}>y</text>);

  const dash = (a: [number, number], b: [number, number], c: string, key: string, delay = 0) =>
    el.push(<g key={key} style={fx("ld-flow", delay)}><line x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]} stroke={c} strokeWidth={3.5} strokeDasharray="6 5" strokeLinecap="round" /></g>);
  const pin = (x: number, y: number, c: string, label: string | undefined, delay: number, key: string) => {
    const [px, py] = P(x, y);
    el.push(<g key={key} style={fx("ld-pop", delay)}>
      <circle cx={px} cy={py} r={9} fill="#fff" />
      <circle cx={px} cy={py} r={6.5} fill={c} stroke={CG_INK} strokeWidth={2} />
      {label && <text x={px + 11} y={py - 9} textAnchor="start" fontSize={13} fontWeight={800} fill={c} fontFamily="ui-monospace, monospace">{label}</text>}
    </g>);
  };
  const lab = (x: number, y: number, t: string, c: string, key: string, delay = 0.5, anchor: "start" | "middle" | "end" = "middle") =>
    el.push(<text key={key} x={x} y={y} textAnchor={anchor} fontSize={12} fontWeight={800} fill={c} style={fx("ld-rise", delay)}>{t}</text>);

  if (variant === "axes") {
    pin(0, 0, CG_INK, "(0, 0)", 0.3, "o");
    lab((P(xmax, 0)[0] + P(0, 0)[0]) / 2, P(xmax, 0)[1] + 28, "across  →  the x-axis", CG_INK, "cx", 0.5);
    const yx = P(xmin, 0)[0] - 26, yy = P(0, ymax / 2)[1];
    el.push(<text key="cy" x={yx} y={yy} textAnchor="middle" fontSize={12} fontWeight={800} fill={CG_INK} transform={`rotate(-90 ${yx} ${yy})`} style={fx("ld-rise", 0.6)}>up  →  the y-axis</text>);
  }
  if (variant === "origin") { pin(0, 0, CG_TEAL, "origin (0, 0)", 0.3, "o"); }
  if (variant === "plot") {
    dash(P(0, 0), P(3, 0), CG_TEAL, "d1", 0.15); lab((P(0, 0)[0] + P(3, 0)[0]) / 2, P(3, 0)[1] - 8, "3 across", CG_TEAL, "l1", 0.5);
    dash(P(3, 0), P(3, 2), CG_TEAL, "d2", 0.45); lab(P(3, 1)[0] + 34, P(3, 1)[1] + 4, "then 2 up", CG_TEAL, "l2", 0.7, "start");
    pin(3, 2, CG_TEAL, "(3, 2)", 0.9, "p");
  }
  if (variant === "read") {
    // aligned to read-it-back (target (6,4)): drop down for x, across for y.
    dash(P(6, 4), P(6, 0), CG_CORAL, "d1", 0.25); dash(P(6, 4), P(0, 4), CG_CORAL, "d2", 0.45);
    el.push(<circle key="hx" cx={P(6, 0)[0]} cy={P(6, 0)[1] + 12} r={10} fill="none" stroke={CG_CORAL} strokeWidth={2} style={fx("ld-pop", 0.6)} />);
    el.push(<circle key="hy" cx={P(0, 0)[0] - 12} cy={P(0, 4)[1]} r={10} fill="none" stroke={CG_CORAL} strokeWidth={2} style={fx("ld-pop", 0.7)} />);
    pin(6, 4, CG_GOLD, undefined, 0.1, "p");
    el.push(<text key="q" x={P(6, 4)[0] - 4} y={P(6, 4)[1] - 13} textAnchor="middle" fontSize={15} fontWeight={900} fill={CG_GOLDD} style={fx("ld-pop", 0.2)}>?</text>);
  }
  if (variant === "order") {
    pin(5, 3, CG_TEAL, "(5, 3)", 0.2, "a"); pin(3, 5, CG_CORAL, "(3, 5)", 0.45, "b");
    // sits BETWEEN the two points (their midpoint) so it clearly reads "(5,3) ≠ (3,5)",
    // not floating alone in an empty corner.
    el.push(<text key="ne" x={P(4, 4)[0]} y={P(4, 4)[1] + 7} textAnchor="middle" fontSize={22} fontWeight={900} fill={CG_INK} style={fx("ld-pop", 0.75)}>≠</text>);
  }
  if (variant === "line") {
    const [tx, ty] = P(4, ymax), [bx, by] = P(4, 0);
    el.push(<g key="band" style={fx("ld-rise", 0.15)}><rect x={bx - 12} y={ty} width={24} height={by - ty} rx={7} fill={CG_GOLD} opacity={0.28} /></g>);
    [1, 2, 3, 4, 5, 6].forEach((y) => pin(4, y, CG_GOLD, undefined, 0.3 + y * 0.05, `d${y}`));
    lab(bx + 24, P(4, 3)[1] + 4, "x = 4", CG_GOLDD, "l", 0.75, "start");
    void tx; void by;
  }
  if (variant === "rect") {
    // matches finish-the-park: given opposite corners (2,2) & (6,5), find (6,2) & (2,5).
    const corners: [number, number][] = [[2, 2], [6, 2], [6, 5], [2, 5]];
    corners.forEach((c, i) => dash(P(...c), P(...corners[(i + 1) % 4]), CG_GOLD, `e${i}`, 0.2 + i * 0.12));
    pin(2, 2, CG_TEAL, "(2, 2)", 0.5, "a"); pin(6, 5, CG_TEAL, "(6, 5)", 0.65, "b");
    [[6, 2], [2, 5]].forEach((c, i) => el.push(<g key={`u${i}`} style={fx("ld-pop", 0.8 + i * 0.1)}>
      <circle cx={P(c[0], c[1])[0]} cy={P(c[0], c[1])[1]} r={8.5} fill="#fff" stroke={CG_GOLD} strokeWidth={2.4} strokeDasharray="3 3" />
      <text x={P(c[0], c[1])[0]} y={P(c[0], c[1])[1] + 4} textAnchor="middle" fontSize={13} fontWeight={900} fill={CG_GOLDD}>?</text>
    </g>));
  }
  if (variant === "route") {
    const stops: [number, number][] = [[1, 1], [1, 4], [5, 4]];
    stops.forEach((c, i) => { if (i) { const a = P(stops[i - 1][0], stops[i - 1][1]); dash(a, P(c[0], c[1]), CG_TEAL, `r${i}`, 0.2 + i * 0.2); } });
    stops.forEach((c, i) => pin(c[0], c[1], CG_TEAL, `(${c[0]}, ${c[1]})`, 0.2 + i * 0.15, `p${i}`));
  }
  if (variant === "quadrants") {
    // faint region tints for structure; plain-word labels the lesson actually uses
    // (no unexplained Roman numerals).
    el.push(<rect key="t1" x={P(0, ymax)[0]} y={P(0, ymax)[1]} width={xmax * CELL} height={ymax * CELL} fill={CG_TEAL} opacity={0.08} />);
    el.push(<rect key="t2" x={P(xmin, ymax)[0]} y={P(0, ymax)[1]} width={-xmin * CELL} height={ymax * CELL} fill="#8a6fb0" opacity={0.08} />);
    el.push(<rect key="t3" x={P(xmin, 0)[0]} y={P(0, 0)[1]} width={-xmin * CELL} height={-ymin * CELL} fill={CG_CORAL} opacity={0.08} />);
    el.push(<rect key="t4" x={P(0, 0)[0]} y={P(0, 0)[1]} width={xmax * CELL} height={-ymin * CELL} fill={CG_GOLD} opacity={0.1} />);
    const qlab = (x: number, y: number, word: string, signs: string, k: string, d: number) => {
      lab(P(x, y)[0], P(x, y)[1] - 3, word, CG_INK, k + "w", d);
      lab(P(x, y)[0], P(x, y)[1] + 13, signs, CG_NUM, k + "s", d + 0.05);
    };
    qlab(3, 2, "top-right", "(+, +)", "q1", 0.3); qlab(-3, 2, "top-left", "(−, +)", "q2", 0.4);
    qlab(-3, -2, "bottom-left", "(−, −)", "q3", 0.5); qlab(3, -2, "bottom-right", "(+, −)", "q4", 0.6);
  }
  if (variant === "negative") {
    dash(P(0, 0), P(-4, 0), CG_TEAL, "d1", 0.15); lab((P(0, 0)[0] + P(-4, 0)[0]) / 2, P(-4, 0)[1] + 20, "4 west", CG_TEAL, "l1", 0.5);
    dash(P(-4, 0), P(-4, 2), CG_TEAL, "d2", 0.45); lab(P(-4, 1)[0] - 8, P(-4, 1)[1] + 4, "2 up", CG_TEAL, "l2", 0.7, "end");
    pin(-4, 2, CG_TEAL, "(−4, 2)", 0.9, "p");
  }
  if (variant === "reflect-x") {
    // mirror across the x-axis: across (x) stays, up (y) flips sign. (3,4) → (3,−4).
    el.push(<line key="mir" x1={P(xmin, 0)[0]} y1={P(0, 0)[1]} x2={P(xmax, 0)[0]} y2={P(0, 0)[1]} stroke={CG_CORAL} strokeWidth={2.5} strokeDasharray="5 4" style={fx("ld-rise", 0.1)} />);
    dash(P(3, 4), P(3, -4), CG_CORAL, "d", 0.45);
    pin(3, 4, CG_TEAL, undefined, 0.3, "a"); pin(3, -4, CG_CORAL, undefined, 0.6, "b");
    lab(P(3, 4)[0] + 12, P(3, 4)[1] + 4, "(3, 4)", CG_TEAL, "la", 0.4, "start");
    lab(P(3, -4)[0] + 12, P(3, -4)[1] + 4, "(3, −4)", CG_CORAL, "lb", 0.7, "start");
    lab(P(-4, 0)[0], P(0, 0)[1] - 7, "mirror = x-axis", CG_CORAL, "lm", 0.2, "middle");
  }
  if (variant === "reflect-y") {
    // mirror across the y-axis: up (y) stays, across (x) flips sign. (3,4) → (−3,4)
    // — matches the beat text and the (3,4) café used by reflect-x / reflect-both.
    el.push(<line key="mir" x1={P(0, ymax)[0]} y1={P(0, ymax)[1]} x2={P(0, ymin)[0]} y2={P(0, ymin)[1]} stroke={CG_CORAL} strokeWidth={2.5} strokeDasharray="5 4" style={fx("ld-rise", 0.1)} />);
    dash(P(3, 4), P(-3, 4), CG_CORAL, "d", 0.45);
    pin(3, 4, CG_TEAL, undefined, 0.3, "a"); pin(-3, 4, CG_CORAL, undefined, 0.6, "b");
    lab(P(3, 4)[0] + 12, P(3, 4)[1] - 9, "(3, 4)", CG_TEAL, "la", 0.4, "start");
    lab(P(-3, 4)[0] - 12, P(-3, 4)[1] - 9, "(−3, 4)", CG_CORAL, "lb", 0.7, "end");
    lab(P(0, ymax)[0] + 6, P(0, ymax)[1] - 4, "mirror = y-axis", CG_CORAL, "lm", 0.2, "start");
  }
  if (variant === "reflect-both") {
    // a point + its three mirrors = the four corners of a rectangle.
    const cs: [number, number][] = [[3, 4], [-3, 4], [-3, -4], [3, -4]];
    cs.forEach((c, i) => dash(P(...c), P(...cs[(i + 1) % 4]), CG_TEAL, `e${i}`, 0.2 + i * 0.12));
    cs.forEach((c, i) => pin(c[0], c[1], i === 0 ? CG_TEAL : CG_CORAL, undefined, 0.4 + i * 0.1, `p${i}`));
    lab(P(0, 4)[0], P(0, 4)[1] - 7, "6 across", CG_TEAL, "lw", 0.7);
    lab(P(3, 4)[0] + 11, P(3, 4)[1] + 4, "(3, 4)", CG_TEAL, "la", 0.5, "start");
    lab(P(-3, -4)[0] - 11, P(-3, -4)[1] + 4, "(−3, −4)", CG_CORAL, "lb", 0.8, "end");
  }
  if (variant === "distance") {
    // aligned to how-many-blocks (y = 3): (−4,3) to (5,3) = 9 blocks across zero.
    el.push(<line key="seg" x1={P(-4, 3)[0]} y1={P(-4, 3)[1]} x2={P(5, 3)[0]} y2={P(5, 3)[1]} stroke={CG_TEAL} strokeWidth={3.5} style={fx("ld-flow", 0.2)} />);
    pin(-4, 3, CG_TEAL, undefined, 0.3, "a"); pin(5, 3, CG_TEAL, undefined, 0.5, "b");
    lab(P(-4, 3)[0], P(-4, 3)[1] + 20, "(−4, 3)", CG_TEAL, "la", 0.35);
    lab(P(5, 3)[0], P(5, 3)[1] + 20, "(5, 3)", CG_TEAL, "lb", 0.55);
    el.push(<text key="l" x={P(0.5, 3)[0]} y={P(0, 3)[1] - 11} textAnchor="middle" fontSize={13} fontWeight={900} fill={CG_GOLDD} stroke="#fff" strokeWidth={3.2} paintOrder="stroke" style={fx("ld-rise", 0.7)}>9 blocks</text>);
  }

  return (
    <Frame w={W} h={H}>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" height="100%" className="absolute inset-0">
        <g style={fx("ld-rise", 0)}>{el}</g>
      </svg>
    </Frame>
  );
}

/** Registry: explainer.diagram key → component. Keys are enumerated in the
 *  lesson schema so a typo fails `validate:lessons`, not a live classroom. */
export const LESSON_DIAGRAMS: Record<string, ComponentType> = {
  "coord-axes": () => <CoordDiagram variant="axes" />,
  "coord-origin": () => <CoordDiagram variant="origin" />,
  "coord-plot": () => <CoordDiagram variant="plot" />,
  "coord-read": () => <CoordDiagram variant="read" />,
  "coord-order": () => <CoordDiagram variant="order" />,
  "coord-line": () => <CoordDiagram variant="line" />,
  "coord-rect": () => <CoordDiagram variant="rect" />,
  "coord-route": () => <CoordDiagram variant="route" />,
  "coord-quadrants": () => <CoordDiagram variant="quadrants" />,
  "coord-negative": () => <CoordDiagram variant="negative" />,
  "coord-reflect-x": () => <CoordDiagram variant="reflect-x" />,
  "coord-reflect-y": () => <CoordDiagram variant="reflect-y" />,
  "coord-reflect-both": () => <CoordDiagram variant="reflect-both" />,
  "coord-distance": () => <CoordDiagram variant="distance" />,
  "equiv-recut": EquivRecutDiagram,
  "unit-fraction": UnitFractionDiagram,
  "equal-vs-unequal": EqualVsUnequalDiagram,
  "compare-parts": ComparePartsDiagram,
  "benchmark-half": BenchmarkHalfDiagram,
  "count-parts": CountPartsDiagram,
  "add-combine": AddCombineDiagram,
  "sub-takeaway": SubTakeawayDiagram,
  "pv-places": () => <PvPlaces />,
  "pv-make-a-ten": () => <PvGroup unit="ten" />,
  // the build-14 beat: 10 rooms make the floor, and the 4 rooms still owed are
  // drawn beside it, so the screen comes back to the order it opened with.
  "pv-make-a-ten-14": () => <PvGroup unit="ten" leftover={4} />,
  "pv-make-a-hundred": () => <PvGroup unit="hundred" />,
  "pv-num-14": () => <PvNumber h={0} t={1} o={4} />,
  "pv-num-23": () => <PvNumber h={0} t={2} o={3} />,
  "pv-num-32": () => <PvNumber h={0} t={3} o={2} />,
  "pv-num-234": () => <PvNumber h={2} t={3} o={4} />,
  "pv-num-253": () => <PvNumber h={2} t={5} o={3} />,
  "pv-num-340": () => <PvNumber h={3} t={4} o={0} />,
  "pv-num-406": () => <PvNumber h={4} t={0} o={6} zero />,
  "pv-compare-340-380": () => <PvCompare a={340} b={380} />,
  "pv-recap-tens": () => <PvRecap top="ten" />,
  "pv-recap-hundreds": () => <PvRecap top="hundred" />,
  "variable-boxes": VariableBoxesDiagram,
  "set-replace": SetReplaceDiagram,
  "aim-choice": AimChoiceDiagram,
  "repeat-kicks": RepeatKicksDiagram,
  "value-band": ValueBandDiagram,
  "whistle-event": WhistleEventDiagram,
  "if-else-fork": IfElseForkDiagram,
  "else-covers": ElseCoversDiagram,
  "five-lives": FiveLivesDiagram,
  "kit-flow": KitFlowDiagram,
  "qualifier-board": QualifierBoardDiagram,
};
