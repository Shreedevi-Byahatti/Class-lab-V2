/**
 * Teach the Machine Lesson 1: the SAME slides with a better picture layer (Suneet 2026-11-12: "improve the
 * current layer of image / activity / graphics, and their quality and representation style").
 *
 * Every slide keeps its title, its line, its layout and its content (lesson JSON is untouched). Only the
 * pictures change, by three rules:
 *   1. no 3px bordered Cards: in a board that border means "tap me". A drawing sits on a sheet of paper
 *      (a soft shadow, no border); rows and columns part with a hairline.
 *   2. children's drawings are the REAL ones (the practice picture AI's pack cards, the real trick drawing),
 *      drawn the way crayon sits on paper (filling the sheet, a crayon-weight line), never vector shapes.
 *   3. quiet parts on one scale: one thin arrow, 16 / 18 text, the machine and the name tag as today.
 * Lesson 1 only: these replace the m8l1-* pictures (no other lesson uses them). The parts (Sheet, Drawing, Cols…)
 * are shared with Lessons 2-5's better pictures (DoodleM8L2Better.tsx …). Today's are kept for the local preview (/preview-learn.html).
 */
import { useMemo, type ReactNode } from "react";
import { px } from "./stage";
import { AiBox } from "./DoodleM8L2Diagrams";
import { BLUE, Dog, GREEN, Hand, INK, MUTED, RED, SIGN_COLOR, type SignKind } from "./DoodleM8L1Diagrams";
import { drawingOf, practicePictureAI, type L3Drawing } from "@/lib/doodle/m8l3Activities";
import { liveMatch, packCardRef, preparedCards, SHAPE_NAME } from "@/lib/doodle/liveMatch";
import type { Doodle } from "@/lib/trainer/raster";

/* ── the parts ─────────────────────────────────────────────────────── */
export const HAIR = "#EAE4F6";
export const PURPLE = "#7C3AED";
/** a sheet of paper: a soft shadow and an optional slight tilt, never a tile border */
export const Sheet = ({ children, size, w, h, tilt = 0, glow }: { children: ReactNode; size?: number; w?: number; h?: number; tilt?: number; glow?: boolean }) => (
  <span className="grid place-items-center shrink-0" style={{ width: px(w ?? size ?? 80), height: px(h ?? size ?? 80), background: "#FFFFFF", borderRadius: 6,
    boxShadow: glow ? `0 0 0 3px ${PURPLE}, 0 8px 18px rgba(124,58,237,0.18)` : "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.10)", transform: tilt ? `rotate(${tilt}deg)` : undefined }}>{children}</span>
);
/** a name tag on a learning slide: the lesson's yellow tag, smaller than a board's (a slide's tag is read, not
 *  tapped; 13px text, a slim pill), so it never outweighs the drawing it names. `wrong`: ringed red. */
export const SlideTag = ({ name, wrong }: { name: string; wrong?: boolean }) => (
  <span className="inline-flex rounded-full font-extrabold whitespace-nowrap" style={{ padding: "2px 10px", fontSize: 13, lineHeight: 1.35, color: "#713f12", background: "#fde68a", border: `1.5px solid ${wrong ? "#DC2626" : "#eab308"}`, boxShadow: wrong ? "0 0 0 1.5px #DC2626" : undefined }}>{name}</span>
);
/** a child's drawing as crayon on paper: the strokes FILL the space (the pack doodles carry wide margins) with a
 *  crayon-weight line (the boards' Ink stays thin for small tiles) */
