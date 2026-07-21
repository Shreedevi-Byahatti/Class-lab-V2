/* ── LessonDiagrams — coded, emoji-free teaching visuals for explainer slides.
 *  A slide opts in via `explainer.diagram: "<key>"` (schema-enumed); the card
 *  then renders the keyed component in place of the ✓ checklist. Visuals are
 *  drawn in code (SVG + the lesson's real sprite sheets) so they stay crisp at
 *  any size: each diagram is a FIXED design-space canvas sized to fit the
 *  4:3 fitbox floor (~512px of content width) and the whole card scales
 *  uniformly via the deck's contentScale — nothing inside ever rewraps or
 *  breaks. Add a diagram = add a component + registry line + schema enum.
 *
 *  Shared palette mirrors the app: ink outlines, Blockly-family block colours
 *  (variables purple, loops orange, events yellow, sensor teal, shoot green).
 */
import type { ComponentType } from "react";
import { FootballSprite, KEEPER_POSE, KEEPER_MIRA_POSE } from "@/lib/blockly/stages/footballScene";

const INK = "#2b3350";
const OPEN_GREEN = "#2b8a3e";
const COVER_RED = "#be2032";
const BLOCK_PURPLE = "#8839ef";
const LOOP_ORANGE = "#e8862f";
const EVENT_YELLOW = "#d9a012";
const SENSE_TEAL = "#0e9488";
const GRAY = "#64748b";
const SUB = "#475069";

/* ─── primitives ─────────────────────────────────────────────────────────── */

function BlockPill({ x, y, w, label, color, h = 30, fs = 12.5 }: { x: number; y: number; w: number; label: string; color: string; h?: number; fs?: number }) {
  return (
    <>
      <rect x={x} y={y} width={w} height={h} rx={h / 3.2} fill={color} />
      <text x={x + w / 2} y={y + h / 2 + fs * 0.36} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#ffffff">{label}</text>
    </>
  );
}

function Tile({ cx, y, label, w = 36 }: { cx: number; y: number; label: string; w?: number }) {
  return (
    <>
      <rect x={cx - w / 2} y={y} width={w} height={21} rx={5} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
      <text x={cx} y={y + 15} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>{label}</text>
    </>
  );
}

/** Open cardboard box with a name plate; top edge of the flaps is y. */
function CardBox({ cx, y, label }: { cx: number; y: number; label: string }) {
  const fx = cx - 42; // front-left
  return (
    <>
      <polygon points={`${fx + 4},${y + 20} ${fx + 12},${y} ${fx + 40},${y} ${fx + 42},${y + 20}`} fill="#d9a066" stroke="#8a5a2b" strokeWidth={1.5} />
      <polygon points={`${fx + 42},${y + 20} ${fx + 44},${y} ${fx + 72},${y} ${fx + 80},${y + 20}`} fill="#d9a066" stroke="#8a5a2b" strokeWidth={1.5} />
      <rect x={fx} y={y + 20} width={84} height={30} rx={6} fill="#e9c69b" stroke="#8a5a2b" strokeWidth={2} />
      <rect x={cx - 28} y={y + 27} width={56} height={17} rx={4} fill="#ffffff" stroke="#8a5a2b" strokeWidth={1.2} />
      <text x={cx} y={y + 40} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{label}</text>
    </>
  );
}

function HArrow({ x1, x2, y, color = GRAY }: { x1: number; x2: number; y: number; color?: string }) {
  return (
    <>
      <line x1={x1} y1={y} x2={x2 - 8} y2={y} stroke={color} strokeWidth={2.5} />
      <polygon points={`${x2},${y} ${x2 - 10},${y - 5} ${x2 - 10},${y + 5}`} fill={color} />
    </>
  );
}

function VArrow({ x, y1, y2, color = GRAY }: { x: number; y1: number; y2: number; color?: string }) {
  return (
    <>
      <line x1={x} y1={y1} x2={x} y2={y2 - 8} stroke={color} strokeWidth={2.5} />
      <polygon points={`${x},${y2} ${x - 5},${y2 - 10} ${x + 5},${y2 - 10}`} fill={color} />
    </>
  );
}

