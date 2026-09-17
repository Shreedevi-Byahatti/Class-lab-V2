import { useMemo, useRef } from "react";
import * as Blockly from "blockly/core";
import "@/lib/blockly/blocks";          // event/hat + generators
import "@/lib/blockly/blocks-movement"; // movement_up/down/left/right + jump
import { toolboxForProject } from "@/lib/blockly/toolbox";

/**
 * AppLabTapTray — the Level-1 "tap-to-connect" authoring surface.
 *
 * A 5-year-old on an iPad cannot drag a block from a small flyout across the
 * canvas and land it on a connector — that drag-from-flyout is the confirmed
 * #1 barrier for this age. This tray removes drag entirely: the child TAPS a
 * big friendly button and the matching block is appended AND auto-connected at
 * the tail of the program (descending INTO a loop body so moves stack inside a
 * Repeat). No free-floating blocks, no canvas drag, ever.
 *
 * It reuses the SAME append mechanism as the (dead) AppLabSidebarToolbox
 * (`Blockly.serialization.blocks.append`, which preserves shadow inputs like
 * the Repeat's TIMES=5) but adds the auto-connect the sidebar lacked, and it
 * reads the CURRENT task's palette (via toolboxForProject) instead of a
 * hardcoded full toolbox.
 *
 * STRICTLY ADDITIVE + GATED: AppLabPanel only mounts this when the project's
 * `authoring === "tap"`. Every other project keeps native drag Blockly.
 */

/** The hat/event blocks that head a program. Kept in lockstep with
 *  AppLabPanel's HAT_TYPES — the tray must skip these (the hat is auto-seeded,
 *  never tapped) and must find the hat to locate the program tail. */
const HAT_TYPES = new Set([
  "event_when_flag_clicked",
  "event_when_tapped",
  "event_when_character_tapped",
  "event_when_toy_tapped",
  // lockstep with AppLabPanel / runCode
  "event_when_whistle", "event_when_receive", "event_when_saved", "event_when_goal",
  "archery_when_space", "archery_when_get", "doodle_when_checked",
]);

/** Big-button label + emoji per block type. Falls back to a generic tile so a
 *  new palette block still renders a tappable button (never a blank tray). */
const BUTTON_LABELS: Record<string, { emoji: string; label: string }> = {
  movement_up:    { emoji: "⬆️", label: "Up" },
  movement_right: { emoji: "➡️", label: "Right" },
  movement_down:  { emoji: "⬇️", label: "Down" },
  movement_left:  { emoji: "⬅️", label: "Left" },
  movement_jump:  { emoji: "⤴️", label: "Jump" },
  controls_repeat_ext: { emoji: "🔁", label: "Repeat" },
  tiny_call:      { emoji: "📣", label: "Call" },
  world_open:     { emoji: "🌍", label: "Open world" },
  world_play:     { emoji: "🎬", label: "Play" },
};

type PaletteBlock = {
  type: string;
  inputs?: Record<string, unknown>;
  fields?: Record<string, unknown>;
};

/** Flatten a toolbox definition to its tappable blocks — every category's
 *  blocks EXCEPT the hat/Start category (the hat is auto-seeded). Preserves
 *  each entry's `inputs`/`fields` so shadow defaults (Repeat TIMES=5) survive
 *  the append. */
function paletteBlocksFor(projectId: string, toolboxName?: string): PaletteBlock[] {
  const tb = toolboxForProject(projectId, toolboxName) as {
    contents?: Array<{ kind?: string; contents?: PaletteBlock[] }>;
  };
  const out: PaletteBlock[] = [];
  for (const cat of tb.contents ?? []) {
    if (cat.kind !== "category" || !Array.isArray(cat.contents)) continue;
    for (const b of cat.contents) {
      if (!b || typeof b.type !== "string") continue;
      if (HAT_TYPES.has(b.type)) continue; // never a tap target
      out.push({ type: b.type, inputs: b.inputs, fields: b.fields });
    }
  }
  return out;
}

/** No-empty-canvas guard: a tap program must always own a green-flag hat so a
 *  tapped block has something to connect under. Defensive — AppLabPanel's
 *  per-task load already seeds one on arrival. */
