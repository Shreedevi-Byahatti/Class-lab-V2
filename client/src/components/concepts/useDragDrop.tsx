/**
 * useDragDrop: the drag-and-drop engine for ActivityFrame activities whose
 * pieces sit on the stage and whose drop places sit in the frame's bottom
 * answer bar (ActivityFrame `options`), so the two live in different parts of
 * the page. DragMatch keeps its own copy of the same rules for its
 * targets-above-pieces layout.
 *
 *   - pointer events: a mouse and a finger both drag; the copy under the
 *     finger lives on <body> (a transformed panel would offset it)
 *   - a tap on a piece picks it up, a tap on a drop place puts it there
 *     (a child who cannot drag still finishes), keyboard Enter/Space too
 *   - a cancelled pointer drops nothing
 *   - until the first touch, a pointing hand glides from the first piece to
 *     the GAP between the first two drop places: shown, not told, and never
 *     onto a place, so it gives no answer away. With ONE drop place every
 *     piece belongs there, so it glides right into it
 */
import { forwardRef, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Drag = { id: string; x: number; y: number; sx: number; sy: number; dx: number; dy: number; w: number; moved: boolean };

export function useDragDrop({ onDrop, demoPiece, onMiss }: { onDrop: (pieceId: string, targetId: string) => void; demoPiece?: string | null;
  /** a piece was dragged and let go outside every drop place: say where to drop it */
  onMiss?: () => void }) {
  const slots = useRef<Record<string, HTMLElement | null>>({});
  const pieces = useRef<Record<string, HTMLElement | null>>({});
  const [drag, setDrag] = useState<Drag | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const drop = useRef(onDrop);
  drop.current = onDrop;
  const miss = useRef(onMiss);
  miss.current = onMiss;

  const targetAt = (x: number, y: number) => {
    for (const [id, el] of Object.entries(slots.current)) {
      const r = el?.getBoundingClientRect();
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return id;
    }
    return null;
  };

  useEffect(() => {
    if (!drag) return;
    const move = (e: PointerEvent) => {
      setDrag((d) => (d ? { ...d, x: e.clientX, y: e.clientY, moved: d.moved || Math.hypot(e.clientX - d.sx, e.clientY - d.sy) > 6 } : d));
      setOver(targetAt(e.clientX, e.clientY));
    };
    const up = (e: PointerEvent) => {
      const t = targetAt(e.clientX, e.clientY);
      const d = drag;
      setDrag(null); setOver(null);
      if (t) { setPicked(null); drop.current(d.id, t); }
      else if (!d.moved) setPicked((p) => (p === d.id ? null : d.id));
      else miss.current?.();
    };
    const cancel = () => { setDrag(null); setOver(null); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    window.addEventListener("pointercancel", cancel, { once: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
  }, [drag?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const placeAt = (targetId: string) => { if (picked) { const p = picked; setPicked(null); drop.current(p, targetId); } };

  /** Spread onto a piece (the thing to drag). */
  const piece = (id: string, label: string) => ({
    ref: (el: HTMLElement | null) => { pieces.current[id] = el; },
    "data-drag-piece": id,
    role: "button",
    tabIndex: 0,
    "aria-label": `Drag ${label}`,
    "aria-pressed": picked === id,
    onPointerDown: (e: React.PointerEvent<HTMLElement>) => {
      e.preventDefault(); setTouched(true);
      const r = e.currentTarget.getBoundingClientRect();
      setDrag({ id, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, moved: false });
    },
    onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); setTouched(true); setPicked(id); } },
    style: { cursor: "grab", touchAction: "none", opacity: drag?.id === id ? 0.3 : 1, outline: picked === id ? "3px solid #1e293b" : "none", outlineOffset: 4 } as CSSProperties,
  });
  /** Spread onto a drop place. */
  const target = (id: string, label: string) => ({
    ref: (el: HTMLElement | null) => { slots.current[id] = el; },
    "data-drop-slot": id,
    role: "button",
    tabIndex: 0,
    "aria-label": `Drop place for ${label}`,
    onClick: () => placeAt(id),
    onKeyDown: (e: React.KeyboardEvent) => { if ((e.key === "Enter" || e.key === " ") && picked) { e.preventDefault(); placeAt(id); } },
  });
  /** The copy under the finger: render it once anywhere, with the dragged piece's look. */
  const ghost = (render: (id: string) => ReactNode) => drag ? createPortal(
    <div data-drag-ghost="" aria-hidden style={{ position: "fixed", left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w, pointerEvents: "none", zIndex: 1000, transform: "rotate(-3deg) scale(1.05)", transformOrigin: `${drag.dx}px ${drag.dy}px`, filter: "drop-shadow(0 10px 18px rgba(15,23,42,0.25))" }}>
      {render(drag.id)}
    </div>, document.body) : null;

  // the demo: from the first piece to the gap between the first two drop places
  // drawn inside the activity frame (not on <body>), so a hidden lesson tab hides it too
  const [demo, setDemo] = useState<{ x: number; y: number; dx: number; dy: number; host: HTMLElement } | null>(null);
  const showDemo = !touched && !drag && !!demoPiece;
  useLayoutEffect(() => {
    if (!showDemo || !demoPiece) { setDemo(null); return; }
    const measure = () => {
      const el = pieces.current[demoPiece];
      const host = el?.closest("[data-activity-frame]") as HTMLElement | null;
      const p = el?.getBoundingClientRect();
      const h = host?.getBoundingClientRect();
      const rects = Object.values(slots.current).map((el) => el?.getBoundingClientRect()).filter((r): r is DOMRect => !!r).sort((a, b) => a.left - b.left);
      if (!p || !h || !host || !rects.length) return;
      const ex = rects.length > 1 ? (rects[0].right + rects[1].left) / 2 : rects[0].left + rects[0].width / 2;
      // one drop place: every piece belongs there, so the demo goes right into it
      const ey = rects[0].top + rects[0].height / 2;
      const cx = p.left + p.width / 2, cy = p.top + p.height / 2;
      setDemo({ x: cx - h.left, y: cy - h.top, dx: ex - cx, dy: ey - cy, host });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    return () => ro.disconnect();
  }, [showDemo, demoPiece]);
  const demoNode = showDemo && demo ? createPortal(
    <div data-drag-demo="" aria-hidden style={{ position: "absolute", left: demo.x - 50, top: demo.y - 34, width: 100, height: 68, pointerEvents: "none", zIndex: 40,
      ["--dx" as string]: `${demo.dx}px`, ["--dy" as string]: `${demo.dy}px`, animation: "dragdrop-demo 2.8s ease-in-out infinite" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 16, border: "3px dashed #64748b", background: "rgba(241,245,249,0.85)" }} />
      <span style={{ position: "absolute", right: -8, bottom: -26, fontSize: 34 }}>👆</span>
      <style>{`@keyframes dragdrop-demo{0%{transform:translate(0,0);opacity:0}12%{transform:translate(0,-6px);opacity:1}62%{transform:translate(var(--dx),var(--dy));opacity:1}80%{transform:translate(var(--dx),var(--dy));opacity:0}100%{transform:translate(var(--dx),var(--dy));opacity:0}}@media (prefers-reduced-motion: reduce){[data-drag-demo]{animation-duration:5.6s!important}}`}</style>
    </div>, demo.host) : null;

  return { piece, target, ghost, demo: demoNode, over, picked, dragging: drag?.id ?? null };
}

/** A drop place on the activity display (layer 3): a labelled tray that shows what was put in it.
 *  The things to drag are the options, in the answer bar below it (layer 4). */
// forwardRef: the hook's `target()` hands a ref that must reach the DOM box (a
// plain component would drop it, and the box would never register as a drop place)
/** `compact`: a smaller box, for a board that also shows a picture AI's examples beside the boxes. */
type DropBoxProps = { icon: string; label: string; hot?: boolean; holding?: boolean; children?: ReactNode; compact?: boolean } & Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & { "data-drop-slot"?: string };
export const DropBox = forwardRef<HTMLDivElement, DropBoxProps>(function DropBox({ icon, label, hot, holding, children, compact, ...props }, ref) {
  return (
    <div {...props} ref={ref} className="flex flex-col items-center justify-center gap-1.5 rounded-2xl transition-colors"
      style={{ width: compact ? "min(280px, 24vw)" : "min(360px, 40vw)", minHeight: compact ? "min(130px, 17vh)" : "min(200px, 25vh)", padding: compact ? "10px 14px" : "14px 16px", border: `3px ${hot ? "solid" : "dashed"} ${hot ? "#1e293b" : holding ? "#10b981" : "#94a3b8"}`, background: hot ? "#f1f5f9" : holding ? "#ecfdf5" : "#f8fafc", cursor: "pointer" }}>
      <span className="inline-flex items-center gap-2 font-extrabold" style={{ fontSize: 18, color: "#1e293b" }}><span aria-hidden style={{ fontSize: 24 }}>{icon}</span>{label}</span>
      <span className="flex flex-wrap items-center justify-center gap-2.5" style={{ minHeight: compact ? "min(70px, 9vh)" : "min(110px, 12vh)" }}>{children}</span>
    </div>
  );
});

/** The drop place for a NAME, right under the drawing it names (layer 3). */
/** `width`: 200 by default; a narrow board (a column beside other things) passes less. */
type NameSlotProps = { hot?: boolean; holding?: ReactNode; text?: string; width?: number | string } & Omit<React.HTMLAttributes<HTMLDivElement>, "children"> & { "data-drop-slot"?: string };
export const NameSlot = forwardRef<HTMLDivElement, NameSlotProps>(function NameSlot({ hot, holding, text = "Drop the name here", width = 200, ...props }, ref) {
  return (
    <div {...props} ref={ref} className="grid place-items-center rounded-2xl transition-colors"
      style={{ width, height: 84, padding: 8, border: `3px ${hot || holding ? "solid" : "dashed"} ${hot ? "#1e293b" : holding ? "#10b981" : "#94a3b8"}`, background: hot ? "#f1f5f9" : holding ? "#ecfdf5" : "#ffffff", cursor: "pointer" }}>
      {holding ?? <span className="font-bold" style={{ fontSize: 16, color: "#94a3b8" }}>{text}</span>}
    </div>
  );
});

/** The place an option leaves once it is used, so nothing moves under the child's finger. */
export function UsedSpot({ width, height }: { width: number | string; height: number | string }) {
  return <span aria-hidden className="rounded-2xl" style={{ width, height, border: "3px dashed #e2e8f0" }} />;
}