function Ball({ cx, cy, r = 10 }: { cx: number; cy: number; r?: number }) {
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
function NetPatch({ x, y, w, h }: { x: number; y: number; w: number; h: number }) {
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

function TagPill({ cx, y, label, color, fs = 10.5 }: { cx: number; y: number; label: string; color: string; fs?: number }) {
  const w = label.length * fs * 0.62 + 18;
  return (
    <>
      <rect x={cx - w / 2} y={y} width={w} height={20} rx={10} fill={color} />
      <text x={cx} y={y + 14} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#ffffff">{label}</text>
    </>
  );
}

function Caption({ cx, y, text, fs = 11.5 }: { cx: number; y: number; text: string; fs?: number }) {
  return <text x={cx} y={y} textAnchor="middle" fontSize={fs} fontWeight="700" fill={SUB}>{text}</text>;
}

function Frame({ w, h, children }: { w: number; h: number; children: React.ReactNode }) {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: w, height: h }}>
      {children}
    </div>
  );
}

/* ─── step 1 · variables: two named boxes ────────────────────────────────── */

function VariableBoxesDiagram() {
  return (
    <Frame w={500} h={205}>
      <svg viewBox="0 0 500 205" width="100%" height="100%" className="absolute inset-0">
        <BlockPill x={75} y={14} w={150} label="set power to 3" color={BLOCK_PURPLE} />
        <BlockPill x={280} y={14} w={140} label="set aim to left" color={BLOCK_PURPLE} />
        <VArrow x={150} y1={48} y2={66} />
        <VArrow x={350} y1={48} y2={66} />
        <Tile cx={150} y={70} label="3" />
        <Tile cx={350} y={70} label="left" />
        <CardBox cx={150} y={100} label="power" />
        <CardBox cx={350} y={100} label="aim" />
        <Caption cx={150} y={180} text="a NUMBER box" />
        <Caption cx={350} y={180} text="a CHOICE box" />
        <Caption cx={250} y={200} text="two boxes, two names — the program remembers what you put in" fs={11} />
      </svg>
    </Frame>
  );
}

/* ─── step 2 · SET: put, replace, and shoot uses the box ─────────────────── */

function SetReplaceDiagram() {
  return (
    <Frame w={500} h={210}>
      <svg viewBox="0 0 500 210" width="100%" height="100%" className="absolute inset-0">
        {/* 1 · put */}
        <BlockPill x={24} y={16} w={132} label="set power to 3" color={BLOCK_PURPLE} fs={11.5} />
        <VArrow x={90} y1={50} y2={66} />
        <Tile cx={90} y={72} label="3" />
        <CardBox cx={90} y={100} label="power" />
        <Caption cx={90} y={180} text="3 goes in" />
        <HArrow x1={172} x2={200} y={105} />
        {/* 2 · replace */}
        <BlockPill x={198} y={16} w={132} label="set power to 5" color={BLOCK_PURPLE} fs={11.5} />
        <VArrow x={264} y1={50} y2={66} />
        <g transform="rotate(-14 224 56)" opacity={0.7}>
          <Tile cx={224} y={46} label="3" />
        </g>
        <line x1={210} y1={48} x2={238} y2={66} stroke={COVER_RED} strokeWidth={2.5} />
        <line x1={238} y1={48} x2={210} y2={66} stroke={COVER_RED} strokeWidth={2.5} />
        <Tile cx={264} y={72} label="5" />
        <CardBox cx={264} y={100} label="power" />
        <Caption cx={264} y={180} text="5 replaces 3" />
        <HArrow x1={346} x2={374} y={105} />
        {/* 3 · shoot reads the box */}
        <BlockPill x={385} y={16} w={90} label="shoot" color={OPEN_GREEN} />
        <VArrow x={430} y1={50} y2={70} />
        <line x1={398} y1={112} x2={416} y2={104} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
        <line x1={396} y1={122} x2={414} y2={114} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
        <line x1={400} y1={132} x2={418} y2={124} stroke={GRAY} strokeWidth={2} strokeLinecap="round" />
        <Ball cx={438} cy={112} r={11} />
        <TagPill cx={430} y={140} label="kick power = 5" color={BLOCK_PURPLE} />
        <Caption cx={430} y={180} text="shoot uses the box" />
        <Caption cx={250} y={202} text="one box, one value — always the newest" fs={11} />
      </svg>
    </Frame>
  );
}

