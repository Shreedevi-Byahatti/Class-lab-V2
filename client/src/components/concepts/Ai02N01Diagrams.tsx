/**
 * AI02 N01 "Meet the guessing machine" (ai02-n01-guessing-machine): the lesson's coded pictures, made from the live
 * Lesson 1 parts (Sheet, Drawing, SlideTag, AiBox, HeadlineIdeas, Cols, Rows), so they look like the
 * live lesson, not a new design system.
 *
 * Two machines, both plain faceless boxes (the lesson's AiBox):
 *   the rule machine     a rule card in a slot on its top: "Circle means Go. Triangle means Stop." It cannot see:
 *                        a person tells it the drawing's name (PersonTells), on every screen it answers
 *   the learned machine  a tray of its six examples on its top; nobody tells it anything
 * Every learned-machine answer is computed at render time on the real engine (lib/doodle/ai02n01, pinned by
 * ai02n01.test.ts); the rule machine's answer is read off its card. No Concy, no grade, no saved work.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BLUE, GREEN, Hand, INK, MUTED, RED, SIGN_COLOR, type SignKind } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, Drawing, HAIR, HeadlineIdeas, Into, Line, Num, PURPLE, Rows, Said, Sheet, SlideInk, SlideTag } from "./DoodleM8L1Better";
import { packCardRef, preparedCards, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { NEW_REF, OPTION_LOOK, OPTION_REFS, RULE_LINES, SIGNAL_NAME, TEST_REF, addedOptions, askBoth, askRef, doodleOfRef, learnedMachine, learnedWith, type Signal } from "@/lib/doodle/ai02n01";
import type { Doodle } from "@/lib/trainer/raster";

type Rev = { revealed?: boolean; projectId?: string };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const SIGNAL_COLOR: Record<Signal, string> = { go: GREEN, stop: RED };
const TILTS = [-2, 1.5, -1, 2, -1.5, 1];

/** the lesson's real drawings, read once */
function useN01() {
  return useMemo(() => {
    const six = preparedCards().map((c) => ({ id: c.card.id, shape: c.card.classId, doodle: c.card.doodle }));
    return {
      six,
      circle: six.find((e) => e.shape === "circle")!.doodle,
      triangle: six.find((e) => e.shape === "triangle")!.doodle,
      test: doodleOfRef(TEST_REF),
      options: OPTION_REFS.map(doodleOfRef),
      fresh: doodleOfRef(NEW_REF),
    };
  }, []);
}

/* ── the parts ─────────────────────────────────────────────────────── */
/** a signal word on the machine's screen */
const SignalSaid = ({ s, size = 18 }: { s: Signal; size?: number }) => (
  <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: size, color: SIGNAL_COLOR[s] }}>{SIGNAL_NAME[s]}</strong></span>
);
const Hidden = () => <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>;

/** A person telling the rule machine the drawing's name (it cannot see the drawing). `name` null: nobody tells it. */
export function PersonTells({ name: said, small }: { name: string | null; small?: boolean }) {
  const face = small ? 26 : 38;
  return (
    <span className="inline-flex items-center" style={{ gap: small ? 4 : 6, opacity: said ? 1 : 0.55 }} data-person-tells={said ?? "nobody"}>
      <span aria-hidden style={{ fontSize: face, lineHeight: 1 }}>{said ? "🧑" : "🤷"}</span>
      <span className="font-extrabold whitespace-nowrap" style={{ fontSize: small ? 15 : 18, color: said ? INK : MUTED, background: "#fff", border: `2px solid ${said ? "#C7B8EC" : "#E2DCF0"}`, borderRadius: 14, padding: small ? "2px 10px" : "4px 14px" }}>
        {said ? `“${said}”` : "…"}
      </span>
    </span>
  );
}

