/* ── Module 7 L1-L3 rebuild ("My Hatch"): the teaching pictures ─────────────
 *
 * Coded SVG in the BlipDiagrams kit (cards, buckets, the bot), so a child who
 * has read Lesson 5's pictures reads these. Two rules from the rebuild:
 *   - rocket / robot / donut only (the old L1 diagrams are stars and hearts,
 *     and one of them says Hatch "works out its own RULE", which is exactly
 *     the claim the closest-example engine contradicts);
 *   - the recap pictures that talk about the child's work READ the child's
 *     saved ledger (hatch-my-evidence, hatch-parent-line). They never draw an
 *     invented collection or score; with nothing saved they say so.
 */
import { useMemo, type ComponentType } from "react";
import { fx, Caption, TagPill, INK, OPEN_GREEN, COVER_RED, BLOCK_PURPLE, LOOP_ORANGE } from "./LessonDiagrams";
import { Card, Bucket, HatchBot, Flow, Tick, D, Score, EDGE, MUTED, PAPER } from "./BlipDiagrams";
import { useStore } from "@/store";
import { hatchRows } from "@/lib/hatch/resolve";
import { resolveHatchWorld, modelNumber, type HatchWorld } from "@/lib/hatch/fold";
import { evidenceFor, wrapLines as wrapWith } from "@/lib/hatch/recap";
import { HATCH_CLASS_ORDER } from "@/lib/hatch/types";
import { unpackPixels } from "@/lib/trainer/pack64";

const GLYPH: Record<string, string> = { rocket: "🚀", robot: "🤖", donut: "🍩", else: "🧺" };
const NAME: Record<string, string> = { rocket: "Rocket", robot: "Robot", donut: "Donut", else: "Something Else" };

/** A name card under a drawing: what makes it a TEACHING example. */
function NameTag({ cx, y, text, tone = BLOCK_PURPLE, strike }: { cx: number; y: number; text: string; tone?: string; strike?: boolean }) {
  const w = text.length * 7.2 + 18;
  return (
    <g>
      <rect x={cx - w / 2} y={y} width={w} height={20} rx={6} fill={PAPER} stroke={tone} strokeWidth={2} />
      <text x={cx} y={y + 14} textAnchor="middle" fontSize={11} fontWeight="800" fill={tone}>{text}</text>
      {strike && <line x1={cx - w / 2 + 3} y1={y + 17} x2={cx + w / 2 - 3} y2={y + 3} stroke={COVER_RED} strokeWidth={2.4} />}
    </g>
  );
}

/** Two robot BODY FORMS drawn as shapes, because an emoji has only one. */
function RobotShape({ x, y, kind, s = 1, tone = INK }: { x: number; y: number; kind: "boxy" | "round"; s?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={tone} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <line x1={22} y1={0} x2={22} y2={6} />
      {kind === "boxy" ? <rect x={12} y={6} width={20} height={14} rx={2} /> : <circle cx={22} cy={13} r={8} />}
      {kind === "boxy" ? <rect x={10} y={22} width={24} height={18} rx={2} /> : <rect x={3} y={22} width={38} height={16} rx={6} />}
      {kind === "round" && <><line x1={3} y1={26} x2={-4} y2={33} /><line x1={41} y1={26} x2={48} y2={33} /></>}
      <line x1={16} y1={40} x2={16} y2={50} /><line x1={28} y1={40} x2={28} y2={50} />
    </g>
  );
}

/* ─── L1 ──────────────────────────────────────────────────────────────────── */

/** A drawing + its name = one teaching example. */
function ExampleName() {
  return (
    <D h={190}>
      {[{ g: "🚀", n: "Rocket", x: 70 }, { g: "🤖", n: "Robot", x: 300 }].map((e, i) => (
        <g key={e.n} style={fx("ld-pop", i * 0.2)}>
          <Card x={e.x} y={30} s={64} glyph={e.g} />
          <text x={e.x + 82} y={70} fontSize={22} fontWeight="800" fill={MUTED}>+</text>
          <NameTag cx={e.x + 128} y={52} text={e.n} />
          <rect x={e.x - 8} y={20} width={180} height={88} rx={14} fill="none" stroke={BLOCK_PURPLE} strokeWidth={2} strokeDasharray="5 5" />
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}>
        <Caption cx={250} y={140} text="a drawing and its name make one teaching example" fs={12} />
        <TagPill cx={250} y={152} label="TEACHING EXAMPLE" color={BLOCK_PURPLE} fs={10.5} />
      </g>
    </D>
  );
}

/** Hatch compares a new drawing with its stored examples; the closest one
 *  lends its name. (k = 1 on the engine.) */
function Nearest() {
  const stored = [{ g: "🚀", n: "Rocket", y: 18, close: true }, { g: "🚀", n: "Rocket", y: 70 }, { g: "🤖", n: "Robot", y: 122 }];
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <text x={60} y={14} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>NEW DRAWING</text>
        <Card x={28} y={66} s={64} glyph="🚀" tilt={-12} />
      </g>
      {stored.map((s, i) => (
        <g key={i} style={fx("ld-rise", 0.15 + i * 0.1)}>
          <Flow d={`M 100 98 L 238 ${s.y + 24}`} tone={s.close ? OPEN_GREEN : EDGE} delay={0.2 + i * 0.1} />
          <Card x={244} y={s.y} s={46} glyph={s.g} tone={s.close ? OPEN_GREEN : undefined} />
          <NameTag cx={330} y={s.y + 13} text={s.n} tone={s.close ? OPEN_GREEN : MUTED} />
          {s.close && <text x={382} y={s.y + 27} fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>closest</text>}
        </g>
      ))}
      <g style={fx("ld-pop", 0.6)}>
        <text x={250} y={10} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>STORED EXAMPLES</text>
        <TagPill cx={440} y={88} label="Rocket" color={OPEN_GREEN} />
        <text x={440} y={126} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={MUTED}>its answer</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={196} text="it compares, then borrows the name of the closest example" fs={11.5} /></g>
    </D>
  );
}

/** One result is one result: a match and a miss side by side. */
function OneResult() {
  return (
    <D h={196}>
      <line x1={250} y1={10} x2={250} y2={150} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
      {[{ x: 40, said: "Rocket", ok: true, tilt: -4 }, { x: 290, said: "Robot", ok: false, tilt: 14 }].map((r, i) => (
        <g key={i} style={fx("ld-pop", i * 0.25)}>
          <Card x={r.x} y={34} s={60} glyph="🚀" tilt={r.tilt} />
          <Flow d={`M ${r.x + 70} 64 L ${r.x + 100} 64`} delay={0.2 + i * 0.25} />
          <TagPill cx={r.x + 140} y={54} label={r.said} color={r.ok ? OPEN_GREEN : COVER_RED} />
          <Tick x={r.x + 140} y={106} ok={r.ok} />
          <text x={r.x + 80} y={140} textAnchor="middle" fontSize={11} fontWeight="800" fill={r.ok ? OPEN_GREEN : COVER_RED}>{r.ok ? "matched, this time" : "not matched"}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={180} text="one result tells you about that drawing, in that run" fs={12} /></g>
    </D>
  );
}

/** One matched card, and the cards nobody has tried yet. */
function OneRun() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}>
        <Card x={40} y={34} s={60} glyph="🚀" />
        <Tick x={70} y={116} ok />
        <text x={70} y={146} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>this one matched</text>
      </g>
      {[0, 1, 2].map((i) => (
        <g key={i} style={fx("ld-pop", 0.2 + i * 0.1)}>
          <rect x={200 + i * 90} y={34} width={60} height={60} rx={8} fill="#f4f1fb" stroke={EDGE} strokeWidth={2} strokeDasharray="5 4" />
          <text x={230 + i * 90} y={72} textAnchor="middle" fontSize={22} fontWeight="800" fill={MUTED}>?</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.6)}>
        <text x={320} y={126} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>drawings not tried yet</text>
        <Caption cx={250} y={176} text="one result is one result, not a promise about the rest" fs={12} />
      </g>
    </D>
  );
}

/** Testing asks; it does not add. Adding and teaching are separate. */
function TestNotTeach() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <text x={62} y={22} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>TEST PAD</text>
        <Card x={34} y={32} s={56} glyph="🤖" />
      </g>
      <Flow d="M 98 60 L 158 60" delay={0.2} />
      <g style={fx("ld-pop", 0.3)}><HatchBot x={164} y={34} mood="on" /></g>
      <Flow d="M 230 60 L 278 60" delay={0.4} />
      <g style={fx("ld-pop", 0.5)}><TagPill cx={322} y={50} label="an answer" color={BLOCK_PURPLE} /></g>
      <g style={fx("ld-rise", 0.6)}>
        <rect x={384} y={18} width={104} height={96} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={436} y={36} textAnchor="middle" fontSize={10} fontWeight="800" fill={BLOCK_PURPLE}>TEACHING</text>
        <Card x={396} y={46} s={34} glyph="🚀" /><Card x={440} y={46} s={34} glyph="🤖" />
        <path d="M 62 92 Q 200 170 420 118" fill="none" stroke={COVER_RED} strokeWidth={2.4} strokeDasharray="5 5" />
        <text x={230} y={152} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>✗ testing does not add it</text>
      </g>
      <g style={fx("ld-rise", 0.85)}><Caption cx={250} y={192} text="to teach: add an example, then press Teach" fs={12} /></g>
    </D>
  );
}

/** Unplugged L1: paper drawings and two name cards. */
function PaperSortL1() {
  return (
    <D h={196}>
      {["🚀", "🤖", "🚀", "🤖"].map((g, i) => (
        <g key={i} style={fx("ld-pop", i * 0.08)}><Card x={40 + i * 64} y={36} s={52} glyph={g} tilt={[-8, 6, 4, -5][i]} /></g>
      ))}
      <g style={fx("ld-rise", 0.4)}>
        <NameTag cx={360} y={40} text="Rocket" />
        <NameTag cx={440} y={40} text="Robot" />
        <text x={400} y={86} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>2 name cards</text>
      </g>
      <g style={fx("ld-rise", 0.6)}>
        <Caption cx={150} y={126} text="4 paper drawings" fs={11} />
        <Caption cx={250} y={160} text="sort them, then say what you looked at" fs={12} />
      </g>
    </D>
  );
}

/* ─── L2 ──────────────────────────────────────────────────────────────────── */

/** A dataset: the collection of teaching examples and their names. */
function Collection() {
  return (
    <D h={190}>
      {(["rocket", "robot", "donut"] as const).map((k, i) => (
        <g key={k} style={fx("ld-pop", i * 0.15)}>
          <Bucket x={40 + i * 150} y={40} w={120} h={70} glyph={GLYPH[k]} label={NAME[k]} n={2} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.6)}>
        <Caption cx={250} y={140} text="every example has a drawing and a name" fs={12} />
        <TagPill cx={250} y={152} label="DATASET" color={BLOCK_PURPLE} />
      </g>
    </D>
  );
}

/** Different drawings, one name. */
function SameNameVaried() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}><RobotShape x={70} y={30} kind="boxy" s={1.3} /></g>
      <g style={fx("ld-pop", 0.15)}><RobotShape x={210} y={34} kind="round" s={1.3} /></g>
      <g style={fx("ld-pop", 0.3)}><RobotShape x={360} y={26} kind="boxy" s={1.05} tone={BLOCK_PURPLE} /></g>
      <g style={fx("ld-rise", 0.45)}>
        {[100, 240, 385].map((cx) => <NameTag key={cx} cx={cx} y={110} text="Robot" />)}
        <Caption cx={250} y={160} text="different drawings can share one name" fs={12} />
      </g>
    </D>
  );
}