/* ─── step 5 · loops: write once, runs three times, power climbs ─────────── */

function RepeatKicksDiagram() {
  return (
    <Frame w={500} h={225}>
      <svg viewBox="0 0 500 225" width="100%" height="100%" className="absolute inset-0">
        {/* the loop block (C-shape) */}
        <rect x={24} y={34} width={190} height={26} rx={8} fill={LOOP_ORANGE} />
        <text x={119} y={52} textAnchor="middle" fontSize={12.5} fontWeight="800" fill="#ffffff">repeat 3 times</text>
        <rect x={24} y={58} width={12} height={70} fill={LOOP_ORANGE} />
        <BlockPill x={48} y={66} w={150} h={24} label="shoot" color={OPEN_GREEN} fs={11} />
        <BlockPill x={48} y={96} w={150} h={24} label="change power by 1" color={BLOCK_PURPLE} fs={11} />
        <rect x={24} y={126} width={190} height={12} rx={6} fill={LOOP_ORANGE} />
        <path d="M 222 120 A 26 26 0 0 0 222 62" fill="none" stroke={LOOP_ORANGE} strokeWidth={2.5} strokeDasharray="4 3" />
        <polygon points="222,58 216,68 229,68" fill={LOOP_ORANGE} />
        <HArrow x1={244} x2={274} y={92} />
        {/* three kicks, climbing */}
        {[0, 1, 2].map((i) => (
          <g key={i}>
            <Caption cx={306} y={53 + i * 42} text={`kick ${i + 1}`} fs={10.5} />
            <Ball cx={348} cy={48 + i * 42} r={10} />
            <TagPill cx={412} y={38 + i * 42} label={`power ${i + 1}`} color={BLOCK_PURPLE} />
          </g>
        ))}
        <TagPill cx={470} y={59} label="+1" color={LOOP_ORANGE} fs={10} />
        <TagPill cx={470} y={101} label="+1" color={LOOP_ORANGE} fs={10} />
        <Caption cx={250} y={190} text="write it ONCE — the loop runs it three times" />
        <Caption cx={250} y={210} text="set REPLACES the value, change ADDS to it: 1, 2, 3" fs={11} />
      </svg>
    </Frame>
  );
}

/* ─── step 6 · the value matters: the green band on the power meter ──────── */