/** the rule card a person wrote: a drawing, "means", Go or Stop (read, never tapped: paper, no tile border) */
export function RuleCard({ big, mid }: { big?: boolean; mid?: boolean }) {
  const d = useN01();
  const pic = big ? 64 : mid ? 38 : 30;
  return (
    <span className="inline-flex flex-col items-stretch" style={{ gap: big ? px(10) : 4, padding: big ? `${px(16)} ${px(26)}` : "6px 12px", background: "#FFFBEA", borderRadius: 8, boxShadow: "0 1px 2px rgba(56,50,79,0.12), 0 6px 14px rgba(56,50,79,0.10)", borderTop: `${big ? 8 : 5}px solid #FACC15` }}>
      {big ? <span className="font-extrabold text-center" style={{ fontSize: 14, letterSpacing: "0.06em", textTransform: "uppercase", color: "#A16207" }}>Rule card</span> : null}
      {RULE_LINES.map(([shape, sig]) => (
        <span key={shape} className="flex items-center" style={{ gap: big ? px(14) : 6 }}>
          <SlideInk doodle={shape === "circle" ? d.circle : d.triangle} size={pic} label={`a ${shape}`} />
          <span className="font-bold whitespace-nowrap" style={{ fontSize: big ? 24 : mid ? 16 : 14, color: INK }}>{name(shape)} means <strong style={{ color: SIGNAL_COLOR[sig] }}>{SIGNAL_NAME[sig]}</strong>.</span>
        </span>
      ))}
    </span>
  );
}
/** the rule machine: its card in a slot on its top, and what it says on its screen */
export function RuleMachine({ said, width = 170, caption = true, hide }: { said?: Signal | null; width?: number; caption?: boolean; hide?: boolean }) {
  return (
    <span className="inline-flex flex-col items-center" style={{ gap: px(10) }}>
      <span className="relative inline-flex flex-col items-center">
        <span style={{ marginBottom: -6, zIndex: 1, position: "relative" }}><RuleCard mid={width >= 180} /></span>
        <AiBox width={width} lit={!!said} screen={hide ? <Hidden /> : said ? <SignalSaid s={said} /> : undefined} />
      </span>
      {caption ? <Caption>The rule machine</Caption> : null}
    </span>
  );
}
/** a tray of examples sitting on a machine: small drawings on paper on a wooden shelf */
type Extra = { doodle: Doodle; lit?: boolean; grey?: boolean };
function Tray({ examples, extra, size = 26 }: { examples: Doodle[]; extra?: Extra | Extra[] | null; size?: number }) {
  const extras = extra ? (Array.isArray(extra) ? extra : [extra]) : [];
  return (
    <span className="inline-flex items-end" style={{ gap: 4, padding: "6px 8px 8px", background: "#EAD7B4", borderRadius: 8, boxShadow: "inset 0 -3px 0 #D6B47F" }}>
      {examples.map((d, k) => <Sheet key={k} size={size} tilt={TILTS[k % 6]}><SlideInk doodle={d} size={Math.round(size * 0.72)} label="an example" /></Sheet>)}
      {extras.map((x, k) => <Sheet key={`x${k}`} size={size} glow={x.lit}><SlideInk doodle={x.doodle} size={Math.round(size * 0.72)} label="our new example" /></Sheet>)}
    </span>
  );
}
/** the learned machine: its tray of examples on its top, and what it says on its screen */
export function LearnedMachine({ said, width = 170, caption = true, extra, hide }: { said?: string | null; width?: number; caption?: boolean; extra?: Extra | Extra[] | null; hide?: boolean }) {
  const d = useN01();
  return (
    <span className="inline-flex flex-col items-center" style={{ gap: px(10) }}>
      <span className="relative inline-flex flex-col items-center">
        <span style={{ marginBottom: -6, zIndex: 1, position: "relative" }}><Tray examples={d.six.map((e) => e.doodle)} extra={extra} size={Math.round(Math.max(26, width * 0.17))} /></span>
        <AiBox width={width} lit={!!said} screen={hide ? <Hidden /> : said ? <Said said={name(said)} size={18} /> : undefined} />
      </span>
      {caption ? <Caption>The learned machine</Caption> : null}
    </span>
  );
}
const Numbered = ({ n, children }: { n: number; children: ReactNode }) => (
  <span className="flex flex-col items-center" style={{ gap: px(10) }}><Num n={n} />{children}</span>
);

