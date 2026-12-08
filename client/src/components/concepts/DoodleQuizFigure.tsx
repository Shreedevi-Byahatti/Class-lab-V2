/**
 * Teach the Machine checkpoint pictures (Suneet 2026-11-14: "fix the quiz, decide the best for kids"): a 6-year-old
 * who can't read the question still SEES what it is about. Built from the boards' own pieces, never art: drawings
 * in the lessons' kid hand, yellow name stickers, the TV, a before/after pair. A picture shows what a question is
 * about, never its answer.
 *
 *   DoodleQuizFigure  the `figure` above a question (schema kind "doodle")
 *   DoodlePicView     one drawing (or a lone name sticker): a figure's item, or a picture answer (option `doodle`)
 */
import { DOODLE_SHAPES } from "@/lib/trainer/packs";
import { vary, type Doodle } from "@/lib/trainer/raster";
import { packCardRef } from "@/lib/doodle/liveMatch";
import { NameTag } from "./ActivityFrame";
import { AiBox } from "./DoodleM8L2Diagrams";
import { Ink } from "./PlayBoard";

export type DoodlePic = {
  shape?: "circle" | "triangle" | "star";
  look?: "plain" | "turned" | "side" | "tall" | "big";
  /** drawn neater (no wobble), keeping its look: "the same drawing again, but neater" */
  neat?: boolean;
  seed?: number;
  name?: string;
  label?: string;
  /** a lesson's own pack drawing, "<pack>/<cardId>" (drawn as it is, instead of `shape` + `look`) */
  ref?: string;
};
export type DoodleFigure = { kind: "doodle"; items: DoodlePic[]; title?: string; says?: string; before?: string; after?: string };

const STAR: Doodle = (() => {
  const pts: [number, number][] = [];
  for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * Math.PI * 2, r = i % 2 ? 0.16 : 0.38; pts.push([0.5 + r * Math.cos(a), 0.52 + r * Math.sin(a)]); }
  return [pts];
})();
const BASE = { circle: DOODLE_SHAPES.CIRCLE, triangle: DOODLE_SHAPES.TRIANGLE, star: STAR };
const map = (d: Doodle, f: (x: number, y: number) => [number, number]): Doodle => d.map((s) => s.map(([x, y]) => f(x, y)));

/** The drawing, in the lessons' kid hand (a little wobble, barely turned, so "turned" stays clearly turned). */
function doodleOf(p: DoodlePic): Doodle {
  const own = p.ref ? packCardRef(p.ref)?.doodle : undefined;
  if (own) return own;
  const hand = vary(BASE[p.shape ?? "circle"], p.seed ?? 7, p.neat ? { rot: 0, scale: [0.95, 0.95], jitter: 0, shift: 0 } : { rot: 0.06, scale: [0.9, 0.95], jitter: 0.025, shift: 0.02 });
  if (p.look === "turned") return map(hand, (x, y) => [1 - x, 1 - y]);
  if (p.look === "side") return map(hand, (x, y) => [y, 1 - x]);
  if (p.look === "tall") return map(hand, (x, y) => [0.5 + (x - 0.5) * 0.38, y]);
  return hand;
}

/** `labelRow`: keep the label's line even when this one has none, so a row of drawings lines up along its foot. */
export function DoodlePicView({ pic, size = 64, labelRow, nameRow }: { pic: DoodlePic; size?: number; labelRow?: boolean; nameRow?: boolean }) {
  const px = pic.look === "big" ? Math.round(size * 1.4) : size;
  return (
    <span data-quiz-doodle="" className="inline-flex flex-col items-center" style={{ gap: 6 }}>
      {pic.ref && !pic.shape ? <Ink doodle={doodleOf(pic)} size={px} label="the lesson's drawing" /> : null}
      {pic.shape ? <Ink doodle={doodleOf(pic)} size={px} label={`a ${pic.look && pic.look !== "plain" ? `${pic.look} ` : ""}${pic.shape} drawing`} /> : null}
      {pic.name ? <NameTag name={pic.name} /> : nameRow ? <span aria-hidden style={{ visibility: "hidden" }}><NameTag name="Circle" /></span> : null}
      {pic.label || labelRow ? <span className="font-bold" style={{ fontSize: 12, lineHeight: "16px", minHeight: 16, letterSpacing: "0.04em", textTransform: "uppercase", color: "var(--play-muted, #64748b)" }}>{pic.label ?? ""}</span> : null}
    </span>
  );
}

const head = (t: string) => <span className="font-bold uppercase" style={{ fontSize: 11, letterSpacing: "0.06em", color: "var(--play-muted, #64748b)" }}>{t}</span>;
const word = (t: string) => <span className="font-extrabold" style={{ fontSize: 16, color: "var(--play-ink, #1e1b4b)" }}>{t}</span>;

export function DoodleQuizFigure({ figure }: { figure: DoodleFigure }) {
  const many = figure.items.length > 3;
  const labelRow = figure.items.some((p) => p.label);
  const nameRow = figure.items.some((p) => p.name);
  return (
    <div data-figure="doodle" className="flex flex-col items-center" style={{ gap: 6 }}>
      {figure.title ? head(figure.title) : null}
      <div className="flex items-end justify-center" style={{ gap: many ? 14 : 26 }}>
        {figure.items.map((p, k) => <DoodlePicView key={k} pic={p} size={many ? 46 : 60} labelRow={labelRow} nameRow={nameRow} />)}
        {figure.says ? (
          <>
            <span aria-hidden className="font-extrabold self-center" style={{ fontSize: 24, color: "#f97316" }}>→</span>
            <AiBox width={118} lit screen={<span className="flex flex-col items-center leading-tight"><span className="font-bold" style={{ fontSize: 10, color: "#64748b" }}>It says</span><span className="font-extrabold" style={{ fontSize: 17, color: "#1e1b4b" }}>{figure.says}</span></span>} />
          </>
        ) : null}
        {figure.before && figure.after ? (
          // one drawing's answer before and after Teach; no marks: whether it is right is what a question asks
          <div className="grid justify-items-center self-center" style={{ gridTemplateColumns: "auto auto", columnGap: 22, rowGap: 2 }}>
            {head("Before Teach")}{head("After Teach")}{word(figure.before)}{word(figure.after)}
          </div>
        ) : null}
      </div>
    </div>
  );
}