function ValueBandDiagram() {
  const cell = (n: number) => 150 - (n - 1) * 34;
  return (
    <Frame w={500} h={205}>
      <svg viewBox="0 0 500 205" width="100%" height="100%" className="absolute inset-0">
        {/* the meter, green band 2–4 */}
        {[1, 2, 3, 4, 5].map((n) => (
          <g key={n}>
            <rect x={38} y={cell(n)} width={30} height={26} rx={6}
              fill={n >= 2 && n <= 4 ? "#c9ecc4" : "#f6d5d8"} stroke={n >= 2 && n <= 4 ? OPEN_GREEN : COVER_RED} strokeWidth={1.6} />
            <text x={26} y={cell(n) + 18} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={SUB}>{n}</text>
          </g>
        ))}
        {/* power 5 → over the low bar */}
        <HArrow x1={76} x2={120} y={cell(5) + 13} />
        <rect x={286} y={36} width={100} height={5} rx={2.5} fill="#ffffff" stroke={INK} strokeWidth={1.4} />
        <path d="M 130 30 Q 240 -6 330 24" fill="none" stroke={COVER_RED} strokeWidth={2} strokeDasharray="5 4" />
        <Ball cx={336} cy={22} r={9} />
        <TagPill cx={444} y={19} label="over the bar" color={COVER_RED} />
        {/* power 3 → goal */}
        <HArrow x1={76} x2={120} y={cell(3) + 13} />
        <NetPatch x={286} y={78} w={100} h={44} />
        <Ball cx={336} cy={100} r={9} />
        <TagPill cx={444} y={90} label="GOAL" color={OPEN_GREEN} />
        {/* power 1 → too soft, caught */}
        <HArrow x1={76} x2={120} y={cell(1) + 13} />
        <TagPill cx={444} y={153} label="too soft — caught" color={COVER_RED} />
        <Caption cx={250} y={198} text="same blocks, new value, new result — goals live in the green band: 2, 3 or 4" fs={11} />
      </svg>
      {/* the keeper snatches the soft one (real sheet pose) */}
      <div className="absolute" style={{ left: 300, top: 122, zIndex: 10 }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.caught} height={52} />
      </div>
    </Frame>
  );
}

/* ─── step 7 · events: the whistle runs your blocks ──────────────────────── */

function WhistleEventDiagram() {
  return (
    <Frame w={500} h={210}>
      <svg viewBox="0 0 500 210" width="100%" height="100%" className="absolute inset-0">
        {/* whistle */}
        <rect x={40} y={52} width={58} height={32} rx={16} fill="#f2c14e" stroke={INK} strokeWidth={2} />
        <rect x={94} y={60} width={24} height={13} rx={4} fill="#f2c14e" stroke={INK} strokeWidth={2} />
        <circle cx={52} cy={92} r={9} fill="none" stroke={INK} strokeWidth={2.4} />
        <circle cx={68} cy={68} r={5} fill={INK} />
        <path d="M 126 48 A 14 14 0 0 1 126 84" fill="none" stroke={EVENT_YELLOW} strokeWidth={2.4} />
        <path d="M 134 40 A 24 24 0 0 1 134 92" fill="none" stroke={EVENT_YELLOW} strokeWidth={2.4} opacity={0.7} />
        <Caption cx={80} y={122} text="the whistle blows" fs={10.5} />
        <HArrow x1={150} x2={176} y={92} />
        {/* the hat rule with your kick inside */}
        <path d="M 186 56 Q 258 26 330 56 L 330 60 L 186 60 Z" fill={EVENT_YELLOW} />
        <rect x={186} y={58} width={144} height={26} rx={5} fill={EVENT_YELLOW} />
        <text x={258} y={76} textAnchor="middle" fontSize={11} fontWeight="800" fill="#ffffff">when the whistle blows</text>
        <BlockPill x={198} y={88} w={120} h={20} label="aim left" color={BLOCK_PURPLE} fs={10.5} />
        <BlockPill x={198} y={112} w={120} h={20} label="set power 3" color={BLOCK_PURPLE} fs={10.5} />
        <BlockPill x={198} y={136} w={120} h={20} label="shoot" color={OPEN_GREEN} fs={10.5} />
        <HArrow x1={342} x2={368} y={92} />
        {/* it runs round after round */}
        <NetPatch x={374} y={52} w={104} h={54} />
        <Ball cx={400} cy={80} r={9} />
        <Ball cx={448} cy={68} r={9} />
        <Caption cx={400} y={126} text="round 1" fs={9.5} />
        <Caption cx={448} y={126} text="round 2" fs={9.5} />
        <Caption cx={250} y={172} text="an event is a when-this-happens rule" />
        <Caption cx={250} y={192} text="the WORLD decides when — every whistle runs your blocks again" fs={11} />
      </svg>
    </Frame>
  );
}

/* ─── step 8 · if / else: one question, two answers ──────────────────────── */

