import { useEffect, useState } from "react";
import * as Blockly from "blockly/core";

/**
 * Tap-to-connect controls for the YOUNGEST learners (`experience: "youngest"`).
 *
 * A 5-6 year-old can't drag-aim-snap a block and doesn't need a Blockly canvas
 * with a "when green flag clicked" hat. So the raw canvas is hidden and this is
 * the whole program UI:
 *   • a HORIZONTAL chip strip of the moves they've tapped, and
 *   • big Move buttons — ONE tap appends the move (auto-connected under the
 *     hidden flag hat) and it shows up as the next chip.
 *
 * "Watch it come alive": as the program runs, the real executing block id comes
 * in via `highlightId` so the exact chip Robo is doing lights up — and on a
 * crash it FREEZES on the step that went wrong (the debugging moment).
 *
 * The loop step (`allowRepeat`) adds a Repeat button: each tap grows a single
 * "Up ✕N" repeat block — one block, many steps (the first loop).
 */

const FLAG_HAT = "event_when_flag_clicked";
const REPEAT = "controls_repeat_ext";
type Dir = "up" | "right" | "down" | "left";
const TYPE_TO_DIR: Record<string, Dir> = { movement_up: "up", movement_right: "right", movement_down: "down", movement_left: "left" };
const DIR_ROTATE: Record<Dir, number> = { up: -90, right: 0, down: 90, left: 180 };

type Step = { id: string; dir: Dir; count?: number; childId?: string };

function tailOf(hat: Blockly.Block): Blockly.Block {
  let tail: Blockly.Block = hat;
  for (let n = tail.getNextBlock(); n; n = tail.getNextBlock()) tail = n;
  return tail;
}

/** Read the program (moves + any Repeat-Up block) under the flag hat. */
function readSteps(ws: Blockly.WorkspaceSvg): Step[] {
  const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
  const out: Step[] = [];
  for (let b = hat?.getNextBlock(); b; b = b.getNextBlock()) {
    const d = TYPE_TO_DIR[b.type];
    if (d) { out.push({ id: b.id, dir: d }); continue; }
    if (b.type === REPEAT) {
      const num = b.getInputTargetBlock("TIMES");
      const count = Number(num?.getFieldValue("NUM") ?? 1);
      const inner = b.getInputTargetBlock("DO");
      const dir = (inner && TYPE_TO_DIR[inner.type]) || "up";
      out.push({ id: b.id, dir, count, childId: inner?.id });
    }
  }
  return out;
}

function appendUnderFlag(ws: Blockly.WorkspaceSvg | null, type: string) {
  if (!ws) return;
  Blockly.Events.setGroup(true);
  try {
    const block = Blockly.serialization.blocks.append({ type }, ws) as Blockly.BlockSvg | null;
    if (!block) return;
    const prev = (block as Blockly.Block).previousConnection;
    const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
    if (hat && prev) {
      const tailNext = tailOf(hat).nextConnection;
      if (tailNext && !tailNext.targetConnection) { try { tailNext.connect(prev); } catch { /* leave loose */ } }
    }
  } catch (e) { console.warn("[YoungestBlockTray] append failed:", e); }
  finally { Blockly.Events.setGroup(false); }
}

/** Repeat-Up: grow a single `repeat N → Up` block by one each tap. */
function repeatUp(ws: Blockly.WorkspaceSvg | null) {
  if (!ws) return;
  const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
  if (!hat) return;
  const tail = tailOf(hat);
  Blockly.Events.setGroup(true);
  try {
    if (tail.type === REPEAT) {
      const num = tail.getInputTargetBlock("TIMES");
      const cur = Number(num?.getFieldValue("NUM") ?? 1);
      num?.setFieldValue(cur + 1, "NUM");
      return;
    }
    const block = Blockly.serialization.blocks.append({
      type: REPEAT,
      inputs: { TIMES: { shadow: { type: "math_number", fields: { NUM: 1 } } }, DO: { block: { type: "movement_up" } } },
    }, ws) as Blockly.BlockSvg | null;
    const prev = (block as Blockly.Block | null)?.previousConnection;
    if (prev && tail.nextConnection && !tail.nextConnection.targetConnection) { try { tail.nextConnection.connect(prev); } catch { /* leave loose */ } }
  } catch (e) { console.warn("[YoungestBlockTray] repeat failed:", e); }
  finally { Blockly.Events.setGroup(false); }
}

