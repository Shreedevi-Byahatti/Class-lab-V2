/**
 * AI02 N03 "Test with new drawings" (ai02-n03-test-new-drawings): the lesson's coded pictures, one per deck slide
 * (docs/curriculum-v2/modules/AI02/decks/03), made from the same live parts as N01 and N02 (Drawing, SlideTag, AiBox,
 * Caption, HeadlineIdeas), not a new design system.
 *
 * Every drawing is a real pack card (lib/doodle/ai02n03). Two AIs, never mixed up: a printed answer is always the
 * PRACTICE AI's (its box carries the "Practice" tag, and each answer is pinned and re-checked by ai02n03.test.ts);
 * the child's own AI only ever shows a "?". No Concy, no grade.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BLUE, GREEN, Hand, INK, MUTED, RED } from "./DoodleM8L1Diagrams";
import { B, Caption, Drawing, HeadlineIdeas, Into, Line, Num, PURPLE, SlideTag } from "./DoodleM8L1Better";
import { FOUR_SAYS, N03_REFS, doodleOf, shapeOf } from "@/lib/doodle/ai02n03";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";

const name = (c: string) => SHAPE_NAME[c] ?? c;
const TILTS = [-2, 1.5, -1, 2, -1.5, 1, -1, 1.5];
const ORANGE = "#E8731A";
const PRACTICE = "Practice";

/* ── the parts ─────────────────────────────────────────────────────── */
/** a prepared drawing, with its name tag under it when it is an example */
function Ex({ r, size, tilt = 0, tag = false, dashed, label }: { r: string; size: number; tilt?: number; tag?: boolean; dashed?: boolean; label?: string }) {
  const d = useMemo(() => doodleOf(r), [r]);
  const n = name(shapeOf(r));
  return (
    <span className="inline-flex flex-col items-center shrink-0" style={{ gap: px(6), padding: dashed ? px(6) : 0, border: dashed ? `3px dashed ${ORANGE}` : undefined, borderRadius: 16 }}>
      <Drawing doodle={d} size={size} tilt={tilt} label={label ?? (tag ? `an example: a drawing named ${n}` : `a ${shapeOf(r)} drawing`)} />
      {tag ? <SlideTag name={n} /> : null}
    </span>
  );
}
/** where the child's own AI's answer goes: never printed, the child finds it out */
const Ask = ({ size = 26 }: { size?: number }) => (
  <span className="grid place-items-center font-extrabold" style={{ width: px(size * 2.2), height: px(size * 1.8), fontSize: size, color: "#7C6BAE", border: "3px dashed #B9A8E0", borderRadius: 12, background: "#fff" }}>?</span>
);
const Col = ({ children, gap = 10 }: { children: ReactNode; gap?: number }) => <span className="flex flex-col items-center" style={{ gap: px(gap) }}>{children}</span>;
/** the practice AI's 8 examples, small, in a 4 by 2 tray, each with its name */
function Eight({ size = 46, tags = true, ring }: { size?: number; tags?: boolean; ring?: string }) {
  return (
    <span className="grid" style={{ gridTemplateColumns: "repeat(4, auto)", gap: px(8), background: "#FFFDF8", border: "2px solid #E7DCC8", borderRadius: 16, padding: px(10) }}>
      {N03_REFS.examples.map((r, k) => r === ring
        ? <span key={r} style={{ outline: `3px solid ${ORANGE}`, outlineOffset: 3, borderRadius: 8 }}><Ex r={r} size={size} tilt={TILTS[k]} tag={tags} /></span>
        : <Ex key={r} r={r} size={size} tilt={TILTS[k]} tag={tags} />)}
    </span>
  );
}
/** right or wrong, as the slides mark it */
const Mark = ({ right, size = 18 }: { right: boolean; size?: number }) => (
  <span className="inline-flex items-center font-extrabold whitespace-nowrap" style={{ gap: 6, fontSize: size, color: right ? GREEN : RED }}>
    <Hand kind={right ? "check" : "cross"} size={size + 10} />{right ? "Right" : "Wrong"}
  </span>
);

