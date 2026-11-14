/**
 * Teach the Machine Lesson 2 ("What Do Examples Teach It?"): the SAME slides with the better picture layer
 * Lesson 1 got (DoodleM8L1Better.tsx, Suneet 2026-11-12). Every slide keeps its title, line, reveal and
 * content (lesson JSON untouched); only the picture changes, by Lesson 1's three rules: no bordered cards,
 * real drawings as crayon on paper sheets, quiet parts on one scale. Today's pictures stay in
 * DoodleM8L2Diagrams.tsx / DoodleM8L1Diagrams.tsx for the local preview (/preview-learn.html?lesson=2).
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BLUE, GREEN, Hand, INK, MUTED, RED, SIGN_COLOR, type SignKind } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, DogPhoto, Drawing, HAIR, Into, Line, Num, PURPLE, Rows, Sheet, SlideInk, SlideTag } from "./DoodleM8L1Better";
import { packCardRef, preparedCards, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import type { Doodle } from "@/lib/trainer/raster";

/* ── the parts ─────────────────────────────────────────────────────── */
export const TILTS = [-2, 1.5, -1, 2, -1.5, 1];
/** the real pack drawings this lesson shows (the same ones as before) */
function useInk() {
  return useMemo(() => {
    const d = (r: string) => packCardRef(r)?.doodle as Doodle;
    return {
      circle: d("doodle-l1-teacher/l1teach-circle-1"), triangle: d("doodle-l1-teacher/l1teach-triangle-2"),
      triangles: ["doodle-l1-teacher/l1teach-triangle-3", "doodle-practice/practice-triangle-4", "doodle-practice/practice-triangle-2"].map(d),
      four: (["doodle-practice/practice-circle-4", "doodle-practice/practice-triangle-3", "doodle-l1-teacher/l1teach-circle-2", "doodle-practice/practice-triangle-4"]).map(d),
    };
  }, []);
}
/** a name tag that is wrong: the same tag, ringed red */
export const WrongTag = ({ name }: { name: string }) => <SlideTag name={name} wrong />;
/** an example: a drawing, its name tag just under it (10px: the two belong together), never narrower than the tag */
export function Example({ doodle, name, size, tilt = 0, wrong, label, ink }: { doodle: Doodle; name: string; size: number; tilt?: number; wrong?: boolean; label?: string; ink?: number }) {
  return (
    <span className="inline-flex flex-col items-center shrink-0" style={{ gap: px(10), minWidth: px(Math.max(size, 72)) }}>
      {ink ? <Sheet size={size} tilt={tilt}><SlideInk doodle={doodle} size={ink} label={label ?? `a drawing named ${name}`} /></Sheet>
        : <Drawing doodle={doodle} size={size} tilt={tilt} label={label ?? `a drawing named ${name}`} />}
      <span className="inline-flex" style={{ whiteSpace: "nowrap" }}>{wrong ? <WrongTag name={name} /> : <SlideTag name={name} />}</span>
    </span>
  );
}
/** pictures in one row, their captions in the next: every caption on one line */
export function Captioned({ items, gap = 28 }: { items: [ReactNode, ReactNode?][]; gap?: number }) {
  return (
    <div className="grid items-center justify-center" style={{ gridTemplateColumns: `repeat(${items.length}, auto)`, columnGap: px(gap), rowGap: px(16) }}>
      {items.map(([pic], k) => <span key={`p${k}`} className="flex justify-center">{pic}</span>)}
      {items.map(([, cap], k) => <span key={`c${k}`} className="flex justify-center">{cap ?? null}</span>)}
    </div>
  );
}
const Op = ({ children, h }: { children: ReactNode; h: number }) => <span className="grid place-items-center font-extrabold shrink-0" style={{ height: px(h), fontSize: 26, color: "#E8731A" }}>{children}</span>;
/** a name written in pencil on the paper (the paper game) */
const Written = ({ name, crossed }: { name: string; crossed?: boolean }) => (
  <span style={{ fontFamily: "'Comic Sans MS', 'Chalkboard SE', cursive", fontWeight: 700, fontSize: 16, lineHeight: 1.1, color: crossed ? MUTED : "#334155", textDecorationLine: crossed ? "line-through" : "none", textDecorationColor: RED, textDecorationThickness: 3 }}>{name}</span>
);
/** a sheet of paper with a drawing on it and the name written under it */
function PaperWithName({ doodle, size, children, tilt = 0 }: { doodle: Doodle; size: number; children: ReactNode; tilt?: number }) {
  return (
    <Sheet w={size} h={Math.round(size * 1.18)} tilt={tilt}>
      <span className="flex flex-col items-center" style={{ gap: 4 }}><SlideInk doodle={doodle} size={Math.round(size * 0.6)} label="a drawing on paper" /><span className="flex flex-col items-center">{children}</span></span>
    </Sheet>
  );
}
const SIGN_LABEL: Record<SignKind, string> = { check: "Fits", cross: "Does not fit", wave: "Not sure" };
/** the three hand signs in a row, each with its word */
function SignRow({ size = 44 }: { size?: number }) {
  return (
    <div className="flex items-stretch justify-center">
      {(["check", "cross", "wave"] as SignKind[]).map((k, i) => (
        <span key={k} className="flex flex-col items-center" style={{ gap: 8, padding: `0 ${px(26)}`, borderLeft: i ? `1px solid ${HAIR}` : undefined }}>
          <Hand kind={k} size={size} /><Line color={SIGN_COLOR[k]} size={16}>{SIGN_LABEL[k]}</Line>
        </span>
      ))}
    </div>
  );
}

