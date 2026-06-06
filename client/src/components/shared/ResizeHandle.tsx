import { useEffect, useRef } from "react";

/**
 * Drag-to-resize handle. Two modes:
 *
 * - `direction="horizontal"` (default): a horizontal bar (cursor row-resize)
 *   between two STACKED panels. `value` is the height of the BOTTOM panel.
 *   Drag DOWN shrinks the bottom, drag UP grows it.
 *
 * - `direction="vertical"`: a vertical bar (cursor col-resize) between two
 *   SIDE-BY-SIDE panels. `value` is the width of the RIGHT panel.
 *   Drag RIGHT shrinks the right, drag LEFT grows it.
 *
 * Constrained between minPx and maxPx.
 *
 * Usage (horizontal — bottom panel height):
 *   <TopPanel />
 *   <ResizeHandle onResize={setH} value={h} minPx={120} maxPx={500} />
 *   <BottomPanel style={{ height: h }} />
 *
 * Usage (vertical — right panel width):
 *   <LeftPanel />
 *   <ResizeHandle direction="vertical" onResize={setW} value={w} minPx={240} maxPx={800} />
 *   <RightPanel style={{ width: w }} />
 */
export function ResizeHandle({
  direction = "horizontal",
  value,
  onResize,
  minPx = 80,
  maxPx = 600,
}: {
  direction?: "horizontal" | "vertical";
  value: number;
  onResize: (next: number) => void;
  minPx?: number;
  maxPx?: number;
}) {
  const dragRef = useRef<{ start: number; startValue: number } | null>(null);
  const isVertical = direction === "vertical";

  useEffect(() => {
    function onMove(e: PointerEvent) {
      if (!dragRef.current) return;
      const delta = (isVertical ? e.clientX : e.clientY) - dragRef.current.start;
      // For BOTH modes the convention is: the panel whose size we track sits
      // on the FAR side (bottom for horizontal, right for vertical). Dragging
      // TOWARD that panel shrinks it.
      const next = Math.min(maxPx, Math.max(minPx, dragRef.current.startValue - delta));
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
  }, [maxPx, minPx, onResize, isVertical]);

  function onPointerDown(e: React.PointerEvent) {
    dragRef.current = {
      start: isVertical ? e.clientX : e.clientY,
      startValue: value,
    };
    document.body.style.cursor = isVertical ? "col-resize" : "row-resize";
    document.body.style.userSelect = "none";
  }

  const baseStyle: React.CSSProperties = isVertical
    ? { width: 6, cursor: "col-resize", backgroundColor: "var(--ctp-crust)" }
    : { height: 6, cursor: "row-resize", backgroundColor: "var(--ctp-crust)" };

  return (
    <div
      onPointerDown={onPointerDown}
      className="group relative shrink-0 select-none"
      style={baseStyle}
      role="separator"
      aria-orientation={isVertical ? "vertical" : "horizontal"}
    >
      <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
        <div className={isVertical ? "flex flex-col gap-1" : "flex gap-1"}>
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="w-1 h-1 rounded-full"
              style={{ background: "var(--ctp-subtext0)" }}
            />
          ))}
        </div>
      </div>
      <div
        className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none"
        style={{ background: "rgba(203,166,247,0.18)" }}
      />
    </div>
  );
}