/** A mixed pile: useful, wrong name, unclear. */
function MixedPile() {
  const rows = [
    { g: "🍩", name: "Donut", act: "include", tone: OPEN_GREEN },
    { g: "🤖", name: "Rocket", act: "fix the name", tone: LOOP_ORANGE, strike: true },
    { g: "〰️", name: "?", act: "leave out", tone: COVER_RED },
  ];
  return (
    <D h={200}>
      {rows.map((r, i) => (
        <g key={i} style={fx("ld-pop", i * 0.2)}>
          <Card x={40 + i * 160} y={24} s={58} glyph={r.g} />
          <NameTag cx={69 + i * 160} y={92} text={r.name} tone={r.strike ? COVER_RED : MUTED} strike={r.strike} />
          <TagPill cx={69 + i * 160} y={126} label={r.act} color={r.tone} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={186} text="you decide what goes in, and with which name" fs={12} /></g>
    </D>
  );
}

/** Unplugged L2: nine cards, three piles. */
function PaperSortL2() {
  const cards = ["🚀", "🚀", "🤖", "🤖", "🍩", "🍩", "🚀", "〰️", "🧦"];
  return (
    <D h={200}>
      {cards.map((g, i) => (
        <g key={i} style={fx("ld-pop", i * 0.05)}><Card x={22 + (i % 3) * 46} y={14 + Math.floor(i / 3) * 46} s={40} glyph={g} tilt={(i % 2 ? 5 : -4)} /></g>
      ))}
      <Flow d="M 168 80 L 210 80" delay={0.5} />
      {["include", "fix the name", "leave out"].map((p, i) => (
        <g key={p} style={fx("ld-rise", 0.55 + i * 0.1)}>
          <rect x={220 + i * 92} y={40} width={84} height={80} rx={10} fill="#faf8ff" stroke={[OPEN_GREEN, LOOP_ORANGE, COVER_RED][i]} strokeWidth={2.2} />
          <text x={262 + i * 92} y={136} textAnchor="middle" fontSize={11} fontWeight="800" fill={[OPEN_GREEN, LOOP_ORANGE, COVER_RED][i]}>{p}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={182} text="nine paper cards, three piles" fs={12} /></g>
    </D>
  );
}

/** Two identical copies vs two different forms. */
function CopiesVsForms() {
  return (
    <D h={200}>
      <line x1={250} y1={10} x2={250} y2={150} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
      <g style={fx("ld-pop", 0)}>
        <RobotShape x={50} y={30} kind="boxy" s={1.2} /><RobotShape x={140} y={30} kind="boxy" s={1.2} />
        <text x={120} y={120} textAnchor="middle" fontSize={12} fontWeight="800" fill={COVER_RED}>2 copies = 1 form</text>
      </g>
      <g style={fx("ld-pop", 0.25)}>
        <RobotShape x={300} y={30} kind="boxy" s={1.2} /><RobotShape x={392} y={30} kind="round" s={1.2} />
        <text x={380} y={120} textAnchor="middle" fontSize={12} fontWeight="800" fill={OPEN_GREEN}>2 different forms</text>
      </g>
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={176} text="a copy adds a card, not a new kind of robot" fs={12} /></g>
    </D>
  );
}

/** A reason worth saying: a body shape the examples were missing. */
function DifferentBody() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={14} width={250} height={104} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={145} y={32} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>THE ROBOT EXAMPLES SO FAR</text>
        <RobotShape x={50} y={44} kind="boxy" /><RobotShape x={120} y={44} kind="boxy" /><RobotShape x={190} y={44} kind="boxy" />
      </g>
      <Flow d="M 280 66 L 320 66" delay={0.3} tone={OPEN_GREEN} />
      <g style={fx("ld-pop", 0.4)}>
        <RobotShape x={352} y={34} kind="round" s={1.3} tone={OPEN_GREEN} />
        <text x={390} y={118} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>a missing body shape</text>
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={170} text="reason: it shows a form the examples did not have" fs={12} /></g>
    </D>
  );
}

/* ─── L3 ──────────────────────────────────────────────────────────────────── */

/** Teaching cards vs a sealed tray of reserved test cards. */
function TeachVsTest() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={20} width={200} height={110} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={120} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>TEACHING COLLECTION</text>
        {["🚀", "🤖", "🍩", "🚀", "🤖", "🍩"].map((g, i) => <Card key={i} x={34 + (i % 3) * 60} y={50 + Math.floor(i / 3) * 38} s={34} glyph={g} />)}
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={280} y={20} width={200} height={110} rx={12} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <text x={380} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>SEALED TEST TRAY</text>
        {["🚀", "🤖", "🍩", "🚀", "🤖", "🍩"].map((g, i) => <Card key={i} x={294 + (i % 3) * 60} y={50 + Math.floor(i / 3) * 38} s={34} glyph={g} tilt={i % 2 ? 6 : -6} />)}
        <line x1={280} y1={75} x2={480} y2={75} stroke={LOOP_ORANGE} strokeWidth={4} opacity={0.5} />
      </g>
      <g style={fx("ld-rise", 0.6)}>
        <Caption cx={120} y={152} text="taught to Hatch" fs={11.5} />
        <Caption cx={380} y={152} text="never taught: kept for the test" fs={11.5} />
        <Caption cx={250} y={188} text="six reserved drawings, two of each, stay out of teaching" fs={12} />
      </g>
    </D>
  );
}

/** A count out of the total, not a sureness score. */
function CountOf() {
  const ok = [true, true, false, true, false, true];
  return (
    <D h={196}>
      {ok.map((o, i) => (
        <g key={i} style={fx("ld-pop", i * 0.07)}>
          <Card x={30 + i * 56} y={30} s={44} glyph={["🚀", "🚀", "🤖", "🤖", "🍩", "🍩"][i]} />
          <Tick x={52 + i * 56} y={94} ok={o} />
        </g>
      ))}
      <g style={fx("ld-pop", 0.6)}><Score cx={420} y={74} got={4} of={6} big /></g>
      <g style={fx("ld-rise", 0.7)}>
        <text x={420} y={98} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>matched / tested</text>
        <Caption cx={250} y={160} text="4 out of 6 counts drawings. It is not how sure Hatch felt." fs={12} />
      </g>
    </D>
  );
}

/** A three-card result row with one mismatch. */
function ResultRow() {
  const rows = [{ g: "🚀", is: "Rocket", said: "Rocket" }, { g: "🤖", is: "Robot", said: "Rocket" }, { g: "🍩", is: "Donut", said: "Donut" }];
  return (
    <D h={206}>
      <g style={fx("ld-rise", 0)}>
        {["drawing", "it is", "Hatch said", ""].map((h, i) => <text key={h || i} x={[60, 170, 300, 420][i]} y={22} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{h}</text>)}
      </g>
      {rows.map((r, i) => (
        <g key={i} style={fx("ld-pop", 0.15 + i * 0.15)}>
          <Card x={40} y={32 + i * 48} s={40} glyph={r.g} />
          <text x={170} y={57 + i * 48} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{r.is}</text>
          <text x={300} y={57 + i * 48} textAnchor="middle" fontSize={12} fontWeight="800" fill={r.is === r.said ? OPEN_GREEN : COVER_RED}>{r.said}</text>
          <Tick x={420} y={52 + i * 48} ok={r.is === r.said} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={196} text="every row counts: 2 out of 3 matched" fs={12} /></g>
    </D>
  );
}

/** Unplugged L3: six cards, three taught, three in the envelope. */
function Envelope() {
  return (
    <D h={196}>
      {["🚀", "🤖", "🍩"].map((g, i) => <g key={i} style={fx("ld-pop", i * 0.1)}><Card x={40 + i * 60} y={40} s={48} glyph={g} /></g>)}
      <g style={fx("ld-rise", 0.3)}><Caption cx={130} y={116} text="3 to teach" fs={11.5} /></g>
      <g style={fx("ld-pop", 0.45)}>
        <path d="M 300 40 L 470 40 L 470 120 L 300 120 Z" fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <path d="M 300 40 L 385 88 L 470 40" fill="none" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <text x={385} y={112} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>3 kept inside</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={164} text="choose, then seal the envelope before anyone looks" fs={12} /></g>
    </D>
  );
}

/** A repair tray becomes familiar; fresh cards check beyond it. */
function FamiliarVsFresh() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={20} width={220} height={100} rx={12} fill="#fef3c7" stroke={LOOP_ORANGE} strokeWidth={2.2} />
        <text x={130} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>THE 6 YOU TESTED, THEN FIXED FOR</text>
        {["🚀", "🚀", "🤖", "🤖", "🍩", "🍩"].map((g, i) => <Card key={i} x={34 + (i % 6) * 34} y={56} s={30} glyph={g} />)}
        <text x={130} y={110} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>familiar: a repair check</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={280} y={20} width={200} height={100} rx={12} fill="#e8f7ec" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={380} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>3 NEW, KEPT APART</text>
        {["🚀", "🤖", "🍩"].map((g, i) => <Card key={i} x={316 + i * 44} y={52} s={36} glyph={g} tilt={i % 2 ? 7 : -7} />)}
        <text x={380} y={110} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>fresh: a new check</text>
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={160} text="once results guide a change, those drawings are familiar" fs={12} /></g>
    </D>
  );
}

/** Three capabilities: explain, make and check, support a claim. */
function Capabilities() {
  const cols = [
    { icon: "💬", t: "explain it" },
    { icon: "🃏", t: "make and check it" },
    { icon: "📋", t: "back a claim with a record" },
  ];
  return (
    <D h={180}>
      {cols.map((c, i) => (
        <g key={i} style={fx("ld-pop", i * 0.18)}>
          <circle cx={90 + i * 160} cy={66} r={40} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
          <text x={90 + i * 160} y={78} textAnchor="middle" fontSize={32}>{c.icon}</text>
          <text x={90 + i * 160} y={130} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>{c.t}</text>
        </g>
      ))}
    </D>
  );
}

/* ─── L7 · Ghosts in Its Eyes ─────────────────────────────────────────────── */

/** Closeness is not truth: a mailbox close to a robot example, named Robot,
 *  and wrong. The bar is drawn as closeness to ONE example, never "sure". */
function CloseNotTrue() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <text x={70} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>NEW DRAWING</text>
        <Card x={38} y={30} s={64} glyph="📮" />
        <text x={70} y={116} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>a mailbox</text>
      </g>
      <g style={fx("ld-rise", 0.2)}>
        <Flow d="M 112 62 L 210 62" tone={LOOP_ORANGE} delay={0.25} />
        <text x={262} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>CLOSEST EXAMPLE</text>
        <Card x={232} y={30} s={60} glyph="🤖" />
        <NameTag cx={262} y={98} text="Robot" />
      </g>
      <g style={fx("ld-pop", 0.45)}>
        <rect x={330} y={46} width={140} height={12} rx={6} fill="#ece7f8" />
        <rect x={330} y={46} width={112} height={12} rx={6} fill={BLOCK_PURPLE} />
        <text x={400} y={38} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>CLOSE TO THAT ONE EXAMPLE</text>
        <TagPill cx={400} y={78} label="Hatch said: Robot" color={COVER_RED} />
        <Tick x={400} y={118} ok={false} />
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={186} text="a close match can still be the wrong name" fs={12.5} /></g>
    </D>
  );
}

/** Three bins and no Other: the Hatch must choose one of its own names. */
function ThreeNames() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><Card x={218} y={8} s={56} glyph="📮" /></g>
      {[{ g: "🚀", n: "Rocket" }, { g: "🤖", n: "Robot" }, { g: "🍩", n: "Donut" }].map((b, i) => (
        <g key={b.n} style={fx("ld-rise", 0.15 + i * 0.12)}>
          <Flow d={`M 246 70 L ${100 + i * 150} 104`} tone={i === 1 ? COVER_RED : EDGE} delay={0.3 + i * 0.1} />
          <Bucket x={60 + i * 150} y={104} glyph={b.g} label={b.n} warn={i === 1} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={188} text="no Other bin: it can only pick one of its three names" fs={12} /></g>
    </D>
  );
}

/** Something Else covers kinds like its examples, not every unknown. */
function ElseLimits() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={20} width={210} height={118} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={125} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>SOMETHING ELSE: TAUGHT</text>
        {["fridge", "📺", "🎁", "🪑"].map((g, i) => <SCard key={i} x={34 + i * 48} y={56} s={40} shape={g} />)}
        <text x={125} y={124} textAnchor="middle" fontSize={11} fontWeight="800" fill={BLOCK_PURPLE}>four labelled examples</text>
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <Card x={300} y={40} s={56} glyph="📮" />
        <Flow d="M 360 68 L 410 68" tone={COVER_RED} delay={0.45} />
        <TagPill cx={448} y={58} label="Robot" color={COVER_RED} />
        <text x={390} y={124} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>still closest to a robot</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={176} text="Something Else adds examples, not knowledge of every object" fs={12} /></g>
    </D>
  );
}

/* ─── L8 · The Ghost Map ──────────────────────────────────────────────────── */

/** Three result rows become three marks on a grid: intended down the side,
 *  Hatch's answer across the top. Counts outcomes; makes no new guess. */