/* ── 1 · today we will learn: four ideas, each with its own small picture ── */
function Today() {
  const d = useInk();
  const ideas: [ReactNode, string][] = [
    [<Example key="a" doodle={d.circle} name="Circle" size={76} tilt={-2} />, "An example is a drawing and its right name."],
    [<span key="b" className="flex flex-col items-center" style={{ gap: px(10) }}><span className="flex items-end" style={{ gap: 8 }}><Sheet size={70} tilt={-2}><SlideInk doodle={d.triangles[0]} size={50} label="a triangle" /></Sheet><Sheet size={70} tilt={2}><SlideInk doodle={d.triangles[2]} size={30} label="a different triangle" /></Sheet></span><span className="inline-flex"><SlideTag name="Triangle" /></span></span>, "Drawings can look different and share a name."],
    [<span key="c" className="flex items-center" style={{ gap: 8 }}><Example doodle={d.triangle} name="Triangle" size={68} tilt={1.5} /><Hand kind="check" size={34} /></span>, "I check every name before Teach."],
    [<AiBox key="d" width={104} lit screen={<span className="font-extrabold" style={{ fontSize: 14, color: PURPLE }}>mine</span>} />, "Teach makes my picture AI."],
  ];
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(300)})`, columnGap: px(36), rowGap: px(26) }}>
      {ideas.map(([pic, text], k) => (
        <span key={k} className="flex items-center" style={{ gap: px(14) }}>
          <Num n={k + 1} />
          <span className="grid place-items-center shrink-0" style={{ width: px(140), minHeight: px(124) }}>{pic}</span>
          <Line left>{text}</Line>
        </span>
      ))}
    </div>
  );
}

/* ── 2 · a drawing + its right name = an example ──────────────────────── */
function ExampleParts({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = useInk();
  // until the reveal the second part and the result are "?": the slide asks what it needs, so it must not show it
  const q = <span className="grid place-items-center" style={{ width: px(124), height: px(124) }}><span className="font-extrabold" style={{ fontSize: 34, color: "#B9A8E0" }}>?</span></span>;
  return (
    <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(5, auto)", columnGap: px(24), rowGap: px(16), alignItems: "start" }}>
      <Drawing doodle={d.circle} size={124} tilt={-2} label="a circle drawing" />
      <Op h={124}>+</Op>
      <span className="grid place-items-center" style={{ height: px(124), minWidth: px(90) }}>{revealed ? <SlideTag name="Circle" /> : <span className="font-extrabold" style={{ fontSize: 34, color: "#B9A8E0" }}>?</span>}</span>
      <Op h={124}>=</Op>
      {revealed ? <Example doodle={d.circle} name="Circle" size={124} tilt={-2} /> : q}
      <span className="flex justify-center"><Caption>A drawing</Caption></span><span /><span className="flex justify-center"><Caption>Its right name</Caption></span><span />
      <span className="flex justify-center"><Caption color={PURPLE}>An example</Caption></span>
    </div>
  );
}

/* ── 3 · it learns only from its examples, so it can say only their names ── */
function OnlyExamples({ revealed }: { revealed?: boolean; projectId?: string }) {
  const cards = preparedCards();
  return (
    <Captioned gap={22} items={[
      [<span key="e" className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", columnGap: px(4), rowGap: px(22) }}>
        {cards.map((c, k) => <Example key={c.card.id} doodle={c.card.doodle} name={SHAPE_NAME[c.card.classId] ?? c.card.classId} size={58} tilt={TILTS[k % 6]} />)}
      </span>, <Caption key="c">Its examples</Caption>],
      [<Into key="a" />],
      [<AiBox key="b" width={156} />, <Caption key="c">The picture AI</Caption>],
      [<Into key="a" />],
      [<span key="n" className="flex flex-col items-center justify-center" style={{ gap: px(12), width: px(116), minHeight: px(128) }}>
        {revealed ? <><SlideTag name="Circle" /><SlideTag name="Triangle" /></> : <span className="font-extrabold" style={{ fontSize: 34, color: "#B9A8E0" }}>?</span>}
      </span>, <Caption key="c">Names it can say</Caption>],
    ]} />
  );
}

/* ── 4 · different drawings, one right name ───────────────────────────── */
function LookDifferent() {
  const d = useInk();
  const ink = [68, 52, 34]; // big, middle, small: the triangles really are different
  // one row each, the caption beside its row: the dogs (Lesson 1), then this lesson's triangles under them
  const group = (pics: ReactNode, caption: string) => (
    <span className="flex items-center" style={{ gap: px(22) }}>
      <span className="shrink-0" style={{ width: px(190), textAlign: "right" }}><Caption>{caption}</Caption></span>
      <span className="flex items-start" style={{ gap: px(18) }}>{pics}</span>
    </span>
  );
  return (
    <div className="flex flex-col items-center" style={{ gap: px(20) }}>
      {group([0, 1, 2].map((k) => <span key={k} className="flex flex-col items-center" style={{ gap: px(10) }}><DogPhoto k={k} size={92} /><SlideTag name="dog" /></span>), "Remember the dogs?")}
      <span style={{ width: px(560), borderTop: `1px solid ${HAIR}` }} />
      {group(d.triangles.map((t, k) => <Example key={k} doodle={t} name="Triangle" size={92} ink={ink[k]} tilt={TILTS[k]} />), "Triangles look different too")}
    </div>
  );
}

/* ── 5 · a wrong name teaches it wrong ────────────────────────────────── */
/** it happens in front of the class: the dog goes in with the name "cat"; on the reveal it has learned "cat", and a
 *  NEW dog comes along and it says "cat" for that one too. The second row keeps its height so nothing jumps. */
function WrongName({ revealed }: { revealed?: boolean; projectId?: string }) {
  const row = (lead: ReactNode, screen: ReactNode, words: ReactNode, lit: boolean) => (
    <span className="grid items-center" style={{ gridTemplateColumns: `${px(130)} auto ${px(160)} ${px(190)}`, columnGap: px(18) }}>
      <span className="flex justify-center">{lead}</span>
      <Into />
      <span className="flex justify-center"><AiBox width={150} lit={lit} screen={screen} /></span>
      <span>{words}</span>
    </span>
  );
  const q = <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>;
  return (
    <div className="flex flex-col items-center" style={{ gap: px(18) }}>
      {row(<span className="flex flex-col items-center" style={{ gap: px(8) }}><DogPhoto k={0} size={104} /><WrongTag name="cat" /></span>,
        revealed ? <SlideTag name="cat" /> : q,
        <Line left color={revealed ? INK : RED}>{revealed ? "It learns “cat”." : "A wrong name!"}</Line>, !!revealed)}
      <span style={{ visibility: revealed ? "visible" : "hidden" }}>
        {row(<span className="flex flex-col items-center" style={{ gap: px(8) }}><DogPhoto k={2} size={104} /><Caption>A new dog</Caption></span>,
          <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><SlideTag name="cat" /></span>,
          <Line left color={RED}>✗ Later it says the wrong name.</Line>, true)}
      </span>
    </div>
  );
}

/* ── 6 · our rule, and the three signs we check with ──────────────────── */
function Rule() {
  return (
    <div className="flex flex-col items-center" style={{ gap: px(22) }}>
      <span className="flex items-center" style={{ gap: 12 }}>
        <span aria-hidden style={{ fontSize: 34, lineHeight: 1 }}>🔍</span>
        <span className="font-extrabold" style={{ fontSize: 22, color: INK }}>I check every name before Teach.</span>
      </span>
      <span style={{ width: px(520), borderTop: `1px solid ${HAIR}` }} />
      <SignRow size={46} />
    </div>
  );
}

/* ── 7 · how to check an example ──────────────────────────────────────── */
function HowToCheck() {
  const d = useInk();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(36) }}>
      <Example doodle={d.triangle} name="Triangle" size={170} tilt={-2} />
      <span className="flex flex-col" style={{ gap: px(14) }}>
        <Rows width={330} pic={0} rows={["Point to the drawing.", "Point to the name.", "Does the name fit?"].map((t, k) => [<Num key="n" n={k + 1} />, null, <Line key="t" left size={18}>{t}</Line>])} />
        <span className="flex flex-col" style={{ gap: 8, paddingTop: px(12), borderTop: `1px solid ${HAIR}` }}>
          <span className="flex items-center" style={{ gap: 10 }}><Hand kind="check" size={30} /><Line left color={GREEN}>Fits: keep it.</Line></span>
          <span className="flex items-center" style={{ gap: 10 }}><Hand kind="cross" size={30} /><Line left color={RED}>Does not fit: fix the name.</Line></span>
        </span>
      </span>
    </div>
  );
}

/* ── 8 · the paper game ───────────────────────────────────────────────── */
function PaperSteps() {
  const d = useInk();
  const steps: [ReactNode, string][] = [
    [<span key="a" className="flex items-center" style={{ gap: 8 }}><Drawing doodle={d.circle} size={70} tilt={-2} label="a circle drawing" /><Drawing doodle={d.triangle} size={70} tilt={2} label="a triangle drawing" /></span>, "Draw a circle and a triangle."],
    [<span key="b" className="flex items-end" style={{ gap: 4 }}><PaperWithName doodle={d.triangle} size={84} tilt={1.5}><Written name="Triangle" /></PaperWithName><span aria-hidden style={{ fontSize: 26, lineHeight: 1 }}>✏️</span></span>, "Your partner writes a name under each."],
    [<span key="c" className="relative" style={{ width: px(120), height: px(110) }}>
      <span className="absolute" style={{ left: 0, top: 0 }}><Sheet size={64} tilt={-6}><SlideInk doodle={d.circle} size={40} label="your paper" /></Sheet></span>
      <span className="absolute" style={{ right: 0, bottom: 0 }}><Sheet size={64} tilt={5}><SlideInk doodle={d.triangle} size={40} label="your partner's paper" /></Sheet></span>
      <span className="absolute" style={{ right: px(4), top: px(10) }}><Into /></span>
      <span className="absolute" style={{ left: px(4), bottom: px(14) }}><Into flip /></span>
    </span>, "Swap papers."],
    [<span key="d" className="flex items-end" style={{ gap: 6 }}><Hand kind="check" size={40} /><Hand kind="cross" size={40} /><Hand kind="wave" size={40} /></span>, "Check every name. Fix a wrong one."],
  ];
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(240)})`, columnGap: px(30), rowGap: px(18) }}>
      {steps.map(([pic, text], k) => (
        <span key={k} className="flex flex-col items-center" style={{ gap: px(8) }}>
          <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(120) }}>{pic}</span><Line>{text}</Line>
        </span>
      ))}
    </div>
  );
}

