/**
 * dragCore: the one pointer-drag engine behind useDragDrop and DragMatch (Grades 1-2 boards).
 *
 * Rebuilt 2026-11-12 after Suneet's "your drag and drop is very random". The old engine read a
 * stale copy of the drag on release (its effect ran once per drag), so `moved` was always false:
 * a drag that missed every drop place silently became a "pick", no hint showed, and the next tap
 * on ANY box dropped it there. It also started a drag on every touch and judged the drop by the
 * fingertip, not the piece. The rules now follow dnd-kit's defaults plus what Adhyayan
 * (learning-dashboard-fe) leaves out:
 *
 *   - activation: a press becomes a drag only after it moves ACTIVATE px; until then nothing
 *     dims or lifts, and a release is a TAP (picks the piece up for tap-to-place)
 *   - one owner: only the pointer that pressed moves or drops the piece (a palm or a second
 *     finger is ignored), and live drag state is read from a ref, never a stale render
 *   - collision: the drop place the dragged piece overlaps most, by at least MIN_OVERLAP of the
 *     smaller of the two; else the drop place under the fingertip; else a miss
 *   - a miss slides the copy home (RETURN_MS) and calls onMiss; Escape cancels a drag
 *   - while dragging, the scrolling board (the activity frame) scrolls near its edges
 *   - the copy under the finger moves by direct style writes: the board re-renders only when the
 *     drag starts or ends or the hovered drop place changes, not on every pixel
 */
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { createPortal } from "react-dom";

const ACTIVATE = 6;
const MIN_OVERLAP = 0.25;
const RETURN_MS = 180;
const EDGE = 48;

type Press = {
  id: string; pointerId: number; sx: number; sy: number; x: number; y: number;
  /** the grab point inside the piece, and the piece's size and home */
  dx: number; dy: number; w: number; h: number; ox: number; oy: number;
  active: boolean; scroller: HTMLElement | null;
};
type Home = { id: string; x: number; y: number; ox: number; oy: number; w: number; dx: number; dy: number };

