// The room card's waiting pill (SPEC §3.7): "1 reported · 3 to check · 2
// waiting for a parent". Hidden when all three are 0, and when the portfolio is
// off (no summary). Rendered into RoomsListPage's card through a prop slot, in
// that page's Catppuccin tokens rather than the studio ones.

import { Link } from "react-router-dom";
import { pillHref, pillParts, type RoomWaiting } from "@/lib/portfolio/summary";

export function RoomWaitingPill({ roomId, waiting }: { roomId: string; waiting: RoomWaiting | undefined }) {
  const parts = pillParts(waiting);
  if (!waiting || parts.length === 0) return null;
  // Amber when it is the teacher's turn, red when something was reported, quiet
  // when the room only waits on parents.
  const tone = waiting.reported > 0 ? "var(--ctp-red)" : waiting.toCheck > 0 ? "var(--ctp-peach)" : "var(--ctp-overlay1)";
  return (
    <Link
      to={pillHref(roomId, waiting)}
      // The whole card enters the room; the pill opens the portfolio tab instead.
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
      data-testid="room-waiting-pill"
      title={waiting.reported > 0 ? "Open Walls to see the report" : "Open Work to check"}
      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold transition-colors"
      style={{ color: tone, border: `1px solid ${tone}`, backgroundColor: "var(--ctp-base)" }}
    >
      <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: tone }} aria-hidden />
      {parts.join(" · ")}
    </Link>
  );
}
