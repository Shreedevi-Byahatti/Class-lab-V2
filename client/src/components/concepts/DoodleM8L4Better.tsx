/**
 * Teach the Machine Lesson 4 ("Can I Find Where It Goes Wrong?"): the SAME slides with the better picture layer
 * Lessons 1-3 got (DoodleM8L1Better.tsx … DoodleM8L3Better.tsx). Titles, lines, reveals and every real answer
 * are unchanged. Its picture box is still the ENGINE's own crop-and-stretch (`BoxView`, pinned to get the same
 * answer), the one object that carries this lesson's idea; around it: drawings as crayon on paper, no bordered
 * cards, hairlines, the spacing rule (tag 10 under its paper · rows 22 · groups 28+ · captions 16 under) and the
 * slide tag. A drawing "on its paper" keeps where it sits and how big it is (it is the point of the slide).
 * Today's pictures stay in DoodleM8L4Diagrams.tsx (its parts still serve the boards) for /preview-learn.html?lesson=4.
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BoxView } from "./DoodleM8L4Diagrams";
import { INK, MUTED, RED } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, Drawing, HAIR, IdeaCards, Into, Line, Num, Rows, RulesCard, Said, Sheet } from "./DoodleM8L1Better";
import { Captioned1, Examples, Flow, Unknown } from "./DoodleM8L3Better";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { practicePictureAI } from "@/lib/doodle/m8l3Activities";
import { CHANGES, L1_TURNED_REF, askDoodle, changed, stretchToBox } from "@/lib/doodle/m8l4Activities";
import type { Doodle } from "@/lib/trainer/raster";

const NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };
const BOX_BLUE = "#3B82F6";

/** a drawing on its paper exactly as drawn: where it sits and how big (no crop), crayon line, no tile border */
function OnPaper({ doodle, size, tilt = 0, label = "a drawing on paper" }: { doodle: Doodle; size: number; tilt?: number; label?: string }) {
  return (
    <Sheet size={size} tilt={tilt}>
      <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ display: "block", width: px(size), height: px(size) }}>
        {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="#2F2A45" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
    </Sheet>
  );
}
/** a square drawn on paper (the paper game's box); `children` is what is drawn inside it */
function PaperBox({ size, children, tilt = 0 }: { size: number; children?: ReactNode; tilt?: number }) {
  return (
    <Sheet size={size} tilt={tilt}>
      <span className="grid place-items-center" style={{ width: px(size * 0.74), height: px(size * 0.74), border: `2.5px solid ${BOX_BLUE}`, borderRadius: 4 }}>{children}</span>
    </Sheet>
  );
}
function useL4() {
  return useMemo(() => {
    const ai = practicePictureAI();
    const turned = packCardRef(L1_TURNED_REF)!.doodle as Doodle;
    return { ai, turned, r: askDoodle(ai, turned)!, moved: changed(CHANGES.find((c) => c.id === "moved")!), spun: changed(CHANGES.find((c) => !c.same)!) };
  }, []);
}

/* ── 1 · remember Lesson 1's drawing: what did it say? ─────────────────── */
function Remember({ revealed }: { revealed?: boolean; projectId?: string }) {
  const { turned, r } = useL4();
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <Flow gap={26}>
        <Captioned1 pic={<Drawing doodle={turned} size={110} tilt={-2} label="Lesson 1’s drawing" />} cap={<Caption>Lesson 1’s drawing</Caption>} />
        <Into />
        <Captioned1 pic={<AiBox width={150} lit={revealed} tag="Practice" screen={revealed ? <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: 18, color: RED }}>{NAME[r.says]}</strong></span> : <Unknown />} />}
          cap={<Caption color={revealed ? RED : MUTED}>{revealed ? "That does not fit" : "What did it say?"}</Caption>} />
      </Flow>
      <span className="block text-center" style={{ maxWidth: 520 }}><Line color={MUTED}>It says the name of the most alike example. A fair test is a new drawing.</Line></span>
    </div>
  );
}