function GridFromRows() {
  const rows = [{ g: "🚀", is: 0, said: 0 }, { g: "🤖", is: 1, said: 0 }, { g: "🍩", is: 2, said: 2 }];
  const names = ["Rocket", "Robot", "Donut"];
  return (
    <D h={216}>
      {rows.map((r, i) => (
        <g key={i} style={fx("ld-pop", i * 0.12)}>
          <Card x={20} y={22 + i * 50} s={38} glyph={r.g} />
          <text x={70} y={46 + i * 50} fontSize={11.5} fontWeight="800" fill={INK}>is {names[r.is]}, said {names[r.said]}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.4)}>
        <text x={360} y={16} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>HATCH SAID →</text>
        {names.map((n, c) => <text key={n} x={310 + c * 50} y={34} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {names.map((n, r) => <text key={n} x={282} y={64 + r * 44} textAnchor="end" fontSize={10.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {names.map((_, r) => names.map((__, c) => {
          const n = rows.filter((x) => x.is === r && x.said === c).length;
          const diag = r === c;
          return (
            <g key={`${r}${c}`}>
              <rect x={288 + c * 50} y={44 + r * 44} width={44} height={36} rx={8} fill={diag ? "#ecfdf3" : n ? "#fff4e5" : "#f7f5fd"} stroke={diag ? "#bbf7d0" : n ? LOOP_ORANGE : EDGE} strokeWidth={2} />
              <text x={310 + c * 50} y={68 + r * 44} textAnchor="middle" fontSize={14} fontWeight="900" fill={n ? INK : MUTED}>{n}</text>
            </g>
          );
        }))}
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={206} text="each square counts drawings: one name it is, one name Hatch gave" fs={11.5} /></g>
    </D>
  );
}

/** A report belongs to one version and one tray; a new version makes it history. */
function ReportBelongs() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <rect x={24} y={20} width={200} height={110} rx={12} fill={PAPER} stroke={EDGE} strokeWidth={2.2} />
        <text x={124} y={44} textAnchor="middle" fontSize={11} fontWeight="900" fill={MUTED}>REPORT · VERSION 4</text>
        <text x={124} y={70} textAnchor="middle" fontSize={11} fontWeight="700" fill={MUTED}>Ghost Map tray, run 1</text>
        <TagPill cx={124} y={102} label="HISTORY" color={MUTED} />
      </g>
      <g style={fx("ld-rise", 0.3)}><Flow d="M 232 74 L 268 74" delay={0.35} /></g>
      <g style={fx("ld-pop", 0.45)}>
        <rect x={276} y={20} width={200} height={110} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={376} y={44} textAnchor="middle" fontSize={11} fontWeight="900" fill={BLOCK_PURPLE}>REPORT · VERSION 5</text>
        <text x={376} y={70} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>fresh tray, run 3</text>
        <TagPill cx={376} y={102} label="CURRENT" color={OPEN_GREEN} />
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={170} text="new version, new run: the old report is kept as history" fs={12} /></g>
    </D>
  );
}

/** The same total before and after, with different items changed. */
function SameTotal() {
  const before = [true, false, true, true];
  const after = [true, true, true, false];
  return (
    <D h={200}>
      {[{ y: 24, row: before, label: "before" }, { y: 92, row: after, label: "after" }].map((r, k) => (
        <g key={k} style={fx("ld-pop", k * 0.3)}>
          <text x={60} y={r.y + 30} textAnchor="end" fontSize={11} fontWeight="800" fill={MUTED}>{r.label}</text>
          {r.row.map((ok, i) => (
            <g key={i}>
              <Card x={74 + i * 64} y={r.y} s={42} glyph={["🚀", "🤖", "🍩", "📮"][i]} />
              <Tick x={95 + i * 64} y={r.y + 56} ok={ok} />
            </g>
          ))}
          <text x={360} y={r.y + 30} fontSize={14} fontWeight="900" fill={INK}>3 of 4</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={192} text="same total, different drawings: compare each item" fs={12} /></g>
    </D>
  );
}

/* ─── L9 · Drop Day ───────────────────────────────────────────────────────── */

/** An honest demo line: what was tested, and what was not. */
function HonestDemo() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <HatchBot x={20} y={30} mood="happy" s={0.9} />
      </g>
      <g style={fx("ld-rise", 0.2)}>
        <rect x={110} y={22} width={370} height={56} rx={14} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2} />
        <text x={126} y={46} fontSize={12.5} fontWeight="800" fill={INK}>"On our exhibit tray it matched 6 of 9.</text>
        <text x={126} y={66} fontSize={12.5} fontWeight="800" fill={INK}>It can still name a robot as a rocket."</text>
      </g>
      <g style={fx("ld-rise", 0.45)}>
        <rect x={110} y={92} width={370} height={40} rx={14} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2} />
        <text x={126} y={117} fontSize={12.5} fontWeight="800" fill={INK}>"We have not tested drawings like yours yet."</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={178} text="show what was tested, say what was not" fs={12} /></g>
    </D>
  );
}

/** The Eye is earned; the Voice is a different machine, for next time. */
function EyeVoice() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <circle cx={130} cy={78} r={48} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={3} />
        <text x={130} y={92} textAnchor="middle" fontSize={40}>👁️</text>
        <text x={130} y={150} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>the Eye: sorts pictures</text>
        <TagPill cx={130} y={164} label="EARNED" color={OPEN_GREEN} />
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <circle cx={370} cy={78} r={48} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={3} strokeDasharray="6 6" />
        <text x={370} y={92} textAnchor="middle" fontSize={40}>💬</text>
        <text x={370} y={150} textAnchor="middle" fontSize={12} fontWeight="800" fill={INK}>the Voice: writes words</text>
        <TagPill cx={370} y={164} label="NEXT MODULE" color={BLOCK_PURPLE} />
      </g>
      <g style={fx("ld-rise", 0.6)}><text x={250} y={84} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>a different machine</text></g>
    </D>
  );
}

/* ─── beat-specific pictures (2026-10-13 picture-to-word pass) ───────────────
 *
 * Every L1-L9 teaching beat was checked against the picture it rendered. A
 * reused "stock" picture often showed a different case from the words (a
 * rocket named Rocket under "a round robot was named Rocket"; 4/6 under
 * "boxy 2 of 4, round 4 of 4"; three bins under "add an Other tray"). These
 * pictures draw the exact case each beat states: the input, the examples and
 * their names, the counts, the result, and how many bins.
 */

type Shape = string; // an emoji, or "boxy" | "round" | "tall" | "scribble"
const ROBOT_FORMS = new Set(["boxy", "round", "tall"]);

/** RobotShape with a third, TALL form (L2: "Boxy, round, tall: all Robot"). */
function RobotForm({ x, y, kind, s = 1, tone = INK }: { x: number; y: number; kind: string; s?: number; tone?: string }) {
  if (kind !== "tall") return <RobotShape x={x} y={y} kind={kind as "boxy" | "round"} s={s} tone={tone} />;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill="none" stroke={tone} strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round">
      <line x1={22} y1={-6} x2={22} y2={0} />
      <rect x={14} y={0} width={16} height={12} rx={2} />
      <rect x={13} y={14} width={18} height={30} rx={2} />
      <line x1={18} y1={44} x2={18} y2={54} /><line x1={26} y1={44} x2={26} y2={54} />
    </g>
  );
}

/** A card holding an emoji, a robot form, or a scribble. */
function SCard({ x, y, s = 44, shape, tone, tilt = 0, dim }: { x: number; y: number; s?: number; shape: Shape; tone?: string; tilt?: number; dim?: boolean }) {
  if (ROBOT_FORMS.has(shape)) {
    const k = s / 62;
    return (
      <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`} opacity={dim ? 0.42 : 1}>
        <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={tone ?? EDGE} strokeWidth={tone ? 2.6 : 2} />
        <RobotForm x={x + s / 2 - 22 * k} y={y + 6 * k} kind={shape} s={k} />
      </g>
    );
  }
  if (shape === "fridge") {
    // No fridge emoji exists; 🧊 (an ice cube) stood in for "a fridge" and
    // contradicted the words. A drawn fridge: tall box, freezer line, handles.
    return (
      <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`}>
        <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={tone ?? EDGE} strokeWidth={tone ? 2.6 : 2} />
        <g fill="none" stroke={INK} strokeWidth={2.2} strokeLinecap="round">
          <rect x={x + s * 0.3} y={y + s * 0.12} width={s * 0.4} height={s * 0.74} rx={3} />
          <line x1={x + s * 0.3} y1={y + s * 0.38} x2={x + s * 0.7} y2={y + s * 0.38} />
          <line x1={x + s * 0.62} y1={y + s * 0.2} x2={x + s * 0.62} y2={y + s * 0.31} />
          <line x1={x + s * 0.62} y1={y + s * 0.46} x2={x + s * 0.62} y2={y + s * 0.6} />
        </g>
      </g>
    );
  }
  if (shape === "scribble") {
    return (
      <g transform={`rotate(${tilt} ${x + s / 2} ${y + s / 2})`}>
        <rect x={x} y={y} width={s} height={s} rx={7} fill={PAPER} stroke={tone ?? EDGE} strokeWidth={tone ? 2.6 : 2} />
        <path d={`M ${x + s * 0.2} ${y + s * 0.6} q ${s * 0.12} ${-s * 0.4} ${s * 0.22} 0 t ${s * 0.2} 0 t ${s * 0.2} -${s * 0.1}`} fill="none" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />
      </g>
    );
  }
  return <Card x={x} y={y} s={s} glyph={shape} tone={tone} tilt={tilt} dim={dim} />;
}

/** One worked nearest-example case: a new drawing, the stored examples with
 *  their NAMES (a wrong name drawn struck through in red), which one is
 *  closest, and the answer it lends. */
function NearestCase({ input, inputLabel = "NEW DRAWING", stored, answer, ok, caption, storedLabel = "STORED EXAMPLES" }: {
  input: Shape; inputLabel?: string; caption: string; storedLabel?: string;
  stored: { shape: Shape; tag: string; wrong?: boolean; closest?: boolean; added?: boolean }[];
  answer: string; ok: boolean;
}) {
  const gap = stored.length > 3 ? 40 : 52;
  const top = stored.length > 3 ? 20 : 22;
  const midY = top + ((stored.length - 1) * gap) / 2 + 20;
  return (
    <D h={top + stored.length * gap + 40}>
      <g style={fx("ld-pop", 0)}>
        <text x={12} y={14} fontSize={10.5} fontWeight="800" fill={MUTED}>{inputLabel}</text>
        <SCard x={28} y={midY - 32} s={64} shape={input} tilt={-6} />
      </g>
      <text x={262} y={12} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{storedLabel}</text>
      {stored.map((s, i) => {
        const y = top + i * gap;
        const tone = s.closest ? (s.wrong || !ok ? COVER_RED : OPEN_GREEN) : undefined;
        return (
          <g key={i} style={fx("ld-rise", 0.15 + i * 0.08)}>
            <Flow d={`M 100 ${midY} L 222 ${y + 20}`} tone={s.closest ? (tone as string) : EDGE} delay={0.2 + i * 0.08} />
            <SCard x={226} y={y} s={40} shape={s.shape} tone={tone} />
            <NameTag cx={306} y={y + 10} text={s.tag} tone={s.wrong ? COVER_RED : s.closest ? (tone as string) : MUTED} strike={false} />
            {s.wrong && <text x={306} y={y + 44} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={COVER_RED}>wrong name</text>}
            {s.added && !s.closest && <text x={348} y={y + 24} fontSize={9.5} fontWeight="800" fill={BLOCK_PURPLE}>new</text>}
            {s.closest && <text x={348} y={y + 24} fontSize={10.5} fontWeight="800" fill={tone}>{s.added ? "new · closest" : "closest"}</text>}
          </g>
        );
      })}
      <g style={fx("ld-pop", 0.6)}>
        <text x={448} y={midY - 22} textAnchor="middle" fontSize={10.5} fontWeight="700" fill={MUTED}>Hatch says</text>
        <TagPill cx={448} y={midY - 12} label={answer} color={ok ? OPEN_GREEN : COVER_RED} />
        <Tick x={448} y={midY + 30} ok={ok} />
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={top + stored.length * gap + 30} text={caption} fs={11.5} /></g>
    </D>
  );
}

/** The same drawings down the side, one column per version or stage. A row
 *  whose answer changed between the first and last column is marked. */
