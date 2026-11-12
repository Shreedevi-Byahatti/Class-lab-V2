/**
 * MatchLinks: join each picture to its match. Adhyayan activity-linking (Figma "Match the following"), as a
 * TAP: tap a picture (it turns purple), then tap its match; the line is drawn and checked at once. Right =
 * a green line and both ends green, locked. Wrong = both shake red, the line flashes red and goes, try
 * again. Either side can be tapped first; tapping the selected one again lets it go.
 *
 * Adhyayan follows the mouse with the line and checks only on Submit (and only works with a mouse);
 * a child's tap is the whole gesture here, and the answer is known straight away.
 */
import { useLayoutEffect, useRef, useState } from "react";
import { useDragCore } from "@/components/concepts/dragCore";
import { ActivityFrame, type HintTone } from "@/components/concepts/ActivityFrame";
import { TemplateTile, type TileState } from "./parts";
import { labelOf, pictureOf, textOf } from "./content";
import { TILE_PX, sizeFor, type TemplateDone, type TemplateOption, type TileSize } from "./types";

export type MatchLinksProps = {
  task: string;
  instruction: string;
  /** how to answer, in the frame's chip (the quiz's "tap an answer"); defaults to this template's own */
  how?: string;
  /** the pictures (left) and what they match (right): text names, or pictures */
  left: TemplateOption[];
  right: TemplateOption[];
  /** left id -> right id */
  pairs: Record<string, string>;
  /** the strip's line for a wrong pair, by left id (else "Look again.") */
  wrongText?: Record<string, string>;
  /** the strip's line for a right pair that is not the last, and the instruction once done */
  rightText?: string;
  doneText?: string;
  doneInstruction?: string;
  size?: TileSize;
  /** the drag variant: a match (bottom row) can also be dragged onto its picture; tap, tap always works */
  drag?: boolean;
  /** text names on the bottom row drawn as the lesson's name tags (TemplateTile asTag) */
  namesAsTags?: boolean;
  onDone: TemplateDone;
};

type Line = { x1: number; y1: number; x2: number; y2: number };

