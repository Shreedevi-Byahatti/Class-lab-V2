/**
 * Teach the Machine Lesson 3 ("How Does It Answer?"): the SAME slides with the better picture layer Lessons 1
 * and 2 got (DoodleM8L1Better.tsx, DoodleM8L2Better.tsx). Titles, lines, reveals and the REAL picture AI's
 * answers are unchanged (lib/doodle/m8l3Activities); only the picture changes: drawings as crayon on paper,
 * no bordered cards, hairlines, and the spacing rule (tag 10 under its paper · next example 22 · groups 28+ ·
 * captions 16 under and on one line). Today's pictures stay in DoodleM8L3Diagrams.tsx (its ExampleTile and
 * HabitBoxes still serve the boards and Lessons 4-5) for the local preview (/preview-learn.html?lesson=3).
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { SavedDrawing } from "./DoodleM8L2Activities";
import { GREEN, Hand, INK, MUTED, RED, type SignKind } from "./DoodleM8L1Diagrams";
import { B, Caption, Cols, Drawing, HAIR, IdeaCards, Into, Line, Num, PURPLE, Rows, RulesCard, Said, Sheet, SlideInk, SlideTag } from "./DoodleM8L1Better";
import { Captioned, Example, TILTS, WrongTag } from "./DoodleM8L2Better";
import { useStore } from "@/store";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { L2_LESSON, askDrawing, myPictureAI, practicePictureAI, COMPARE, type AiExample } from "@/lib/doodle/m8l3Activities";
import { wrongDemoDrawing } from "@/lib/doodle/m8l2Activities";
import type { Doodle } from "@/lib/trainer/raster";

const name = (c: string) => SHAPE_NAME[c] ?? c;
const QUIET = "#B9A8E0";

/** one example of a picture AI on paper: the child's own saved drawing, or a pack drawing as crayon */
export function PaperExample({ e, size, tilt = 0, glow, above }: { e: AiExample; size: number; tilt?: number; glow?: boolean; above?: ReactNode }) {
  const card = e.packRef ? packCardRef(e.packRef) : null;
  return (
    <span className="inline-flex flex-col items-center shrink-0" style={{ gap: px(10), minWidth: px(Math.max(size, 72)) }}>
      <span className="relative inline-flex">
        {above ? <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ bottom: "calc(100% + 6px)" }}>{above}</span> : null}
        <Sheet size={size} tilt={tilt} glow={glow}>
          {e.card ? <SavedDrawing card={e.card} size={Math.round(size * 0.8)} /> : card ? <SlideInk doodle={card.doodle} size={Math.round(size * 0.66)} label={`a ${e.name} example`} /> : null}
        </Sheet>
      </span>
      <span className="inline-flex"><SlideTag name={name(e.name)} /></span>
    </span>
  );
}
/** labelsEveryRow: every example has a label above it, so rows need room for one between them */
export const Examples = ({ examples, size, cols = 3, glowId, above, labelsEveryRow }: { examples: AiExample[]; size: number; cols?: number; glowId?: string; above?: (e: AiExample) => ReactNode; labelsEveryRow?: boolean }) => (
  <span className="grid" style={{ gridTemplateColumns: `repeat(${cols}, auto)`, columnGap: px(4), rowGap: labelsEveryRow ? px(40) : px(22), paddingTop: above ? 26 : 0 }}>
    {examples.map((e, k) => <PaperExample key={e.id} e={e} size={size} tilt={TILTS[k % 6]} glow={e.id === glowId} above={above?.(e)} />)}
  </span>
);
/** a picture and its caption, 16 under it */
export const Captioned1 = ({ pic, cap }: { pic: ReactNode; cap: ReactNode }) => <span className="flex flex-col items-center shrink-0" style={{ gap: px(16) }}>{pic}{cap}</span>;
/** groups in one row, centred on each other, each with its own caption */
export const Flow = ({ children, gap = 24 }: { children: ReactNode; gap?: number }) => <div className="flex items-center justify-center" style={{ gap: px(gap) }}>{children}</div>;
const TeachButton = () => <span className="rounded-full font-extrabold shrink-0" style={{ padding: "12px 18px", fontSize: 16, color: "#fff", background: INK, boxShadow: "0 4px 0 #0f172a" }}>🧠 Teach</span>;
/** what a child thinks it will say: a white thought bubble (paper, soft shadow), its little trail of dots */
const Thought = ({ said }: { said: string }) => (
  <span className="relative inline-flex items-center shrink-0" style={{ gap: 8, padding: "10px 14px", borderRadius: 18, background: "#fff", boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.10)" }}>
    <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>I think</span><SlideTag name={said} />
    <span aria-hidden className="absolute rounded-full" style={{ left: 14, bottom: -10, width: 10, height: 10, background: "#fff", boxShadow: "0 2px 4px rgba(56,50,79,0.14)" }} />
    <span aria-hidden className="absolute rounded-full" style={{ left: 6, bottom: -20, width: 6, height: 6, background: "#fff", boxShadow: "0 2px 4px rgba(56,50,79,0.14)" }} />
  </span>
);
export const Unknown = () => <span className="font-extrabold" style={{ fontSize: 26, color: QUIET }}>?</span>;

/** the child's own picture AI from Lesson 2, or the practice one */
function useLessonAI() {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  return useMemo(() => myPictureAI(l2) ?? practicePictureAI(), [l2]);
}

/* ── 1 · last time: MY examples → Teach → my picture AI ─────────────────── */
function LastTime() {
  const ai = useLessonAI();
  const mine = ai.kind === "mine";
  return (
    <div className="flex flex-col items-center" style={{ gap: px(20) }}>
      <Flow gap={12}>
        <Captioned1 pic={<Examples examples={ai.examples} size={mine ? 72 : 54} cols={mine ? 2 : 3} />} cap={<Caption>{mine ? "My examples" : "The practice picture AI's examples"}</Caption>} />
        <Into /><TeachButton /><Into />
        <Captioned1 pic={<AiBox width={140} lit screen={<span className="font-extrabold" style={{ fontSize: 16, color: PURPLE }}>{mine ? "mine" : "practice"}</span>} />} cap={<Caption>{mine ? "My picture AI" : "A practice picture AI"}</Caption>} />
      </Flow>
      {mine ? null : <span className="block text-center" style={{ maxWidth: 520 }}><Line color={MUTED}>Today we test a practice picture AI.</Line></span>}
    </div>
  );
}

/* ── 2 · today: one chain of ideas, each linked by “so”, then the new habit ─ */
function Today() {
  const links: ReactNode[] = [
    <>It finds the <B>most alike example</B>. It says its name.</>,
    <>a drawing it was taught <B>gives back the name we{" "}gave{" "}it</B>.</>,
    <>a <B>fair test</B> is a new drawing.</>,
  ];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(18) }}>
      <Rows width={600} pic={0} rows={links.map((l, k) => [<Num key="n" n={k + 1} />, null,
        <span key="t" className="font-semibold" style={{ fontSize: 18, lineHeight: 1.35, color: INK }}>{k ? <strong style={{ color: "#E8731A", fontWeight: 800 }}>So </strong> : null}{l}</span>])} />
      <span className="flex items-center" style={{ gap: 10, paddingTop: px(14), borderTop: `1px solid ${HAIR}`, width: px(600), justifyContent: "center" }}>
        <Line>New habit:</Line>
        {["I thought", "It said", "I checked"].map((t, k) => <span key={t} className="flex items-center" style={{ gap: 6 }}><Num n={k + 1} /><Line color={INK} size={18}><B>{t}</B></Line></span>)}
      </span>
    </div>
  );
}

