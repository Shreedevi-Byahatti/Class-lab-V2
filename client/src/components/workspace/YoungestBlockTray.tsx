import { useEffect, useState } from "react";
import * as Blockly from "blockly/core";

/**
 * Tap-to-connect controls for the YOUNGEST learners (`experience: "youngest"`).
 *
 * A 5-6 year-old can't drag-aim-snap a block, and doesn't need to see a Blockly
 * canvas with a "when green flag clicked" hat. So the raw canvas is hidden and
 * this is the whole program UI:
 *   • a simple HORIZONTAL chip strip showing the moves they've tapped, and
 *   • big Move buttons — ONE tap appends the move (auto-connected under the
 *     hidden flag hat) and it shows up as the next chip.
 * Statement blocks, flat sequences only (the four Move blocks) — nothing to nest.
 */

const FLAG_HAT = "event_when_flag_clicked";
type Dir = "up" | "right" | "down" | "left";
const TYPE_TO_DIR: Record<string, Dir> = { movement_up: "up", movement_right: "right", movement_down: "down", movement_left: "left" };
const DIR_ROTATE: Record<Dir, number> = { up: -90, right: 0, down: 90, left: 180 };

/** Read the move sequence the child has built (the stack under the flag hat). */
function readMoves(ws: Blockly.WorkspaceSvg): Dir[] {
  const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
  const out: Dir[] = [];
  for (let b = hat?.getNextBlock(); b; b = b.getNextBlock()) {
    const d = TYPE_TO_DIR[b.type];
    if (d) out.push(d);
  }
  return out;
}

/** Append a Move and connect it to the tail of the flag hat's stack. */
function appendUnderFlag(ws: Blockly.WorkspaceSvg | null, type: string) {
  if (!ws) return;
  Blockly.Events.setGroup(true);
  try {
    const block = Blockly.serialization.blocks.append({ type }, ws) as Blockly.BlockSvg | null;
    if (!block) return;
    const prev = (block as Blockly.Block).previousConnection;
    const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
    if (hat && prev) {
      let tail: Blockly.Block = hat;
      for (let n = tail.getNextBlock(); n; n = tail.getNextBlock()) tail = n;
      const tailNext = tail.nextConnection;
      if (tailNext && !tailNext.targetConnection) {
        try { tailNext.connect(prev); } catch { /* incompatible → leave loose */ }
      }
    }
  } catch (e) {
    console.warn("[YoungestBlockTray] append failed:", e);
  } finally {
    Blockly.Events.setGroup(false);
  }
}

/** Delete the LAST move (the forgiving "oops"). */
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

