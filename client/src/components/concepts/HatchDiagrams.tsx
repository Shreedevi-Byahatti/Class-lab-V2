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
import { hatchReport } from "@/lib/hatch/evidence";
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
        {["🧊", "📺", "🎁", "🪑"].map((g, i) => <Card key={i} x={34 + i * 48} y={56} s={40} glyph={g} />)}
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

function Lines({ x, y, lines, fs = 12, color = INK, anchor = "start" }: { x: number; y: number; lines: string[]; fs?: number; color?: string; anchor?: "start" | "middle" }) {
  return <text x={x} y={y} fontSize={fs} fontWeight="700" fill={color} textAnchor={anchor}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? fs * 1.35 : 0}>{l}</tspan>)}</text>;
}

type Evidence = { lines: string[]; thumbs: string[]; empty: boolean; parent: string[] };

function evidenceFor(world: HatchWorld, lessonId: string): Evidence {
  const here = (lid: string) => lid === lessonId;
  const learnerHere = [...world.cards.values()].filter((c) => here(c.lessonId) && c.source === "learner" && !c.removed);
  const teachHere = learnerHere.filter((c) => c.intent === "teach");
  const model = world.latestModel;
  const v = model ? modelNumber(world, model.id) : 0;
  const runsHere = world.runs.filter((r) => here(r.lessonId));
  const lastRun = runsHere[runsHere.length - 1];
  const thumbs = (lessonId.includes("l3") ? learnerHere.filter((c) => c.intent === "test") : teachHere).slice(-6).map((c) => c.b64);
  const lines: string[] = [];
  const parent: string[] = [];
  if (lessonId.includes("l1")) {
    if (!teachHere.length) return { lines: ["No cards saved in this lesson on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const j = lastRun?.items[0];
    lines.push(`You drew and named ${teachHere.length} teaching card${teachHere.length === 1 ? "" : "s"}.`);
    lines.push(v ? `My Hatch is saved as version ${v}.` : "My Hatch is not taught yet.");
    if (j) lines.push(`You checked one new drawing: it said ${NAME[j.predicted ?? ""] ?? "nothing"}, you said "${j.judgment === "matches" ? "matches" : j.judgment === "different" ? "different" : "not sure"}".`);
    parent.push(`Today your child drew and named ${teachHere.length} card${teachHere.length === 1 ? "" : "s"},`, `taught My Hatch${v ? ` (version ${v})` : ""}${j ? " and checked one prediction." : ". The check is still to do."}`);
  } else if (lessonId.includes("l2")) {
    const per = (k: string) => world.teaching.filter((c) => c.currentLabel === k).length;
    const aside = world.excluded.filter((c) => here(c.lessonId));
    const crew = world.teaching.some((c) => c.source === "prepared");
    if (!world.teaching.length) return { lines: ["No collection saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    lines.push(`Your collection: ${per("rocket")} rockets, ${per("robot")} robots, ${per("donut")} donuts.`);
    lines.push(aside.length ? `You set ${aside.length} aside: "${aside[0].excludeReason ?? "no reason saved"}".` : "Nothing set aside yet.");
    lines.push(v ? `Taught as version ${v}${crew ? ", with crew cards marked." : "."}` : "Not taught yet.");
    parent.push(`Today your child chose which drawings to teach`, `and set ${aside.length} aside with a reason${crew ? " (some cards came from the crew)." : "."}`);
  } else if (lessonId === "blip-l9-drop-day") {
    // My Exhibit, from the saved exhibit note only. An exhibit for an older
    // version is history and is said to be.
    const ex = world.notes.filter((n) => n.lessonId === lessonId && n.kind === "exhibit").slice(-1)[0];
    if (!ex) return { lines: ["No exhibit saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const d = ex.data as { version: number; matched: number; tested: number; decision: string; observation: string };
    const current = ex.modelId === model?.id;
    lines.push(`My Exhibit: version ${d.version}, ${d.matched} of ${d.tested} matched${current ? "." : " (history now)."}`);
    lines.push(d.decision.startsWith("changed") ? "You changed it, then checked it again." : "You kept it as it was.");
    // The app knows a partner pseudonym was picked, not who really drew.
    lines.push(d.observation.startsWith("Solo") ? "Visitor test: solo practice, labelled." : "Visitor test: a partner's drawings.");
    parent.push(`Today your child showed My Hatch (version ${d.version}):`, `${d.matched} of ${d.tested} matched, with its limits said out loud.`);
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l8-ghost-map") {
    // The current report (its version, tray and run) and the grid read. A
    // report on an older version is history and is said to be.
    const notes = world.notes.filter((n) => n.lessonId === lessonId);
    const rep = notes.filter((n) => n.kind === "report").slice(-1)[0];
    const read = notes.filter((n) => n.kind === "grid-read").slice(-1)[0];
    const fix = world.labs.filter((x) => x.lessonId === lessonId && x.kind === "report-fix").slice(-1)[0]?.data as { fixed: string } | undefined;
    if (!rep && !read) return { lines: ["No Ghost Map or report saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const current = !!rep && rep.modelId === model?.id;
    const r = rep?.data as { matched: number; tested: number; labels: string[] } | undefined;
    if (rep && r) {
      lines.push(`Report: version ${modelNumber(world, rep.modelId!)}, ${r.matched} of ${r.tested} matched${current ? "." : " (history now)."}`);
      lines.push(`Watch out: ${r.labels[0]}.`);
    } else lines.push("Report: not saved yet.");
    // Short, fixed lines per saved choice: these SVG lines do not wrap.
    const READ_LINE: Record<string, string> = {
      "closer-example": "Grid: a mistake traced to a closer example.",
      "never-taught": "Grid: outside objects took its closest name.",
      sample: "Grid: every scored drawing matched; a small tray.",
    };
    lines.push(read ? READ_LINE[read.choice ?? ""] ?? "Grid: read and explained." : "Grid: not read yet.");
    lines.push(fix ? `Practice report fixed: ${fix.fixed}.` : "Practice report: not fixed yet.");
    parent.push(`Today your child made a report for My Hatch${rep ? ` (version ${modelNumber(world, rep.modelId!)})` : ""}`, r ? `with ${r.matched} of ${r.tested} matched and two watch-outs.` : "and is still finishing it.");
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l7-ghosts") {
    // The Ghost Journal and the limit note are the child's own records.
    const notes = world.notes.filter((n) => n.lessonId === lessonId);
    const journal = notes.filter((n) => n.kind === "journal");
    const limit = notes.filter((n) => n.kind === "limit").slice(-1)[0];
    const tray = world.labs.filter((x) => x.lessonId === lessonId && x.kind === "ghost-tray").slice(-1)[0];
    const elseTaught = !!model && model.classOrder.includes("else");
    if (!journal.length && !limit && !tray) return { lines: ["No Ghost Journal saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    lines.push(tray ? "Lab Hatch: a close match still gave the mailbox the wrong name." : "Lab tray: not done yet.");
    const versions = new Set(journal.map((n) => n.modelId)).size;
    lines.push(`Ghost Journal: ${journal.length} wrong name${journal.length === 1 ? "" : "s"}${versions > 1 ? `, on ${versions} versions` : ""}.`);
    lines.push(elseTaught ? `My Hatch version ${v} has a Something Else name.` : `My Hatch version ${v} has three names.`);
    lines.push(limit ? `Limit: ${String((limit.data as { label: string }).label).slice(0, 50)}${String((limit.data as { label: string }).label).length > 50 ? "..." : ""}` : "Limit note: not saved yet.");
    parent.push(`Today your child tested My Hatch on things it was never taught`, `and wrote down ${journal.length} wrong name${journal.length === 1 ? "" : "s"}${limit ? " and one honest limit." : "."}`);
    return { lines, thumbs: [...new Set(journal.map((n) => n.cardId ?? ""))].map((id) => world.cards.get(id)?.b64 ?? "").filter(Boolean).slice(0, 5), empty: false, parent };
  } else if (lessonId === "blip-l6-unfair") {
    // Per-style results from the saved audit; prepared cases named as practice.
    const lab = (kind: string) => world.labs.filter((x) => x.lessonId === lessonId && x.kind === kind).slice(-1)[0]?.data as Record<string, unknown> | undefined;
    const audit = lab("style-audit-note") as { before: Record<string, { m: number; t: number }>; after: Record<string, { m: number; t: number }> | null; gap: boolean; note: string } | undefined;
    const kase = lab("style-case") as { weaker: string } | undefined;
    const dash = lab("dashboard-fix") as unknown;
    if (!audit) return { lines: ["No style audit saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const fmt = (o: Record<string, { m: number; t: number }>) => Object.entries(o).map(([g, s]) => `${g === "boxy" ? "boxy" : "round"} ${s.m} of ${s.t}`).join(", ");
    lines.push(`My Hatch on the style tray: ${fmt(audit.before)}.`);
    lines.push(audit.after ? `After your example, same tray: ${fmt(audit.after)}.` : "No gap seen on these drawings.");
    lines.push(`Practice: ${kase ? `${kase.weaker === "boxy" ? "boxy" : "round"} robots missed` : "case not done"}${dash ? "; dashboard fixed." : "."}`);
    parent.push(`Today your child scored each drawing style on its own:`, `${fmt(audit.after ?? audit.before)}, on these drawings.`);
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l5-break-it") {
    // Everything here is a practice copy; the lines say so and read only labs facts.
    const lab = (kind: string) => world.labs.filter((x) => x.lessonId === lessonId && x.kind === kind).slice(-1)[0]?.data as Record<string, unknown> | undefined;
    const sab = lab("sabotage") as { damaged: { from: string; to: string }; before: { got: string }[]; after: { got: string }[] } | undefined;
    const rep = lab("sabotage-report") as { reason: string; copyFate: string; watchOut: string; myHatch: { sameAsCopy: boolean } } | undefined;
    const junk = lab("junk-fix") as { after: { check: string } } | undefined;
    if (!sab) return { lines: ["No practice copy broken on this screen yet."], thumbs: [], empty: true, parent: ["No saved work to describe yet."] };
    const changed = sab.after.filter((a, i) => a.got !== sab.before[i].got).length;
    // Short lines: these SVG text lines do not wrap (a long one ran off the card).
    lines.push(`Practice copy: a ${NAME[sab.damaged.from] ?? sab.damaged.from} card renamed ${NAME[sab.damaged.to] ?? sab.damaged.to}.`);
    lines.push(changed ? `${changed} test answer${changed === 1 ? "" : "s"} changed.` : "No test answer changed.");
    lines.push(junk ? `Junk removed: the rocket reads ${NAME[junk.after.check] ?? junk.after.check}.` : "Junk repair: not done yet.");
    lines.push(rep ? `Copy ${rep.copyFate === "discard" ? "discarded" : "kept"}. My Hatch ${rep.myHatch.sameAsCopy ? "unchanged" : "never touched by it"}.` : "Report: not saved yet.");
    parent.push(`Today your child broke a PRACTICE copy on purpose:`, `${changed ? `${changed} answer${changed === 1 ? "" : "s"} changed` : "no answer changed"}${rep ? `, and they noted "${rep.watchOut}".` : "."}`);
    return { lines, thumbs: [], empty: false, parent };
  } else if (lessonId === "blip-l4-new-eyes") {
    // Whose drawings, always: a partner (pseudonym) or the prepared town set.
    const setOf = (r: (typeof runsHere)[number]) => world.testSets.find((s) => s.id === r.testSetId);
    const check = runsHere.filter((r) => setOf(r)?.role === "check");
    const fresh = runsHere.filter((r) => setOf(r)?.role === "fresh");
    if (!check.length) return { lines: ["No other-hands test saved on this screen yet."], thumbs: [], empty: true, parent: ["No saved test to describe yet."] };
    const who = (r: (typeof runsHere)[number]) => (setOf(r)?.name.split(": ")[1] ?? "another artist");
    const first = hatchReport(world, check[0].id)!;
    const last = hatchReport(world, check[check.length - 1].id)!;
    const fr = fresh.length ? hatchReport(world, fresh[fresh.length - 1].id) : null;
    const town = who(check[0]) === "the town set";
    lines.push(`${town ? "The town set (prepared)" : who(check[0])}: ${first.matched} out of ${first.tested} matched on version ${modelNumber(world, check[0].modelId)}.`);
    if (check.length > 1 && last.modelVersion !== first.modelVersion) lines.push(`After your change, version ${modelNumber(world, check[check.length - 1].modelId)}: ${last.matched} out of ${last.tested} (a repair check).`);
    lines.push(fr ? `Fresh other-hands check: ${fr.matched} out of ${fr.tested}${fr.claim === "fresh" ? "." : " (prepared, not a fresh test)."}` : "Fresh other-hands check: not done.");
    parent.push(`Today your child tested My Hatch on ${town ? "prepared town drawings" : "a partner's drawings"}:`, `${first.matched} out of ${first.tested} matched${fr ? `, then ${fr.matched} out of ${fr.tested} on new ones.` : "."}`);
    return { lines, thumbs: [...new Set(check.flatMap((r) => r.items.map((i) => i.cardId)))].map((id) => world.cards.get(id)?.b64 ?? "").filter(Boolean).slice(0, 6), empty: false, parent };
  } else {
    const check = runsHere.filter((r) => world.testSets.find((s) => s.id === r.testSetId)?.role === "check");
    const fresh = runsHere.filter((r) => world.testSets.find((s) => s.id === r.testSetId)?.role === "fresh");
    if (!check.length) return { lines: ["No test log saved on this screen yet."], thumbs, empty: true, parent: ["No saved test to describe yet."] };
    const first = hatchReport(world, check[0].id)!;
    const last = hatchReport(world, check[check.length - 1].id)!;
    const fr = fresh.length ? hatchReport(world, fresh[fresh.length - 1].id) : null;
    lines.push(`Version ${modelNumber(world, check[0].modelId)}: ${first.matched} out of ${first.tested} matched.`);
    if (check.length > 1 && last.modelVersion !== first.modelVersion) lines.push(`Version ${modelNumber(world, check[check.length - 1].modelId)}: ${last.matched} out of ${last.tested} (a repair check).`);
    lines.push(fr ? `Fresh check: ${fr.matched} out of ${fr.tested}${fr.claim === "fresh" ? "." : " (not a fresh test)."}` : "Fresh check: not done yet.");
    parent.push(`Today your child tested My Hatch on drawings kept out of teaching:`, `${first.matched} out of ${first.tested}${fr ? `, and ${fr.matched} out of ${fr.tested} on a fresh check.` : ". The fresh check is still to do."}`);
  }
  return { lines, thumbs, empty: false, parent };
}

/** The recap's "answer with your actual evidence" picture. */
function MyEvidence({ projectId }: { projectId?: string }) {
  const world = useHatchWorld();
  const ev = evidenceFor(world, projectId ?? "");
  return (
    <D h={206}>
      <HatchBot x={14} y={20} mood={ev.empty ? "blank" : "happy"} s={0.9} />
      {ev.thumbs.map((b, i) => <SvgThumb key={i} x={86 + i * 60} y={16} s={48} b64={b} />)}
      {!ev.thumbs.length && ev.empty && <text x={90} y={46} fontSize={11.5} fontWeight="700" fill={MUTED}>(your saved cards appear here)</text>}
      <Lines x={20} y={104} lines={ev.lines} fs={15} color={ev.empty ? MUTED : INK} />
    </D>
  );
}

/** One parent-facing sentence, built only from what was recorded. */
function ParentLine({ projectId }: { projectId?: string }) {
  const world = useHatchWorld();
  const ev = evidenceFor(world, projectId ?? "");
  return (
    <D h={140}>
      <rect x={14} y={14} width={472} height={96} rx={14} fill="#faf8ff" stroke={EDGE} strokeWidth={2} />
      <text x={30} y={36} fontSize={10.5} fontWeight="800" fill={MUTED}>FOR SOMEONE AT HOME</text>
      <Lines x={30} y={62} lines={ev.parent} fs={14.5} color={ev.empty ? MUTED : INK} />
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
};

