/* ── Teach the Machine (Grades 1–2) — the teaching pictures ─────────────────
 *
 * The module shipped with 54 text-only explainer slides. A six-year-old reads
 * a picture of a card landing in a tray and skims a sentence that says the
 * same thing, so every teaching explainer gets a drawn one.
 *
 * These are the module's nouns, drawn once and reused: a doodle CARD (the
 * child's drawing), a NAME TAG, a labelled TRAY, the neutral LEARNER panel,
 * the separate TEST PAD, the three-button human CHECK, a mini BLOCK row and a
 * WORLD tile. A child who learns to read one reads all fifty-four, and
 * lesson 7's circle is visibly the same circle as lesson 2's.
 *
 * The shapes are real vector paths, never emoji: circles and triangles ARE
 * the subject matter here, so the picture must show the same outline the
 * bench rasterizes (and a bundled emoji font is banned, CLAUDE.md §7).
 *
 * The learner is a TOOL panel, never a face: the curriculum is explicit that
 * the classifier is not the mentor and must not look like a creature being
 * fed. Coded SVG, not generated art, because these carry the MECHANISM —
 * which tray, which way up, which block — and must not drift from the bench.
 *
 * Registered into ConceptBeats' ALL_DIAGRAMS, so a beat reaches one by name:
 * `explainer: { term, text, diagram: "doodle-drawing-plus-name" }`.
 */
import type { ComponentType, ReactNode } from "react";
// relative, not "@/": validate-lessons reads this headless, where no vite alias resolves
import { Frame, fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE } from "./LessonDiagrams";

/* ─── palette ─────────────────────────────────────────────────────────────── */
export const PAPER = "#ffffff";
export const EDGE = "#d9d2ee";
export const MUTED = "#8b86a4";
export const WORLD_BLUE = "#4EA1FF";
export const EVENT_AMBER = "#d9a012";
export const WASH = "#faf8ff";

/* ─── the kit ─────────────────────────────────────────────────────────────── */

/** The shapes the module teaches, as outlines a child could have drawn.
 *  `rot` tilts a triangle so "which way up" is drawable (lesson 4). */
export type Glyph = "circle" | "triangle" | "oval" | "zigzag" | "cloud" | "square" | "blank";
export function Shape({ cx, cy, r, kind, rot = 0, tone = INK, w = 3 }: { cx: number; cy: number; r: number; kind: Glyph; rot?: number; tone?: string; w?: number }) {
  const common = { fill: "none", stroke: tone, strokeWidth: w, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (kind === "blank") return null;
  if (kind === "circle") return <circle cx={cx} cy={cy} r={r} {...common} />;
  if (kind === "oval") return <ellipse cx={cx} cy={cy} rx={r * 1.25} ry={r * 0.66} transform={`rotate(${rot || 20} ${cx} ${cy})`} {...common} />;
  if (kind === "square") return <rect x={cx - r} y={cy - r} width={r * 2} height={r * 2} rx={2} {...common} />;
  if (kind === "cloud") return (
    <g {...common}>
      <circle cx={cx - r * 0.7} cy={cy + r * 0.18} r={r * 0.52} /><circle cx={cx} cy={cy - r * 0.2} r={r * 0.64} /><circle cx={cx + r * 0.7} cy={cy + r * 0.18} r={r * 0.52} />
    </g>
  );
  if (kind === "zigzag") {
    const p = [-1, -0.5, 0, 0.5, 1].map((t, i) => `${cx + t * r * 1.15},${cy + (i % 2 ? -1 : 1) * r * 0.5}`).join(" ");
    return <polyline points={p} {...common} />;
  }
  const pts = [0, 1, 2].map((i) => {
    const a = rot * (Math.PI / 180) - Math.PI / 2 + (i * 2 * Math.PI) / 3;
    return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a) + r * 0.08}`;
  }).join(" ");
  return <polygon points={pts} {...common} />;
}

/** A doodle card: the white square the bench draws. `tag` prints the group
 *  name under it — a drawing WITH its name is the whole point of lesson 2. */
export function Card({ x, y, s = 46, kind, rot = 0, tilt = 0, tag, tagTone = BLOCK_PURPLE, dim, ring }: {
  x: number; y: number; s?: number; kind: Glyph; rot?: number; tilt?: number; tag?: string; tagTone?: string; dim?: boolean; ring?: string;
}) {
  return (
    <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`} opacity={dim ? 0.38 : 1}>
      <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={ring ?? EDGE} strokeWidth={ring ? 3 : 2} />
      <Shape cx={x + s / 2} cy={y + s / 2} r={s * 0.28} kind={kind} rot={rot} w={s > 40 ? 3 : 2.4} />
      {tag && (
        <g>
          <rect x={x - 3} y={y + s + 4} width={s + 6} height={15} rx={7.5} fill={tagTone} />
          <text x={x + s / 2} y={y + s + 15} textAnchor="middle" fontSize={8.5} fontWeight="800" fill="#fff">{tag}</text>
        </g>
      )}
    </g>
  );
}

/** A labelled tray: the named box a card is filed into. */
export function Tray({ x, y, w = 150, h = 78, name, kind, tone = BLOCK_PURPLE, children }: {
  x: number; y: number; w?: number; h?: number; name: string; kind?: Glyph; tone?: string; children?: ReactNode;
}) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={10} fill={WASH} stroke={tone} strokeWidth={2.2} />
      <rect x={x} y={y} width={w} height={20} rx={10} fill={tone} />
      <rect x={x} y={y + 12} width={w} height={8} fill={tone} />
      {kind && <g transform="translate(0,0)"><Shape cx={x + 14} cy={y + 10} r={6} kind={kind} tone="#fff" w={2} /></g>}
      <text x={x + w / 2 + (kind ? 7 : 0)} y={y + 14} textAnchor="middle" fontSize={9.5} fontWeight="800" fill="#fff" letterSpacing={0.6}>{name}</text>
      {children}
    </g>
  );
}

/** The picture learner: a neutral instrument panel. Never a face. */
export function Learner({ x, y, w = 96, h = 74, state = "on", label = "My Picture Learner" }: {
  x: number; y: number; w?: number; h?: number; state?: "on" | "off" | "thinking"; label?: string;
}) {
  const lit = state === "on" ? OPEN_GREEN : state === "thinking" ? EVENT_AMBER : "#c9c4dd";
  return (
    <g>
      {/* A LENS, not three grey bars. The bars read as a loading skeleton — an
       *  image that had not arrived — which is the wrong thing for the module's
       *  central noun to look like in the fifteen figures it appears in. The
       *  story-diagram file had the identical problem and was fixed first; this
       *  is the second implementation of the same object. Keep them in step. */}
      <rect x={x} y={y} width={w} height={h} rx={10} fill="#f3f0fb" stroke="#b9b0d8" strokeWidth={2.2} />
      <circle cx={x + w / 2} cy={y + (h - 22) / 2 + 6} r={(h - 34) / 2} fill="#fff" stroke="#8b7ec8" strokeWidth={2.2} />
      <circle cx={x + w / 2} cy={y + (h - 22) / 2 + 6} r={(h - 34) / 4.6} fill={state === "off" ? "#c9c4dd" : "#7c3aed"} />
      <circle cx={x + w / 2 - (h - 34) / 8} cy={y + (h - 22) / 2 + 6 - (h - 34) / 8} r={(h - 34) / 14} fill="#fff" opacity={0.9} />
      <circle cx={x + 16} cy={y + h - 13} r={5} fill={lit} />
      {state === "off" && <text x={x + 28} y={y + h - 9} fontSize={8.5} fontWeight="800" fill={MUTED}>not taught</text>}
      {state === "on" && <text x={x + 28} y={y + h - 9} fontSize={8.5} fontWeight="800" fill={OPEN_GREEN}>ready</text>}
      {state === "thinking" && <text x={x + 28} y={y + h - 9} fontSize={8.5} fontWeight="800" fill={EVENT_AMBER}>guessing…</text>}
      <text x={x + w / 2} y={y - 6} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>{label}</text>
    </g>
  );
}

/** The separate test pad: dashed, so it reads as NOT a teaching tray. */
export function Pad({ x, y, s = 74, kind, rot = 0, label = "test pad" }: { x: number; y: number; s?: number; kind?: Glyph; rot?: number; label?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={s} height={s} rx={9} fill={PAPER} stroke="#93b9f5" strokeWidth={2.4} strokeDasharray="7 5" />
      {kind && <Shape cx={x + s / 2} cy={y + s / 2} r={s * 0.27} kind={kind} rot={rot} />}
      <text x={x + s / 2} y={y + s + 13} textAnchor="middle" fontSize={9} fontWeight="800" fill="#2563eb">{label}</text>
    </g>
  );
}

export function Flow({ d, tone = MUTED, delay = 0, dashed = true }: { d: string; tone?: string; delay?: number; dashed?: boolean }) {
  return <path d={d} fill="none" stroke={tone} strokeWidth={2.4} strokeDasharray={dashed ? "6 5" : undefined} strokeLinecap="round" markerEnd="" style={{ animation: `ld-flow .5s cubic-bezier(.22,.8,.36,1) ${delay}s both` }} />;
}
export function Arrow({ x, y, tone = MUTED, len = 34, delay = 0 }: { x: number; y: number; tone?: string; len?: number; delay?: number }) {
  return (
    <g style={fx("ld-rise", delay)}>
      <path d={`M ${x} ${y} L ${x + len} ${y}`} stroke={tone} strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <path d={`M ${x + len - 7} ${y - 5} L ${x + len} ${y} L ${x + len - 7} ${y + 5}`} stroke={tone} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </g>
  );
}

export function Mark({ x, y, kind, r = 11 }: { x: number; y: number; kind: "tick" | "cross" | "shrug"; r?: number }) {
  const tone = kind === "tick" ? OPEN_GREEN : kind === "cross" ? COVER_RED : MUTED;
  return (
    <g>
      <circle cx={x} cy={y} r={r} fill={tone} />
      <text x={x} y={y + r * 0.42} textAnchor="middle" fontSize={r * 1.15} fontWeight="800" fill="#fff">{kind === "tick" ? "✓" : kind === "cross" ? "✗" : "?"}</text>
    </g>
  );
}

