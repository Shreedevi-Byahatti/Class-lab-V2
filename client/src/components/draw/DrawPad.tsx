/**
 * DrawPad — a kid's drawing pad, controlled by a stroke array.
 *
 * Strokes are arrays of 0..1 points (lib/trainer/raster `Stroke`), so the
 * SAME strokes rasterize identically in the browser and in node. Undo is
 * "drop the last stroke and redraw". Pointer handling is the iPad-correct
 * set proven on the trainer bench: only the primary pointer draws (a resting
 * palm is a second pointer), capture the pointer, and a cancelled or lost
 * pointer ends the stroke.
 */
import { useEffect, useRef, type PointerEvent as RPointerEvent } from "react";
import type { Stroke } from "@/lib/trainer/raster";

export const PAD_CANVAS = 200;
/** 12px on a 200px pad — the trainer bench's stroke, tuned for small hands. */
export const PAD_STROKE = 12;

export type DrawPadProps = {
  strokes: Stroke[];
  onChange: (strokes: Stroke[]) => void;
  /** called when a stroke BEGINS — the gate uses it to clear a stale guess */
  onStrokeStart?: () => void;
  strokeWidth?: number;
  ink?: string;
  disabled?: boolean;
  /** accessible name — "Draw a teaching example", "Draw a test" */
  label: string;
  placeholder?: string;
  /** css size of the pad; it stays square */
  size?: number | string;
  testId?: string;
  /** the empty pad's hint text; the default keeps the small pale hint other lessons use */
  placeholderStyle?: React.CSSProperties;
};

export function DrawPad({ strokes, onChange, onStrokeStart, strokeWidth = PAD_STROKE, ink = "#312b4d", disabled, label, placeholder = "✏️ draw here", size = "min(190px, 46%)", testId, placeholderStyle }: DrawPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const liveRef = useRef<Stroke | null>(null);

  const paint = (all: Stroke[]) => {
    const cv = canvasRef.current;
    const ctx = cv?.getContext("2d");
    if (!cv || !ctx) return;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, PAD_CANVAS, PAD_CANVAS);
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.strokeStyle = ink;
    ctx.lineWidth = strokeWidth;
    for (const s of all) {
      if (s.length === 0) continue;
      ctx.beginPath();
      ctx.moveTo(s[0][0] * PAD_CANVAS, s[0][1] * PAD_CANVAS);
      if (s.length === 1) ctx.lineTo(s[0][0] * PAD_CANVAS, s[0][1] * PAD_CANVAS);
      for (let i = 1; i < s.length; i++) ctx.lineTo(s[i][0] * PAD_CANVAS, s[i][1] * PAD_CANVAS);
      ctx.stroke();
    }
  };

  // redraw whenever the controlled strokes change (undo / clear / hydrate)
  useEffect(() => { paint(strokes); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [strokes, strokeWidth, ink]);

  const pos = (e: RPointerEvent<HTMLCanvasElement>): [number, number] => {
    const r = canvasRef.current!.getBoundingClientRect();
    return [
      Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)),
      Math.max(0, Math.min(1, (e.clientY - r.top) / r.height)),
    ];
  };

  const finish = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    const live = liveRef.current;
    liveRef.current = null;
    if (live && live.length) onChange([...strokes, live]);
  };

  return (
    <div style={{ position: "relative", width: size, minWidth: 150, flexShrink: 0 }} data-testid={testId}>
      <canvas
        ref={canvasRef}
        aria-label={label}
        width={PAD_CANVAS}
        height={PAD_CANVAS}
        className="w-full"
        style={{ aspectRatio: "1 / 1", height: "auto", borderRadius: 12, border: "2px solid #e0d7c2", touchAction: "none", cursor: disabled ? "default" : "crosshair", background: "#fff", opacity: disabled ? 0.6 : 1 }}
        onPointerDown={(e) => {
          if (disabled || !e.isPrimary || drawingRef.current) return;
          drawingRef.current = true;
          (e.target as HTMLElement).setPointerCapture(e.pointerId);
          const p = pos(e);
          liveRef.current = [p];
          onStrokeStart?.();
          paint([...strokes, liveRef.current]);
        }}
        onPointerMove={(e) => {
          if (!drawingRef.current || !e.isPrimary || !liveRef.current) return;
          liveRef.current.push(pos(e));
          paint([...strokes, liveRef.current]);
        }}
        onPointerUp={(e) => { if (e.isPrimary) finish(); }}
        onPointerCancel={finish}
        onLostPointerCapture={finish}
      />
      {strokes.length === 0 && !disabled && (
        <div aria-hidden style={{ position: "absolute", inset: 0, display: "grid", placeItems: "center", pointerEvents: "none", color: "#c6bda2", fontWeight: 800, fontSize: 13.5, ...placeholderStyle }}>{placeholder}</div>
      )}
    </div>
  );
}

/** Small pill buttons that belong under every pad: Undo · Clear. */
/** `vertical` stacks Undo over Clear, for a narrow board that sets them beside the pad. */
export function DrawPadControls({ strokes, onChange, disabled, vertical }: { strokes: Stroke[]; onChange: (s: Stroke[]) => void; disabled?: boolean; vertical?: boolean }) {
  const pill: React.CSSProperties = { minHeight: 44, minWidth: 72, padding: "0 14px", borderRadius: 999, fontWeight: 800, fontSize: 14, border: "2px solid #e0d7c2", background: "#fff", color: "#5b5372", cursor: "pointer" };
  const empty = strokes.length === 0 || !!disabled;
  return (
    <div className={`flex ${vertical ? "flex-col items-stretch" : "items-center"} gap-2`}>
      <button type="button" style={{ ...pill, opacity: empty ? 0.5 : 1 }} disabled={empty} onClick={() => onChange(strokes.slice(0, -1))} aria-label="Undo the last line">↩️ Undo</button>
      <button type="button" style={{ ...pill, opacity: empty ? 0.5 : 1 }} disabled={empty} onClick={() => onChange([])} aria-label="Clear the drawing">🧽 Clear</button>
    </div>
  );
}
