/**
 * Teach the Machine Lesson 6 ("Can an Example Mislead It?"): the learning slides, drawn in the better picture layer
 * Lessons 1-5 have (DoodleM8L1Better.tsx … DoodleM8L5Better.tsx): drawings as crayon on paper, no bordered cards, no
 * dashed boxes, hairlines, the spacing rule and the slide tag. Every answer a slide shows is the real practice picture AI
 * with ONE triangle named Circle (lib/doodle/m8l6Activities, pinned by its test). "Remember" slides are teaching pictures
 * and claim no result; the slide after the run ("Why did only some flip?") shows what the engine really did.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { INK, MUTED, RED } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, DogPhoto, Drawing, HeadlineIdeas, Into, Line, Num, RulesCard, Rows, Sheet, SlideTag } from "./DoodleM8L1Better";
import { Captioned1, Examples, Flow } from "./DoodleM8L3Better";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { DOODLE_SHAPES } from "@/lib/trainer/packs";
import { vary, type Doodle } from "@/lib/trainer/raster";
import { FLIP_INDEX, NEW_REFS, WOBBLY_REFS, WRONG_REF, doodleOfRef, packAI, runNew } from "@/lib/doodle/m8l6Activities";

const QUIET = "#B9A8E0";
const doodleOf = (ref: string) => packCardRef(ref)!.doodle as Doodle;
const NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };
const TeachButton = ({ label = "🧠 Teach" }: { label?: string }) => <span className="rounded-full font-extrabold shrink-0" style={{ padding: "12px 18px", fontSize: 16, color: "#fff", background: INK, boxShadow: "0 4px 0 #0f172a" }}>{label}</span>;
/** a place with nothing in it yet: a quiet sheet with a "?" (never dashed: dashed means "drop here") */
const Unknown = ({ size }: { size: number }) => <Sheet size={size}><span className="font-extrabold" style={{ fontSize: Math.max(18, Math.round(size * 0.3)), color: QUIET }}>?</span></Sheet>;
/** a drawing on its sheet with its name tag under it (`wrong`: the tag is ringed red) */
const Named = ({ doodle, name, size = 70, tilt, wrong, label }: { doodle: Doodle; name: string; size?: number; tilt?: number; wrong?: boolean; label: string }) => (
  <span className="inline-flex flex-col items-center" style={{ gap: px(8) }}><Drawing doodle={doodle} size={size} tilt={tilt} label={label} /><SlideTag name={name} wrong={wrong} /></span>
);
const Says = ({ word, color = INK }: { word: string; color?: string }) => (
  <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: 18, color }}>{word}</strong></span>
);

function useL6() {
  return useMemo(() => {
    const ai = packAI();
    const rows = runNew(ai);
    const first6 = { ...ai, examples: ai.examples.slice(0, 6) };
    return {
      ai, first6, rows,
      wrong: doodleOfRef(WRONG_REF), news: NEW_REFS.map(doodleOfRef),
      wobbly: WOBBLY_REFS.map(doodleOfRef),
      missing: doodleOf("doodle-l5-kinds/kind-down-1"),
      byId: (id: string) => doodleOf(ai.examples.find((e) => e.id === id)!.packRef!),
    };
  }, []);
}

/* ── 1 · remember Lesson 5 ──────────────────────────────────────────────── */
function LastTime() {
  const { missing } = useL6();
  const three = <span className="flex items-center" style={{ gap: px(8) }}>{[0, 1, 2].map((k) => <Unknown key={k} size={56} />)}</span>;
  return (
    <div className="flex flex-col items-center" style={{ gap: px(16) }}>
      <Flow gap={22}>
        <Captioned1 pic={three} cap={<Caption>Before: the same drawings</Caption>} />
        <Into />
        <Captioned1 pic={<span className="flex items-center" style={{ gap: 8 }}><span className="font-extrabold" style={{ fontSize: 22, color: "#E8731A" }}>+</span><Named doodle={missing} name="Triangle" size={60} tilt={-2} label="the missing kind" /></span>} cap={<Caption>Teach + the missing kind</Caption>} />
        <Into />
        <Captioned1 pic={three} cap={<Caption>After: the same drawings</Caption>} />
      </Flow>
      <Line color={MUTED}>Same drawings. Only its examples changed.</Line>
    </div>
  );
}