/** A speech line: what a PERSON says, the module's recurring move. */
export function Says({ x, y, w, text, tone = INK, fill = "#fff7ed" }: { x: number; y: number; w: number; text: string; tone?: string; fill?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={26} rx={13} fill={fill} stroke={tone} strokeWidth={1.8} />
      <text x={x + w / 2} y={y + 17} textAnchor="middle" fontSize={10} fontWeight="800" fill={tone}>{text}</text>
    </g>
  );
}

/** A mini block, in the palette's own colours: hat / open world / play. */
export function Block({ x, y, w = 148, kind, text }: { x: number; y: number; w?: number; kind: "hat" | "open" | "play"; text: string }) {
  const tone = kind === "hat" ? EVENT_AMBER : kind === "open" ? WORLD_BLUE : BLOCK_PURPLE;
  return (
    <g>
      {kind === "hat" && <path d={`M ${x} ${y + 9} q 0 -9 9 -9 h 18 q 5 0 8 4 q 4 5 11 5 h ${w - 55} q 9 0 9 9 v 17 h -${w} z`} fill={tone} />}
      {kind !== "hat" && <rect x={x} y={y} width={w} height={26} rx={6} fill={tone} />}
      <text x={x + w / 2} y={y + (kind === "hat" ? 22 : 17)} textAnchor="middle" fontSize={9.5} fontWeight="800" fill="#fff">{text}</text>
    </g>
  );
}

/** A world tile: the scene a checked signal opens. */
export function World({ x, y, w = 92, h = 58, name, sky = ["#7fd3ff", "#1b7fbf"], ground = "#0f5c8f", dim }: {
  x: number; y: number; w?: number; h?: number; name: string; sky?: [string, string]; ground?: string; dim?: boolean;
}) {
  const id = `sky-${name.replace(/\W/g, "")}-${x}`;
  return (
    <g opacity={dim ? 0.4 : 1}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky[0]} /><stop offset="100%" stopColor={sky[1]} /></linearGradient></defs>
      <rect x={x} y={y} width={w} height={h} rx={8} fill={`url(#${id})`} stroke="#ffffff" strokeWidth={2} />
      <path d={`M ${x} ${y + h - 12} h ${w} v 12 q 0 0 -4 0 h -${w - 8} q -4 0 -4 -4 z`} fill={ground} />
      <text x={x + w / 2} y={y + h - 18} textAnchor="middle" fontSize={10} fontWeight="800" fill="#ffffff" style={{ paintOrder: "stroke" }} stroke="rgba(0,0,0,.28)" strokeWidth={2.6}>{name}</text>
    </g>
  );
}

/** The drawing surface every diagram sits on. */
export function D({ h = 190, children }: { h?: number; children: ReactNode }) {
  return (
    <Frame w={500} h={h}>
      <svg viewBox={`0 0 500 ${h}`} width="100%" height="100%" className="absolute inset-0">{children}</svg>
    </Frame>
  );
}

/* ═══ LESSON 1 · two jobs, and a guess ═══════════════════════════════════ */

/** Written steps: you wrote them, it does exactly that. */
function StepsSide() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <rect x={40} y={34} width={420} height={62} rx={12} fill={WASH} stroke={EVENT_AMBER} strokeWidth={2.2} />
        {["step", "step", "clap"].map((t, i) => (
          <g key={t + i} style={fx("ld-pop", 0.1 + i * 0.12)}>
            <rect x={62 + i * 132} y={50} width={106} height={30} rx={7} fill={EVENT_AMBER} />
            <text x={115 + i * 132} y={70} textAnchor="middle" fontSize={12} fontWeight="800" fill="#fff">{t}</text>
          </g>
        ))}
        {[0, 1].map((i) => <Arrow key={i} x={170 + i * 132} y={65} len={22} tone={EVENT_AMBER} delay={0.2 + i * 0.1} />)}
      </g>
      <g style={fx("ld-rise", 0.5)}>
        <Caption cx={250} y={124} text="it does each step you wrote" />
        <TagPill cx={250} y={140} label="STEPS TO DO" color={EVENT_AMBER} />
      </g>
    </D>
  );
}

/** Labelled examples: nobody types a rule, you show pictures with names. */
function ExamplesSide() {
  return (
    <D h={190}>
      {(["circle", "circle", "circle"] as Glyph[]).map((k, i) => (
        <g key={i} style={fx("ld-rise", i * 0.09)}><Card x={26 + i * 62} y={34} kind={k} tilt={i === 1 ? 5 : -4} tag="CIRCLE" /></g>
      ))}
      <Arrow x={220} y={60} delay={0.34} tone={BLOCK_PURPLE} len={40} />
      {/* Grade-1 words (redesign Part A): "my AI", "pictures with names", no
          "learner", "rule" or "labelled". Lesson 1 only. */}
      <g style={fx("ld-pop", 0.44)}><Learner x={272} y={34} state="on" label="Concy's AI" /></g>
      <g style={fx("ld-rise", 0.6)}>
        <rect x={382} y={44} width={96} height={52} rx={10} fill={WASH} stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={430} y={64} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>it learns</text>
        <text x={430} y={80} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>from pictures</text>
      </g>
      <g style={fx("ld-rise", 0.72)}>
        <Caption cx={112} y={146} text="pictures with names" />
        <Caption cx={430} y={146} text="nobody wrote steps" />
        <TagPill cx={250} y={158} label="PICTURES WITH NAMES" color={BLOCK_PURPLE} />
      </g>
    </D>
  );
}

/** The teacher's prepared shelf: made before our class, clearly labelled. */
function TeacherShelf() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <rect x={22} y={26} width={456} height={106} rx={12} fill="#fff7ed" stroke="#f59e0b" strokeWidth={2.2} strokeDasharray="8 5" />
        <TagPill cx={250} y={16} label="TEACHER'S EXAMPLE" color="#b45309" />
      </g>
      {[0, 1, 2].map((i) => <g key={`c${i}`} style={fx("ld-pop", 0.1 + i * 0.07)}><Card x={48 + i * 60} y={46} s={42} kind="circle" tilt={i * 4 - 4} tag="CIRCLE" /></g>)}
      {[0, 1, 2].map((i) => <g key={`t${i}`} style={fx("ld-pop", 0.32 + i * 0.07)}><Card x={272 + i * 60} y={46} s={42} kind="triangle" tilt={4 - i * 4} tag="TRIANGLE" /></g>)}
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={156} text="people built this before our class" /></g>
    </D>
  );
}

/** Predict first, THEN press guess, THEN check. The lesson's whole rhythm. */
function PredictThenCheck() {
  const cols = [
    { t: "1 · you say", tone: BLOCK_PURPLE },
    { t: "2 · it guesses", tone: EVENT_AMBER },
    { t: "3 · you check", tone: OPEN_GREEN },
  ];
  return (
    <D h={186}>
      {cols.map((c, i) => (
        <g key={c.t} style={fx("ld-rise", i * 0.14)}>
          <rect x={24 + i * 160} y={40} width={136} height={80} rx={11} fill={WASH} stroke={c.tone} strokeWidth={2.2} />
          <text x={92 + i * 160} y={30} textAnchor="middle" fontSize={10} fontWeight="800" fill={c.tone}>{c.t}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.16)}><Says x={38} y={66} w={108} text="I say circle" tone={BLOCK_PURPLE} fill="#f3ecff" /></g>
      <g style={fx("ld-pop", 0.32)}><Learner x={200} y={48} w={104} h={64} state="thinking" label="" /></g>
      <g style={fx("ld-pop", 0.48)}><Mark x={392} y={72} kind="tick" r={16} /><text x={392} y={104} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>matched</text></g>
      <Arrow x={166} y={80} delay={0.24} len={28} />
      <Arrow x={326} y={80} delay={0.4} len={28} />
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={152} text="say it first, so the guess cannot change your mind" /></g>
    </D>
  );
}

/** A guess is not a fact: the same word, two different drawings. */
function GuessNotFact() {
  return (
    <D h={190}>
      <g style={fx("ld-rise", 0)}><Card x={40} y={38} s={56} kind="circle" /><Caption cx={68} y={116} text="a circle" /></g>
      <g style={fx("ld-rise", 0.12)}><Card x={126} y={38} s={56} kind="oval" /><Caption cx={154} y={116} text="an oval" /></g>
      <Arrow x={196} y={66} delay={0.26} len={30} />
      <g style={fx("ld-pop", 0.34)}><Learner x={238} y={38} w={92} h={58} state="on" label="" /></g>
      <Arrow x={338} y={66} delay={0.46} len={26} />
      <g style={fx("ld-pop", 0.54)}>
        <rect x={374} y={40} width={104} height={54} rx={10} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2.4} />
        <text x={426} y={60} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>my guess</text>
        <text x={426} y={80} textAnchor="middle" fontSize={13} fontWeight="800" fill={EVENT_AMBER}>CIRCLE</text>
      </g>
      <g style={fx("ld-rise", 0.68)}>
        <Says x={128} y={140} w={244} text="it said circle for BOTH. a person checks." tone={COVER_RED} fill="#fff1f2" />
      </g>
    </D>
  );
}

/* ═══ LESSON 2 · a teaching example ══════════════════════════════════════ */

/** Big or small, left or right: the shape decides the group. */
function ShapeNotSize() {
  return (
    <D h={180}>
      <g style={fx("ld-pop", 0)}><Card x={34} y={34} s={62} kind="circle" /></g>
      <g style={fx("ld-pop", 0.1)}><Card x={116} y={48} s={34} kind="circle" /></g>
      <g style={fx("ld-pop", 0.2)}><Card x={172} y={40} s={48} kind="circle" tilt={-8} /></g>
      <Arrow x={236} y={66} delay={0.3} tone={BLOCK_PURPLE} len={34} />
      <g style={fx("ld-rise", 0.4)}><Tray x={288} y={36} w={186} h={62} name="CIRCLE" kind="circle" /></g>
      <g style={fx("ld-pop", 0.5)}>
        <Card x={306} y={58} s={30} kind="circle" /><Card x={348} y={58} s={30} kind="circle" /><Card x={390} y={58} s={30} kind="circle" />
      </g>
      <g style={fx("ld-rise", 0.62)}>
        <Caption cx={130} y={124} text="big · small · off to one side" />
        <Says x={128} y={140} w={244} text="the SHAPE decides the group" tone={OPEN_GREEN} fill="#ecfdf5" />
      </g>
    </D>
  );
}

