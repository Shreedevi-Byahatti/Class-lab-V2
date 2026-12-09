/**
 * AI02 N02 "Teach your own AI" (ai02-n02-teach-your-own-ai): the lesson's coded pictures, one per deck slide
 * (docs/curriculum-v2/modules/AI02/decks/02), made from the live Lesson 1 parts (Drawing, SlideTag, AiBox, Caption,
 * HeadlineIdeas) like N01's, not a new design system.
 *
 * Every drawing is a real pack card (lib/doodle/ai02n02). From N02 the picture AI is the child's own, so no picture
 * prints an answer of it: a "?" stands where the child's own result goes. The squares picture is the engine's real
 * 32 by 32 grid for that drawing. No Concy, no grade.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BLUE, Hand, INK, MUTED } from "./DoodleM8L1Diagrams";
import { B, Caption, Drawing, HeadlineIdeas, Into, Line, Num, PURPLE, SlideTag } from "./DoodleM8L1Better";
import { CHECK_NAMES, N02_REFS, doodleOf, shapeOf, squaresOf } from "@/lib/doodle/ai02n02";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { GRID } from "@/lib/trainer/engine";

type Rev = { revealed?: boolean; projectId?: string };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const TILTS = [-2, 1.5, -1, 2, -1.5, 1];
const ORANGE = "#E8731A";

/* ── the parts ─────────────────────────────────────────────────────── */
/** a prepared drawing with its name tag under it */
function Ex({ r, size, tilt = 0, tag = true, dashed }: { r: string; size: number; tilt?: number; tag?: boolean; dashed?: boolean }) {
  const d = useMemo(() => doodleOf(r), [r]);
  const n = name(shapeOf(r));
  return (
    <span className="inline-flex flex-col items-center shrink-0" style={{ gap: px(8), padding: dashed ? px(6) : 0, border: dashed ? `3px dashed ${ORANGE}` : undefined, borderRadius: 16 }}>
      <Drawing doodle={d} size={size} tilt={tilt} label={tag ? `an example: a drawing named ${n}` : `a ${shapeOf(r)} drawing`} />
      {tag ? <SlideTag name={n} /> : null}
    </span>
  );
}
/** where the child's own AI's answer goes: never printed, the child finds it out */
const Ask = ({ size = 26 }: { size?: number }) => (
  <span className="grid place-items-center font-extrabold" style={{ width: px(size * 2.2), height: px(size * 1.8), fontSize: size, color: "#7C6BAE", border: "3px dashed #B9A8E0", borderRadius: 12, background: "#fff" }}>?</span>
);
const Plus = () => <span className="font-extrabold" style={{ fontSize: 30, color: ORANGE }}>+</span>;
const TeachPill = ({ again }: { again?: boolean }) => (
  <span className="font-extrabold whitespace-nowrap" style={{ fontSize: 20, color: "#fff", background: BLUE, borderRadius: 999, padding: `${px(8)} ${px(22)}` }}>{again ? "Teach again" : "Teach"}</span>
);
const Col = ({ children, gap = 10 }: { children: ReactNode; gap?: number }) => <span className="flex flex-col items-center" style={{ gap: px(gap) }}>{children}</span>;
/** the six examples, small, in a 3 by 2 tray */
function Six({ size = 60, tags = true }: { size?: number; tags?: boolean }) {
  return (
    <span className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", gap: px(10) }}>
      {N02_REFS.six.map((r, k) => <Ex key={r} r={r} size={size} tilt={TILTS[k]} tag={tags} />)}
    </span>
  );
}

