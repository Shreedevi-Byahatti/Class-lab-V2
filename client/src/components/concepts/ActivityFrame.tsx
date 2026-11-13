/**
 * ActivityFrame: the one frame every Grades 1-2 hands-on activity sits in, so a
 * child can tell at a glance what to do and how far along they are.
 *
 * Six layers, top to bottom, the same in every activity:
 *   1 title  (the panel's title row) · 2 instruction · 3 display · 4 options
 *   (the answer bar) · 5 the player's feedback strip · 6 the bottom navigation.
 *
 *   title    ONE task that starts with a verb, shown as the step's own title
 *            in the panel's title row, with "1 of 2" beside it when the
 *            activity has parts (ActivityTitleContext); the frame has no title
 *   board    full bleed: the stage fills the board, no card inside it
 *   stage    the thing to work on, centred, big targets, one question a screen
 *   feedback right / look again goes to the lesson player's own feedback
 *            strip (ActivityFeedbackContext), the same strip quizzes use; empty
 *            until then. How to do it is shown by the stage itself (DragMatch's
 *            demo), never told in words.
 *
 * The ONE main button is the panel's own footer Next, bottom right, locked
 * until the activity is done (ConceptBeats renders it for FRAMED ids). The
 * frame never adds a second Next.
 */
import { createContext, useContext, useEffect, useRef, type ReactNode } from "react";
import type { Doodle } from "@/lib/trainer/raster";
import { sized, useStageScale } from "./stage";

/** right / again: a verdict. hint: a neutral note (no verdict colour). shown: the right answer is shown. */
export type HintTone = "hint" | "right" | "again" | "shown";
/** the one gap between display and answers (template sheet: one composed stage) */
const GROUP_GAP = sized(21);
/** the instruction: the quiz question's size (--play-q: 18, 20 only on a big panel), on a 1.375 line,
 *  in a slot 3 lines tall (PLAY-DESIGN-RULES.md) */
const INSTRUCTION_SIZE = "var(--play-q, 18px)";

/** The lesson player's own feedback strip (ConceptBeats, the one every quiz
 *  uses): a frame's feedback shows there, never in a bar of its own. */
export type StripFeedback = { tone: "correct" | "wrong" | "revealed" | "note"; text: string } | null;
export const ActivityFeedbackContext = createContext<((f: StripFeedback) => void) | null>(null);
const STRIP_TONE: Record<HintTone, "correct" | "wrong" | "revealed" | "note"> = { right: "correct", again: "wrong", hint: "note", shown: "revealed" };

/** What a frame on screen puts in the panel's title row: its task as the
 *  title, and "1 of 2" beside it when it has parts (LabConceptsPanel). */
export type ActivityHeading = { title: string; step: number; of: number };
export const ActivityTitleContext = createContext<((heading: ActivityHeading | null) => void) | null>(null);