/** Drawing + name = one teaching card. Neither half teaches alone. */
function DrawingPlusName() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}><Card x={40} y={40} s={56} kind="triangle" /><Caption cx={68} y={116} text="a drawing" /><Mark x={96} y={44} kind="cross" r={9} /></g>
      <g style={fx("ld-pop", 0.12)}><text x={140} y={78} textAnchor="middle" fontSize={20} fontWeight="800" fill={MUTED}>+</text></g>
      <g style={fx("ld-rise", 0.18)}>
        <rect x={168} y={56} width={84} height={26} rx={13} fill={BLOCK_PURPLE} />
        <text x={210} y={73} textAnchor="middle" fontSize={11} fontWeight="800" fill="#fff">TRIANGLE</text>
        <Caption cx={210} y={116} text="a name" /><Mark x={252} y={56} kind="cross" r={9} />
      </g>
      <g style={fx("ld-pop", 0.3)}><text x={278} y={78} textAnchor="middle" fontSize={17} fontWeight="800" fill={MUTED}>=</text></g>
      <g style={fx("ld-pop", 0.38)}>
        <rect x={306} y={26} width={166} height={104} rx={12} fill={WASH} stroke={OPEN_GREEN} strokeWidth={2.6} />
        <Card x={362} y={40} s={52} kind="triangle" tag="TRIANGLE" />
        <Mark x={462} y={36} kind="tick" r={11} />
      </g>
      <g style={fx("ld-rise", 0.58)}><TagPill cx={389} y={146} label="ONE TEACHING CARD" color={OPEN_GREEN} /></g>
    </D>
  );
}

/** Two and two, drawn by the child, each with the name they chose. */
function TwoAndTwo() {
  return (
    <D h={178}>
      <g style={fx("ld-rise", 0)}><Tray x={30} y={30} w={206} h={92} name="CIRCLE" kind="circle" /></g>
      <g style={fx("ld-rise", 0.08)}><Tray x={264} y={30} w={206} h={92} name="TRIANGLE" kind="triangle" tone="#be5a1f" /></g>
      {[0, 1].map((i) => <g key={`c${i}`} style={fx("ld-pop", 0.18 + i * 0.09)}><Card x={62 + i * 88} y={60} s={44} kind="circle" tilt={i ? 6 : -5} /></g>)}
      {[0, 1].map((i) => <g key={`t${i}`} style={fx("ld-pop", 0.36 + i * 0.09)}><Card x={296 + i * 88} y={60} s={44} kind="triangle" tilt={i ? -6 : 5} /></g>)}
      <g style={fx("ld-rise", 0.56)}><Caption cx={250} y={148} text="two each, drawn by YOU, each with the name you chose" /></g>
    </D>
  );
}

/** Cards in the trays, learner still dark: saving is not teaching. */
function SavedNotTaught() {
  return (
    <D h={182}>
      <g style={fx("ld-rise", 0)}><Tray x={26} y={34} w={150} h={82} name="CIRCLE" kind="circle" /></g>
      <g style={fx("ld-rise", 0.08)}><Tray x={188} y={34} w={150} h={82} name="TRIANGLE" kind="triangle" tone="#be5a1f" /></g>
      {[0, 1].map((i) => <g key={`c${i}`} style={fx("ld-pop", 0.16 + i * 0.07)}><Card x={46 + i * 62} y={62} s={40} kind="circle" /></g>)}
      {[0, 1].map((i) => <g key={`t${i}`} style={fx("ld-pop", 0.3 + i * 0.07)}><Card x={208 + i * 62} y={62} s={40} kind="triangle" /></g>)}
      <g style={fx("ld-pop", 0.46)}><Learner x={366} y={38} w={104} h={74} state="off" label="" /></g>
      <g style={fx("ld-rise", 0.6)}>
        <Says x={122} y={136} w={256} text="cards are saved. it still knows nothing." tone={MUTED} fill="#f8fafc" />
      </g>
    </D>
  );
}

/** Four and four wakes the Teach button, and Teach wakes the learner. */
function PressTeach() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <Tray x={22} y={34} w={128} h={78} name="4 CIRCLES" kind="circle" />
        {[0, 1, 2, 3].map((i) => <g key={i} style={fx("ld-pop", 0.08 + i * 0.05)}><Card x={28 + i * 30} y={64} s={28} kind="circle" tilt={i * 3 - 4} /></g>)}
      </g>
      <g style={fx("ld-rise", 0.1)}>
        <Tray x={162} y={34} w={128} h={78} name="4 TRIANGLES" kind="triangle" tone="#be5a1f" />
        {[0, 1, 2, 3].map((i) => <g key={i} style={fx("ld-pop", 0.28 + i * 0.05)}><Card x={168 + i * 30} y={64} s={28} kind="triangle" tilt={4 - i * 3} /></g>)}
      </g>
      <g style={fx("ld-pop", 0.52)}>
        <rect x={304} y={58} width={74} height={32} rx={16} fill={OPEN_GREEN} />
        <text x={341} y={79} textAnchor="middle" fontSize={12} fontWeight="800" fill="#fff">⚡ TEACH</text>
      </g>
      <Arrow x={382} y={74} delay={0.64} tone={OPEN_GREEN} len={22} />
      <g style={fx("ld-pop", 0.72)}><Learner x={410} y={44} w={72} h={62} state="on" label="" /></g>
      <g style={fx("ld-rise", 0.84)}><Caption cx={250} y={152} text="Teach is grey until 4 and 4. then it wakes up." /></g>
    </D>
  );
}

/** The test pad is not a tray: a fresh drawing stays outside the teaching set. */
function TestPad() {
  return (
    <D h={184}>
      <g style={fx("ld-rise", 0)}>
        <Tray x={24} y={34} w={196} h={80} name="TEACHING TRAYS" />
        <Card x={44} y={60} s={40} kind="circle" /><Card x={92} y={60} s={40} kind="circle" />
        <Card x={140} y={60} s={40} kind="triangle" />
      </g>
      <g style={fx("ld-pop", 0.26)}>
        <path d="M 236 44 L 236 120" stroke={COVER_RED} strokeWidth={2.4} strokeDasharray="6 5" strokeLinecap="round" />
        <text x={236} y={34} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={COVER_RED}>keep apart</text>
      </g>
      <g style={fx("ld-pop", 0.38)}><Pad x={266} y={44} s={72} kind="triangle" /></g>
      <Arrow x={350} y={80} delay={0.5} len={26} />
      <g style={fx("ld-pop", 0.58)}><Learner x={386} y={48} w={92} h={64} state="on" label="" /></g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={160} text="a fresh drawing is tested, never taught" /></g>
    </D>
  );
}

/* ═══ LESSON 3 · a guess is not a promise ════════════════════════════════ */

/** A copy with a new name is the same picture. A new drawing is new. */
function CopyVsNew() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <Caption cx={112} y={22} text="already in the tray" />
        <Card x={56} y={34} s={52} kind="circle" ring={COVER_RED} />
        <Arrow x={116} y={60} delay={0.14} tone={COVER_RED} len={26} />
        <Card x={150} y={34} s={52} kind="circle" ring={COVER_RED} />
        <text x={176} y={104} textAnchor="middle" fontSize={9} fontWeight="800" fill={COVER_RED}>renamed copy</text>
        <Mark x={202} y={34} kind="cross" r={10} />
      </g>
      <g style={fx("ld-pop", 0.34)}><path d="M 244 36 L 244 122" stroke={EDGE} strokeWidth={2} /></g>
      <g style={fx("ld-rise", 0.42)}>
        <Caption cx={370} y={22} text="never seen before" />
        <Card x={300} y={34} s={52} kind="circle" tilt={-7} ring={OPEN_GREEN} />
        <Card x={394} y={34} s={52} kind="circle" tilt={8} ring={OPEN_GREEN} />
        <text x={370} y={104} textAnchor="middle" fontSize={9} fontWeight="800" fill={OPEN_GREEN}>new drawings</text>
        <Mark x={452} y={34} kind="tick" r={10} />
      </g>
      <g style={fx("ld-rise", 0.6)}><Says x={112} y={140} w={276} text="another circle can still be a NEW drawing" tone={INK} fill={WASH} /></g>
    </D>
  );
}

/** Four fresh drawings, one frozen learner. */
function FourTries() {
  const kinds: Glyph[] = ["circle", "triangle", "circle", "triangle"];
  return (
    <D h={178}>
      {kinds.map((k, i) => (
        <g key={i} style={fx("ld-pop", i * 0.1)}><Pad x={26 + i * 84} y={32} s={62} kind={k} rot={i === 3 ? 18 : 0} label={`try ${i + 1}`} /></g>
      ))}
      <Arrow x={368} y={62} delay={0.46} len={22} />
      <g style={fx("ld-pop", 0.54)}><Learner x={400} y={30} w={78} h={66} state="on" label="" /></g>
      <g style={fx("ld-rise", 0.68)}>
        <rect x={400} y={102} width={78} height={20} rx={10} fill="#e0e7ff" stroke="#6366f1" strokeWidth={1.6} />
        <text x={439} y={116} textAnchor="middle" fontSize={8.5} fontWeight="800" fill="#4338ca">same learner</text>
      </g>
      <g style={fx("ld-rise", 0.78)}><Caption cx={250} y={152} text="two new circles, two new triangles, one frozen learner" /></g>
    </D>
  );
}

/** Four ticks is four tries, not "always". */
function FourOfFour() {
  return (
    <D h={182}>
      <g style={fx("ld-rise", 0)}>
        {[0, 1, 2, 3].map((i) => (
          <g key={i} style={fx("ld-pop", i * 0.08)}>
            <Card x={40 + i * 60} y={34} s={44} kind={i % 2 ? "triangle" : "circle"} />
            <Mark x={84 + i * 60} y={38} kind="tick" r={9} />
          </g>
        ))}
      </g>
      <g style={fx("ld-rise", 0.4)}>
        <rect x={296} y={34} width={176} height={46} rx={10} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={384} y={54} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>matched 4 of 4</text>
        <text x={384} y={70} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>in THESE tries</text>
      </g>
      <g style={fx("ld-rise", 0.56)}>
        <rect x={296} y={90} width={176} height={34} rx={10} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2.2} strokeDasharray="6 4" />
        <text x={384} y={112} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>“always right” ✗</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={166} y={148} text="four tries is four tries" /></g>
    </D>
  );
}