export function MatchLinks({ task, instruction, how, left, right, pairs, wrongText, rightText, doneText, doneInstruction, size, drag = false, namesAsTags = false, onDone }: MatchLinksProps) {
  const [held, setHeld] = useState<{ side: "l" | "r"; id: string } | null>(null);
  const [linked, setLinked] = useState<Record<string, string>>({});     // left id -> right id, right ones only
  const [miss, setMiss] = useState<{ l: string; r: string } | null>(null); // the wrong pair, flashing
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const [lines, setLines] = useState<Record<string, Line>>({});
  const box = useRef<HTMLDivElement>(null);
  const slots = useRef<Record<string, HTMLElement | null>>({});
  // a drop is the same pair as tap, tap; a miss says where to drop it
  const dd = useDragCore({ slots, onDrop: (r, l) => { if (!linked[l] && !Object.values(linked).includes(r)) tryPair(l, r); }, onMiss: () => setHint({ tone: "hint", text: "Drop the name on its drawing." }) });
  const done = Object.keys(linked).length === left.length;
  const px = TILE_PX[size ?? sizeFor(left.length)];
  const rightIsText = right.every((o) => !o.contents.some((c) => c.type !== "text"));

  const tryPair = (l: string, r: string) => {
    setHeld(null);
    if (pairs[l] === r) {
      const next = { ...linked, [l]: r };
      setLinked(next);
      if (Object.keys(next).length === left.length) { setHint({ tone: "right", text: doneText ?? "All matched!" }); onDone(); }
      else setHint({ tone: "right", text: rightText ?? "Yes! Now the next one." });
      return;
    }
    setMiss({ l, r });
    setHint({ tone: "again", text: wrongText?.[l] ?? "Look again." });
    window.setTimeout(() => setMiss(null), 600);
  };
  const tap = (side: "l" | "r", id: string) => {
    if (done || miss) return;
    if (side === "l" ? linked[id] : Object.values(linked).includes(id)) return;
    if (!held || held.side === side) { setHeld(held?.id === id ? null : { side, id }); setHint(null); return; }
    if (side === "r") tryPair(held.id, id); else tryPair(id, held.id);
  };

  // the lines: from the bottom of a picture (top row) to the top of its match (bottom row), measured in
  // the board. Rows, not columns: three stacked tiles do not fit a short laptop panel (478px)
  useLayoutEffect(() => {
    // LAYOUT positions (offsetLeft/Top inside the board, the tiles' offsetParent), never screen rects: a
    // tile's pop or shake and any scale on the page (the preview's fit, a zoomed panel) move the rect, not
    // the layout, and the line ended off its tile (2026-11-12)
    const measure = () => {
      const root = box.current; if (!root) return;
      const at = (sel: string) => {
        const el = root.querySelector<HTMLElement>(sel);
        if (!el) return null;
        let x = 0, y = 0;
        for (let n: HTMLElement | null = el; n && n !== root; n = n.offsetParent as HTMLElement | null) { x += n.offsetLeft; y += n.offsetTop; }
        return { cx: x + el.offsetWidth / 2, top: y, bottom: y + el.offsetHeight };
      };
      const next: Record<string, Line> = {};
      const draw = (l: string, r: string, key: string) => {
        const a = at(`[data-match-left="${l}"]`), b = at(`[data-match-right="${r}"]`);
        if (a && b) next[key] = { x1: a.cx, y1: a.bottom, x2: b.cx, y2: b.top };
      };
      for (const [l, r] of Object.entries(linked)) draw(l, r, l);
      if (miss) draw(miss.l, miss.r, "miss");
      setLines(next);
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) { ro.observe(box.current); box.current.querySelectorAll("[data-match-left], [data-match-right]").forEach((el) => ro.observe(el)); }
    return () => ro.disconnect();
  }, [linked, miss]);

  const stateOf = (side: "l" | "r", id: string): TileState => {
    const isLinked = side === "l" ? !!linked[id] : Object.values(linked).includes(id);
    if (isLinked) return "right";
    if (miss && (side === "l" ? miss.l === id : miss.r === id)) return "wrong";
    if (drag && side === "l" && dd.over === id) return "selected";
    if (held && held.side === side && held.id === id) return "selected";
    return "idle";
  };
  const tile = (side: "l" | "r", o: TemplateOption, text: boolean) => (
    <div key={o.id} {...(side === "l" ? { "data-match-left": o.id } : { "data-match-right": o.id })}
      ref={side === "l" ? (el) => { slots.current[o.id] = el; } : undefined}
      // the drag variant: a match not yet joined lifts after 6px of movement (a tap stays a tap)
      onPointerDown={drag && side === "r" && !done && !Object.values(linked).includes(o.id) ? (e) => dd.start(e, o.id) : undefined}
      style={drag && side === "r" ? { touchAction: "none", opacity: dd.lifted === o.id ? 0.35 : 1 } : undefined}>
      <TemplateTile testId={`tpl-${side === "l" ? "left" : "right"}-${o.id}`} state={stateOf(side, o.id)} label={labelOf(o.contents)} disabled={done}
        onClick={() => tap(side, o.id)} picture={text ? undefined : pictureOf(o.contents, px)} name={textOf(o.contents) || undefined}
        width={text ? Math.max(120, px + 40) : px + 40} asTag={namesAsTags && text && side === "r"} />
    </div>
  );
  return (
    // the part pill counts the pairs ("1 of 2"), like every board with parts
    <ActivityFrame task={task} step={Math.min(Object.keys(linked).length + 1, left.length)} of={left.length} hint={hint} instruction={done && doneInstruction ? doneInstruction : instruction}
      how={done ? undefined : how ?? (drag ? (rightIsText ? "drag each name onto its picture" : "drag each one onto its match") : (rightIsText ? "tap a picture, then its name" : "tap one, then its match"))}>
      <div ref={box} data-template="match" className="relative flex flex-col items-center justify-center" style={{ gap: 72 }}>
        <svg aria-hidden className="absolute inset-0 pointer-events-none" width="100%" height="100%" style={{ overflow: "visible" }}>
          {Object.entries(lines).map(([k, ln]) => (
            <line key={k} x1={ln.x1} y1={ln.y1} x2={ln.x2} y2={ln.y2} strokeWidth={4} strokeLinecap="round"
              stroke={k === "miss" ? "var(--play-wrong)" : "var(--play-right)"} strokeDasharray={k === "miss" ? "8 8" : undefined} />
          ))}
        </svg>
        <div className="flex justify-center" style={{ gap: 24 }}>{left.map((o) => tile("l", o, false))}</div>
        <div className="flex justify-center" style={{ gap: 24 }}>{right.map((o) => tile("r", o, rightIsText))}</div>
      </div>
      {drag ? dd.ghost((id) => { const o = right.find((x) => x.id === id); return o ? <TemplateTile state="selected" label={labelOf(o.contents)} name={textOf(o.contents) || undefined} picture={rightIsText ? undefined : pictureOf(o.contents, px)} width={rightIsText ? Math.max(120, px + 40) : px + 40} /> : null; }) : null}
    </ActivityFrame>
  );
}