function Arrow({ rotate, size = 30, stroke = "white", w = 3.2 }: { rotate: number; size?: number; stroke?: string; w?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden style={{ transform: `rotate(${rotate}deg)` }}>
      <path d="M4 12 H16 M11 6 L17 12 L11 18" fill="none" stroke={stroke} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const BUTTONS: { dir: Dir; type: string; label: string }[] = [
  { dir: "up", type: "movement_up", label: "Up" },
  { dir: "left", type: "movement_left", label: "Left" },
  { dir: "right", type: "movement_right", label: "Right" },
  { dir: "down", type: "movement_down", label: "Down" },
];

export function YoungestBlockTray({
  workspaceRef,
  status,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
  status?: "idle" | "running" | "error" | "notyet";
}) {
  const [moves, setMoves] = useState<Dir[]>([]);
  // Which step is executing right now (the chip that lights up). -1 = idle.
  const [runStep, setRunStep] = useState(-1);

  // Keep the chip strip in sync with the (hidden) workspace.
  useEffect(() => {
    let ws: Blockly.WorkspaceSvg | null = null;
    let cb: (() => void) | null = null;
    let tries = 0;
    let timer: number | undefined;
    const attach = () => {
      ws = workspaceRef.current;
      if (!ws) { if (tries++ < 60) timer = window.setTimeout(attach, 100); return; }
      cb = () => { if (ws) setMoves(readMoves(ws)); };
      cb();
      ws.addChangeListener(cb);
    };
    attach();
    return () => { if (timer) window.clearTimeout(timer); if (ws && cb) try { ws.removeChangeListener(cb); } catch { /* ignore */ } };
  }, [workspaceRef]);

  // "Watch it come alive": while the program runs, light up each step in turn,
  // paced to the maze's step time (STEP_MS in MazeStage). This is the whole
  // point — the child SEES their program run, in order.
  useEffect(() => {
    if (status !== "running") { setRunStep(-1); return; }
    const STEP_MS = 600;
    let i = 0;
    setRunStep(0);
    const t = window.setInterval(() => {
      i += 1;
      if (i >= moves.length) { window.clearInterval(t); return; }
      setRunStep(i);
    }, STEP_MS);
    return () => window.clearInterval(t);
    // moves is stable during a run (the child isn't tapping); keyed on status only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-4 pb-4 pt-4 pointer-events-none">
      {/* The program: a simple left-to-right strip of the moves tapped so far. */}
      <div
        className="pointer-events-auto flex items-center gap-2 rounded-2xl px-3.5 min-h-[52px] max-w-[92%] overflow-x-auto thin-scroll"
        style={{ background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.14)" }}
      >
        {moves.length === 0 ? (
          <span style={{ color: "rgba(255,255,255,0.55)", fontWeight: 700, fontSize: 13 }}>Tap a button to add a step</span>
        ) : (
          moves.map((d, i) => {
            const live = i === runStep;
            return (
              <div
                key={i}
                className="shrink-0 flex items-center justify-center rounded-xl"
                style={{
                  width: 38, height: 38,
                  background: live ? "linear-gradient(135deg, #ffd75e, #ffb020)" : "linear-gradient(135deg, #5CA9FF, #3E86F0)",
                  border: "2px solid rgba(255,255,255,0.85)",
                  transform: live ? "scale(1.2)" : "scale(1)",
                  boxShadow: live ? "0 0 0 3px rgba(255,226,120,0.6), 0 0 16px rgba(255,196,60,0.8)" : "none",
                  transition: "transform .15s, box-shadow .15s, background .15s",
                }}
              >
                <Arrow rotate={DIR_ROTATE[d]} size={22} w={3} stroke={live ? "#5a3a00" : "white"} />
              </div>
            );
          })
        )}
      </div>

      {/* The big Move buttons + a forgiving Oops. */}
      <div className="pointer-events-auto flex items-center gap-3 rounded-3xl px-4 py-3" style={{ background: "rgba(255,255,255,0.10)", border: "1.5px solid rgba(255,255,255,0.18)" }}>
        {BUTTONS.map((m) => (
          <button
            key={m.dir}
            onClick={() => appendUnderFlag(workspaceRef.current, m.type)}
            aria-label={`Move ${m.label}`}
            className="press-bounce flex flex-col items-center justify-center rounded-2xl"
            style={{ width: 70, height: 70, background: "linear-gradient(135deg, #5CA9FF, #3E86F0)", color: "white", border: "3px solid rgba(255,255,255,0.9)", boxShadow: "0 6px 16px rgba(62,134,240,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)" }}
          >
            <Arrow rotate={DIR_ROTATE[m.dir]} size={32} />
            <span style={{ fontSize: 11, fontWeight: 800, marginTop: -2 }}>{m.label}</span>
          </button>
        ))}
        <button
          onClick={() => removeLast(workspaceRef.current)}
          aria-label="Remove the last block"
          className="press-bounce flex flex-col items-center justify-center rounded-2xl ml-1"
          style={{ width: 62, height: 70, background: "rgba(255,255,255,0.16)", color: "white", border: "3px solid rgba(255,255,255,0.5)" }}
        >
          <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden>
            <path d="M9 5 L4 10 L9 15 M4 10 H15 a5 5 0 0 1 0 10 H9" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 11, fontWeight: 800, marginTop: -1 }}>Oops</span>
        </button>
      </div>
    </div>
  );
}