/* ── 2 · today: three ideas, each with its own small picture ────────────── */
/** the three ideas' small pictures: the opener shows them, and the big ideas show them again at the end */
function todayPictures({ ai, spun }: ReturnType<typeof useL4>): ReactNode[] {
  const ups = ai.examples.filter((e) => e.name === "triangle");
  return [
    <span key="a" className="flex" style={{ gap: 6 }}>{ups.map((e, k) => <Drawing key={e.id} doodle={packCardRef(e.packRef!)!.doodle as Doodle} size={48} tilt={[-2, 1.5, -1][k]} label="a triangle example" />)}</span>,
    <span key="b" className="flex items-center" style={{ gap: 8 }}><Drawing doodle={spun} size={64} tilt={2} label="a turned triangle" /><span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span></span>,
    <AiBox key="c" width={96} lit tag="Practice" />,
  ];
}
function Today() {
  const pics = todayPictures(useL4());
  const ideas: [ReactNode, ReactNode][] = [
    [pics[0], <>It only learned <B>the kinds it was shown</B>.</>],
    [pics[1], <>Some changes <B>can fool it</B>. Some can’t.</>],
    [pics[2], <><B>Fooled is not broken.</B> We can see why.</>],
  ];
  return <Cols width={210} items={ideas.map(([pic, text], k) => <><Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(96) }}>{pic}</span><Line>{text}</Line></>)} />;
}

/* ── 3 · it only learned the kinds it was shown ─────────────────────────── */
function OnlyKinds() {
  const { ai, turned } = useL4();
  return (
    <div className="flex items-stretch justify-center">
      <span className="flex flex-col items-center justify-center" style={{ gap: px(16), padding: `0 ${px(28)}` }}>
        <Examples examples={ai.examples} size={54} />
        <Caption>Its examples</Caption>
      </span>
      <span style={{ width: 1, background: HAIR }} />
      <span className="flex flex-col items-center justify-center" style={{ gap: px(16), padding: `0 ${px(28)}` }}>
        <Drawing doodle={turned} size={124} tilt={2} label="a triangle pointing down" />
        <Caption color={RED}>A kind it never saw</Caption>
      </span>
    </div>
  );
}

/* ── 4 · its picture box: it stretches every drawing to fill it ─────────── */
function PictureBox() {
  const { moved } = useL4();
  return (
    <Flow gap={30}>
      <Captioned1 pic={<OnPaper doodle={moved} size={150} tilt={-1.5} label="a small drawing up in a corner" />} cap={<Caption>Your drawing: small, up in a corner</Caption>} />
      <Into />
      <Captioned1 pic={<BoxView doodle={moved} size={128} />} cap={<Caption color="#1d4ed8">In its picture box: it fills the box</Caption>} />
    </Flow>
  );
}

/* ── 5 · turning can fool it: the box never turns it back ───────────────── */
function Turning() {
  const { ai, spun } = useL4();
  return (
    <div className="flex items-stretch justify-center">
      <span className="flex flex-col items-center justify-center" style={{ gap: px(16), padding: `0 ${px(28)}` }}>
        <Examples examples={ai.examples.filter((e) => e.name === "triangle")} size={64} />
        <Caption>Its triangle examples point up</Caption>
      </span>
      <span style={{ width: 1, background: HAIR }} />
      <span className="flex flex-col items-center justify-center" style={{ gap: px(16), padding: `0 ${px(28)}` }}>
        <BoxView doodle={spun} size={116} ring={RED} />
        <Caption color={RED}>Our turned drawing, in its box</Caption>
      </span>
    </div>
  );
}