export function SlideInk({ doodle, size, label, color = "#2F2A45" }: { doodle: Doodle; size: number; label: string; color?: string }) {
  const pts = doodle.flat();
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
  const span = Math.max(maxX - minX, maxY - minY) || 1, half = span * 0.58;
  const cx = (minX + maxX) / 2, cy = (minY + maxY) / 2;
  return (
    <svg viewBox={`${cx - half} ${cy - half} ${half * 2} ${half * 2}`} role="img" aria-label={label} style={{ display: "block", width: px(size), height: px(size) }}>
      {doodle.map((st, k) => <polyline key={k} points={st.map(([x, y]) => `${x},${y}`).join(" ")} fill="none" stroke={color} strokeWidth={span * 0.065} strokeLinecap="round" strokeLinejoin="round" />)}
    </svg>
  );
}
/** a real drawing on its sheet */
export const Drawing = ({ doodle, size, tilt, label, color }: { doodle: Doodle; size: number; tilt?: number; label: string; color?: string }) => (
  <Sheet size={size} tilt={tilt}><SlideInk doodle={doodle} size={Math.round(size * 0.66)} label={label} color={color} /></Sheet>
);
/** one quiet arrow: "goes into" */
export const Into = ({ flip, up }: { flip?: boolean; up?: boolean }) => up
  ? <svg aria-hidden width="16" height="20" viewBox="0 0 16 20" className="shrink-0"><path d="M8 18 V3 M3 8 L8 2.5 L13 8" stroke="#E8731A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
  : <svg aria-hidden width="34" height="16" viewBox="0 0 34 16" className="shrink-0" style={flip ? { transform: "scaleX(-1)" } : undefined}><path d="M2 8 H28 M22 2.5 L29 8 L22 13.5" stroke="#E8731A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const Said = ({ said, size = 16 }: { said: string; size?: number }) => (
  <span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: size, color: INK }}>{said}</strong></span>
);
export const Num = ({ n }: { n: number }) => (
  <span className="grid place-items-center rounded-full font-extrabold shrink-0" style={{ width: 28, height: 28, fontSize: 14, color: "#fff", background: INK }}>{n}</span>
);
export const Line = ({ children, size = 16, color = INK, left }: { children: ReactNode; size?: number; color?: string; left?: boolean }) => (
  <span className="font-bold" style={{ fontSize: size, lineHeight: 1.35, color, textAlign: left ? "left" : "center", textWrap: "balance" }}>{children}</span>
);
export const Caption = ({ children, color = MUTED }: { children: ReactNode; color?: string }) => (
  <span className="font-bold" style={{ fontSize: 14, color, whiteSpace: "nowrap" }}>{children}</span>
);
/** columns parted by a hairline (never a box) */
export function Cols({ items, width }: { items: ReactNode[]; width: number }) {
  return (
    <div className="flex items-stretch justify-center">
      {items.map((c, k) => <div key={k} className="flex flex-col items-center" style={{ width: px(width), gap: px(12), padding: `0 ${px(12)}`, borderLeft: k ? `1px solid ${HAIR}` : undefined }}>{c}</div>)}
    </div>
  );
}
/** rows parted by a hairline (never a box): a number, a picture, the words */
export function Rows({ rows, width = 560, pic = 110 }: { rows: [ReactNode, ReactNode, ReactNode?][]; width?: number; pic?: number }) {
  return (
    <div className="flex flex-col" style={{ width: px(width) }}>
      {rows.map(([lead, picture, text], k) => (
        <div key={k} className="flex items-center" style={{ gap: px(18), padding: `${px(11)} 4px`, borderTop: k ? `1px solid ${HAIR}` : undefined }}>
          {lead}
          {picture ? <span className="grid place-items-center shrink-0" style={{ width: px(pic), minHeight: px(60) }}>{picture}</span> : null}
          <span style={{ textAlign: "left", flex: 1 }}>{text}</span>
        </div>
      ))}
    </div>
  );
}

/** the lesson's real drawings */
const RIGHT: L3Drawing = { id: "sure-right", ref: "doodle-l1-name-check/l1n-find-triangle", shape: "triangle" };
const UPSIDE_DOWN: L3Drawing = { id: "sure-wrong", ref: "doodle-l4-tricks/trick-upside-down", shape: "triangle" };
function useDrawings() {
  return useMemo(() => {
    const ai = practicePictureAI();
    const examples = ai.examples.map((e) => ({ name: e.name, doodle: e.packRef ? packCardRef(e.packRef)?.doodle : undefined })).filter((e): e is { name: "circle" | "triangle"; doodle: Doodle } => !!e.doodle);
    return { examples, circle: examples.find((e) => e.name === "circle")!.doodle, triangle: examples.find((e) => e.name === "triangle")!.doodle, right: drawingOf(RIGHT)!, upsideDown: drawingOf(UPSIDE_DOWN)! };
  }, []);
}
const DOGS = [{}, { fur: "#3B3B3B", ear: "#1E1E1E", patch: "#FFFFFF" }, { fur: "#E2B65C", ear: "#B8862E" }];
/** a dog picture: a photo on paper */
export const DogPhoto = ({ k, size }: { k: number; size: number }) => <Sheet size={size} tilt={[-2, 1.5, -1][k % 3]}><Dog size={Math.round(size * 0.78)} {...DOGS[k % 3]} /></Sheet>;