/* ── 1 · two new machines ─────────────────────────────────────────── */
function TwoMachines() {
  return (
    <div className="flex items-end justify-center" style={{ gap: px(60) }}>
      <Numbered n={1}><RuleMachine caption={false} width={230} /><Line size={18}>A rule card</Line></Numbered>
      <Numbered n={2}><LearnedMachine caption={false} width={230} /><Line size={18}>A tray of drawings</Line></Numbered>
    </div>
  );
}
/** today's question: a new drawing, and a machine nobody told the answer */
function BigQuestion() {
  const d = useN01();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(24) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Drawing doodle={d.fresh} size={130} tilt={-2} label="a new drawing" /><Caption>A new drawing</Caption></span>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><AiBox width={200} screen={<Hidden />} /><Caption>Nobody told it the answer</Caption></span>
    </div>
  );
}

/* ── 2 · the rule machine ─────────────────────────────────────────── */
function RuleMachineSlide() {
  const d = useN01();
  return (
    <div className="flex items-end justify-center" style={{ gap: px(22) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12), marginBottom: px(30) }}><Drawing doodle={d.circle} size={110} tilt={-2} label="a circle drawing" /><Caption>A drawing</Caption></span>
      <span style={{ marginBottom: px(80) }}><Into /></span>
      <span className="flex flex-col items-center" style={{ gap: px(12), marginBottom: px(64) }}><PersonTells name="Circle" /><Caption>A person says its name</Caption></span>
      <span style={{ marginBottom: px(80) }}><Into /></span>
      <RuleMachine said="go" width={240} />
    </div>
  );
}
/** nobody tells it the name: the rule machine cannot answer (the reveal shows it) */
function NoName({ revealed }: Rev) {
  const d = useN01();
  return (
    <div className="flex items-end justify-center" style={{ gap: px(22) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12), marginBottom: px(30) }}><Drawing doodle={d.triangle} size={110} tilt={2} label="a triangle drawing" /><Caption>A drawing</Caption></span>
      <span style={{ marginBottom: px(80) }}><Into /></span>
      <span className="flex flex-col items-center" style={{ gap: px(12), marginBottom: px(64) }}><PersonTells name={null} /><Caption>Nobody says its name</Caption></span>
      <span style={{ marginBottom: px(80) }}><Into /></span>
      <span className="flex flex-col items-center" style={{ gap: px(10) }}>
        <RuleMachine width={240} caption={false} hide={!!revealed} />
        <span className="grid place-items-center" style={{ minHeight: px(30) }}>{revealed ? <Line color={RED} size={18}>It cannot answer.</Line> : <Caption>The rule machine</Caption>}</span>
      </span>
    </div>
  );
}
/** a person wrote the card; the machine only follows it */
function CardFixed() {
  return (
    <Cols width={320} items={[
      <><span className="grid place-items-center" style={{ height: px(230) }}><span className="flex flex-col items-center" style={{ gap: px(8) }}><span aria-hidden style={{ fontSize: 52, lineHeight: 1 }}>✍️</span><RuleCard mid /></span></span>
        <Line size={18}>A <B>person</B> wrote the card.</Line></>,
      <><span className="grid place-items-center" style={{ height: px(230) }}><RuleMachine caption={false} width={150} /></span>
        <Line size={18}>The machine does <B>exactly</B> what it says.</Line></>,
      <><span className="grid place-items-center" style={{ height: px(230) }}><span className="relative inline-flex"><RuleCard mid /><span aria-hidden className="absolute" style={{ right: -14, top: -16, fontSize: 30 }}>🔒</span></span></span>
        <Line size={18}>It <B>cannot change</B> the card.</Line></>,
    ]} />
  );
}

