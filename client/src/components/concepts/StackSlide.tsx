/**
 * Paid-lesson slides (Doodle L1 build contract rev 13).
 *
 *   StackSlide       a Learn slide read top to bottom: title, ONE dominant
 *                    visual, at most two short lines, then a teacher-held
 *                    reveal. Never left-text/right-picture.
 *   AssessmentIntro  the opening card of a native quiz task: it says a
 *                    checkpoint is starting, how many questions, and why.
 *
 * Both are opt-in from lesson data (`explainer.layout: "stack"`,
 * `assessmentIntro: true`); no existing lesson uses either.
 */
import { useLayoutEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import { sized, SlideRoomContext, type SlideRoom } from "./stage";
import { ALL_DIAGRAMS } from "@/components/concepts/diagramRegistry";
import { OptImage } from "@/components/shared/OptImage";
import { renderLiveDiagram } from "./DoodleL1LiveDiagrams";

import { stackLines, stackVisual, type Reveal } from "@/lib/stackSlide";

export function StackSlide({ term, text, diagram, image, reveal, revealed, onReveal, accent, projectId }: {
  term?: string; text: string; diagram?: string; image?: string;
  reveal?: Reveal; revealed: boolean; onReveal?: () => void; accent?: string; projectId?: string;
}) {
  const visual = stackVisual({ diagram, image }, reveal, revealed);
  const lines = stackLines(text, reveal, revealed);
  // the registry's props are typed for the older slides; a stack diagram also
  // takes `revealed` so ONE drawing can show its before and after
  const Diagram = visual.diagram ? (ALL_DIAGRAMS[visual.diagram] as ComponentType<{ projectId?: string; revealed?: boolean }> | undefined) : undefined;
  // live keys read the real prepared model at render time (DoodleL1LiveDiagrams)
  const live = visual.diagram ? renderLiveDiagram(visual.diagram, revealed, projectId) : null;
  return (
    // its words step DOWN with the slide's own size (index.css .stack-*: 24/18 -> 18/14, standard sizes,
    // never scaled): on a small slide the fixed 24/18 kept two lines each and left the picture, the slide's
    // content, 49px at 35% (Suneet 2026-11-13, a 664x420 window)
    <div data-stack-slide="" data-revealed={revealed ? "true" : "false"} className="absolute inset-0 flex flex-col items-center text-center gap-2 px-6 pt-4 pb-3 overflow-hidden" style={{ containerType: "size" }}>
      {term ? (
        <h3 className="stack-title font-extrabold leading-tight shrink-0" style={{ color: accent ?? "#1e293b", textWrap: "balance" }}>{term}</h3>
      ) : null}
      {lines.line ? (
        <p data-stack-line="" className="stack-line font-semibold shrink-0" style={{ maxWidth: 680, lineHeight: 1.4, color: "var(--lc-ink)", textWrap: "balance", whiteSpace: "pre-line" }}>{lines.line}</p>
      ) : null}
      {/* the visual takes every pixel the words do not: it is the slide */}
      <div data-stack-visual="" className="flex-1 min-h-0 w-full flex items-center justify-center">
        {live ? (
          <FitBox figure={visual.diagram}>{live}</FitBox>
        ) : Diagram ? (
          <FitBox figure={visual.diagram} maxWidth={760}><Diagram projectId={projectId} revealed={revealed} /></FitBox>
        ) : visual.image ? (
          // `contain`, never `cover`: the slide never crops the art, so a
          // hand or foot at the edge is the picture's own framing, not ours
          <StackImage key={visual.image} src={visual.image} />
        ) : visual.diagram ? (
          // a bad key renders an honest gap, not a crash in a live classroom
          <div role="note" className="text-[14px] font-bold" style={{ color: "var(--lc-subtext)" }}>Picture missing: {visual.diagram}</div>
        ) : null}
      </div>
      {/* the teacher-held reveal lives IN the board, under the picture it
          changes: a quiet pill, never the footer's action button, so Learn
          never looks like Studio's "run the AI" (Next waits for it) */}
      {reveal && !revealed && onReveal ? (
        <button type="button" data-testid="stack-reveal" onClick={onReveal}
          className="stack-reveal shrink-0 rounded-full font-extrabold press-bounce whitespace-nowrap"
          style={{ minHeight: 44, padding: "0 22px", color: "#1e293b", background: "#ffffff", border: "2px solid #cbd5e1", boxShadow: "0 2px 0 #e2e8f0" }}>
          👀 {reveal.label ?? "Show me"}
        </button>
      ) : null}
      {/* the answer lands where the pill was: same spot, same height, so the
          button visibly turns into what it was hiding */}
      {lines.band ? (
        <p data-stack-reveal="" className="stack-line font-extrabold shrink-0 rounded-2xl flex items-center justify-center text-center" style={{ minHeight: 44, maxWidth: 720, padding: "8px 24px", lineHeight: 1.4, color: "#1e293b", background: "#ffffff", border: "2px solid #cbd5e1", boxShadow: "0 2px 0 #e2e8f0", whiteSpace: "pre-line", textWrap: "balance" }}>{lines.band}</p>
      ) : null}
    </div>
  );
}

/** A diagram drawn at its own size, scaled DOWN (never up) to fit the slide's
 *  visual box, so a tablet-size board never pushes it over the title or text. */
function FitBox({ figure, maxWidth, children }: { figure?: string; maxWidth?: number; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  // the room this box gives its picture: a picture that fills its slide (the big ideas) reads it and is drawn
  // exactly that size, so it is never centred small in a tall box (the empty band over Lesson 1's big ideas)
  const [room, setRoom] = useState<SlideRoom | null>(null);
  useLayoutEffect(() => {
    const b = box.current, i = inner.current;
    if (!b || !i) return;
    const fit = () => {
      setRoom((r) => (r && r.w === b.clientWidth && r.h === b.clientHeight ? r : { w: b.clientWidth, h: b.clientHeight }));
      const w = i.scrollWidth, h = i.scrollHeight;
      if (!w || !h) return;
      setScale(Math.min(1, b.clientWidth / w, b.clientHeight / h));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(b);
    ro.observe(i);
    return () => ro.disconnect();
  }, []);
  return (
    // the picture box grows with the play stage scale (--k, stage.ts; 1 outside the play look), so a
    // bigger picture on a big screen is not shrunk back, text and all, by this FitBox
    <div ref={box} data-figure={figure} className="h-full w-full flex items-center justify-center overflow-hidden" style={{ maxWidth: maxWidth === undefined ? undefined : sized(maxWidth) }}>
      <div ref={inner} data-fit-scale={scale.toFixed(2)} style={{ transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "center" }}><SlideRoomContext.Provider value={room}>{children}</SlideRoomContext.Provider></div>
    </div>
  );
}

function StackImage({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <div role="note" className="text-[14px] font-bold" style={{ color: "var(--lc-subtext)" }}>Picture missing: {src}</div>;
  return <OptImage src={src} alt="" draggable={false} onError={() => setBroken(true)} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />;
}

/** Three things only: Quiz time, how many questions, Start. The beat's term,
 *  text and image are accepted but not printed (Suneet, 2026-11-10: no extra
 *  words on the quiz start). The question screens are unchanged. */
export function AssessmentIntro({ questionCount, onStart }: {
  term?: string; text?: string; image?: string; questionCount: number; onStart?: () => void;
}) {
  const count = `${questionCount} ${questionCount === 1 ? "Question" : "Questions"}`;
  return (
    <div data-assessment-intro="" className="absolute inset-0 flex items-center justify-center px-6 py-5 overflow-hidden">
      <div className="flex flex-col items-center text-center gap-2 rounded-3xl" style={{ width: "min(460px, 92%)", maxHeight: "100%", padding: "40px 36px 36px", background: "#ffffff", border: "2px solid #e2e8f0", boxShadow: "0 10px 28px rgba(15,23,42,0.08)" }}>
        <h3 className="font-extrabold leading-tight" style={{ fontSize: 36, color: "#1e293b" }}>Quiz time</h3>
        <p className="font-bold" style={{ fontSize: 24, color: "#64748b" }}>{count}</p>
        {onStart ? (
          <button type="button" data-testid="quiz-start" onClick={onStart}
            className="rounded-full font-extrabold press-bounce mt-4"
            style={{ minHeight: 56, padding: "0 44px", fontSize: 20, color: "#11111b", background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))", boxShadow: "0 6px 18px rgba(255,45,135,0.35)", border: "none" }}>
            Start →
          </button>
        ) : null}
      </div>
    </div>
  );
}