/* ── 5b · my clue, its way: a person counts corners, it finds the most alike picture ── */
function ClueWay() {
  const { ai, turned, r } = useL4();
  const nearest = ai.examples.find((e) => e.id === r.nearestId)!;
  return (
    <Cols width={360} items={[
      <><span className="flex flex-col items-center justify-center" style={{ gap: px(12), height: px(190) }}>
          <Drawing doodle={turned} size={136} tilt={-2} label="our turned triangle" />
          <span className="flex items-center" style={{ gap: px(6) }} aria-label="3 corners">
            {[1, 2, 3].map((n) => <span key={n} className="grid place-items-center font-extrabold" style={{ width: px(26), height: px(26), borderRadius: 99, fontSize: 14, color: "#fff", background: "#F59E0B" }}>{n}</span>)}
          </span>
        </span>
        <Line>I count <B>3 corners</B>: a triangle!</Line></>,
      <><span className="flex items-center" style={{ gap: px(12), height: px(190) }}>
          <Examples examples={[nearest]} size={92} />
          <Into />
          <AiBox width={150} lit tag="Practice" screen={<Said said={NAME[r.says]} size={16} />} />
        </span>
        <Line>It finds <B>the most alike picture</B>. That one is a {NAME[r.says].toLowerCase()}.</Line></>,
    ]} />
  );
}

/* ── 8b · real AI gets fooled too: a phone's photo search ────────────────── */
function PhotoSearch() {
  const photos: [string, boolean][] = [["🐕", false], ["🐶", false], ["🐈", true], ["🐕‍🦺", false]];
  const rows: [string, ReactNode][] = [
    ["📚", <>It learned dogs from <B>examples</B>.</>],
    ["🐈", <>This cat looked like its dog examples. <B>It was fooled.</B></>],
    ["🧑‍🔬", <>A person <B>checks</B>.</>],
  ];
  return (
    <div className="flex items-center justify-center" style={{ gap: px(44) }}>
      <span className="flex flex-col" aria-label="a phone searching for dog photos" style={{ width: px(190), padding: px(12), gap: px(10), borderRadius: 26, background: "#2B3142" }}>
        <span className="font-extrabold" style={{ fontSize: 15, color: INK, background: "#fff", borderRadius: 12, padding: "6px 10px" }}>🔍 dog</span>
        <span className="grid" style={{ gridTemplateColumns: "1fr 1fr", gap: px(8) }}>
          {photos.map(([p, wrong], k) => (
            <span key={k} className="grid place-items-center" style={{ height: px(76), borderRadius: 12, fontSize: 40, background: "#F4F1EA", outline: wrong ? `3px solid ${RED}` : undefined, outlineOffset: 2 }}>{p}</span>
          ))}
        </span>
      </span>
      <span className="flex flex-col" style={{ gap: px(22) }}>
        {rows.map(([icon, text], k) => (
          <span key={k} className="flex items-center" style={{ gap: px(14), maxWidth: px(330) }}>
            <span aria-hidden style={{ fontSize: 34, lineHeight: 1 }}>{icon}</span><Line left>{text}</Line>
          </span>
        ))}
      </span>
    </div>
  );
}