/* ── 3 · be the rule machine (on a video call) ────────────────────── */
const RuleCardBig = () => <RuleCard big />;
/** the four paper drawings the teacher holds up, one at a time */
function PaperFour() {
  const d = useN01();
  const happy = (
    <span className="relative inline-flex">
      <Drawing doodle={d.circle} size={100} tilt={-1} label="a circle with a happy face" />
      <svg aria-hidden viewBox="0 0 100 100" className="absolute" style={{ inset: 0, width: px(100), height: px(100) }}>
        <circle cx="40" cy="44" r="3.5" fill="#2F2A45" /><circle cx="60" cy="44" r="3.5" fill="#2F2A45" /><path d="M38 58 Q50 68 62 58" fill="none" stroke="#2F2A45" strokeWidth="3.5" strokeLinecap="round" />
      </svg>
    </span>
  );
  const items: [ReactNode, string][] = [
    [<Drawing key="a" doodle={d.circle} size={100} tilt={-2} label="a circle" />, "A circle"],
    [<Drawing key="b" doodle={d.triangle} size={100} tilt={2} label="a triangle" />, "A triangle"],
    [happy, "A circle with a face"],
    [<Drawing key="d" doodle={d.test} size={100} tilt={1} label="a triangle on its side" />, "A triangle on its side"],
  ];
  return (
    <div className="flex items-start justify-center" style={{ gap: px(22) }}>
      {items.map(([pic, cap], k) => <span key={k} className="flex flex-col items-center" style={{ gap: px(10), width: px(150) }}><Num n={k + 1} />{pic}<Line size={17}>{cap}</Line><PersonTells small name={k % 2 ? "Triangle" : "Circle"} /></span>)}
    </div>
  );
}
/** the debrief: three questions; the reveal answers the last one */
function WhoWrote({ revealed }: Rev) {
  return <Rows width={560} rows={[
    [<Num key="n" n={1} />, <Hand key="p" kind="check" size={46} />, <Line key="t" left size={18}>Did it follow the card every time?</Line>],
    [<Num key="n" n={2} />, <span key="p" aria-hidden style={{ fontSize: 40 }}>🔒</span>, <Line key="t" left size={18}>Could it change its own card?</Line>],
    [<Num key="n" n={3} />, <span key="p" aria-hidden style={{ fontSize: 40 }}>✍️</span>, <span key="t" className="flex flex-col"><Line left size={18}>Who wrote the card?</Line>{revealed ? <Line left color={BLUE} size={18}>A person.</Line> : null}</span>],
  ]} />;
}