function VersionTable({ cols, rows, caption, h }: { cols: string[]; rows: { shape: Shape; is: string; said: string[] }[]; caption: string; h?: number }) {
  const rowH = rows.length > 4 ? 25 : 34;
  const card = rowH - 4;
  const colX = (c: number) => 170 + c * (cols.length > 2 ? 96 : 120);
  const H = h ?? 40 + rows.length * rowH + 40;
  return (
    <D h={H}>
      <g style={fx("ld-rise", 0)}>
        <text x={44} y={20} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>drawing</text>
        <text x={108} y={20} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>it is</text>
        {cols.map((c, i) => <text key={c} x={colX(i)} y={20} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>{c}</text>)}
      </g>
      {rows.map((r, i) => {
        const y = 30 + i * rowH;
        const changed = r.said.some((s) => s !== r.said[0]);
        return (
          <g key={i} style={fx("ld-pop", 0.1 + i * 0.07)}>
            {changed && <rect x={8} y={y - 2} width={484} height={rowH} rx={8} fill="#fff7e8" />}
            <SCard x={30} y={y} s={card} shape={r.shape} />
            <text x={108} y={y + card / 2 + 4} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>{r.is}</text>
            {r.said.map((s, c) => (
              <text key={c} x={colX(c)} y={y + card / 2 + 4} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={s === r.is ? OPEN_GREEN : COVER_RED}>{s === r.is ? `${s} ✓` : `${s} ✗`}</text>
            ))}
            {changed && <text x={476} y={y + card / 2 + 4} textAnchor="end" fontSize={10} fontWeight="800" fill={LOOP_ORANGE}>changed</text>}
          </g>
        );
      })}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={H - 10} text={caption} fs={11.5} /></g>
    </D>
  );
}

/** One row per drawing style, each scored matched out of tested. */
function StyleScores({ rows, caption, total, hideCounts }: {
  rows: { form: "boxy" | "round"; who?: string; ok: boolean[]; focus?: boolean; counted?: boolean }[]; caption: string; total?: boolean; hideCounts?: boolean;
}) {
  const RH = hideCounts ? 58 : 76;
  const H = 30 + rows.length * RH + (total ? 30 : 0) + 22;
  return (
    <D h={H}>
      {rows.map((r, k) => {
        const y = 14 + k * RH;
        const m = r.ok.filter(Boolean).length;
        return (
          <g key={k} style={fx("ld-pop", k * 0.25)}>
            {r.focus && <rect x={6} y={y - 6} width={488} height={RH - 4} rx={10} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2} />}
            <text x={18} y={y + 22} fontSize={11.5} fontWeight="800" fill={INK}>{r.form} robots</text>
            {r.who && <text x={18} y={y + 38} fontSize={10} fontWeight="700" fill={MUTED}>{r.who}</text>}
            {r.ok.map((ok, i) => (
              <g key={i}>
                <SCard x={122 + i * 56} y={y} s={40} shape={r.form} />
                {!hideCounts && <Tick x={142 + i * 56} y={y + 54} ok={ok} />}
              </g>
            ))}
            {!hideCounts && <text x={420} y={y + 32} textAnchor="middle" fontSize={17} fontWeight="900" fill={r.counted === false ? MUTED : INK}>{r.counted === false ? "? of " : `${m} of `}{r.ok.length}</text>}
          </g>
        );
      })}
      {total && (
        <g style={fx("ld-rise", 0.6)}>
          <line x1={110} y1={10 + rows.length * RH} x2={480} y2={10 + rows.length * RH} stroke={EDGE} strokeWidth={2} />
          <text x={300} y={32 + rows.length * RH} textAnchor="middle" fontSize={13} fontWeight="900" fill={LOOP_ORANGE}>
            all together: {rows.reduce((a, r) => a + r.ok.filter(Boolean).length, 0)} of {rows.reduce((a, r) => a + r.ok.length, 0)}, which hides the gap
          </text>
        </g>
      )}
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={H - 8} text={caption} fs={11.5} /></g>
    </D>
  );
}

/* L1 */
const WrongNameTravels = () => (
  <NearestCase input="🚀" inputLabel="TEST DRAWING" answer="Robot" ok={false}
    stored={[{ shape: "🚀", tag: "Rocket" }, { shape: "🚀", tag: "Robot", wrong: true, closest: true }, { shape: "🤖", tag: "Robot" }]}
    caption="the closest card has the wrong name, so the answer copies it" />
);
function LabHatch() {
  const steps = ["guess", "ask", "look", "add", "Teach", "ask again"];
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={14} width={230} height={100} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={135} y={32} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>LAB HATCH · PREPARED · 4 CARDS</text>
        {["🚀", "🚀", "🤖", "🤖"].map((g, i) => (
          <g key={i}><Card x={34 + i * 54} y={44} s={40} glyph={g} /><text x={54 + i * 54} y={104} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={BLOCK_PURPLE}>{g === "🚀" ? "Rocket" : "Robot"}</text></g>
        ))}
      </g>
      <g style={fx("ld-rise", 0.3)}>
        <text x={290} y={32} fontSize={10.5} fontWeight="800" fill={MUTED}>A NEW CARD</text>
        <Card x={290} y={42} s={52} glyph="🚀" tilt={10} />
        <text x={380} y={66} textAnchor="middle" fontSize={22} fontWeight="900" fill={MUTED}>?</text>
      </g>
      {steps.map((s, i) => (
        <g key={s} style={fx("ld-rise", 0.45 + i * 0.07)}>
          <TagPill cx={48 + i * 80} y={134} label={s} color={i === 4 ? BLOCK_PURPLE : MUTED} fs={9.5} />
          {i < steps.length - 1 && <text x={88 + i * 80} y={148} textAnchor="middle" fontSize={12} fontWeight="900" fill={EDGE}>›</text>}
        </g>
      ))}
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={184} text="both answers are saved: before and after one new card" fs={11.5} /></g>
    </D>
  );
}

