/**
 * Teach the Machine Lesson 5 ("Can I Make It Better?"): the SAME slides with the better picture layer Lessons 1-4
 * got (DoodleM8L1Better.tsx … DoodleM8L4Better.tsx). Titles, lines and every real answer are unchanged: the
 * practice picture AI before and after Teach adds ONE example of the missing kind (lib/doodle/m8l5Activities).
 * "Changed is not always better" stays a teaching diagram of the four outcomes, not an AI result. Drawings as
 * crayon on paper, no bordered cards, no dashed boxes (dashed means "drop here" on a board: an empty place here is
 * a quiet sheet with a "?"), hairlines, the spacing rule and the slide tag.
 * Today's pictures stay in DoodleM8L5Diagrams.tsx (its helpers still serve the boards) for /preview-learn.html?lesson=5.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { INK, MUTED, RED } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, Drawing, HAIR, IdeaCards, Into, Line, Num, Rows, RulesCard, Said, Sheet, SlideTag } from "./DoodleM8L1Better";
import { Captioned1, Examples, Flow } from "./DoodleM8L3Better";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { practicePictureAI } from "@/lib/doodle/m8l3Activities";
import { REF, classExample, lessonSetup, practiceAfter, sayFor, type RunDrawing } from "@/lib/doodle/m8l5Activities";
import type { Doodle } from "@/lib/trainer/raster";

const NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };
const GREEN = "#2E9E5B";
/** right / wrong as the boards mark it: a green ✓ or a red ✗, never emoji */
const Tick = ({ ok }: { ok: boolean }) => <span style={{ color: ok ? "#15803d" : "#b91c1c" }}>{ok ? "✓" : "✗"}</span>;
const AMBER = "#B45309";
const QUIET = "#B9A8E0";
const doodleOf = (ref: string) => packCardRef(ref)!.doodle as Doodle;
const TeachButton = () => <span className="rounded-full font-extrabold shrink-0" style={{ padding: "12px 18px", fontSize: 16, color: "#fff", background: INK, boxShadow: "0 4px 0 #0f172a" }}>🧠 Teach</span>;
/** a place with nothing in it yet: a quiet sheet with a "?" (never dashed: dashed means "drop here") */
const Unknown = ({ size, tint = QUIET }: { size: number; tint?: string }) => (
  <Sheet size={size}><span className="font-extrabold" style={{ fontSize: Math.max(18, Math.round(size * 0.3)), color: tint }}>?</span></Sheet>
);
function useL5() {
  return useMemo(() => {
    const ai = practicePictureAI();
    const { trick, choices } = lessonSetup(null, null);
    const after = practiceAfter(classExample());
    return { ai, trick, choices, after, missing: doodleOf(REF.optionB), up: doodleOf(REF.optionA) };
  }, []);
}
const pic = (d: RunDrawing, size: number, tilt = 0) => <Drawing doodle={d.doodle!} size={size} tilt={tilt} label={d.label} />;

/* ── 1 · remember Lesson 4: a turned drawing can fool it ────────────────── */
function LastTime() {
  const { ai, trick } = useL5();
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <Flow gap={26}>
        <Captioned1 pic={pic(trick, 110, -2)} cap={<Caption>A turned triangle</Caption>} />
        <Into />
        <Captioned1 pic={<AiBox width={150} lit tag="Practice" screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: 18, color: RED }}>{NAME[sayFor(ai, trick)]}</strong></span>} />} cap={<Caption color={RED}>That does not fit</Caption>} />
      </Flow>
      <span className="block text-center" style={{ maxWidth: 520 }}><Line color={MUTED}>It only learned the kinds it was shown. “It never saw one drawn this way.”</Line></span>
    </div>
  );
}

/* ── 2 · today: three ideas, each with its own small picture ────────────── */
/** the three ideas' small pictures: the opener shows them, and the big ideas show them again at the end */
function todayPictures({ missing, trick }: ReturnType<typeof useL5>): ReactNode[] {
  return [
    <span key="a" className="flex items-center" style={{ gap: 8 }}><span className="font-extrabold" style={{ fontSize: 24, color: "#E8731A" }}>+</span>
      <span className="flex flex-col items-center" style={{ gap: px(8) }}><Drawing doodle={missing} size={60} tilt={-2} label="the missing kind" /><SlideTag name="Triangle" /></span></span>,
    <span key="b" className="flex items-end" style={{ gap: 8 }}>
      {(["Before", "After"] as const).map((w, k) => <span key={w} className="flex flex-col items-center" style={{ gap: 6 }}>{pic(trick, 52, k ? 2 : -2)}<span className="font-bold" style={{ fontSize: 12, color: MUTED }}>{w}</span></span>)}
    </span>,
    <span key="c" className="flex items-center font-extrabold" style={{ gap: 6, fontSize: 26 }}><Tick ok /><Into /><Tick ok={false} /></span>,
  ];
}
function Today() {
  const pics = todayPictures(useL5());
  const ideas: [ReactNode, ReactNode][] = [
    [pics[0], <>Teach it <B>the kind it is missing</B>.</>],
    [pics[1], <>Test <B>the same drawings</B>, before and after.</>],
    [pics[2], <><B>Changed</B> is not always <B>better</B>.</>],
  ];
  return <Cols width={210} items={ideas.map(([p, text], k) => <><Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(104) }}>{p}</span><Line>{text}</Line></>)} />;
}