/** Kind words describe the behaviour, not the drawer. */
function KindWords() {
  return (
    <D h={184}>
      <g style={fx("ld-rise", 0)}>
        <Says x={26} y={34} w={214} text="I noticed it said circle." tone={OPEN_GREEN} fill="#ecfdf5" />
        <Says x={26} y={70} w={214} text="I wonder whether the line was open." tone={OPEN_GREEN} fill="#ecfdf5" />
        <Says x={26} y={106} w={214} text="What could we try next?" tone={OPEN_GREEN} fill="#ecfdf5" />
        <Mark x={252} y={82} kind="tick" r={12} />
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <Says x={282} y={52} w={182} text="You drew it wrong." tone={COVER_RED} fill="#fff1f2" />
        <Says x={282} y={88} w={182} text="It is useless." tone={COVER_RED} fill="#fff1f2" />
        <Mark x={472} y={70} kind="cross" r={12} />
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={156} text="name the behaviour, never the person" /></g>
    </D>
  );
}

/** The evidence card: drawing, guess, what I noticed, what next. */
function EvidenceCard() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}>
        <rect x={64} y={24} width={372} height={116} rx={12} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.6} />
        <rect x={64} y={24} width={372} height={22} rx={12} fill={BLOCK_PURPLE} />
        <rect x={64} y={36} width={372} height={10} fill={BLOCK_PURPLE} />
        <text x={250} y={40} textAnchor="middle" fontSize={10} fontWeight="800" fill="#fff" letterSpacing={0.6}>WHAT I FOUND</text>
      </g>
      <g style={fx("ld-rise", 0.14)}><Card x={82} y={58} s={52} kind="triangle" rot={180} /><Caption cx={108} y={130} text="my drawing" fs={9.5} /></g>
      <g style={fx("ld-rise", 0.24)}>
        <rect x={152} y={60} width={92} height={46} rx={9} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2} />
        <text x={198} y={78} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>it said</text>
        <text x={198} y={94} textAnchor="middle" fontSize={11} fontWeight="800" fill={EVENT_AMBER}>CIRCLE</text>
        <Caption cx={198} y={130} text="the guess" fs={9.5} />
      </g>
      <g style={fx("ld-rise", 0.34)}>
        <Says x={258} y={58} w={162} text="I noticed it was upside down" tone={INK} fill={WASH} />
        <Says x={258} y={88} w={162} text="Next: a wobbly one" tone={INK} fill={WASH} />
        <Caption cx={339} y={130} text="my words" fs={9.5} />
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={164} text="keep the picture, not just a score" /></g>
    </D>
  );
}

/* ═══ LESSON 4 · which way up ════════════════════════════════════════════ */

/** Same count, different coverage: one tray shows one way up, one shows three. */
function WaysUp() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <Tray x={24} y={34} w={206} h={78} name="TRAY X · 3 cards" tone={MUTED} />
        {[0, 1, 2].map((i) => <g key={i} style={fx("ld-pop", 0.08 + i * 0.06)}><Card x={40 + i * 62} y={60} s={44} kind="triangle" /></g>)}
        <Caption cx={127} y={128} text="all the same way up" />
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <Tray x={268} y={34} w={206} h={78} name="TRAY Y · 3 cards" tone={OPEN_GREEN} />
        {[0, 1, 2].map((i) => <g key={i} style={fx("ld-pop", 0.38 + i * 0.06)}><Card x={284 + i * 62} y={60} s={44} kind="triangle" rot={[0, 180, 90][i]} /></g>)}
        <Caption cx={371} y={128} text="three different ways up" />
      </g>
      <g style={fx("ld-rise", 0.62)}><Says x={112} y={148} w={276} text="more KINDS, not more copies. testing still decides." tone={INK} fill={WASH} /></g>
    </D>
  );
}

/** The before probe: an upside-down triangle on today's learner. */
function BeforeProbe() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}><Pad x={40} y={36} s={72} kind="triangle" rot={180} label="upside down" /></g>
      <Arrow x={128} y={72} delay={0.18} len={28} />
      <g style={fx("ld-pop", 0.28)}><Learner x={170} y={40} w={96} h={66} state="on" label="today's learner" /></g>
      <Arrow x={278} y={72} delay={0.4} len={26} />
      <g style={fx("ld-pop", 0.5)}>
        <rect x={314} y={44} width={112} height={56} rx={10} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2.4} />
        <text x={370} y={64} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>it says…</text>
        <text x={370} y={84} textAnchor="middle" fontSize={13} fontWeight="800" fill={EVENT_AMBER}>?</text>
      </g>
      <g style={fx("ld-rise", 0.64)}><TagPill cx={250} y={140} label="BEFORE" color={MUTED} /><Caption cx={250} y={170} text="say what MIGHT happen, then find out" /></g>
    </D>
  );
}

/** Might is the honest word. */
function MightNotWill() {
  return (
    <D h={172}>
      <g style={fx("ld-pop", 0)}>
        <rect x={46} y={40} width={180} height={62} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <text x={136} y={68} textAnchor="middle" fontSize={14} fontWeight="800" fill={OPEN_GREEN}>“it MIGHT help”</text>
        <text x={136} y={88} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>then we test</text>
        <Mark x={226} y={40} kind="tick" r={11} />
      </g>
      <g style={fx("ld-pop", 0.18)}>
        <rect x={272} y={40} width={180} height={62} rx={12} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2.6} strokeDasharray="7 5" />
        <text x={362} y={68} textAnchor="middle" fontSize={14} fontWeight="800" fill={COVER_RED}>“it WILL help”</text>
        <text x={362} y={88} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>not yet known</text>
        <Mark x={452} y={40} kind="cross" r={11} />
      </g>
      <g style={fx("ld-rise", 0.36)}><Caption cx={250} y={140} text="a maker says might, and then checks" /></g>
    </D>
  );
}

/** One purposeful card per tray, then Teach makes a new version. */
function AddOneEach() {
  return (
    <D h={182}>
      <g style={fx("ld-rise", 0)}>
        <Tray x={24} y={32} w={150} h={80} name="CIRCLE" kind="circle" />
        <Card x={38} y={58} s={38} kind="circle" dim /><Card x={80} y={58} s={38} kind="circle" dim />
        <g style={fx("ld-drop", 0.3)}><Card x={122} y={58} s={38} kind="circle" ring={OPEN_GREEN} /></g>
      </g>
      <g style={fx("ld-rise", 0.1)}>
        <Tray x={186} y={32} w={150} h={80} name="TRIANGLE" kind="triangle" tone="#be5a1f" />
        <Card x={200} y={58} s={38} kind="triangle" dim /><Card x={242} y={58} s={38} kind="triangle" dim />
        <g style={fx("ld-drop", 0.42)}><Card x={284} y={58} s={38} kind="triangle" rot={180} ring={OPEN_GREEN} /></g>
      </g>
      <g style={fx("ld-pop", 0.56)}>
        <rect x={352} y={54} width={62} height={30} rx={15} fill={OPEN_GREEN} />
        <text x={383} y={74} textAnchor="middle" fontSize={11} fontWeight="800" fill="#fff">TEACH</text>
      </g>
      <Arrow x={418} y={69} delay={0.66} tone={OPEN_GREEN} len={20} />
      <g style={fx("ld-pop", 0.74)}>
        <rect x={442} y={50} width={38} height={38} rx={9} fill={WASH} stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={461} y={74} textAnchor="middle" fontSize={12} fontWeight="800" fill={OPEN_GREEN}>v2</text>
      </g>
      <g style={fx("ld-rise", 0.86)}><Caption cx={250} y={148} text="one new card each, added for a reason" /></g>
    </D>
  );
}

/** Two lanes: the same drawings again, then brand new ones. */
function BeforeAfterLanes() {
  return (
    <D h={190}>
      <g style={fx("ld-rise", 0)}>
        <rect x={20} y={26} width={460} height={52} rx={11} fill="#f1f5f9" stroke={MUTED} strokeWidth={2} />
        <text x={36} y={46} fontSize={10} fontWeight="800" fill={MUTED}>TRIED BEFORE</text>
        <Card x={150} y={34} s={38} kind="triangle" rot={180} />
        <Arrow x={196} y={53} delay={0.16} len={22} />
        <text x={238} y={57} fontSize={11} fontWeight="800" fill={COVER_RED}>circle ✗</text>
        <Arrow x={292} y={53} delay={0.24} len={22} />
        <text x={340} y={57} fontSize={11} fontWeight="800" fill={OPEN_GREEN}>triangle ✓</text>
        <text x={432} y={57} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>same card</text>
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <rect x={20} y={88} width={460} height={52} rx={11} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2} />
        <text x={36} y={108} fontSize={10} fontWeight="800" fill={OPEN_GREEN}>NEW TESTS</text>
        <Card x={150} y={96} s={38} kind="circle" tilt={6} />
        <Card x={198} y={96} s={38} kind="triangle" rot={90} />
        <text x={300} y={119} fontSize={10.5} fontWeight="800" fill={INK}>never seen before</text>
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={166} text="a retest and a new test answer different questions" /></g>
    </D>
  );
}

/* ═══ LESSON 5 · the mixed-up tray ═══════════════════════════════════════ */

/** The tray name is the claim each card in it is making. */
function TrayNames() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <Tray x={26} y={32} w={206} h={82} name="CIRCLE" kind="circle" />
        <Card x={44} y={58} s={42} kind="circle" /><Card x={94} y={58} s={42} kind="circle" />
        <g style={fx("ld-pop", 0.4)}><Card x={144} y={58} s={42} kind="triangle" ring={COVER_RED} /><Mark x={186} y={58} kind="cross" r={9} /></g>
      </g>
      <g style={fx("ld-rise", 0.12)}>
        <Tray x={268} y={32} w={206} h={82} name="TRIANGLE" kind="triangle" tone="#be5a1f" />
        <Card x={286} y={58} s={42} kind="triangle" /><Card x={336} y={58} s={42} kind="triangle" />
        <Card x={386} y={58} s={42} kind="triangle" />
      </g>
      <g style={fx("ld-rise", 0.56)}><Says x={112} y={132} w={276} text="one card is in the wrong tray. move only that one." tone={COVER_RED} fill="#fff1f2" /></g>
    </D>
  );
}

