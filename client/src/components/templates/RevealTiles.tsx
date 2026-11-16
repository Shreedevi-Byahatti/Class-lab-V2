/**
 * RevealTiles: tap each picture to find out its secret (its name, or what the picture AI says). Adhyayan's
 * "Hovering on Image" (Figma) and card-flip, as a TAP: hover does nothing on a touch screen. Hidden tiles
 * show the picture with a "?" in the name line; a tap reveals it (a short flip). Done when `need` are open
 * (default: all). Nothing to get wrong: this template shows, it does not test.
 */
import { useState } from "react";
import { ActivityFrame, type HintTone } from "@/components/concepts/ActivityFrame";
import { TemplateTile } from "./parts";
import { labelOf, pictureOf } from "./content";
import { TILE_PX, columnsFor, sizeFor, type TemplateDone, type TemplateContent, type TileSize } from "./types";

export type RevealItem = { id: string; front: TemplateContent[]; back: string; mark?: "right" | "wrong" };
export type RevealTilesProps = {
  task: string;
  instruction: string;
  /** how to answer, in the frame's chip (the quiz's "tap an answer"); defaults to this template's own */
  how?: string;
  items: RevealItem[];
  need?: number;
  /** the strip's line once enough are open */
  doneText: string;
  columns?: number;
  size?: TileSize;
  step?: number;
  of?: number;
  onDone: TemplateDone;
};

export function RevealTiles({ task, instruction, how, items, need, doneText, columns, size, step = 1, of = 1, onDone }: RevealTilesProps) {
  const [open, setOpen] = useState<string[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const target = need ?? items.length;
  const done = open.length >= target;
  const px = TILE_PX[size ?? sizeFor(items.length)];
  const cols = columns ?? columnsFor(items.length);
  const tap = (id: string) => {
    if (done || open.includes(id)) return;
    const next = [...open, id];
    setOpen(next);
    if (next.length >= target) { setHint({ tone: "right", text: doneText }); onDone(); }
    else setHint(null);
  };
  return (
    <ActivityFrame task={task} step={step} of={of} hint={hint} instruction={instruction} how={done ? undefined : how ?? "tap each one"}>
      <div data-template="reveal" className="grid justify-center" style={{ gridTemplateColumns: `repeat(${cols}, auto)`, gap: 16 }}>
        {items.map((it) => {
          const shown = open.includes(it.id);
          return (
            <TemplateTile key={it.id} testId={`tpl-reveal-${it.id}`} state={shown && it.mark ? it.mark : "idle"} label={shown ? `${labelOf(it.front)}: ${it.back}` : `${labelOf(it.front)}, tap to find out`}
              disabled={done && !shown} onClick={() => tap(it.id)} picture={pictureOf(it.front, px)} width={px + 40}
              name={<span key={shown ? "open" : "shut"} style={{ display: "inline-block", animation: shown ? "quizplay-pop 300ms ease-out" : undefined, color: shown ? undefined : "var(--play-muted)" }}>{shown ? it.back : "Tap to see"}</span>} />
          );
        })}
      </div>
    </ActivityFrame>
  );
}