/* ── 1 · a computer does what you tell it ──────────────────────────────── */
function Steps() {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(26) }}>
      <div className="flex flex-col items-start" style={{ gap: px(10) }}>
        <Caption>You tell it</Caption>
        {["Click the pencil", "Click red", "Draw a circle"].map((t, k) => (
          <span key={t} className="flex items-center" style={{ gap: 10, width: px(230), padding: "10px 14px", borderRadius: k === 0 ? "10px 10px 4px 4px" : k === 2 ? "4px 4px 10px 10px" : 4, background: BLUE, marginTop: k ? -7 : 0, boxShadow: "0 2px 0 #1D4ED8" }}>
            <span className="grid place-items-center rounded-full font-extrabold shrink-0" style={{ width: 24, height: 24, fontSize: 13, color: BLUE, background: "#fff" }}>{k + 1}</span>
            <span className="font-bold" style={{ fontSize: 16, color: "#fff" }}>{t}</span>
          </span>
        ))}
      </div>
      <Into />
      <div className="flex flex-col items-center" style={{ gap: px(10) }}>
        <Caption>The computer does it</Caption>
        {/* the screen: the same three steps, done, each marked with its number */}
        <span className="relative" style={{ width: px(290), height: px(206) }}>
          <span className="absolute" style={{ inset: `0 0 ${px(26)} 0`, background: "#334155", borderRadius: 14, padding: 8 }}>
            <span className="relative block h-full" style={{ background: "#fff", borderRadius: 7 }}>
              <span className="flex items-center" style={{ gap: 9, padding: "7px 9px", background: "#F1F5F9", borderRadius: "7px 7px 0 0" }}>
                <span className="relative grid place-items-center" style={{ width: 24, height: 24, borderRadius: 6, background: "#fff", boxShadow: `0 0 0 2px ${BLUE}`, fontSize: 12 }}>✏️<StepMark n={1} /></span>
                <span className="relative" style={{ width: 18, height: 18, borderRadius: "50%", background: "#EF4444", boxShadow: `0 0 0 2px #fff, 0 0 0 4px ${BLUE}` }}><StepMark n={2} /></span>
                <span style={{ width: 18, height: 18, borderRadius: "50%", background: "#3B82F6" }} /><span style={{ width: 18, height: 18, borderRadius: "50%", background: "#22C55E" }} />
              </span>
              <span className="absolute" style={{ left: "50%", top: "57%", transform: "translate(-50%,-50%)" }}><span className="relative block"><svg role="img" aria-label="a perfect red circle" viewBox="0 0 100 100" style={{ display: "block", width: px(84), height: px(84) }}><circle cx="50" cy="50" r="40" fill="none" stroke="#EF4444" strokeWidth="7" /></svg><StepMark n={3} /></span></span>
            </span>
          </span>
          <span className="absolute" style={{ left: "42%", width: "16%", bottom: px(10), height: px(18), background: "#475569" }} />
          <span className="absolute" style={{ left: "28%", right: "28%", bottom: 0, height: px(10), borderRadius: 5, background: "#334155" }} />
        </span>
      </div>
    </div>
  );
}
const StepMark = ({ n }: { n: number }) => <span className="absolute grid place-items-center rounded-full font-extrabold" style={{ top: -11, right: -11, width: 20, height: 20, fontSize: 11, color: "#fff", background: BLUE, boxShadow: "0 0 0 2px #fff" }}>{n}</span>;