/* ── 6 · paper game: be the picture box (four steps) ────────────────────── */
function PaperGame() {
  const { moved, spun } = useL4();
  const box = useMemo(() => stretchToBox(moved), [moved]);
  const boxSpun = useMemo(() => stretchToBox(spun), [spun]);
  const inBox = (d: Doodle, label: string) => (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ display: "block", width: "100%", height: "100%" }}>
      {d.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${8 + x * 84},${8 + y * 84}`).join(" ")} fill="none" stroke="#2F2A45" strokeWidth={5} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
  const steps: [ReactNode, ReactNode][] = [
    [<OnPaper key="a" doodle={moved} size={92} tilt={-2} label="a small triangle in a corner" />, <>Partner A draws a <B>small triangle</B> in a corner of the paper.</>],
    [<PaperBox key="b" size={92} tilt={1.5} />, <>Partner B draws a <B>big square box</B> on a new paper.</>],
    [<PaperBox key="c" size={92} tilt={-1}>{inBox(box, "the triangle stretched to fill the box")}</PaperBox>, <>B draws it again, <B>stretched to fill the box</B>.</>],
    [<PaperBox key="d" size={92} tilt={2}>{inBox(boxSpun, "the turned triangle, still pointing down")}</PaperBox>, <>Now A <B>turns the paper</B>. B fills a box again. Which way does it point?</>],
  ];
  return <RulesCard steps={steps} picH={112} />;
}

/* ── 7 · say it with me: “It never saw one drawn this way.” ─────────────── */
function NeverSaw() {
  const { ai, turned, r } = useL4();
  const nearest = ai.examples.find((e) => e.id === r.nearestId)!;
  return (
    <Cols width={330} items={[
      <><span className="flex items-center" style={{ gap: px(12), height: px(130) }}>
          <Drawing doodle={turned} size={96} tilt={-2} label="our turned drawing" />
          {/* what we say, as a speech bubble (paper, soft shadow) */}
          <span className="font-extrabold" style={{ fontSize: 16, lineHeight: 1.35, color: INK, maxWidth: px(150), padding: "10px 14px", background: "#fff", borderRadius: "16px 16px 16px 4px", boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.10)" }}>“It never saw one drawn this way.”</span>
        </span>
        <Caption>What we say</Caption></>,
      <><span className="flex items-center" style={{ gap: px(10), height: px(130) }}>
          <Examples examples={[nearest]} size={70} />
          <Into />
          <AiBox width={110} lit tag="Practice" screen={<Said said={NAME[r.says]} size={14} />} />
        </span>
        <Line>None of its examples is <B>drawn this way</B>, so the most alike one had the wrong name.</Line></>,
    ]} />
  );
}

/* ── 8 · fooled is not broken ───────────────────────────────────────────── */
function NotBroken() {
  const rows: [string, ReactNode][] = [
    ["🔁", <>It is <B>the same as before</B>. Testing did not change it.</>],
    ["🔍", <>We found <B>where it goes wrong</B>: a kind it never saw.</>],
    ["🧑‍🔬", <>Finding it is <B>a person’s job</B>. People check.</>],
    ["✅", <>The drawings it got right, it <B>still gets right</B>.</>],
  ];
  // two rows of two, each fact beside its picture word (two thin lists side by side left the slide empty)
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(290)})`, columnGap: px(40), rowGap: px(30) }}>
      {rows.map(([icon, text], k) => (
        <span key={k} className="flex items-center" style={{ gap: px(14) }}>
          <span aria-hidden style={{ fontSize: 40, lineHeight: 1 }}>{icon}</span><Line left>{text}</Line>
        </span>
      ))}
    </div>
  );
}

/* ── 9 · the big ideas ──────────────────────────────────────────────────── */
function BigIdeas() {
  const pics = todayPictures(useL4());
  return <IdeaCards ideas={[
    { head: "It only learned the kinds it was shown", rest: "Bigger or moved looks the same in its box.", picture: pics[0] },
    { head: "Turning can fool it", rest: "The box never turns it back.", picture: pics[1] },
    { head: "Fooled is not broken", rest: "“It never saw one drawn this way.”", picture: pics[2] },
  ]} />;
}

export const DOODLE_M8L4_BETTER_DIAGRAMS = {
  "m8l4-remember": Remember,
  "m8l4-today": Today,
  "m8l4-only-kinds": OnlyKinds,
  "m8l4-picture-box": PictureBox,
  "m8l4-turning": Turning,
  "m8l4-clue-way": ClueWay,
  "m8l4-paper-box": PaperGame,
  "m8l4-never-saw": NeverSaw,
  "m8l4-not-broken": NotBroken,
  "m8l4-photo-search": PhotoSearch,
  "m8l4-big-ideas": BigIdeas,
};
