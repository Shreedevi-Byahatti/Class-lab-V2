import * as Blockly from "blockly/core";

/**
 * Tap-to-connect block tray for the YOUNGEST learners (Kindergarten / early
 * Grade 1, `experience: "youngest"`). A 5-6 year-old cannot reliably drag-and-
 * aim-and-snap a block on a trackpad/tablet, so this replaces the drag flyout:
 * ONE tap on a big button appends the block and AUTO-CONNECTS it to the bottom
 * of the program (under the green-flag hat). No dragging, ever.
 *
 * It only handles STATEMENT blocks in a FLAT sequence (the four Move blocks) —
 * value/reporter blocks (no previousConnection) and C-blocks (repeat/if, which
 * need nesting) are deliberately excluded, which is why the youngest lessons
 * teach only Events + Sequencing.
 */

const FLAG_HAT = "event_when_flag_clicked";

/** Append a block and connect it to the tail of the flag hat's stack. */
function appendUnderFlag(ws: Blockly.WorkspaceSvg | null, type: string) {
  if (!ws) return;
  Blockly.Events.setGroup(true);
  try {
    const block = Blockly.serialization.blocks.append({ type }, ws) as Blockly.BlockSvg | null;
    if (!block) return;
    const prev = (block as Blockly.Block).previousConnection;
    const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
    if (hat && prev) {
      // Walk to the true tail of the hat's stack, then connect (never the hat's
      // immediate next, or a new tap would shove the existing program down).
      let tail: Blockly.Block = hat;
      for (let n = tail.getNextBlock(); n; n = tail.getNextBlock()) tail = n;
      const tailNext = tail.nextConnection;
      if (tailNext && prev.getSourceBlock() && !tailNext.targetConnection) {
        try { tailNext.connect(prev); } catch { /* incompatible → leave loose */ }
      }
    }
    (block as Blockly.BlockSvg).select?.();
    // Nudge the canvas so the growing stack stays in view.
    try { ws.scrollCenter?.(); } catch { /* optional */ }
  } catch (e) {
    console.warn("[YoungestBlockTray] append failed:", e);
  } finally {
    Blockly.Events.setGroup(false);
  }
}

/** Delete the last block in the flag hat's stack (a big forgiving "oops"). */
function removeLast(ws: Blockly.WorkspaceSvg | null) {
  if (!ws) return;
  const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
  const first = hat?.getNextBlock();
  if (!first) return;
  let tail: Blockly.Block = first;
  for (let n = tail.getNextBlock(); n; n = tail.getNextBlock()) tail = n;
  Blockly.Events.setGroup(true);
  try { tail.dispose(true); } catch { /* ignore */ }
  finally { Blockly.Events.setGroup(false); }
}

type Dir = "up" | "right" | "down" | "left";
const MOVES: { dir: Dir; type: string; label: string; rotate: number }[] = [
  { dir: "up", type: "movement_up", label: "Up", rotate: -90 },
  { dir: "left", type: "movement_left", label: "Left", rotate: 180 },
  { dir: "right", type: "movement_right", label: "Right", rotate: 0 },
  { dir: "down", type: "movement_down", label: "Down", rotate: 90 },
];

/** A clean drawn arrow (NOT an emoji), rotated per direction. */
function Arrow({ rotate }: { rotate: number }) {
  return (
    <svg width="34" height="34" viewBox="0 0 24 24" aria-hidden style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M4 12 H16 M11 6 L17 12 L11 18" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function YoungestBlockTray({
  workspaceRef,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
}) {
  return (
    <div
      className="absolute inset-x-0 bottom-0 z-20 flex items-end justify-center gap-3 px-4 pb-4 pt-6 pointer-events-none"
      style={{ background: "linear-gradient(180deg, transparent, rgba(20,24,42,0.55) 60%)" }}
    >
      <div className="flex items-center gap-3 pointer-events-auto rounded-3xl px-4 py-3" style={{ background: "rgba(255,255,255,0.10)", backdropFilter: "blur(4px)", border: "1.5px solid rgba(255,255,255,0.18)" }}>
        {MOVES.map((m) => (
          <button
            key={m.dir}
            onClick={() => appendUnderFlag(workspaceRef.current, m.type)}
            aria-label={`Move ${m.label}`}
            className="press-bounce flex flex-col items-center justify-center rounded-2xl"
            style={{
              width: 72, height: 72,
              background: "linear-gradient(135deg, #5CA9FF, #3E86F0)",
              color: "white", border: "3px solid rgba(255,255,255,0.9)",
              boxShadow: "0 6px 16px rgba(62,134,240,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)",
            }}
          >
            <Arrow rotate={m.rotate} />
            <span style={{ fontSize: 11, fontWeight: 800, marginTop: -2 }}>{m.label}</span>
          </button>
        ))}
        {/* Oops — remove the last block, a big forgiving undo for little fingers. */}
        <button
          onClick={() => removeLast(workspaceRef.current)}
          aria-label="Remove the last block"
          className="press-bounce flex flex-col items-center justify-center rounded-2xl ml-1"
          style={{
            width: 64, height: 72,
            background: "rgba(255,255,255,0.16)", color: "white",
            border: "3px solid rgba(255,255,255,0.5)",
          }}
        >
          <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden>
            <path d="M9 5 L4 10 L9 15 M4 10 H15 a5 5 0 0 1 0 10 H9" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 11, fontWeight: 800, marginTop: -1 }}>Oops</span>
        </button>
      </div>
    </div>
  );
}