function IfElseForkDiagram() {
  return (
    <Frame w={500} h={215}>
      <svg viewBox="0 0 500 215" width="100%" height="100%" className="absolute inset-0">
        <rect x={140} y={8} width={220} height={30} rx={15} fill={SENSE_TEAL} />
        <text x={250} y={28} textAnchor="middle" fontSize={12} fontWeight="800" fill="#ffffff">is the keeper on the left?</text>
        <line x1={215} y1={40} x2={140} y2={62} stroke={OPEN_GREEN} strokeWidth={2.5} />
        <polygon points="134,64 146,60 142,70" fill={OPEN_GREEN} />
        <line x1={285} y1={40} x2={360} y2={62} stroke={GRAY} strokeWidth={2.5} />
        <polygon points="366,64 354,60 358,70" fill={GRAY} />
        <TagPill cx={158} y={38} label="YES" color={OPEN_GREEN} fs={10} />
        <TagPill cx={342} y={38} label="NO" color={GRAY} fs={10} />
        {/* YES: he IS left → the right side is open */}
        <NetPatch x={55} y={70} w={150} h={68} />
        <path d="M 130 150 Q 165 120 185 96" fill="none" stroke={OPEN_GREEN} strokeWidth={2.2} strokeDasharray="5 4" />
        <Ball cx={188} cy={92} r={9} />
        {/* NO: he is NOT left → the left side is open */}
        <NetPatch x={295} y={70} w={150} h={68} />
        <path d="M 370 150 Q 335 120 315 96" fill="none" stroke={OPEN_GREEN} strokeWidth={2.2} strokeDasharray="5 4" />
        <Ball cx={312} cy={92} r={9} />
        <BlockPill x={75} y={148} w={110} h={26} label="aim right" color={BLOCK_PURPLE} fs={11.5} />
        <BlockPill x={315} y={148} w={110} h={26} label="aim left" color={BLOCK_PURPLE} fs={11.5} />
        <Caption cx={130} y={192} text="THEN branch" fs={10} />
        <Caption cx={370} y={192} text="ELSE branch" fs={10} />
        <Caption cx={250} y={210} text="the sensor looks at the pitch fresh, every round" fs={11} />
      </svg>
      <div className="absolute" style={{ left: 62, top: 82, zIndex: 10 }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.set} height={54} />
      </div>
      <div className="absolute" style={{ left: 396, top: 82, zIndex: 10 }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.set} height={54} />
      </div>
    </Frame>
  );
}

/* ─── step 10 · Mira: two branches cover all three corners ───────────────── */

