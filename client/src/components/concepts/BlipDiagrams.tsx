/* ── AI Studio Module 7 — the teaching pictures ─────────────────────────────
 *
 * Module 7 shipped with 68 text-only explainer slides and three diagrams. Its
 * closest sibling, world-cup-penalties (the other Grades 3-5 lesson), carries
 * a coded diagram on nearly every teaching explainer — because an 8-year-old
 * reads a picture of a card landing in a bucket, and skims a paragraph that
 * says the same thing.
 *
 * These are the module's nouns, drawn once and reused: a doodle CARD, a
 * labelled BUCKET, the confidence BARS on the wall, a SCORE, and the Blip
 * itself. Every diagram is composed from that kit, so a child who learns to
 * read one reads all twenty — and so lesson five's poisoned crate is visibly
 * the same crate as lesson two's.
 *
 * Coded SVG, not generated art, on purpose: these carry the MECHANISM (which
 * bucket, which bar is taller, which way the score moved), they cost nothing,
 * they stay crisp at any size, and they cannot drift from the bench they
 * describe. Story atmosphere is what the generated art is for.
 *
 * Registered into ConceptBeats' ALL_DIAGRAMS, so a lesson beat reaches one by
 * name: `explainer: { term, text, diagram: "blip-example-in" }`.
 */
import type { ComponentType, ReactNode } from "react";
import { Frame, fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE, LOOP_ORANGE } from "./LessonDiagrams"; // relative, not "@/": validate-lessons imports this headless, where no vite alias resolves
import { flavourOf } from "./scenes/blipScenes"; // same reason: relative

/* ─── the kit ─────────────────────────────────────────────────────────────── */

export const PAPER = "#ffffff";
export const EDGE = "#d9d2ee";      // the card border the bench draws (TrainerStage.tsx:149)
const CHROME = "#5c5482";    // the Blip's casing
const CHROME_DK = "#38324f";
export const MUTED = "#8b86a4";

/** A doodle card: what a child draws and labels. The bench draws exactly this
 *  — a white square, soft violet edge — so the picture and the bench agree. */
