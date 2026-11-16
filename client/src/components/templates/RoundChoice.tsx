/**
 * RoundChoice: one thing at a time, the child decides where it goes. Adhyayan activity-pick-items (one round
 * at a time, a wrong tap goes red and the child tries again, instant), with the answers drawn as BOXES
 * that collect what has been sorted (what Adhyayan's bucketing shows, without its drag). The thing to sort
 * sits in focus (purple) beside an optional reference row (`aside`, e.g. the picture AI's examples), all
 * the same size so a child compares by eye. The step pill counts the rounds ("2 of 4").
 */
import { useRef, useState, type ReactNode } from "react";
import { useDragCore } from "@/components/concepts/dragCore";
import { ActivityFrame, type HintTone } from "@/components/concepts/ActivityFrame";
import { Bucket, GroupLabel, PlayTile } from "@/components/concepts/PlayBoard";
import { labelOf, pictureOf } from "./content";
import { TILE_PX, type TemplateContent, type TemplateDone, type TileSize } from "./types";

export type RoundBox = { id: string; icon: string; label: string };
export type Round = {
  id: string;
  /** the instruction for this round */
  prompt: string;
  /** the thing to sort, and its name under it ("Drawing A") */
  subject: TemplateContent[];
  name?: string;
  /** a thing that is not a picture (a written step): drawn in the tile instead of the picture */
  view?: ReactNode;
  /** a small picture of it inside the box once sorted (default: its picture) */
  chip?: ReactNode;
  /** the box it belongs in, and the strip's lines */
  answer: string;
  right?: string;
  wrong?: string;
};
export type RoundChoiceProps = {
  task: string;
  rounds: Round[];
  boxes: RoundBox[];
  /** shown beside the thing to sort, e.g. the examples to compare with */
  aside?: ReactNode;
  subjectLabel?: string;
  doneText: string;
  doneInstruction: string;
  size?: TileSize;
  /** the drag variant: the thing can also be dragged onto its box (dragCore); tapping a box always works */
  drag?: boolean;
  /** tidy boxes (titles level, items in a row, no wrapper per item) and, once all are sorted, the result only:
   *  the last item does not stay on screen faded (opt-in; Teach the Machine Lesson 1) */
  tidy?: boolean;
  /** how to answer, in the frame's chip (the quiz's "tap an answer"); defaults to this template's own */
  how?: string;
  onDone: TemplateDone;
  /** every answer the child gives, right or wrong, in order: for the teacher's live view (lib/doodle/noteBoardPart) */
  onTry?: (t: { round: string; box: string; right: boolean }) => void;
};

export function RoundChoice({ task, rounds, boxes, aside, subjectLabel = "Where does it go?", doneText, doneInstruction, size = "sm", drag = false, tidy = false, how, onDone, onTry }: RoundChoiceProps) {
  const [placed, setPlaced] = useState<Record<string, string>>({});   // round id -> box id
  const [flash, setFlash] = useState<{ box: string; tone: "right" | "wrong" } | null>(null);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const timer = useRef<number>();
  const count = Object.keys(placed).length;
  const done = count === rounds.length;
  const r = rounds[Math.min(count, rounds.length - 1)];
  // beside a reference row the thing to sort matches its size (compare by eye); alone it is drawn big
  const px = aside ? TILE_PX[size] : 120;
  const slots = useRef<Record<string, HTMLElement | null>>({});
  // a drop is the same answer as a tap on that box; a miss says where to drop it
  const dd = useDragCore({ slots, onDrop: (_piece, box) => put(box), onMiss: () => setHint({ tone: "hint", text: "Drop it on one of the boxes." }) });
  const put = (box: string) => {
    if (done || flash) return;
    window.clearTimeout(timer.current);
    try { onTry?.({ round: r.id, box, right: box === r.answer }); } catch { /* the teacher note is best effort */ }
    if (box !== r.answer) {
      setFlash({ box, tone: "wrong" }); timer.current = window.setTimeout(() => setFlash(null), 420);
      setHint({ tone: "again", text: r.wrong ?? "Look again." });
      return;
    }
    const next = { ...placed, [r.id]: box };
    setFlash({ box, tone: "right" }); timer.current = window.setTimeout(() => { setFlash(null); setPlaced(next); }, 420);
    if (Object.keys(next).length === rounds.length) { setHint({ tone: "right", text: doneText }); onDone(); }
    else setHint({ tone: "right", text: r.right ?? "Yes!" });
  };
  const boxRow = boxes.map((b) => (
    <Bucket key={b.id} testId={`tpl-box-${b.id}`} icon={b.icon} label={b.label} onClick={() => put(b.id)} disabled={done} flash={flash?.box === b.id ? flash.tone : null}
      hot={drag && dd.over === b.id} boxRef={(el) => { slots.current[b.id] = el; }} tidy={tidy}>
      {rounds.filter((x) => placed[x.id] === b.id).map((x) => (
        <span key={x.id} className="inline-flex items-center rounded-lg" style={tidy ? { gap: 4 } : { padding: "2px 6px 2px 2px", gap: 2, border: "var(--play-border) solid var(--play-line)", background: "var(--play-surface)" }}>
          {x.chip ?? pictureOf(x.subject, 26)}
          {x.name && !x.chip ? <span className="font-bold" style={{ fontSize: 12, color: "var(--play-muted)" }}>{x.name.replace(/^Drawing /, "")}</span> : null}
        </span>
      ))}
    </Bucket>
  ));
  // tidy, once all are sorted: the filled boxes ARE the result, so they move up into the middle of the board
  // instead of waiting at its foot under an empty band (Suneet 2026-11-15, Teach the Machine Lesson 1)
  const resultUp = done && tidy;
  return (
    <ActivityFrame task={task} step={Math.min(count + 1, rounds.length)} of={rounds.length} hint={hint} instruction={done ? doneInstruction : r.prompt} how={done ? undefined : how ?? (drag ? "drag it into a box" : "tap a box")}
      options={resultUp ? undefined : <>{boxRow}</>}>
      {resultUp ? <div data-template="rounds-result" className="flex items-stretch justify-center flex-wrap" style={{ gap: 20 }}>{boxRow}</div> : null}
      {/* once all are sorted, only the result: the last item does not stay on screen faded (Suneet's play 2026-11-15) */}
      {done ? null : <div data-template="rounds" className="flex items-end justify-center flex-wrap" style={{ gap: 32 }}>
        <div className="flex flex-col items-center" style={{ gap: 14 }}>
          <GroupLabel>{subjectLabel}</GroupLabel>
          {drag && !done ? (
            // the drag variant: press and move to lift it (6px), drop it on a box; a press that does not move is nothing
            <span data-drag-piece={r.id} onPointerDown={(e) => dd.start(e, r.id)} style={{ touchAction: "none", cursor: "grab", opacity: dd.lifted ? 0.35 : 1 }}>
              <PlayTile testId={`tpl-subject-${r.id}`} name={r.name}>{r.view ?? pictureOf(r.subject, px)}</PlayTile>
            </span>
          ) : <PlayTile testId={`tpl-subject-${r.id}`} dim={done} name={r.name}>{r.view ?? pictureOf(r.subject, px)}</PlayTile>}
          <span className="sr-only">{labelOf(r.subject)}</span>
        </div>
        {aside}
      </div>}
      {drag ? dd.ghost(() => <PlayTile mark="focus" name={r.name}>{r.view ?? pictureOf(r.subject, px)}</PlayTile>) : null}
    </ActivityFrame>
  );
}
