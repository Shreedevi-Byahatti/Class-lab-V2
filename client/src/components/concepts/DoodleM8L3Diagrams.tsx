/**
 * Teach the Machine Lesson 3 ("How Does It Answer?") slide pictures, built as page layout like
 * Lessons 1 and 2 (the four sizes 24 · 18 · 16 · 14, padded boxes, no cream boxes behind
 * pictures). Every answer shown is the REAL picture AI's (lib/doodle/m8l3Activities), and the
 * "last time" slide shows the child's OWN Lesson 2 examples when this device has them.
 * Source: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-03.
 */
import type { ReactNode } from "react";
import { useMemo } from "react";
import { useStore } from "@/store";
import { SHAPE_NAME, packCardRef } from "@/lib/doodle/liveMatch";
import { L2_LESSON, askDrawing, myPictureAI, practicePictureAI, COMPARE, type AiExample } from "@/lib/doodle/m8l3Activities";
import { wrongDemoDrawing } from "@/lib/doodle/m8l2Activities";
import { Drawing, NameTag } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { SavedDrawing } from "./DoodleM8L2Activities";
import { Ink } from "./PlayBoard";
import { SlideTag } from "./DoodleM8L1Better";
import { Arrow, B, BigIdeas, BLUE, Body, Card, GREEN, Hand, IconCards, INK, Label, MUTED, Num, Paper, RED, Shape, type SignKind } from "./DoodleM8L1Diagrams";

const name = (c: string) => SHAPE_NAME[c] ?? c;