/* ── 2 · today: three ideas ─────────────────────────────────────────────── */
function Today() {
  const { wobbly, wrong, news } = useL6();
  const sub = (t: string) => <Line size={14} color={MUTED}>{t}</Line>;
  const ideas: [ReactNode, ReactNode, ReactNode][] = [
    [<Named key="a" doodle={wobbly[0]} name="Circle" size={78} tilt={-2} label="a wobbly circle named Circle" />, <><B>Wobbly</B> is OK. A <B>wrong name</B> is not.</>, sub("Check the name, not the neatness.")],
    [<Named key="b" doodle={wrong} name="Circle" size={78} tilt={2} wrong label="a triangle named Circle" />, <>It can’t spot a wrong name. <B>I can.</B></>, sub("Find it. Fix the name. Teach again.")],
    [<span key="c" className="flex items-end" style={{ gap: 6 }}>{news.map((d, k) => <Drawing key={k} doodle={d} size={46} tilt={[-2, 1.5, -1][k]} label="a new triangle" />)}</span>, <>A wrong name fools <B>only some</B> drawings.</>, sub("We predict which. Then we run them.")],
  ];
  return <Cols width={230} items={ideas.map(([p, main, small], k) => <><Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(108) }}>{p}</span><Line>{main}</Line>{small}</>)} />;
}

/* ── 3 · remember Lesson 2: a wrong name teaches it wrong ───────────────── */
function WrongNameRecall() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(16) }}>
      <span className="inline-flex flex-col items-center" style={{ gap: px(8) }}><DogPhoto k={0} size={120} /><SlideTag name="cat" wrong /></span>
      <span className="block text-center" style={{ maxWidth: 520 }}><Line>The drawing is a <B>dog</B>. The name says <B>“cat”</B>.</Line></span>
    </div>
  );
}

/* ── 4 · new word: wobbly ───────────────────────────────────────────────── */
function Wobbly() {
  const { wobbly } = useL6();
  const veryWobbly = useMemo(() => vary(DOODLE_SHAPES.CIRCLE, 66811, { rot: 0.25, scale: [0.7, 0.95], jitter: 0.075, shift: 0.05 }), []);
  const three: [Doodle, string][] = [[DOODLE_SHAPES.CIRCLE, "neat"], [wobbly[0], "wobbly"], [veryWobbly, "very wobbly"]];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(16) }}>
      <Flow gap={30}>{three.map(([d, w], k) => <Captioned1 key={w} pic={<Named doodle={d} name="Circle" size={90} tilt={[-2, 1.5, -1][k]} label={`a ${w} circle`} />} cap={<Caption>{w}</Caption>} />)}</Flow>
      <Line color={MUTED}>Drawings can look different. They can share one name.</Line>
    </div>
  );
}

/* ── 5 · it can't spot a wrong name. I can. ─────────────────────────────── */
function CantSpot() {
  const { wrong } = useL6();
  return (
    <Cols width={250} items={[
      <><Named doodle={wrong} name="Circle" size={90} tilt={2} wrong label="a triangle named Circle" /><Caption>A triangle named Circle</Caption></>,
      <><AiBox width={150} lit tag="Practice" screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It just uses</span><strong style={{ fontSize: 18, color: INK }}>Circle</strong></span>} />
        <Line>It never says “that name looks wrong”.</Line></>,
      <><span className="grid place-items-center" style={{ height: px(110) }}><span className="font-extrabold" style={{ fontSize: 56, lineHeight: 1 }} aria-hidden>👎</span></span>
        <Line color={RED}>I can see it does not fit.</Line></>,
    ]} />
  );
}

/* ── 6 · remember Lesson 3: it says the name of the most alike example ──── */
function MostAlike() {
  const { first6, news } = useL6();
  const alike = useMemo(() => runNew(first6)[0], [first6]);
  return (
    <Flow gap={22}>
      <Captioned1 pic={<Drawing doodle={news[0]} size={86} tilt={-2} label="a new drawing" />} cap={<Caption>A new drawing</Caption>} />
      <Into />
      <Captioned1 pic={<Examples examples={first6.examples} size={44} glowId={alike.nearestId} />} cap={<Caption>Its examples. The most alike one is lit.</Caption>} />
      <Into />
      <Captioned1 pic={<Says word={NAME[alike.says]} />} cap={<Caption>It says that name</Caption>} />
    </Flow>
  );
}