/** Practise the repair on a spare copy: your own learner is untouched. */
function SpareCopy() {
  return (
    <D h={142}>
      <g style={fx("ld-rise", 0)}>
        <rect x={24} y={30} width={196} height={86} rx={11} fill="#fff7ed" stroke="#f59e0b" strokeWidth={2.4} strokeDasharray="8 5" />
        <TagPill cx={122} y={18} label="SPARE COPY" color="#b45309" />
        <Card x={44} y={54} s={42} kind="triangle" ring={COVER_RED} tag="CIRCLE" tagTone={COVER_RED} />
        <Arrow x={98} y={76} delay={0.3} tone={OPEN_GREEN} len={28} />
        <Card x={144} y={54} s={42} kind="triangle" ring={OPEN_GREEN} tag="TRIANGLE" tagTone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.44)}><path d="M 244 32 L 244 120" stroke={EDGE} strokeWidth={2} /></g>
      <g style={fx("ld-rise", 0.5)}>
        <rect x={268} y={30} width={206} height={86} rx={11} fill={WASH} stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <TagPill cx={371} y={18} label="MY OWN TRAY" color={BLOCK_PURPLE} />
        <Card x={290} y={54} s={42} kind="circle" /><Card x={340} y={54} s={42} kind="circle" /><Card x={390} y={54} s={42} kind="triangle" />
        <g style={fx("ld-pop", 0.66)}><text x={371} y={136} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>untouched 🔒</text></g>
      </g>
      <g style={fx("ld-rise", 0.76)}><Caption cx={122} y={136} text="change the label, not the picture" /></g>
    </D>
  );
}

/** Wobbly is not wrong; neat is not right. The name is what is checked. */
function WobblyVsNeat() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <rect x={30} y={30} width={196} height={98} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <g transform="translate(0,4)"><Card x={60} y={46} s={56} kind="triangle" rot={8} tilt={-6} tag="TRIANGLE" tagTone={OPEN_GREEN} /></g>
        <text x={168} y={74} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>wobbly</text>
        <text x={168} y={90} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>but RIGHT</text>
        <Mark x={214} y={42} kind="tick" r={11} />
      </g>
      <g style={fx("ld-rise", 0.18)}>
        <rect x={274} y={30} width={196} height={98} rx={12} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2.4} />
        <g transform="translate(0,4)"><Card x={304} y={46} s={56} kind="triangle" tag="CIRCLE" tagTone={COVER_RED} /></g>
        <text x={412} y={74} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>neat, but</text>
        <text x={412} y={90} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>WRONG TRAY</text>
        <Mark x={458} y={42} kind="cross" r={11} />
      </g>
      {/* Lesson 6's words (Grade 1): the tray can be wrong, never the drawing */}
      <g style={fx("ld-rise", 0.4)}><Caption cx={250} y={160} text="look at the shape. then look at its tray." /></g>
    </D>
  );
}

/** Every card checked against what you meant; zero changes is a real answer. */
function AuditRow() {
  const rows = [
    { k: "circle" as Glyph, label: "CIRCLE", ok: true },
    { k: "circle" as Glyph, label: "CIRCLE", ok: true },
    { k: "triangle" as Glyph, label: "TRIANGLE", ok: true },
  ];
  return (
    <D h={186}>
      {rows.map((r, i) => (
        <g key={i} style={fx("ld-rise", i * 0.1)}>
          <rect x={40} y={26 + i * 36} width={340} height={30} rx={8} fill={i % 2 ? WASH : "#ffffff"} stroke={EDGE} strokeWidth={1.6} />
          <g transform={`translate(${-2},${22 + i * 36 - 20})`}><Shape cx={66} cy={40} r={9} kind={r.k} /></g>
          <text x={96} y={46 + i * 36} fontSize={10} fontWeight="800" fill={MUTED}>label says</text>
          <text x={168} y={46 + i * 36} fontSize={10.5} fontWeight="800" fill={INK}>{r.label}</text>
          <g style={fx("ld-pop", 0.3 + i * 0.1)}>
            <rect x={252} y={30 + i * 36} width={112} height={22} rx={11} fill={OPEN_GREEN} />
            <text x={308} y={45 + i * 36} textAnchor="middle" fontSize={9.5} fontWeight="800" fill="#fff">✓ looks right</text>
          </g>
        </g>
      ))}
      <g style={fx("ld-pop", 0.62)}>
        <rect x={394} y={44} width={86} height={58} rx={11} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={437} y={66} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>checked 3</text>
        <text x={437} y={84} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>changed 0</text>
      </g>
      <g style={fx("ld-rise", 0.76)}><Caption cx={250} y={162} text="finding nothing wrong is finished work too" /></g>
    </D>
  );
}

/* ═══ LESSON 6 · the mystery drawing ═════════════════════════════════════ */

/** Two drawers on the machine, a third tray that belongs to the person. */
function TwoDrawers() {
  return (
    <D h={190}>
      <g style={fx("ld-rise", 0)}>
        <rect x={26} y={28} width={244} height={104} rx={12} fill="#f3f0fb" stroke="#b9b0d8" strokeWidth={2.4} />
        <text x={148} y={20} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>THE TOOL · two drawers only</text>
        <Tray x={42} y={46} w={100} h={68} name="CIRCLE" kind="circle" />
        <Tray x={154} y={46} w={100} h={68} name="TRIANGLE" kind="triangle" tone="#be5a1f" />
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <rect x={296} y={28} width={178} height={104} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} strokeDasharray="8 5" />
        <text x={385} y={20} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={OPEN_GREEN}>YOUR tray</text>
        <text x={385} y={70} textAnchor="middle" fontSize={13} fontWeight="800" fill={OPEN_GREEN}>NEITHER</text>
        <text x={385} y={90} textAnchor="middle" fontSize={13} fontWeight="800" fill={OPEN_GREEN}>GROUP</text>
      </g>
      <g style={fx("ld-rise", 0.6)}><Says x={112} y={148} w={276} text="the tool has no neither drawer. you do." tone={INK} fill={WASH} /></g>
    </D>
  );
}

/** A cloud still gets one of the two names. */
function OutsideGroup() {
  return (
    <D h={184}>
      <g style={fx("ld-rise", 0)}><Pad x={34} y={40} s={66} kind="cloud" label="a cloud" /></g>
      <g style={fx("ld-rise", 0.08)}><Pad x={112} y={40} s={66} kind="zigzag" label="a zigzag" /></g>
      <Arrow x={192} y={72} delay={0.24} len={26} />
      <g style={fx("ld-pop", 0.32)}><Learner x={232} y={44} w={92} h={62} state="on" label="" /></g>
      <Arrow x={336} y={72} delay={0.44} len={24} />
      <g style={fx("ld-pop", 0.52)}>
        <rect x={370} y={44} width={108} height={62} rx={10} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2.4} />
        <text x={424} y={64} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>it still says</text>
        <text x={424} y={86} textAnchor="middle" fontSize={13} fontWeight="800" fill={EVENT_AMBER}>CIRCLE</text>
      </g>
      <g style={fx("ld-rise", 0.66)}><Says x={112} y={140} w={276} text="it always picks one of its two names" tone={COVER_RED} fill="#fff1f2" /></g>
    </D>
  );
}

/** The guess stops at a gate a person opens. */
function CheckGate() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <rect x={22} y={48} width={112} height={54} rx={10} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2.4} />
        <text x={78} y={70} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>machine guess</text>
        <text x={78} y={90} textAnchor="middle" fontSize={12} fontWeight="800" fill={EVENT_AMBER}>CIRCLE</text>
      </g>
      <Arrow x={140} y={75} delay={0.18} len={26} />
      <g style={fx("ld-pop", 0.28)}>
        <rect x={180} y={34} width={122} height={84} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={3} />
        <text x={241} y={58} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>a PERSON</text>
        <text x={241} y={76} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>checks</text>
        <Mark x={241} y={98} kind="tick" r={12} />
      </g>
      <Arrow x={308} y={75} delay={0.46} tone={OPEN_GREEN} len={26} />
      <g style={fx("ld-pop", 0.56)}><World x={348} y={44} name="Ocean" /></g>
      <g style={fx("ld-rise", 0.7)}>
        <Caption cx={241} y={140} text="nothing happens until the gate opens" />
        <TagPill cx={250} y={154} label="GUESS → CHECK → ACT" color={OPEN_GREEN} />
      </g>
    </D>
  );
}

/** Three choices, and only two of them send a signal. */
function ThreeChoices() {
  const opts = [
    { t: "✅ Use this guess", tone: OPEN_GREEN, sub: "sends the signal" },
    { t: "✏️ Not what I drew", tone: BLOCK_PURPLE, sub: "sends YOUR group" },
    { t: "🚫 Neither group", tone: COVER_RED, sub: "sends nothing" },
  ];
  return (
    <D h={186}>
      {opts.map((o, i) => (
        <g key={o.t} style={fx("ld-rise", i * 0.12)}>
          <rect x={20 + i * 158} y={36} width={146} height={56} rx={13} fill={WASH} stroke={o.tone} strokeWidth={2.6} />
          <text x={93 + i * 158} y={62} textAnchor="middle" fontSize={11} fontWeight="800" fill={o.tone}>{o.t}</text>
          <text x={93 + i * 158} y={80} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>{o.sub}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.44)}>
        <rect x={20} y={104} width={304} height={28} rx={9} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2} />
        <text x={172} y={123} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>a checked signal reaches your blocks</text>
      </g>
      <g style={fx("ld-rise", 0.56)}>
        <rect x={336} y={104} width={146} height={28} rx={9} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2} strokeDasharray="6 4" />
        <text x={409} y={123} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>no signal at all</text>
      </g>
      <g style={fx("ld-rise", 0.68)}><Caption cx={250} y={158} text="the person decides, every single time" /></g>
    </D>
  );
}

/** The directions card a guest actually needs. */
function LimitCard() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={76} y={24} width={348} height={144} rx={14} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.6} />
        <rect x={76} y={24} width={348} height={24} rx={14} fill={BLOCK_PURPLE} />
        <rect x={76} y={38} width={348} height={10} fill={BLOCK_PURPLE} />
        <text x={250} y={41} textAnchor="middle" fontSize={10} fontWeight="800" fill="#fff" letterSpacing={0.6}>DRAW ONE OF THESE</text>
      </g>
      <g style={fx("ld-pop", 0.16)}><Card x={142} y={56} s={52} kind="circle" /><Caption cx={168} y={124} text="circle" fs={10} /></g>
      <g style={fx("ld-pop", 0.26)}><Card x={288} y={56} s={52} kind="triangle" /><Caption cx={314} y={124} text="triangle" fs={10} /></g>
      <g style={fx("ld-rise", 0.4)}>
        <Says x={96} y={132} w={308} text="other pictures may get a wrong guess" tone={COVER_RED} fill="#fff1f2" />
      </g>
      <g style={fx("ld-rise", 0.56)}><Caption cx={250} y={192} text="a guest can always choose neither" /></g>
    </D>
  );
}

