/**
 * RunStage: the run-demo layout. Give a machine an input, watch it work, read what it says. One standard
 * picture for every board of that kind (Suneet 2026-11-12: "run-demo template"):
 *
 *   [ the input tile ]  →  [ the machine, its screen ]      [ aside: what it compares with ]
 *
 * The board keeps its own steps (tap an input, guess, run, check: they differ per lesson); RunStage only
 * draws them the same way every time. The input is a tile (its empty place says how to fill it), the arrow
 * is the system's quiet line, the machine's screen shows Says (below), and the aside (its examples) sits
 * to the right, wrapping under on a narrow panel. Sizes grow with the stage scale (stage.ts); text never.
 */
import type { ReactNode } from "react";
import { FlowArrow, PlayTile, type TileMark } from "@/components/concepts/PlayBoard";
import { useRailClaimed } from "@/lib/railLive";

export type RunStageProps = {
  /** the input: its picture once given, else the place for it (with what to do) */
  input: { picture: ReactNode | null; name?: ReactNode; placeholder?: string; mark?: TileMark; size?: number; testId?: string };
  /** the machine, drawn by the board (Teach the Machine: AiBox with <Says/> on its screen) */
  machine: ReactNode;
  /** what the machine works from, shown beside it (its examples) */
  aside?: ReactNode;
};

export function RunStage({ input, machine, aside }: RunStageProps) {
  const size = input.size ?? 72;
  const railed = useRailClaimed();
  return (
    <div data-template="run" className="flex items-center justify-center flex-wrap" style={{ gap: 40 }}>
      <div className="flex items-center" style={{ gap: 14 }}>
        {!input.picture && input.placeholder === "" ? (
          // the empty place, waiting: a dashed outline the size of the tile it will become, no words in it
          // data-look-ok: a dashed "it goes here" place is the one allowed outline on a look-only thing
          <span data-testid={input.testId ?? "run-input"} data-mark="none" data-look-ok="" className="inline-block"
            style={{ width: `calc(${size + 24}px * var(--k, 1))`, height: `calc(${size + 24}px * var(--k, 1))`, borderRadius: "var(--play-radius)", border: "2px dashed var(--play-line-strong, #CFC6E6)", background: "rgba(255,255,255,0.6)" }} />
        ) : <PlayTile testId={input.testId ?? "run-input"} name={input.picture ? input.name : undefined} mark={input.mark}>
          {input.picture ?? (
            <span className="grid place-items-center font-bold text-center" style={{ width: `calc(${size}px * var(--k, 1))`, height: `calc(${size}px * var(--k, 1))`, fontSize: 12, color: "var(--play-muted)" }}>
              {input.placeholder ?? "Tap one"}
            </span>
          )}
        </PlayTile>}
        {/* a machine drawn with RailAiBox stands in the rail: no arrow pointing at an empty place */}
        {railed ? null : <FlowArrow />}
        <div data-testid="run-machine">{machine}</div>
      </div>
      {aside}
    </div>
  );
}

/** What a machine's screen shows: thinking (…), waiting for a guess (?), or "It says <name>" (struck out once
 *  a person has decided it is wrong). Fixed type: 12 for "It says", the question size for the answer. */
export function Says({ said, looking, waiting, struck, testId }: { said: string | null; looking?: boolean; waiting?: boolean; struck?: boolean; testId?: string }) {
  if (looking) return <span className="font-extrabold" style={{ fontSize: 24, color: "var(--play-muted)", letterSpacing: 4 }}>…</span>;
  if (!said) return waiting ? <span className="font-extrabold" style={{ fontSize: 24, color: "#B9A8E0" }}>?</span> : null;
  return (
    <span className="flex flex-col items-center">
      <span className="font-bold" style={{ fontSize: 12, color: "var(--play-muted)" }}>It says</span>
      <strong data-testid={testId} style={{ fontSize: "var(--play-q, 18px)", color: "var(--play-ink)", textDecoration: struck ? "line-through" : undefined }}>{said}</strong>
    </span>
  );
}
