/**
 * AI02 N03 "Test with new drawings": the lesson's three LabConcepts boards, in the live lessons' ActivityFrame.
 *
 *   ai02n03-sort-pile     "Taught it, or new?": the practice AI's 8 examples on top, the deck's pile A-D one at a
 *                         time. A and D are its examples; B and C are new. A wrong tap says where to look.
 *   ai02n03-my-score      "My AI's first score": the child's own 4 tries from the test step (read from their record,
 *                         each with the mark the child gave it); the child taps the count. No tries on record (the
 *                         test step skipped on another device)? It counts the practice AI's four instead, and says so.
 *   ai02n03-copy-in-test  (debug) a test plan of 4 drawings: which one is not new? Drawing 2 is its example.
 * The child's own picture AI is never changed here. The teacher's view gets each board's notes (boardNote).
 */
import { useMemo, useState, type ComponentType } from "react";
import { ActivityFrame, Choice, type HintTone } from "./ActivityFrame";
import { InkStyleContext, Ink } from "./PlayBoard";
import { AiBox } from "./DoodleM8L2Diagrams";
import { SlideTag } from "./DoodleM8L1Better";
import { useStore } from "@/store";
import type { BoardNote } from "@/lib/doodle/noteBoardPart";
import { resolveDoodleWorld } from "@/lib/doodle/fold";
import { DOODLE_LESSON_ORDER, sharesDoodleWorld } from "@/lib/doodleWorld";
import { PixelThumb, cardPixels } from "@/lib/blockly/stages/DoodleBenchKit";
import { SHAPE_NAME } from "@/lib/doodle/liveMatch";
import {
  FOUR_SAYS, N03_LESSON, N03_REFS, PILE, PLAN_COPY, doodleOf, myTries, pileNote, planNote, scoreNote, scoreOf, shapeOf,
  type PilePick, type PileTry, type ScoreRow,
} from "@/lib/doodle/ai02n03";

type Props = { onDone: () => void; projectId?: string; boardNote?: BoardNote };
const tell = (boardNote: BoardNote | undefined, title: string, make: () => string[]) => { try { boardNote?.(title, make()); } catch { /* best effort */ } };
const name = (c: string) => SHAPE_NAME[c] ?? c;
const GREEN = "#2E9E5B", RED = "#DC2626", INK = "#1E2A44", MUTED = "#64748b";

/** the practice AI's 8 examples, each with its name: the board's "look here" */
function Examples({ size = 50 }: { size?: number }) {
  const ds = useMemo(() => N03_REFS.examples.map((r) => [r, doodleOf(r)] as const), []);
  return (
    <div className="flex flex-col items-center" style={{ gap: 6 }}>
      <span className="font-extrabold" style={{ fontSize: 14, color: MUTED }}>Its 8 examples</span>
      <span className="grid" style={{ gridTemplateColumns: "repeat(8, auto)", gap: 8, background: "#FFFDF8", border: "2px solid #E7DCC8", borderRadius: 14, padding: 8 }} data-testid="n03-examples">
        {ds.map(([r, d], k) => (
          <span key={r} className="flex flex-col items-center" style={{ gap: 4 }}>
            <Ink doodle={d} size={size} label={`example ${k + 1}: a drawing named ${name(shapeOf(r))}`} />
            <SlideTag name={name(shapeOf(r))} flat />
          </span>
        ))}
      </span>
    </div>
  );
}

