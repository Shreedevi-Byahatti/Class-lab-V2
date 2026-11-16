/**
 * Teach the Machine Lesson 4 ("Can I Find Where It Goes Wrong?") slide pictures, built as page
 * layout like Lessons 1 to 3. The picture box shows the engine's own step, crop to the ink and
 * stretch to fill (lib/doodle/m8l4Activities: `boxPixels` is pinned equal to what embed compares;
 * `stretchToBox` draws it with the pen line and is pinned to get the same answer). Every answer is
 * the real practice picture AI (pinned by m8l4Activities.test.ts).
 * Source: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-04.
 */
import { useEffect, useMemo, useRef, type ReactNode } from "react";
import { GRID } from "@/lib/trainer/engine";
import type { Doodle } from "@/lib/trainer/raster";
import { smoothInkAlpha, INK_SCALE } from "@/lib/doodle/smoothInk";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { practicePictureAI } from "@/lib/doodle/m8l3Activities";
import { CHANGES, L1_TURNED_REF, askDoodle, boxLine, changed, stretchToBox } from "@/lib/doodle/m8l4Activities";
import { Drawing } from "./ActivityFrame";
import { sized } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { ExampleTile } from "./DoodleM8L3Diagrams";
import { Arrow, B, BigIdeas, Body, Card, IconCards, INK, Label, MUTED, Num, RED } from "./DoodleM8L1Diagrams";

