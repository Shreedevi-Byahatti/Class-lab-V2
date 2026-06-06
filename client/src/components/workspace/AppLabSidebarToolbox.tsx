import { useState } from "react";
import * as Blockly from "blockly/core";
import { TOOLBOX } from "@/lib/blockly/toolbox";
import { labelForBlock } from "@/lib/blockly/blockLabels";

/**
 * AppLab's block library, rendered as a Scratch-style accordion INSIDE
 * the left sidebar (above the Assets section).
 *
 * Visual model:
 *   [⚡ Events       ▼]   ← header click toggles
 *     🟢 when flag clicked   ← click → adds block to workspace
 *     👆 when character tapped
 *   [🎬 Looks        ▶]   ← collapsed
 *   [🔊 Sound        ▶]
 *   …
 *
 * Replaces both:
 *   - Blockly's HTML toolbox (the category column)
 *   - Blockly's SVG flyout (the popping-out block palette)
 *
 * Both are hidden via CSS (.applab-merged-toolbox { display: none } on
 * .blocklyToolbox + .blocklyFlyout) so the central AppLab area contains
 * ONLY the workspace + the stage column.
 *
 * Click-to-add (not drag-from-sidebar) was chosen because:
 *   - Pre-readers / touch users struggle with precise drag-and-drop from
 *     a small sidebar pill into a large workspace
 *   - Blockly's drag system is internal; bridging an external drag would
 *     mean reimplementing collision detection, snap targets, etc.
 *   - One tap → block appears + is selected at the workspace center →
 *     kid then drags it around in the workspace (drag-in-workspace is
 *     Blockly's native, well-tested affordance)
 *
 * Variables + Procedures use Blockly's native dialogs since their flyout
 * contents are dynamic (depend on what variables/procs the kid has
 * already defined). The accordion offers a single "➕ Make a Variable"
 * button that delegates to Blockly's standard creation flow.
 */

type ToolboxBlock = {
  kind: "block";
  type: string;
  inputs?: Record<string, unknown>;
  fields?: Record<string, unknown>;
};
type ToolboxCategory = {
  kind: "category";
  name?: string;
  colour?: string;
  contents?: ToolboxBlock[];
  custom?: string;
};
type ToolboxSep = { kind: "sep" };
type ToolboxItem = ToolboxCategory | ToolboxSep;

const ITEMS = (TOOLBOX as { contents: ToolboxItem[] }).contents;

function toCssColor(c: string | undefined): string {
  if (!c) return "#888";
  if (/^\d+$/.test(c)) return `hsl(${c}, 70%, 60%)`;
  return c;
}

function splitNameEmoji(name: string | undefined): { emoji: string; label: string } {
  if (!name) return { emoji: "", label: "" };
  const m = name.match(/^(\S+)\s+(.+)$/);
  if (!m) return { emoji: "", label: name };
  return { emoji: m[1], label: m[2] };
}

