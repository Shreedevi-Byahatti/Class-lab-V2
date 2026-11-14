/**
 * Teach the Machine Lesson 5 ("Can I Make It Better?") slide pictures, built as page layout like
 * Lessons 1 to 4. Every drawing is a real one and every answer the real practice picture AI, before
 * and after Teach adds ONE example of the missing kind, kind-down-1 (lib/doodle/m8l5Activities,
 * pinned by m8l5Activities.test.ts and deckExamplesL5.test.ts). "Changed is not always better" is a
 * teaching diagram of the four outcomes, not an AI result (the deck says so).
 * Source: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-05.
 */
import type { ReactNode } from "react";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { practicePictureAI } from "@/lib/doodle/m8l3Activities";
import { REF, classExample, lessonSetup, practiceAfter, sayFor } from "@/lib/doodle/m8l5Activities";
import type { Doodle } from "@/lib/trainer/raster";
import { Drawing } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { ExampleTile } from "./DoodleM8L3Diagrams";
import { PaperView } from "./DoodleM8L4Diagrams";
import { Arrow, B, BigIdeas, Body, Card, IconCards, INK, Label, MUTED, Num, RED } from "./DoodleM8L1Diagrams";

const GREEN = "#065f46";
/** right / wrong as the boards mark it: a green ✓ or a red ✗, never emoji */
const Tick = ({ ok }: { ok: boolean }) => <span style={{ color: ok ? "#15803d" : "#b91c1c" }}>{ok ? "✓" : "✗"}</span>;
const NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };
const Says = ({ name, wrong }: { name: string; wrong?: boolean }) => (
  <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: wrong ? RED : INK }}>{name}</strong></span>
);
const doodleOf = (ref: string) => packCardRef(ref)!.doodle as Doodle;

/* ── remember Lesson 4: a turned drawing can fool it ────────────────────── */
function LastTime() {
  const ai = practicePictureAI();
  const { trick } = lessonSetup(null, null);
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center justify-center gap-5">
        <span className="flex flex-col items-center gap-2"><PaperView doodle={trick.doodle!} size={110} /><Label>A turned triangle</Label></span>
        <Arrow />
        <AiBox width={170} lit tag="Practice" screen={<Says name={NAME[sayFor(ai, trick)]} wrong />} />
      </div>
      <Body color={MUTED}>It only learned the kinds it was shown. “It never saw one drawn this way.”</Body>
    </div>
  );
}

/* ── today: three ideas ─────────────────────────────────────────────────── */
function Today() {
  const ideas: ReactNode[] = [
    <>Teach it <B>the kind it is missing</B>.</>,
    <>Test <B>the same drawings</B>, before and after.</>,
    <><B>Changed</B> is not always <B>better</B>.</>,
  ];
  return (
    <div className="flex flex-col gap-3" style={{ width: 560, maxWidth: "100%" }}>
      {ideas.map((t, k) => <Card key={k} className="flex items-center gap-3" style={{ padding: "12px 16px" }}><Num n={k + 1} /><Body>{t}</Body></Card>)}
    </div>
  );
}

/* ── teach it the missing kind ──────────────────────────────────────────── */
function MissingKind() {
  const ai = practicePictureAI();
  return (
    <div className="flex items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(4, auto)" }}>
          {ai.examples.map((e) => <ExampleTile key={e.id} e={e} size={52} />)}
          <span className="grid place-items-center rounded-2xl" style={{ width: 72, minHeight: 86, border: "3px dashed #f59e0b", background: "#fffbeb" }}><span className="font-extrabold" style={{ fontSize: 30, color: "#b45309" }}>?</span></span>
        </div>
        <Label>Its examples, and the missing kind</Label>
      </div>
      <div className="flex flex-col gap-2" style={{ width: 330 }}>
        {[<>Find a drawing that <B>fooled it</B>.</>, <>Draw a <B>new one</B> like it, with its <B>right name</B>.</>, <>Check the name. <B>Don’t press Teach yet!</B></>].map((t, k) => (
          <Card key={k} className="flex items-center gap-3" style={{ padding: "10px 14px" }}><Num n={k + 1} /><Body>{t}</Body></Card>
        ))}
      </div>
    </div>
  );
}

