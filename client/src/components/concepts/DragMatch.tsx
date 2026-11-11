/**
 * DragMatch: the one drag-and-drop template for Grades 1-2 activities. It sits
 * inside ActivityFrame's stage.
 *
 *   targets   side by side across the top (a drawing, a tray, a picture), each
 *             with its own drop place right under it
 *   pieces    the things to drag (name tags, cards), in a row below
 *
 * Drag a piece onto a target's drop place. Pointer events, so a mouse and a
 * finger both work; a tap on a piece then a tap on a drop place does the same
 * (a child who cannot drag still finishes). Until the child touches a piece, a
 * faded copy of the first piece and a pointing hand glide from the row up
 * between the drop places, on a loop: the how-to is shown, not written, and it
 * aims between the targets so it never gives an answer away.
 * The parent decides what is right
 * and keeps what is placed, so the same template runs a match (one piece per
 * target) or a sort (several pieces per target).
 */
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

export type DragTarget = { id: string; label: string; render: ReactNode };
export type DragPiece = { id: string; label: string; render: ReactNode };

const INK = "#1e293b";

export function DragMatch({ targets, pieces, placed, onDrop, renderPlaced, slotText = "Drop it here", slotWidth = 220, slotHeight = 72 }: {
  targets: DragTarget[];
  pieces: DragPiece[];
  /** pieceId → targetId, for pieces already placed (they leave the row) */
  placed: Record<string, string>;
  /** a piece was dropped on a target: the parent says yes (keeps it) or no */
  onDrop: (pieceId: string, targetId: string) => void;
  /** how a placed piece shows inside its drop place */
  renderPlaced?: (piece: DragPiece, target: DragTarget) => ReactNode;
  slotText?: string;
  /** a sort holds several pieces per target: give the drop place room */
  slotWidth?: number;
  slotHeight?: number;
}) {
  const slots = useRef<Record<string, HTMLDivElement | null>>({});
  const [drag, setDrag] = useState<{ id: string; x: number; y: number; sx: number; sy: number; dx: number; dy: number; w: number; moved: boolean } | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const firstPiece = useRef<HTMLDivElement | null>(null);
  const bank = useRef<HTMLDivElement>(null);
  const [demo, setDemo] = useState<{ x: number; y: number; w: number; h: number; dx: number; dy: number; big: boolean } | null>(null);

  const targetAt = (x: number, y: number) => {
    for (const t of targets) {
      const r = slots.current[t.id]?.getBoundingClientRect();
      if (r && x >= r.left && x <= r.right && y >= r.top && y <= r.bottom) return t.id;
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
      setDrag(null);
      setOver(null);
      if (t) { setPicked(null); onDrop(d.id, t); }
      else if (!d.moved) setPicked((p) => (p === d.id ? null : d.id)); // a tap picks the piece up
    };
    const cancel = () => { setDrag(null); setOver(null); };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
    window.addEventListener("pointercancel", cancel, { once: true });
    return () => { window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", cancel); };
  }, [drag?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  const loose = pieces.filter((p) => !placed[p.id]);
  const dragged = drag ? pieces.find((p) => p.id === drag.id) : null;
  const showDemo = !touched && !drag && Object.keys(placed).length === 0 && loose.length > 0;

  // where the demo starts (the first piece) and ends (between the drop places)
  useLayoutEffect(() => {
    if (!showDemo) return;
    const measure = () => {
      const b = box.current?.getBoundingClientRect();
      const p = firstPiece.current?.getBoundingClientRect();
      const rects = targets.map((t) => slots.current[t.id]?.getBoundingClientRect()).filter((r): r is DOMRect => !!r);
      if (!b || !p || !rects.length) return;
      // aim at the GAP between the first two drop places (or above a lone one): never
      // onto a target, so the demo can neither give an answer away nor show a wrong one
      const ex = rects.length > 1 ? (rects[0].right + rects[1].left) / 2 : rects[0].left + rects[0].width / 2;
      const ey = rects.length > 1 ? rects[0].top + rects[0].height / 2 : rects[0].top - 24;
      // a big piece (a card) demos as a small dashed outline from its centre, so the
      // moving copy never sits on top of the real card; a small tag demos as itself.
      // With ONE target the first tag would glide onto the only drop place, which
      // gives the answer (or a wrong one) away, so a lone target always gets the outline.
      const big = p.width > 240 || p.height > 110 || rects.length === 1;
      const w = big ? 150 : p.width, h = big ? 64 : p.height;
      // a lone target's demo starts BELOW the row of tags, never on one of them: on
      // the first tag it greys that tag out and points at it (G6-8 L2 critique P1-2)
      const k = bank.current?.getBoundingClientRect();
      const lone = rects.length === 1 && k;
      const cx = lone ? k.left + k.width / 2 : p.left + p.width / 2, cy = lone ? k.bottom + h / 2 + 12 : p.top + p.height / 2;
      setDemo({ x: cx - w / 2 - b.left, y: cy - h / 2 - b.top, w, h, dx: ex - cx, dy: ey - cy, big });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (box.current) ro.observe(box.current);
    return () => ro.disconnect();
  }, [showDemo, targets.length, loose.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div ref={box} data-drag-match="" className="relative w-full flex flex-col items-center gap-8 select-none" style={{ touchAction: "none" }}>
      {/* columns shrink with the board (never past its edges), up to slotWidth each */}
      <div className="grid w-full justify-center" style={{ gap: "clamp(16px, 3vw, 40px)", gridTemplateColumns: `repeat(${targets.length}, minmax(0, ${slotWidth}px))` }}>
        {targets.map((t) => {
          const inHere = pieces.filter((p) => placed[p.id] === t.id);
          const hot = over === t.id || (!!picked && !drag);
          return (
            <div key={t.id} className="flex flex-col items-center gap-3 min-w-0">
              {t.render}
              <div ref={(el) => { slots.current[t.id] = el; }} data-drop-slot={t.id} role="button" tabIndex={0} aria-label={`Drop place for ${t.label}`}
                onClick={() => { if (picked) { const p = picked; setPicked(null); onDrop(p, t.id); } }}
                onKeyDown={(e) => { if ((e.key === "Enter" || e.key === " ") && picked) { e.preventDefault(); const p = picked; setPicked(null); onDrop(p, t.id); } }}
                className="flex flex-wrap items-center justify-center gap-2.5 rounded-2xl transition-colors"
                style={{ width: "100%", maxWidth: slotWidth, minHeight: slotHeight, padding: 10, border: inHere.length ? "3px solid #10b981" : `3px dashed ${over === t.id ? INK : "#94a3b8"}`, background: inHere.length ? "#ecfdf5" : over === t.id ? "#f1f5f9" : hot ? "#f8fafc" : "#ffffff", cursor: picked ? "pointer" : "default" }}>
                {inHere.length
                  ? inHere.map((p) => <span key={p.id}>{renderPlaced ? renderPlaced(p, t) : p.render}</span>)
                  : <span className="font-bold" style={{ fontSize: 16, color: "#94a3b8" }}>{slotText}</span>}
              </div>
            </div>
          );
        })}
      </div>
      <div ref={bank} data-drag-bank="" className="flex flex-wrap justify-center gap-4" style={{ minHeight: 64 }}>
        {loose.map((p, i) => {
          const lifted = drag?.id === p.id;
          return (
            <div key={p.id} ref={i === 0 ? (el) => { firstPiece.current = el; } : undefined} data-drag-piece={p.id} role="button" tabIndex={0} aria-label={`Drag ${p.label}`} aria-pressed={picked === p.id}
              onPointerDown={(e) => { e.preventDefault(); setTouched(true); const r = e.currentTarget.getBoundingClientRect(); setDrag({ id: p.id, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, moved: false }); }}
              onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { setTouched(true); setPicked(p.id); } }}
              className="rounded-2xl"
              style={{ cursor: "grab", opacity: lifted ? 0.3 : 1, outline: picked === p.id ? `3px solid ${INK}` : "none", outlineOffset: 3 }}>
              {p.render}
            </div>
          );
        })}
      </div>
      {showDemo && demo && loose[0] ? (
        <div data-drag-demo="" aria-hidden style={{ position: "absolute", left: demo.x, top: demo.y, width: demo.w, height: demo.h, pointerEvents: "none", zIndex: 5,
          ["--dx" as string]: `${demo.dx}px`, ["--dy" as string]: `${demo.dy}px`, animation: "dragmatch-demo 2.8s ease-in-out infinite" }}>
          {demo.big
            ? <div style={{ width: "100%", height: "100%", borderRadius: 16, border: "3px dashed #64748b", background: "rgba(241,245,249,0.85)" }} />
            : <div style={{ opacity: 0.7, transform: "rotate(-3deg)" }}>{loose[0].render}</div>}
          <span style={{ position: "absolute", right: -8, bottom: -26, fontSize: 34 }}>👆</span>
          <style>{`@keyframes dragmatch-demo{0%{transform:translate(0,0);opacity:0}12%{transform:translate(0,-6px);opacity:1}62%{transform:translate(var(--dx),var(--dy));opacity:1}80%{transform:translate(var(--dx),var(--dy));opacity:0}100%{transform:translate(var(--dx),var(--dy));opacity:0}}@media (prefers-reduced-motion: reduce){[data-drag-demo]{animation-duration:5.6s!important}}`}</style>
        </div>
      ) : null}
      {/* the copy under the finger lives on <body>: a transformed lesson panel would
          otherwise shift a position:fixed element away from the pointer */}
      {drag && dragged ? createPortal(
        <div data-drag-ghost="" aria-hidden style={{ position: "fixed", left: drag.x - drag.dx, top: drag.y - drag.dy, width: drag.w, pointerEvents: "none", zIndex: 1000, transform: "rotate(-3deg) scale(1.06)", transformOrigin: `${drag.dx}px ${drag.dy}px`, filter: "drop-shadow(0 10px 18px rgba(15,23,42,0.25))" }}>
          {dragged.render}
        </div>, document.body) : null}
    </div>
  );
}

/** A name tag piece: big, sentence case, easy to grab. */
export function TagPiece({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-2 rounded-2xl font-extrabold" style={{ minHeight: 52, padding: "0 22px", fontSize: 18, color: "#713f12", background: "#fde68a", border: "3px solid #eab308", boxShadow: "0 3px 0 #ca8a04" }}>
      <span aria-hidden style={{ fontSize: 16 }}>🏷️</span>{text}
    </span>
  );
}