/* ── 2 · dogs, examples, an AI that learned from them ──────────────────── */
function Dogs() {
  return <div className="flex items-end justify-center" style={{ gap: px(30) }}>{[0, 1, 2].map((k) => <span key={k} className="flex flex-col items-center" style={{ gap: px(10) }}><DogPhoto k={k} size={132} /><SlideTag name="dog" /></span>)}</div>;
}
function Example() {
  return (
    // one picture row, one caption row: every caption on one line
    <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(5, auto)", columnGap: px(24), rowGap: px(16), alignItems: "start" }}>
      <DogPhoto k={0} size={124} />
      <Op>+</Op>
      <span className="grid place-items-center" style={{ height: px(124) }}><SlideTag name="dog" /></span>
      <Op>=</Op>
      {/* the example: the same photo with its name tag just under it (10px: the two belong together) */}
      <span className="flex flex-col items-center" style={{ gap: px(10) }}><DogPhoto k={0} size={124} /><SlideTag name="dog" /></span>
      <span className="flex justify-center"><Caption>A picture</Caption></span><span /><span className="flex justify-center"><Caption>Its right name</Caption></span><span />
      <span className="flex justify-center"><Caption color={PURPLE}>An example</Caption></span>
    </div>
  );
}
const Op = ({ children }: { children: ReactNode }) => <span className="grid place-items-center font-extrabold" style={{ height: px(124), fontSize: 26, color: "#E8731A" }}>{children}</span>;
function AiLearnsView({ named }: { named: boolean }) {
  return (
    <div className="flex items-center justify-center" style={{ gap: px(22) }}>
      <div className="flex flex-col items-center" style={{ gap: px(12) }}>
        <div className="flex" style={{ gap: px(14) }}>{[0, 1, 2].map((k) => <span key={k} className="flex flex-col items-center" style={{ gap: px(10) }}><DogPhoto k={k} size={92} /><SlideTag name="dog" /></span>)}</div>
        <Caption>Examples people gave it</Caption>
      </div>
      <Into />
      <AiBox width={190} lit={named} screen={<span className="font-extrabold" style={{ fontSize: named ? 26 : 24, color: named ? PURPLE : "#B9A8E0" }}>{named ? "AI" : "?"}</span>} />
    </div>
  );
}
const AiLearnsQ = ({ revealed }: { revealed?: boolean; projectId?: string }) => <AiLearnsView named={!!revealed} />;
const AiLearns = () => <AiLearnsView named />;
function AiJobs() {
  const d = useDrawings();
  return (
    <Cols width={350} items={[
      <><Line color={BLUE}>Picture AI</Line>
        <span className="flex items-center" style={{ gap: px(10), minHeight: px(140) }}><Drawing doodle={d.circle} size={84} tilt={-2} label="a circle drawing" /><Into /><AiBox width={132} lit screen={<Said said="Circle" />} /></span>
        <Line>It names pictures.</Line></>,
      <><Line color={BLUE}>Talking AI</Line>
        <span className="flex items-center" style={{ gap: px(10), minHeight: px(140) }}>
          <span className="font-semibold" style={{ fontSize: 14, lineHeight: 1.3, width: px(92), color: INK, background: "#fff", borderRadius: "14px 14px 4px 14px", padding: "8px 11px", boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 4px 10px rgba(56,50,79,0.08)" }}>What is a triangle?</span>
          <Into />
          {/* the talking AI: a tablet whose screen answers in words */}
          <span className="grid place-items-center shrink-0" style={{ width: px(132), height: px(104), padding: 8, borderRadius: 14, background: "#334155" }}>
            <span className="grid place-items-center w-full h-full" style={{ borderRadius: 8, background: "#EFF6FF" }}><span className="font-bold text-center" style={{ fontSize: 14, lineHeight: 1.3, color: "#1E3A8A", padding: "0 8px" }}>A shape with three sides.</span></span>
          </span>
        </span>
        <Line>It answers with words.</Line></>,
    ]} />
  );
}
function AiAroundUs() {
  const items: [string, string][] = [["📱", "A phone that finds all your dog photos."], ["🔊", "A speaker that answers when you ask."], ["📺", "A TV that picks a show for you."], ["🚗", "A car that sees the road."]];
  return (
    <div className="flex items-stretch justify-center">
      {items.map(([icon, text], k) => (
        <span key={k} className="flex flex-col items-center" style={{ gap: px(14), width: px(180), padding: `${px(6)} ${px(14)}`, borderLeft: k ? `1px solid ${HAIR}` : undefined }}>
          <span aria-hidden style={{ fontSize: 60, lineHeight: 1 }}>{icon}</span><Line>{text}</Line>
        </span>
      ))}
    </div>
  );
}

/* ── 4 · a picture AI's examples (was the live doodle-l1-cards:ink) ───── */
function ItsExamples() {
  const cards = preparedCards();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(28) }}>
      <div className="grid justify-center" style={{ gridTemplateColumns: "repeat(3, auto)", gap: `${px(22)} ${px(20)}` }}>
        {cards.map((c, k) => (
          <span key={c.card.id} className="flex flex-col items-center" style={{ gap: px(10) }}>
            <Drawing doodle={c.card.doodle} size={84} tilt={[-2, 1.5, -1, 2, -1.5, 1][k % 6]} label={`${SHAPE_NAME[c.card.classId] ?? c.card.classId} example`} />
            <SlideTag name={SHAPE_NAME[c.card.classId] ?? c.card.classId} />
          </span>
        ))}
      </div>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(16) }}><AiBox width={170} /><Caption>The picture AI</Caption></span>
    </div>
  );
}
function HandSigns({ what }: { what: "answer" | "name" }) {
  const rows: [SignKind, string, string][] = [["check", "Fits", `Thumbs up. The ${what} is right.`], ["cross", "Does not fit", `Thumbs down. The ${what} is wrong.`], ["wave", "Not sure", "Wobble your hand. I can't tell yet."]];
  return <Rows width={500} pic={0} rows={rows.map(([kind, label, meaning]) => [
    <Hand key="h" kind={kind} size={58} />, null,
    <span key="t" className="flex flex-col"><Line color={SIGN_COLOR[kind]} left size={18}>{label}</Line><Line left>{meaning}</Line></span>,
  ])} />;
}
const HandSignsAnswer = () => <HandSigns what="answer" />;
const HandSignsName = () => <HandSigns what="name" />;