export function Card({
  x, y, s = 44, glyph, tone, dim, tilt = 0,
}: { x: number; y: number; s?: number; glyph: string; tone?: string; dim?: boolean; tilt?: number }) {
  return (
    <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`} opacity={dim ? 0.42 : 1}>
      <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={tone ?? EDGE} strokeWidth={tone ? 2.6 : 2} />
      <text x={x + s / 2} y={y + s / 2 + s * 0.16} textAnchor="middle" fontSize={s * 0.5}>{glyph}</text>
    </g>
  );
}

/** A labelled bucket — one class Hatch can answer with. `n` draws the count
 *  chip the shelf shows, because "how many examples" is the whole lesson. */
export function Bucket({
  x, y, w = 104, h = 62, glyph, label, n, tone = BLOCK_PURPLE, warn, inset, insetTone,
}: { x: number; y: number; w?: number; h?: number; glyph: string; label?: string; n?: number; tone?: string; warn?: boolean; inset?: string; insetTone?: string }) {
  return (
    <g>
      <path d={`M ${x} ${y} L ${x + w} ${y} L ${x + w - 9} ${y + h} L ${x + 9} ${y + h} Z`}
        fill="#faf8ff" stroke={warn ? COVER_RED : tone} strokeWidth={warn ? 3 : 2.4} />
      {/* A card sitting IN the bucket takes the emoji's place rather than being
          dropped on top of it, otherwise it covers the bucket's own label. */}
      {inset
        ? <Card x={x + w / 2 - 17} y={y + 6} s={34} glyph={inset} tone={insetTone} tilt={-8} />
        : <text x={x + w / 2} y={y + 30} textAnchor="middle" fontSize={22}>{glyph}</text>}
      {label && <text x={x + w / 2} y={y + h - 12} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={INK}>{label}</text>}
      {n !== undefined && (
        <g>
          <circle cx={x + w - 12} cy={y + 2} r={11} fill={warn ? COVER_RED : tone} />
          <text x={x + w - 12} y={y + 6} textAnchor="middle" fontSize={11} fontWeight="800" fill="#fff">{n}</text>
        </g>
      )}
    </g>
  );
}

/** One confidence bar on the projection wall. `p` is 0..1 of the full width. */
function Bar({
  x, y, w = 150, p, glyph, tone = BLOCK_PURPLE, faint,
}: { x: number; y: number; w?: number; p: number; glyph: string; tone?: string; faint?: boolean }) {
  return (
    <g>
      <text x={x - 6} y={y + 12} textAnchor="end" fontSize={15}>{glyph}</text>
      <rect x={x} y={y} width={w} height={15} rx={7.5} fill="#eee9fa" />
      <rect x={x} y={y} width={Math.max(6, w * p)} height={15} rx={7.5} fill={faint ? MUTED : tone} />
    </g>
  );
}

/** A score, the way the bench states it: "8 / 12". */
export function Score({ cx, y, got, of, tone = INK, big }: { cx: number; y: number; got: number | string; of: number; tone?: string; big?: boolean }) {
  const fs = big ? 26 : 19;
  return (
    <text x={cx} y={y} textAnchor="middle" fontSize={fs} fontWeight="800" fill={tone}>
      {got}<tspan fontSize={fs * 0.62} fill={MUTED}> / {of}</tspan>
    </text>
  );
}

/** Hatch itself: a casing and one big projector eye. `mood` lights the eye. */
export function HatchBot({ x, y, s = 1, mood = "on" }: { x: number; y: number; s?: number; mood?: "on" | "blank" | "happy" | "sad" }) {
  const eye = mood === "blank" ? "#2d2a45" : mood === "happy" ? "#fff6d8" : mood === "sad" ? "#f3e2e4" : "#fffdf2";
  const ring = mood === "happy" ? "#e8b93a" : mood === "sad" ? COVER_RED : CHROME_DK;
  const face = mood === "blank" ? "" : mood === "happy" ? "^ ^" : mood === "sad" ? "· ·" : "• •";
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={0} y={0} width={58} height={50} rx={13} fill={CHROME} stroke={CHROME_DK} strokeWidth={3} />
      <rect x={9} y={9} width={40} height={30} rx={9} fill={eye} stroke={ring} strokeWidth={3} />
      <text x={29} y={29} textAnchor="middle" fontSize={13} fontWeight="800" fill={CHROME_DK}>{face}</text>
      <rect x={13} y={52} width={32} height={7} rx={3.5} fill={CHROME_DK} />
    </g>
  );
}

/** A flowing arrow between two points — the module's "and then" mark. */
export function Flow({ d, tone = MUTED, delay = 0 }: { d: string; tone?: string; delay?: number }) {
  return (
    <path d={d} fill="none" stroke={tone} strokeWidth={2.4} strokeDasharray="6 5" strokeLinecap="round"
      style={{ animation: `ld-flow .5s cubic-bezier(.22,.8,.36,1) ${delay}s both` }} />
  );
}

export function Tick({ x, y, ok }: { x: number; y: number; ok: boolean }) {
  return (
    <g>
      <circle cx={x} cy={y} r={11} fill={ok ? OPEN_GREEN : COVER_RED} />
      <text x={x} y={y + 5} textAnchor="middle" fontSize={13} fontWeight="800" fill="#fff">{ok ? "✓" : "✗"}</text>
    </g>
  );
}

/** Every diagram is this shape, so the slot size stays consistent. */
export function D({ h = 200, children }: { h?: number; children: ReactNode }) {
  return (
    <Frame w={500} h={h}>
      <svg viewBox={`0 0 500 ${h}`} width="100%" height="100%" className="absolute inset-0">{children}</svg>
    </Frame>
  );
}

/* ─── lesson 1 · the hatch: shown, not told ───────────────────────────────── */

/** Cards go IN, a rule comes OUT. The one picture the whole module rests on. */
function Training() {
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}><Card x={12} y={40} glyph="⭐" tilt={-7} /></g>
      <g style={fx("ld-rise", 0.08)}><Card x={62} y={62} glyph="⭐" tilt={5} /></g>
      <g style={fx("ld-rise", 0.16)}><Card x={112} y={44} glyph="💛" tilt={-3} /></g>
      <g style={fx("ld-rise", 0.24)}><Card x={162} y={66} glyph="💛" tilt={8} /></g>
      <Flow d="M 218 82 L 262 82" delay={0.34} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.42)}><HatchBot x={272} y={56} mood="on" /></g>
      <Flow d="M 340 82 L 384 82" delay={0.6} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.68)}>
        <rect x={388} y={58} width={100} height={48} rx={11} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={438} y={80} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>its own</text>
        <text x={438} y={95} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>RULE</text>
      </g>
      <g style={fx("ld-rise", 0.8)}>
        <Caption cx={115} y={158} text="you SHOW examples" fs={11.5} />
        <Caption cx={438} y={158} text="it works one out" fs={11.5} />
      </g>
      <g style={fx("ld-pop", 0.9)}><TagPill cx={250} y={168} label="TRAINING" color={BLOCK_PURPLE} fs={10.5} /></g>
    </D>
  );
}

/** One example is a coin-flip; eight is a rule. The flop, drawn. */
function OneVsMany() {
  return (
    <D h={210}>
      <g style={fx("ld-rise", 0)}>
        <text x={118} y={20} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={MUTED}>ONE of each</text>
        <text x={378} y={20} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={OPEN_GREEN}>EIGHT of each</text>
      </g>
      {/* The flop is not a tie: with one star and one heart fed, a wobbly new
          star's closest memory is the heart, so the heart bar wins and it is
          confidently wrong (engine: 4/6, both misses star read as heart). */}
      <g style={fx("ld-pop", 0.1)}><Card x={70} y={32} glyph="⭐" /></g>
      <g style={fx("ld-pop", 0.14)}><Card x={124} y={32} glyph="💛" /></g>
      {[0, 1, 2, 3].map((i) => (
        <g key={`a${i}`} style={fx("ld-pop", 0.16 + i * 0.05)}><Card x={300 + i * 42} y={26} s={36} glyph="⭐" tilt={i % 2 ? 6 : -5} /></g>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <g key={`b${i}`} style={fx("ld-pop", 0.36 + i * 0.05)}><Card x={300 + i * 42} y={66} s={36} glyph="⭐" tilt={i % 2 ? -6 : 4} /></g>
      ))}
      <g style={fx("ld-rise", 0.5)}><Bar x={64} y={112} w={116} p={0.34} glyph="⭐" faint /></g>
      <g style={fx("ld-rise", 0.56)}><Bar x={64} y={134} w={116} p={0.66} glyph="💛" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.62)}><Bar x={324} y={112} w={116} p={0.94} glyph="⭐" tone={OPEN_GREEN} /></g>
      <g style={fx("ld-rise", 0.68)}><Bar x={324} y={134} w={116} p={0.12} glyph="💛" faint /></g>
      <g style={fx("ld-rise", 0.8)}>
        <Caption cx={118} y={180} text="the heart is its closest memory, so it says heart" fs={11} />
        <Caption cx={378} y={180} text="now it is sure" fs={11} />
      </g>
      <line x1={250} y1={14} x2={250} y2={190} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
    </D>
  );
}

/** It has no mouth. Every answer it has comes out as bars. */
function NoWords() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}><HatchBot x={40} y={62} mood="on" /></g>
      <g style={fx("ld-rise", 0.14)}>
        <rect x={116} y={44} width={124} height={38} rx={19} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={178} y={68} textAnchor="middle" fontSize={12} fontWeight="700" fill={MUTED}>"it's a star"</text>
        <line x1={126} y1={82} x2={230} y2={44} stroke={COVER_RED} strokeWidth={3} strokeLinecap="round" />
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <Bar x={300} y={44} w={150} p={0.88} glyph="⭐" />
        <Bar x={300} y={70} w={150} p={0.18} glyph="💛" faint />
      </g>
      <g style={fx("ld-pop", 0.46)}><TagPill cx={375} y={112} label="THE WALL" color={BLOCK_PURPLE} fs={10} /></g>
      <g style={fx("ld-rise", 0.56)}>
        <Caption cx={178} y={146} text="it cannot say it in words" fs={11.5} />
        <Caption cx={375} y={146} text="it shows you bars instead" fs={11.5} />
      </g>
    </D>
  );
}

/** Longer bar = surer. The reading skill the rest of the module needs. */
function BarMeaning() {
  return (
    <D h={190}>
      <g style={fx("ld-rise", 0)}><Bar x={116} y={34} w={230} p={0.92} glyph="⭐" tone={OPEN_GREEN} /></g>
      <g style={fx("ld-rise", 0.12)}><Bar x={116} y={66} w={230} p={0.2} glyph="💛" faint /></g>
      <g style={fx("ld-pop", 0.3)}><TagPill cx={400} y={40} label="VERY CLOSE" color={OPEN_GREEN} fs={10} /></g>
      <g style={fx("ld-pop", 0.38)}><TagPill cx={400} y={72} label="not close" color={MUTED} fs={10} /></g>
      <g style={fx("ld-rise", 0.5)}>
        <Flow d="M 120 108 L 344 108" tone={BLOCK_PURPLE} delay={0.5} />
        <text x={232} y={130} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>longer bar = surer</text>
      </g>
      <g style={fx("ld-rise", 0.66)}>
        <Caption cx={250} y={160} text="the longest bar is the answer it gives" fs={11.5} />
      </g>
    </D>
  );
}

/** Score first, THEN add cards, THEN score again — or you learned nothing.
 *
 *  Reads its lesson, like the scenes do. It used to draw ⭐/💛 cards and a
 *  fixed "6 / 12 → 10 / 12" on every step that used it — including L2's
 *  donut-bucket (rockets, robots, donuts; a 9-card tray) and L3's
 *  which-is-failing and best-model (12), where the sibling loop scene on the
 *  same slide correctly renders "? / 9". A child was shown cards that are not
 *  theirs and a denominator that is not their tray's.
 *
 *  The scores are "?" for the same reason BlipLoop's is (blipScenes.tsx:31-36,
 *  TrainerStage.tsx:23-27): the tray SIZE is a measured config fact and may be
 *  drawn; its RESULT is produced by the engine when the child runs it, and is
 *  never authored onto a slide. "?" is also the truer picture here — the whole
 *  reason this step wants a BEFORE is that nobody knows either number until
 *  the tray runs. */
function BeforeAfter({ projectId }: { projectId?: string }) {
  const f = flavourOf(projectId);
  const of = f.trayOf;
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>
        <rect x={22} y={44} width={116} height={72} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2.2} />
        <text x={80} y={66} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>BEFORE</text>
        <Score cx={80} y={98} got="?" of={of} />
      </g>
      <Flow d="M 148 80 L 196 80" delay={0.2} tone={BLOCK_PURPLE} />
      <g style={fx("ld-rise", 0.28)}>
        <Card x={202} y={40} s={38} glyph={f.buckets[0][1]} tilt={-6} />
        <Card x={202} y={84} s={38} glyph={f.buckets[1][1]} tilt={5} />
        <text x={221} y={140} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>+ your cards</text>
      </g>
      <Flow d="M 252 80 L 300 80" delay={0.5} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.6)}>
        <rect x={306} y={44} width={116} height={72} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <text x={364} y={66} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>AFTER</text>
        <Score cx={364} y={98} got="?" of={of} tone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.78)}><TagPill cx={455} y={82} label="compare" color={OPEN_GREEN} fs={10.5} /></g>
      <g style={fx("ld-rise", 0.86)}><Caption cx={250} y={176} text="no BEFORE, no way to know it helped" fs={11.5} /></g>
    </D>
  );
}

/** It cannot tell junk from a lesson. Whatever you feed it, it believes. */
function BelievesJunk() {
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}><Card x={30} y={38} glyph="⭐" /></g>
      <g style={fx("ld-rise", 0.08)}><Card x={30} y={94} glyph="💛" tone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.2)}><TagPill cx={52} y={150} label="a heart, named star" color={COVER_RED} fs={10} /></g>
      <Flow d="M 92 60 Q 150 60 176 78" delay={0.26} tone={MUTED} />
      <Flow d="M 92 116 Q 150 116 176 96" delay={0.32} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.42)}><HatchBot x={186} y={62} mood="on" /></g>
      <g style={fx("ld-rise", 0.56)}>
        <rect x={272} y={50} width={200} height={72} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2.2} />
        <text x={372} y={74} textAnchor="middle" fontSize={11.5} fontWeight="700" fill={INK}>both went in.</text>
        <text x={372} y={96} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={COVER_RED}>both are now "a star".</text>
      </g>
      <g style={fx("ld-rise", 0.74)}><Caption cx={286} y={176} text="it has no way to know one was junk" fs={11.5} /></g>
    </D>
  );
}

/** The shift is an INSPECTION (TrainerStage.tsx, beltJudge): Hatch calls each
 *  card and the child says whether the call is right. So this is the bench: a
 *  star on the reader, Hatch calling it a heart, and the two buttons the child
 *  actually taps, with ✗ Wrong the correct one here. Drawn that way round on
 *  purpose. The one thing to take from it is that the call can be wrong and
 *  nobody but the child will say so. */
function Belt() {
  return (
    <D h={206}>
      <g style={fx("ld-rise", 0)}>
        <rect x={16} y={116} width={468} height={14} rx={7} fill="#eee9fa" />
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <rect key={i} x={30 + i * 58} y={130} width={16} height={8} rx={4} fill={EDGE} />
        ))}
      </g>
      <g style={fx("ld-pop", 0.08)}><Card x={20} y={66} s={36} glyph="💛" tilt={-4} dim /></g>
      <g style={fx("ld-pop", 0.14)}><Card x={62} y={66} s={36} glyph="⭐" tilt={5} dim /></g>
      <g style={fx("ld-fly", 0.22)}><Card x={116} y={60} glyph="⭐" tilt={-5} tone={BLOCK_PURPLE} /></g>
      <Flow d="M 168 82 L 204 82" delay={0.36} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.44)}><HatchBot x={212} y={54} mood="on" /></g>
      {/* its call */}
      <g style={fx("ld-pop", 0.6)}>
        <text x={330} y={40} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>Hatch says</text>
        <rect x={284} y={48} width={92} height={30} rx={15} fill={BLOCK_PURPLE} />
        <text x={330} y={68} textAnchor="middle" fontSize={12.5} fontWeight="800" fill="#fff">💛 Hearts</text>
      </g>
      {/* the two buttons the bench draws, in its words ("✓ Right" / "✗ Wrong") */}
      <g style={fx("ld-pop", 0.74)}>
        <text x={438} y={32} textAnchor="middle" fontSize={16}>🧑‍🔧</text>
        <rect x={392} y={44} width={92} height={28} rx={14} fill={PAPER} stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={438} y={63} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={OPEN_GREEN}>✓ Right</text>
      </g>
      <g style={fx("ld-pop", 0.84)}>
        <rect x={392} y={80} width={92} height={28} rx={14} fill={COVER_RED} />
        <text x={438} y={99} textAnchor="middle" fontSize={11.5} fontWeight="800" fill="#fff">✗ Wrong</text>
      </g>
      <g style={fx("ld-rise", 0.96)}><Caption cx={250} y={162} text="a star, called a heart · it never says when it is wrong" fs={11.5} /></g>
      <g style={fx("ld-pop", 1.06)}><TagPill cx={250} y={188} label="you are the checker" color={COVER_RED} fs={10.5} /></g>
    </D>
  );
}

/** Written rules vs shown examples — what "AI" actually means here. */
function RulesVsExamples() {
  return (
    <D h={206}>
      <g style={fx("ld-rise", 0)}>
        <text x={122} y={20} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={MUTED}>a typed rule</text>
        <rect x={26} y={30} width={192} height={92} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2.2} />
        <text x={122} y={54} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>if it has 5 points</text>
        <text x={122} y={72} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>then say STAR</text>
        <text x={122} y={98} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>a person writes the rule</text>
      </g>
      <g style={fx("ld-rise", 0.18)}>
        <text x={378} y={20} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={BLOCK_PURPLE}>Hatch</text>
        <rect x={282} y={30} width={192} height={92} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.6} />
      </g>
      <g style={fx("ld-pop", 0.3)}><Card x={298} y={42} s={34} glyph="⭐" tilt={-6} /></g>
      <g style={fx("ld-pop", 0.36)}><Card x={338} y={42} s={34} glyph="⭐" tilt={4} /></g>
      <g style={fx("ld-pop", 0.42)}><Card x={378} y={42} s={34} glyph="💛" tilt={-3} /></g>
      <g style={fx("ld-pop", 0.48)}><Card x={418} y={42} s={34} glyph="💛" tilt={6} /></g>
      <g style={fx("ld-rise", 0.56)}>
        <text x={378} y={98} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>you show it examples</text>
      </g>
      <g style={fx("ld-pop", 0.7)}><TagPill cx={250} y={150} label="THAT is what AI means" color={BLOCK_PURPLE} fs={10.5} /></g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={182} text="nobody wrote its rule down, it worked one out" fs={11.5} /></g>
    </D>
  );
}

/** The job title: the person who chooses what it sees. */
function TrainerJob() {
  return (
    <D h={190}>
      <g style={fx("ld-rise", 0)}>
        <text x={92} y={34} textAnchor="middle" fontSize={30}>🧑‍🔧</text>
        <Caption cx={92} y={60} text="you" fs={11.5} />
      </g>
      <g style={fx("ld-pop", 0.12)}><Card x={140} y={22} s={38} glyph="⭐" tilt={-6} /></g>
      <g style={fx("ld-pop", 0.18)}><Card x={140} y={70} s={38} glyph="💛" tilt={5} /></g>
      <Flow d="M 188 60 L 240 60" delay={0.3} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.4)}><HatchBot x={250} y={34} mood="happy" /></g>
      <g style={fx("ld-rise", 0.56)}>
        <rect x={330} y={30} width={150} height={60} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={405} y={54} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>it only knows</text>
        <text x={405} y={74} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>what YOU showed it</text>
      </g>
      <g style={fx("ld-pop", 0.72)}><TagPill cx={250} y={132} label="TRAINER" color={BLOCK_PURPLE} fs={11.5} /></g>
      <g style={fx("ld-rise", 0.82)}><Caption cx={250} y={166} text="choosing the examples IS the job" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 2 · the dataset ──────────────────────────────────────────────── */

/** Three buckets with counts. The word "dataset" made concrete. */
function Dataset() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><Bucket x={34} y={40} glyph="🚀" label="Rockets" n={10} /></g>
      <g style={fx("ld-pop", 0.1)}><Bucket x={198} y={40} glyph="🤖" label="Robots" n={10} /></g>
      <g style={fx("ld-pop", 0.2)}><Bucket x={362} y={40} glyph="🍩" label="Donuts" n={10} /></g>
      <g style={fx("ld-rise", 0.34)}>
        <rect x={34} y={124} width={432} height={34} rx={17} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={250} y={146} textAnchor="middle" fontSize={12} fontWeight="800" fill={BLOCK_PURPLE}>
          all your cards, with names on = a DATASET
        </text>
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={180} text="this is everything it will ever know" fs={11.5} /></g>
    </D>
  );
}

/** A drawing plus a name. Both halves, or it teaches nothing. */
function DrawAndName() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}><Card x={78} y={40} s={60} glyph="🚀" /></g>
      <g style={fx("ld-rise", 0.14)}><Caption cx={108} y={124} text="1 · you draw it" fs={11.5} /></g>
      <g style={fx("ld-pop", 0.26)}>
        <text x={210} y={82} textAnchor="middle" fontSize={26} fontWeight="800" fill={MUTED}>+</text>
      </g>
      <g style={fx("ld-pop", 0.34)}>
        <rect x={252} y={52} width={112} height={36} rx={18} fill={BLOCK_PURPLE} />
        <text x={308} y={76} textAnchor="middle" fontSize={13} fontWeight="800" fill="#fff">rocket</text>
      </g>
      <g style={fx("ld-rise", 0.46)}><Caption cx={308} y={124} text="2 · you name it" fs={11.5} /></g>
      <Flow d="M 376 70 L 418 70" delay={0.56} tone={OPEN_GREEN} />
      <g style={fx("ld-pop", 0.64)}><Tick x={444} y={70} ok /></g>
      <g style={fx("ld-rise", 0.76)}><Caption cx={250} y={166} text="a drawing with no name teaches it nothing" fs={11.5} /></g>
    </D>
  );
}

/** An empty bucket cannot be chosen. It answers with what it HAS. */
function EmptyBucket() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><Bucket x={34} y={34} glyph="🚀" label="Rockets" n={8} /></g>
      <g style={fx("ld-pop", 0.08)}><Bucket x={148} y={34} glyph="🤖" label="Robots" n={8} /></g>
      <g style={fx("ld-pop", 0.16)}><Bucket x={262} y={34} glyph="🍩" label="Donuts" n={0} warn /></g>
      <g style={fx("ld-fly", 0.3)}><Card x={404} y={38} glyph="🍩" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.42)}><Caption cx={426} y={110} text="you show it a donut" fs={10.5} /></g>
      <g style={fx("ld-rise", 0.54)}>
        <Bar x={176} y={126} w={180} p={0.62} glyph="🤖" tone={COVER_RED} />
        <Bar x={176} y={148} w={180} p={0.38} glyph="🚀" faint />
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={186} text="it must pick a bucket it HAS, so it says robot" fs={11.5} /></g>
    </D>
  );
}

/** The hard ones sit on the line. Those are the ones worth feeding. */
function TrickyOnes() {
  return (
    <D h={200}>
      <g style={fx("ld-rise", 0)}><Bucket x={26} y={44} w={130} h={70} glyph="🚀" label="clearly a rocket" /></g>
      <g style={fx("ld-rise", 0.1)}><Bucket x={344} y={44} w={130} h={70} glyph="🤖" label="clearly a robot" /></g>
      <line x1={250} y1={22} x2={250} y2={112} stroke={COVER_RED} strokeWidth={2.6} strokeDasharray="6 5" />
      <g style={fx("ld-pop", 0.28)}><Card x={226} y={56} s={48} glyph="🛸" tone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.44)}><TagPill cx={250} y={34} label="THE HARD ONE" color={COVER_RED} fs={10} /></g>
      <g style={fx("ld-rise", 0.56)}>
        <Bar x={196} y={122} w={124} p={0.52} glyph="🚀" faint />
        <Bar x={196} y={144} w={124} p={0.48} glyph="🤖" faint />
      </g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={186} text="feed the ones it nearly gets wrong, they move it most" fs={11.5} /></g>
    </D>
  );
}

/** A card in the wrong bucket teaches a lie, and the misses point at it. */
function Mislabel() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}><Bucket x={40} y={38} w={130} h={80} glyph="🚀" label="Rockets" n={10} warn inset="🤖" insetTone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.3)}><TagPill cx={105} y={136} label="a robot, named rocket" color={COVER_RED} fs={9.5} /></g>
      <Flow d="M 182 76 L 232 76" delay={0.42} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.5)}><HatchBot x={242} y={50} mood="sad" /></g>
      <Flow d="M 310 76 L 358 76" delay={0.62} tone={COVER_RED} />
      <g style={fx("ld-rise", 0.7)}>
        <Card x={366} y={40} s={36} glyph="🤖" />
        <text x={412} y={64} fontSize={13} fontWeight="800" fill={COVER_RED}>→ 🚀</text>
        <Card x={366} y={84} s={36} glyph="🤖" />
        <text x={412} y={108} fontSize={13} fontWeight="800" fill={COVER_RED}>→ 🚀</text>
      </g>
      <g style={fx("ld-rise", 0.84)}><Caption cx={250} y={178} text="one wrong name, and robots start reading rocket" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 3 · train, test, read, fix ───────────────────────────────────── */

/** The loop, as a loop. The spine of lesson three. */
function Loop() {
  const nodes = [
    { x: 40, label: "TRAIN", sub: "show it cards", tone: BLOCK_PURPLE },
    { x: 158, label: "TEST", sub: "cards it has not seen", tone: BLOCK_PURPLE },
    { x: 276, label: "READ", sub: "which one it missed", tone: BLOCK_PURPLE },
    { x: 394, label: "FIX", sub: "feed that bucket", tone: OPEN_GREEN },
  ];
  return (
    <D h={214}>
      {nodes.map((n, i) => (
        <g key={n.label} style={fx("ld-pop", i * 0.12)}>
          <rect x={n.x} y={26} width={72} height={50} rx={12} fill="#faf8ff" stroke={n.tone} strokeWidth={2.6} />
          <text x={n.x + 36} y={57} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={n.tone}>{n.label}</text>
          <text x={n.x + 36} y={96} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={MUTED}>{n.sub.split(" ").slice(0, 2).join(" ")}</text>
          <text x={n.x + 36} y={109} textAnchor="middle" fontSize={9.5} fontWeight="700" fill={MUTED}>{n.sub.split(" ").slice(2).join(" ")}</text>
        </g>
      ))}
      {[0, 1, 2].map((i) => (
        <Flow key={i} d={`M ${118 + i * 118} 51 L ${152 + i * 118} 51`} delay={0.5 + i * 0.08} tone={MUTED} />
      ))}
      <Flow d="M 430 126 Q 442 176 250 176 Q 58 176 72 126" delay={0.8} tone={OPEN_GREEN} />
      <g style={fx("ld-pop", 1)}><TagPill cx={250} y={198} label="and round again" color={OPEN_GREEN} fs={10.5} /></g>
    </D>
  );
}

/** The tray is NEW cards. Testing on cards it trained on proves nothing. */
function NewCards() {
  return (
    <D h={200}>
      <g style={fx("ld-rise", 0)}>
        <rect x={22} y={34} width={196} height={100} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={120} y={54} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>the buckets</text>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} style={fx("ld-pop", 0.12 + i * 0.05)}><Card x={40 + i * 58} y={66} s={40} glyph={["🚀", "🤖", "🍩"][i]} /></g>
      ))}
      <g style={fx("ld-rise", 0.3)}><Caption cx={120} y={150} text="cards it LEARNED from" fs={11} /></g>
      <g style={fx("ld-rise", 0.4)}>
        <rect x={282} y={34} width={196} height={100} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <text x={380} y={54} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>the tray</text>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={`t${i}`} style={fx("ld-pop", 0.5 + i * 0.05)}><Card x={300 + i * 58} y={66} s={40} glyph={["🚀", "🤖", "🍩"][i]} tone={OPEN_GREEN} /></g>
      ))}
      <g style={fx("ld-rise", 0.68)}><Caption cx={380} y={150} text="cards it has NEVER seen" fs={11} /></g>
      <line x1={250} y1={26} x2={250} y2={142} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={182} text="scoring it on cards it studied is not a test" fs={11.5} /></g>
    </D>
  );
}

/** Accuracy: how many of the tray it got right. A number, not a feeling. */
function Accuracy() {
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}>
        {Array.from({ length: 12 }, (_, i) => (
          <g key={i} style={fx("ld-pop", i * 0.035)}>
            <Card x={26 + (i % 6) * 60} y={i < 6 ? 30 : 82} s={38} glyph={["🚀", "🤖", "🍩"][i % 3]} tone={i === 4 || i === 9 ? COVER_RED : OPEN_GREEN} />
            <Tick x={26 + (i % 6) * 60 + 34} y={(i < 6 ? 30 : 82) + 6} ok={i !== 4 && i !== 9} />
          </g>
        ))}
      </g>
      <g style={fx("ld-pop", 0.6)}>
        <rect x={168} y={134} width={164} height={40} rx={20} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <Score cx={228} y={162} got={10} of={12} tone={OPEN_GREEN} />
        <text x={296} y={159} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>ACCURACY</text>
      </g>
    </D>
  );
}

/** Which bucket is failing? Read the misses, not the total. */
function WhichFailing() {
  const rows = [
    { g: "🚀", p: 0.95, s: "4 / 4", tone: OPEN_GREEN },
    { g: "🤖", p: 0.5, s: "2 / 4", tone: COVER_RED },
    { g: "🍩", p: 0.95, s: "4 / 4", tone: OPEN_GREEN },
  ];
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}><Caption cx={250} y={26} text="the same 10 / 12, read three ways" fs={11.5} /></g>
      {rows.map((r, i) => (
        <g key={r.g} style={fx("ld-rise", 0.12 + i * 0.12)}>
          <Bar x={132} y={48 + i * 34} w={214} p={r.p} glyph={r.g} tone={r.tone} />
          <text x={362} y={61 + i * 34} fontSize={12} fontWeight="800" fill={r.tone}>{r.s}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.6)}><TagPill cx={430} y={82} label="THIS ONE" color={COVER_RED} fs={10} /></g>
      <g style={fx("ld-rise", 0.72)}><Caption cx={250} y={174} text="the total hides it, the rows show you where to feed" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 4 · other people's eyes ──────────────────────────────────────── */

/** Your hand vs the crew's. It learned YOUR way of drawing, not the thing. */
function OwnVsCrew() {
  return (
    <D h={206}>
      <g style={fx("ld-rise", 0)}>
        <text x={122} y={22} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={BLOCK_PURPLE}>your hand</text>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} style={fx("ld-pop", 0.08 + i * 0.05)}><Card x={40 + i * 58} y={34} s={46} glyph="🚀" tilt={i - 1} /></g>
      ))}
      <g style={fx("ld-rise", 0.24)}><Caption cx={122} y={104} text="all tidy, all the same size" fs={10.5} /></g>
      <g style={fx("ld-rise", 0.32)}>
        <text x={378} y={22} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={LOOP_ORANGE}>the crew's hands</text>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={`c${i}`} style={fx("ld-pop", 0.4 + i * 0.05)}><Card x={296 + i * 58} y={34} s={46} glyph="🚀" tilt={[-14, 11, -7][i]} /></g>
      ))}
      <g style={fx("ld-rise", 0.56)}><Caption cx={378} y={104} text="wobbly, tilted, tiny, huge" fs={10.5} /></g>
      <g style={fx("ld-pop", 0.68)}>
        <rect x={40} y={126} width={164} height={38} rx={19} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <Score cx={122} y={152} got={6} of={6} tone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.78)}>
        <rect x={296} y={126} width={164} height={38} rx={19} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.6} />
        <Score cx={378} y={152} got={5} of={12} tone={COVER_RED} />
      </g>
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={190} text="same Hatch, same day, the cards changed, not Hatch" fs={11.5} /></g>
    </D>
  );
}

/** Memorising vs learning: perfect on what it saw, lost on anything else. */
function Memorizer() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}><HatchBot x={216} y={20} mood="on" /></g>
      <Flow d="M 232 76 Q 190 100 148 116" delay={0.2} tone={OPEN_GREEN} />
      <Flow d="M 262 76 Q 304 100 346 116" delay={0.26} tone={COVER_RED} />
      <g style={fx("ld-rise", 0.34)}>
        <rect x={38} y={116} width={186} height={62} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={131} y={138} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>cards it studied</text>
        <Score cx={131} y={166} got={6} of={6} tone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-rise", 0.44)}>
        <rect x={276} y={116} width={186} height={62} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.6} />
        <text x={369} y={138} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>anything new</text>
        <Score cx={369} y={166} got={6} of={12} tone={COVER_RED} />
      </g>
      <g style={fx("ld-pop", 0.6)}><TagPill cx={250} y={98} label="IT MEMORISED" color={COVER_RED} fs={10.5} /></g>
    </D>
  );
}

/** Variety is the fix: one narrow cluster vs a wide spread. */
function Variety() {
  const narrow = [[70, 60], [86, 72], [62, 78], [92, 56], [76, 88]];
  const wide = [[300, 44], [402, 58], [318, 98], [420, 104], [360, 70], [446, 76]];
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}>
        <rect x={26} y={30} width={186} height={94} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={119} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>one way of drawing</text>
      </g>
      {narrow.map(([cx, cy], i) => (
        <g key={i} style={fx("ld-pop", 0.1 + i * 0.05)}><circle cx={cx} cy={cy} r={7} fill={MUTED} /></g>
      ))}
      <g style={fx("ld-rise", 0.34)}>
        <rect x={282} y={30} width={186} height={94} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={375} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>lots of ways</text>
      </g>
      {wide.map(([cx, cy], i) => (
        <g key={`w${i}`} style={fx("ld-pop", 0.44 + i * 0.05)}><circle cx={cx} cy={cy} r={7} fill={OPEN_GREEN} /></g>
      ))}
      <g style={fx("ld-rise", 0.76)}>
        <Caption cx={119} y={152} text="it only knows this corner" fs={11} />
        <Caption cx={375} y={152} text="it can handle a new one" fs={11} />
      </g>
      <g style={fx("ld-rise", 0.86)}><Caption cx={250} y={180} text="each dot is one example, spread them out" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 5 · junk in, junk out ────────────────────────────────────────── */

/** Somebody drops junk into a crate, and the score falls for it. */
function JunkIn() {
  return (
    <D h={212}>
      <g style={fx("ld-pop", 0)}><Bucket x={44} y={62} w={140} h={80} glyph="🚀" label="Rockets" n={10} /></g>
      <g style={fx("ld-drop", 0.24)}><Card x={72} y={14} glyph="🍩" tone={COVER_RED} tilt={12} /></g>
      <Flow d="M 100 62 L 108 58" delay={0.4} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.42)}><TagPill cx={114} y={158} label="a donut, named rocket" color={COVER_RED} fs={9.5} /></g>
      <Flow d="M 196 92 L 244 92" delay={0.5} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.58)}>
        <rect x={252} y={64} width={96} height={56} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <Score cx={300} y={100} got={9} of={9} tone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.72)}>
        <text x={366} y={100} textAnchor="middle" fontSize={20} fontWeight="800" fill={COVER_RED}>→</text>
      </g>
      <g style={fx("ld-pop", 0.8)}>
        <rect x={386} y={64} width={96} height={56} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.6} />
        <Score cx={434} y={100} got={6} of={9} tone={COVER_RED} />
      </g>
      <g style={fx("ld-rise", 0.92)}><Caption cx={250} y={196} text="nothing else changed, one bad card did that" fs={11.5} /></g>
    </D>
  );
}

/** Trace a miss back to the card that caused it. */
function TraceBack() {
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}>
        <Card x={382} y={38} s={44} glyph="🚀" />
        <text x={404} y={102} textAnchor="middle" fontSize={13} fontWeight="800" fill={COVER_RED}>read as 🍩</text>
      </g>
      <g style={fx("ld-pop", 0.16)}><Tick x={452} y={54} ok={false} /></g>
      <Flow d="M 372 66 L 306 66" delay={0.3} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.4)}><HatchBot x={238} y={40} mood="sad" /></g>
      <Flow d="M 228 66 L 162 66" delay={0.52} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.62)}><Bucket x={22} y={30} w={132} h={78} glyph="🚀" label="Rockets" warn inset="🍩" insetTone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.86)}><TagPill cx={88} y={126} label="HERE IT IS" color={COVER_RED} fs={10} /></g>
      <g style={fx("ld-rise", 0.94)}><Caption cx={250} y={166} text="the miss points back at the card that taught it" fs={11.5} /></g>
    </D>
  );
}

/** Pull the junk, train again, the score comes home. */
function Repair() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><Bucket x={22} y={48} w={124} h={78} glyph="🚀" label="Rockets" warn inset="🍩" insetTone={COVER_RED} /></g>
      <g style={fx("ld-pop", 0.3)}><text x={176} y={52} textAnchor="middle" fontSize={26}>🗑️</text></g>
      <Flow d="M 110 44 Q 148 20 172 32" delay={0.36} tone={COVER_RED} />
      <Flow d="M 198 80 L 244 80" delay={0.5} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.58)}><HatchBot x={252} y={54} mood="happy" /></g>
      <Flow d="M 320 80 L 364 80" delay={0.7} tone={OPEN_GREEN} />
      <g style={fx("ld-pop", 0.78)}>
        <rect x={372} y={52} width={100} height={56} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <Score cx={422} y={88} got={9} of={9} tone={OPEN_GREEN} />
      </g>
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={166} text="take the junk out, train again, and it comes back" fs={11.5} /></g>
    </D>
  );
}

/** HOW it decides: the new card is matched against every memory it has, and
 *  the CLOSEST one hands over its name. This is the engine, drawn, nothing
 *  else in the module shows a child why more examples help. */
function Nearest() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}><Card x={26} y={64} s={52} glyph="🚀" tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-rise", 0.1)}><Caption cx={52} y={134} text="a new card" fs={10.5} /></g>
      <g style={fx("ld-rise", 0.2)}>
        <rect x={116} y={24} width={252} height={132} rx={14} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={242} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>everything it remembers</text>
      </g>
      {[["🚀", 148, 42, true], ["🤖", 232, 38, false], ["🍩", 312, 46, false],
        ["🤖", 152, 100, false], ["🚀", 236, 96, false], ["🍩", 314, 104, false]].map(([g, cx, cy, near], i) => (
        <g key={i} style={fx("ld-pop", 0.26 + i * 0.05)}>
          <Card x={cx as number} y={cy as number} s={40} glyph={g as string} tone={near ? OPEN_GREEN : undefined} />
        </g>
      ))}
      <g style={{ animation: "ld-flow .5s cubic-bezier(.22,.8,.36,1) .6s both" }}>
        <line x1={80} y1={88} x2={146} y2={62} stroke={OPEN_GREEN} strokeWidth={3} strokeLinecap="round" />
      </g>
      {[[232, 58], [312, 66], [152, 120], [236, 116], [314, 124]].map(([x, y], i) => (
        <line key={i} x1={80} y1={90} x2={x} y2={y} stroke={EDGE} strokeWidth={1.6} strokeDasharray="3 4"
          style={{ animation: `ld-flow .4s ease ${0.66 + i * 0.04}s both` }} />
      ))}
      <g style={fx("ld-pop", 0.86)}><TagPill cx={190} y={78} label="CLOSEST" color={OPEN_GREEN} fs={9.5} /></g>
      <g style={fx("ld-pop", 0.94)}>
        <rect x={386} y={62} width={96} height={52} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <text x={434} y={84} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>it answers</text>
        <text x={434} y={104} textAnchor="middle" fontSize={17}>🚀</text>
      </g>
      <g style={fx("ld-rise", 1.02)}><Caption cx={250} y={186} text="the closest memory wins, so give it more to match against" fs={11.5} /></g>
    </D>
  );
}

/** The three words the bench uses for closeness. */
function Closeness() {
  const rows = [
    { w: "very close", p: 0.94, tone: OPEN_GREEN },
    { w: "close", p: 0.58, tone: LOOP_ORANGE },
    { w: "not close", p: 0.2, tone: COVER_RED },
  ];
  return (
    <D h={190}>
      {rows.map((r, i) => (
        <g key={r.w} style={fx("ld-rise", i * 0.12)}>
          <rect x={116} y={32 + i * 34} width={200} height={16} rx={8} fill="#eee9fa" />
          <rect x={116} y={32 + i * 34} width={200 * r.p} height={16} rx={8} fill={r.tone} />
          <text x={330} y={45 + i * 34} fontSize={11.5} fontWeight="800" fill={r.tone}>{r.w}</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.44)}><TagPill cx={250} y={128} label="LOWEST WINS" color={COVER_RED} fs={9.5} /></g>
      <g style={fx("ld-rise", 0.56)}><Caption cx={250} y={158} text="hunt the card it is LEAST sure about" fs={11.5} /></g>
    </D>
  );
}

/** Ten copies of one drawing is one example wearing a disguise. */
function TenCopies() {
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}>
        <rect x={24} y={30} width={196} height={100} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.4} />
        <text x={122} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>ten copies</text>
      </g>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={i} style={fx("ld-pop", 0.06 + i * 0.03)}>
          <Card x={38 + (i % 5) * 36} y={i < 5 ? 46 : 88} s={30} glyph="🚀" />
        </g>
      ))}
      <g style={fx("ld-rise", 0.44)}>
        <rect x={280} y={30} width={196} height={100} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.4} />
        <text x={378} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>ten drawings</text>
      </g>
      {Array.from({ length: 10 }, (_, i) => (
        <g key={`d${i}`} style={fx("ld-pop", 0.5 + i * 0.03)}>
          <Card
            x={294 + (i % 5) * 36 + [0, 2, -1, 3, 0, -2, 1, 0, 2, -1][i]}
            y={(i < 5 ? 46 : 88) + [-3, 4, 0, -5, 2, 3, -2, 5, -4, 1][i]}
            s={[34, 24, 30, 22, 32, 26, 34, 23, 29, 33][i]}
            glyph="🚀" tilt={[-18, 12, -6, 21, -11, 9, -20, 15, -3, 17][i]} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.84)}>
        <Caption cx={122} y={154} text="still ONE example" fs={11} />
        <Caption cx={378} y={154} text="ten real examples" fs={11} />
      </g>
      <g style={fx("ld-rise", 0.92)}><Caption cx={250} y={180} text="copying a card does not teach it anything new" fs={11.5} /></g>
    </D>
  );
}

/** Confident and wrong, with no signal that anything is off. */
function NoWarning() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><HatchBot x={40} y={58} mood="happy" /></g>
      <g style={fx("ld-rise", 0.14)}><Card x={132} y={54} glyph="🤖" /></g>
      <Flow d="M 190 76 L 232 76" delay={0.28} tone={MUTED} />
      <g style={fx("ld-rise", 0.36)}>
        <Bar x={280} y={52} w={170} p={0.95} glyph="🚀" tone={COVER_RED} />
        <Bar x={280} y={78} w={170} p={0.05} glyph="🤖" faint />
      </g>
      <g style={fx("ld-pop", 0.52)}><TagPill cx={368} y={112} label="SURE, AND WRONG" color={COVER_RED} fs={9.5} /></g>
      <g style={fx("ld-rise", 0.66)}><Caption cx={250} y={152} text="no alarm, no wobble, no hint that it broke" fs={11.5} /></g>
      <g style={fx("ld-rise", 0.76)}><Caption cx={250} y={176} text="checking is the only way you would ever find out" fs={11.5} /></g>
    </D>
  );
}

/** Ruined ink: the name is right, the drawing is wrecked. */
function RuinedInk() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}><Card x={54} y={44} s={64} glyph="🚀" /></g>
      <g style={fx("ld-rise", 0.16)}><Caption cx={86} y={126} text="a good rocket" fs={11} /></g>
      <g style={fx("ld-pop", 0.28)}><text x={176} y={86} textAnchor="middle" fontSize={22} fontWeight="800" fill={MUTED}>+</text></g>
      <g style={fx("ld-pop", 0.36)}>
        <Card x={218} y={44} s={64} glyph="🚀" tone={COVER_RED} />
        <path d="M 224 100 L 278 52 M 226 58 L 276 96" stroke={COVER_RED} strokeWidth={3.4} strokeLinecap="round" />
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={126} text="the same rocket, scrawled through" fs={11} /></g>
      <g style={fx("ld-pop", 0.62)}>
        <rect x={332} y={50} width={144} height={52} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.4} />
        <text x={404} y={72} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>the NAME is right.</text>
        <text x={404} y={90} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>the drawing is junk.</text>
      </g>
      <g style={fx("ld-rise", 0.76)}><Caption cx={250} y={166} text="it learns the scrawl too" fs={11.5} /></g>
    </D>
  );
}

/** Take out the one bad card, not the whole bucket. */
function AimNotSweep() {
  return (
    <D h={202}>
      <g style={fx("ld-rise", 0)}><text x={122} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>empty the bucket</text></g>
      <g style={fx("ld-pop", 0.08)}><Bucket x={56} y={32} w={132} h={70} glyph="🚀" label="Rockets" n={0} warn /></g>
      <g style={fx("ld-rise", 0.2)}><Caption cx={122} y={124} text="everything it knew went too" fs={10} /></g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={56} y={136} width={132} height={34} rx={17} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.4} />
        <Score cx={122} y={160} got={6} of={9} tone={COVER_RED} />
      </g>
      <g style={fx("ld-rise", 0.42)}><text x={378} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>take the ONE card</text></g>
      <g style={fx("ld-pop", 0.5)}><Bucket x={312} y={32} w={132} h={70} glyph="🚀" label="Rockets" n={9} tone={OPEN_GREEN} /></g>
      <g style={fx("ld-pop", 0.6)}><text x={468} y={56} textAnchor="middle" fontSize={17}>🗑️</text></g>
      <g style={fx("ld-rise", 0.68)}><Caption cx={378} y={124} text="the bad one is gone, the rest stayed" fs={10} /></g>
      <g style={fx("ld-pop", 0.76)}>
        <rect x={312} y={136} width={132} height={34} rx={17} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.6} />
        <Score cx={378} y={160} got={9} of={9} tone={OPEN_GREEN} />
      </g>
      <line x1={250} y1={16} x2={250} y2={178} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
    </D>
  );
}

/** Obvious junk vs junk that nearly belongs. */
function SubtleJunk() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}><Card x={62} y={40} s={58} glyph="🍩" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.14)}>
        <Caption cx={91} y={116} text="a donut in the rockets" fs={10.5} />
        <Caption cx={91} y={136} text="you spot it in a second" fs={10.5} />
      </g>
      <line x1={250} y1={22} x2={250} y2={158} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
      <g style={fx("ld-pop", 0.3)}><Card x={352} y={40} s={58} glyph="🛸" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.44)}>
        <Caption cx={381} y={116} text="nearly a rocket" fs={10.5} />
        <Caption cx={381} y={136} text="you scroll straight past it" fs={10.5} />
      </g>
      <g style={fx("ld-pop", 0.58)}><TagPill cx={381} y={26} label="THE RISKY ONE" color={COVER_RED} fs={9.5} /></g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={178} text="the junk that almost belongs is the junk that survives" fs={11.5} /></g>
    </D>
  );
}

/** THE SAME MACHINE, BIGGER — the module's one promise, drawn once and shown
 *  in every lesson. Hatch beside the three AIs a 2026 eight-year-old actually
 *  meets: the chatbot, the photo app that finds faces, the feed that picks the
 *  next video. Every column is the same shape (examples in, a rule it found,
 *  an answer out), so the picture accumulates instead of resetting: by lesson
 *  five the child has seen the map five times with a different row lit.
 *
 *  `variant` lights the row that lesson's idea lives in. It replaced three
 *  one-off "real world" drawings (a chatbot, a picture-maker, a scored loop)
 *  that each pointed the child at a different machine and never repeated. */
type SameMachineVariant = "rule" | "chosen" | "scored" | "held-out" | "tested-on-whom" | "poisoned" | "missing-kind" | "ghost" | "given-names" | "mapped" | "shown-limits";

const MACHINES: { glyph: string; name: string; examples: string[]; answer: string }[] = [
  { glyph: "🤖", name: "Hatch", examples: ["🚀", "🤖", "🍩"], answer: "🚀 rocket" },
  { glyph: "💬", name: "chatbot", examples: ["📝", "📝", "📝"], answer: "the next word" },
  { glyph: "📷", name: "photo app", examples: ["🙂", "👵", "🧒"], answer: "that's you" },
  { glyph: "▶️", name: "video feed", examples: ["🎬", "🎬", "🎬"], answer: "show this next" },
];

const VARIANT_LINE: Record<SameMachineVariant, string> = {
  rule: "no rule slot in any of them: shown, never told",
  chosen: "somebody chose every example, and put a name on it",
  scored: "somebody tested every one on things it had never seen",
  "held-out": "makers check each one on examples kept out of its teaching",
  "tested-on-whom": "tested on what? drawn by who?",
  poisoned: "spoil the pile, and any of them learns it",
  "missing-kind": "leave a kind out of the pile, and any of them gets that kind wrong",
  ghost: "every one of them must answer, and can sound sure while it is wrong",
  // M7 picture-to-word pass (2026-10-13): beats that said something none of
  // the variants above showed.
  "given-names": "some sorters must pick one of the names they were given",
  mapped: "teams count where each one gets confused, mistake by mistake",
  "shown-limits": "makers show what each was tested on, and where it slips",
};

function SameMachine({ variant }: { variant: SameMachineVariant }) {
  const litExamples = variant === "chosen" || variant === "tested-on-whom" || variant === "poisoned" || variant === "missing-kind";
  const litRule = variant === "rule";
  // "given-names" lights only the two picture sorters: a chatbot and a feed do
  // not pick from a fixed list of names, and the picture must not claim they do.
  const litAnswer = variant === "scored" || variant === "ghost" || variant === "held-out" || variant === "mapped" || variant === "shown-limits";
  const litGiven = (i: number) => variant === "given-names" && (i === 0 || i === 2);
  const lit = (on: boolean) => (on ? BLOCK_PURPLE : EDGE);
  return (
    <D h={224}>
      {MACHINES.map((m, i) => {
        const x = 14 + i * 120, w = 112;
        const cx = x + w / 2;
        const d = i * 0.06;
        return (
          <g key={m.name}>
            {/* the machine */}
            <g style={fx("ld-pop", d)}>
              <rect x={x} y={8} width={w} height={30} rx={10} fill={i === 0 ? BLOCK_PURPLE : "#f7f3ff"} stroke={BLOCK_PURPLE} strokeWidth={2} />
              <text x={x + 12} y={28} fontSize={15}>{m.glyph}</text>
              <text x={x + 34} y={28} fontSize={10.5} fontWeight="800" fill={i === 0 ? "#fff" : BLOCK_PURPLE}>{m.name}</text>
            </g>
            {/* examples in */}
            <g style={fx("ld-pop", 0.3 + d)}>
              <rect x={x} y={48} width={w} height={54} rx={9} fill={litExamples ? "#f7f3ff" : PAPER} stroke={lit(litExamples)} strokeWidth={litExamples ? 2.6 : 1.8} />
              {m.examples.map((g, j) => {
                const spoiled = variant === "poisoned" && j === 1;
                // L6: the pile is fine as far as it goes; one kind was never in it
                const missing = variant === "missing-kind" && j === 2;
                return (
                  <g key={j}>
                    <Card x={x + 8 + j * 33} y={54} s={26} glyph={spoiled ? "✗" : missing ? "?" : g} dim={missing} tone={spoiled || missing ? COVER_RED : variant === "chosen" ? BLOCK_PURPLE : undefined} />
                    {variant === "chosen" && (
                      <rect x={x + 11 + j * 33} y={83} width={20} height={6} rx={3} fill={BLOCK_PURPLE} />
                    )}
                  </g>
                );
              })}
              <text x={cx} y={97} textAnchor="middle" fontSize={8.5} fontWeight="800" fill={litExamples ? BLOCK_PURPLE : MUTED}>
                {variant === "tested-on-whom" ? "whose examples?" : "examples in"}
              </text>
            </g>
            <Flow d={`M ${cx} 106 L ${cx} 118`} delay={0.5 + d} tone={MUTED} />
            {/* the rule it found: never readable */}
            <g style={fx("ld-pop", 0.6 + d)}>
              <rect x={x + 18} y={120} width={w - 36} height={28} rx={8} fill={litRule ? "#f7f3ff" : "#faf8ff"} stroke={lit(litRule)} strokeWidth={litRule ? 2.6 : 1.8} />
              <text x={cx} y={139} textAnchor="middle" fontSize={11} fontWeight="800" fill={litRule ? BLOCK_PURPLE : MUTED}>?</text>
              {litRule && <line x1={x + 22} y1={146} x2={x + w - 22} y2={122} stroke={COVER_RED} strokeWidth={2.6} strokeLinecap="round" />}
            </g>
            <Flow d={`M ${cx} 152 L ${cx} 164`} delay={0.7 + d} tone={MUTED} />
            {/* answer out */}
            <g style={fx("ld-rise", 0.8 + d)}>
              <rect x={x} y={166} width={w} height={24} rx={12} fill={litAnswer || litGiven(i) ? (variant === "ghost" ? COVER_RED : variant === "given-names" ? BLOCK_PURPLE : OPEN_GREEN) : "#f4f1fb"} />
              <text x={cx} y={182} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={litAnswer || litGiven(i) ? "#fff" : INK}>
                {variant === "held-out" ? "checked on new ones" : variant === "scored" ? (i === 0 ? "tested 11 / 12" : "tested, then shipped")
                  : variant === "ghost" ? (i === 0 ? "robot, very close" : i === 1 ? "sure, and made up" : m.answer)
                  : variant === "given-names" ? (i === 0 ? "one of 3 names" : i === 2 ? "one of its names" : m.answer)
                  : variant === "mapped" ? "mistakes counted"
                  : variant === "shown-limits" ? (i === 0 ? "6 of 9, a limit" : "tests + limits")
                  : m.answer}
              </text>
            </g>
          </g>
        );
      })}
      <g style={fx("ld-rise", 1.1)}><Caption cx={250} y={214} text={VARIANT_LINE[variant]} fs={11.5} /></g>
    </D>
  );
}

/** Open it up and there is no rulebook, only the cards it was shown. */
function NoRuleInside() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><HatchBot x={38} y={62} mood="on" /></g>
      <g style={fx("ld-rise", 0.14)}><Caption cx={67} y={140} text="open it up…" fs={11} /></g>
      <Flow d="M 110 88 L 156 88" delay={0.24} tone={MUTED} />
      <g style={fx("ld-rise", 0.34)}>
        <rect x={168} y={36} width={140} height={104} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2.2} />
        <text x={238} y={62} textAnchor="middle" fontSize={11} fontWeight="700" fill={MUTED}>if … then …</text>
        <text x={238} y={84} textAnchor="middle" fontSize={11} fontWeight="700" fill={MUTED}>a rulebook</text>
        <line x1={180} y1={128} x2={296} y2={48} stroke={COVER_RED} strokeWidth={3.4} strokeLinecap="round" />
        <text x={238} y={122} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>not in there</text>
      </g>
      <g style={fx("ld-rise", 0.54)}>
        <rect x={330} y={36} width={148} height={104} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.6} />
        <text x={404} y={58} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>only the cards</text>
      </g>
      {[0, 1, 2, 3].map((i) => (
        <g key={i} style={fx("ld-pop", 0.62 + i * 0.05)}>
          <Card x={344 + (i % 2) * 60} y={i < 2 ? 68 : 100} s={28} glyph={["⭐", "💛", "💛", "⭐"][i]} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.86)}><Caption cx={250} y={176} text="nothing is written down, so you cannot read it, only test it" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 6 · the unfair machine: which KINDS, not how many ─────────────── */

type Pt = [number, number];
const ring = (cx: number, cy: number, r: number, n = 18): Pt[] =>
  Array.from({ length: n + 1 }, (_, i) => { const t = (i / n) * Math.PI * 2; return [cx + Math.cos(t) * r, cy + Math.sin(t) * r]; });
/** The SAME strokes the packs draw (lib/trainer/packs.ts ROBOT, ROBOT_ALT,
 *  ROBOT_BODY, ROCKET, ROCKET_ALT), so a kind on a slide is the kind on the
 *  bench. An emoji cannot tell a boxy robot from a round-headed one. */
const KIND_STROKES: Record<string, Pt[][]> = {
  "boxy": [[[0.5, 0.06], [0.5, 0.16]], [[0.34, 0.16], [0.66, 0.16], [0.66, 0.42], [0.34, 0.42], [0.34, 0.16]], [[0.30, 0.46], [0.70, 0.46], [0.70, 0.76], [0.30, 0.76], [0.30, 0.46]], [[0.40, 0.76], [0.40, 0.92]], [[0.60, 0.76], [0.60, 0.92]]],
  "round head": [[[0.5, 0.04], [0.5, 0.12]], ring(0.5, 0.24, 0.13), [[0.20, 0.40], [0.80, 0.40], [0.80, 0.68], [0.20, 0.68], [0.20, 0.40]], [[0.20, 0.46], [0.06, 0.58]], [[0.80, 0.46], [0.94, 0.58]], [[0.34, 0.68], [0.34, 0.90]], [[0.66, 0.68], [0.66, 0.90]]],
  "round body": [[[0.5, 0.02], [0.5, 0.10]], [[0.40, 0.10], [0.60, 0.10], [0.60, 0.26], [0.40, 0.26], [0.40, 0.10]], ring(0.5, 0.54, 0.25), [[0.40, 0.77], [0.38, 0.95]], [[0.60, 0.77], [0.62, 0.95]]],
  "fins": [[[0.5, 0.08], [0.66, 0.34], [0.66, 0.72], [0.34, 0.72], [0.34, 0.34], [0.5, 0.08]], [[0.34, 0.52], [0.18, 0.76], [0.34, 0.72]], [[0.66, 0.52], [0.82, 0.76], [0.66, 0.72]], [[0.42, 0.72], [0.46, 0.90]], [[0.58, 0.72], [0.54, 0.90]]],
  "boosters": [[[0.5, 0.10], [0.63, 0.32], [0.63, 0.74], [0.37, 0.74], [0.37, 0.32], [0.5, 0.10]], [[0.26, 0.40], [0.33, 0.40], [0.33, 0.78], [0.26, 0.78], [0.26, 0.40]], [[0.74, 0.40], [0.67, 0.40], [0.67, 0.78], [0.74, 0.78], [0.74, 0.40]], [[0.5, 0.74], [0.5, 0.90]]],
  "plain": [ring(0.5, 0.5, 0.40, 22), ring(0.5, 0.5, 0.16, 16)],
  "sprinkles": [ring(0.5, 0.5, 0.40, 22), ring(0.5, 0.5, 0.16, 16), [[0.34, 0.24], [0.40, 0.20]], [[0.60, 0.22], [0.66, 0.27]], [[0.24, 0.44], [0.22, 0.51]], [[0.72, 0.55], [0.77, 0.50]]],
};

/** A card with a real kind drawn on it, in the bench's ink. */
function KindCard({ x, y, s = 44, kind, tone, tilt = 0, dim }: { x: number; y: number; s?: number; kind: string; tone?: string; tilt?: number; dim?: boolean }) {
  const pad = s * 0.12, inner = s - pad * 2;
  return (
    <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`} opacity={dim ? 0.42 : 1}>
      <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={tone ?? EDGE} strokeWidth={tone ? 2.6 : 2} />
      {(KIND_STROKES[kind] ?? []).map((st, i) => (
        <polyline key={i} points={st.map(([px, py]) => `${x + pad + px * inner},${y + pad + py * inner}`).join(" ")}
          fill="none" stroke={CHROME_DK} strokeWidth={Math.max(1.4, s * 0.045)} strokeLinecap="round" strokeLinejoin="round" />
      ))}
    </g>
  );
}