/* ═══ LESSON 7 · make drawings do something ══════════════════════════════ */

/** The rule's shape: when, then open, then play. */
function WhenOpenPlay() {
  return (
    <D h={188}>
      <g style={fx("ld-rise", 0)}><Block x={28} y={26} w={196} kind="hat" text="✅ when checked ⭕ circle" /></g>
      <g style={fx("ld-rise", 0.14)}><Block x={46} y={62} w={178} kind="open" text="🌍 open world Ocean" /></g>
      <g style={fx("ld-rise", 0.26)}><Block x={46} y={94} w={178} kind="play" text="🎬 play fish swim" /></g>
      <Arrow x={238} y={80} delay={0.4} tone={WORLD_BLUE} len={30} />
      <g style={fx("ld-pop", 0.5)}><World x={286} y={44} w={110} h={72} name="Ocean" /></g>
      <g style={fx("ld-pop", 0.64)}>
        <circle cx={432} cy={80} r={26} fill="#e0f2fe" stroke={WORLD_BLUE} strokeWidth={2.4} />
        <text x={432} y={86} textAnchor="middle" fontSize={17}>🐟</text>
      </g>
      <g style={fx("ld-rise", 0.78)}><Caption cx={250} y={162} text="the world must be open before its action can play" /></g>
    </D>
  );
}

/** The plan: two signals, two DIFFERENT worlds. */
function TwoWorldsPlan() {
  return (
    <D h={198}>
      <g style={fx("ld-rise", 0)}>
        <Card x={30} y={32} s={46} kind="circle" tag="CIRCLE" />
        <Arrow x={88} y={55} delay={0.16} tone={WORLD_BLUE} len={26} />
        <World x={128} y={28} name="Ocean" />
        <text x={236} y={58} fontSize={15}>🐟</text>
      </g>
      <g style={fx("ld-rise", 0.26)}>
        <Card x={30} y={102} s={46} kind="triangle" tag="TRIANGLE" />
        <Arrow x={88} y={125} delay={0.4} tone={WORLD_BLUE} len={26} />
        <World x={128} y={98} name="Space" sky={["#0b1030", "#22195e"]} ground="#3a3550" />
        <text x={236} y={128} fontSize={15}>🚀</text>
      </g>
      <g style={fx("ld-pop", 0.56)}>
        <rect x={286} y={44} width={192} height={82} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={382} y={72} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={OPEN_GREEN}>two DIFFERENT</text>
        <text x={382} y={92} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={OPEN_GREEN}>worlds</text>
        <text x={382} y={112} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>one action each</text>
      </g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={186} text="the scenes are the studio's, the choice is yours" /></g>
    </D>
  );
}

/** One rule, then a code check proves it without the model. */
function OneRule() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <Block x={26} y={30} w={184} kind="hat" text="✅ when checked ⭕" />
        <Block x={44} y={66} w={166} kind="open" text="🌍 open Ocean" />
        <Block x={44} y={98} w={166} kind="play" text="🎬 fish swim" />
      </g>
      <g style={fx("ld-pop", 0.32)}>
        <rect x={232} y={54} width={106} height={34} rx={17} fill="#f3ecff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={285} y={76} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>🧪 check my code</text>
        <text x={285} y={102} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>not an AI guess</text>
      </g>
      <Arrow x={346} y={70} delay={0.48} tone={BLOCK_PURPLE} len={24} />
      <g style={fx("ld-pop", 0.58)}><World x={380} y={42} name="Ocean" /></g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={160} text="test your blocks before you test the learner" /></g>
    </D>
  );
}

/** Three separate parts, and only one of them is yours. */
function ThreeParts() {
  const parts = [
    { t: "the guess", sub: "the tool", tone: EVENT_AMBER, mine: false },
    { t: "the check", sub: "a person", tone: OPEN_GREEN, mine: false },
    { t: "the blocks", sub: "YOU", tone: BLOCK_PURPLE, mine: true },
  ];
  return (
    <D h={182}>
      {parts.map((p, i) => (
        <g key={p.t} style={fx("ld-rise", i * 0.14)}>
          <rect x={22 + i * 158} y={38} width={140} height={66} rx={12} fill={p.mine ? "#f3ecff" : WASH} stroke={p.tone} strokeWidth={p.mine ? 3.2 : 2.2} />
          <text x={92 + i * 158} y={66} textAnchor="middle" fontSize={12} fontWeight="800" fill={p.tone}>{p.t}</text>
          <text x={92 + i * 158} y={86} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>{p.sub}</text>
          {p.mine && <g style={fx("ld-pop", 0.5)}><TagPill cx={92 + i * 158} y={112} label="MINE" color={BLOCK_PURPLE} /></g>}
        </g>
      ))}
      {[0, 1].map((i) => <Arrow key={i} x={166 + i * 158} y={71} delay={0.2 + i * 0.1} len={22} />)}
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={156} text="a wrong world is a blocks problem, not a training problem" /></g>
    </D>
  );
}

/** Two rules, each with its own world. */
function TwoRules() {
  return (
    <D h={186}>
      <g style={fx("ld-rise", 0)}>
        <Block x={22} y={24} w={168} kind="hat" text="✅ when checked ⭕" />
        <Block x={38} y={58} w={152} kind="open" text="🌍 open Ocean" />
        <Block x={38} y={88} w={152} kind="play" text="🎬 fish swim" />
      </g>
      <g style={fx("ld-rise", 0.2)}>
        <Block x={224} y={24} w={168} kind="hat" text="✅ when checked 🔺" />
        <Block x={240} y={58} w={152} kind="open" text="🌍 open Space" />
        <Block x={240} y={88} w={152} kind="play" text="🎬 rocket launch" />
      </g>
      <g style={fx("ld-pop", 0.44)}>
        <World x={412} y={24} w={70} h={46} name="Ocean" />
        <World x={412} y={78} w={70} h={46} name="Space" sky={["#0b1030", "#22195e"]} ground="#3a3550" />
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={152} text="one rule for each signal, checked one at a time" /></g>
    </D>
  );
}

/** Draw, guess, check, discover: the whole path on one line. */
function WholePath() {
  const steps = [
    { t: "DRAW", tone: BLOCK_PURPLE },
    { t: "GUESS", tone: EVENT_AMBER },
    { t: "CHECK", tone: OPEN_GREEN },
    { t: "DISCOVER", tone: WORLD_BLUE },
  ];
  return (
    <D h={178}>
      {steps.map((s, i) => (
        <g key={s.t} style={fx("ld-pop", i * 0.12)}>
          <circle cx={62 + i * 126} cy={70} r={30} fill={WASH} stroke={s.tone} strokeWidth={2.8} />
          <text x={62 + i * 126} y={68} textAnchor="middle" fontSize={17}>{["✏️", "🔍", "👀", "🌍"][i]}</text>
          <text x={62 + i * 126} y={122} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={s.tone}>{s.t}</text>
        </g>
      ))}
      {[0, 1, 2].map((i) => <Arrow key={i} x={98 + i * 126} y={70} delay={0.2 + i * 0.1} len={52} />)}
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={152} text="the guest's four steps, always in this order" /></g>
    </D>
  );
}

/* ═══ LESSON 8 · the studio swap ═════════════════════════════════════════ */

/** Read the trace left to right and find the FIRST difference. */
function TraceStrip() {
  const cells = [
    { h: "drew", v: "🔺 triangle", tone: INK },
    { h: "guess", v: "⭕ circle", tone: COVER_RED },
    { h: "checked", v: "⭕ circle", tone: MUTED },
    { h: "ran", v: "🌊 Ocean", tone: MUTED },
  ];
  return (
    <D h={144}>
      {cells.map((c, i) => (
        <g key={c.h} style={fx("ld-rise", i * 0.1)}>
          <rect x={20 + i * 118} y={44} width={104} height={58} rx={10} fill={i === 1 ? "#fff1f2" : WASH} stroke={i === 1 ? COVER_RED : EDGE} strokeWidth={i === 1 ? 3 : 2} />
          <text x={72 + i * 118} y={36} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>{c.h}</text>
          <text x={72 + i * 118} y={78} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={c.tone}>{c.v}</text>
        </g>
      ))}
      {[0, 1, 2].map((i) => <Arrow key={i} x={128 + i * 118} y={73} delay={0.24 + i * 0.08} len={16} />)}
      {/* ONE pointer, at the seam between "drew" and "guess" — that is where
          the first difference is. Two ticks (one under "drew", one dashed at
          the seam) read as two separate claims and the label sat across the
          dashed one. */}
      <g style={fx("ld-pop", 0.56)}>
        <path d="M 131 106 L 131 122" stroke={COVER_RED} strokeWidth={2.4} />
        <text x={131} y={138} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>first difference is HERE</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={330} y={140} text="the blocks did what the check told them" /></g>
    </D>
  );
}

/** Another hand draws differently. */
function GuestDraws() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <Card x={34} y={40} s={52} kind="circle" tilt={-6} />
        <Caption cx={60} y={110} text="how YOU draw" />
      </g>
      <g style={fx("ld-rise", 0.14)}>
        <Card x={126} y={40} s={52} kind="circle" tilt={14} />
        <Card x={186} y={40} s={52} kind="circle" rot={0} tilt={-18} />
        <Caption cx={186} y={110} text="how a GUEST draws" />
      </g>
      <Arrow x={252} y={66} delay={0.34} len={26} />
      <g style={fx("ld-pop", 0.44)}><Learner x={292} y={38} w={92} h={62} state="thinking" label="" /></g>
      <Arrow x={392} y={66} delay={0.56} len={22} />
      <g style={fx("ld-pop", 0.64)}><Mark x={444} y={66} kind="shrug" r={18} /></g>
      <g style={fx("ld-rise", 0.76)}><Says x={112} y={136} w={276} text="a fresh hand is a fresh test" tone={INK} fill={WASH} /></g>
    </D>
  );
}