export function AppLabSidebarToolbox({
  workspaceRef,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
}) {
  // Single-expand accordion. Default to first category open (Events) so
  // the kid immediately sees draggable blocks and isn't staring at a
  // wall of collapsed headers.
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);

  /** Tell Blockly's flyout to show the given category's blocks too, so the
   *  flyout in the AppLab area stays in sync with what the sidebar
   *  accordion is showing. Two views of the same selection. */
  function syncFlyoutToCategory(catIdx: number) {
    const ws = workspaceRef.current;
    const tb = ws?.getToolbox?.();
    try {
      (tb as { selectItemByPosition?: (p: number) => void } | null)
        ?.selectItemByPosition?.(catIdx);
    } catch {
      /* ignore — flyout may not be initialized yet */
    }
  }

  /**
   * Add a block to the workspace at a sensible initial position.
   * Uses Blockly.serialization.blocks.append which preserves the
   * shadow-block defaults from the toolbox config (e.g. "Hello!" text
   * default in the looks_say_for_seconds block).
   */
  function addBlock(blockConfig: ToolboxBlock) {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
      // Stagger Y so successive clicks don't perfectly stack — kid can
      // see each new block instead of one overlapping the next.
      const offset = (ws.getAllBlocks(false).length % 6) * 12;
      const blockState = {
        type: blockConfig.type,
        ...(blockConfig.inputs ? { inputs: blockConfig.inputs } : {}),
        ...(blockConfig.fields ? { fields: blockConfig.fields } : {}),
        x: 40 + offset,
        y: 40 + offset,
      } as unknown as Blockly.serialization.blocks.State;
      const block = Blockly.serialization.blocks.append(blockState, ws);
      // Select the newly-added block so kid sees "this is the one I just added"
      (block as unknown as { select?: () => void })?.select?.();
    } catch (e) {
      console.warn("[AppLab] failed to add block:", e);
    }
  }

  function makeVariable() {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
      // Blockly's stock create-variable dialog (asks for a name).
      const VariablesNS = (Blockly as unknown as {
        Variables: { createVariableButtonHandler(ws: Blockly.WorkspaceSvg): void };
      }).Variables;
      VariablesNS.createVariableButtonHandler(ws);
    } catch (e) {
      console.warn("[AppLab] failed to create variable:", e);
    }
  }

  return (
    <div className="flex flex-col" style={{ padding: "8px 0" }}>
      <div
        className="px-3 py-1 text-[10px] uppercase tracking-wider font-extrabold"
        style={{ color: "var(--ctp-mauve)" }}
      >
        🧩 Blocks
      </div>
      <div className="flex flex-col gap-0.5 mt-1">
        {ITEMS.map((item, blocklyIdx) => {
          if (item.kind === "sep") {
            return (
              <div
                key={`sep-${blocklyIdx}`}
                className="my-1 mx-3"
                style={{ borderTop: "1px solid var(--ctp-surface0)" }}
              />
            );
          }
          const isExpanded = expandedIdx === blocklyIdx;
          const accent = toCssColor(item.colour);
          const { emoji, label } = splitNameEmoji(item.name);
          return (
            <div key={`cat-${blocklyIdx}`}>
              {/* Accordion header */}
              <button
                onClick={() => {
                  const next = isExpanded ? null : blocklyIdx;
                  setExpandedIdx(next);
                  // Also sync Blockly's flyout to this category so its
                  // visible block palette matches the sidebar selection.
                  if (next !== null) syncFlyoutToCategory(next);
                }}
                className="w-full flex items-center justify-between gap-2 px-3 py-1.5 mx-1 rounded-lg text-left transition-all"
                style={{
                  background: isExpanded
                    ? `linear-gradient(135deg, ${accent}33, ${accent}11)`
                    : "transparent",
                  boxShadow: isExpanded
                    ? `inset 3px 0 0 ${accent}, inset 0 0 0 1px ${accent}26`
                    : `inset 3px 0 0 ${accent}`,
                  color: isExpanded ? "var(--ctp-text)" : "var(--ctp-subtext1)",
                  fontWeight: isExpanded ? 700 : 600,
                }}
                title={isExpanded ? `Collapse ${label}` : `Expand ${label}`}
              >
                <span className="flex items-center gap-2">
                  <span style={{ fontSize: 16, lineHeight: 1 }}>{emoji}</span>
                  <span style={{ fontSize: 13 }}>{label}</span>
                </span>
                <span style={{ fontSize: 9, color: "var(--ctp-overlay1)" }}>
                  {isExpanded ? "▼" : "▶"}
                </span>
              </button>

              {/* Accordion body — only renders when expanded so DOM stays light */}
              {isExpanded && (
                <div className="mx-3 my-2 flex flex-col gap-1.5">
                  {item.custom === "VARIABLE" ? (
                    <>
                      <button
                        onClick={makeVariable}
                        className="px-2.5 py-2 rounded-md text-[12px] text-left press-bounce font-extrabold"
                        style={{
                          background: accent,
                          color: "white",
                          border: "2px solid rgba(255,255,255,0.18)",
                          boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.20)",
                        }}
                      >
                        ➕ Make a Variable
                      </button>
                      <div
                        className="px-2 text-[10px] italic"
                        style={{ color: "var(--ctp-overlay0)" }}
                      >
                        After making one, use the "set / change" blocks below.
                      </div>
                      {[
                        { kind: "block", type: "variables_set" } as ToolboxBlock,
                        { kind: "block", type: "math_change" } as ToolboxBlock,
                        { kind: "block", type: "variables_get" } as ToolboxBlock,
                      ].map((b) => (
                        <BlockPill key={b.type} block={b} accent={accent} onClick={() => addBlock(b)} />
                      ))}
                    </>
                  ) : item.custom === "PROCEDURE" ? (
                    <div
                      className="px-2 py-2 text-[11px] italic"
                      style={{ color: "var(--ctp-overlay0)" }}
                    >
                      Right-click in the workspace → "Make a function"
                    </div>
                  ) : (
                    item.contents?.filter((c) => c.kind === "block").map((b, i) => (
                      <BlockPill key={`${b.type}-${i}`} block={b} accent={accent} onClick={() => addBlock(b)} />
                    ))
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/**
 * A single colored block pill in the accordion body. Click to add to the
 * workspace. Uses the category's accent color so kids learn the
 * "yellow = Events, purple = Looks" mapping by association.
 */
function BlockPill({
  block,
  accent,
  onClick,
}: {
  block: { type: string };
  accent: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="px-2.5 py-2 rounded-md text-[12px] text-left press-bounce transition-all"
      style={{
        background: accent,
        color: "white",
        border: "2px solid rgba(255,255,255,0.15)",
        boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.18), 0 1px 2px rgba(0,0,0,0.25)",
        fontWeight: 600,
        lineHeight: 1.25,
      }}
      title="Click to add this block to your workspace"
    >
      {labelForBlock(block.type)}
    </button>
  );
}