/** The census: how many looks fair, which kinds does not. Counts are the
 *  Drop Pack's real ones (8 of each, blip-l6-drop in packs.ts). */
function Census() {
  const shelves: { glyph: string; label: string; kinds: string[] }[] = [
    { glyph: "🚀", label: "Rockets", kinds: ["fins", "boosters"] },
    { glyph: "🤖", label: "Robots", kinds: ["round head"] },
    { glyph: "🍩", label: "Donuts", kinds: ["plain", "sprinkles"] },
  ];
  return (
    <D h={222}>
      <g style={fx("ld-rise", 0)}>
        <text x={24} y={24} fontSize={11} fontWeight="800" fill={MUTED}>1 · HOW MANY?</text>
        <text x={268} y={24} fontSize={11} fontWeight="800" fill={MUTED}>2 · WHICH KINDS?</text>
      </g>
      {shelves.map((sh, i) => (
        <g key={sh.label} style={fx("ld-rise", 0.08 + i * 0.08)}>
          <text x={36} y={56 + i * 50} textAnchor="middle" fontSize={17}>{sh.glyph}</text>
          <rect x={54} y={45 + i * 50} width={150} height={14} rx={7} fill="#eee9fa" />
          <rect x={54} y={45 + i * 50} width={150} height={14} rx={7} fill={BLOCK_PURPLE} />
          <text x={222} y={57 + i * 50} textAnchor="middle" fontSize={14} fontWeight="800" fill={INK}>8</text>
        </g>
      ))}
      <g style={fx("ld-pop", 0.36)}><TagPill cx={128} y={194} label="equal: looks fair" color={OPEN_GREEN} fs={10} /></g>
      {shelves.map((sh, i) => {
        const one = sh.kinds.length === 1;
        return (
          <g key={`k${sh.label}`} style={fx("ld-pop", 0.5 + i * 0.1)}>
            <rect x={262} y={36 + i * 50} width={224} height={42} rx={10} fill={one ? "#fdf3f4" : "#faf8ff"} stroke={one ? COVER_RED : EDGE} strokeWidth={one ? 2.6 : 1.6} />
            {(one ? [sh.kinds[0], sh.kinds[0], sh.kinds[0], sh.kinds[0]] : [sh.kinds[0], sh.kinds[1], sh.kinds[0], sh.kinds[1]]).map((k, j) => (
              <KindCard key={j} x={270 + j * 38} y={40 + i * 50} s={34} kind={k} />
            ))}
            <text x={478} y={62 + i * 50} textAnchor="end" fontSize={10.5} fontWeight="800" fill={one ? COVER_RED : MUTED}>{one ? "ONE kind" : "2 kinds"}</text>
          </g>
        );
      })}
      <g style={fx("ld-pop", 0.86)}><TagPill cx={374} y={194} label="every robot is round-headed" color={COVER_RED} fs={10} /></g>
    </D>
  );
}

