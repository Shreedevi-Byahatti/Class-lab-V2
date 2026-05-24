import { useEffect, useRef, useState } from "react";
import { useStore } from "@/store";

/**
 * Minimal pen-and-eraser whiteboard. Snap → PNG → addWhiteboardSnapshot in
 * the store, which auto-pastes the image into the current task's Notes so
 * the sketch shows up in the bottom panel without the student copy-pasting.
 *
 * Deliberately not Excalidraw — Excalidraw is 300KB+ and we just need pen,
 * color, eraser, clear, snap.
 */
const PALETTE = ["#cdd6f4", "#f38ba8", "#f9e2af", "#a6e3a1", "#89b4fa", "#cba6f7", "#fab387"] as const;
const STROKES = [2, 4, 8, 14] as const;

export function WhiteboardPanel({
  projectId,
  currentTaskId,
}: {
  projectId: string;
  currentTaskId?: string;
}) {
  const addSnapshot = useStore((s) => s.addWhiteboardSnapshot);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawing = useRef(false);
  const last = useRef<{ x: number; y: number } | null>(null);

  const [color, setColor] = useState<string>(PALETTE[0]);
  const [width, setWidth] = useState<number>(STROKES[1]);
  const [erasing, setErasing] = useState(false);
  const [flash, setFlash] = useState<string | null>(null);

  // Size canvas to its parent + handle DPR. Redraw a white-noop bg so the
  // PNG export has a clean canvas (transparent PNGs render badly in dark notes).
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const fit = () => {
      const rect = c.parentElement!.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;
      c.width = Math.floor(rect.width * dpr);
      c.height = Math.floor(rect.height * dpr);
      c.style.width = `${rect.width}px`;
      c.style.height = `${rect.height}px`;
      const ctx = c.getContext("2d")!;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#11111b";
      ctx.fillRect(0, 0, rect.width, rect.height);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(c.parentElement!);
    return () => ro.disconnect();
  }, []);

  function pos(ev: React.PointerEvent) {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    return { x: ev.clientX - r.left, y: ev.clientY - r.top };
  }

  function onDown(ev: React.PointerEvent) {
    drawing.current = true;
    last.current = pos(ev);
    (ev.target as Element).setPointerCapture(ev.pointerId);
  }
  function onMove(ev: React.PointerEvent) {
    if (!drawing.current || !last.current) return;
    const p = pos(ev);
    const ctx = canvasRef.current!.getContext("2d")!;
    ctx.strokeStyle = erasing ? "#11111b" : color;
    ctx.lineWidth = erasing ? width * 3 : width;
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(last.current.x, last.current.y);
    ctx.lineTo(p.x, p.y);
    ctx.stroke();
    last.current = p;
  }
  function onUp() {
    drawing.current = false;
    last.current = null;
  }

  function clear() {
    const c = canvasRef.current!;
    const r = c.getBoundingClientRect();
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#11111b";
    ctx.fillRect(0, 0, r.width, r.height);
  }

  async function snap() {
    const c = canvasRef.current!;
    const dataUrl = c.toDataURL("image/png");
    setFlash("📸 Saving…");
    try {
      await addSnapshot(projectId, dataUrl, currentTaskId);
      setFlash(currentTaskId ? "📸 Saved to Notes" : "📸 Saved");
    } catch {
      setFlash("📸 Save failed");
    }
    setTimeout(() => setFlash(null), 1800);
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col" style={{ background: "var(--ctp-base)" }}>
      {/* Toolbar */}
      <div
        className="px-3 py-2 flex items-center gap-2 flex-wrap shrink-0"
        style={{ borderBottom: "1px solid var(--ctp-surface0)", backgroundColor: "var(--ctp-mantle)" }}
      >
        <span className="text-[10px] uppercase tracking-wider font-extrabold" style={{ color: "var(--ctp-subtext0)" }}>
          🎨 LabBoard
        </span>
        <span className="w-px h-4" style={{ background: "var(--ctp-surface0)" }} />

        {/* Color picker */}
        <div className="flex items-center gap-1">
          {PALETTE.map((c) => (
            <button
              key={c}
              onClick={() => { setColor(c); setErasing(false); }}
              className="w-5 h-5 rounded-full transition-transform"
              style={{
                background: c,
                outline: !erasing && color === c ? "2px solid var(--ctp-text)" : "1px solid var(--ctp-surface0)",
                outlineOffset: 1,
                transform: !erasing && color === c ? "scale(1.15)" : "none",
              }}
              aria-label={`Color ${c}`}
            />
          ))}
        </div>

        {/* Stroke width */}
        <div className="flex items-center gap-1">
          {STROKES.map((w) => (
            <button
              key={w}
              onClick={() => setWidth(w)}
              className="w-7 h-6 rounded flex items-center justify-center transition-colors"
              style={{
                background: width === w ? "var(--ctp-surface0)" : "transparent",
              }}
              aria-label={`Stroke ${w}px`}
            >
              <span
                className="rounded-full"
                style={{
                  background: "var(--ctp-text)",
                  width: w + 2,
                  height: w + 2,
                }}
              />
            </button>
          ))}
        </div>

        <button
          onClick={() => setErasing((v) => !v)}
          className="text-[11px] px-2 py-1 rounded font-semibold transition-colors"
          style={{
            background: erasing ? "var(--snap-yellow)" : "transparent",
            color: erasing ? "#11111b" : "var(--ctp-subtext0)",
            border: "1px solid var(--ctp-surface0)",
          }}
        >
          🩹 Eraser
        </button>

        <div className="flex-1" />

        {flash && (
          <span className="text-[11px] font-semibold animate-fade-in" style={{ color: "var(--ctp-green)" }}>
            {flash}
          </span>
        )}
        <button
          onClick={clear}
          className="text-[11px] px-2 py-1 rounded font-semibold transition-colors"
          style={{ color: "var(--ctp-subtext0)" }}
          onMouseEnter={(e) => { e.currentTarget.style.background = "var(--ctp-surface0)"; e.currentTarget.style.color = "var(--ctp-text)"; }}
          onMouseLeave={(e) => { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = "var(--ctp-subtext0)"; }}
        >
          ↺ Clear
        </button>
        <button
          onClick={snap}
          className="text-[11px] px-3 py-1 rounded-full font-extrabold transition-all press-bounce"
          style={{
            background: "linear-gradient(135deg, var(--snap-pink), var(--snap-yellow))",
            color: "#11111b",
            boxShadow: "0 4px 12px rgba(255,45,135,0.35)",
          }}
          title={currentTaskId ? "Save snapshot to this step's Notes" : "Save snapshot"}
        >
          📸 Snap
        </button>
      </div>

      {/* Canvas */}
      <div className="flex-1 min-h-0 relative">
        <canvas
          ref={canvasRef}
          onPointerDown={onDown}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerLeave={onUp}
          className="absolute inset-0 cursor-crosshair"
          style={{ touchAction: "none" }}
        />
      </div>
    </div>
  );
}
