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
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { px, useSlideRoom } from "./stage";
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
export const SlideTag = ({ name, wrong, flat }: { name: string; wrong?: boolean; flat?: boolean }) => (
  // `flat` on a board: no edge at all (on a board an edge means "tap me"; a name to read is bare fill)
  <span className="inline-flex rounded-full font-extrabold whitespace-nowrap" style={{ padding: "2px 10px", fontSize: 13, lineHeight: 1.35, color: "#713f12", background: "#fde68a", border: `1.5px solid ${flat ? "transparent" : wrong ? "#DC2626" : "#eab308"}`, boxShadow: wrong && !flat ? "0 0 0 1.5px #DC2626" : undefined }}>{name}</span>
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
/** the same quiet arrow, pointing down: for a picture read top to bottom */
export const Down = () => <svg aria-hidden width="20" height="30" viewBox="0 0 20 30" className="shrink-0"><path d="M10 2 V26 M4 20 L10 27 L16 20" stroke="#E8731A" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>;
export const Said =({ said, size = 16 }: { said: string; size?: number }) => (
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

/** a paper game's rules, as a game's rules card: numbered moves in two rows of two, read 1 2 / 3 4 (one row of four
 *  was a thin strip in an empty slide). Lessons 1-5, standard sizes. */
export function RulesCard({ steps, picH = 110 }: { steps: [ReactNode, ReactNode][]; picH?: number }) {
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(240)})`, columnGap: px(30), rowGap: px(18) }}>
      {steps.map(([pic, text], k) => (
        <span key={k} className="flex flex-col items-center" style={{ gap: px(8) }}>
          <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(picH) }}>{pic}</span><Line>{text}</Line>
        </span>
      ))}
    </div>
  );
}
/** one big idea: its key words (the headline the class says back), the rest under it, and a small real picture
 *  from the lesson that shows it (drawn for a 180 x 170 place at k 1) */
export type Idea = { head: string; rest: string; picture?: ReactNode };
/** a lesson's big ideas (the "You did it!" recap), Lessons 1-10: one paper card per idea in one even row, numbered
 *  so the teacher can say "idea two", each with its picture over its words. On a stack slide the cards take the WHOLE
 *  picture box they are given (useSlideRoom): title on top, the cards right under it, down to the band (a list of
 *  words centred in a tall box left a band of empty slide, Lesson 1 2026-11-18). No tap border; numbers, never
 *  stars (no reward system). Four ideas on a tall panel (a laptop) are two rows of two, each picture beside its
 *  words: four in a row there were narrow strips over empty slide. */
export function IdeaCards({ ideas }: { ideas: Idea[] }) {
  const room = useSlideRoom();
  const twoRows = !!room && ideas.length === 4 && room.w / room.h < 1.75;
  // on a slide: the picture part fills what the words leave (a card at most 2.25 times as tall as it is wide), and the
  // picture grows into it through its own k; the words stay on the type scale
  const zone = useRef<HTMLDivElement>(null);
  const words = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState<{ zh: number; zk: number } | null>(null);
  useLayoutEffect(() => {
    const z = zone.current, w = words.current;
    if (!room || !z || !w) { setFit(null); return; }
    const measure = () => {
      const zh = twoRows ? z.clientHeight : Math.max(176, Math.round(Math.min(room.h, z.clientWidth * 2.25) - w.offsetHeight));
      const k = Math.min((z.clientWidth - 20) / 180, (zh - 44) / 170);
      const zk = Math.round(Math.min(2.2, Math.max(0.8, k)) * 100) / 100;
      setFit((f) => (f && f.zh === zh && f.zk === zk ? f : { zh, zk }));
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(z);
    ro.observe(w);
    return () => ro.disconnect();
  }, [room, twoRows]);
  const gap = px(ideas.length > 3 ? 14 : 20);
  const card = { background: "#FFFFFF", borderRadius: 16, boxShadow: `0 0 0 1px ${HAIR}, 0 1px 2px rgba(56,50,79,0.06), 0 8px 20px rgba(56,50,79,0.08)` };
  const picture = (idea: Idea, k: number, style: CSSProperties) => (
    <div ref={k ? undefined : zone} className="relative grid place-items-center overflow-hidden" style={{ padding: "34px 10px 10px", background: "#F7F3FF", ...style }}>
      <span className="absolute" style={{ top: 10, left: 10 }}><Num n={k + 1} /></span>
      <span className="grid place-items-center" style={fit ? { ["--k" as string]: fit.zk } : undefined}>{idea.picture ?? null}</span>
    </div>
  );
  const text = (idea: Idea, k: number, left?: boolean) => (
    <div ref={k ? undefined : words} className="flex flex-col" style={{ gap: 4, padding: left ? "14px 18px" : "12px 14px 16px", justifyContent: left ? "center" : undefined, textAlign: left ? "left" : "center", textWrap: "balance" }}>
      <span className="idea-head font-extrabold" style={{ lineHeight: 1.3, color: BLUE }}>{idea.head}</span>
      <span className="idea-rest font-semibold" style={{ lineHeight: 1.35, color: INK }}>{idea.rest}</span>
    </div>
  );
  if (twoRows && room) {
    return (
      <div className="grid" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gridTemplateRows: "repeat(2, minmax(0, 1fr))", gap, width: room.w, height: room.h }}>
        {ideas.map((idea, k) => (
          <div key={k} className="grid overflow-hidden" style={{ gridTemplateColumns: "46% minmax(0, 1fr)", ...card }}>
            {picture(idea, k, {})}{text(idea, k, true)}
          </div>
        ))}
      </div>
    );
  }
  const grid = (
    // one grid, two rows shared by every card (subgrid): the pictures on one band, every headline on one line
    <div className="grid" style={{ gridTemplateColumns: `repeat(${ideas.length}, minmax(0, 1fr))`, gridTemplateRows: fit ? `${fit.zh}px auto` : room ? "minmax(0, 1fr) auto" : "auto auto", columnGap: gap,
      width: room ? room.w : px(ideas.length > 3 ? 760 : 700), height: room && !fit ? room.h : undefined }}>
      {ideas.map((idea, k) => (
        <div key={k} className="grid overflow-hidden" style={{ gridRow: "span 2", gridTemplateRows: "subgrid", rowGap: 0, ...card }}>
          {picture(idea, k, { minHeight: room ? 0 : px(150) })}{text(idea, k)}
        </div>
      ))}
    </div>
  );
  // title on top, the cards right under it: any spare height (a very tall panel) is left under the row
  return room ? <div className="flex flex-col" style={{ width: room.w, height: room.h }}>{grid}</div> : grid;
}
/** @deprecated the old words-only list: now the same cards, without pictures. Use IdeaCards. */
export const HeadlineIdeas = ({ ideas }: { ideas: [string, string][]; width?: number }) => <IdeaCards ideas={ideas.map(([head, rest]) => ({ head, rest }))} />;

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
/** what goes in, down to what comes out: each AI read top to bottom, so the pair is tall enough to fill its slide */
function AiJobs() {
  const d = useDrawings();
  return (
    <Cols width={300} items={[
      <><Line color={BLUE} size={18}>Picture AI</Line>
        <Drawing doodle={d.circle} size={84} tilt={-2} label="a circle drawing" />
        <Down />
        <span className="grid place-items-center" style={{ minHeight: px(112) }}><AiBox width={140} lit screen={<Said said="Circle" />} /></span>
        <Line>It names pictures.</Line></>,
      <><Line color={BLUE} size={18}>Talking AI</Line>
        <span className="grid place-items-center" style={{ minHeight: px(84) }}>
          <span className="font-semibold" style={{ fontSize: 16, lineHeight: 1.3, color: INK, background: "#fff", borderRadius: "16px 16px 4px 16px", padding: "8px 12px", boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 4px 10px rgba(56,50,79,0.08)" }}>What is a triangle?</span>
        </span>
        <Down />
        {/* the talking AI: a tablet whose screen answers in words; the same slot height as the picture AI, so the
            two captions sit on one line */}
        <span className="grid place-items-center" style={{ minHeight: px(112) }}>
          <span className="grid place-items-center shrink-0" style={{ width: px(140), height: px(104), padding: 8, borderRadius: 14, background: "#334155" }}>
            <span className="grid place-items-center w-full h-full" style={{ borderRadius: 9, background: "#EFF6FF" }}><span className="font-bold text-center" style={{ fontSize: 14, lineHeight: 1.3, color: "#1E3A8A", padding: "0 8px" }}>A shape with three sides.</span></span>
          </span>
        </span>
        <Line>It answers with words.</Line></>,
    ]} />
  );
}
/** four everyday things in two rows, a big picture beside its words (one row of four was a thin strip) */
function AiAroundUs() {
  const items: [string, string][] = [["📱", "A phone that finds all your dog photos."], ["🔊", "A speaker that answers when you ask."], ["📺", "A TV that picks a show for you."], ["🚗", "A car that sees the road."]];
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(250)})`, columnGap: px(32), rowGap: px(22) }}>
      {items.map(([icon, text], k) => (
        <span key={k} className="flex items-center" style={{ gap: px(16) }}>
          <span aria-hidden style={{ fontSize: 48, lineHeight: 1 }}>{icon}</span><Line left>{text}</Line>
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
  // each answer read top to bottom (drawing, then what it said): two tall columns fill the slide a wide pair could not
  const side = (right: boolean) => (<>
    <span className="font-extrabold uppercase" style={{ fontSize: 14, letterSpacing: "0.06em", color: right ? GREEN : RED }}>{right ? "Right answer" : "Wrong answer"}</span>
    <Drawing doodle={right ? d.right : d.upsideDown} size={90} tilt={right ? -2 : 2} label={right ? "a triangle" : "an upside-down triangle"} />
    <Down />
    <AiBox width={140} lit screen={<Said said={right ? "Triangle" : "Circle"} />} />
    <Line>No “maybe”.</Line>
  </>);
  return <Cols width={300} items={[side(true), side(false)]} />;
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
  // two rows of two, read 1 2 / 3 4 like a game's rules card (one row of four was a thin strip)
  return (
    <div className="grid" style={{ gridTemplateColumns: `repeat(2, ${px(240)})`, columnGap: px(30), rowGap: px(18) }}>
      {steps.map(([pic, text], k) => (
        <span key={k} className="flex flex-col items-center" style={{ gap: px(8) }}>
          <Num n={k + 1} /><span className="grid place-items-center" style={{ height: px(110) }}>{pic}</span><Line>{text}</Line>
        </span>
      ))}
    </div>
  );
}
/** what the teacher says, as a speech bubble pointing down at the paper (read, never tapped: no tile edge) */
function SaysBubble({ word }: { word: string }) {
  return (
    <span className="relative inline-flex flex-col items-center">
      <span className="font-extrabold" style={{ padding: "8px 18px 10px", fontSize: 18, lineHeight: 1, color: INK, background: "#FFF7ED", borderRadius: 18, boxShadow: "inset 0 0 0 2px #FDBA74" }}>“{word}!”</span>
      <svg width="26" height="14" viewBox="0 0 26 14" aria-hidden style={{ marginTop: -2 }}><path d="M1 0 L13 13 L25 0" fill="#FFF7ED" stroke="#FDBA74" strokeWidth="2" strokeLinejoin="round" /><path d="M2 0 L24 0" stroke="#FFF7ED" strokeWidth="3" /></svg>
    </span>
  );
}
/** the practice round: the teacher names a paper triangle "Circle"; the class signs; then the reveal */
function ShowCheck({ revealed }: { revealed?: boolean; projectId?: string }) {
  const d = useDrawings();
  return (
    <div className="flex items-center justify-center" style={{ gap: px(32) }}>
      <span className="flex flex-col items-center" style={{ gap: px(6) }}>
        <Caption>Your teacher says</Caption>
        <SaysBubble word="Circle" />
        <Drawing doodle={d.triangle} size={124} tilt={-3} label="a paper triangle, held up" />
      </span>
      <Into />
      {revealed ? (
        <span className="flex flex-col items-center" style={{ gap: px(10) }}>
          <Hand kind="cross" size={60} />
          <Line color={RED} size={18}>Does not fit</Line>
          <Line>It is a triangle.</Line>
        </span>
      ) : (
        <span className="flex flex-col items-center" style={{ gap: px(14) }}>
          <span className="flex" style={{ gap: px(16) }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={48} />)}</span>
          <Line size={18}>Which sign?</Line>
        </span>
      )}
    </div>
  );
}
/** two rounds with the jobs swapped: "You" keeps orange and "Your teacher" purple, so a child sees their colour
 *  move from drawing to naming; one swap arrow between the rounds says "switch" */
function SwitchJobs() {
  const rounds: [string, string[]][] = [["Round 1", ["You draw.", "Your teacher names it.", "You check."]], ["Round 2", ["Your teacher draws.", "You name it.", "Your teacher checks."]]];
  const round = ([head, rows]: [string, string[]]) => (
    <span className="flex flex-col" style={{ gap: px(14) }}>
      <span className="font-extrabold" style={{ fontSize: 18, color: INK }}>{head}</span>
      {rows.map((r, k) => {
        const [who, rest] = r.startsWith("You ") ? ["You", r.slice(3)] : ["Your teacher", r.slice(12)];
        return (
          <span key={r} className="flex items-center" style={{ gap: 12 }}>
            <span aria-hidden style={{ fontSize: 22, lineHeight: 1 }}>{["✏️", "🏷️", "✋"][k]}</span>
            <span className="font-bold whitespace-nowrap" style={{ fontSize: 16, color: INK }}><span style={{ color: who === "You" ? "#E8731A" : PURPLE }}>{who}</span>{rest}</span>
          </span>
        );
      })}
    </span>
  );
  return (
    <div className="flex items-center justify-center" style={{ gap: px(40) }}>
      {round(rounds[0])}
      <span className="flex flex-col items-center" style={{ gap: 4 }}>
        <span aria-hidden className="font-extrabold" style={{ fontSize: 34, lineHeight: 1, color: "#E8731A" }}>⇄</span>
        <Caption>switch</Caption>
      </span>
      {round(rounds[1])}
    </div>
  );
}

/* ── 8 · people are in charge ──────────────────────────────────────────── */
function InCharge() {
  const d = useDrawings();
  const cols: [ReactNode, string][] = [
    [<span key="a" className="flex flex-col items-center" style={{ gap: px(10) }}><Drawing doodle={d.circle} size={92} tilt={-2} label="a circle drawing" /><SlideTag name="Circle" /></span>, "Give examples"],
    [<span key="b" className="flex flex-col items-center" style={{ gap: 8 }}><AiBox width={124} lit screen={<Said said="Circle" size={14} />} /><span className="flex" style={{ gap: 4 }}><Hand kind="check" size={26} /><Hand kind="cross" size={26} /></span></span>, "Check answers"],
    [<span key="c" className="flex flex-col items-center" style={{ gap: 10 }}><Drawing doodle={d.triangle} size={92} tilt={2} label="a triangle drawing" />
      <span className="flex items-center" style={{ gap: 6 }}><span className="font-extrabold" style={{ fontSize: 14, color: MUTED, textDecoration: "line-through" }}>Circle</span><SlideTag name="Triangle" /></span></span>, "Decide"],
  ];
  // the three jobs as big verbs under bigger pictures: it is the step's headline, read from across the room
  return <Cols width={210} items={cols.map(([pic, label]) => <><span className="grid place-items-center" style={{ minHeight: px(140) }}>{pic}</span><Line size={18}>{label}</Line></>)} />;
}
/** the app's real tab row, big enough to find from across the room, and Concy under LabChat pointing up at it */
function FindLabChat() {
  const tabs = ["LabChat", "LabBoard", "LabConcepts", "Lab"];
  return (
    <div className="flex flex-col items-start" style={{ gap: px(8) }}>
      <div className="flex" style={{ gap: 4, padding: "6px 8px", background: "#fff", borderRadius: 14, boxShadow: "0 1px 2px rgba(56,50,79,0.10), 0 6px 14px rgba(56,50,79,0.08)" }}>
        {tabs.map((t, k) => <span key={t} className="font-bold whitespace-nowrap" style={{ padding: "9px 16px", fontSize: 16, borderRadius: 9, color: k ? MUTED : "#6D28D9", background: k ? "transparent" : "#F3EEFF", boxShadow: k ? undefined : "0 0 0 2px #E8731A" }}>{k ? t : `💬 ${t}`}</span>)}
      </div>
      <span className="flex items-center" style={{ gap: px(12), marginLeft: px(30) }}>
        <span className="flex flex-col items-center" style={{ gap: 2 }}>
          <Into up />
          <img src="/tiny/doodle/m8l1/concy-wave.webp" alt="Concy" draggable={false} style={{ height: px(84), width: "auto" }} />
        </span>
        <Line color="#C2410C" size={18}>Concy is here!</Line>
      </span>
    </div>
  );
}
/** a poster Concy presents (Suneet 2026-11-15: "rules for concy can be beautified"): Concy herself beside three
 *  numbered rules, and the private things as one red "never" line. Read, never tapped: no pills, no boxes. */
function ConcyRules() {
  // two lines each: when, then what to do (the action never breaks across lines)
  const rules: [string, string, string][] = [
    ["🙋", "Stuck, and no teacher is there?", "Ask Concy."],
    ["🔍", "Concy can be wrong.", "Check, and ask a grown‑up."],
    ["🧑‍🏫", "Something feels wrong?", "Tell a grown‑up."],
  ];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(20) }}>
      <div className="flex items-center" style={{ gap: px(28) }}>
        <img src="/tiny/doodle/m8l1/concy-wave.webp" alt="Concy waving" draggable={false} style={{ height: px(130), width: "auto" }} />
        <div className="flex flex-col" style={{ width: px(480) }}>
          {rules.map(([icon, when, act], k) => (
            <div key={k} className="flex items-center" style={{ gap: px(14), padding: `${px(12)} 0`, borderTop: k ? `1px solid ${HAIR}` : undefined }}>
              <Num n={k + 1} />
              <span aria-hidden style={{ fontSize: 30, lineHeight: 1 }}>{icon}</span>
              <span className="flex flex-col" style={{ fontSize: 16, lineHeight: 1.35, textAlign: "left" }}>
                <span className="font-semibold" style={{ color: INK }}>{when}</span>
                <span className="font-extrabold whitespace-nowrap" style={{ color: BLUE }}>{act}</span>
              </span>
            </div>
          ))}
        </div>
      </div>
      {/* the fourth rule, the one that keeps a child safe: one red line, each private thing crossed */}
      <div className="flex flex-col items-center" style={{ gap: px(8), paddingTop: px(14), borderTop: `2px solid #FECACA`, width: px(640) }}>
        <Line color="#B91C1C" size={18}>🔒 4. Never type private things</Line>
        {/* three, then two: never one word alone on its line */}
        <span className="flex flex-wrap justify-center" style={{ columnGap: px(18), rowGap: 4, maxWidth: px(470) }}>
          {["your full name", "where you live", "your phone number", "your school", "your password"].map((t) => (
            <span key={t} className="font-bold whitespace-nowrap" style={{ fontSize: 14, color: "#991B1B" }}><span aria-hidden style={{ color: RED, marginRight: 4 }}>✗</span>{t}</span>
          ))}
        </span>
      </div>
    </div>
  );
}

