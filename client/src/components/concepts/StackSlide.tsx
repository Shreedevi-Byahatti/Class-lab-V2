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
    <div data-stack-slide="" data-revealed={revealed ? "true" : "false"} className="absolute inset-0 flex flex-col items-center text-center gap-2 px-6 pt-4 pb-3 overflow-hidden">
      {term ? (
        <h3 className="font-extrabold leading-tight shrink-0" style={{ fontSize: 24, color: accent ?? "var(--lc-current)", textWrap: "balance" }}>{term}</h3>
      ) : null}
      {lines.line ? (
        <p data-stack-line="" className="font-semibold shrink-0" style={{ maxWidth: 680, fontSize: 18, lineHeight: 1.4, color: "var(--lc-ink)", textWrap: "balance", whiteSpace: "pre-line" }}>{lines.line}</p>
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
          <div role="note" className="text-[13px] font-bold" style={{ color: "var(--lc-subtext)" }}>Picture missing: {visual.diagram}</div>
        ) : null}
      </div>
      {/* the teacher-held reveal lives IN the board, under the picture it
          changes: a quiet pill, never the footer's action button, so Learn
          never looks like Studio's "run the AI" (Next waits for it) */}
      {reveal && !revealed && onReveal ? (
        <button type="button" data-testid="stack-reveal" onClick={onReveal}
          className="shrink-0 rounded-full font-extrabold press-bounce whitespace-nowrap"
          style={{ minHeight: 44, padding: "0 22px", fontSize: 16, color: "#5b21b6", background: "#ffffff", border: "2px solid #c4b5fd", boxShadow: "0 2px 0 #ddd6fe" }}>
          👀 {reveal.label ?? "Show me"}
        </button>
      ) : null}
      {lines.band ? (
        <p data-stack-reveal="" className="font-extrabold shrink-0 rounded-xl px-4 py-1.5" style={{ maxWidth: 680, fontSize: 16, lineHeight: 1.45, color: "#4c1d95", background: "#ede4ff", whiteSpace: "pre-line" }}>{lines.band}</p>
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
  useLayoutEffect(() => {
    const b = box.current, i = inner.current;
    if (!b || !i) return;
    const fit = () => {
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
    <div ref={box} data-figure={figure} className="h-full w-full flex items-center justify-center overflow-hidden" style={{ maxWidth }}>
      <div ref={inner} data-fit-scale={scale.toFixed(2)} style={{ transform: scale < 1 ? `scale(${scale})` : undefined, transformOrigin: "center" }}>{children}</div>
    </div>
  );
}

function StackImage({ src }: { src: string }) {
  const [broken, setBroken] = useState(false);
  if (broken) return <div role="note" className="text-[13px] font-bold" style={{ color: "var(--lc-subtext)" }}>Picture missing: {src}</div>;
  return <OptImage src={src} alt="" draggable={false} onError={() => setBroken(true)} style={{ maxWidth: "100%", maxHeight: "100%", objectFit: "contain" }} />;
}

export function AssessmentIntro({ term, text, image, questionCount }: {
  term?: string; text?: string; image?: string; questionCount: number;
}) {
  return (
    // one card that owns the stage: a checkpoint is announced, not whispered
    <div data-assessment-intro="" className="absolute inset-0 flex items-center justify-center px-6 py-5 overflow-hidden">
      <div className="flex flex-col items-center text-center gap-4 rounded-3xl" style={{ width: "min(720px, 92%)", maxHeight: "100%", padding: "32px 36px", background: "#ffffff", border: "2px solid #cdb8f6", boxShadow: "0 12px 32px rgba(109,40,217,0.14)" }}>
        <span className="font-extrabold uppercase rounded-full px-4 py-1.5" style={{ fontSize: 14, letterSpacing: "0.08em", color: "#ffffff", background: "#6d28d9" }}>
          Quiz check
        </span>
        {term ? <h3 className="font-extrabold leading-tight" style={{ fontSize: 34, color: "#4c1d95", textWrap: "balance" }}>{term}</h3> : null}
        {image ? <OptImage src={image} alt="" draggable={false} style={{ maxWidth: "100%", maxHeight: 260, objectFit: "contain" }} /> : null}
        {text ? <p className="font-semibold" style={{ maxWidth: 600, fontSize: 20, lineHeight: 1.5, color: "#3b2a63", textWrap: "balance", whiteSpace: "pre-line" }}>{text}</p> : null}
        {/* one numbered mark per question: how long the check is, at a glance */}
        <div className="flex items-center gap-2" aria-label={`${questionCount} ${questionCount === 1 ? "question" : "questions"}`}>
          {Array.from({ length: questionCount }, (_, i) => (
            <span key={i} className="rounded-full flex items-center justify-center font-extrabold" style={{ width: 36, height: 36, fontSize: 16, color: "#4c1d95", background: "#ede4ff", border: "2px solid #cdb8f6" }}>{i + 1}</span>
          ))}
          <span className="font-bold ml-1" style={{ fontSize: 15, color: "#5b4a86" }}>{questionCount === 1 ? "question" : "questions"}</span>
        </div>
      </div>
    </div>
  );
}