/** Why a boxy robot reads rocket: its closest memory is not on the robot shelf.
 *  Measured, not drawn for effect: on blip-l6-drop every crew robot's nearest
 *  memory is a BOOSTERS rocket (its side tanks are two tall boxes). */
function OneKindShelf() {
  return (
    <D h={214}>
      <g style={fx("ld-pop", 0)}><KindCard x={26} y={70} s={60} kind="boxy" tone={LOOP_ORANGE} /></g>
      <g style={fx("ld-rise", 0.1)}><Caption cx={56} y={152} text="a new robot" fs={11} /></g>
      <Flow d="M 96 100 L 180 70" delay={0.24} tone={COVER_RED} />
      <Flow d="M 96 100 L 180 150" delay={0.3} tone={MUTED} />
      <g style={fx("ld-pop", 0.36)}>
        <rect x={188} y={34} width={180} height={62} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.6} />
        <text x={200} y={52} fontSize={10.5} fontWeight="800" fill={COVER_RED}>🚀 closest memory</text>
        <KindCard x={314} y={41} s={48} kind="boosters" tone={COVER_RED} />
        <text x={200} y={74} fontSize={10.5} fontWeight="700" fill={COVER_RED}>a rocket</text>
      </g>
      <g style={fx("ld-pop", 0.44)}>
        <rect x={188} y={116} width={180} height={62} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={1.8} />
        <text x={200} y={134} fontSize={10.5} fontWeight="800" fill={MUTED}>🤖 robot shelf</text>
        {[0, 1, 2].map((j) => <KindCard key={j} x={228 + j * 44} y={138} s={34} kind="round head" dim />)}
      </g>
      <g style={fx("ld-pop", 0.62)}>
        <HatchBot x={392} y={70} s={0.9} mood="on" />
        <text x={418} y={146} textAnchor="middle" fontSize={13} fontWeight="800" fill={COVER_RED}>“rocket”</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={202} text="no memory on the robot shelf looks like this one" fs={11.5} /></g>
    </D>
  );
}