/* ── 5 · AI can be wrong ───────────────────────────────────────────────── */
/** "Look closely" (was the live doodle-l1-says:<the upside-down trick>): its REAL answer for the real drawing */
function LookClosely({ revealed }: { revealed?: boolean; projectId?: string }) {
  const m = useMemo(() => liveMatch(UPSIDE_DOWN.ref!), []);
  if (!m) return <div role="note">The new drawing is missing.</div>;
  const wrong = m.classId !== m.input.classId;
  return (
    <div className="flex items-center justify-center" style={{ gap: px(24) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}><Drawing doodle={m.input.doodle} size={170} tilt={-2} label="a new drawing" /><Caption>A new drawing</Caption></span>
      <Into />
      <span className="flex flex-col items-center" style={{ gap: px(12) }}>
        <AiBox width={220} lit screen={<Said said={SHAPE_NAME[m.classId] ?? m.classId} size={20} />} />
        <span style={{ minHeight: 22 }}>{revealed && wrong ? <Line color={RED}>✗ Does not fit</Line> : null}</span>
      </span>
    </div>
  );
}
function SoundsSure() {
  const d = useDrawings();
  const side = (right: boolean) => (<>
    <span className="font-extrabold uppercase" style={{ fontSize: 14, letterSpacing: "0.06em", color: right ? GREEN : RED }}>{right ? "Right answer" : "Wrong answer"}</span>
    <span className="flex items-center" style={{ gap: px(12) }}>
      <Drawing doodle={right ? d.right : d.upsideDown} size={100} tilt={right ? -2 : 2} label={right ? "a triangle" : "an upside-down triangle"} />
      <Into /><AiBox width={146} lit screen={<Said said={right ? "Triangle" : "Circle"} />} />
    </span>
    <Line>No “maybe”.</Line>
  </>);
  return <Cols width={370} items={[side(true), side(false)]} />;
}
function WhyWrong() {
  const d = useDrawings();
  return <Rows rows={[
    [<Num key="n" n={1} />, <span key="p" className="grid" style={{ gridTemplateColumns: "repeat(3, auto)", gap: px(5) }}>{d.examples.map((e, k) => <Drawing key={k} doodle={e.doodle} size={30} label={`an example: ${e.name}`} />)}</span>, <Line key="t" left size={18}>It only has the examples people gave it.</Line>],
    [<Num key="n" n={2} />, <Drawing key="p" doodle={d.upsideDown} size={62} tilt={3} label="a drawing that looks different" />, <Line key="t" left size={18}>A new drawing can look different.</Line>],
    [<Num key="n" n={3} />, <AiBox key="p" width={76} />, <Line key="t" left size={18}>It does not think or know like you.</Line>],
  ]} />;
}

/* ── 6 · be the checker: the paper game ────────────────────────────────── */
function PlaySteps() {
  const d = useDrawings();
  const steps: [ReactNode, string][] = [
    [<Drawing key="a" doodle={d.circle} size={92} tilt={-2} label="a circle drawing" />, "Draw a circle or a triangle."],
    [<span key="b" className="flex flex-col items-center" style={{ gap: 4 }}><Into up /><Drawing doodle={d.triangle} size={84} tilt={2} label="a triangle drawing, held up" /></span>, "Hold it up."],
    [<span key="c" className="flex flex-col items-center" style={{ gap: px(10) }}><Drawing doodle={d.triangle} size={84} label="a triangle drawing" /><SlideTag name="Triangle" /></span>, "Your teacher gives it a name."],
    [<span key="e" className="flex items-end" style={{ gap: 6 }}><Hand kind="check" size={42} /><Hand kind="cross" size={42} /><Hand kind="wave" size={42} /></span>, "You check with your hands."],
  ];
  return <Cols width={186} items={steps.map(([pic, text], k) => <><Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(140) }}>{pic}</span><Line>{text}</Line></>)} />;
}
/** the practice round: the teacher names a triangle "Circle"; the class signs; then the reveal */
function ShowCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = useDrawings();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(30) }}>
      <span className="flex flex-col items-center" style={{ gap: px(12) }}>
        <Drawing doodle={d.triangle} size={120} tilt={-2} label="a triangle drawing" />
        <span className="flex items-center" style={{ gap: 8 }}><Caption>Your teacher says:</Caption><SlideTag name="Circle" /></span>
      </span>
      <Into />
      {revealed ? (
        <span className="flex items-center" style={{ gap: 14 }}><Hand kind="cross" size={56} /><span className="flex flex-col"><Line color={RED} left size={18}>Does not fit</Line><Line left>It is a triangle.</Line></span></span>
      ) : (
        <span className="flex flex-col items-center" style={{ gap: 10 }}><span className="flex" style={{ gap: 12 }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={46} />)}</span><Line size={18}>Which sign?</Line></span>
      )}
    </div>
  );
}
function SwitchJobs() {
  const rounds: [string, string[]][] = [["Round 1", ["You draw.", "Your teacher names it.", "You check."]], ["Round 2", ["Your teacher draws.", "You name it.", "Your teacher checks."]]];
  return (
    <Cols width={300} items={rounds.map(([head, rows]) => <>
      <Line color={INK} size={18}>{head}</Line>
      <span className="flex flex-col" style={{ gap: px(12) }}>{rows.map((r, k) => {
        const [who, rest] = r.startsWith("You ") ? ["You", r.slice(3)] : ["Your teacher", r.slice(12)];
        return <span key={r} className="flex items-center" style={{ gap: 10 }}><span aria-hidden style={{ fontSize: 22 }}>{["✏️", "🏷️", "✋"][k]}</span><Line left size={18}><span style={{ color: who === "You" ? "#E8731A" : PURPLE }}>{who}</span>{rest}</Line></span>;
      })}</span>
    </>)} />
  );
}

