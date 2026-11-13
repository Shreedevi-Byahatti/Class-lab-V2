/**
 * Teach the Machine Lesson 2 ("What Do Examples Teach It?") slide diagrams.
 * Every drawing is a real pack drawing (lib/trainer/packs), drawn in the one ink
 * style the activities use (ActivityFrame `Drawing`), and every name is one a
 * person gave it. No picture-AI answer appears on any of these slides.
 * Source: docs/ai-studio/g1-2/teach-the-machine-decks/lesson-02.
 */
import type { ReactNode } from "react";
import { sized } from "./stage";
import { packCardRef, preparedCards, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import { Drawing, NameTag } from "./ActivityFrame";
import { Dog } from "./DoodleM8L1Diagrams";

const INK = "#1e293b";
const MUTED = "#64748b";

function Pack({ id: r, size = 84 }: { id: string; size?: number }) {
  const card = packCardRef(r);
  if (!card) return <span role="note">Picture missing</span>;
  return <Drawing doodle={card.doodle} size={size} label={`a drawing of a ${card.classId}`} />;
}
/** A drawing with the name a person gave it. */
function Example({ r, name, size = 84 }: { r: string; name: string; size?: number }) {
  return <span className="inline-flex flex-col items-center gap-1.5"><Pack id={r} size={size} /><NameTag name={name} /></span>;
}
function Label({ children }: { children: ReactNode }) {
  return <span className="font-bold" style={{ fontSize: "var(--play-a, 14px)", color: MUTED }}>{children}</span>;
}
const Op = ({ children }: { children: ReactNode }) => <span aria-hidden className="font-extrabold" style={{ fontSize: "var(--play-q, 18px)", color: INK }}>{children}</span>;
function Arrow({ width = 70 }: { width?: number }) {
  return <svg aria-hidden width={width} height="36" viewBox="0 0 70 36" preserveAspectRatio="none"><line x1="4" y1="18" x2="52" y2="18" stroke="#E8731A" strokeWidth="8" strokeLinecap="round" /><path d="M48 4 L68 18 L48 32 Z" fill="#E8731A" /></svg>;
}
/** The picture AI: the faceless wooden box with a screen (never a face). */
export function AiBox({ width = 150, screen, lit, tag }: { width?: number | string; screen?: ReactNode; lit?: boolean; tag?: string }) {
  return (
    <div className="relative" style={{ width: sized(width), aspectRatio: "200 / 170" }} aria-label={tag ? `a picture AI: ${tag}` : "a picture AI"}>
      {/* a name tag on the machine itself ("Practice"), so nobody mistakes it for their own */}
      {/* a soft label, never a solid purple pill with white text: that read as a button (a box means "tap me") */}
      {tag ? <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full font-extrabold" style={{ zIndex: 1, top: -12, padding: "0 10px", lineHeight: "22px", fontSize: 12, letterSpacing: "0.06em", textTransform: "uppercase", color: "#6d28d9", background: "#ede9fe" }}>{tag}</span> : null}
      <svg aria-hidden viewBox="0 0 200 170" width="100%" height="100%" style={{ position: "absolute", inset: 0 }}>
        <rect x="2" y="2" width="196" height="166" rx="26" fill="#EFD9B4" stroke="#A98A5E" strokeWidth="4" />
        {/* "on" is blue, never green: green means right, and a lit screen can still be showing a wrong answer */}
        <rect x="24" y="22" width="152" height="106" rx="18" fill={lit ? "#EFF6FF" : "#E7EAF0"} stroke={lit ? "#3B82F6" : "#B9A8E0"} strokeWidth="5" />
        <circle cx="162" cy="148" r="10" fill={lit ? "#3B82F6" : "#D9A93A"} />
      </svg>
      {screen ? <div className="absolute flex items-center justify-center flex-wrap gap-1" style={{ left: "13%", top: "14%", width: "74%", height: "61%" }}>{screen}</div> : null}
    </div>
  );
}
function SixExamples({ size = 58 }: { size?: number }) {
  return (
    <div className="grid gap-x-3 gap-y-2" style={{ gridTemplateColumns: "repeat(3, auto)" }}>
      {preparedCards().map(({ card }) => <Example key={card.id} r={`doodle-l1-teacher/${card.id}`} name={SHAPE_NAME[card.classId]} size={size} />)}
    </div>
  );
}

/* slide 3 · last time: examples people gave it → a picture AI someone else taught */
function LastTime() {
  return (
    <div className="flex items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-2"><SixExamples size={70} /><Label>examples people gave it</Label></div>
      <Arrow />
      <div className="flex flex-col items-center gap-2"><AiBox /><Label>a picture AI someone else taught</Label></div>
    </div>
  );
}

/* slide 4 · a drawing + its right name = an example */
function ExampleParts() {
  const r = "doodle-l1-teacher/l1teach-circle-1";
  return (
    <div className="flex items-center justify-center gap-5">
      <span className="flex flex-col items-center gap-2"><Pack id={r} size={130} /><Label>a drawing</Label></span>
      <Op>+</Op>
      <span className="flex flex-col items-center gap-2"><NameTag name="Circle" /><Label>its right name</Label></span>
      <Op>=</Op>
      <span className="flex flex-col items-center gap-2">
        <span className="inline-flex flex-col items-center gap-2 rounded-3xl" style={{ padding: 12, border: "3px solid #cbd5e1", background: "#f8fafc" }}><Pack id={r} size={110} /><NameTag name="Circle" /></span>
        <Label>an example</Label>
      </span>
    </div>
  );
}

/* slide 5 · its examples are all it learns from, so their names are the only names it can say */
function OnlyExamples({ revealed }: { revealed?: boolean; projectId?: string }) {
  return (
    // sized to fit the slide's visual box at its own size: never scaled down (staging font audit 2026-11-11)
    <div className="flex items-center justify-center gap-4">
      <div className="flex flex-col items-center gap-2"><SixExamples size={46} /><Label>its examples</Label></div>
      <Arrow width={44} />
      <AiBox width={110} />
      <Arrow width={44} />
      <div className="flex flex-col items-center gap-3 rounded-2xl" style={{ padding: "12px 12px", border: "3px dashed #cbd5e1" }}>
        {revealed ? <><NameTag name="Circle" /><NameTag name="Triangle" /></> : <span className="font-extrabold" style={{ fontSize: 24, color: MUTED }}>?</span>}
        <Label>the names it can say</Label>
      </div>
    </div>
  );
}

/* slide 7 · different drawings, one right name (the dogs, then three real triangles at their real size) */
function LookDifferent() {
  return (
    <div className="flex items-center justify-center gap-10">
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-end gap-4">
          {[{}, { fur: "#3B3B3B", ear: "#1E1E1E", patch: "#FFFFFF" }, { fur: "#E2B65C", ear: "#B8862E" }].map((d, k) => <span key={k} className="flex flex-col items-center gap-1.5"><Dog size={72} {...d} /><NameTag name="dog" /></span>)}
        </div>
        <Label>Remember the dogs?</Label>
      </div>
      <div className="flex flex-col items-center gap-2">
        <div className="flex items-end gap-3" style={{ flex: "none" }}>
          {["doodle-l1-teacher/l1teach-triangle-3", "doodle-practice/practice-triangle-4", "doodle-practice/practice-triangle-2"].map((r) => <Example key={r} r={r} name="Triangle" size={110} />)}
        </div>
        <Label>These triangles look different too</Label>
      </div>
    </div>
  );
}

/* slide 10 · how to check an example: point to the drawing, point to the name, does it fit? */
function HowToCheck() {
  const step = (n: number, t: string) => (
    <div className="flex items-center gap-3 font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: INK }}>
      <span className="grid place-items-center rounded-full" style={{ width: 34, height: 34, background: INK, color: "#fff", fontSize: "var(--play-a, 14px)" }}>{n}</span>{t}
    </div>
  );
  return (
    <div className="flex items-center justify-center gap-10">
      <span className="inline-flex flex-col items-center gap-2 rounded-3xl" style={{ padding: 14, border: "3px solid #cbd5e1", background: "#f8fafc" }}>
        <Pack id="doodle-l1-teacher/l1teach-triangle-2" size={140} /><NameTag name="Triangle" />
      </span>
      <div className="flex flex-col gap-4">
        {step(1, "Point to the drawing.")}
        {step(2, "Point to the name.")}
        {step(3, "Does the name fit?")}
        <div className="flex gap-3" style={{ marginTop: 6 }}>
          <span className="rounded-2xl font-extrabold" style={{ padding: "8px 14px", fontSize: "var(--play-a, 14px)", color: "#065f46", background: "#ecfdf5", border: "2px solid #10b981" }}>👍 Fits: keep it</span>
          <span className="rounded-2xl font-extrabold" style={{ padding: "8px 14px", fontSize: "var(--play-a, 14px)", color: "#92400e", background: "#fffbeb", border: "2px solid #f59e0b" }}>👎 Does not fit: fix the name</span>
        </div>
      </div>
    </div>
  );
}

/* slide 12 · Teach: my checked examples go into my picture AI */
function PressTeach() {
  const slot = (name: string, i: number) => (
    <span key={i} className="inline-flex flex-col items-center gap-1.5">
      <span className="grid place-items-center rounded-2xl font-bold" style={{ width: 74, height: 74, border: "3px dashed #94a3b8", color: MUTED, fontSize: 14, textAlign: "center", lineHeight: 1.2 }}>your<br />drawing</span>
      <NameTag name={name} />
    </span>
  );
  return (
    <div className="flex items-center justify-center gap-5">
      <div className="flex flex-col items-center gap-2">
        <div className="grid gap-3" style={{ gridTemplateColumns: "repeat(2, auto)" }}>{["Circle", "Triangle", "Circle", "Triangle"].map(slot)}</div>
        <Label>my checked examples</Label>
      </div>
      <Arrow />
      <span className="rounded-full font-extrabold" style={{ padding: "12px 22px", fontSize: "var(--play-a, 14px)", color: "#fff", background: INK }}>🧠 Teach</span>
      <Arrow />
      <div className="flex flex-col items-center gap-2"><AiBox lit /><Label>my picture AI</Label></div>
    </div>
  );
}

/* slide 13, line 1 · "I checked the first two. The rest look fine." */
function FirstTwo({ revealed }: { revealed?: boolean; projectId?: string }) {
  const cards = [["doodle-practice/practice-circle-4", "Circle"], ["doodle-practice/practice-triangle-3", "Triangle"], ["doodle-l1-teacher/l1teach-circle-2", "Circle"], ["doodle-practice/practice-triangle-4", "Circle"]];
  return (
    <div className="flex items-end justify-center gap-5">
      {cards.map(([r, n], i) => (
        <span key={r} className="flex flex-col items-center gap-2">
          <Example r={r} name={n} size={104} />
          <span className="font-extrabold" style={{ fontSize: "var(--play-a, 14px)", color: i < 2 ? "#065f46" : revealed && i === 3 ? "#b91c1c" : MUTED }}>{i < 2 ? "✅ checked" : revealed && i === 3 ? "❌ wrong name!" : "not checked"}</span>
        </span>
      ))}
    </div>
  );
}

export const DOODLE_M8L2_DIAGRAMS = {
  "m8l2-last-time": LastTime,
};
/** Lesson 2's pictures BEFORE the better picture layer (DoodleM8L2Better.tsx now draws these keys). Kept only
 *  so /preview-learn.html?lesson=2 can show today beside the new; no lesson renders them. */
export const M8L2_TODAY_PICTURES = {
  "m8l2-first-two": FirstTwo,
  "m8l2-example-parts": ExampleParts,
  "m8l2-only-examples": OnlyExamples,
  "m8l2-look-different": LookDifferent,
  "m8l2-how-to-check": HowToCheck,
  "m8l2-press-teach": PressTeach,
};