/** The debug read: every miss on the tray is the same kind of card. */
function TraceTheKind() {
  const tray: { kind: string; ok: boolean }[] = [
    // blip-l6-body-tray in its real order, with the real marks from blip-l6-looks-fine
    { kind: "round body", ok: false }, { kind: "round body", ok: false }, { kind: "round body", ok: false },
    { kind: "round body", ok: false }, { kind: "boosters", ok: true }, { kind: "sprinkles", ok: true },
  ];
  return (
    <D h={206}>
      {tray.map((c, i) => (
        <g key={i} style={fx("ld-pop", i * 0.07)}>
          <KindCard x={16 + i * 58} y={34} s={48} kind={c.kind} tone={c.ok ? OPEN_GREEN : COVER_RED} />
          <Tick x={40 + i * 58} y={100} ok={c.ok} />
        </g>
      ))}
      <Flow d="M 362 58 L 394 58" delay={0.5} tone={COVER_RED} />
      <g style={fx("ld-pop", 0.58)}>
        <rect x={398} y={24} width={94} height={88} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.4} />
        <KindCard x={421} y={32} s={48} kind="round body" />
        <text x={445} y={100} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>nobody drew it</text>
      </g>
      <g style={fx("ld-rise", 0.74)}><Caption cx={250} y={148} text="every ✗ is the same kind of robot" fs={12} /></g>
      <g style={fx("ld-pop", 0.86)}><TagPill cx={250} y={176} label="follow the misses to the missing kind" color={BLOCK_PURPLE} fs={10} /></g>
    </D>
  );
}