/* ── 4 · the learned machine ──────────────────────────────────────── */
/** the six examples, each with its name, into the learned machine (live m8l1-its-examples, its own caption) */
function LearnedExamples() {
  const cards = preparedCards();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(28) }}>
      <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(3, auto)", gap: `${px(22)} ${px(20)}` }}>
        {cards.map((c, k) => (
          <span key={c.card.id} className="flex flex-col items-center" style={{ gap: px(10) }}>
            <Drawing doodle={c.card.doodle} size={84} tilt={TILTS[k % 6]} label={`${name(c.card.classId)} example`} />
            <SlideTag name={name(c.card.classId)} />
          </span>
        ))}
      </div>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(16) }}><AiBox width={170} /><Caption>The learned machine</Caption></span>
    </div>
  );
}
/** a drawing + its right name = an example (the lesson's own triangle) */
function AnExample() {
  const d = useN01();
  const Op = ({ children }: { children: ReactNode }) => <span className="grid place-items-center font-extrabold" style={{ height: px(124), fontSize: 26, color: "#E8731A" }}>{children}</span>;
  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(5, auto)", columnGap: px(24), rowGap: px(16), alignItems: "start" }}>
      <Drawing doodle={d.triangle} size={124} tilt={-2} label="a triangle drawing" />
      <Op>+</Op>
      <span className="grid place-items-center" style={{ height: px(124) }}><SlideTag name="Triangle" /></span>
      <Op>=</Op>
      <span className="flex flex-col items-center" style={{ gap: px(10) }}><Drawing doodle={d.triangle} size={124} tilt={-2} label="a triangle drawing" /><SlideTag name="Triangle" /></span>
      <span className="flex justify-center"><Caption>A drawing</Caption></span><span /><span className="flex justify-center"><Caption>Its right name</Caption></span><span />
      <span className="flex justify-center"><Caption color={PURPLE}>An example</Caption></span>
    </div>
  );
}
/** the same drawing, both machines; the answers show after the class has signed */
function SameDrawing({ revealed }: Rev) {
  const d = useN01();
  const r = useMemo(() => askRef(learnedMachine(), TEST_REF), []);
  const nearest = d.six.find((e) => e.id === r.nearestId)!;
  return (
    <div className="flex items-center justify-center" style={{ gap: px(24) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Drawing doodle={d.test} size={150} tilt={-1} label="a triangle on its side" /><Caption>The same drawing</Caption></span>
      <Into />
      <Cols width={270} items={[
        <><PersonTells small name="Triangle" /><RuleMachine width={170} caption={false} said={revealed ? "stop" : null} hide={!revealed} />
          <span className="grid place-items-center" style={{ minHeight: px(64) }}>{revealed ? <Line size={16}>A person told it: Triangle. The card says <B>Stop</B>.</Line> : <Caption>The rule machine</Caption>}</span></>,
        <><PersonTells small name={null} /><LearnedMachine width={170} caption={false} said={revealed ? r.says : null} hide={!revealed} extra={null} />
          <span className="flex items-center justify-center" style={{ gap: px(10), minHeight: px(64) }}>
            {revealed ? <>
              <Sheet size={48} glow><SlideInk doodle={nearest.doodle} size={32} label="its most alike example" /></Sheet>
              <Line left size={16}>Nobody told it. Its <B>most alike</B> example is a circle.</Line>
            </> : <Caption>The learned machine</Caption>}
          </span></>,
      ]} />
    </div>
  );
}
/** one more example: an empty seventh place in its tray */
function OneMore() {
  const d = useN01();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(30) }}>
      <span className="relative inline-flex flex-col items-center" style={{ gap: px(10) }}>
        <span className="inline-flex items-end" style={{ gap: 6, padding: "8px 10px 10px", background: "#EAD7B4", borderRadius: 10, boxShadow: "inset 0 -3px 0 #D6B47F" }}>
          {d.six.map((e, k) => <Sheet key={k} size={50} tilt={TILTS[k % 6]}><SlideInk doodle={e.doodle} size={34} label="an example" /></Sheet>)}
          <span data-look-ok="" className="grid place-items-center font-extrabold" style={{ width: px(50), height: px(50), borderRadius: 6, border: "2.5px dashed #E8731A", color: "#E8731A", fontSize: 22 }}>+1</span>
        </span>
        <AiBox width={200} />
        <Caption>The learned machine</Caption>
      </span>
    </div>
  );
}

/* ── 5 · add one example ──────────────────────────────────────────── */
function TwoOptions() {
  const d = useN01();
  return (
    <div className="flex items-end justify-center" style={{ gap: px(70) }}>
      {d.options.map((o, k) => <Numbered key={k} n={k + 1}><Drawing doodle={o} size={140} tilt={k ? 2 : -2} label={`example ${k + 1}: a triangle ${OPTION_LOOK[(k + 1) as 1 | 2]}`} /><SlideTag name="Triangle" /><Line size={17}>{k ? "On its side" : "Standing up"}</Line></Numbered>)}
    </div>
  );
}
/** why it changed: the card did not change; the learned machine got a new example, now the most alike */
function WhyChanged() {
  const d = useN01();
  const added = addedOptions();
  const r = useMemo(() => askBoth(added), [added.join()]);
  const upright = useMemo(() => askRef(learnedWith([1]), TEST_REF).says, []);
  const arrow = (a: string, b: string, color: string) => (
    <span className="flex items-center" style={{ gap: px(10) }}><strong style={{ fontSize: 18, color: MUTED }}>{a}</strong><Into /><strong style={{ fontSize: 20, color }}>{b}</strong></span>
  );
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Drawing doodle={d.test} size={120} tilt={-1} label="the same drawing" /><Caption>The same drawing</Caption></span>
      <Into />
      <Cols width={290} items={[
        <><PersonTells small name="Triangle" /><RuleMachine width={170} said={r.rule.after} caption={false} />{arrow(SIGNAL_NAME[r.rule.before], SIGNAL_NAME[r.rule.after], RED)}<Line size={16}>Its card did not change.</Line></>,
        <><LearnedMachine width={170} said={r.learned.after} caption={false} extra={{ doodle: d.options[1], lit: true }} />{arrow(name(r.learned.before), name(r.learned.after), BLUE)}
          <Line size={16}>Its new example lies <B>on its side</B>, like our drawing.</Line>
          <span className="flex items-center" style={{ gap: px(8), opacity: 0.75 }}><Sheet size={40}><SlideInk doodle={d.options[0]} size={28} label="example 1, standing up" /></Sheet><Line left size={14} color={MUTED}>Standing up: it still said {name(upright)}.</Line></span></>,
      ]} />
    </div>
  );
}