/* ── 3 · it compares with every example ─────────────────────────────────── */
function useCompare() {
  return useMemo(() => {
    const ai = practicePictureAI();
    const d = COMPARE[0];
    return { ai, d, doodle: packCardRef(d.ref!)!.doodle as Doodle, r: askDrawing(ai, d)! };
  }, []);
}
function Compares() {
  const { ai, doodle } = useCompare();
  return (
    <Flow gap={30}>
      <Captioned1 pic={<Drawing doodle={doodle} size={124} tilt={-2} label="a new drawing" />} cap={<Caption>A new drawing</Caption>} />
      <Into />
      <Captioned1 pic={<Examples examples={ai.examples} size={58} labelsEveryRow above={() => <span className="font-bold" style={{ fontSize: 14, color: "#2563eb" }}>alike?</span>} />} cap={<Caption>Every one of its examples</Caption>} />
    </Flow>
  );
}
/** after the board: its real answer, the most alike example lit */
function MostAlike() {
  const { ai, doodle, r } = useCompare();
  return (
    <Flow gap={22}>
      <Captioned1 pic={<Drawing doodle={doodle} size={104} tilt={-2} label="a new drawing" />} cap={<Caption>A new drawing</Caption>} />
      <Into />
      <Captioned1 pic={<Examples examples={ai.examples} size={54} glowId={r.nearestId} above={(e) => e.id === r.nearestId ? <span className="font-extrabold" style={{ fontSize: 14, color: PURPLE }}>⭐ Most alike</span> : null} />} cap={<Caption>Its examples</Caption>} />
      <Into />
      <Captioned1 pic={<AiBox width={150} lit screen={<Said said={name(r.says)} size={18} />} />} cap={<Caption>The picture AI</Caption>} />
    </Flow>
  );
}

