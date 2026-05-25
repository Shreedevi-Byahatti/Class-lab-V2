import { useEffect, useRef } from "react";

/**
 * Drag-to-resize horizontal handle. Place between two stacked panels.
 * Reports new height for the BOTTOM panel via onResize.
 * Constrained between minPx and maxPx.
 *
 * Usage:
 *   <TopPanel />
 *   <ResizeHandle direction="horizontal" onResize={...} value={bottomHeight}
 *                 minPx={120} maxPx={500} />
 *   <BottomPanel style={{ height: bottomHeight }} />
 */
export function ResizeHandle({
  direction = "horizontal",
  value,
  onResize,
  minPx = 80,
  maxPx = 600,
}: {
  direction?: "horizontal";  // dragging up/down (vertical line between two stacked panels)
  value: number;
  onResize: (next: number) => void;
  minPx?: number;
  maxPx?: number;
}) {
  const dragRef = useRef<{ startY: number; startValue: number } | null>(null);

  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (!dragRef.current) return;
      const dy = e.clientY - dragRef.current.startY;
      // Dragging DOWN shrinks the bottom panel (its top moves down).
      const next = Math.min(maxPx, Math.max(minPx, dragRef.current.startValue - dy));
      onResize(next);
    }
    function onUp() {
      dragRef.current = null;
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
    }
    document.addEventListener("pointermove", onMove);
    document.addEventListener("pointerup", onUp);
    return () => {
      document.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerup", onUp);
    };
  }, [maxPx, minPx, onResize]);

  function onPointerDown(e: React.PointerEvent) {
    dragRef.current = { startY: e.clientY, startValue: value };
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  }

  return (
    <div
      onPointerDown={onPointerDown}
      onDoubleClick={() => onResize(192)}
      className="group relative shrink-0 select-none"
      style={{
        height: 10,
        cursor: "row-resize",
        backgroundColor: "var(--ctp-mantle)",
        borderTop: "1px solid var(--ctp-surface0)",
      }}
      role="separator"
      aria-orientation="horizontal"
      title="Drag to resize · double-click to reset"
    >
      {/* Center grip pill — always visible (low-key), brightens on hover so
          it's obvious the panel divider is draggable. */}
      <div className="absolute inset-x-0 top-0 bottom-0 flex items-center justify-center pointer-events-none">
        <div
          className="flex gap-1 px-2 py-0.5 rounded-full transition-colors group-hover:brightness-125"
          style={{ background: "var(--ctp-surface0)" }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1 h-1 rounded-full"
              style={{ background: "var(--ctp-overlay1)" }}
            />
          ))}
        </div>
      </div>
      {/* Hover/active highlight */}
      <div
        className="absolute inset-x-0 top-0 bottom-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background: "rgba(203,166,247,0.18)" }}
      />
    </div>
  );
}