/* ── 9 · swap and check: a partner named a triangle "Circle" ───────────── */
function SwapCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = useInk();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(30) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}>
        <PaperWithName doodle={d.triangle} size={140} tilt={-1.5}>
          <Written name="Circle" crossed={revealed} />{revealed ? <Written name="Triangle" /> : null}
        </PaperWithName>
        <Caption>Your partner wrote this.</Caption>
      </span>
      <Into />
      {revealed ? (
        <span className="flex items-center" style={{ gap: 14 }}><Hand kind="cross" size={56} /><span className="flex flex-col"><Line color={RED} left size={18}>Does not fit</Line><Line left>Fix the name. Keep the drawing.</Line></span></span>
      ) : (
        <span className="flex flex-col items-center" style={{ gap: 10 }}><span className="flex" style={{ gap: 12 }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={46} />)}</span><Line size={18}>Which sign?</Line></span>
      )}
    </div>
  );
}

/* ── 10 · "I checked the first two. The rest look fine." ───────────────── */
function FirstTwo({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = useInk();
  const names = ["Circle", "Triangle", "Circle", "Circle"];
  const card = (i: number) => {
    const bad = revealed && i === 3;
    return (
      <span key={i} className="flex flex-col items-center" style={{ gap: px(10), width: px(150) }}>
        <Example doodle={d.four[i]} name={names[i]} size={96} tilt={TILTS[i]} wrong={bad} />
        {bad ? <Line size={16} color={RED}>✗ Wrong name!</Line> : null}
      </span>
    );
  };
  const row = (label: ReactNode, cards: number[]) => (
    <span className="flex items-center" style={{ gap: px(20) }}>
      <span className="shrink-0" style={{ width: px(130), textAlign: "right" }}>{label}</span>
      <span className="flex items-start" style={{ gap: px(10) }}>{cards.map(card)}</span>
    </span>
  );
  return (
    <div className="flex flex-col items-center" style={{ gap: px(16) }}>
      {row(<Line size={16} color={GREEN}>✓ Checked</Line>, [0, 1])}
      <span style={{ width: px(460), borderTop: `1px solid ${HAIR}` }} />
      {row(<Line size={16} color={MUTED}>Not checked</Line>, [2, 3])}
    </div>
  );
}

/* ── 11 · Teach: my checked examples go into my picture AI ───────────────── */
function PressTeach() {
  const d = useInk();
  const mine: [Doodle, string][] = [[d.four[0], "Circle"], [d.four[1], "Triangle"], [d.four[2], "Circle"], [d.triangle, "Triangle"]];
  return (
    <div className="flex items-center justify-center" style={{ gap: px(20) }}>
      <span className="flex flex-col items-center" style={{ gap: px(16) }}>
        <span className="grid" style={{ gridTemplateColumns: "repeat(2, auto)", gap: `${px(22)} ${px(10)}` }}>{mine.map(([doodle, n], k) => <Example key={k} doodle={doodle} name={n} size={72} tilt={TILTS[k]} />)}</span>
        <Caption>My checked examples</Caption>
      </span>
      <Into />
      {/* the board's real Teach button, as a picture */}
      <span className="rounded-full font-extrabold shrink-0" style={{ padding: "14px 26px", fontSize: 16, color: "#fff", background: INK, boxShadow: "0 4px 0 #0f172a" }}>🧠 Teach</span>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(16) }}><AiBox width={170} lit screen={<span className="font-extrabold" style={{ fontSize: 16, color: PURPLE }}>mine</span>} /><Caption>My picture AI</Caption></span>
    </div>
  );
}

