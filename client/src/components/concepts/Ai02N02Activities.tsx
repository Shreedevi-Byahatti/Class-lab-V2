/**
 * AI02 N02 "Teach your own AI": the lesson's one LabConcepts board, in the live lessons' ActivityFrame.
 *
 *   ai02n02-forgot-teach   step 10 (debug): "I drew 2 new examples. I tested the same drawing again. The same
 *                          answer! What did I forget?" Press Teach is right; the other two say why not. No AI
 *                          answer is shown: the point is the missing step, not the answer.
 * The child's own picture AI is never touched here. The teacher's view gets the board's notes (boardNote).
 */
import { useMemo, useState, type ComponentType } from "react";
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { InkStyleContext, Ink } from "./PlayBoard";
import { Into } from "./DoodleM8L1Better";
import { AiBox } from "./DoodleM8L2Diagrams";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { FORGOT_ANSWER, FORGOT_CHOICES, N02_REFS, doodleOf, forgotNote, type ForgotPick } from "@/lib/doodle/ai02n02";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const tell = (boardNote: BoardNote | undefined, title: string, make: () => string[]) => { try { boardNote?.(title, make()); } catch { /* best effort */ } };

const STEPS: [string, boolean][] = [["Draw 2 new examples", true], ["Press Teach", false], ["Test the same drawing", true]];

function ForgotTeach({ onDone, boardNote }: Props) {
  const TITLE = "What did I forget?";
  const two = useMemo(() => N02_REFS.two.map(doodleOf), []);
  const test = useMemo(() => doodleOf(N02_REFS.test), []);
  const [picked, setPicked] = useState<ForgotPick[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const done = picked.includes(FORGOT_ANSWER);
  const pick = (c: (typeof FORGOT_CHOICES)[number]) => {
    if (done) return;
    const n = [...picked, c.id];
    setPicked(n);
    tell(boardNote, TITLE, () => forgotNote(n));
    if (c.id !== FORGOT_ANSWER) { setHint({ tone: "again", text: c.wrong! }); return; }
    setHint({ tone: "right", text: "Yes! My AI learns new examples only when I press Teach." });
    onDone();
  };
  return (
    <ActivityFrame task={TITLE} step={1} of={1} hint={hint} how={done ? undefined : "tap an answer"}
      instruction={done ? "Press Teach, then test the same drawing again." : "I tested the same drawing again. The same answer! What did I forget?"}
      options={FORGOT_CHOICES.map((c) => <Choice key={c.id} testId={`forgot-${c.id}`} disabled={done}
        tone={picked[picked.length - 1] === c.id ? (c.id === FORGOT_ANSWER ? "right" : "again") : undefined} onClick={() => pick(c)}>{c.label}</Choice>)}>
      <div className="flex flex-col items-center" style={{ gap: 14 }}>
        <div className="flex items-center justify-center" style={{ gap: 18 }}>
          <span className="flex" style={{ gap: 10 }}>{two.map((d, k) => <span key={k} style={{ border: "3px dashed #E8731A", borderRadius: 14, padding: 4 }}><Ink doodle={d} size={78} label="a new example" /></span>)}</span>
          <Into />
          <Ink doodle={test} size={88} label="the same test drawing" />
          <Into />
          <AiBox width={118} />
        </div>
        <div className="flex items-center" style={{ gap: 10 }} data-testid="forgot-steps">
          {STEPS.map(([word, did], k) => (
            <span key={word} className="font-extrabold whitespace-nowrap" style={{ fontSize: 15, padding: "4px 12px", borderRadius: 999,
              color: did ? "#1E2A44" : done ? "#fff" : "#94A3B8", background: did ? "#F6E7D2" : done ? "#2563C9" : "#fff",
              border: did ? "2px solid #F6E7D2" : `2px dashed ${done ? "#2563C9" : "#94A3B8"}` }}>
              {k + 1}. {did ? word : done ? word : "?"}
            </span>
          ))}
        </div>
      </div>
    </ActivityFrame>
  );
}

const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const AI02_N02_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "ai02n02-forgot-teach": crayon(ForgotTeach),
};