/* ── 10 · the big ideas ────────────────────────────────────────────────── */
export const B = ({ children }: { children: ReactNode }) => <strong style={{ fontWeight: 800, color: BLUE }}>{children}</strong>;
/** three ideas the class says back, each over a picture from today: the dogs it learned from, the turned triangle
 *  it got wrong, the hand signs we check with */
function BigIdeas() {
  const d = useDrawings();
  return <IdeaCards ideas={[
    { head: "AI learned from examples", rest: "People gave it pictures with their right names.",
      picture: <span className="flex items-start" style={{ gap: px(10) }}>{[0, 2].map((k) => <span key={k} className="flex flex-col items-center" style={{ gap: px(10) }}><DogPhoto k={k} size={66} /><SlideTag name="dog" /></span>)}</span> },
    { head: "AI can be wrong", rest: "Even Concy. Even when it sounds sure.",
      picture: <span className="flex items-center" style={{ gap: px(8) }}><Drawing doodle={d.upsideDown} size={62} tilt={2} label="an upside-down triangle" />
        <AiBox width={86} lit screen={<span className="flex flex-col items-center"><span className="font-bold" style={{ fontSize: 12, color: MUTED }}>It says</span><strong style={{ fontSize: 14, color: RED }}>Circle</strong></span>} /></span> },
    { head: "People are in charge", rest: "I check, and I ask a grown‑up.",
      picture: <span className="flex items-end" style={{ gap: px(8) }}>{(["check", "cross", "wave"] as SignKind[]).map((k) => <Hand key={k} kind={k} size={42} />)}</span> },
  ]} />;
}

/* ── 5 · the promise the step ends on (was a third teaching of the hand signs) ── */
function ICheck() {
  const signs: [SignKind, string][] = [["check", "Fits"], ["cross", "Does not fit"], ["wave", "Not sure"]];
  return (
    <div className="flex flex-col items-center" style={{ gap: px(14) }}>
      <span className="font-extrabold" style={{ fontSize: 20, lineHeight: 1.3, color: INK }}>AI can be wrong.</span>
      <span className="font-extrabold" style={{ fontSize: 24, lineHeight: 1.3, color: BLUE }}>I check.</span>
      <span className="flex items-end" style={{ gap: px(30), marginTop: px(10) }}>
        {signs.map(([kind, word]) => (
          <span key={kind} className="flex flex-col items-center" style={{ gap: 2 }}>
            <Hand kind={kind} size={44} />
            <span className="font-extrabold" style={{ fontSize: 14, color: SIGN_COLOR[kind] }}>{word}</span>
          </span>
        ))}
      </span>
    </div>
  );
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
  "m8l1-i-check": ICheck,
};