/* ─── lesson 7 · ghosts: sure, and wrong ──────────────────────────────────── */

/** The same strokes as packs.ts JUNK_SHAPES.mailbox: a box on a box on a post. */
const MAILBOX_STROKES: Pt[][] = [[[0.5, 0.04], [0.5, 0.14], [0.62, 0.10], [0.5, 0.14]], [[0.34, 0.16], [0.66, 0.16], [0.66, 0.42], [0.34, 0.42], [0.34, 0.16]], [[0.30, 0.46], [0.70, 0.46], [0.70, 0.76], [0.30, 0.76], [0.30, 0.46]], [[0.5, 0.76], [0.5, 0.94]]];
KIND_STROKES["mailbox"] = MAILBOX_STROKES;
KIND_STROKES["house"] = [[[0.2, 0.45], [0.5, 0.12], [0.8, 0.45]], [[0.26, 0.45], [0.74, 0.45], [0.74, 0.88], [0.26, 0.88], [0.26, 0.45]], [[0.44, 0.88], [0.44, 0.66], [0.56, 0.66], [0.56, 0.88]]];
KIND_STROKES["ball"] = [ring(0.5, 0.5, 0.34, 20), [[0.2, 0.4], [0.8, 0.4]], [[0.2, 0.62], [0.8, 0.62]]];
KIND_STROKES["fridge"] = [[[0.30, 0.10], [0.70, 0.10], [0.70, 0.84], [0.30, 0.84], [0.30, 0.10]], [[0.30, 0.40], [0.70, 0.40]], [[0.62, 0.20], [0.62, 0.32]], [[0.62, 0.50], [0.62, 0.64]]];