/** One example of a picture AI, as the boards draw it: the child's saved drawing, or a pack card. */
export function ExampleTile({ e, size = 56, ring, label, bare }: { e: AiExample; size?: number | string; ring?: string; label?: ReactNode; bare?: boolean }) {
  const card = e.packRef ? packCardRef(e.packRef) : null;
  // bare = on a board, where a look-only picture sits flat (a box means "tap me"): same size, no edge, no ring
  if (bare) {
    return (
      <span className="relative inline-flex flex-col items-center gap-0.5" style={{ padding: 5, border: "3px solid transparent" }}>
        {e.card ? <SavedDrawing card={e.card} size={size} bare /> : card ? <Ink doodle={card.doodle} size={Number(size) || 56} label={`a ${e.name} example`} /> : null}
        <SlideTag flat name={name(e.name)} />
        {label ? <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap" style={{ bottom: "calc(100% + 1px)", padding: "0 6px", lineHeight: "18px" }}>{label}</span> : null}
      </span>
    );
  }
  return (
    <span className="relative inline-flex flex-col items-center gap-0.5 rounded-2xl bg-white" style={{ padding: 5, border: `3px solid ${ring ?? "#e2e8f0"}`, boxShadow: ring ? `0 0 0 3px ${ring}33` : undefined }}>
      {e.card ? <SavedDrawing card={e.card} size={size} /> : card ? <Drawing doodle={card.doodle} size={size} label={`a ${e.name} example`} /> : null}
      <span className="font-extrabold" style={{ fontSize: 14, color: INK }}>{name(e.name)}</span>
      {label ? <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-white" style={{ bottom: "calc(100% + 1px)", padding: "0 6px", lineHeight: "18px", border: `2px solid ${ring ?? "#e2e8f0"}` }}>{label}</span> : null}
    </span>
  );
}

/** The child's own picture AI from Lesson 2, or the practice one: what the "last time" slide shows. */
function useLessonAI() {
  const l2 = useStore((s) => s.projects[L2_LESSON]?.doodle);
  return useMemo(() => myPictureAI(l2) ?? practicePictureAI(), [l2]);
}

/* ── 1 · last time: MY examples → Teach → my picture AI ─────────────────── */
function LastTime() {
  const ai = useLessonAI();
  const mine = ai.kind === "mine";
  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center justify-center gap-5">
        <div className="flex flex-col items-center gap-2">
          <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${mine ? 2 : 3}, auto)` }}>{ai.examples.map((e) => <ExampleTile key={e.id} e={e} size={mine ? 64 : 48} />)}</div>
          <Label>{mine ? "my examples" : "the practice picture AI's examples"}</Label>
        </div>
        <Arrow />
        <span className="rounded-full font-extrabold" style={{ padding: "10px 20px", fontSize: "var(--play-a, 14px)", color: "#fff", background: INK }}>🧠 Teach</span>
        <Arrow />
        <div className="flex flex-col items-center gap-2"><AiBox width={150} lit /><Label>{mine ? "my picture AI" : "a practice picture AI"}</Label></div>
      </div>
      {mine ? null : <Body color={MUTED}>Today we test a practice picture AI.</Body>}
    </div>
  );
}

/* ── today: one chain (it finds the most alike → so a taught drawing finds itself → so a fair test is new) + the habit ── */
function Today() {
  const links: ReactNode[] = [
    <>It finds the <B>most alike example</B>. It says its name.</>,
    <>So a drawing it was taught <B>gives back the name we{"\u00a0"}gave{"\u00a0"}it</B>.</>,
    <>So a <B>fair test</B> is a new drawing.</>,
  ];
  return (
    <div className="flex flex-col items-center gap-2" style={{ width: 600 }}>
      {links.map((l, k) => (
        <div key={k} className="flex flex-col items-center gap-1" style={{ width: "100%" }}>
          {k ? <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: "#E8731A" }}>↓ so</span> : null}
          <Card className="flex items-center gap-4" style={{ padding: "10px 18px", width: "100%", textAlign: "left" }}><Num n={k + 1} /><span style={{ fontSize: "var(--play-a, 14px)", fontWeight: 600, color: INK }}>{l}</span></Card>
        </div>
      ))}
      <Label color={INK}>New habit: <B>I thought</B> · <B>It said</B> · <B>I checked</B></Label>
    </div>
  );
}

/* ── 2 · it compares with every example ─────────────────────────────────── */
function Compares() {
  const ai = practicePictureAI();
  const d = COMPARE[0];
  const card = packCardRef(d.ref!)!;
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2"><Card style={{ padding: 8 }}><Drawing doodle={card.doodle} size={96} label="a new drawing" /></Card><Label>a new drawing</Label></span>
      <Arrow />
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(3, auto)" }}>
        {ai.examples.map((e) => <ExampleTile key={e.id} e={e} size={48} label={<span className="font-bold" style={{ fontSize: 14, color: BLUE }}>alike?</span>} />)}
      </div>
    </div>
  );
}
/** After the board: the real answer, with its most alike example starred. */
function MostAlike() {
  const ai = practicePictureAI();
  const d = COMPARE[0];
  const card = packCardRef(d.ref!)!;
  const r = askDrawing(ai, d)!;
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2"><Card style={{ padding: 8 }}><Drawing doodle={card.doodle} size={96} label="a new drawing" /></Card><Label>a new drawing</Label></span>
      <Arrow />
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(3, auto)" }}>
        {ai.examples.map((e) => <ExampleTile key={e.id} e={e} size={48} ring={e.id === r.nearestId ? BLUE : undefined} label={e.id === r.nearestId ? <span className="font-extrabold" style={{ fontSize: 14, color: BLUE }}>⭐ most alike</span> : undefined} />)}
      </div>
      <Arrow />
      <AiBox width={140} lit screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{name(r.says)}</strong></span>} />
    </div>
  );
}

/* ── 3 · right name or wrong name, a taught drawing gives back the name we gave it ── */
function WrongComesBack({ revealed }: { revealed?: boolean; projectId?: string }) {
  const tri = wrongDemoDrawing();
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2">
        <Card border={RED} className="flex flex-col items-center gap-1" style={{ padding: 8 }}><Drawing doodle={tri} size={88} label="a triangle drawing" /><NameTag name="Circle" /></Card>
        <Label color={RED}>taught with a wrong name</Label>
      </span>
      <Arrow />
      <span className="flex flex-col items-center gap-2"><Card style={{ padding: 8 }}><Drawing doodle={tri} size={88} label="the same triangle drawing" /></Card><Label>we test the same drawing</Label></span>
      <Arrow />
      <AiBox width={150} lit={revealed} screen={revealed
        ? <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: RED }}>Circle</strong></span>
        : <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>} />
    </div>
  );
}

/* ── 5 · which one is a fair test? ──────────────────────────────────────── */
function FairOrNot({ revealed }: { revealed?: boolean; projectId?: string }) {
  const ai = practicePictureAI();
  const taught = packCardRef(ai.examples[0].packRef!)!;
  const fresh = packCardRef(COMPARE[1].ref!)!;
  const side = (title: string, doodle: typeof taught.doodle, line: string, fair: boolean) => (
    <Card border={revealed ? (fair ? GREEN : RED) : undefined} className="flex flex-col items-center gap-2" style={{ width: 260 }}>
      <Body>{title}</Body>
      <Drawing doodle={doodle} size={100} label={title} />
      <Label color={INK}>{line}</Label>
      {revealed ? <Body color={fair ? GREEN : RED}>{fair ? "✅ Fair: now we really find out." : "❌ Not fair: we already know its answer."}</Body> : null}
    </Card>
  );
  return (
    <div className="flex items-stretch justify-center gap-6">
      {side("A taught drawing", taught.doodle, "It finds the same one.", false)}
      {side("A new drawing", fresh.doodle, "No example is the same.", true)}
    </div>
  );
}

/* ── 6 · the paper game: one partner IS the picture AI ──────────────────── */
function PaperAI() {
  const steps: [ReactNode, string][] = [
    [<span key="a" className="flex gap-1"><Paper><Shape kind="circle" size={36} /></Paper><Paper><Shape kind="triangle" size={36} /></Paper></span>, "You are the picture AI. Lay out your paper examples."],
    [<Paper key="b"><Shape kind="circle" size={44} /></Paper>, "Your partner draws a NEW drawing and shows what they think you will say."],
    [<span key="c" className="flex flex-col items-center gap-1"><span aria-hidden style={{ fontSize: 30, lineHeight: 1 }}>⭐</span><Label color={INK}>most alike</Label></span>, "Find your most alike example. Say its name."],
    [<span key="d" className="flex gap-1">{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={26} />)}</span>, "Your partner checks: fits, does not fit, or not sure."],
  ];
  return (
    <div className="flex items-stretch justify-center gap-3">
      {steps.map(([icon, line], k) => (
        <Card key={k} className="flex flex-col items-center gap-3" style={{ width: 162 /* 4 cards fit the slide at their own size */ }}>
          <span className="self-start"><Num n={k + 1} /></span>
          <span className="flex-1 grid place-items-center">{icon}</span>
          <Label color={INK}>{line}</Label>
        </Card>
      ))}
    </div>
  );
}

/* ── 7 · our testing habit: three boxes, kept apart ─────────────────────── */
export function HabitBoxes({ thought, said, checked, bare, thoughtTitle = "What I thought" }: { thought?: ReactNode; said?: ReactNode; checked?: ReactNode; bare?: boolean; thoughtTitle?: string }) {
  const box = (n: number, title: string, sub: string, value?: ReactNode) => {
    // bare = on a board: look-only, so no card, no dark number disc, no dashed slot (same size, transparent edges)
    const head = <span className="flex items-center gap-2 whitespace-nowrap">{bare ? <span className="font-extrabold shrink-0 text-center" style={{ width: 30, fontSize: "var(--play-a, 14px)", color: INK }}>{n}</span> : <Num n={n} />}<span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{title}</span></span>;
    const slot = <span className="grid place-items-center rounded-xl" style={{ minHeight: 40, width: "100%", border: bare ? "3px solid transparent" : "3px dashed #cbd5e1", background: bare ? "transparent" : "#ffffff" }}>
      {value ?? <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{sub}</span>}
    </span>;
    return bare
      ? <div key={n} className="flex flex-col items-center gap-1.5 rounded-2xl" style={{ width: "min(210px, 18.5vw)", padding: "8px 6px", border: "3px solid transparent" }}>{head}{slot}</div>
      : <Card key={n} className="flex flex-col items-center gap-1.5" style={{ width: 210, padding: "8px 12px" }}>{head}{slot}</Card>;
  };
  return (
    <div className="flex items-stretch justify-center gap-3">
      {box(1, thoughtTitle, "before it answers", thought)}
      {box(2, "What it said", "its answer", said)}
      {box(3, "What I checked", "does it fit?", checked)}
    </div>
  );
}
const Habit = () => <HabitBoxes />;

/* ── the end: the big ideas ─────────────────────────────────────────────── */
const L3BigIdeas = () => <BigIdeas ideas={[
  <>It finds the <B>most alike example</B> and says its name.</>,
  <>So a taught drawing <B>gives back the name we gave it</B>, right or wrong.</>,
  <>So a <B>fair test is a new drawing</B>. Testing does not teach it.</>,
  <>My habit: <B>I thought</B> · <B>It said</B> · <B>I checked</B>.</>,
]} />;

const FairChant = () => (
  <IconCards items={[["🆕", <>A fair test is <B>a new drawing</B>. Not one of its examples.</>], ["🔁", <>Testing does not teach it. <B>Only Teach does.</B></>]]} />
);

/** Lesson 3's pictures BEFORE the better picture layer (DoodleM8L3Better.tsx now draws these keys). Kept only
 *  so /preview-learn.html?lesson=3 can show today beside the new; no lesson renders them. */
export const M8L3_TODAY_PICTURES = {
  "m8l3-last-time": LastTime,
  "m8l3-today": Today,
  "m8l3-compares": Compares,
  "m8l3-most-alike": MostAlike,
  "m8l3-wrong-comes-back": WrongComesBack,
  "m8l3-fair-or-not": FairOrNot,
  "m8l3-fair-chant": FairChant,
  "m8l3-paper-ai": PaperAI,
  "m8l3-habit": Habit,
  "m8l3-big-ideas": L3BigIdeas,
};