/** I expected / I saw / could you try. */
function ReviewFrames() {
  const lines = [
    { k: "I expected…", v: "the Ocean to open", tone: BLOCK_PURPLE },
    { k: "I saw…", v: "Space open instead", tone: EVENT_AMBER },
    { k: "Could you try…", v: "the triangle again?", tone: OPEN_GREEN },
  ];
  return (
    <D h={182}>
      {lines.map((l, i) => (
        <g key={l.k} style={fx("ld-rise", i * 0.14)}>
          <rect x={56} y={28 + i * 40} width={388} height={32} rx={9} fill={WASH} stroke={l.tone} strokeWidth={2.2} />
          <text x={72} y={49 + i * 40} fontSize={11} fontWeight="800" fill={l.tone}>{l.k}</text>
          <text x={196} y={49 + i * 40} fontSize={11} fontWeight="800" fill={INK}>{l.v}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={166} text="say what happened, never how good the maker is" /></g>
    </D>
  );
}

/** Four places to look, and keeping it is one of them. */
function DecisionBoard() {
  const opts = [
    { t: "examples", sub: "& labels", tone: BLOCK_PURPLE },
    { t: "the blocks", sub: "the mapping", tone: WORLD_BLUE },
    { t: "directions", sub: "for a guest", tone: EVENT_AMBER },
    { t: "keep it", sub: "and say why", tone: OPEN_GREEN },
  ];
  return (
    <D h={182}>
      {opts.map((o, i) => (
        <g key={o.t} style={fx("ld-pop", i * 0.1)}>
          <rect x={20 + i * 119} y={38} width={104} height={64} rx={12} fill={WASH} stroke={o.tone} strokeWidth={2.4} />
          <text x={72 + i * 119} y={66} textAnchor="middle" fontSize={11} fontWeight="800" fill={o.tone}>{o.t}</text>
          <text x={72 + i * 119} y={84} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>{o.sub}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}>
        <TagPill cx={250} y={116} label="ONE CHANGE · ONE REASON" color={INK} />
        <Caption cx={250} y={158} text="the evidence chooses, not the hope" />
      </g>
    </D>
  );
}

/** Change one thing, then check the other still works. */
function OneChange() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <Block x={26} y={30} w={170} kind="hat" text="✅ when checked ⭕" />
        <g style={fx("ld-pop", 0.3)}><Block x={42} y={66} w={154} kind="open" text="🌍 open Garden" /><Mark x={202} y={78} kind="tick" r={10} /></g>
        <Block x={42} y={98} w={154} kind="play" text="🎬 flower opens" />
        <text x={111} y={136} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={OPEN_GREEN}>changed</text>
      </g>
      <g style={fx("ld-rise", 0.16)}>
        <Block x={268} y={30} w={170} kind="hat" text="✅ when checked 🔺" />
        <Block x={284} y={66} w={154} kind="open" text="🌍 open Space" />
        <Block x={284} y={98} w={154} kind="play" text="🎬 rocket launch" />
        <text x={353} y={136} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>untouched</text>
        <g style={fx("ld-pop", 0.5)}><Mark x={444} y={78} kind="tick" r={10} /></g>
      </g>
      <g style={fx("ld-rise", 0.62)}><Caption cx={250} y={162} text="check BOTH signals after any change" /></g>
    </D>
  );
}

/** A second guest turn tests the change. */
function RetestGuest() {
  return (
    <D h={178}>
      <g style={fx("ld-rise", 0)}>
        <rect x={26} y={32} width={196} height={78} rx={11} fill="#f1f5f9" stroke={MUTED} strokeWidth={2} />
        <text x={124} y={54} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>BEFORE the change</text>
        <Card x={62} y={62} s={38} kind="triangle" /><Arrow x={112} y={81} delay={0.2} len={20} /><text x={172} y={86} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>Ocean ✗</text>
      </g>
      <g style={fx("ld-rise", 0.26)}>
        <rect x={278} y={32} width={196} height={78} rx={11} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={376} y={54} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>AFTER, a NEW drawing</text>
        <Card x={314} y={62} s={38} kind="triangle" tilt={9} /><Arrow x={364} y={81} delay={0.42} tone={OPEN_GREEN} len={20} /><text x={424} y={86} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>Space ✓</text>
      </g>
      <g style={fx("ld-rise", 0.56)}><Caption cx={250} y={146} text="a fresh guest drawing, not the same one again" /></g>
    </D>
  );
}

/* ═══ LESSON 9 · ready for guests ════════════════════════════════════════ */

/** The four picture directions, in order. */
function FourDirections() {
  return (
    <D h={178}>
      {["✏️", "🔍", "👀", "🌍"].map((e, i) => (
        <g key={i} style={fx("ld-pop", i * 0.11)}>
          <rect x={24 + i * 118} y={34} width={98} height={72} rx={12} fill={PAPER} stroke={[BLOCK_PURPLE, EVENT_AMBER, OPEN_GREEN, WORLD_BLUE][i]} strokeWidth={2.6} />
          <text x={73 + i * 118} y={70} textAnchor="middle" fontSize={22}>{e}</text>
          <circle cx={38 + i * 118} cy={48} r={11} fill={[BLOCK_PURPLE, EVENT_AMBER, OPEN_GREEN, WORLD_BLUE][i]} />
          <text x={38 + i * 118} y={53} textAnchor="middle" fontSize={11} fontWeight="800" fill="#fff">{i + 1}</text>
          <text x={73 + i * 118} y={96} textAnchor="middle" fontSize={10} fontWeight="800" fill={INK}>{["draw", "guess", "check", "discover"][i]}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.52)}>
        <Says x={112} y={124} w={276} text="check ALWAYS comes before discover" tone={OPEN_GREEN} fill="#ecfdf5" />
        <Caption cx={250} y={162} text="if neither fits, a guest stops at check" />
      </g>
    </D>
  );
}

/** The exhibit page: the running thing first, then real evidence. */
function ExhibitPage() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}>
        <rect x={54} y={20} width={392} height={132} rx={13} fill={PAPER} stroke={BLOCK_PURPLE} strokeWidth={2.6} />
        <rect x={54} y={20} width={392} height={22} rx={13} fill={BLOCK_PURPLE} />
        <rect x={54} y={34} width={392} height={8} fill={BLOCK_PURPLE} />
        <text x={250} y={36} textAnchor="middle" fontSize={9.5} fontWeight="800" fill="#fff" letterSpacing={0.6}>MY DOODLE WORLDS · private draft</text>
      </g>
      <g style={fx("ld-rise", 0.14)}>
        <rect x={68} y={52} width={150} height={62} rx={9} fill="#e0f2fe" stroke={WORLD_BLUE} strokeWidth={2.2} />
        <text x={143} y={78} textAnchor="middle" fontSize={11} fontWeight="800" fill={WORLD_BLUE}>▶ try my creation</text>
        <text x={143} y={96} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>the running thing, first</text>
      </g>
      <g style={fx("ld-rise", 0.26)}>
        <Card x={234} y={54} s={36} kind="circle" /><Card x={276} y={54} s={36} kind="triangle" />
        <text x={288} y={104} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>my examples</text>
      </g>
      <g style={fx("ld-rise", 0.36)}>
        <rect x={330} y={52} width={102} height={30} rx={8} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2} />
        <text x={381} y={71} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={OPEN_GREEN}>matched 3 of 4</text>
        <rect x={330} y={86} width={102} height={28} rx={8} fill="#fff7ed" stroke={EVENT_AMBER} strokeWidth={2} />
        <text x={381} y={104} textAnchor="middle" fontSize={9.5} fontWeight="800" fill="#b45309">what confuses it</text>
      </g>
      <g style={fx("ld-rise", 0.5)}>
        <text x={250} y={134} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>I drew · I programmed · the studio supplied</text>
      </g>
      <g style={fx("ld-rise", 0.62)}><Caption cx={250} y={174} text="every claim points at something you really made" /></g>
    </D>
  );
}