/* L2 */
function SameNameThreeForms() {
  return (
    <D h={190}>
      {(["boxy", "round", "tall"] as const).map((k, i) => (
        <g key={k} style={fx("ld-pop", i * 0.15)}>
          <RobotForm x={70 + i * 140} y={30} kind={k} s={1.3} />
          <NameTag cx={100 + i * 140} y={112} text="Robot" />
          <text x={100 + i * 140} y={146} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>{k}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={176} text="boxy, round, tall: different drawings, one name" fs={12} /></g>
    </D>
  );
}
function PaperSortL2Named() {
  const cards = ["🚀", "🚀", "🤖", "🤖", "🍩", "🍩", "🚀", "〰️", "🧦"];
  return (
    <D h={206}>
      {cards.map((g, i) => (
        <g key={i} style={fx("ld-pop", i * 0.05)}><Card x={22 + (i % 3) * 46} y={14 + Math.floor(i / 3) * 46} s={40} glyph={g} tilt={i % 2 ? 5 : -4} tone={i === 3 ? LOOP_ORANGE : undefined} /></g>
      ))}
      <Flow d="M 64 80 L 310 82" tone={LOOP_ORANGE} delay={0.5} />
      {["include", "fix the name", "leave out"].map((p, i) => (
        <g key={p} style={fx("ld-rise", 0.55 + i * 0.1)}>
          <rect x={220 + i * 92} y={44} width={84} height={82} rx={10} fill="#faf8ff" stroke={[OPEN_GREEN, LOOP_ORANGE, COVER_RED][i]} strokeWidth={2.2} />
          {i === 1 && <g><Card x={334} y={50} s={40} glyph="🤖" tilt={6} /><NameTag cx={354} y={98} text="Rocket" tone={COVER_RED} strike /></g>}
          <text x={262 + i * 92} y={142} textAnchor="middle" fontSize={11} fontWeight="800" fill={[OPEN_GREEN, LOOP_ORANGE, COVER_RED][i]}>{p}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={188} text="a robot card that says Rocket goes to fix the name" fs={12} /></g>
    </D>
  );
}
function Queue({ unclear }: { unclear?: boolean }) {
  const cards = unclear ? [{ g: "🚀", n: "Rocket" }, { g: "🤖", n: "Robot" }, { g: "🍩", n: "Donut" }, { g: "scribble", n: "" }]
    : [{ g: "🚀", n: "Rocket" }, { g: "🚀", n: "Rocket" }, { g: "🚀", n: "Rocket" }, { g: "🍩", n: "Donut" }];
  return (
    <D h={200}>
      <g style={fx("ld-rise", 0)}>
        <line x1={20} y1={96} x2={480} y2={96} stroke={EDGE} strokeWidth={3} strokeDasharray="8 6" />
        <text x={250} y={14} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>THE LAB QUEUE</text>
      </g>
      {cards.map((c, i) => (
        <g key={i} style={fx("ld-pop", 0.1 + i * 0.12)}>
          <SCard x={40 + i * 112} y={30} s={56} shape={c.g} />
          {c.n ? <NameTag cx={68 + i * 112} y={106} text={c.n} tone={OPEN_GREEN} /> : <TagPill cx={68 + i * 112} y={106} label="set aside" color={COVER_RED} />}
          {!unclear && i === 3 && <g><NameTag cx={68 + i * 112} y={134} text="Rocket" tone={COVER_RED} strike /><text x={68 + i * 112} y={170} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={COVER_RED}>not by its place</text></g>}
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={190} text={unclear ? "three clear cards named; the unclear one set aside" : "name each card by what it shows, not where it sits"} fs={12} /></g>
    </D>
  );
}
function FourOrThree() {
  const forms: ("boxy" | "round" | "tall")[] = ["boxy", "boxy", "round", "tall"];
  return (
    <D h={200}>
      <g style={fx("ld-rise", 0)}><text x={250} y={16} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>THE SHELF CLAIMS: 4 DIFFERENT ROBOTS</text></g>
      {forms.map((f, i) => (
        <g key={i} style={fx("ld-pop", 0.1 + i * 0.1)}>
          <SCard x={46 + i * 108} y={30} s={70} shape={f} tone={i < 2 ? LOOP_ORANGE : undefined} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}>
        <path d="M 81 108 Q 135 132 189 108" fill="none" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <text x={135} y={146} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>the same drawing twice</text>
        <TagPill cx={380} y={124} label="really 3 forms" color={OPEN_GREEN} />
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={186} text="remove one copy, then fix the claim: four cards, three forms" fs={12} /></g>
    </D>
  );
}

/* L3 */
function EnvelopeOpen() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>
        <path d="M 40 50 L 200 50 L 200 130 L 40 130 Z" fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <path d="M 40 50 L 120 92 L 200 50" fill="none" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <text x={120} y={150} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>3 sealed cards</text>
      </g>
      <Flow d="M 210 90 L 270 90" delay={0.3} />
      <g style={fx("ld-pop", 0.4)}>
        {["🚀", "🤖", "🍩"].map((g, i) => <g key={i}><Card x={282 + i * 66} y={60} s={50} glyph={g} /><Tick x={307 + i * 66} y={130} ok={i !== 1} /></g>)}
        <text x={380} y={40} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>opened last, every card checked</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={184} text="one teaches, one evaluates; on your own, keep them covered" fs={12} /></g>
    </D>
  );
}
const SameSixTwoVersions = () => (
  <VersionTable cols={["version 2", "version 3"]} caption="same six drawings, two versions: see which rows changed"
    rows={[
      { shape: "🚀", is: "Rocket", said: ["Rocket", "Rocket"] }, { shape: "🚀", is: "Rocket", said: ["Rocket", "Rocket"] },
      { shape: "🤖", is: "Robot", said: ["Rocket", "Robot"] }, { shape: "🤖", is: "Robot", said: ["Robot", "Robot"] },
      { shape: "🍩", is: "Donut", said: ["Donut", "Donut"] }, { shape: "🍩", is: "Donut", said: ["Robot", "Robot"] },
    ]} />
);
function FourOfFourFix() {
  const ok = [true, true, false, true, false, true];
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <text x={24} y={22} fontSize={11} fontWeight="800" fill={COVER_RED}>Report: "4 / 4 matched!"</text>
        <line x1={24} y1={18} x2={170} y2={18} stroke={COVER_RED} strokeWidth={2.2} />
      </g>
      {ok.map((o, i) => (
        <g key={i} style={fx("ld-pop", 0.15 + i * 0.07)}>
          <Card x={30 + i * 56} y={40} s={44} glyph={["🚀", "🚀", "🤖", "🤖", "🍩", "🍩"][i]} dim={false} tone={o ? undefined : LOOP_ORANGE} />
          <Tick x={52 + i * 56} y={104} ok={o} />
          {!o && <text x={52 + i * 56} y={130} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={LOOP_ORANGE}>was hidden</text>}
        </g>
      ))}
      <g style={fx("ld-pop", 0.6)}><Score cx={420} y={84} got={4} of={6} big /><text x={420} y={108} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>six tested</text></g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={176} text="show every row first: six were tested, so it is 4 out of 6" fs={12} /></g>
    </D>
  );
}

/* L4 */
function SwapHands() {
  const side = (x: number, who: string, kinds: ("boxy" | "round")[], rocketTilt: number) => (
    <g>
      <rect x={x} y={20} width={190} height={104} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
      <text x={x + 95} y={38} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{who}</text>
      <Card x={x + 22} y={50} s={58} glyph="🚀" tilt={rocketTilt} />
      <SCard x={x + 108} y={50} s={58} shape={kinds[0]} />
    </g>
  );
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>{side(16, "YOU DRAW", ["boxy"], -4)}</g>
      <g style={fx("ld-pop", 0.25)}>{side(294, "YOUR PARTNER DRAWS", ["round"], 14)}</g>
      <g style={fx("ld-rise", 0.5)}>
        <path d="M 212 56 L 288 56" stroke={BLOCK_PURPLE} strokeWidth={2.6} markerEnd="" />
        <path d="M 288 92 L 212 92" stroke={BLOCK_PURPLE} strokeWidth={2.6} />
        <text x={250} y={78} textAnchor="middle" fontSize={11} fontWeight="900" fill={BLOCK_PURPLE}>swap</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={154} text="one rocket and one robot each, your own way, without looking" fs={12} /><Caption cx={250} y={176} text="then name the drawings you did not make" fs={12} /></g>
    </D>
  );
}
function OtherHand() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <text x={70} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>A PARTNER'S ROBOT</text>
        <SCard x={34} y={26} s={72} shape="round" />
        <TagPill cx={70} y={112} label="you: a robot!" color={OPEN_GREEN} />
      </g>
      <Flow d="M 116 62 L 196 62" delay={0.3} />
      <g style={fx("ld-pop", 0.4)}>
        <rect x={204} y={18} width={276} height={108} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={342} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>HATCH HAS ONLY ITS EXAMPLES</text>
        {(["boxy", "boxy", "🚀", "🚀"] as Shape[]).map((s, i) => <SCard key={i} x={222 + i * 64} y={48} s={50} shape={s} />)}
        <text x={342} y={118} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>no round robot among them</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={168} text="people still recognise it; Hatch needs a close example" fs={12} /></g>
    </D>
  );
}
function TwoHands({ who }: { who?: [string, string] }) {
  return (
    <D h={190}>
      {(["boxy", "round"] as const).map((k, i) => (
        <g key={k} style={fx("ld-pop", i * 0.25)}>
          <text x={140 + i * 220} y={18} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{who ? who[i] : i === 0 ? "ONE PERSON" : "ANOTHER PERSON"}</text>
          <RobotForm x={106 + i * 220} y={30} kind={k} s={1.5} />
          <NameTag cx={140 + i * 220} y={118} text="Robot" />
          <text x={140 + i * 220} y={156} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>{k} body</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}><Caption cx={250} y={182} text={who ? "two styles: score each one on its own" : "same name, different hands"} fs={12} /></g>
    </D>
  );
}
const RoundToRocket = () => (
  <NearestCase input="round" inputLabel="A ROUND ROBOT" answer="Rocket" ok={false}
    stored={[{ shape: "boxy", tag: "Robot" }, { shape: "boxy", tag: "Robot" }, { shape: "🚀", tag: "Rocket", closest: true }]}
    caption="no round robot example, so the closest card is a rocket" />
);
const RoundAfterTeach = () => (
  <NearestCase input="round" inputLabel="THE SAME ROUND ROBOT" answer="Robot" ok
    stored={[{ shape: "boxy", tag: "Robot" }, { shape: "🚀", tag: "Rocket" }, { shape: "round", tag: "Robot", closest: true, added: true }]}
    caption="one round robot example, taught: now the closest card is a robot" />
);
function CopyNotNew({ crop }: { crop?: boolean }) {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={18} width={150} height={118} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={95} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>A TEACHING CARD</text>
        <SCard x={62} y={46} s={66} shape="boxy" />
        <NameTag cx={95} y={114} text="Robot" />
      </g>
      <Flow d="M 178 78 L 268 78" delay={0.3} tone={COVER_RED} />
      <text x={223} y={68} textAnchor="middle" fontSize={10} fontWeight="800" fill={COVER_RED}>{crop ? "cut out" : "copied"}</text>
      <g style={fx("ld-pop", 0.45)}>
        <rect x={280} y={18} width={200} height={118} rx={12} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.2} />
        <text x={380} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>{crop ? "\"BY A NEW ARTIST\"" : "\"A NEW TEST DRAWING\""}</text>
        {crop ? <g><rect x={330} y={46} width={66} height={66} rx={7} fill={PAPER} stroke={EDGE} strokeWidth={2} /><RobotForm x={341} y={44} kind="boxy" s={1.3} /></g> : <SCard x={347} y={46} s={66} shape="boxy" />}
        <text x={380} y={128} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>same drawing ✗ not new</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={176} text={crop ? "a crop of a teaching card is not a new artist's drawing" : "a new name does not make a copy a new test drawing"} fs={12} /></g>
    </D>
  );
}
function NameFirst({ who, steps }: { who: string; steps: string[] }) {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <text x={250} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{who}</text>
        {[{ g: "🚀", n: "Rocket" }, { g: "🤖", n: "Robot" }, { g: "🍩", n: "Donut" }].map((c, i) => (
          <g key={i}><NameTag cx={70 + i * 90} y={26} text={c.n} /><Card x={46 + i * 90} y={52} s={48} glyph={c.g} tilt={i % 2 ? 8 : -6} /></g>
        ))}
        <text x={160} y={118} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>name said first, then drawn</text>
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <rect x={340} y={30} width={140} height={78} rx={12} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.4} />
        <line x1={340} y1={69} x2={480} y2={69} stroke={LOOP_ORANGE} strokeWidth={4} opacity={0.5} />
        <text x={410} y={58} textAnchor="middle" fontSize={11} fontWeight="900" fill={LOOP_ORANGE}>SEALED</text>
        <text x={410} y={92} textAnchor="middle" fontSize={10} fontWeight="800" fill={LOOP_ORANGE}>never taught</text>
      </g>
      {steps.map((s, i) => (
        <g key={s} style={fx("ld-rise", 0.5 + i * 0.07)}><TagPill cx={60 + i * (380 / Math.max(1, steps.length - 1))} y={140} label={s} color={MUTED} fs={10} /></g>
      ))}
      <g style={fx("ld-rise", 0.85)}><Caption cx={250} y={188} text="three drawings by somebody else, kept for testing only" fs={12} /></g>
    </D>
  );
}
function ManyCopies({ many, missing, who }: { many: "boxy" | "round"; missing: "boxy" | "round"; who: string }) {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>
        <rect x={16} y={16} width={330} height={122} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={181} y={34} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{who}: 10 {many.toUpperCase()} ROBOTS</text>
        {Array.from({ length: 10 }, (_, i) => <SCard key={i} x={28 + (i % 5) * 62} y={42 + Math.floor(i / 5) * 46} s={42} shape={many} />)}
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <text x={420} y={34} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>{missing.toUpperCase()} ROBOTS: 0</text>
        <rect x={384} y={46} width={72} height={72} rx={8} fill="#fdf2f2" stroke={COVER_RED} strokeWidth={2.2} strokeDasharray="5 4" />
        <text x={420} y={92} textAnchor="middle" fontSize={26} fontWeight="900" fill={COVER_RED}>?</text>
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={170} text={`more copies of one style still bring no ${missing} robot`} fs={12} /></g>
    </D>
  );
}
const SideEffect = () => (
  <VersionTable cols={["before", "after the new example"]} caption="one new example changed two answers: check what used to match"
    rows={[{ shape: "round", is: "Robot", said: ["Rocket", "Robot"] }, { shape: "🚀", is: "Rocket", said: ["Rocket", "Robot"] }, { shape: "🍩", is: "Donut", said: ["Donut", "Donut"] }]} />
);
function CheckBoth() {
  return (
    <D h={200}>
      {[{ s: "round" as Shape, t: "THE MISSED ONE", b: "Rocket", a: "Robot" }, { s: "🚀" as Shape, t: "A CONTROL", b: "Rocket", a: "Rocket" }].map((c, i) => (
        <g key={i} style={fx("ld-pop", i * 0.25)}>
          <text x={70 + i * 150} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{c.t}</text>
          <SCard x={40 + i * 150} y={26} s={60} shape={c.s} />
          <text x={70 + i * 150} y={106} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>before: {c.b}</text>
          <text x={70 + i * 150} y={124} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>after: {c.a} ✓</text>
        </g>
      ))}
      <Flow d="M 300 66 L 336 66" delay={0.5} />
      <g style={fx("ld-pop", 0.6)}>
        <text x={412} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>THEN: NEW DRAWINGS</text>
        {["🚀", "boxy", "🍩"].map((s, i) => <SCard key={i} x={346 + i * 46} y={36} s={40} shape={s} tilt={i % 2 ? 8 : -8} />)}
        <text x={412} y={100} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>by other hands</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={168} text="after a change: the missed drawing AND one that matched before" fs={12} /></g>
    </D>
  );
}
function FillGap() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <text x={80} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>MISSED: A TEST DRAWING</text>
        <SCard x={48} y={26} s={64} shape="round" tone={LOOP_ORANGE} />
        <text x={80} y={110} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>never teach this one</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <text x={250} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>TEACH: A DIFFERENT ONE</text>
        <SCard x={216} y={26} s={64} shape="round" tilt={10} tone={BLOCK_PURPLE} />
        <NameTag cx={248} y={98} text="Robot" />
      </g>
      <g style={fx("ld-rise", 0.55)}>
        {["recheck", "control", "new drawings"].map((s, i) => <TagPill key={s} cx={400} y={28 + i * 30} label={s} color={i === 2 ? OPEN_GREEN : MUTED} fs={10} />)}
      </g>
      <g style={fx("ld-rise", 0.75)}><Caption cx={250} y={160} text="same style, a new drawing of it; then recheck, a control, new drawings" fs={11.5} /></g>
    </D>
  );
}