/** Delete the LAST step (the forgiving "oops"). */
function removeLast(ws: Blockly.WorkspaceSvg | null) {
  if (!ws) return;
  const hat = ws.getTopBlocks(false).find((b) => b.type === FLAG_HAT);
  if (!hat || !hat.getNextBlock()) return;
  const tail = tailOf(hat);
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
function RepeatIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden>
      <path d="M4 9 a7 7 0 0 1 12 -3 M4 9 V5 M4 9 H8 M20 15 a7 7 0 0 1 -12 3 M20 15 V19 M20 15 H16" fill="none" stroke="white" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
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
  highlightId,
  allowRepeat,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
  status?: "idle" | "running" | "error" | "notyet";
  highlightId?: string | null;
  allowRepeat?: boolean;
}) {
  const [steps, setSteps] = useState<Step[]>([]);

  useEffect(() => {
    let ws: Blockly.WorkspaceSvg | null = null;
    let cb: (() => void) | null = null;
    let tries = 0;
    let timer: number | undefined;
    const attach = () => {
      ws = workspaceRef.current;
      if (!ws) { if (tries++ < 60) timer = window.setTimeout(attach, 100); return; }
      cb = () => { if (ws) setSteps(readSteps(ws)); };
      cb();
      ws.addChangeListener(cb);
    };
    attach();
    return () => { if (timer) window.clearTimeout(timer); if (ws && cb) try { ws.removeChangeListener(cb); } catch { /* ignore */ } };
  }, [workspaceRef]);

  const running = status === "running";

  return (
    <div className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-2.5 px-4 pb-4 pt-4 pointer-events-none">
      {/* The program: a simple left-to-right strip of the steps so far. */}
      <div
        className="pointer-events-auto flex items-center gap-2 rounded-2xl px-3.5 min-h-[52px] max-w-[92%] overflow-x-auto thin-scroll"
        style={{ background: "rgba(255,255,255,0.07)", border: "1.5px solid rgba(255,255,255,0.14)" }}
      >
        {steps.length === 0 ? (
          <span style={{ color: "rgba(255,255,255,0.55)", fontWeight: 700, fontSize: 13 }}>Tap a button to add a step</span>
        ) : (
          steps.map((s) => {
            const live = !!highlightId && (s.id === highlightId || s.childId === highlightId);
            return (
              <div
                key={s.id}
                className="shrink-0 flex items-center justify-center gap-0.5 rounded-xl px-1.5"
                style={{
                  minWidth: 38, height: 38,
                  background: live ? "linear-gradient(135deg, #ffd75e, #ffb020)" : "linear-gradient(135deg, #5CA9FF, #3E86F0)",
                  border: "2px solid rgba(255,255,255,0.85)",
                  transform: live ? "scale(1.2)" : "scale(1)",
                  boxShadow: live ? "0 0 0 3px rgba(255,226,120,0.6), 0 0 16px rgba(255,196,60,0.85)" : "none",
                  transition: "transform .15s, box-shadow .15s, background .15s",
                }}
              >
                <Arrow rotate={DIR_ROTATE[s.dir]} size={22} w={3} stroke={live ? "#5a3a00" : "white"} />
                {s.count != null && (
                  <span style={{ fontSize: 13, fontWeight: 900, color: live ? "#5a3a00" : "white" }}>✕{s.count}</span>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Big Move buttons + optional Repeat + a forgiving Oops. Dimmed while running. */}
      <div
        className="pointer-events-auto flex items-center gap-3 rounded-3xl px-4 py-3"
        style={{ background: "rgba(255,255,255,0.10)", border: "1.5px solid rgba(255,255,255,0.18)", opacity: running ? 0.5 : 1, transition: "opacity .2s" }}
      >
        {BUTTONS.map((m) => (
          <button
            key={m.dir}
            onClick={() => !running && appendUnderFlag(workspaceRef.current, m.type)}
            aria-label={`Move ${m.label}`}
            className="press-bounce flex flex-col items-center justify-center rounded-2xl"
            style={{ width: 68, height: 68, background: "linear-gradient(135deg, #5CA9FF, #3E86F0)", color: "white", border: "3px solid rgba(255,255,255,0.9)", boxShadow: "0 6px 16px rgba(62,134,240,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)" }}
          >
            <Arrow rotate={DIR_ROTATE[m.dir]} size={30} />
            <span style={{ fontSize: 11, fontWeight: 800, marginTop: -2 }}>{m.label}</span>
          </button>
        ))}
        {allowRepeat && (
          <button
            onClick={() => !running && repeatUp(workspaceRef.current)}
            aria-label="Repeat Up"
            className="press-bounce flex flex-col items-center justify-center rounded-2xl"
            style={{ width: 72, height: 68, background: "linear-gradient(135deg, #34d399, #10b981)", color: "white", border: "3px solid rgba(255,255,255,0.9)", boxShadow: "0 6px 16px rgba(16,185,129,0.5), inset 0 -3px 0 rgba(0,0,0,0.18)" }}
          >
            <RepeatIcon />
            <span style={{ fontSize: 10.5, fontWeight: 800, marginTop: -2 }}>Repeat</span>
          </button>
        )}
        <button
          onClick={() => !running && removeLast(workspaceRef.current)}
          aria-label="Remove the last block"
          className="press-bounce flex flex-col items-center justify-center rounded-2xl ml-1"
          style={{ width: 60, height: 68, background: "rgba(255,255,255,0.16)", color: "white", border: "3px solid rgba(255,255,255,0.5)" }}
        >
          <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden>
            <path d="M9 5 L4 10 L9 15 M4 10 H15 a5 5 0 0 1 0 10 H9" fill="none" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <span style={{ fontSize: 11, fontWeight: 800, marginTop: -1 }}>Oops</span>
        </button>
      </div>
    </div>
  );
}