function ensureHat(ws: Blockly.WorkspaceSvg) {
  if (ws.getTopBlocks(false).some((b) => HAT_TYPES.has(b.type))) return;
  try {
    const hat = ws.newBlock("event_when_flag_clicked") as Blockly.BlockSvg;
    hat.initSvg();
    hat.render();
    hat.moveBy(24, 24);
  } catch {
    /* a missing block def must never crash the tray */
  }
}

/**
 * Walk from the hat down the program to the connection where the NEXT block
 * should attach. Descends INTO a loop/statement body when present, so moves
 * stack INSIDE a Repeat rather than after it. Returns null only if there's no
 * hat (caller seeds one first).
 */
function findTail(ws: Blockly.WorkspaceSvg): Blockly.Connection | null {
  const hat = ws.getTopBlocks(false).find((b) => HAT_TYPES.has(b.type));
  if (!hat || !hat.nextConnection) return null;
  let conn: Blockly.Connection | null = hat.nextConnection;
  while (conn && conn.targetBlock()) {
    const b = conn.targetBlock() as Blockly.Block;
    // Dive into a statement body (a loop's DO) if this block has one, so the
    // next tapped block nests inside the loop.
    const stmt = b.inputList.find(
      (i) => i.connection && i.connection.type === Blockly.NEXT_STATEMENT,
    );
    conn = stmt && stmt.connection ? stmt.connection : b.nextConnection;
  }
  return conn;
}

/**
 * The LAST block in the tap program (the one Undo should remove), found LIVE by
 * walking hat → tail. Descends into a loop body only when it holds a child, so
 * a block tapped INSIDE a Repeat (added last) is removed before the Repeat.
 * Returns null when the program is just the bare hat.
 */
function lastProgramBlock(ws: Blockly.WorkspaceSvg): Blockly.Block | null {
  const hat = ws.getTopBlocks(false).find((b) => HAT_TYPES.has(b.type));
  if (!hat || !hat.nextConnection) return null;
  let conn: Blockly.Connection | null = hat.nextConnection;
  let last: Blockly.Block | null = null;
  while (conn && conn.targetBlock()) {
    const b = conn.targetBlock() as Blockly.Block;
    last = b;
    const stmt = b.inputList.find(
      (i) => i.connection && i.connection.type === Blockly.NEXT_STATEMENT,
    );
    conn =
      stmt && stmt.connection && stmt.connection.targetBlock()
        ? stmt.connection
        : b.nextConnection;
  }
  return last;
}

