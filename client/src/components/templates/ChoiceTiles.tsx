/**
 * ChoiceTiles: tap the right picture(s). Adhyayan activity-mcq-tiles (Figma "Single Choice - image",
 * "Multiple Choice - image"); its data shape (options with contents and isCorrect, multiSelect,
 * selectUntilCorrect), ClassLab's look and feedback.
 *
 *   single, check "instant"  a tap is the answer: right = green pop, done; wrong = red shake, that tile
 *                            locks, try again; when the tries run out the right one is shown (dashed green)
 *   single, check "confirm"  a tap selects (purple), Check (the band's button) answers, then as above
 *   multi                    taps toggle picks, Check grades them: right picks lock green, wrong picks lock
 *                            red; with `retry` (Adhyayan selectUntilCorrect, the default) the child keeps
 *                            going until every right one is found, without it the missed ones are shown
 */
import { useMemo, useState } from "react";
import { ActivityFrame, type HintTone } from "@/components/concepts/ActivityFrame";
import { TemplateTile, useCheck, type TileState } from "./parts";
import { labelOf, pictureOf, textOf } from "./content";
import { TILE_PX, columnsFor, sizeFor, type TemplateDone, type TemplateOption, type TileSize } from "./types";

export type ChoiceTilesProps = {
  task: string;
  instruction: string;
  /** how to answer, in the frame's chip (the quiz's "tap an answer"); defaults to this template's own */
  how?: string;
  options: TemplateOption[];
  multi?: boolean;
  check?: "instant" | "confirm";
  /** keep going until right (multi), or how many wrong taps before the answer is shown (single) */
  retry?: boolean;
  tries?: number;
  columns?: number;
  size?: TileSize;
  /** the strip's line when the board is done right, and when the answer had to be shown */
  doneText?: string;
  revealText?: string;
  step?: number;
  of?: number;
  onDone: TemplateDone;
};

export function ChoiceTiles({ task, instruction, how, options, multi = false, check = "instant", retry = true, tries, columns, size, doneText, revealText, step = 1, of = 1, onDone }: ChoiceTilesProps) {
  const [picked, setPicked] = useState<Set<string>>(new Set());          // selected, not yet graded
  const [graded, setGraded] = useState<Record<string, "right" | "wrong">>({});
  const [shown, setShown] = useState(false);                            // the answer had to be shown
  const [done, setDone] = useState(false);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const correct = useMemo(() => options.filter((o) => o.isCorrect).map((o) => o.id), [options]);
  // two options: one wrong tap leaves only the answer, so a retry teaches nothing (the quiz's rule)
  const maxWrong = tries ?? (options.length <= 2 ? 1 : 2);
  const wrongCount = Object.values(graded).filter((g) => g === "wrong").length;
  const px = TILE_PX[size ?? sizeFor(options.length)];
  const cols = columns ?? columnsFor(options.length);

  const finish = (text: string, tone: HintTone, revealed: boolean) => { setDone(true); setShown(revealed); setHint({ tone, text }); onDone(); };

  // one answer graded at once (single choice)
  const answer = (id: string) => {
    const o = options.find((x) => x.id === id)!;
    if (o.isCorrect) { setGraded((g) => ({ ...g, [id]: "right" })); finish(o.feedback ?? doneText ?? "Yes!", "right", false); return; }
    const nextWrong = wrongCount + 1;
    setGraded((g) => ({ ...g, [id]: "wrong" }));
    if (nextWrong >= maxWrong) { finish(revealText ?? "The right answer is the green one 👆", "shown", true); return; }
    setHint({ tone: "again", text: `${o.feedback ?? "Look again."} One more try 💪` });
  };

  const tap = (id: string) => {
    if (done || graded[id]) return;
    if (!multi && check === "instant") { answer(id); return; }
    setHint(null);
    setPicked((p) => { const n = new Set(multi ? p : []); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  };

  // Check: Check mode (single) or the multi-pick
  const grade = () => {
    if (done || !picked.size) return;
    if (!multi) { const id = [...picked][0]; setPicked(new Set()); answer(id); return; }
    const next = { ...graded };
    for (const id of picked) next[id] = correct.includes(id) ? "right" : "wrong";
    setGraded(next); setPicked(new Set());
    const found = correct.filter((id) => next[id] === "right").length;
    const firstWrong = [...picked].map((id) => options.find((o) => o.id === id)!).find((o) => !o.isCorrect);
    if (found === correct.length) { finish(doneText ?? (firstWrong ? "Now you found them all." : "Yes! You found them all."), "right", false); return; }
    if (!retry) { finish(revealText ?? "The ones you missed have a green line 👆", "shown", true); return; }
    setHint({ tone: "again", text: firstWrong?.feedback ? `${firstWrong.feedback} Keep looking.` : `You found ${found} of ${correct.length}. Look again.` });
  };

  const checkButton = useCheck({ active: !done && (multi || check === "confirm"), ready: picked.size > 0, run: grade });

  const stateOf = (o: TemplateOption): TileState => {
    const g = graded[o.id];
    if (g) return g;
    if (picked.has(o.id)) return "selected";
    if (shown && o.isCorrect) return "answer";
    if (done) return "settled";
    return "idle";
  };
  return (
    <ActivityFrame task={task} step={step} of={of} hint={hint} instruction={instruction} options={checkButton ?? undefined}
      how={done ? undefined : how ?? (multi ? "tap every right one, then Check" : check === "confirm" ? "tap an answer, then Check" : "tap an answer")}>
      <div data-template="choice" data-template-multi={multi ? "" : undefined} className="grid justify-center" style={{ gridTemplateColumns: `repeat(${cols}, auto)`, gap: 16 }}>
        {options.map((o) => {
          const st = stateOf(o);
          return (
            <TemplateTile key={o.id} testId={`tpl-opt-${o.id}`} state={st} label={labelOf(o.contents)} disabled={done || !!graded[o.id]} onClick={() => tap(o.id)}
              picture={pictureOf(o.contents, px)} name={textOf(o.contents) || undefined} width={px + 40} />
          );
        })}
      </div>
    </ActivityFrame>
  );
}