/* ── part 1 ────────────────────────────────────────────────────────── */
function BigQuestion() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <Col><span className="flex" style={{ gap: px(12) }}>{[N03_REFS.newCircle, N03_REFS.newTriangle].map((r, k) => <Ex key={r} r={r} size={96} tilt={TILTS[k]} dashed />)}</span><Caption>New drawings</Caption></Col>
      <Into />
      <Col><AiBox width={170} screen={<Ask size={22} />} /><Caption color={PURPLE}>My picture AI</Caption></Col>
    </div>
  );
}

/* ── part 2: a new-drawing test ────────────────────────────────────── */
function TaughtGivesName() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(18) }}>
      <Col><Eight size={40} tags={false} ring={N03_REFS.taught} /><Caption>Its 8 examples</Caption></Col>
      <Into />
      <Col><span style={{ outline: `4px solid ${ORANGE}`, outlineOffset: 4, borderRadius: 10 }}><Ex r={N03_REFS.taught} size={110} label="the same drawing as its second triangle example" /></span><Caption>The same drawing</Caption></Col>
      <Into />
      <Col><AiBox width={150} tag={PRACTICE} screen={<SlideTag name="Triangle" />} /><Caption color={PURPLE}>The name it was given</Caption></Col>
    </div>
  );
}
function NewDrawingTest() {
  return (
    <div className="flex items-start justify-center" style={{ gap: px(46) }}>
      <Col><Line size={20} color={ORANGE}>Its examples</Line><Eight size={44} /><Caption>Teach with these</Caption></Col>
      <span style={{ width: 2, alignSelf: "stretch", background: "#E7DCC8" }} />
      <Col><Line size={20} color={BLUE}>New drawings</Line><span className="flex" style={{ gap: px(14), padding: px(10) }}>{[N03_REFS.newCircle, N03_REFS.newTriangle].map((r, k) => <Ex key={r} r={r} size={104} tilt={TILTS[k]} dashed />)}</span><Caption>Test with these</Caption></Col>
    </div>
  );
}
function CheckWhy() {
  const four = [N03_REFS.examples[0], N03_REFS.examples[2], N03_REFS.examples[5], N03_REFS.examples[7]];
  return (
    <div className="flex items-center justify-center" style={{ gap: px(18) }}>
      <Col><span className="flex" style={{ gap: px(10) }}>{four.map((r, k) => <Ex key={r} r={r} size={76} tilt={TILTS[k]} tag />)}</span><Caption>4 of its own examples</Caption></Col>
      <Into />
      <Col><AiBox width={130} tag={PRACTICE} screen={<span className="font-extrabold" style={{ fontSize: 18, color: INK }}>4 out of 4</span>} /><Caption>All 4 names back</Caption></Col>
    </div>
  );
}