export function AppLabTapTray({
  workspaceRef,
  projectId,
  toolboxName,
  onRun,
  running = false,
  height,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
  projectId: string;
  toolboxName?: string;
  onRun: () => void;
  running?: boolean;
  /** Fixed tray height (px). The Blockly canvas above reserves this space. */
  height: number;
}) {
  // Ids of the program blocks this tray has added, in add order — so Undo
  // disposes the LAST one and heals the stack.
  const addedIds = useRef<string[]>([]);
  const blocks = useMemo(
    () => paletteBlocksFor(projectId, toolboxName),
    [projectId, toolboxName],
  );

  function addBlock(entry: PaletteBlock) {
    const ws = workspaceRef.current;
    if (!ws || running) return;
    try {
      ensureHat(ws);
      const state = {
        type: entry.type,
        ...(entry.inputs ? { inputs: entry.inputs } : {}),
        ...(entry.fields ? { fields: entry.fields } : {}),
      } as unknown as Blockly.serialization.blocks.State;
      const block = Blockly.serialization.blocks.append(state, ws) as Blockly.BlockSvg;
      // Auto-connect at the program tail (inside a loop body if there is one).
      const tail = findTail(ws);
      if (tail && block.previousConnection) {
        tail.connect(block.previousConnection);
      }
      block.render?.();
      (block as unknown as { select?: () => void }).select?.();
      addedIds.current.push(block.id);
    } catch (e) {
      console.warn("[AppLabTapTray] add failed:", e);
    }
  }

  function undo() {
    const ws = workspaceRef.current;
    if (!ws || running) return;
    // Find the LAST block in the program LIVE (walk hat → tail, descending into
    // a loop body only when it holds a child). This is resilient to block-id
    // changes from any workspace re-serialization — the old id-log approach
    // silently no-op'd once AppLabPanel round-tripped the workspace (Undo
    // "not working"). dispose(true) heals prev↔next so the stack stays intact.
    const last = lastProgramBlock(ws);
    if (!last) return;
    addedIds.current.pop(); // keep the id log roughly in sync
    last.dispose(true);
  }

  const btn = height - 44; // block-button size: tray height minus header/pad
  return (
    <div
      className="absolute left-0 right-0 bottom-0 z-20 flex flex-col"
      style={{
        height,
        background: "linear-gradient(180deg, #ffffff 0%, #f6f4fc 100%)",
        borderTop: "2px solid #e9e5f6",
        boxShadow: "0 -6px 20px rgba(60,50,110,0.10)",
      }}
    >
      <div
        className="px-5 pt-1.5 text-[11px] font-extrabold uppercase tracking-wider select-none"
        style={{ color: "#8b7bbf" }}
      >
        👆 Tap a block, it snaps on for you
      </div>
      <div className="flex items-stretch gap-2 px-5 pb-2 flex-1 min-h-0">
        {/* Scrollable palette buttons */}
        <div className="flex items-center gap-2 overflow-x-auto flex-1 min-w-0">
          {blocks.map((b) => {
            const meta = BUTTON_LABELS[b.type] ?? { emoji: "🧩", label: b.type };
            return (
              <button
                key={b.type}
                type="button"
                aria-label={`Add ${meta.label}`}
                onClick={() => addBlock(b)}
                disabled={running}
                className="shrink-0 flex flex-col items-center justify-center rounded-2xl press-bounce transition-all disabled:opacity-40"
                style={{
                  width: Math.max(72, btn),
                  height: Math.max(64, btn),
                  background: "linear-gradient(135deg, #6aa7ff 0%, #4e8bff 100%)",
                  color: "#fff",
                  border: "3px solid #ffffff",
                  boxShadow: "0 4px 0 #2f6bd6, 0 6px 14px rgba(78,139,255,0.45)",
                  fontWeight: 800,
                }}
              >
                <span style={{ fontSize: 24, lineHeight: 1 }} aria-hidden>
                  {meta.emoji}
                </span>
                <span style={{ fontSize: 13, marginTop: 3 }}>{meta.label}</span>
              </button>
            );
          })}
        </div>
        {/* Undo */}
        <button
          type="button"
          aria-label="Undo"
          onClick={undo}
          disabled={running}
          className="shrink-0 flex flex-col items-center justify-center rounded-2xl press-bounce transition-all disabled:opacity-40"
          style={{
            width: Math.max(64, btn),
            height: Math.max(64, btn),
            background: "#f1eefb",
            color: "#6a5aa0",
            border: "2px solid #e0d9f4",
            fontWeight: 800,
          }}
        >
          <span style={{ fontSize: 22, lineHeight: 1 }} aria-hidden>↩️</span>
          <span style={{ fontSize: 12, marginTop: 3 }}>Undo</span>
        </button>
        {/* GO — triggers the existing run pipeline. Disabled mid-run (the
         *  floating cluster's Stop handles halting) so a child can't restart-
         *  spam the maze. */}
        <button
          type="button"
          aria-label="Play"
          onClick={onRun}
          disabled={running}
          className="shrink-0 flex flex-col items-center justify-center rounded-2xl press-bounce transition-all disabled:opacity-60"
          style={{
            width: Math.max(84, btn + 20),
            height: Math.max(64, btn),
            background: "linear-gradient(135deg, #00C853, #2EBC4F)",
            color: "#fff",
            border: "3px solid #ffffff",
            boxShadow: "0 4px 0 #1c9a45, 0 6px 16px rgba(0,200,83,0.45)",
            fontWeight: 900,
          }}
        >
          <span style={{ fontSize: 26, lineHeight: 1 }} aria-hidden>
            {running ? "⏳" : "▶️"}
          </span>
          <span style={{ fontSize: 13, marginTop: 2 }}>{running ? "…" : "GO"}</span>
        </button>
      </div>
    </div>
  );
}