export function ActivityFrame({ task, step, of, hint, children, options, instruction, how }: {
  task: string; step: number; of: number; hint: { tone: HintTone; text: string } | null; children: ReactNode;
  /** the question or the task, one short line ABOVE the display. Never how to answer: that is `how` */
  instruction?: string;
  /** how to answer, in the quiz's own chip at the top of the stage ("tap an answer", "drag it into a box").
   *  Lower case and short, like the quiz's. Pass it only while the board is still to do: it goes once done */
  how?: string;
  /** the answer bar: what the child drags, picks or presses, ALWAYS directly
   *  under the display at the group gap. `null` keeps the bar (empty, at its
   *  last height) so the group does not jump when the answers are used up */
  options?: ReactNode;
}) {
  const setHeading = useContext(ActivityTitleContext);
  useEffect(() => { setHeading?.({ title: task, step: Math.min(step, of), of }); }, [setHeading, task, step, of]);
  useEffect(() => () => setHeading?.(null), [setHeading]);
  const setFeedback = useContext(ActivityFeedbackContext);
  // the stage scale (stage.ts): this board's pictures and tiles grow with its panel, its text never does
  const stage = useStageScale<HTMLDivElement>(true);
  const bar = useRef<HTMLDivElement>(null);
  const barH = useRef(0);
  useEffect(() => { if (options != null && bar.current) barH.current = bar.current.offsetHeight; });
  useEffect(() => { setFeedback?.(hint ? { tone: STRIP_TONE[hint.tone], text: hint.text } : null); }, [setFeedback, hint?.tone, hint?.text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    // full bleed: the activity IS the board, no card inside it (Suneet 2026-11-12, the six layers):
    //   the INSTRUCTION has a fixed slot at the top, always 3 lines tall with the words centred in it, so the
    //   eye finds it in the same place on every board and every part (a longer one is an authoring error:
    //   PLAY-DESIGN-RULES.md, shorten the words);
    //   the DISPLAY and the ANSWERS are one group centred in the space that is left, so nothing floats
    //   between two empty bands. "margin: auto" centres the group but, unlike align-items:center, never
    //   pushes a too-tall group above the top edge.
    // the frame is the type container (quizplay-panel, index.css): its .play-type children read --play-q /
    // --play-a, the quiz's sizes, which step up only on a big panel
    <div data-activity-frame="" data-activity-task={task} data-activity-step={`${Math.min(step, of)}/${of}`} ref={stage.ref} data-stage-k={stage.k} className="quizplay-panel absolute inset-0" style={{ background: "#ffffff", ["--k" as string]: stage.k }}>
    <div className="play-type absolute inset-0 flex flex-col overflow-auto">
      {/* the quiz's "tap an answer" chip (ConceptBeats' nudge): same place, size and colours on every board */}
      {how ? (
        <div data-activity-how="" className="absolute top-2 left-1/2 -translate-x-1/2 z-20 pointer-events-none whitespace-nowrap">
          <span className="text-[12px] font-bold px-2.5 py-0.5 rounded-full" style={{ background: "var(--lc-nudge)", color: "var(--lc-subtext)", letterSpacing: "0.02em" }}>{how}</span>
        </div>
      ) : null}
      {instruction ? (
        // 28 from the top, the quiz's question slot: the chip's band stays clear whether the chip shows or not
        <div data-instruction-slot="" className="w-full shrink-0 flex items-center justify-center" style={{ marginTop: 28, padding: "0 24px", fontSize: INSTRUCTION_SIZE, minHeight: "calc(3 * 1.375em)" }}>
          <p data-activity-instruction="" className="text-center font-bold" style={{ margin: 0, maxWidth: 760, lineHeight: 1.375, color: "var(--play-ink)", textWrap: "balance" }}>{instruction}</p>
        </div>
      ) : null}
      {/* bottom padding keeps the group clear of the player's feedback strip, which overlays the board's foot
          (60: a one-line strip and air; the template states check nothing sits under a two-line one) */}
      {/* the ANSWERS have their own row at the foot of the board, and the display is centred in the space above
          them (Suneet 2026-11-14: "batch the answers into their own row"; answers never glued under the picture).
          No band, no colour: space alone sets them apart. A board with no answers centres its display as before. */}
      <div data-activity-group="" className="flex-1 w-full flex flex-col items-center" style={{ gap: GROUP_GAP, padding: `${instruction ? 8 : 16}px 24px 60px` }}>
        <div data-activity-stage="" data-activity-hint={hint?.tone ?? "none"} className="w-full flex flex-1 items-center">
          <div data-activity-display="" className="mx-auto flex items-center justify-center" style={{ maxWidth: "100%" }}>{children}</div>
        </div>
        {/* "safe": a row wider than the board starts at its left edge (and scrolls) instead of
            overflowing both sides, where its left half could never be reached */}
        <style>{`[data-activity-frame] .justify-center{justify-content:safe center}`}</style>
        {options !== undefined ? (
          // the answers follow the display at the same gap in every activity
          <div ref={bar} data-activity-options="" className="w-full flex items-stretch justify-center flex-wrap" style={{ gap: 20, minHeight: options == null ? barH.current : undefined }}>
            {options}
          </div>
        ) : null}
      </div>
    </div>
    </div>
  );
}

/** A big choice button. `on` = picked; `tone` colours a settled answer. */
export function Choice({ children, on, tone, onClick, disabled, testId, wide }: {
  children: ReactNode; on?: boolean; tone?: "right" | "again"; onClick: () => void; disabled?: boolean; testId?: string; wide?: boolean;
}) {
  // the ClassLab system (--play-* = the LabConcepts tokens + the verdict pair, index.css), the same as the play quiz tiles
  // a wrong tap is RED, the same as a wrong tile and a wrong quiz answer (PLAY-DESIGN-RULES.md 4: one colour per meaning)
  const border = tone === "right" ? "var(--play-right)" : tone === "again" ? "var(--play-wrong)" : on ? "var(--play-pick)" : "var(--play-line)";
  const bg = tone === "right" ? "var(--play-right-fill)" : tone === "again" ? "var(--play-wrong-fill)" : on ? "var(--play-pick-fill)" : "var(--play-surface)";
  return (
    <button type="button" data-testid={testId} data-choice-tone={tone} aria-pressed={on} disabled={disabled} onClick={onClick}
      className="quizplay-tile font-extrabold press-bounce inline-flex items-center justify-center gap-2"
      style={{ minHeight: 56, minWidth: wide ? 220 : 150, padding: "0 20px", fontSize: "var(--play-a, 14px)", color: "var(--play-ink)", background: bg, borderRadius: "var(--play-radius)", border: `var(--play-border) solid ${border}`, boxShadow: tone || on ? "none" : "var(--play-shadow)", cursor: disabled ? "default" : "pointer" }}>
      {children}
    </button>
  );
}

/** A child's drawing as clean SVG ink on a paper card (never pixelated). */
export function Drawing({ doodle, size = 140, ring, label, tag, strokeWidth = 4.5 }: { doodle: Doodle; size?: number | string; ring?: string; label: string; tag?: ReactNode; strokeWidth?: number }) {
  return (
    <span className="inline-flex flex-col items-center gap-1.5">
      <svg viewBox="0 0 100 100" role="img" aria-label={label}
        style={{ width: sized(size), height: sized(size), background: "#ffffff", borderRadius: 16, border: `3px solid ${ring ?? "#e2e8f0"}`, boxShadow: ring ? `0 0 0 4px ${ring}33` : undefined }}>
        {doodle.map((s, k) => <polyline key={k} points={s.map(([x, y]) => `${10 + x * 80},${10 + y * 80}`).join(" ")} fill="none" stroke="#1e1b4b" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" />)}
      </svg>
      {tag}
    </span>
  );
}

/** A name tag, in the module's words: sentence case, never ALL CAPS. */
export function NameTag({ name, faded }: { name: string; faded?: boolean }) {
  // flat, no edge: a name tag is read, never tapped (a box means "tap me"); a sticker to tap draws its own edge
  return <span className="rounded-full font-extrabold" style={{ padding: "4px 14px", fontSize: "var(--play-a, 14px)", color: "#713f12", background: faded ? "#fefce8" : "#fde68a", border: "2px solid transparent" }}>{name}</span>;
}