/** Worked, limit, credits: the whole story, not a highlight reel. */
function WorkedLimitCredits() {
  const cols = [
    { t: "what WORKED", e: "✅", tone: OPEN_GREEN },
    { t: "a LIMIT", e: "🚫", tone: COVER_RED },
    { t: "who MADE it", e: "🏷️", tone: BLOCK_PURPLE },
  ];
  return (
    <D h={180}>
      {cols.map((c, i) => (
        <g key={c.t} style={fx("ld-pop", i * 0.13)}>
          <rect x={26 + i * 158} y={34} width={140} height={76} rx={12} fill={WASH} stroke={c.tone} strokeWidth={2.6} />
          <text x={96 + i * 158} y={72} textAnchor="middle" fontSize={22}>{c.e}</text>
          <text x={96 + i * 158} y={98} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={c.tone}>{c.t}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.46)}><Says x={96} y={124} w={308} text="a page that hides the misses hides the learning" tone={INK} fill={PAPER} /></g>
    </D>
  );
}

/** Watch where the guest pauses before you explain. */
function WatchPause() {
  return (
    <D h={180}>
      <g style={fx("ld-rise", 0)}>
        <rect x={30} y={34} width={214} height={84} rx={12} fill={PAPER} stroke={EDGE} strokeWidth={2.2} />
        <text x={137} y={24} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>the guest's turn</text>
        <Pad x={48} y={48} s={54} label="" />
        <g style={fx("ld-pop", 0.4)}><text x={75} y={84} textAnchor="middle" fontSize={20}>🤔</text></g>
        <Says x={116} y={62} w={112} text="…what do I draw?" tone={EVENT_AMBER} fill="#fff7ed" />
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <rect x={268} y={34} width={202} height={84} rx={12} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={369} y={24} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={OPEN_GREEN}>you, watching</text>
        <text x={369} y={70} textAnchor="middle" fontSize={22}>👀</text>
        <text x={369} y={96} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>notice, do not rescue</text>
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={148} text="the first pause tells you what to fix" /></g>
    </D>
  );
}

/** Three bins: broken, unclear, wishes. */
function ThreeBins() {
  const bins = [
    { t: "needed to WORK", e: "🔧", tone: COVER_RED, sub: "a broken control" },
    { t: "needed to UNDERSTAND", e: "🪧", tone: EVENT_AMBER, sub: "an unclear direction" },
    { t: "nice LATER", e: "⏭️", tone: MUTED, sub: "a wish" },
  ];
  return (
    <D h={182}>
      {bins.map((b, i) => (
        <g key={b.t} style={fx("ld-rise", i * 0.13)}>
          <rect x={20 + i * 158} y={34} width={146} height={80} rx={12} fill={WASH} stroke={b.tone} strokeWidth={2.4} />
          <text x={93 + i * 158} y={64} textAnchor="middle" fontSize={19}>{b.e}</text>
          <text x={93 + i * 158} y={88} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={b.tone}>{b.t}</text>
          <text x={93 + i * 158} y={104} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>{b.sub}</text>
        </g>
      ))}
      <Arrow x={172} y={74} delay={0.4} len={16} />
      <Arrow x={330} y={74} delay={0.48} len={16} />
      <g style={fx("ld-rise", 0.58)}><Caption cx={250} y={152} text="fix what stops a guest first, always" /></g>
    </D>
  );
}

/* ═══ LESSON 10 · the Doodle Expo ════════════════════════════════════════ */

/** Three real briefs; a new title is not one of them. */
function ThreeBriefs() {
  const briefs = [
    { e: "🎬", t: "change an action", tone: BLOCK_PURPLE },
    { e: "🌍", t: "move to a new world", tone: WORLD_BLUE },
    { e: "🔁", t: "swap the two", tone: OPEN_GREEN },
  ];
  return (
    <D h={186}>
      {briefs.map((b, i) => (
        <g key={b.t} style={fx("ld-pop", i * 0.12)}>
          <rect x={22 + i * 158} y={32} width={144} height={70} rx={12} fill={WASH} stroke={b.tone} strokeWidth={2.6} />
          <text x={94 + i * 158} y={66} textAnchor="middle" fontSize={20}>{b.e}</text>
          <text x={94 + i * 158} y={90} textAnchor="middle" fontSize={10} fontWeight="800" fill={b.tone}>{b.t}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.44)}>
        <rect x={130} y={114} width={240} height={30} rx={9} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2} strokeDasharray="6 4" />
        <text x={250} y={134} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>a new title alone ✗ not a build change</text>
      </g>
      <g style={fx("ld-rise", 0.56)}><Caption cx={250} y={166} text="keep BOTH signals working" /></g>
    </D>
  );
}

/** Before and now, side by side. */
function BeforeNow() {
  return (
    <D h={182}>
      <g style={fx("ld-rise", 0)}>
        <text x={124} y={26} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>BEFORE</text>
        <Block x={30} y={34} w={188} kind="hat" text="✅ when checked ⭕" />
        <Block x={46} y={70} w={172} kind="open" text="🌍 open Ocean" />
        <Block x={46} y={102} w={172} kind="play" text="🎬 fish swim" />
      </g>
      <g style={fx("ld-pop", 0.3)}><text x={250} y={82} textAnchor="middle" fontSize={20}>➡️</text></g>
      <g style={fx("ld-rise", 0.4)}>
        <text x={376} y={26} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>NOW</text>
        <Block x={282} y={34} w={188} kind="hat" text="✅ when checked ⭕" />
        <Block x={298} y={70} w={172} kind="open" text="🌍 open Ocean" />
        <g style={fx("ld-pop", 0.6)}><Block x={298} y={102} w={172} kind="play" text="🎬 bubbles rise" /><Mark x={478} y={114} kind="tick" r={10} /></g>
      </g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={160} text="one line different, and you can point to it" /></g>
    </D>
  );
}

/** Ready is four things, and "always right" is not one of them. */
function ReadyChecklist() {
  const items = ["works", "checked", "explained", "limits visible"];
  return (
    <D h={180}>
      {items.map((t, i) => (
        <g key={t} style={fx("ld-rise", i * 0.1)}>
          <rect x={57} y={26 + i * 30} width={230} height={24} rx={8} fill="#ecfdf5" stroke={OPEN_GREEN} strokeWidth={2} />
          <Mark x={73} y={38 + i * 30} kind="tick" r={8} />
          <text x={97} y={42 + i * 30} fontSize={11} fontWeight="800" fill={INK}>{t}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.46)}>
        <rect x={301} y={56} width={142} height={56} rx={11} fill="#fff1f2" stroke={COVER_RED} strokeWidth={2.4} strokeDasharray="7 5" />
        <text x={372} y={80} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>“always right”</text>
        <Mark x={372} y={98} kind="cross" r={10} />
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={162} text="ready does not mean perfect guesses" /></g>
    </D>
  );
}

/** Show, explain, repair — on a copy, never the real project. */
function ShowExplainRepair() {
  const acts = [
    { e: "🖐️", t: "show", sub: "one example" },
    { e: "💬", t: "explain", sub: "one limit" },
    { e: "🔧", t: "repair", sub: "on a COPY" },
  ];
  return (
    <D h={182}>
      {acts.map((a, i) => (
        <g key={a.t} style={fx("ld-pop", i * 0.13)}>
          <rect x={26 + i * 158} y={34} width={140} height={76} rx={12} fill={WASH} stroke={i === 2 ? "#f59e0b" : BLOCK_PURPLE} strokeWidth={2.6} strokeDasharray={i === 2 ? "8 5" : undefined} />
          <text x={96 + i * 158} y={70} textAnchor="middle" fontSize={21}>{a.e}</text>
          <text x={96 + i * 158} y={92} textAnchor="middle" fontSize={11} fontWeight="800" fill={i === 2 ? "#b45309" : BLOCK_PURPLE}>{a.t}</text>
          <text x={96 + i * 158} y={106} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>{a.sub}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.48)}><Says x={96} y={124} w={308} text="your real exhibit is never changed here" tone={OPEN_GREEN} fill="#ecfdf5" /></g>
    </D>
  );
}

/** Four states, and only the last one is a link that works. */
function ReleaseStates() {
  const states = [
    { t: "draft", sub: "yours", tone: MUTED },
    { t: "ready", sub: "you say so", tone: BLOCK_PURPLE },
    { t: "approved", sub: "an adult says so", tone: EVENT_AMBER },
    { t: "shared", sub: "the link works", tone: OPEN_GREEN },
  ];
  return (
    <D h={144}>
      {states.map((s, i) => (
        <g key={s.t} style={fx("ld-pop", i * 0.11)}>
          <rect x={16 + i * 120} y={44} width={106} height={56} rx={12} fill={i === 3 ? "#ecfdf5" : WASH} stroke={s.tone} strokeWidth={i === 3 ? 3.2 : 2.2} />
          <text x={69 + i * 120} y={70} textAnchor="middle" fontSize={12} fontWeight="800" fill={s.tone}>{s.t}</text>
          <text x={69 + i * 120} y={88} textAnchor="middle" fontSize={9} fontWeight="800" fill={MUTED}>{s.sub}</text>
        </g>
      ))}
      {[0, 1, 2].map((i) => <Arrow key={i} x={126 + i * 120} y={72} delay={0.24 + i * 0.08} len={14} />)}
      <g style={fx("ld-pop", 0.6)}><text x={69 + 3 * 120} y={34} textAnchor="middle" fontSize={15}>🔒</text></g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={140} text="no link exists until sharing really works" /></g>
    </D>
  );
}

/* ─── registry ────────────────────────────────────────────────────────────── */

export const DOODLE_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  // lesson 1 — two jobs, and a guess
  "doodle-steps-side": StepsSide,
  "doodle-examples-side": ExamplesSide,
  "doodle-teacher-shelf": TeacherShelf,
  "doodle-predict-then-check": PredictThenCheck,
  "doodle-guess-not-fact": GuessNotFact,
  // lesson 2 — a teaching example
  "doodle-shape-not-size": ShapeNotSize,
  "doodle-drawing-plus-name": DrawingPlusName,
  "doodle-two-and-two": TwoAndTwo,
  "doodle-saved-not-taught": SavedNotTaught,
  "doodle-press-teach": PressTeach,
  "doodle-test-pad": TestPad,
  // lesson 3 — a guess is not a promise
  "doodle-copy-vs-new": CopyVsNew,
  "doodle-four-tries": FourTries,
  "doodle-four-of-four": FourOfFour,
  "doodle-kind-words": KindWords,
  "doodle-evidence-card": EvidenceCard,
  // lesson 4 — which way up
  "doodle-ways-up": WaysUp,
  "doodle-before-probe": BeforeProbe,
  "doodle-might-not-will": MightNotWill,
  "doodle-add-one-each": AddOneEach,
  "doodle-before-after-lanes": BeforeAfterLanes,
  // lesson 5 — the mixed-up tray
  "doodle-tray-names": TrayNames,
  "doodle-spare-copy": SpareCopy,
  "doodle-wobbly-vs-neat": WobblyVsNeat,
  "doodle-audit-row": AuditRow,
  // lesson 6 — the mystery drawing
  "doodle-two-drawers": TwoDrawers,
  "doodle-outside-group": OutsideGroup,
  "doodle-check-gate": CheckGate,
  "doodle-three-choices": ThreeChoices,
  "doodle-limit-card": LimitCard,
  // lesson 7 — make drawings do something
  "doodle-when-open-play": WhenOpenPlay,
  "doodle-two-worlds-plan": TwoWorldsPlan,
  "doodle-one-rule": OneRule,
  "doodle-three-parts": ThreeParts,
  "doodle-two-rules": TwoRules,
  "doodle-whole-path": WholePath,
  // lesson 8 — the studio swap
  "doodle-trace-strip": TraceStrip,
  "doodle-guest-draws": GuestDraws,
  "doodle-review-frames": ReviewFrames,
  "doodle-decision-board": DecisionBoard,
  "doodle-one-change": OneChange,
  "doodle-retest-guest": RetestGuest,
  // lesson 9 — ready for guests
  "doodle-four-directions": FourDirections,
  "doodle-exhibit-page": ExhibitPage,
  "doodle-worked-limit-credits": WorkedLimitCredits,
  "doodle-watch-pause": WatchPause,
  "doodle-three-bins": ThreeBins,
  // lesson 10 — the Doodle Expo
  "doodle-three-briefs": ThreeBriefs,
  "doodle-before-now": BeforeNow,
  "doodle-ready-checklist": ReadyChecklist,
  "doodle-show-explain-repair": ShowExplainRepair,
  "doodle-release-states": ReleaseStates,
};