/* ── 7 · you learn other ways ─────────────────────────────────────── */
/** the three corners of a drawn triangle: the point farthest out, the point farthest from it, and the one that
 *  makes the biggest triangle with those two */
function corners(doodle: Doodle): [number, number][] {
  const pts = doodle.flat();
  const cx = pts.reduce((s, p) => s + p[0], 0) / pts.length, cy = pts.reduce((s, p) => s + p[1], 0) / pts.length;
  const far = (from: [number, number]) => pts.reduce((b, p) => (Math.hypot(p[0] - from[0], p[1] - from[1]) > Math.hypot(b[0] - from[0], b[1] - from[1]) ? p : b));
  const a = far([cx, cy]), b = far(a);
  const area = (p: [number, number]) => Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
  const c = pts.reduce((m, p) => (area(p) > area(m) ? p : m));
  return [a, b, c];
}
function ClueCorners() {
  const d = useN01();
  const size = 210;
  const pts = d.test.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY), half = span * 0.62, mx = (minX + maxX) / 2, my = (minY + maxY) / 2;
  const cs = corners(d.test);
  return (
    <div className="flex items-center justify-center" style={{ gap: px(36) }}>
      <Sheet size={size + 20}>
        <svg viewBox={`${mx - half} ${my - half} ${half * 2} ${half * 2}`} role="img" aria-label="a triangle on its side, its 3 corners marked 1, 2, 3" style={{ display: "block", width: px(size), height: px(size) }}>
          {d.test.map((st, k) => <polyline key={k} points={st.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke="#2F2A45" strokeWidth={span * 0.05} strokeLinecap="round" strokeLinejoin="round" />)}
          {cs.map(([x, y], k) => (
            <g key={k}>
              <circle cx={x} cy={y} r={span * 0.085} fill="#F59E0B" stroke="#fff" strokeWidth={span * 0.015} />
              <text x={x} y={y} dy="0.35em" textAnchor="middle" fontSize={span * 0.1} fontWeight={800} fill="#fff">{k + 1}</text>
            </g>
          ))}
        </svg>
      </Sheet>
      <span className="flex flex-col items-start" style={{ gap: px(12), maxWidth: px(260) }}>
        <Line left size={18}>I count <B>3 corners</B>.</Line>
        <Line left size={18}>Is it a triangle?</Line>
      </span>
    </div>
  );
}
/** ways a person learns that the learned machine does not */
function ILearn() {
  const d = useN01();
  return <Rows width={560} pic={90} rows={[
    [<span key="i" aria-hidden style={{ fontSize: 40, lineHeight: 1 }}>🙋</span>, <span key="p" className="font-extrabold" style={{ fontSize: 16, color: INK }}>“Is this a triangle?”</span>, <Line key="t" left size={18}>I can <B>ask</B>.</Line>],
    [<span key="i" aria-hidden style={{ fontSize: 40, lineHeight: 1 }}>💡</span>, <Drawing key="p" doodle={d.triangle} size={70} label="a triangle" />, <Line key="t" left size={18}>I <B>know</B> a triangle has 3 sides and 3 corners.</Line>],
    [<span key="i" aria-hidden style={{ fontSize: 40, lineHeight: 1 }}>🔄</span>, <Drawing key="p" doodle={d.test} size={70} tilt={3} label="a triangle on its side" />, <Line key="t" left size={18}>Turn it, and it is <B>still a triangle</B>.</Line>],
  ]} />;
}
/** quick check with signs: two sentences about the learned machine; the reveal marks both "does not fit" */
function RobotCheck({ revealed }: Rev) {
  const rows: [string, string][] = [["🤖", "It is a robot."], ["😢", "It feels sad when it is wrong."]];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <Rows width={580} pic={0} rows={rows.map(([icon, text], k) => [
        <Num key="n" n={k + 1} />, null,
        <span key="t" className="flex items-center justify-between" style={{ gap: px(14) }}>
          <span className="flex items-center" style={{ gap: px(12) }}><span aria-hidden style={{ fontSize: 34, lineHeight: 1 }}>{icon}</span><Line left size={18}>{text}</Line></span>
          {revealed ? <span className="flex items-center" style={{ gap: 6 }}><Hand kind="cross" size={34} /><Line color={RED}>Does not fit</Line></span>
            : <span className="flex" style={{ gap: 6 }}><Hand kind="check" size={30} /><Hand kind="cross" size={30} /></span>}
        </span>,
      ])} />
    </div>
  );
}