const BOX_BLUE = "#3B82F6";
/** Engine pixels (0..1 ink) drawn as smooth ink, the way saved drawings are drawn. */
export function InkView({ px, size = 96, label }: { px: Float32Array; size?: number | string; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current; if (!cv) return;
    const alpha = smoothInkAlpha(px, GRID);
    const ctx = cv.getContext("2d")!;
    const img = ctx.createImageData(cv.width, cv.height);
    for (let i = 0; i < alpha.length; i++) { img.data[i * 4] = 30; img.data[i * 4 + 1] = 27; img.data[i * 4 + 2] = 75; img.data[i * 4 + 3] = alpha[i]; }
    ctx.putImageData(img, 0, 0);
  }, [px]);
  return <canvas ref={ref} width={GRID * INK_SCALE} height={GRID * INK_SCALE} role="img" aria-label={label} style={{ width: size, height: size, borderRadius: 6 }} />;
}
/** A drawing with no frame, no card, no tint: for boards, where only tappable things have a box. */
export function BareDrawing({ doodle, size = 96, label, strokeWidth = 4.5 }: { doodle: Doodle; size?: number | string; label: string; strokeWidth?: number }) {
  return (
    <svg viewBox="0 0 100 100" role="img" aria-label={label} style={{ display: "block", width: sized(size), height: sized(size), border: "3px solid transparent" }}>
      {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="#1e1b4b" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
/** What a drawing looks like in its picture box: the engine's crop and stretch, drawn with the pen
 *  line at the engine's thickness (a small drawing's line gets fat). Pinned to get the same answer.
 *  `bare` (boards): the drawing sits on the board with no box or tint. */
export function BoxView({ doodle, size = 96, ring, bare }: { doodle: Doodle; size?: number | string; ring?: string; bare?: boolean }) {
  const box = useMemo(() => stretchToBox(doodle), [doodle]);
  const line = useMemo(() => boxLine(doodle), [doodle]);
  if (bare) return <span className="inline-grid place-items-center rounded-xl" style={{ padding: 6, border: "3px solid transparent" }}><BareDrawing doodle={box} size={size} strokeWidth={line} label="the drawing in its picture box" /></span>;
  return (
    <span className="inline-grid place-items-center rounded-xl" style={{ padding: 6, background: "#EFF6FF", border: `3px solid ${ring ?? BOX_BLUE}` }}>
      <span className="grid place-items-center" style={{ background: "#ffffff", borderRadius: 6 }}><Drawing doodle={box} size={size} strokeWidth={line} label="the drawing in its picture box" /></span>
    </span>
  );
}
/** An empty picture box (before it is filled). `bare` (boards): just the "?" where it will appear. */
export const EmptyBox = ({ size = 96, bare }: { size?: number | string; bare?: boolean }) => bare ? (
  <span className="inline-grid place-items-center rounded-xl" style={{ padding: 6, border: "3px solid transparent" }}>
    <span className="grid place-items-center font-extrabold" style={{ width: size, height: size, fontSize: 24, color: "#93C5FD" }}>?</span>
  </span>
) : (
  <span className="inline-grid place-items-center rounded-xl" style={{ padding: 6, background: "#EFF6FF", border: `3px dashed ${BOX_BLUE}` }}>
    <span className="grid place-items-center font-extrabold" style={{ width: size, height: size, fontSize: 24, color: "#93C5FD", background: "#ffffff", borderRadius: 6 }}>?</span>
  </span>
);
/** A drawing on its paper, as a child drew it (where it sits and how big). `bare` (boards): no paper box. */
export function PaperView({ doodle, size = 96, bare }: { doodle: Doodle; size?: number | string; bare?: boolean }) {
  if (bare) return <span className="inline-grid place-items-center rounded-lg" style={{ padding: 4, border: "3px solid transparent" }}><BareDrawing doodle={doodle} size={size} label="a drawing on paper" /></span>;
  return <span className="inline-grid place-items-center rounded-lg" style={{ padding: 4, background: "#FFFDF5", border: "3px solid #E2D9C2" }}><Drawing doodle={doodle} size={size} label="a drawing on paper" /></span>;
}
const Says = ({ name, wrong }: { name: string; wrong?: boolean }) => (
  <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 14, color: MUTED }}>It says</span><strong style={{ fontSize: "var(--play-q, 18px)", color: wrong ? RED : INK }}>{name}</strong></span>
);
const NAME: Record<string, string> = { circle: "Circle", triangle: "Triangle" };
const turnedL1 = () => packCardRef(L1_TURNED_REF)!.doodle as Doodle;

/* ── remember: Lesson 1's turned triangle, and how it answers (Lesson 3) ─ */
function Remember({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = turnedL1();
  const r = askDoodle(practicePictureAI(), d)!;
  return (
    <div className="flex flex-col items-center gap-4">
      <div className="flex items-center justify-center gap-5">
        <span className="flex flex-col items-center gap-2"><PaperView doodle={d} size={110} /><Label>Lesson 1</Label></span>
        <Arrow />
        <AiBox width={170} lit={revealed} tag="Practice" screen={revealed ? <Says name={NAME[r.says]} wrong /> : <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span>} />
      </div>
      <Body color={MUTED}>It says the name of the most alike example. A fair test is a new drawing.</Body>
    </div>
  );
}

/* ── today: three ideas ─────────────────────────────────────────────────── */
function Today() {
  const ideas: ReactNode[] = [
    <>It only learned <B>the kinds it was shown</B>.</>,
    <>Some changes <B>can fool it</B>. Some can't.</>,
    <><B>Fooled is not broken.</B> We can see why.</>,
  ];
  return (
    <div className="flex flex-col gap-3" style={{ width: 560, maxWidth: "100%" }}>
      {ideas.map((t, k) => <Card key={k} className="flex items-center gap-3" style={{ padding: "12px 16px" }}><Num n={k + 1} /><Body>{t}</Body></Card>)}
    </div>
  );
}

/* ── it only learned the kinds it was shown ─────────────────────────────── */
function OnlyKinds() {
  const ai = practicePictureAI();
  return (
    <div className="flex items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-2">
        <div className="grid gap-2" style={{ gridTemplateColumns: "repeat(3, auto)" }}>{ai.examples.map((e) => <ExampleTile key={e.id} e={e} size={56} />)}</div>
        <Label>Its examples</Label>
      </div>
      <div className="flex flex-col items-center gap-2"><Card border={RED} style={{ padding: 8 }}><Drawing doodle={turnedL1()} size={110} label="a triangle pointing down" /></Card><Label color={RED}>A kind it never saw</Label></div>
    </div>
  );
}

/* ── its picture box: it fills the box ──────────────────────────────────── */
function PictureBox() {
  const d = changed(CHANGES.find((c) => c.id === "moved")!);
  return (
    <div className="flex items-center justify-center gap-6">
      <span className="flex flex-col items-center gap-2"><PaperView doodle={d} size={140} /><Label>Your drawing: small, up in a corner</Label></span>
      <Arrow />
      <span className="flex flex-col items-center gap-2"><BoxView doodle={d} size={128} /><Label color="#1d4ed8">In its picture box: it fills the box</Label></span>
    </div>
  );
}

/* ── turning can fool it: the box never turns it back ───────────────────── */
function Turning() {
  const ai = practicePictureAI();
  const turned = changed(CHANGES.find((c) => !c.same)!);
  return (
    <div className="flex items-center justify-center gap-8">
      <div className="flex flex-col items-center gap-2">
        <div className="flex gap-2">{ai.examples.filter((e) => e.name === "triangle").map((e) => <ExampleTile key={e.id} e={e} size={64} />)}</div>
        <Label>Its triangle examples point up</Label>
      </div>
      <div className="flex flex-col items-center gap-2"><BoxView doodle={turned} size={116} ring={RED} /><Label color={RED}>Our turned drawing, in its box</Label></div>
    </div>
  );
}

/* ── why did it say Circle? (after the board): its most alike example ──── */
function WhyCircle() {
  const ai = practicePictureAI();
  const d = turnedL1();
  const r = askDoodle(ai, d)!;
  const e = ai.examples.find((x) => x.id === r.nearestId)!;
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2"><PaperView doodle={d} size={100} /><Label>Our drawing</Label></span>
      <Arrow />
      <span className="flex flex-col items-center gap-2"><ExampleTile e={e} size={84} ring="#2563eb" /><Label>Its most alike example</Label></span>
      <Arrow />
      <AiBox width={150} lit tag="Practice" screen={<Says name={NAME[r.says]} wrong />} />
    </div>
  );
}

const NeverSaw = () => (
  <IconCards items={[["🗣️", <>Say it: <B>“It never saw one drawn this way.”</B></>], ["🖼️", <>None of its examples is <B>drawn this way</B>, so the most alike one had the wrong name.</>]]} />
);
/* ── paper game: be the picture box ─────────────────────────────────────── */
const PaperBox = () => (
  <IconCards cols={2} items={[
    ["✏️", <>Partner A draws a <B>small triangle</B> in a corner of the paper.</>],
    ["⬜", <>Partner B draws a <B>big square box</B> on a new paper.</>],
    ["📏", <>B draws it again, <B>stretched to fill the box</B>.</>],
    ["🔄", <>Now A <B>turns the paper</B>. B fills a box again. Which way does it point?</>],
  ]} />
);
const NotBroken = () => (
  <IconCards cols={2} items={[
    ["🔁", <>It is <B>the same as before</B>. Testing did not change it.</>],
    ["🔍", <>We found <B>where it goes wrong</B>: a kind it never saw.</>],
    ["🧑‍🔬", <>Finding it is <B>a person’s job</B>. People check.</>],
    ["✅", <>The drawings it got right, it <B>still gets right</B>.</>],
  ]} />
);
const L4BigIdeas = () => <BigIdeas ideas={[
  <>It only learned <B>the kinds it was shown</B>. Bigger or moved looks the same in its box.</>,
  <><B>Turning can fool it.</B> The box never turns it back.</>,
  <><B>Fooled is not broken.</B> “It never saw one drawn this way.”</>,
]} />;

export const DOODLE_M8L4_DIAGRAMS = {
  "m8l4-why-circle": WhyCircle,
};
/** Lesson 4's pictures BEFORE the better picture layer (DoodleM8L4Better.tsx now draws these keys). Kept only
 *  so /preview-learn.html?lesson=4 can show today beside the new; no lesson renders them. */
export const M8L4_TODAY_PICTURES = {
  "m8l4-remember": Remember,
  "m8l4-today": Today,
  "m8l4-only-kinds": OnlyKinds,
  "m8l4-picture-box": PictureBox,
  "m8l4-turning": Turning,
  "m8l4-never-saw": NeverSaw,
  "m8l4-paper-box": PaperBox,
  "m8l4-not-broken": NotBroken,
  "m8l4-big-ideas": L4BigIdeas,
};