/* ── part 1: naming ────────────────────────────────────────────────── */
function BigQuestion() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <Col><span className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", gap: px(10) }}>{N02_REFS.six.map((r, k) => <Ex key={r} r={r} size={58} tilt={TILTS[k]} tag={false} />)}</span><Caption>My drawings</Caption></Col>
      <Into />
      <Col><AiBox width={170} screen={<Ask size={22} />} /><Caption color={PURPLE}>My picture AI</Caption></Col>
    </div>
  );
}
function YouTeach() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(34) }}>
      <Col><AiBox width={140} /><Caption>Last time: someone else taught it</Caption></Col>
      <Into />
      <Col><AiBox width={140} /><Caption color={PURPLE}>Today: I teach it</Caption></Col>
    </div>
  );
}
function ExampleAndName() {
  const r = N02_REFS.exampleCircle;
  const d = useMemo(() => doodleOf(r), [r]);
  const Op = ({ children }: { children: ReactNode }) => <span className="grid place-items-center font-extrabold" style={{ height: px(130), fontSize: 30, color: ORANGE }}>{children}</span>;
  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(5, auto)", columnGap: px(24), rowGap: px(14), alignItems: "start" }}>
      <Drawing doodle={d} size={130} tilt={-2} label="our example drawing, a circle" />
      <Op>+</Op>
      <span className="grid place-items-center" style={{ height: px(130) }}><SlideTag name="Circle" /></span>
      <Op>=</Op>
      <Ex r={r} size={130} tilt={-2} />
      <span className="flex justify-center"><Caption>Our example drawing</Caption></span><span /><span className="flex justify-center"><Caption>Its right name</Caption></span><span />
      <span className="flex justify-center"><Caption color={PURPLE}>One example</Caption></span>
    </div>
  );
}
function NameSticker() {
  const d = useMemo(() => doodleOf(N02_REFS.stickerCircle), []);
  return (
    <div className="flex items-start justify-center" style={{ gap: px(56) }}>
      {([["Circle", false], ["Triangle", true]] as const).map(([n, wrong]) => (
        <Col key={n}>
          <Drawing doodle={d} size={130} tilt={wrong ? 1.5 : -2} label={`a circle drawing named ${n}`} />
          <span className="flex items-center" style={{ gap: px(10) }}><SlideTag name={n} wrong={wrong} /><Hand kind={wrong ? "cross" : "check"} size={30} /></span>
          <Caption>{wrong ? "The wrong name" : "The right name"}</Caption>
        </Col>
      ))}
    </div>
  );
}
function LookSayTap() {
  const d = useMemo(() => doodleOf(N02_REFS.lookTriangle), []);
  const steps: [string, ReactNode][] = [
    ["Look", <Drawing key="a" doodle={d} size={96} tilt={-1} label="a triangle drawing" />],
    ["Say it", <span key="b" className="font-extrabold" style={{ fontSize: 22, color: INK }}>“Triangle!”</span>],
    ["Tap the name", <Col key="c" gap={6}><SlideTag name="Circle" flat /><span style={{ outline: `4px solid ${BLUE}`, borderRadius: 999 }}><SlideTag name="Triangle" /></span></Col>],
  ];
  return (
    <div className="flex items-start justify-center" style={{ gap: px(12) }}>
      {steps.map(([word, pic], k) => (
        <span key={word} className="flex items-start" style={{ gap: px(12) }}>
          {k ? <span style={{ marginTop: px(70) }}><Into /></span> : null}
          <span className="flex flex-col items-center" style={{ gap: px(10), width: px(170) }}>
            <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(120) }}>{pic}</span>
            <Line size={18} color={BLUE}>{word}</Line>
          </span>
        </span>
      ))}
    </div>
  );
}
function CheckName({ revealed }: Rev) {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <div className="flex items-start justify-center" style={{ gap: px(30) }}>
        {CHECK_NAMES.map(([letter, ref]) => (
          <Col key={letter}>
            <Line size={22} color={ORANGE}>{letter}</Line>
            <Ex r={ref} size={112} tag={false} />
            <span style={{ minHeight: px(36) }}>{revealed ? <SlideTag name={name(shapeOf(ref))} /> : null}</span>
          </Col>
        ))}
      </div>
      <span className="flex" style={{ gap: px(22) }}>
        <span className="flex items-center" style={{ gap: 6 }}><span aria-hidden style={{ fontSize: 28 }}>☝️</span><Caption>Circle</Caption></span>
        <span className="flex items-center" style={{ gap: 6 }}><span aria-hidden style={{ fontSize: 28 }}>✌️</span><Caption>Triangle</Caption></span>
      </span>
    </div>
  );
}