/* ── 1. Taught it, or new? ─────────────────────────────────────────── */
function SortPile({ onDone, boardNote }: Props) {
  const TITLE = "Taught it, or new?";
  const [at, setAt] = useState(0);
  const [tries, setTries] = useState<PileTry[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const done = at >= PILE.length;
  const card = PILE[Math.min(at, PILE.length - 1)];
  const d = useMemo(() => doodleOf(card.ref), [card.ref]);
  const pick = (p: PilePick) => {
    if (done) return;
    const n = [...tries, { id: card.id, pick: p }];
    setTries(n);
    tell(boardNote, TITLE, () => pileNote(n));
    if (p !== card.answer) {
      setHint({ tone: "again", text: card.answer === "taught"
        ? "Look at its examples again. Is the same drawing there?"
        : "Find it in the examples. Is it there? Look closely at each one." });
      return;
    }
    const last = at + 1 >= PILE.length;
    setHint({ tone: "right", text: card.answer === "taught"
      ? `Yes! ${card.id} is one of its examples. It would give back its name.`
      : `Yes! ${card.id} is new. It never learned it.${last ? "" : " Next card."}` });
    setAt(at + 1);
    if (last) { setHint({ tone: "right", text: "All sorted! Only B and C make a new-drawing test." }); onDone(); }
  };
  return (
    <ActivityFrame task={TITLE} step={Math.min(at + 1, PILE.length)} of={PILE.length} hint={hint} how={done ? undefined : "tap an answer"}
      instruction={done ? "Only the new drawings, B and C, make a new-drawing test." : `Card ${card.id}: taught it, or new?`}
      options={done ? undefined : <>
        <Choice testId="pile-taught" onClick={() => pick("taught")}>☝️ Taught it</Choice>
        <Choice testId="pile-new" onClick={() => pick("new")}>✌️ New</Choice>
      </>}>
      <div className="flex flex-col items-center" style={{ gap: 18 }}>
        <Examples />
        <div className="flex items-end justify-center" style={{ gap: 18 }}>
          {PILE.map((p, k) => {
            const sorted = k < at;
            const now = k === at;
            return (
              <span key={p.id} className="flex flex-col items-center" style={{ gap: 6, opacity: sorted || now ? 1 : 0.35 }} data-testid={`pile-${p.id}`}>
                <span className="font-extrabold" style={{ fontSize: 20, color: "#C2410C" }}>{p.id}</span>
                <span style={{ outline: now ? "4px solid #E8731A" : undefined, outlineOffset: 4, borderRadius: 10 }}>
                  {now ? <Ink doodle={d} size={120} label={`card ${p.id}`} /> : <Ink doodle={doodleOf(p.ref)} size={84} label={`card ${p.id}`} />}
                </span>
                <span className="font-extrabold" style={{ fontSize: 14, minHeight: 20, color: p.answer === "new" ? "#2563C9" : MUTED }}>{sorted ? (p.answer === "new" ? "New" : "Taught it") : ""}</span>
              </span>
            );
          })}
        </div>
      </div>
    </ActivityFrame>
  );
}

/* ── 2. My AI's first score ────────────────────────────────────────── */
function useAi02World() {
  const projects = useStore((s) => s.projects);
  return useMemo(() => {
    const rows: Record<string, unknown> = {};
    for (const p of Object.values(projects)) if (sharesDoodleWorld(N03_LESSON, p.projectId) && p.doodle) rows[p.projectId] = p.doodle;
    return resolveDoodleWorld(rows, DOODLE_LESSON_ORDER);
  }, [projects]);
}
function MyScore({ onDone, boardNote }: Props) {
  const TITLE = "My AI's first score";
  const world = useAi02World();
  const mine = useMemo(() => myTries(world), [world]);
  // no tries on record: count the practice AI's four (the slides' 3 out of 4), and say so
  const practice = mine.length === 0;
  const rows: ScoreRow[] = useMemo(() => practice
    ? N03_REFS.four.map((r, k) => ({ cardId: r, returned: FOUR_SAYS[k], right: FOUR_SAYS[k] === shapeOf(r) }))
    : mine, [practice, mine]);
  const real = scoreOf(rows);
  const [counted, setCounted] = useState<number[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const done = counted.includes(real);
  const pick = (n: number) => {
    if (done) return;
    const c = [...counted, n];
    setCounted(c);
    tell(boardNote, TITLE, () => (practice ? ["No tests on the board yet: counted the practice AI's", ...scoreNote(rows, c).slice(1)] : scoreNote(rows, c)));
    if (n !== real) { setHint({ tone: "again", text: "Count the Right marks again, one by one." }); return; }
    setHint({ tone: "right", text: `Yes! ${real} out of ${rows.length}. ${real < rows.length ? "A wrong answer shows me what to fix later." : "It can still be wrong next time, so I check every answer."}` });
    onDone();
  };
  const thumb = (r: ScoreRow) => {
    if (practice) return <Ink doodle={doodleOf(r.cardId!)} size={84} label={`a ${shapeOf(r.cardId!)} drawing`} />;
    const c = r.cardId ? world.cards.get(r.cardId) : undefined;
    return <PixelThumb pixels={c ? cardPixels(c) : null} size={84} title="my test drawing" />;
  };
  return (
    <ActivityFrame task={TITLE} step={1} of={1} hint={hint} how={done ? undefined : "tap the number"}
      instruction={done ? `${practice ? "The practice AI's" : "My AI's first"} score: ${real} out of ${rows.length}.` : `How many did ${practice ? "the practice AI" : "my AI"} get right?`}
      options={Array.from({ length: rows.length + 1 }, (_, n) => (
        <Choice key={n} testId={`score-${n}`} disabled={done} tone={counted[counted.length - 1] === n ? (n === real ? "right" : "again") : undefined} onClick={() => pick(n)}>{n} out of {rows.length}</Choice>
      ))}>
      <div className="flex flex-col items-center" style={{ gap: 14 }}>
        {practice ? <span className="font-bold" style={{ fontSize: 15, color: MUTED }} data-testid="score-practice">No tests on the board yet, so we count the practice AI's four.</span> : null}
        <div className="flex items-start justify-center" style={{ gap: 18 }} data-testid="score-rows">
          {rows.map((r, k) => (
            <span key={k} className="flex flex-col items-center" style={{ gap: 6 }}>
              {thumb(r)}
              <span className="flex items-center" style={{ gap: 6, fontSize: 13, fontWeight: 800, color: INK }}>says <SlideTag name={name(r.returned)} flat /></span>
              <span className="font-extrabold" style={{ fontSize: 17, color: r.right ? GREEN : RED }}>{r.right ? "👍 Right" : "👎 Wrong"}</span>
            </span>
          ))}
          <span className="flex flex-col items-center" style={{ gap: 6, marginLeft: 6 }}>
            <AiBox width={110} tag={practice ? "Practice" : undefined} screen={<span className="font-extrabold" style={{ fontSize: 16, color: INK }}>{done ? `${real} / ${rows.length}` : "? / " + rows.length}</span>} />
          </span>
        </div>
      </div>
    </ActivityFrame>
  );
}

/* ── 3. (debug) which test drawing is not new? ─────────────────────── */
function CopyInTest({ onDone, boardNote }: Props) {
  const TITLE = "Which one is not new?";
  const plan = useMemo(() => N03_REFS.plan.map(doodleOf), []);
  const [picked, setPicked] = useState<number[]>([]);
  const [hint, setHint] = useState<{ tone: HintTone; text: string } | null>(null);
  const done = picked.includes(PLAN_COPY);
  const pick = (k: number) => {
    if (done) return;
    const n = [...picked, k];
    setPicked(n);
    tell(boardNote, TITLE, () => planNote(n));
    if (k !== PLAN_COPY) { setHint({ tone: "again", text: `Drawing ${k + 1} is new: it is not in its examples. Look again.` }); return; }
    setHint({ tone: "right", text: `Yes! Drawing ${k + 1} is one of its examples. It would just give back its name. Swap it for a new drawing.` });
    onDone();
  };
  return (
    <ActivityFrame task={TITLE} step={1} of={1} hint={hint} how={done ? undefined : "tap a drawing"}
      instruction={done ? "A new-drawing test uses only new drawings." : "My test plan has 4 drawings. One is not new. Which one?"}
      options={plan.map((_, k) => (
        <Choice key={k} testId={`plan-${k + 1}`} disabled={done} tone={picked[picked.length - 1] === k ? (k === PLAN_COPY ? "right" : "again") : undefined} onClick={() => pick(k)}>Drawing {k + 1}</Choice>
      ))}>
      <div className="flex flex-col items-center" style={{ gap: 18 }}>
        <Examples />
        <div className="flex items-end justify-center" style={{ gap: 22 }}>
          {plan.map((d, k) => (
            <span key={k} className="flex flex-col items-center" style={{ gap: 6 }} data-testid={`plan-drawing-${k + 1}`}>
              <span className="font-extrabold" style={{ fontSize: 18, color: "#C2410C" }}>{k + 1}</span>
              <span style={{ border: `3px dashed ${done && k === PLAN_COPY ? RED : "#E8731A"}`, borderRadius: 14, padding: 4 }}><Ink doodle={d} size={96} label={`test drawing ${k + 1}`} /></span>
            </span>
          ))}
        </div>
      </div>
    </ActivityFrame>
  );
}

const crayon = (Board: ComponentType<Props>): ComponentType<Props> => (p) => <InkStyleContext.Provider value="crayon"><Board {...p} /></InkStyleContext.Provider>;
export const AI02_N03_ACTIVITIES: Record<string, ComponentType<Props>> = {
  "ai02n03-sort-pile": crayon(SortPile),
  "ai02n03-my-score": crayon(MyScore),
  "ai02n03-copy-in-test": crayon(CopyInTest),
};