/* ── 3 · teach it the missing kind ──────────────────────────────────────── */
function MissingKind() {
  const { ai } = useL5();
  const steps: ReactNode[] = [<>Find a drawing that <B>fooled it</B>.</>, <>Draw a <B>new one</B> like it, with its <B>right name</B>.</>, <>Check the name. <B>Don’t press Teach yet!</B></>];
  return (
    <div className="flex items-center justify-center" style={{ gap: px(30) }}>
      <Captioned1 pic={
        <span className="flex items-end" style={{ gap: px(12) }}>
          <Examples examples={ai.examples} size={48} />
          {/* the missing kind: an empty place, its name tag waiting */}
          <span className="inline-flex flex-col items-center" style={{ gap: px(10) }}><Unknown size={56} tint={AMBER} /><SlideTag name="?" /></span>
        </span>} cap={<Caption>Its examples, and the missing kind</Caption>} />
      <Rows width={300} pic={0} rows={steps.map((t, k) => [<Num key="n" n={k + 1} />, null, <Line key="t" left>{t}</Line>])} />
    </div>
  );
}

/* ── 4 · test the same drawings, before and after ───────────────────────── */
function SameDrawings() {
  const { choices } = useL5();
  const set = (label: string, n: number) => (
    <span className="flex flex-col items-center" style={{ gap: px(12) }}>
      <span className="flex items-center" style={{ gap: 8 }}><Num n={n} /><Line size={16}>{label}</Line></span>
      <span className="grid" style={{ gridTemplateColumns: "repeat(2, auto)", gap: px(10) }}>{choices.map((c, k) => <span key={c.id}>{pic(c, 54, [-2, 1.5, -1, 2][k % 4])}</span>)}</span>
    </span>
  );
  return (
    <Flow gap={20}>
      {set("Before: test", 1)}
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Num n={2} /><TeachButton /></span>
      <Into />
      {set("After: test again", 3)}
    </Flow>
  );
}

/* ── 5 · say it with me: the SAME drawing, never a neater copy ──────────── */
function SameChant() {
  const { trick, missing } = useL5();
  return (
    <Cols width={340} items={[
      <><span className="grid place-items-center" style={{ height: px(130) }}>
          <span className="font-extrabold" style={{ fontSize: 18, lineHeight: 1.35, color: INK, maxWidth: px(240), padding: "12px 16px", background: "#fff", borderRadius: "16px 16px 16px 4px", boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.10)", textAlign: "center" }}>“Same drawings. Only its examples changed.”</span>
        </span>
        <Caption>What we say</Caption></>,
      <><span className="flex items-end" style={{ gap: px(18), height: px(130) }}>
          <span className="flex flex-col items-center" style={{ gap: 6 }}>{pic(trick, 76, -2)}<span className="font-bold" style={{ fontSize: 13, color: GREEN }}>✓ The same one</span></span>
          <span className="flex flex-col items-center" style={{ gap: 6 }}><Drawing doodle={missing} size={76} tilt={2} label="drawn again, neater" /><span className="font-bold" style={{ fontSize: 13, color: RED }}>✗ Drawn again</span></span>
        </span>
        <Line>Draw it again, neater? That is a <B>different drawing</B>. Run the very same one.</Line></>,
    ]} />
  );
}

/* ── 6 · the paper game: before and after (the TEACHER is the picture AI: an online class) ── */
function PaperGame() {
  const { ai, missing, trick } = useL5();
  const four = [ai.examples.find((e) => e.name === "circle")!, ai.examples.filter((e) => e.name === "circle")[1], ...ai.examples.filter((e) => e.name === "triangle").slice(0, 2)];
  const steps: [ReactNode, ReactNode][] = [
    [<span key="a" className="grid" style={{ gridTemplateColumns: "repeat(2, auto)", gap: 6 }}>{four.map((e, k) => <Drawing key={e.id} doodle={packCardRef(e.packRef!)!.doodle as Doodle} size={40} tilt={[-2, 1.5, -1, 2][k]} label={`a ${e.name} example`} />)}</span>,
      <>Your teacher lays out <B>four paper examples</B>: two circles, two triangles pointing up.</>],
    [<span key="b" className="flex flex-col items-center" style={{ gap: 6 }}>{pic(trick, 70, 2)}<span className="font-bold" style={{ fontSize: 12, color: MUTED }}>Before</span></span>,
      <>You draw a <B>turned triangle</B>. BEFORE: your teacher points to the most alike. What name?</>],
    [<span key="c" className="flex items-center" style={{ gap: 6 }}><span className="font-extrabold" style={{ fontSize: 22, color: "#E8731A" }}>+</span>
      <span className="flex flex-col items-center" style={{ gap: px(8) }}><Drawing doodle={missing} size={60} tilt={-2} label="one new turned example" /><SlideTag name="Triangle" /></span></span>,
      <>Add <B>one new example</B>: you draw a turned triangle, named Triangle.</>],
    [<span key="d" className="flex flex-col items-center" style={{ gap: 6 }}>{pic(trick, 70, 2)}<span className="font-bold" style={{ fontSize: 12, color: MUTED }}>After</span></span>,
      <>AFTER: the <B>same</B> turned drawing. Your teacher points again. Did the name change?</>],
  ];
  return <RulesCard steps={steps} picH={100} />;
}

/* ── 7 · the four ways a drawing can go (a teaching picture, not an AI result) ── */
function FourWays() {
  const ways: [string, boolean, boolean, boolean, string][] = [
    ["Got better", true, false, true, GREEN], ["Got worse", true, true, false, RED], ["Stayed wrong", false, false, false, AMBER], ["Stayed right", false, true, true, "#334155"],
  ];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(20) }}>
      {/* the answer changed (top row) or stayed the same (bottom row): changed is not always better */}
      <div className="grid items-center" style={{ gridTemplateColumns: `auto repeat(2, ${px(210)})`, columnGap: px(24), rowGap: px(26) }}>
        {[ways.slice(0, 2), ways.slice(2)].map((row, r) => [
          <span key={`l${r}`} className="font-bold" style={{ fontSize: 14, color: MUTED, textAlign: "right" }}>{r ? "Same answer" : "Changed answer"}</span>,
          ...row.map(([title, , before, after, tone]) => (
            <span key={title} className="flex flex-col items-center" style={{ gap: px(8) }}>
              <span className="flex items-center font-extrabold" style={{ gap: 8, fontSize: 30 }}><Tick ok={before} /><Into /><Tick ok={after} /></span>
              <Line color={tone} size={16}>{title}</Line>
            </span>
          )),
        ])}
      </div>
      <Caption>Before → after. ✗ wrong · ✓ right</Caption>
    </div>
  );
}