/* L5 */
function TagSwap() {
  const cards = [{ g: "🚀", n: "Rocket" }, { g: "🚀", n: "Robot", swapped: true }, { g: "🤖", n: "Robot" }, { g: "🤖", n: "Robot" }, { g: "🍩", n: "Donut" }, { g: "🍩", n: "Donut" }];
  return (
    <D h={206}>
      <g style={fx("ld-rise", 0)}><text x={170} y={14} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>THE COPY: SIX CARDS, ONE TAG SWAPPED</text></g>
      {cards.map((c, i) => (
        <g key={i} style={fx("ld-pop", 0.1 + i * 0.06)}>
          <Card x={20 + (i % 3) * 104} y={24 + Math.floor(i / 3) * 70} s={40} glyph={c.g} tone={c.swapped ? COVER_RED : undefined} />
          <NameTag cx={92 + (i % 3) * 104} y={34 + Math.floor(i / 3) * 70} text={c.n} tone={c.swapped ? COVER_RED : MUTED} />
        </g>
      ))}
      <g style={fx("ld-pop", 0.6)}>
        <text x={420} y={14} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>A NEW CARD</text>
        <Card x={394} y={24} s={52} glyph="🚀" tilt={-8} />
        <text x={420} y={96} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>closest: the swapped card</text>
        <TagPill cx={420} y={106} label="Robot pile" color={COVER_RED} />
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={196} text="one swapped tag sends a new rocket to the wrong pile" fs={12} /></g>
    </D>
  );
}
function CheckBeforeBlame() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <text x={80} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>A WRONG ANSWER</text>
        <Card x={50} y={26} s={56} glyph="🚀" />
        <TagPill cx={78} y={92} label="said: Robot" color={COVER_RED} />
      </g>
      <Flow d="M 140 60 L 200 60" delay={0.25} />
      <g style={fx("ld-pop", 0.35)}>
        <text x={268} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>CHECK THE CLOSEST CARD'S NAME</text>
        <Card x={210} y={26} s={48} glyph="🚀" /><NameTag cx={300} y={38} text="Robot" tone={COVER_RED} />
      </g>
      <g style={fx("ld-rise", 0.55)}>
        <rect x={190} y={96} width={140} height={56} rx={10} fill="#fdf2f2" stroke={COVER_RED} strokeWidth={2} />
        <text x={260} y={118} textAnchor="middle" fontSize={11} fontWeight="900" fill={COVER_RED}>name is wrong</text>
        <text x={260} y={138} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>the data: fix that card</text>
        <rect x={346} y={96} width={140} height={60} rx={10} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={416} y={118} textAnchor="middle" fontSize={11} fontWeight="900" fill={MUTED}>name is right</text>
        <text x={416} y={134} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>look elsewhere:</text>
        <text x={416} y={148} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>the program, the screen</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={190} text="here it was one wrong name; not every bug is bad data" fs={12} /></g>
    </D>
  );
}
function PracticeCopy() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={16} y={20} width={168} height={110} rx={12} fill="#ecfdf3" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={100} y={38} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>MY HATCH · NEVER TOUCHED</text>
        {["🚀", "🤖", "🍩"].map((g, i) => <Card key={i} x={30 + i * 50} y={52} s={40} glyph={g} />)}
        <text x={100} y={118} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>stays safe</text>
      </g>
      <Flow d="M 190 74 L 236 74" delay={0.3} />
      <text x={213} y={66} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>copy</text>
      <g style={fx("ld-pop", 0.4)}>
        <rect x={244} y={20} width={168} height={110} rx={12} fill="#fff7e8" stroke={LOOP_ORANGE} strokeWidth={2.4} strokeDasharray="6 4" />
        <text x={328} y={38} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={LOOP_ORANGE}>PRACTICE COPY</text>
        {["🚀", "🤖", "🍩"].map((g, i) => <Card key={i} x={258 + i * 50} y={52} s={40} glyph={g} tone={i === 0 ? COVER_RED : undefined} />)}
        <NameTag cx={278} y={98} text="Robot" tone={COVER_RED} />
        <text x={366} y={112} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={COVER_RED}>one wrong name</text>
      </g>
      <g style={fx("ld-rise", 0.6)}>
        <text x={456} y={56} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>predict:</text>
        <text x={456} y={74} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>which test</text>
        <text x={456} y={92} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>answer moves?</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={178} text="break the labelled copy, never My Hatch; predict first, then compare" fs={12} /></g>
    </D>
  );
}
const JunkClosest = () => (
  <NearestCase input="🚀" inputLabel="TEST ROCKET" answer="Robot" ok={false} storedLabel="THE PRACTICE COPY'S CARDS"
    stored={[{ shape: "🚀", tag: "Rocket" }, { shape: "scribble", tag: "Robot", wrong: true, closest: true }, { shape: "🤖", tag: "Robot" }]}
    caption="its closest card is a junk scribble filed under Robot: find it first" />
);
function OneChange() {
  return (
    <D h={200}>
      <line x1={250} y1={10} x2={250} y2={150} stroke={EDGE} strokeWidth={2} strokeDasharray="4 5" />
      {[{ x: 20, n: 1, t: "one change" }, { x: 270, n: 3, t: "three changes at once" }].map((side, k) => (
        <g key={k} style={fx("ld-pop", k * 0.3)}>
          <text x={side.x + 110} y={18} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{side.t.toUpperCase()}</text>
          {Array.from({ length: side.n }, (_, i) => <Card key={i} x={side.x + 10 + i * 48} y={30} s={40} glyph={["🚀", "🤖", "🍩"][i]} tone={LOOP_ORANGE} />)}
          <Flow d={`M ${side.x + 30} 80 L ${side.x + 30} 104`} delay={0.3 + k * 0.3} />
          <TagPill cx={side.x + 60} y={108} label="an answer moved" color={BLOCK_PURPLE} fs={10} />
          <text x={side.x + 110} y={150} textAnchor="middle" fontSize={11.5} fontWeight="900" fill={k ? COVER_RED : OPEN_GREEN}>{k ? "which one did it? ✗" : "that change did it ✓"}</text>
        </g>
      ))}
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={186} text="change one thing, then check" fs={12} /></g>
    </D>
  );
}
const ThreeRows = () => (
  <VersionTable cols={["before", "broken", "repaired"]} caption="the same drawings, three times: compare row by row"
    rows={[{ shape: "🚀", is: "Rocket", said: ["Rocket", "Robot", "Rocket"] }, { shape: "🤖", is: "Robot", said: ["Robot", "Robot", "Robot"] }, { shape: "🍩", is: "Donut", said: ["Donut", "Donut", "Donut"] }]} />
);
const MoreNotRepair = () => (
  <NearestCase input="🚀" inputLabel="TEST ROCKET" answer="Robot" ok={false}
    stored={[{ shape: "🚀", tag: "Rocket", added: true }, { shape: "🚀", tag: "Rocket", added: true }, { shape: "scribble", tag: "Robot", wrong: true, closest: true }]}
    caption="two more rockets added, but the junk is still its closest card" />
);

/* L6 */
const TwoStyles = () => <TwoHands who={["JUNO DRAWS", "VIK DRAWS"]} />;
const STYLE_ROWS = [{ form: "boxy" as const, ok: [true, false, true, false] }, { form: "round" as const, ok: [true, true, true, true] }];
const StyleScoresTable = () => <StyleScores rows={STYLE_ROWS} caption="the same number tested in each style: boxy 2 of 4, round 4 of 4" />;
const StyleUneven = () => <StyleScores rows={[{ ...STYLE_ROWS[0], who: "Juno's style", focus: true }, { ...STYLE_ROWS[1], who: "Vik's style" }]} caption="on these drawings, boxy robots are served less well; nobody meant it" />;
const StyleCountBoxy = () => <StyleScores rows={[{ ...STYLE_ROWS[0], focus: true }, { ...STYLE_ROWS[1], counted: false }]} caption="count one group: 2 of the 4 boxy robots matched" />;
const StyleTotalHides = () => <StyleScores rows={STYLE_ROWS} total caption="split by style, one group did much worse; say what you tested" />;
const StyleTray = () => <StyleScores rows={[{ form: "boxy", who: "3 of Juno's", ok: [true, true, true] }, { form: "round", who: "3 of Vik's", ok: [true, true, true] }]} hideCounts caption="a named tray: three of each style; score each style, on these drawings only" />;
function ShelfVsScore() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <text x={120} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>TEACHING SHELVES (COUNTS)</text>
        {(["boxy", "round"] as const).map((k, i) => (
          <g key={k}><Bucket x={20 + i * 112} y={30} w={100} h={64} glyph="🤖" label={`${k} robots`} n={5} /></g>
        ))}
        <text x={120} y={118} textAnchor="middle" fontSize={11} fontWeight="800" fill={MUTED}>both full: 5 and 5</text>
      </g>
      <Flow d="M 248 66 L 284 66" delay={0.35} />
      <g style={fx("ld-pop", 0.4)}>
        <text x={390} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>SCORES ON NEW DRAWINGS</text>
        <text x={390} y={52} textAnchor="middle" fontSize={14} fontWeight="900" fill={COVER_RED}>boxy: 2 of 4</text>
        <text x={390} y={80} textAnchor="middle" fontSize={14} fontWeight="900" fill={OPEN_GREEN}>round: 4 of 4</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={158} text="shelf counts cannot show fairness; scores by style can, for this test" fs={12} /></g>
    </D>
  );
}
function ClosestNotVote() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <text x={60} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>NEW DRAWING</text>
        <SCard x={28} y={64} s={64} shape="boxy" tilt={-5} />
      </g>
      <g style={fx("ld-rise", 0.2)}>
        <rect x={130} y={18} width={190} height={90} rx={12} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={225} y={34} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>THE BIGGEST PILE: 4 ROCKETS</text>
        {[0, 1, 2, 3].map((i) => <Card key={i} x={144 + i * 42} y={46} s={38} glyph="🚀" />)}
        <text x={225} y={102} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>no vote</text>
      </g>
      <g style={fx("ld-rise", 0.35)}>
        <rect x={130} y={120} width={190} height={60} rx={12} fill="#ecfdf3" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <SCard x={144} y={128} s={44} shape="boxy" tone={OPEN_GREEN} />
        <text x={250} y={156} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>one boxy robot: closest</text>
      </g>
      <Flow d="M 96 110 L 140 150" tone={OPEN_GREEN} delay={0.45} />
      <g style={fx("ld-pop", 0.6)}><TagPill cx={420} y={130} label="Robot" color={OPEN_GREEN} /><Tick x={420} y={170} ok /></g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={198} text="one closest card decides, not the biggest pile" fs={12} /></g>
    </D>
  );
}
const CheckBothStyles = () => (
  <VersionTable cols={["before", "after one boxy example"]} caption="add one boxy example, teach, then check BOTH styles again"
    rows={[{ shape: "boxy", is: "Robot", said: ["Rocket", "Robot"] }, { shape: "boxy", is: "Robot", said: ["Robot", "Robot"] }, { shape: "round", is: "Robot", said: ["Robot", "Robot"] }, { shape: "round", is: "Robot", said: ["Robot", "Robot"] }]} />
);
function TwoRight() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}>
        <rect x={20} y={18} width={210} height={76} rx={12} fill="#fdf2f2" stroke={COVER_RED} strokeWidth={2} />
        <text x={125} y={38} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>THE DASHBOARD SAYS</text>
        <text x={125} y={62} textAnchor="middle" fontSize={12} fontWeight="900" fill={INK}>boxy: 2 right · round: 2 right</text>
        <text x={125} y={82} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>"equally good!"</text>
      </g>
      <Flow d="M 238 56 L 270 56" delay={0.3} />
      <g style={fx("ld-pop", 0.4)}>
        <text x={380} y={18} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>HOW MANY WERE TESTED?</text>
        <text x={380} y={50} textAnchor="middle" fontSize={15} fontWeight="900" fill={OPEN_GREEN}>boxy: 2 of 2</text>
        <text x={380} y={78} textAnchor="middle" fontSize={15} fontWeight="900" fill={COVER_RED}>round: 2 of 4</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={140} text="the same matched count can hide different numbers tested" fs={12} /></g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={162} text="show the tested counts, then compare equal groups" fs={12} /></g>
    </D>
  );
}