/* ── 12 · the big ideas ────────────────────────────────────────────────── */
function BigIdeas() {
  const ideas: [string, string][] = [
    ["An example is a drawing and its right name", "Both parts, every time."],
    ["Drawings can look different", "They can share one name."],
    ["I check every name before Teach", "A wrong name teaches it wrong."],
    ["Teach makes my picture AI", "It learned from my examples."],
  ];
  return <Rows width={600} pic={0} rows={ideas.map(([head, rest]) => [
    <span key="s" aria-hidden style={{ fontSize: 26, lineHeight: 1 }}>⭐</span>, null,
    <span key="t" className="flex flex-col" style={{ gap: 2 }}>
      <span className="font-extrabold" style={{ fontSize: 18, lineHeight: 1.3, color: BLUE }}>{head}</span>
      <span className="font-semibold" style={{ fontSize: 16, lineHeight: 1.35, color: INK }}>{rest}</span>
    </span>,
  ])} />;
}

export const DOODLE_M8L2_BETTER_DIAGRAMS = {
  "m8l2-today": Today,
  "m8l2-example-parts": ExampleParts,
  "m8l2-only-examples": OnlyExamples,
  "m8l2-look-different": LookDifferent,
  "m8l2-wrong-name": WrongName,
  "m8l2-rule": Rule,
  "m8l2-how-to-check": HowToCheck,
  "m8l2-paper-steps": PaperSteps,
  "m8l2-swap-check": SwapCheck,
  "m8l2-first-two": FirstTwo,
  "m8l2-press-teach": PressTeach,
  "m8l2-big-ideas": BigIdeas,
};