/* ── part 2: teaching ──────────────────────────────────────────────── */
function PressTeach() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(20) }}>
      <Col><Six size={62} /><Caption>Our examples</Caption></Col>
      <Into />
      <TeachPill />
      <Into />
      <Col><AiBox width={150} /><Caption color={PURPLE}>My picture AI</Caption></Col>
    </div>
  );
}
function Squares() {
  const r = N02_REFS.stickerCircle;
  const d = useMemo(() => doodleOf(r), [r]);
  const sq = useMemo(() => squaresOf(r), [r]);
  const cell = px(5);  // a CSS size: calc(5px * the stage scale)
  return (
    <div className="flex items-center justify-center" style={{ gap: px(30) }}>
      <Col><Drawing doodle={d} size={150} tilt={-2} label="a circle drawing" /><Caption>What I see</Caption></Col>
      <Into />
      <Col>
        <span role="img" aria-label="the same drawing as little squares, some filled, some empty" className="grid"
          style={{ gridTemplateColumns: `repeat(${GRID}, ${cell})`, gap: 1, background: "#D8CCB6", padding: 1, borderRadius: 4 }}>
          {sq.map((on, i) => <span key={i} style={{ width: cell, height: cell, background: on ? INK : "#FFFDF8" }} />)}
        </span>
        <Caption color={PURPLE}>What my AI keeps</Caption>
      </Col>
    </div>
  );
}
function TestNotTeach() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(22) }}>
      <Col><Ex r={N02_REFS.test} size={130} tag={false} /><Caption>A new drawing</Caption></Col>
      <Into />
      <AiBox width={150} screen={<Ask size={20} />} />
      <Into />
      <Col gap={8}><span className="font-extrabold" style={{ fontSize: 20, color: INK, border: "3px solid #3B4A6B", borderRadius: 12, padding: `${px(4)} ${px(16)}`, background: "#FFFDF8" }}>a name</span><Line size={16} color={MUTED}>My examples: still 6</Line></Col>
    </div>
  );
}
function GuessFirst() {
  const parts: [string, ReactNode][] = [
    ["Look", <Ex key="a" r={N02_REFS.test} size={80} tag={false} />],
    ["Guess", <span key="b" className="flex" style={{ gap: 10 }}><Col gap={2}><span aria-hidden style={{ fontSize: 30 }}>☝️</span><Caption>Circle</Caption></Col><Col gap={2}><span aria-hidden style={{ fontSize: 30 }}>✌️</span><Caption>Triangle</Caption></Col></span>],
    ["My AI says", <AiBox key="c" width={104} screen={<Ask size={14} />} />],
    ["Was my guess right?", <span key="d" className="font-extrabold" style={{ fontSize: 18, color: INK }}>Yes or no</span>],
    ["Does it fit?", <span key="e" className="flex" style={{ gap: 6 }}><Hand kind="check" size={32} /><Hand kind="cross" size={32} /></span>],
  ];
  return (
    <div className="flex items-start justify-center" style={{ gap: px(6) }}>
      {parts.map(([word, pic], k) => (
        <span key={word} className="flex items-start" style={{ gap: px(6) }}>
          {k ? <span style={{ marginTop: px(62) }}><Into /></span> : null}
          <span className="flex flex-col items-center text-center" style={{ gap: px(8), width: px(124) }}>
            <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(100) }}>{pic}</span>
            <Line size={16} color={BLUE}>{word}</Line>
          </span>
        </span>
      ))}
    </div>
  );
}
function AddTwo() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(18) }}>
      <Col><Six size={44} tags={false} /><Caption>Our 6 examples</Caption></Col>
      <Plus />
      <Col><span className="flex" style={{ gap: px(10) }}>{N02_REFS.two.map((r, k) => <Ex key={r} r={r} size={84} tilt={TILTS[k]} dashed />)}</span><Caption>2 more</Caption></Col>
      <Into />
      <TeachPill again />
      <Into />
      <Col><AiBox width={120} /><Caption color={PURPLE}>8 examples</Caption></Col>
    </div>
  );
}
function SameDrawing() {
  const Side = ({ title, n }: { title: string; n: number }) => (
    <Col gap={8}><Line size={20} color={ORANGE}>{title}</Line><Caption>{n} examples</Caption><AiBox width={110} screen={<Ask size={16} />} /></Col>
  );
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <Side title="Before" n={6} />
      <Col><Ex r={N02_REFS.test} size={120} tag={false} /><Caption>The same drawing</Caption></Col>
      <Side title="After" n={8} />
    </div>
  );
}
/** the answer is the slide's own reveal box ("Not yet ..."), not repeated in the picture */
function TeachAgainCheck() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <div className="flex items-center justify-center" style={{ gap: px(18) }}>
        <Col><span className="flex" style={{ gap: px(10) }}>{N02_REFS.two.map((r, k) => <Ex key={r} r={r} size={84} tilt={TILTS[k]} dashed />)}</span><Caption>2 new examples</Caption></Col>
        <Into />
        <span className="font-extrabold whitespace-nowrap" style={{ fontSize: 18, color: MUTED, border: `3px dashed ${MUTED}`, borderRadius: 999, padding: `${px(6)} ${px(18)}` }}>Teach not pressed</span>
        <Into />
        <AiBox width={120} />
      </div>
    </div>
  );
}

/* ── part 4 ────────────────────────────────────────────────────────── */
function BigIdeas() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(8) }}>
      <Line size={18} color={INK}>Can I teach a machine with my own drawings? <B>Yes: with examples, then Teach.</B></Line>
      <HeadlineIdeas ideas={[
        ["An example", "is a drawing with its right name. I put the name on."],
        ["Only Teach changes my AI", "Testing does not."],
        ["Add, teach, test again", "Did an answer change? Changed does not mean better."],
        ["I guess, then I check", "My AI can be wrong."],
      ]} />
    </div>
  );
}

export const AI02_N02_DIAGRAMS = {
  "ai02n02-big-question": BigQuestion,
  "ai02n02-you-teach": YouTeach,
  "ai02n02-example-and-name": ExampleAndName,
  "ai02n02-name-sticker": NameSticker,
  "ai02n02-look-say-tap": LookSayTap,
  "ai02n02-check-name": CheckName,
  "ai02n02-press-teach": PressTeach,
  "ai02n02-squares": Squares,
  "ai02n02-test-not-teach": TestNotTeach,
  "ai02n02-guess-first": GuessFirst,
  "ai02n02-add-two": AddTwo,
  "ai02n02-same-drawing": SameDrawing,
  "ai02n02-teach-again-check": TeachAgainCheck,
  "ai02n02-big-ideas": BigIdeas,
};