/* L7 */
function FourTrays() {
  return (
    <D h={196}>
      <g style={fx("ld-pop", 0)}><Card x={218} y={6} s={56} glyph="📮" /></g>
      {[{ g: "🚀", n: "Rocket" }, { g: "🤖", n: "Robot" }, { g: "🍩", n: "Donut" }, { g: "📦", n: "Other" }].map((b, i) => (
        <g key={b.n} style={fx("ld-rise", 0.15 + i * 0.1)}>
          <Flow d={`M 246 66 L ${66 + i * 118} 104`} tone={i === 3 ? OPEN_GREEN : EDGE} delay={0.3 + i * 0.1} />
          <Bucket x={16 + i * 118} y={104} w={100} glyph={b.g} label={b.n} tone={i === 3 ? OPEN_GREEN : BLOCK_PURPLE} />
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={188} text="four places now: the mailbox can go in Other" fs={12} /></g>
    </D>
  );
}
function BeltCheck() {
  const belt = ["🚀", "📮", "🍩", "⚽", "🤖", "scribble"];
  return (
    <D h={196}>
      <g style={fx("ld-rise", 0)}>
        <rect x={14} y={40} width={472} height={64} rx={14} fill="#f4f1fb" stroke={EDGE} strokeWidth={2} />
        <text x={250} y={26} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>SIX CARDS ON THE BELT</text>
      </g>
      {belt.map((s, i) => <g key={i} style={fx("ld-pop", 0.1 + i * 0.07)}><SCard x={30 + i * 76} y={48} s={48} shape={s} /></g>)}
      {["1 · you say what it is", "2 · run Lab Hatch", "3 · check every answer"].map((t, i) => (
        <g key={t} style={fx("ld-rise", 0.6 + i * 0.1)}><TagPill cx={90 + i * 160} y={120} label={t} color={i === 0 ? BLOCK_PURPLE : MUTED} fs={10} /></g>
      ))}
      <g style={fx("ld-rise", 0.9)}><Caption cx={250} y={176} text="decide first, then check; Can't tell is allowed" fs={12} /></g>
    </D>
  );
}
function ChatbotDifferent() {
  return (
    <D h={200}>
      <g style={fx("ld-pop", 0)}>
        <rect x={16} y={18} width={220} height={124} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={126} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>HATCH: A PICTURE SORTER</text>
        <HatchBot x={30} y={50} s={0.8} />
        <text x={150} y={66} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>picks one name:</text>
        <text x={150} y={86} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>rocket, robot, donut</text>
        <text x={126} y={128} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>it cannot say "I don't know"</text>
      </g>
      <g style={fx("ld-pop", 0.35)}>
        <rect x={264} y={18} width={220} height={124} rx={12} fill="#f7f3ff" stroke={EDGE} strokeWidth={2} strokeDasharray="6 5" />
        <text x={374} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>A CHATBOT: A DIFFERENT MACHINE</text>
        <text x={290} y={68} fontSize={20}>💬</text>
        <rect x={320} y={52} width={150} height={28} rx={10} fill={PAPER} stroke={EDGE} strokeWidth={2} />
        <text x={395} y={71} textAnchor="middle" fontSize={11} fontWeight="700" fill={INK}>"I'm not sure."</text>
        <text x={374} y={104} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>makes sentences; can be wrong,</text>
        <text x={374} y={122} textAnchor="middle" fontSize={11} fontWeight="800" fill={INK}>unsure, or say it does not know</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={178} text="a chatbot is not this sorter: check its answers too" fs={12} /></g>
    </D>
  );
}
function ElseShelfFix() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={16} y={18} width={290} height={110} rx={12} fill="#faf8ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={161} y={36} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>THE SOMETHING ELSE SHELF</text>
        {(["fridge", "📺", "boxy", "boxy", "boxy"] as Shape[]).map((s, i) => <SCard key={i} x={28 + i * 55} y={48} s={46} shape={s} tone={i >= 2 ? COVER_RED : undefined} />)}
        <text x={216} y={118} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>three clear robots, wrong shelf</text>
      </g>
      <Flow d="M 312 72 L 356 72" tone={OPEN_GREEN} delay={0.4} />
      <g style={fx("ld-pop", 0.5)}><Bucket x={366} y={40} w={118} h={70} glyph="🤖" label="Robot" tone={OPEN_GREEN} /></g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={164} text="move only the robots back, teach, then check" fs={12} /></g>
    </D>
  );
}
function GhostJournal() {
  const rows = [{ g: "📮", a: "Robot" }, { g: "⚽", a: "Donut" }, { g: "🏠", a: "Robot" }, { g: "🤖", a: "Robot" }];
  return (
    <D h={216}>
      <g style={fx("ld-rise", 0)}>
        {["drawing", "Hatch said", "your check", "why?"].map((h, i) => <text key={h} x={[50, 160, 280, 410][i]} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{h}</text>)}
      </g>
      {rows.map((r, i) => {
        const wrong = r.g !== "🤖";
        return (
          <g key={i} style={fx("ld-pop", 0.15 + i * 0.1)}>
            <Card x={30} y={24 + i * 42} s={36} glyph={r.g} />
            <text x={160} y={47 + i * 42} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>{r.a}</text>
            <text x={280} y={47 + i * 42} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={wrong ? COVER_RED : OPEN_GREEN}>{wrong ? "different" : "matches"}</text>
            <text x={410} y={47 + i * 42} textAnchor="middle" fontSize={11} fontWeight="800" fill={wrong ? BLOCK_PURPLE : MUTED}>{wrong ? "write a reason" : "—"}</text>
          </g>
        );
      })}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={206} text="every wrong name goes in the journal, with a reason" fs={12} /></g>
    </D>
  );
}

/* L8 */
function GhostMapTray() {
  const tray = ["🚀", "🚀", "🤖", "🤖", "🍩", "🍩", "📮", "⚽", "🏠"];
  const names = ["Rocket", "Robot", "Donut", "Else"];
  return (
    <D h={210}>
      <g style={fx("ld-pop", 0)}>
        <text x={110} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>THE GHOST MAP TRAY: 9 DRAWINGS</text>
        {tray.map((g, i) => <Card key={i} x={30 + (i % 3) * 58} y={26 + Math.floor(i / 3) * 52} s={44} glyph={g} />)}
      </g>
      <Flow d="M 214 100 L 252 100" delay={0.35} />
      <g style={fx("ld-rise", 0.45)}>
        <text x={370} y={16} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>HATCH SAID →</text>
        {names.map((n, c) => <text key={n} x={322 + c * 44} y={34} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {names.map((n, r) => <text key={n} x={296} y={58 + r * 36} textAnchor="end" fontSize={9.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {names.map((_, r) => names.map((__, c) => <rect key={`${r}${c}`} x={302 + c * 44} y={42 + r * 36} width={40} height={30} rx={7} fill={r === c ? "#ecfdf3" : "#f7f5fd"} stroke={r === c ? "#bbf7d0" : EDGE} strokeWidth={2} />))}
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={202} text="run YOUR Hatch, check each answer, then open every mistake" fs={11.5} /></g>
    </D>
  );
}
function PaperGridNine({ biggest }: { biggest?: boolean }) {
  // nine result cards: counts sum to nine; one off-diagonal square holds 2
  const names = ["Rocket", "Robot", "Donut"];
  const m = [[2, 1, 0], [2, 1, 0], [0, 0, 3]];
  return (
    <D h={216}>
      <g style={fx("ld-pop", 0)}>
        <text x={110} y={16} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>NINE RESULT CARDS</text>
        {[["🚀", "R"], ["🚀", "R"], ["🚀", "Rb"], ["🤖", "R"], ["🤖", "R"], ["🤖", "Rb"], ["🍩", "D"], ["🍩", "D"], ["🍩", "D"]].map(([g], i) => (
          <Card key={i} x={24 + (i % 3) * 58} y={26 + Math.floor(i / 3) * 52} s={44} glyph={g} />
        ))}
      </g>
      <g style={fx("ld-rise", 0.4)}>
        <text x={370} y={16} textAnchor="middle" fontSize={10} fontWeight="800" fill={MUTED}>HATCH SAID →</text>
        {names.map((n, c) => <text key={n} x={320 + c * 50} y={34} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {names.map((n, r) => <text key={n} x={292} y={64 + r * 44} textAnchor="end" fontSize={10.5} fontWeight="800" fill={MUTED}>{n}</text>)}
        {m.map((row, r) => row.map((n, c) => {
          const diag = r === c;
          const big = biggest && r === 1 && c === 0;
          return (
            <g key={`${r}${c}`}>
              <rect x={298 + c * 50} y={44 + r * 44} width={44} height={36} rx={8} fill={diag ? "#ecfdf3" : n ? "#fff4e5" : "#f7f5fd"} stroke={big ? COVER_RED : diag ? "#bbf7d0" : n ? LOOP_ORANGE : EDGE} strokeWidth={big ? 3.4 : 2} />
              <text x={320 + c * 50} y={68 + r * 44} textAnchor="middle" fontSize={14} fontWeight="900" fill={n ? INK : MUTED}>{n}</text>
            </g>
          );
        }))}
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={206} text={biggest ? "the biggest shaded square (2 robots named Rocket): look there first" : "place all nine, then count each square: 2+1+2+1+3 = 9"} fs={11.5} /></g>
    </D>
  );
}
function MixedReport() {
  const runs = [{ t: "Run A · version 2", s: "5 of 9", bad: "different version" }, { t: "Run B · version 3", s: "5 of 9", bad: "" }, { t: "Run B again", s: "5 of 9", bad: "counted twice" }];
  return (
    <D h={206}>
      {runs.map((r, i) => (
        <g key={i} style={fx("ld-pop", i * 0.15)}>
          <rect x={16} y={14 + i * 44} width={250} height={36} rx={10} fill={r.bad ? "#fdf2f2" : "#ecfdf3"} stroke={r.bad ? COVER_RED : OPEN_GREEN} strokeWidth={2} />
          <text x={30} y={37 + i * 44} fontSize={11.5} fontWeight="800" fill={INK}>{r.t}: {r.s}</text>
          {r.bad && <text x={256} y={37 + i * 44} textAnchor="end" fontSize={10} fontWeight="800" fill={COVER_RED}>✗ {r.bad}</text>}
        </g>
      ))}
      <g style={fx("ld-rise", 0.5)}>
        <text x={380} y={40} textAnchor="middle" fontSize={11} fontWeight="800" fill={COVER_RED}>the practice report:</text>
        <text x={380} y={62} textAnchor="middle" fontSize={15} fontWeight="900" fill={COVER_RED}>"15 of 27"</text>
        <Flow d="M 380 76 L 380 100" delay={0.6} tone={OPEN_GREEN} />
        <text x={380} y={124} textAnchor="middle" fontSize={15} fontWeight="900" fill={OPEN_GREEN}>5 of 9</text>
        <text x={380} y={142} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={OPEN_GREEN}>one version, one run, once</text>
      </g>
      <g style={fx("ld-rise", 0.8)}><Caption cx={250} y={188} text="keep only the rows that belong in ONE report, then rebuild the totals" fs={11.5} /></g>
    </D>
  );
}

/** A repair tray that guided a change, and a fresh tray for the report. The
 *  counts and names are passed in, so each lesson's picture states its own. */
function FamiliarFresh({ familiar, fresh, familiarLabel, freshLabel, caption }: { familiar: string[]; fresh: string[]; familiarLabel: string; freshLabel: string; caption: string }) {
  // Up to five cards a row, so a nine-card tray stays readable.
  const tray = (cards: string[], x0: number, tilt: boolean) => cards.map((g, i) => {
    const row = Math.floor(i / 5), inRow = Math.min(5, cards.length - row * 5);
    const x = x0 + 113 - (inRow * 38 - 4) / 2 + (i % 5) * 38;
    return <Card key={i} x={x} y={46 + row * 38} s={34} glyph={g} tilt={tilt ? (i % 2 ? 6 : -6) : 0} />;
  });
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={16} y={20} width={226} height={134} rx={12} fill="#fef3c7" stroke={LOOP_ORANGE} strokeWidth={2.2} />
        <text x={129} y={38} textAnchor="middle" fontSize={10} fontWeight="800" fill={LOOP_ORANGE}>{familiarLabel}</text>
        {tray(familiar, 16, false)}
        <text x={129} y={144} textAnchor="middle" fontSize={11} fontWeight="800" fill={LOOP_ORANGE}>familiar: a repair check</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={258} y={20} width={226} height={134} rx={12} fill="#e8f7ec" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={371} y={38} textAnchor="middle" fontSize={10} fontWeight="800" fill={OPEN_GREEN}>{freshLabel}</text>
        {tray(fresh, 258, true)}
        <text x={371} y={144} textAnchor="middle" fontSize={11} fontWeight="800" fill={OPEN_GREEN}>fresh: for the report</text>
      </g>
      <g style={fx("ld-rise", 0.6)}><Caption cx={250} y={186} text={caption} fs={12} /></g>
    </D>
  );
}
const MAP9 = ["🚀", "🚀", "🤖", "🤖", "🍩", "🍩", "📮", "⚽", "🏠"];
const FamiliarFreshMap = () => <FamiliarFresh familiar={MAP9} fresh={MAP9} familiarLabel="GHOST MAP TRAY: 9, GUIDED THE REPAIR" freshLabel="FRESH TRAY: 9 NEW, SAME MIX" caption="repair or keep, compare item by item, then a fresh tray for the report" />;
const FamiliarFreshVisitor = () => <FamiliarFresh familiar={["🚀", "🤖", "🍩"]} fresh={MAP9} familiarLabel="THE 3 VISITOR DRAWINGS" freshLabel="EXHIBIT TRAY: 9 NEW DRAWINGS" caption="after a change: the visitor's drawings as a repair check, fresh ones for the report" />;

/* L9 */
function ExhibitParts({ parts, caption }: { parts: { icon: string; t: string; s: string }[]; caption: string }) {
  const w = 460 / parts.length;
  return (
    <D h={190}>
      {parts.map((p, i) => (
        <g key={p.t} style={fx("ld-pop", i * 0.18)}>
          <rect x={20 + i * w + 4} y={24} width={w - 8} height={104} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2} />
          <text x={20 + i * w + w / 2} y={62} textAnchor="middle" fontSize={26}>{p.icon}</text>
          <text x={20 + i * w + w / 2} y={92} textAnchor="middle" fontSize={11.5} fontWeight="900" fill={BLOCK_PURPLE}>{p.t}</text>
          <text x={20 + i * w + w / 2} y={112} textAnchor="middle" fontSize={9.5} fontWeight="800" fill={MUTED}>{p.s}</text>
          {i < parts.length - 1 && <text x={20 + (i + 1) * w} y={80} textAnchor="middle" fontSize={16} fontWeight="900" fill={BLOCK_PURPLE}>›</text>}
        </g>
      ))}
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={164} text={caption} fs={12} /></g>
    </D>
  );
}
const ExhibitThree = () => <ExhibitParts caption="the report must test the version on display"
  parts={[{ icon: "🃏", t: "collection", s: "the cards you taught" }, { icon: "🤖", t: "version", s: "what teaching made" }, { icon: "📋", t: "report", s: "a test of THAT version" }]} />;
const ExhibitFour = () => <ExhibitParts caption="all four from your saved work, nothing made up"
  parts={[{ icon: "🤖", t: "version", s: "on display" }, { icon: "📋", t: "report", s: "its tray and score" }, { icon: "🎪", t: "visitor test", s: "who drew it" }, { icon: "✍️", t: "limit", s: "one honest line" }]} />;
function StaleExhibitPic() {
  return (
    <D h={190}>
      <g style={fx("ld-pop", 0)}>
        <rect x={30} y={20} width={180} height={104} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.4} />
        <text x={120} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={BLOCK_PURPLE}>ON DISPLAY</text>
        <HatchBot x={92} y={50} s={0.9} />
        <text x={120} y={118} textAnchor="middle" fontSize={12} fontWeight="900" fill={INK}>version 3</text>
      </g>
      <g style={fx("ld-pop", 0.3)}>
        <rect x={290} y={20} width={180} height={104} rx={12} fill={PAPER} stroke={COVER_RED} strokeWidth={2.4} />
        <text x={380} y={40} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={COVER_RED}>REPORT PINNED BESIDE IT</text>
        <text x={380} y={74} textAnchor="middle" fontSize={12} fontWeight="900" fill={INK}>version 2</text>
        <text x={380} y={96} textAnchor="middle" fontSize={11} fontWeight="700" fill={MUTED}>Ghost Map tray</text>
      </g>
      <g style={fx("ld-rise", 0.5)}><text x={250} y={78} textAnchor="middle" fontSize={22} fontWeight="900" fill={COVER_RED}>≠</text></g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={164} text="the version on display and the version in the report must be the same" fs={12} /></g>
    </D>
  );
}
function KeepOrChange() {
  return (
    <D h={206}>
      <g style={fx("ld-pop", 0)}>
        <rect x={180} y={10} width={140} height={34} rx={10} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
        <text x={250} y={32} textAnchor="middle" fontSize={11.5} fontWeight="800" fill={INK}>the visitor test result</text>
      </g>
      <Flow d="M 220 46 L 130 76" delay={0.25} tone={OPEN_GREEN} />
      <Flow d="M 280 46 L 370 76" delay={0.25} tone={BLOCK_PURPLE} />
      <g style={fx("ld-pop", 0.35)}>
        <rect x={20} y={80} width={220} height={78} rx={12} fill="#ecfdf3" stroke={OPEN_GREEN} strokeWidth={2.2} />
        <text x={130} y={102} textAnchor="middle" fontSize={12} fontWeight="900" fill={OPEN_GREEN}>KEEP</text>
        <text x={130} y={122} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>same version</text>
        <text x={130} y={140} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>its report stays current</text>
      </g>
      <g style={fx("ld-pop", 0.45)}>
        <rect x={260} y={80} width={220} height={78} rx={12} fill="#f7f3ff" stroke={BLOCK_PURPLE} strokeWidth={2.2} />
        <text x={370} y={102} textAnchor="middle" fontSize={12} fontWeight="900" fill={BLOCK_PURPLE}>CHANGE</text>
        <text x={370} y={122} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>a new version</text>
        <text x={370} y={140} textAnchor="middle" fontSize={10.5} fontWeight="800" fill={INK}>needs new checks and a report</text>
      </g>
      <g style={fx("ld-rise", 0.7)}><Caption cx={250} y={192} text="keeping it is allowed, if the evidence says so" fs={12} /></g>
    </D>
  );
}
const VisitorTestPic = () => <NameFirst who="A VISITOR (OR THE PRACTICE SET): NAME FIRST, THEN DRAW" steps={["name", "draw", "seal", "predict", "check"]} />;

/* ─── live: the child's own saved evidence ───────────────────────────────── */

function useHatchWorld(): HatchWorld {
  const projects = useStore((s) => s.projects);
  const carry = useStore((s) => s.blipCarry);
  return useMemo(() => resolveHatchWorld(hatchRows(projects, carry), HATCH_CLASS_ORDER as unknown as string[]), [projects, carry]);
}

const urlCache = new Map<string, string>();
function thumbUrl(b64: string): string {
  const hit = urlCache.get(b64);
  if (hit) return hit;
  if (typeof document === "undefined") return "";
  const px = unpackPixels(b64);
  const cv = document.createElement("canvas");
  cv.width = 32; cv.height = 32;
  const ctx = cv.getContext("2d");
  if (!ctx) return "";
  const img = ctx.createImageData(32, 32);
  for (let i = 0; i < px.length; i++) {
    const v = Math.round(255 - px[i] * 225);
    img.data[i * 4] = v; img.data[i * 4 + 1] = v; img.data[i * 4 + 2] = Math.min(255, v + 10); img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  const url = cv.toDataURL();
  urlCache.set(b64, url);
  return url;
}
function SvgThumb({ x, y, s = 40, b64 }: { x: number; y: number; s?: number; b64: string }) {
  return (
    <g>
      <rect x={x - 2} y={y - 2} width={s + 4} height={s + 4} rx={7} fill={PAPER} stroke={EDGE} strokeWidth={2} />
      <image href={thumbUrl(b64)} x={x} y={y} width={s} height={s} style={{ imageRendering: "pixelated" }} />
    </g>
  );
}

/* SVG text never wraps on its own: a long saved line (a chosen watch-out, a
 * limit) ran off the card and was cut mid-word (L5 parent line, 2026-10-13).
 * Every evidence line is wrapped at word boundaries to the card's width, and
 * the picture grows to hold all of it. Nothing is ever truncated. */
const measureCache = new Map<string, number>();
let measureCtx: CanvasRenderingContext2D | null | undefined;
/** Width of `text` at `fs` in viewBox units (bold, the page's font). Uses the
 *  real font when a canvas is available; otherwise a deliberately wide
 *  estimate, so a fallback can only wrap early, never overflow. */
export function textWidth(text: string, fs: number): number {
  const key = `${fs}|${text}`;
  const hit = measureCache.get(key);
  if (hit !== undefined) return hit;
  if (measureCtx === undefined) {
    try {
      measureCtx = typeof document !== "undefined" ? document.createElement("canvas").getContext("2d") : null;
    } catch { measureCtx = null; }
  }
  let w = text.length * fs * 0.62;
  if (measureCtx) {
    const family = typeof getComputedStyle === "function" && document.body ? getComputedStyle(document.body).fontFamily : "sans-serif";
    measureCtx.font = `700 ${fs}px ${family || "sans-serif"}`;
    const m = measureCtx.measureText(text).width;
    if (m > 0) w = m * 1.06; // a small margin for hinting differences
  }
  measureCache.set(key, w);
  return w;
}
const wrapLines = (lines: string[], fs: number, maxW: number) => wrapWith(lines, fs, maxW, textWidth);

function Lines({ x, y, lines, fs = 12, color = INK, anchor = "start" }: { x: number; y: number; lines: string[]; fs?: number; color?: string; anchor?: "start" | "middle" }) {
  return <text x={x} y={y} fontSize={fs} fontWeight="700" fill={color} textAnchor={anchor}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? fs * 1.35 : 0}>{l}</tspan>)}</text>;
}

/** The recap's "answer with your actual evidence" picture. */
function MyEvidence({ projectId }: { projectId?: string }) {
  const world = useHatchWorld();
  const ev = evidenceFor(world, projectId ?? "");
  const fs = 15;
  const lines = wrapLines(ev.lines, fs, 500 - 2 * 20);
  return (
    <D h={Math.max(206, 104 + (lines.length - 1) * fs * 1.35 + 22)}>
      <HatchBot x={14} y={20} mood={ev.empty ? "blank" : "happy"} s={0.9} />
      {ev.thumbs.map((b, i) => <SvgThumb key={i} x={86 + i * 60} y={16} s={48} b64={b} />)}
      {!ev.thumbs.length && ev.empty && <text x={90} y={46} fontSize={11.5} fontWeight="700" fill={MUTED}>(your saved cards appear here)</text>}
      <Lines x={20} y={104} lines={lines} fs={fs} color={ev.empty ? MUTED : INK} />
    </D>
  );
}

/** One parent-facing sentence, built only from what was recorded. */
function ParentLine({ projectId }: { projectId?: string }) {
  const world = useHatchWorld();
  const ev = evidenceFor(world, projectId ?? "");
  const fs = 14.5;
  const lines = wrapLines(ev.parent, fs, 472 - 2 * 16);
  const cardH = Math.max(96, 62 - 14 + (lines.length - 1) * fs * 1.35 + 26);
  return (
    <D h={Math.max(140, cardH + 44)}>
      <rect x={14} y={14} width={472} height={cardH} rx={14} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
      <text x={30} y={36} fontSize={10.5} fontWeight="800" fill={MUTED}>FOR SOMEONE AT HOME</text>
      <Lines x={30} y={62} lines={lines} fs={fs} color={ev.empty ? MUTED : INK} />
    </D>
  );
}

export const HATCH_DIAGRAMS: Record<string, ComponentType<{ projectId?: string }>> = {
  "hatch-example-name": ExampleName,
  "hatch-nearest": Nearest,
  "hatch-one-result": OneResult,
  "hatch-one-run": OneRun,
  "hatch-test-not-teach": TestNotTeach,
  "hatch-paper-sort-l1": PaperSortL1,
  "hatch-collection": Collection,
  "hatch-same-name-varied": SameNameVaried,
  "hatch-mixed-pile": MixedPile,
  "hatch-paper-sort-l2": PaperSortL2,
  "hatch-copies-vs-forms": CopiesVsForms,
  "hatch-different-body": DifferentBody,
  "hatch-teach-vs-test": TeachVsTest,
  "hatch-count-of": CountOf,
  "hatch-result-row": ResultRow,
  "hatch-envelope": Envelope,
  "hatch-familiar-vs-fresh": FamiliarVsFresh,
  "hatch-capabilities": Capabilities,
  "hatch-my-evidence": MyEvidence,
  "hatch-parent-line": ParentLine,
  "hatch-close-not-true": CloseNotTrue,
  "hatch-three-names": ThreeNames,
  "hatch-else-limits": ElseLimits,
  "hatch-grid-from-rows": GridFromRows,
  "hatch-report-belongs": ReportBelongs,
  "hatch-same-total": SameTotal,
  "hatch-honest-demo": HonestDemo,
  "hatch-eye-voice": EyeVoice,
  // beat-specific pictures (2026-10-13 picture-to-word pass)
  "hatch-wrong-name-travels": WrongNameTravels,
  "hatch-lab-hatch": LabHatch,
  "hatch-same-name-three-forms": SameNameThreeForms,
  "hatch-paper-sort-l2-named": PaperSortL2Named,
  "hatch-queue": () => <Queue />,
  "hatch-queue-unclear": () => <Queue unclear />,
  "hatch-four-or-three": FourOrThree,
  "hatch-envelope-open": EnvelopeOpen,
  "hatch-same-six-two-versions": SameSixTwoVersions,
  "hatch-four-of-four-fix": FourOfFourFix,
  "hatch-swap-hands": SwapHands,
  "hatch-other-hand": OtherHand,
  "hatch-two-hands": () => <TwoHands />,
  "hatch-round-to-rocket": RoundToRocket,
  "hatch-round-after-teach": RoundAfterTeach,
  "hatch-copy-not-new": () => <CopyNotNew />,
  "hatch-crop-not-new": () => <CopyNotNew crop />,
  "hatch-name-first": () => <NameFirst who="A PARTNER (OR THE TOWN SET): NAME FIRST, THEN DRAW" steps={["name", "draw", "seal", "predict", "run"]} />,
  "hatch-ten-boxy": () => <ManyCopies many="boxy" missing="round" who="THE SHELF" />,
  "hatch-ten-round": () => <ManyCopies many="round" missing="boxy" who="A FULL ROBOT SHELF" />,
  "hatch-side-effect": SideEffect,
  "hatch-check-both": CheckBoth,
  "hatch-fill-gap": FillGap,
  "hatch-tag-swap": TagSwap,
  "hatch-check-before-blame": CheckBeforeBlame,
  "hatch-practice-copy": PracticeCopy,
  "hatch-junk-closest": JunkClosest,
  "hatch-one-change": OneChange,
  "hatch-three-rows": ThreeRows,
  "hatch-more-not-repair": MoreNotRepair,
  "hatch-two-styles": TwoStyles,
  "hatch-style-scores": StyleScoresTable,
  "hatch-style-uneven": StyleUneven,
  "hatch-style-count-boxy": StyleCountBoxy,
  "hatch-style-total-hides": StyleTotalHides,
  "hatch-style-tray": StyleTray,
  "hatch-shelf-vs-score": ShelfVsScore,
  "hatch-closest-not-vote": ClosestNotVote,
  "hatch-check-both-styles": CheckBothStyles,
  "hatch-two-right": TwoRight,
  "hatch-four-trays": FourTrays,
  "hatch-belt-check": BeltCheck,
  "hatch-chatbot-different": ChatbotDifferent,
  "hatch-else-shelf-fix": ElseShelfFix,
  "hatch-ghost-journal": GhostJournal,
  "hatch-ghost-map-tray": GhostMapTray,
  "hatch-paper-grid-nine": () => <PaperGridNine />,
  "hatch-grid-biggest": () => <PaperGridNine biggest />,
  "hatch-mixed-report": MixedReport,
  "hatch-familiar-vs-fresh-map": FamiliarFreshMap,
  "hatch-familiar-vs-fresh-visitor": FamiliarFreshVisitor,
  "hatch-exhibit-parts": ExhibitThree,
  "hatch-exhibit-four": ExhibitFour,
  "hatch-stale-exhibit": StaleExhibitPic,
  "hatch-keep-or-change": KeepOrChange,
  "hatch-visitor-test": VisitorTestPic,
};