/* ── test the same drawings, before and after ───────────────────────────── */
function SameDrawings() {
  const { choices } = lessonSetup(null, null);
  const row = (label: string, n: number) => (
    <div className="flex flex-col items-center gap-2">
      <span className="flex items-center gap-2"><Num n={n} /><span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>{label}</span></span>
      {/* 2 x 2, not a row of 4: the whole diagram fits the slide at its own size (no scaled-down text) */}
      <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(2, auto)" }}>{choices.map((c) => <span key={c.id} className="rounded-xl bg-white" style={{ padding: 3, border: "3px solid #cbd5e1" }}><Drawing doodle={c.doodle!} size={54} label={c.label} /></span>)}</div>
    </div>
  );
  return (
    <div className="flex items-center justify-center gap-5">
      {row("Before: test", 1)}
      <Arrow />
      <span className="flex flex-col items-center gap-2"><Num n={2} /><span className="rounded-full font-extrabold" style={{ padding: "10px 20px", fontSize: "var(--play-a, 14px)", color: "#fff", background: INK }}>🧠 Teach</span></span>
      <Arrow />
      {row("After: test again", 3)}
    </div>
  );
}
const SameChant = () => <IconCards items={[["🗣️", <>Say it: <B>“Same drawings. Only its examples changed.”</B></>], ["✏️", <>Draw it again, neater? That is a <B>different drawing</B>. Run the very same one.</>]]} />;

/* ── the paper game: before and after ───────────────────────────────────── */
const PaperGame = () => (
  <IconCards cols={2} items={[
    ["🃏", <>Lay out <B>four paper examples</B>: two circles, two triangles pointing up.</>],
    ["🙃", <>Partner draws a <B>turned triangle</B>. BEFORE: point to the most alike example. Say its name.</>],
    ["➕", <>Add <B>one new example</B>: a turned triangle, named Triangle.</>],
    ["🔁", <>AFTER: the <B>same</B> turned drawing. Point again. Did the name change?</>],
  ]} />
);

/* ── the four ways a drawing can go (a teaching diagram, not an AI result) ─ */
function FourWays() {
  const box = (title: string, changed: boolean, before: boolean, after: boolean, tone: string) => (
    <Card key={title} border={tone} className="flex flex-col items-center gap-2" style={{ padding: "12px 16px", width: 190 }}>
      <span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{changed ? "changed" : "same"}</span>
      <span className="flex items-center gap-2 font-extrabold" style={{ fontSize: 24 }}><Tick ok={before} /><Arrow /><Tick ok={after} /></span>
      <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: tone }}>{title}</span>
    </Card>
  );
  return (
    <div className="flex flex-col items-center gap-2">
      <div className="flex gap-3">
        {box("Got better", true, false, true, GREEN)}{box("Got worse", true, true, false, RED)}{box("Stayed wrong", false, false, false, "#b45309")}{box("Stayed right", false, true, true, "#334155")}
      </div>
      <Label>Before → after. ✗ wrong · ✓ right</Label>
    </div>
  );
}

/* ── we tried these, not every drawing ──────────────────────────────────── */
function NotAll() {
  const ai = practicePictureAI();
  const after = practiceAfter(classExample());
  const { choices } = lessonSetup(null, null);
  return (
    <div className="flex items-start justify-center gap-8">
      <div className="flex flex-col items-center gap-2">
        <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>We tried</span>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(2, auto)" }}>
          {choices.map((c) => <span key={c.id} className="flex flex-col items-center rounded-xl bg-white" style={{ padding: 4, border: "3px solid #cbd5e1" }}><Drawing doodle={c.doodle!} size={60} label={c.label} /><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>{NAME[sayFor(ai, c)]} → {NAME[sayFor(after, c)]}</span></span>)}
        </div>
      </div>
      <div className="flex flex-col items-center gap-2">
        <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>Not tried yet</span>
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(4, auto)" }}>
          {Array.from({ length: 12 }, (_, k) => <span key={k} className="grid place-items-center rounded-xl" style={{ width: 56, height: 56, border: "3px dashed #cbd5e1", background: "#f8fafc" }}><span className="font-extrabold" style={{ fontSize: 24, color: "#94a3b8" }}>?</span></span>)}
        </div>
      </div>
    </div>
  );
}

const L5BigIdeas = () => <BigIdeas ideas={[
  <>Teach it <B>the missing kind</B>: a new example like the drawing that fooled it, with its right name.</>,
  <>Test <B>the same drawings</B>, before and after. Only its examples changed.</>,
  <><B>Changed is not always better.</B> It can stay wrong or get worse. We haven’t tried every drawing.</>,
]} />;

/** The A-or-B drawings (the board uses them too). */
export const whichDrawings = () => ({ fooled: doodleOf(REF.fooled), a: doodleOf(REF.optionA), b: doodleOf(REF.optionB) });

/** Lesson 5's pictures BEFORE the better picture layer (DoodleM8L5Better.tsx now draws these keys). Kept only
 *  so /preview-learn.html?lesson=5 can show today beside the new; no lesson renders them. */
export const M8L5_TODAY_PICTURES = {
  "m8l5-last-time": LastTime,
  "m8l5-today": Today,
  "m8l5-missing-kind": MissingKind,
  "m8l5-same-drawings": SameDrawings,
  "m8l5-same-chant": SameChant,
  "m8l5-paper-game": PaperGame,
  "m8l5-four-ways": FourWays,
  "m8l5-not-all": NotAll,
  "m8l5-big-ideas": L5BigIdeas,
};