/* ── 8 · people are in charge ──────────────────────────────────────────── */
function InCharge() {
  const d = useDrawings();
  const cols: [ReactNode, string][] = [
    [<span key="a" className="flex flex-col items-center" style={{ gap: px(10) }}><Drawing doodle={d.circle} size={86} tilt={-2} label="a circle drawing" /><SlideTag name="Circle" /></span>, "Give examples"],
    [<span key="b" className="flex flex-col items-center" style={{ gap: 6 }}><AiBox width={116} lit screen={<Said said="Circle" size={14} />} /><span className="flex" style={{ gap: 4 }}><Hand kind="check" size={26} /><Hand kind="cross" size={26} /></span></span>, "Check answers"],
    [<span key="c" className="flex flex-col items-center" style={{ gap: 8 }}><Drawing doodle={d.triangle} size={86} tilt={2} label="a triangle drawing" />
      <span className="flex items-center" style={{ gap: 6 }}><span className="font-extrabold" style={{ fontSize: 14, color: MUTED, textDecoration: "line-through" }}>Circle</span><SlideTag name="Triangle" /></span></span>, "Decide"],
  ];
  return <Cols width={210} items={cols.map(([pic, label]) => <><span className="grid place-items-center" style={{ minHeight: px(130) }}>{pic}</span><Line size={18}>{label}</Line></>)} />;
}
function FindLabChat() {
  const tabs = ["LabChat", "LabBoard", "LabConcepts", "Studio"];
  return (
    <div className="flex flex-col items-start" style={{ gap: 4 }}>
      {/* the app's real tab row: white, a hairline under it, the open tab tinted */}
      <div className="flex" style={{ gap: 2, padding: "4px 6px", background: "#fff", borderRadius: 12, boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.08)" }}>
        {tabs.map((t, k) => <span key={t} className="font-bold" style={{ padding: "9px 16px", fontSize: 16, borderRadius: 9, color: k ? MUTED : "#6D28D9", background: k ? "transparent" : "#F3EEFF", boxShadow: k ? undefined : "0 0 0 2px #E8731A" }}>{k ? t : `💬 ${t}`}</span>)}
      </div>
      <span className="flex items-center" style={{ gap: 10, marginLeft: 40 }}><Into up /><img src="/tiny/doodle/m8l1/concy-wave.webp" alt="Concy" style={{ height: px(64), width: "auto" }} /><Line color="#C2410C">Concy is here!</Line></span>
    </div>
  );
}
function ConcyRules() {
  const rules: [string, string][] = [["🙋", "Ask Concy when you are stuck and no teacher is there."], ["🔍", "Concy can be wrong. Check, and ask a grown‑up."], ["🧑‍🏫", "If something feels wrong, tell a grown‑up."]];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(18) }}>
      <Cols width={220} items={rules.map(([icon, text]) => <><span aria-hidden style={{ fontSize: 34, lineHeight: 1 }}>{icon}</span><Line>{text}</Line></>)} />
      <span className="flex flex-col items-center" style={{ gap: 8, paddingTop: px(14), borderTop: `1px solid ${HAIR}`, width: px(720) }}>
        <Line>🔒 Never type private things:</Line>
        <span className="flex flex-wrap justify-center" style={{ gap: 6 }}>{["your full name", "where you live", "your phone number", "your school", "your password"].map((t) => <span key={t} className="font-bold" style={{ fontSize: 14, color: "#B91C1C", background: "#FEF2F2", borderRadius: 999, padding: "4px 12px" }}>{t}</span>)}</span>
      </span>
    </div>
  );
}