function ElseCoversDiagram() {
  return (
    <Frame w={500} h={210}>
      <svg viewBox="0 0 500 210" width="100%" height="100%" className="absolute inset-0">
        <NetPatch x={30} y={22} w={130} h={62} />
        <NetPatch x={185} y={22} w={130} h={62} />
        <NetPatch x={340} y={22} w={130} h={62} />
        <Caption cx={95} y={16} text="on the LEFT" fs={10} />
        <Caption cx={250} y={16} text="in the MIDDLE" fs={10} />
        <Caption cx={405} y={16} text="on the RIGHT" fs={10} />
        {/* left case → aim right; the other two → ELSE → aim left */}
        <line x1={95} y1={90} x2={95} y2={128} stroke={OPEN_GREEN} strokeWidth={2.5} />
        <polygon points="95,134 90,124 100,124" fill={OPEN_GREEN} />
        <line x1={250} y1={90} x2={330} y2={128} stroke={GRAY} strokeWidth={2.5} />
        <polygon points="335,131 323,129 329,120" fill={GRAY} />
        <line x1={405} y1={90} x2={360} y2={128} stroke={GRAY} strokeWidth={2.5} />
        <polygon points="355,131 361,120 367,129" fill={GRAY} />
        <text x={110} y={114} fontSize={9.5} fontWeight="700" fill={OPEN_GREEN}>YES</text>
        <text x={288} y={106} fontSize={9.5} fontWeight="700" fill={GRAY}>else</text>
        <text x={392} y={106} fontSize={9.5} fontWeight="700" fill={GRAY}>else</text>
        <BlockPill x={40} y={136} w={110} h={26} label="aim right" color={BLOCK_PURPLE} fs={11.5} />
        <BlockPill x={290} y={136} w={110} h={26} label="aim left" color={BLOCK_PURPLE} fs={11.5} />
        <Caption cx={250} y={188} text="one question, two answers — and they cover ALL THREE corners" fs={11} />
      </svg>
      <div className="absolute" style={{ left: 40, top: 34, zIndex: 10 }}>
        <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={48} />
      </div>
      <div className="absolute" style={{ left: 230, top: 34, zIndex: 10 }}>
        <FootballSprite sheet="keeperMira" pose={KEEPER_MIRA_POSE.set} height={48} />
      </div>
      <div className="absolute" style={{ left: 426, top: 34, zIndex: 10 }}>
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
        <text x={20} y={30} fontSize={11} fontWeight="800" fill={SUB} letterSpacing="0.08em">LIVES</text>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}>{slot(84 + i * 44, 12)}</g>)}
        {[0, 1, 2, 3].map((i) => <g key={i}>{slot(84 + i * 44, 58)}</g>)}
        {slot(84 + 4 * 44, 58, true)}
        <line x1={264} y1={60} x2={290} y2={82} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />
        <line x1={290} y1={60} x2={264} y2={82} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />
        <TagPill cx={392} y={61} label="a save or a miss = −1" color={COVER_RED} />
        <TagPill cx={148} y={110} label="0 left — the final is lost" color={COVER_RED} />
        <TagPill cx={368} y={110} label="read her right — keep all five" color={OPEN_GREEN} />
      </svg>
    </Frame>
  );
}

/* ─── step 13 · AI as a tool: words in, kit out ──────────────────────────── */

function KitFlowDiagram() {
  return (
    <Frame w={500} h={195}>
      <svg viewBox="0 0 500 195" width="100%" height="100%" className="absolute inset-0">
        {/* your words */}
        <rect x={20} y={26} width={150} height={112} rx={10} fill="#ffffff" stroke={INK} strokeWidth={1.6} />
        <text x={95} y={56} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"blue + gold"</text>
        <text x={95} y={82} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"lightning stripes"</text>
        <text x={95} y={108} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>"star badge"</text>
        <Caption cx={95} y={158} text="your words" />
        <HArrow x1={180} x2={208} y={82} />
        {/* the computer draws */}
        <line x1={244} y1={30} x2={268} y2={54} stroke={INK} strokeWidth={5} strokeLinecap="round" />
        <polygon points="268,54 280,66 262,72 256,60" fill={EVENT_YELLOW} stroke={INK} strokeWidth={1.4} />
        <BlockPill x={212} y={70} w={124} h={28} label="the computer draws" color={BLOCK_PURPLE} fs={10.5} />
        <Caption cx={274} y={158} text="press Play" />
        <HArrow x1={344} x2={370} y={82} />
        {/* your kit */}
        <path d="M 400 42 L 425 30 L 450 42 L 466 58 L 452 70 L 452 128 Q 425 137 398 128 L 398 70 L 384 58 Z"
          fill="#dbeafe" stroke={INK} strokeWidth={2} />
        <rect x={396} y={84} width={58} height={8} rx={3} fill={EVENT_YELLOW} opacity={0.9} transform="rotate(-8 425 88)" />
        <rect x={396} y={100} width={58} height={8} rx={3} fill={EVENT_YELLOW} opacity={0.9} transform="rotate(-8 425 104)" />
        <path d="M 425 52 l 3.5 7.5 8 1 -5.8 5.6 1.4 8 -7.1 -3.8 -7.1 3.8 1.4 -8 -5.8 -5.6 8 -1 Z" fill={EVENT_YELLOW} stroke={INK} strokeWidth={1} />
        <Caption cx={425} y={158} text="your kit" />
        <Caption cx={250} y={185} text="better words, better kit — change the words and press Play again" fs={11} />
      </svg>
    </Frame>
  );
}