/* ── 8 · guess, then check ────────────────────────────────────────── */
/** the picture AI on this device: the same six examples; our added example is NOT in it */
function PictureAi() {
  const d = useN01();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}>
        <span className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", gap: px(12) }}>{d.six.map((e, k) => <Drawing key={k} doodle={e.doodle} size={66} tilt={TILTS[k % 6]} label={`a ${e.shape} example`} />)}</span>
        <Caption>Its 6 examples</Caption>
      </span>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(14) }}><AiBox width={180} /><Caption>The picture AI</Caption></span>
      <span className="flex flex-col items-center" style={{ gap: px(10), opacity: 0.45, marginLeft: px(10) }}>
        <Drawing doodle={d.options[1]} size={70} tilt={2} label="our new example, not in this picture AI" />
        <span className="font-bold text-center" style={{ fontSize: 14, color: MUTED, maxWidth: px(130) }}>Not our new example</span>
      </span>
    </div>
  );
}
/** the routine, four parts */
function GuessStrip() {
  const d = useN01();
  const parts: [ReactNode, ReactNode, string][] = [
    [<Drawing key="a" doodle={d.circle} size={76} tilt={-2} label="a new drawing" />, <span key="b" aria-hidden style={{ fontSize: 30 }}>👀</span>, "Look"],
    [<span key="a" className="flex" style={{ gap: 10 }}><span className="flex flex-col items-center"><span aria-hidden style={{ fontSize: 34 }}>☝️</span><Caption>Circle</Caption></span><span className="flex flex-col items-center"><span aria-hidden style={{ fontSize: 34 }}>✌️</span><Caption>Triangle</Caption></span></span>, null, "My guess"],
    [<AiBox key="a" width={110} lit screen={<Said said="Circle" size={14} />} />, null, "The AI says"],
    [<span key="a" className="flex" style={{ gap: 6 }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={34} />)}</span>, null, "Check"],
  ];
  return (
    <div className="flex items-start justify-center" style={{ gap: px(12) }}>
      {parts.map(([pic, extra, word], k) => (
        <span key={k} className="flex items-start" style={{ gap: px(12) }}>
          {k ? <span style={{ marginTop: px(70) }}><Into /></span> : null}
          <span className="flex flex-col items-center" style={{ gap: px(10), width: px(150) }}>
            <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(110) }}>{pic}</span>{extra}
            <Line size={18} color={BLUE}>{word}</Line>
          </span>
        </span>
      ))}
    </div>
  );
}
/** our turned triangle: its REAL answer, hidden until the class has signed */
function CanBeWrong({ revealed }: Rev) {
  const d = useN01();
  const r = useMemo(() => askRef(learnedMachine(), TEST_REF), []);
  const wrong = r.says !== packCardRef(TEST_REF)!.classId;
  return (
    <div className="flex items-center justify-center" style={{ gap: px(24) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Drawing doodle={d.test} size={170} tilt={-2} label="our turned triangle" /><Caption>Our turned triangle</Caption></span>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(12) }}>
        <AiBox width={220} lit={!!revealed} screen={revealed ? <Said said={name(r.says)} size={20} /> : <Hidden />} />
        <span className="flex items-center" style={{ gap: 6, minHeight: 34 }}>{revealed && wrong ? <><Hand kind="cross" size={30} /><Line color={RED}>Does not fit</Line></> : null}</span>
      </span>
    </div>
  );
}
/** the class Tricky List (the same on every screen; it is the teacher's, nothing here is saved) */
function TrickyList() {
  const d = useN01();
  const r = useMemo(() => askRef(learnedMachine(), TEST_REF), []);
  const Empty = () => (
    <span className="flex flex-col items-center" style={{ gap: px(10) }}>
      <span className="grid place-items-center font-extrabold" style={{ width: px(110), height: px(110), borderRadius: 6, background: "#F5F3FA", color: "#B9A8E0", fontSize: 36 }}>?</span>
      <span style={{ height: 44 }} />
    </span>
  );
  return (
    <div className="flex flex-col items-center" style={{ gap: px(16), padding: `${px(18)} ${px(30)}`, background: "#FFFDF5", borderRadius: 12, boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 8px 20px rgba(56,50,79,0.10)" }}>
      <span className="font-extrabold" style={{ fontSize: 20, color: INK }}>⭐ Tricky List</span>
      <div className="flex items-start" style={{ gap: px(30) }}>
        <span className="flex flex-col items-center" style={{ gap: px(10) }}>
          <Drawing doodle={d.test} size={110} tilt={-2} label="our turned triangle" />
          <span className="flex flex-col items-center" style={{ gap: 2 }}>
            <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It said: <strong style={{ color: RED, textDecoration: "line-through" }}>{name(r.says)}</strong></span>
            <span className="font-bold" style={{ fontSize: 14, color: INK }}>It is: <strong style={{ color: BLUE }}>a triangle</strong></span>
          </span>
        </span>
        <Empty /><Empty />
      </div>
    </div>
  );
}

/* ── 12 · the big ideas ───────────────────────────────────────────── */
function BigIdeas() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(8) }}>
      <Line size={18} color={INK}>How can a machine guess? It finds its <B>most alike example</B> and says its name.</Line>
      <HeadlineIdeas ideas={[
        ["A rule machine", "needs a person to tell it. Then it does what the card says."],
        ["A learned machine", "guesses from its examples. The right new example can change its answer."],
        ["I guess, then I check", "An AI can be wrong."],
        ["I learn in more ways", "I can ask."],
      ]} />
    </div>
  );
}

export const AI02_N01_DIAGRAMS = {
  "ai02n01-two-machines": TwoMachines,
  "ai02n01-big-question": BigQuestion,
  "ai02n01-rule-machine": RuleMachineSlide,
  "ai02n01-no-name": NoName,
  "ai02n01-card-fixed": CardFixed,
  "ai02n01-rule-card": RuleCardBig,
  "ai02n01-paper-four": PaperFour,
  "ai02n01-who-wrote": WhoWrote,
  "ai02n01-learned-machine": LearnedExamples,
  "ai02n01-an-example": AnExample,
  "ai02n01-same-drawing": SameDrawing,
  "ai02n01-one-more": OneMore,
  "ai02n01-two-options": TwoOptions,
  "ai02n01-why-changed": WhyChanged,
  "ai02n01-clue-corners": ClueCorners,
  "ai02n01-i-learn": ILearn,
  "ai02n01-robot-check": RobotCheck,
  "ai02n01-picture-ai": PictureAi,
  "ai02n01-guess-strip": GuessStrip,
  "ai02n01-can-be-wrong": CanBeWrong,
  "ai02n01-tricky-list": TrickyList,
  "ai02n01-big-ideas": BigIdeas,
};