/* ── 8 · we tried these, not every drawing ──────────────────────────────── */
function NotAll() {
  const { ai, after, choices } = useL5();
  return (
    <div className="flex items-stretch justify-center">
      <span className="flex flex-col items-center" style={{ gap: px(14), padding: `0 ${px(26)}` }}>
        <Line size={16}>We tried</Line>
        <span className="grid" style={{ gridTemplateColumns: "repeat(2, auto)", gap: `${px(14)} ${px(14)}` }}>
          {choices.map((c, k) => <span key={c.id} className="flex flex-col items-center" style={{ gap: px(8) }}>{pic(c, 58, [-2, 1.5, -1, 2][k % 4])}<span className="font-bold whitespace-nowrap" style={{ fontSize: 13, color: MUTED }}>{NAME[sayFor(ai, c)]} → {NAME[sayFor(after, c)]}</span></span>)}
        </span>
      </span>
      <span style={{ width: 1, background: HAIR }} />
      <span className="flex flex-col items-center" style={{ gap: px(14), padding: `0 ${px(26)}` }}>
        <Line size={16}>Not tried yet</Line>
        <span className="grid" style={{ gridTemplateColumns: "repeat(4, auto)", gap: px(10) }}>{Array.from({ length: 12 }, (_, k) => <Unknown key={k} size={46} />)}</span>
      </span>
    </div>
  );
}

/* ── 9 · the big ideas ──────────────────────────────────────────────────── */
/** the opener's pictures again, the third one as two of the four ways (the slide's own words: it can get worse or
 *  stay wrong); the opener's small ✓ → ✗ was a 26px line lost in a card */
function BigIdeas() {
  const pics = todayPictures(useL5());
  const ways: [boolean, boolean, string, string][] = [[true, false, "Got worse", RED], [false, false, "Stayed wrong", AMBER]];
  return <IdeaCards ideas={[
    { head: "Teach it the missing kind", rest: "A new example like the drawing that fooled it, with its right name.", picture: pics[0] },
    { head: "Test the same drawings", rest: "Before and after. Only its examples changed.", picture: pics[1] },
    { head: "Changed is not always better", rest: "It can stay wrong or get worse. We haven’t tried every drawing.",
      picture: <span className="flex flex-col items-center" style={{ gap: px(14) }}>{ways.map(([before, after, title, tone]) => (
        <span key={title} className="flex flex-col items-center" style={{ gap: 2 }}>
          <span className="flex items-center font-extrabold" style={{ gap: 8, fontSize: 36, lineHeight: 1.1 }}><Tick ok={before} /><Into /><Tick ok={after} /></span>
          <Line color={tone} size={16}>{title}</Line>
        </span>
      ))}</span> },
  ]} />;
}

export const DOODLE_M8L5_BETTER_DIAGRAMS = {
  "m8l5-last-time": LastTime,
  "m8l5-today": Today,
  "m8l5-missing-kind": MissingKind,
  "m8l5-same-drawings": SameDrawings,
  "m8l5-same-chant": SameChant,
  "m8l5-paper-game": PaperGame,
  "m8l5-four-ways": FourWays,
  "m8l5-not-all": NotAll,
  "m8l5-big-ideas": BigIdeas,
};