/** Three bins, and a card that belongs in none of them still lands in one. */
function MustAnswer() {
  return (
    <D h={210}>
      <g style={fx("ld-drop", 0)}><KindCard x={226} y={10} s={50} kind="mailbox" tone={LOOP_ORANGE} /></g>
      <Flow d="M 251 66 L 251 92" delay={0.2} tone={MUTED} />
      <g style={fx("ld-pop", 0.3)}><Bucket x={56} y={100} w={112} glyph="🚀" label="Rockets" /></g>
      <g style={fx("ld-pop", 0.36)}><Bucket x={195} y={100} w={112} glyph="🤖" label="Robots" warn /></g>
      <g style={fx("ld-pop", 0.42)}><Bucket x={334} y={100} w={112} glyph="🍩" label="Donuts" /></g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={186} text="no bin for mailboxes, so it goes in one of these three" fs={11.5} /></g>
    </D>
  );
}

/** A ghost: the bar reads very close, and the answer is wrong. */
function Ghost() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}><KindCard x={24} y={46} s={72} kind="mailbox" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.1)}><Caption cx={60} y={140} text="a mailbox" fs={11} /></g>
      <Flow d="M 108 82 L 150 82" delay={0.2} tone={MUTED} />
      <g style={fx("ld-rise", 0.3)}>
        <Bar x={186} y={46} w={170} p={0.2} glyph="🚀" faint />
        <Bar x={186} y={74} w={170} p={0.95} glyph="🤖" tone={BLOCK_PURPLE} />
        <Bar x={186} y={102} w={170} p={0.25} glyph="🍩" faint />
        <text x={364} y={86} fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>very close</text>
      </g>
      <g style={fx("ld-pop", 0.56)}><Tick x={450} y={82} ok={false} /></g>
      <g style={fx("ld-pop", 0.66)}><TagPill cx={250} y={156} label="👻 GHOST: sure, and wrong" color={COVER_RED} fs={10.5} /></g>
      <g style={fx("ld-rise", 0.78)}><Caption cx={250} y={192} text="the bar says how close, never how right" fs={11.5} /></g>
    </D>
  );
}