/* ── 10 · the big ideas ────────────────────────────────────────────────── */
export const B = ({ children }: { children: ReactNode }) => <strong style={{ fontWeight: 800, color: BLUE }}>{children}</strong>;
function BigIdeas() {
  const ideas: ReactNode[] = [<>AI <B>learned from examples</B> people gave it.</>, <>AI <B>can be wrong</B>, even Concy. Even when it sounds sure.</>, <><B>People are in charge.</B> I check, and I ask a grown&#8209;up.</>];
  return <Rows width={600} pic={0} rows={ideas.map((idea, k) => [<span key="s" aria-hidden style={{ fontSize: 26, lineHeight: 1 }}>⭐</span>, null, <span key="t" className="font-semibold" style={{ fontSize: 18, lineHeight: 1.35, color: INK }}>{idea}</span>])} />;
}

export const DOODLE_M8L1_BETTER_DIAGRAMS = {
  "m8l1-steps": Steps,
  "m8l1-dogs": Dogs,
  "m8l1-example": Example,
  "m8l1-ai-learns-q": AiLearnsQ,
  "m8l1-ai-learns": AiLearns,
  "m8l1-ai-jobs": AiJobs,
  "m8l1-ai-around-us": AiAroundUs,
  "m8l1-its-examples": ItsExamples,
  "m8l1-hand-signs": HandSignsAnswer,
  "m8l1-hand-signs-name": HandSignsName,
  "m8l1-look-closely": LookClosely,
  "m8l1-sounds-sure": SoundsSure,
  "m8l1-why-wrong": WhyWrong,
  "m8l1-play-steps": PlaySteps,
  "m8l1-show-check": ShowCheck,
  "m8l1-switch-jobs": SwitchJobs,
  "m8l1-in-charge": InCharge,
  "m8l1-find-labchat": FindLabChat,
  "m8l1-concy-rules": ConcyRules,
  "m8l1-big-ideas": BigIdeas,
};