/* ── 4 · right name or wrong name: a taught drawing gives back the name we gave it ── */
function WrongComesBack({ revealed }: { revealed?: boolean; projectId?: string }) {
  const tri = useMemo(() => wrongDemoDrawing(), []);
  return (
    <Captioned gap={12} items={[
      [<Example key="t" doodle={tri} name="Circle" size={100} tilt={-2} wrong label="a triangle drawing" />, <Caption key="c" color={RED}>Taught with a wrong name</Caption>],
      [<Into key="a" />],
      [<span key="s" className="flex flex-col items-center" style={{ gap: px(10) }}><Drawing doodle={tri} size={100} tilt={1.5} label="the same triangle drawing" /><span style={{ height: 29 }} /></span>, <Caption key="c">We test the same drawing</Caption>],
      [<Into key="b" />],
      [<AiBox key="ai" width={140} lit={revealed} screen={revealed ? <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: 18, color: RED }}>Circle</strong></span> : <Unknown />} />, <Caption key="c">{revealed ? "The name we gave it" : "What comes back?"}</Caption>],
    ]} />
  );
}

/* ── 5 · which one is a fair test? (the taught one wears its tag: it IS an example) ── */
function FairOrNot({ revealed }: { revealed?: boolean; projectId?: string }) {
  const { taught, fresh } = useMemo(() => {
    const ai = practicePictureAI();
    return { taught: ai.examples[0], fresh: packCardRef(COMPARE[1].ref!)!.doodle as Doodle };
  }, []);
  const note = (fair: boolean, setup: string) => revealed
    ? <Line color={fair ? GREEN : RED} size={14}>{fair ? "✓ Fair: now we really find out." : "✗ Not fair: we already know its answer."}</Line>
    : <Line color={MUTED}>{setup}</Line>;
  return (
    <Cols width={370} items={[
      <><Line size={18}>A taught drawing</Line><span className="grid place-items-center" style={{ height: px(140) }}><PaperExample e={taught} size={100} tilt={-2} /></span>{note(false, "It finds the same one.")}</>,
      <><Line size={18}>A new drawing</Line><span className="grid place-items-center" style={{ height: px(140) }}><Drawing doodle={fresh} size={100} tilt={2} label="a new drawing" /></span>{note(true, "No example is the same.")}</>,
    ]} />
  );
}

/* ── 6 · a fair test is a new drawing; testing does not teach it ─────────── */
function FairChant() {
  const fresh = useMemo(() => packCardRef(COMPARE[1].ref!)!.doodle as Doodle, []);
  return (
    <Cols width={370} items={[
      <><span className="grid place-items-center" style={{ height: px(150) }}><Drawing doodle={fresh} size={120} tilt={-2} label="a new drawing" /></span><Line size={18}>A fair test is <B>a new drawing</B>. Not one of its examples.</Line></>,
      <><span className="flex items-center" style={{ gap: px(12), height: px(150) }}><TeachButton /><Into /><AiBox width={120} lit /></span><Line size={18}>Testing does not teach it. <B>Only Teach does.</B></Line></>,
    ]} />
  );
}