/* ── part 3: mark and count ────────────────────────────────────────── */
function TestFour() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(18) }}>
      <Col><span className="flex" style={{ gap: px(12) }}>{N03_REFS.four.map((r, k) => <Ex key={r} r={r} size={92} tilt={TILTS[k]} dashed />)}</span><Caption>Four new drawings: two circles, two triangles</Caption></Col>
      <Into />
      <Col><AiBox width={140} tag={PRACTICE} screen={<Ask size={18} />} /><Caption>Guess first, then test</Caption></Col>
    </div>
  );
}
/** the two triangles: one right, one wrong (sam-triangle says triangle; vis-triangle-1 says circle; both pinned) */
function MarkRightWrong() {
  const rows: [string, string][] = [[N03_REFS.four[1], FOUR_SAYS[1]], [N03_REFS.four[3], FOUR_SAYS[3]]];
  return (
    <div className="flex items-start justify-center" style={{ gap: px(56) }}>
      {rows.map(([r, says], k) => {
        const right = says === shapeOf(r);
        return (
          <Col key={r} gap={8}>
            <Ex r={r} size={120} tilt={TILTS[k]} />
            <span className="flex items-center" style={{ gap: 8 }}><Caption>The practice AI says</Caption><SlideTag name={name(says)} wrong={!right} /></span>
            <Mark right={right} size={20} />
          </Col>
        );
      })}
    </div>
  );
}
function CountScore() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(28) }}>
      <span className="grid" style={{ gridTemplateColumns: "auto auto auto auto", columnGap: px(14), rowGap: px(8), alignItems: "center" }}>
        {N03_REFS.four.map((r, k) => {
          const right = FOUR_SAYS[k] === shapeOf(r);
          return [
            <Num key={`n${k}`} n={k + 1} />,
            <Ex key={r} r={r} size={58} tilt={TILTS[k]} />,
            <SlideTag key={`t${k}`} name={name(FOUR_SAYS[k])} wrong={!right} />,
            <Mark key={`m${k}`} right={right} size={16} />,
          ];
        })}
      </span>
      <Into />
      <Col gap={4}>
        <span className="font-extrabold whitespace-nowrap" style={{ fontSize: 40, color: INK, border: "4px solid #3B4A6B", borderRadius: 16, padding: `${px(6)} ${px(22)}`, background: "#FFFDF8" }}>3 out of 4</span>
        <Caption color={PURPLE}>The practice AI's score</Caption>
      </Col>
    </div>
  );
}
function Routine() {
  const parts: [string, ReactNode][] = [
    ["Guess", <span key="a" className="flex" style={{ gap: 10 }}><Col gap={2}><span aria-hidden style={{ fontSize: 30 }}>☝️</span><Caption>Circle</Caption></Col><Col gap={2}><span aria-hidden style={{ fontSize: 30 }}>✌️</span><Caption>Triangle</Caption></Col></span>],
    ["Test", <AiBox key="b" width={100} screen={<Ask size={14} />} />],
    ["Did it say my guess?", <span key="c" className="font-extrabold" style={{ fontSize: 18, color: INK }}>Yes or no</span>],
    ["Does its answer fit?", <span key="d" className="flex flex-col items-center" style={{ gap: 4 }}><Mark right size={15} /><Mark right={false} size={15} /></span>],
  ];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(12) }}>
      <div className="flex items-start justify-center" style={{ gap: px(8) }}>
        {parts.map(([word, pic], k) => (
          <span key={word} className="flex items-start" style={{ gap: px(8) }}>
            {k ? <span style={{ marginTop: px(62) }}><Into /></span> : null}
            <span className="flex flex-col items-center text-center" style={{ gap: px(8), width: px(140) }}>
              <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(100) }}>{pic}</span>
              <Line size={16} color={BLUE}>{word}</Line>
            </span>
          </span>
        ))}
      </div>
      <Line size={17} color={INK}>After four drawings, I count the rights: <B>___ out of 4</B>.</Line>
    </div>
  );
}

/* ── part 4 ────────────────────────────────────────────────────────── */
function CheckTrue() {
  const lines = ["I tested 10 drawings, so my AI learned them.", "It got one triangle right, so it gets every triangle right.", "A new drawing can show me a mistake."];
  return (
    <div className="flex flex-col items-start" style={{ gap: px(14) }}>
      {lines.map((l, k) => (
        <span key={l} className="flex items-center" style={{ gap: px(12) }}><Num n={k + 1} /><Line size={20} left>{l}</Line></span>
      ))}
      <span className="flex items-center" style={{ gap: px(18), alignSelf: "center" }}>
        <span className="flex items-center" style={{ gap: 6 }}><span aria-hidden style={{ fontSize: 28 }}>👍</span><Caption>True</Caption></span>
        <span className="flex items-center" style={{ gap: 6 }}><span aria-hidden style={{ fontSize: 28 }}>👎</span><Caption>Not true</Caption></span>
      </span>
    </div>
  );
}
function BigIdeas() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(8) }}>
      <Line size={18} color={INK}>Does my AI really work? <B>Test it with new drawings, and count.</B></Line>
      <HeadlineIdeas ideas={[
        ["Its own examples give back their names", "That shows nothing new."],
        ["A new-drawing test", "uses drawings it never learned from."],
        ["I mark each answer, then count", "right or wrong; ___ out of 4."],
        ["I guess, then I check", "My AI can be wrong."],
      ]} />
    </div>
  );
}

export const AI02_N03_DIAGRAMS = {
  "ai02n03-big-question": BigQuestion,
  "ai02n03-taught-gives-name": TaughtGivesName,
  "ai02n03-new-drawing-test": NewDrawingTest,
  "ai02n03-check-why": CheckWhy,
  "ai02n03-test-four": TestFour,
  "ai02n03-mark-right-wrong": MarkRightWrong,
  "ai02n03-count-score": CountScore,
  "ai02n03-routine": Routine,
  "ai02n03-check-true": CheckTrue,
  "ai02n03-big-ideas": BigIdeas,
};