/* ── 7 · the paper game: be the picture AI ──────────────────────────────── */
function PaperGame() {
  const { byId, wrong, news } = useL6();
  const cards: [Doodle, string, boolean?][] = [[byId("l1teach-circle-1"), "Circle"], [wrong, "Circle", true], [byId("l1teach-triangle-2"), "Triangle"]];
  const steps: [ReactNode, ReactNode][] = [
    [<span key="a" className="flex items-end" style={{ gap: 8 }}>{cards.map(([d, n, w], k) => <Named key={k} doodle={d} name={n} size={52} tilt={[-2, 1.5, -1][k]} wrong={w} label={`an example named ${n}`} />)}</span>,
      <>Your teacher holds up <B>3 example cards</B>. One is a triangle named Circle.</>],
    [<Drawing key="b" doodle={news[FLIP_INDEX]} size={80} tilt={2} label="a new drawing" />, <>Your teacher shows <B>a new drawing</B>.</>],
    [<span key="c" className="font-extrabold" style={{ fontSize: 48, lineHeight: 1 }} aria-hidden>👉</span>, <>Point to the <B>most alike</B> example card.</>],
    [<span key="d" className="flex items-center" style={{ gap: 8 }}><SlideTag name="Circle" /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>or</span><SlideTag name="Triangle" /></span>, <>Say <B>its name</B>. Then we see who got it.</>],
  ];
  return <RulesCard steps={steps} picH={100} />;
}

/* ── 8 · after the run: why only some flipped (the engine's real answers) ── */
function Reach() {
  const { rows, byId, wrong, news, ai } = useL6();
  const flip = rows[FLIP_INDEX], stay = rows[0];
  const side = (drawing: Doodle, r: typeof flip, nearest: Doodle, nearestName: string, cap: string, wrongOne: boolean) => (
    <span className="flex flex-col items-center" style={{ gap: px(14) }}>
      <span className="flex items-center" style={{ gap: px(14) }}>
        <Drawing doodle={drawing} size={76} tilt={-2} label="a new drawing" />
        <Into />
        <Named doodle={nearest} name={nearestName} size={76} tilt={2} wrong={wrongOne} label="its most alike example" />
        <Into />
        <Says word={NAME[r.says]} color={wrongOne ? RED : INK} />
      </span>
      <Caption color={wrongOne ? RED : MUTED}>{cap}</Caption>
    </span>
  );
  return (
    <div className="flex flex-col items-center" style={{ gap: px(20) }}>
      <div className="flex items-stretch justify-center">
        <span style={{ padding: `0 ${px(26)}` }}>{side(news[FLIP_INDEX], flip, wrong, "Circle", "Most alike: the wrong example", true)}</span>
        <span style={{ width: 1, background: "#EAE4F6" }} />
        <span style={{ padding: `0 ${px(26)}` }}>{side(news[0], stay, byId(stay.nearestId), NAME[ai.examples.find((e) => e.id === stay.nearestId)!.name], "Most alike: another example", false)}</span>
      </div>
      <Line>It flips when the <B>wrong example</B> is its <B>most alike</B> one.</Line>
    </div>
  );
}

/* ── 9 · find it, fix the name, teach again (said after the Lab) ────────── */
function FindFix() {
  const { wrong, news } = useL6();
  const steps: [ReactNode, ReactNode][] = [
    [<span key="a" className="flex items-center" style={{ gap: 12 }}><Drawing doodle={wrong} size={66} tilt={2} label="the triangle" /><span className="flex flex-col items-center" style={{ gap: 4 }}><SlideTag name="Circle" wrong /><Into up /><SlideTag name="Triangle" /></span></span>, <><B>Fix the name.</B> Keep the drawing.</>],
    [<TeachButton key="b" label="📚 Teach again" />, <>Then it changes.</>],
    [<span key="c" className="flex items-center" style={{ gap: 6 }}>{news.map((d, k) => <Drawing key={k} doodle={d} size={44} tilt={[-2, 1.5, -1][k]} label="a new triangle" />)}</span>, <>Test <B>the same drawings</B>.</>],
  ];
  return <Rows width={600} pic={150} rows={steps.map(([p, t], k) => [<Num key="n" n={k + 1} />, p, <Line key="t" left>{t}</Line>])} />;
}

/* ── 10 · the big ideas (the deck's "What we learned today") ────────────── */
function BigIdeas() {
  return <HeadlineIdeas ideas={[
    ["Wobbly is OK. A wrong name is not.", "Check the name, not the neatness."],
    ["It can’t spot a wrong name. I can.", "Find it. Fix the name. Teach again."],
    ["A wrong name fools only some drawings.", "We predict which. Then we run them."],
  ]} />;
}

export const DOODLE_M8L6_BETTER_DIAGRAMS = {
  "m8l6-last-time": LastTime,
  "m8l6-today": Today,
  "m8l6-wrong-name": WrongNameRecall,
  "m8l6-wobbly": Wobbly,
  "m8l6-cant-spot": CantSpot,
  "m8l6-most-alike": MostAlike,
  "m8l6-paper-game": PaperGame,
  "m8l6-reach": Reach,
  "m8l6-find-fix": FindFix,
  "m8l6-big-ideas": BigIdeas,
};