/* ── 7 · our testing habit: three things, kept apart ─────────────────────── */
function Habit() {
  const { doodle } = useCompare();
  const steps: [string, string, ReactNode][] = [
    ["What I thought", "before it answers", <Thought key="a" said="Circle" />],
    ["What it said", "its answer", <AiBox key="b" width={112} lit screen={<Said said="Circle" size={14} />} />],
    ["What I checked", "does it fit?", <span key="c" className="flex items-end" style={{ gap: 8 }}><Drawing doodle={doodle} size={60} tilt={-2} label="the drawing" /><Hand kind="check" size={36} /></span>],
  ];
  return (
    <Cols width={230} items={steps.map(([title, sub, pic], k) => <>
      <span className="flex items-center" style={{ gap: 10 }}><Num n={k + 1} /><Line size={18}>{title}</Line></span>
      <span className="grid place-items-center" style={{ height: px(110) }}>{pic}</span>
      <Caption>{sub}</Caption>
    </>)} />
  );
}

/* ── 8 · the paper game: the TEACHER is the picture AI (an online class: no pairs) ── */
function PaperAI() {
  const { ai, doodle, r } = useCompare();
  const two = [ai.examples.find((e) => e.name === "circle")!, ai.examples.find((e) => e.name === "triangle")!];
  const steps: [ReactNode, string][] = [
    [<span key="a" className="flex" style={{ gap: 2 }}>{two.map((e, k) => <PaperExample key={e.id} e={e} size={52} tilt={TILTS[k]} />)}</span>, "Your teacher is the picture AI, with paper examples."],
    [<span key="b" className="flex flex-col items-center" style={{ gap: px(16) }}><Thought said="Circle" /><Drawing doodle={doodle} size={64} tilt={2} label="your new drawing" /></span>, "You draw a NEW drawing. Show what you think it will say."],
    [<span key="c" style={{ paddingTop: 26 }}><PaperExample e={ai.examples.find((e) => e.id === r.nearestId)!} size={64} glow above={<span className="font-extrabold whitespace-nowrap" style={{ fontSize: 14, color: PURPLE }}>⭐ Most alike</span>} /></span>, "Your teacher finds the most alike example and says its name."],
    [<span key="d" className="flex items-end" style={{ gap: 6 }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={38} />)}</span>, "You check: fits, does not fit, or not sure."],
  ];
  return <RulesCard steps={steps} picH={124} />;
}

/* ── 9 · the big ideas ──────────────────────────────────────────────────── */
/** four ideas, each over a picture from today's slides: the most alike example lit, the triangle taught "Circle"
 *  giving "Circle" back, a new drawing, and the habit's thought, its answer, the check */
function BigIdeas() {
  const { ai, r } = useCompare();
  const tri = useMemo(() => wrongDemoDrawing(), []);
  const fresh = useMemo(() => packCardRef(COMPARE[1].ref!)!.doodle as Doodle, []);
  return <IdeaCards ideas={[
    { head: "It finds the most alike example", rest: "Then it says that example’s name.",
      picture: <span style={{ paddingTop: 22 }}><PaperExample e={ai.examples.find((e) => e.id === r.nearestId)!} size={74} glow above={<span className="font-extrabold whitespace-nowrap" style={{ fontSize: 14, color: PURPLE }}>⭐ Most alike</span>} /></span> },
    { head: "A taught drawing gives back its name", rest: "The name we gave it, right or wrong.",
      picture: <span className="flex items-center" style={{ gap: px(6) }}><Example doodle={tri} name="Circle" size={56} tilt={-2} wrong label="a triangle drawing" />
        <AiBox width={100} lit screen={<strong style={{ fontSize: 16, color: RED }}>Circle</strong>} /></span> },
    { head: "A fair test is a new drawing", rest: "Testing does not teach it.",
      picture: <Drawing doodle={fresh} size={92} tilt={2} label="a new drawing" /> },
    { head: "My habit: I thought · It said · I checked", rest: "Every test, all three.",
      picture: <span className="flex flex-col items-center" style={{ gap: px(14) }}><Thought said="Circle" />
        <span className="flex items-end" style={{ gap: px(8) }}><AiBox width={112} lit screen={<Said said="Circle" size={14} />} /><Hand kind="check" size={36} /></span></span> },
  ]} />;
}

export const DOODLE_M8L3_BETTER_DIAGRAMS = {
  "m8l3-last-time": LastTime,
  "m8l3-today": Today,
  "m8l3-compares": Compares,
  "m8l3-most-alike": MostAlike,
  "m8l3-wrong-comes-back": WrongComesBack,
  "m8l3-fair-or-not": FairOrNot,
  "m8l3-fair-chant": FairChant,
  "m8l3-paper-ai": PaperAI,
  "m8l3-habit": Habit,
  "m8l3-big-ideas": BigIdeas,
};