export function useDragCore({ slots, onDrop, onMiss }: {
  /** the drop places, by id (the caller keeps the refs) */
  slots: React.MutableRefObject<Record<string, HTMLElement | null>>;
  onDrop: (pieceId: string, targetId: string) => void;
  onMiss?: () => void;
}) {
  const press = useRef<Press | null>(null);
  const [active, setActive] = useState<string | null>(null);
  const [over, setOver] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [home, setHome] = useState<Home | null>(null);
  const ghostEl = useRef<HTMLDivElement | null>(null);
  const cb = useRef({ onDrop, onMiss });
  cb.current = { onDrop, onMiss };

  useEffect(() => {
    const hit = (p: Press) => {
      const L = p.x - p.dx, T = p.y - p.dy, R = L + p.w, B = T + p.h;
      let best: string | null = null, bestRatio = 0, under: string | null = null;
      for (const [id, el] of Object.entries(slots.current)) {
        const r = el?.getBoundingClientRect();
        if (!r || !r.width || !r.height) continue;
        const a = Math.max(0, Math.min(R, r.right) - Math.max(L, r.left)) * Math.max(0, Math.min(B, r.bottom) - Math.max(T, r.top));
        const ratio = a / Math.min(p.w * p.h, r.width * r.height);
        if (ratio > bestRatio) { bestRatio = ratio; best = id; }
        if (p.x >= r.left && p.x <= r.right && p.y >= r.top && p.y <= r.bottom) under = id;
      }
      return bestRatio >= MIN_OVERLAP ? best : under;
    };
    const place = (p: Press) => {
      const g = ghostEl.current;
      if (g) { g.style.left = `${p.x - p.dx}px`; g.style.top = `${p.y - p.dy}px`; }
    };
    const scroll = (p: Press) => {
      const s = p.scroller;
      if (!s || s.scrollHeight <= s.clientHeight) return;
      const r = s.getBoundingClientRect();
      if (p.y < r.top + EDGE) s.scrollTop -= 12;
      else if (p.y > r.bottom - EDGE) s.scrollTop += 12;
    };
    const goHome = (p: Press) => setHome({ id: p.id, x: p.x - p.dx, y: p.y - p.dy, ox: p.ox, oy: p.oy, w: p.w, dx: p.dx, dy: p.dy });
    const move = (e: PointerEvent) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pointerId) return;
      p.x = e.clientX; p.y = e.clientY;
      if (!p.active) {
        if (Math.hypot(p.x - p.sx, p.y - p.sy) < ACTIVATE) return;
        p.active = true; setPicked(null); setActive(p.id);
      }
      place(p); scroll(p);
      setOver(hit(p));
    };
    const up = (e: PointerEvent) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pointerId) return;
      press.current = null;
      if (!p.active) { setPicked((cur) => (cur === p.id ? null : p.id)); return; }
      const t = hit(p);
      setActive(null); setOver(null);
      if (t) { setPicked(null); cb.current.onDrop(p.id, t); }
      else { goHome(p); cb.current.onMiss?.(); }
    };
    const cancel = (e: PointerEvent) => {
      const p = press.current;
      if (!p || e.pointerId !== p.pointerId) return;
      press.current = null; setActive(null); setOver(null);
      if (p.active) goHome(p);
    };
    const key = (e: KeyboardEvent) => {
      const p = press.current;
      if (e.key !== "Escape" || !p?.active) return;
      press.current = null; setActive(null); setOver(null); goHome(p);
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("keydown", key);
    return () => {
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel); window.removeEventListener("keydown", key);
    };
  }, [slots]);

  /** onPointerDown for a piece. One drag at a time: a second press while one is held is ignored. */
  const start = (e: React.PointerEvent<HTMLElement>, id: string) => {
    if (press.current || (e.pointerType === "mouse" && e.button !== 0)) return;
    e.preventDefault();
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    press.current = {
      id, pointerId: e.pointerId, sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY,
      dx: e.clientX - r.left, dy: e.clientY - r.top, w: r.width, h: r.height, ox: r.left, oy: r.top,
      active: false, scroller: el.closest("[data-activity-frame]") as HTMLElement | null,
    };
    try { el.setPointerCapture(e.pointerId); } catch { /* an old browser: the window listeners still see it */ }
  };

  // a missed piece slides back to where it came from, then the copy goes
  const homeEl = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    if (!home) return;
    const g = homeEl.current;
    const raf = requestAnimationFrame(() => { if (g) { g.style.left = `${home.ox}px`; g.style.top = `${home.oy}px`; g.style.opacity = "0.6"; } });
    const t = window.setTimeout(() => setHome(null), RETURN_MS + 20);
    return () => { cancelAnimationFrame(raf); window.clearTimeout(t); };
  }, [home]);

  /** The copy under the finger (and the one sliding home): render it once anywhere. */
  const ghost = (render: (id: string) => ReactNode) => {
    const p = press.current;
    const base: CSSProperties = { position: "fixed", pointerEvents: "none", zIndex: 1000, filter: "drop-shadow(0 10px 18px rgba(15,23,42,0.25))" };
    if (active && p) return createPortal(
      <div ref={ghostEl} data-drag-ghost="" aria-hidden style={{ ...base, left: p.x - p.dx, top: p.y - p.dy, width: p.w, transform: "rotate(-3deg) scale(1.05)", transformOrigin: `${p.dx}px ${p.dy}px` }}>
        {render(active)}
      </div>, document.body);
    if (home) return createPortal(
      <div ref={homeEl} data-drag-ghost="" data-drag-returning="" aria-hidden style={{ ...base, left: home.x, top: home.y, width: home.w, transition: `left ${RETURN_MS}ms ease-out, top ${RETURN_MS}ms ease-out, opacity ${RETURN_MS}ms ease-out` }}>
        {render(home.id)}
      </div>, document.body);
    return null;
  };

  /** the piece that is lifted off the board right now (dragged, or sliding home) */
  const lifted = active ?? home?.id ?? null;
  return { start, ghost, over, picked, setPicked, active, lifted };
}