/** Something Else: a fourth bin, and it catches only the kinds it was shown. */
function SomethingElse() {
  return (
    <D h={214}>
      <g style={fx("ld-pop", 0)}><Bucket x={14} y={96} w={100} glyph="🚀" label="Rockets" /></g>
      <g style={fx("ld-pop", 0.06)}><Bucket x={128} y={96} w={100} glyph="🤖" label="Robots" /></g>
      <g style={fx("ld-pop", 0.12)}><Bucket x={242} y={96} w={100} glyph="🍩" label="Donuts" /></g>
      <g style={fx("ld-pop", 0.2)}><Bucket x={360} y={96} w={126} glyph="🧺" label="Something Else" tone={OPEN_GREEN} /></g>
      {["house", "ball", "fridge"].map((k, i) => (
        <g key={k} style={fx("ld-drop", 0.3 + i * 0.08)}><KindCard x={366 + i * 40} y={40} s={34} kind={k} tone={OPEN_GREEN} /></g>
      ))}
      <g style={fx("ld-drop", 0.6)}><KindCard x={158} y={34} s={42} kind="mailbox" tone={COVER_RED} /></g>
      <g style={fx("ld-rise", 0.7)}>
        <Caption cx={423} y={180} text="the kinds you showed it" fs={10.5} />
        <Caption cx={178} y={180} text="a mailbox still looks like a robot" fs={10.5} />
      </g>
      <g style={fx("ld-rise", 0.84)}><Caption cx={250} y={204} text="Something Else only catches what it has seen" fs={11.5} /></g>
    </D>
  );
}

/* ─── lesson 8 · the ghost map: every mistake on one grid ────────────────── */

/** A small confusion grid. `cells[r][c]` counts; the diagonal is right. */
function MiniGrid({ x, y, cells, labels, size = 34, hot, warn }: { x: number; y: number; cells: number[][]; labels: string[]; size?: number; hot?: [number, number]; warn?: boolean }) {
  const peak = Math.max(1, ...cells.flatMap((row, r) => row.filter((_, c) => c !== r)));
  return (
    <g>
      {labels.map((l, c) => <text key={`h${c}`} x={x + 30 + c * (size + 4) + size / 2} y={y - 6} textAnchor="middle" fontSize={13}>{l}</text>)}
      {cells.map((row, r) => (
        <g key={r}>
          <text x={x + 12} y={y + r * (size + 4) + size / 2 + 5} textAnchor="middle" fontSize={13}>{labels[r]}</text>
          {row.map((n, c) => {
            const diag = r === c;
            const isHot = !!hot && hot[0] === r && hot[1] === c;
            const fill = diag ? (warn ? "#e3f5e8" : `rgba(28,124,60,${0.15 + 0.1 * n})`) : n ? `rgba(192,38,38,${0.15 + 0.55 * (n / peak)})` : "#faf8ff";
            return (
              <g key={c}>
                <rect x={x + 30 + c * (size + 4)} y={y + r * (size + 4)} width={size} height={size} rx={6} fill={fill} stroke={isHot ? COVER_RED : "#ece7f8"} strokeWidth={isHot ? 3 : 1} />
                <text x={x + 30 + c * (size + 4) + size / 2} y={y + r * (size + 4) + size / 2 + 5} textAnchor="middle" fontSize={13} fontWeight="800" fill={diag ? "#14532d" : n ? "#7f1d1d" : "#c5bfd8"}>{n || "·"}</text>
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

/** How to read the grid: the green line is right, the biggest red is the worst pair. */
function GridRead() {
  return (
    <D h={214}>
      <g style={fx("ld-rise", 0)}><MiniGrid x={40} y={40} labels={["🚀", "🤖", "🍩"]} cells={[[6, 0, 0], [3, 3, 0], [0, 0, 6]]} hot={[1, 0]} /></g>
      <g style={fx("ld-rise", 0.3)}>
        <text x={260} y={56} fontSize={11.5} fontWeight="800" fill={OPEN_GREEN}>green line: right answers</text>
        <text x={260} y={94} fontSize={11.5} fontWeight="800" fill={COVER_RED}>biggest red: the worst pair</text>
        <text x={260} y={112} fontSize={10.5} fontWeight="700" fill={MUTED}>robots read as rockets, 3 times</text>
        <text x={260} y={146} fontSize={11.5} fontWeight="800" fill={MUTED}>a dot: a mistake it never made</text>
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={200} text="rows: what it really is · columns: what Hatch said" fs={11} /></g>
    </D>
  );
}

/** Too good to be true: a perfect grid from a tray of its own cards. */
function TooGood() {
  return (
    <D h={222}>
      <g style={fx("ld-rise", 0)}>
        <text x={126} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>tested on cards it already knew</text>
        <MiniGrid x={44} y={40} labels={["🚀", "🤖", "🍩"]} cells={[[8, 0, 0], [0, 8, 0], [0, 0, 8]]} size={30} warn />
      </g>
      <g style={fx("ld-pop", 0.3)}><TagPill cx={126} y={180} label="perfect: suspicious" color={COVER_RED} fs={10} /></g>
      <g style={fx("ld-rise", 0.4)}>
        <text x={372} y={22} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>tested on new cards</text>
        <MiniGrid x={290} y={40} labels={["🚀", "🤖", "🍩"]} cells={[[6, 0, 0], [3, 3, 0], [0, 0, 5]]} size={30} />
      </g>
      <g style={fx("ld-pop", 0.6)}><TagPill cx={372} y={180} label="mistakes: honest" color={OPEN_GREEN} fs={10} /></g>
      <g style={fx("ld-rise", 0.75)}><Caption cx={250} y={210} text="a perfect score usually means the test used training cards" fs={11} /></g>
    </D>
  );
}

/** A fix can move a mistake: the worst cell drops, another cell grows. The
 *  numbers are blip-l8-grid's measured ones (eval-trainer L8). */
function FixMoves() {
  return (
    <D h={200}>
      <g style={fx("ld-rise", 0)}>
        <rect x={40} y={44} width={190} height={74} rx={12} fill="#f2fbf4" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={135} y={70} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>🤖 read as 🚀</text>
        <text x={135} y={100} textAnchor="middle" fontSize={20} fontWeight="900" fill={OPEN_GREEN}>3 → 0</text>
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <rect x={270} y={44} width={190} height={74} rx={12} fill="#fdf3f4" stroke={COVER_RED} strokeWidth={2.2} />
        <text x={365} y={70} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>🧺 read as 🤖</text>
        <text x={365} y={100} textAnchor="middle" fontSize={20} fontWeight="900" fill={COVER_RED}>1 → 3</text>
      </g>
      <g style={fx("ld-pop", 0.5)}><TagPill cx={250} y={148} label="four more robots" color={BLOCK_PURPLE} fs={10.5} /></g>
      <g style={fx("ld-rise", 0.65)}><Caption cx={250} y={186} text="a fix can move a mistake somewhere else, so grid it again" fs={11.5} /></g>
    </D>
  );
}

/* ─── registry ───────────────────────────────────────────────────────────── */

/* Typed WITH projectId, like BLIP_SCENES (blipScenes.tsx:1020): the renderer
   passes it (ConceptBeats.tsx:2020), and a shared picture needs to know which
   lesson's world it is being drawn in. A diagram that ignores it is unchanged. */
export const BLIP_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  // lesson 1 — shown, not told
  "blip-training": Training,
  "blip-one-vs-many": OneVsMany,
  "blip-no-words": NoWords,
  "blip-bar-meaning": BarMeaning,
  "blip-before-after": BeforeAfter,
  "blip-believes-junk": BelievesJunk,
  "blip-belt": Belt,
  "blip-rules-vs-examples": RulesVsExamples,
  "blip-trainer-job": TrainerJob,
  // lesson 2 — the dataset
  "blip-dataset": Dataset,
  "blip-draw-and-name": DrawAndName,
  "blip-empty-bucket": EmptyBucket,
  "blip-tricky-ones": TrickyOnes,
  "blip-mislabel": Mislabel,
  // lesson 3 — train, test, read, fix
  "blip-loop": Loop,
  "blip-new-cards": NewCards,
  "blip-accuracy": Accuracy,
  "blip-which-failing": WhichFailing,
  // lesson 4 — other people's eyes
  "blip-own-vs-crew": OwnVsCrew,
  "blip-memorizer": Memorizer,
  "blip-variety": Variety,
  "blip-nearest": Nearest,
  "blip-closeness": Closeness,
  "blip-ten-copies": TenCopies,
  // lesson 5 — junk in, junk out
  "blip-junk-in": JunkIn,
  "blip-trace-back": TraceBack,
  "blip-repair": Repair,
  "blip-no-warning": NoWarning,
  "blip-ruined-ink": RuinedInk,
  "blip-aim-not-sweep": AimNotSweep,
  "blip-subtle-junk": SubtleJunk,
  // shared across lessons — the module's promise, one picture, five lightings
  "blip-same-machine": () => <SameMachine variant="rule" />,
  "blip-same-machine-chosen": () => <SameMachine variant="chosen" />,
  "blip-same-machine-scored": () => <SameMachine variant="scored" />,
  "blip-same-machine-held-out": () => <SameMachine variant="held-out" />,
  "blip-same-machine-tested-on-whom": () => <SameMachine variant="tested-on-whom" />,
  "blip-same-machine-poisoned": () => <SameMachine variant="poisoned" />,
  "blip-same-machine-missing-kind": () => <SameMachine variant="missing-kind" />,
  "blip-same-machine-ghost": () => <SameMachine variant="ghost" />,
  "blip-same-machine-given-names": () => <SameMachine variant="given-names" />,
  "blip-same-machine-mapped": () => <SameMachine variant="mapped" />,
  "blip-same-machine-shown-limits": () => <SameMachine variant="shown-limits" />,
  "blip-no-rule-inside": NoRuleInside,
  // lesson 6 — which kinds, not how many
  "blip-census": Census,
  "blip-one-kind-shelf": OneKindShelf,
  "blip-trace-the-kind": TraceTheKind,
  // lesson 7 — sure, and wrong
  "blip-must-answer": MustAnswer,
  "blip-ghost": Ghost,
  "blip-something-else": SomethingElse,
  // lesson 8 — every mistake on one grid
  "blip-grid": GridRead,
  "blip-too-good": TooGood,
  "blip-fix-moves": FixMoves,
};