/* ─── step 3 · the aim CHOICE box beats the centre keeper ────────────────── */

function AimChoiceDiagram() {
  return (
    <div aria-hidden className="relative shrink-0" style={{ width: 500, height: 232 }}>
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
        <text x="135" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">left</text>
        <text x="365" y="180" textAnchor="middle" fontSize="13" fontWeight="800" fill="#475069">right</text>

        {/* the SET block feeding the box */}
        <rect x="18" y="196" width="138" height="30" rx="9" fill={BLOCK_PURPLE} />
        <text x="87" y="216" textAnchor="middle" fontSize="12.5" fontWeight="800" fill="#ffffff">set aim to left</text>
        <line x1="160" y1="211" x2="192" y2="211" stroke="#64748b" strokeWidth="2.5" />
        <polygon points="200,211 190,206 190,216" fill="#64748b" />

        {/* the AIM box — open flaps, name plate, the choice tile dropping in */}
        <polygon points="212,196 220,176 248,176 250,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
        <polygon points="250,196 252,176 280,176 288,196" fill="#d9a066" stroke="#8a5a2b" strokeWidth="1.5" />
        <rect x="208" y="196" width="84" height="30" rx="6" fill="#e9c69b" stroke="#8a5a2b" strokeWidth="2" />
        <rect x="222" y="203" width="56" height="17" rx="4" fill="#ffffff" stroke="#8a5a2b" strokeWidth="1.2" />
        <text x="250" y="216" textAnchor="middle" fontSize="12" fontWeight="800" fill={INK}>aim</text>
        <rect x="232" y="166" width="36" height="21" rx="5" fill="#ffffff" stroke={INK} strokeWidth="1.6" />
        <text x="250" y="181" textAnchor="middle" fontSize="11.5" fontWeight="800" fill={INK}>left</text>

        {/* the kick follows the box: dashed path from the box to the OPEN side */}
        <path d="M 232 170 C 205 140, 180 122, 150 102" fill="none" stroke={OPEN_GREEN} strokeWidth="2.5" strokeDasharray="5 4" />
        <polygon points="146,96 158,100 150,110" fill={OPEN_GREEN} />
        {/* ball in the open-left net */}
        <circle cx="134" cy="88" r="10" fill="#ffffff" stroke={INK} strokeWidth="1.8" />
        <circle cx="134" cy="86" r="2.6" fill={INK} />
        <circle cx="129" cy="92" r="2" fill={INK} />
        <circle cx="139" cy="92" r="2" fill={INK} />
      </svg>

      {/* the real Kova sprite, planted in the centre lane (art continuity with
          the stage the child plays two clicks later) */}
      <div className="absolute" style={{ left: 210, top: 48, zIndex: 10 }}>
        <FootballSprite sheet="keeper" pose={KEEPER_POSE.centre} height={100} />
      </div>
      <div
        className="absolute rounded-full font-extrabold text-white"
        style={{ left: 250, top: 142, transform: "translateX(-50%)", zIndex: 20, background: "rgba(30,36,60,0.85)", fontSize: 9.5, padding: "1.5px 8px", letterSpacing: "0.05em" }}
      >
        KOVA
      </div>

      {/* lane verdict pills */}
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 135, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px" }}>
        open
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 250, top: 28, transform: "translateX(-50%)", zIndex: 20, background: COVER_RED, fontSize: 10, padding: "2px 9px" }}>
        covered
      </div>
      <div className="absolute rounded-full font-extrabold text-white" style={{ left: 365, top: 28, transform: "translateX(-50%)", zIndex: 20, background: OPEN_GREEN, fontSize: 10, padding: "2px 9px" }}>
        open
      </div>
    </div>
  );
}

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

/** Registry: explainer.diagram key → component. Keys are enumerated in the
 *  lesson schema so a typo fails `validate:lessons`, not a live classroom. */
export const LESSON_DIAGRAMS: Record<string, ComponentType> = {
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
};
