import { useEffect, useState } from "react";
import * as Blockly from "blockly/core";
import { TOOLBOX } from "@/lib/blockly/toolbox";

/**
 * The Blockly toolbox categories, rendered as a vertical list INSIDE the
 * left sidebar (above the Assets section) instead of as a column inside
 * the AppLab tab itself.
 *
 * Why merge into the sidebar: kids reported the AppLab tab felt visually
 * crowded (toolbox + flyout + workspace + stage = 4 columns), and the
 * Assets section in the left sidebar wasn't usable while AppLab was open.
 * Merging keeps the same total info-density but gives each column more
 * room to breathe, and lets the kid see their generated assets right
 * next to the categories that consume them (the 📁 ClassLab "use my
 * asset" block).
 *
 * Click flow:
 *   onClick → setSelectedIdx + workspace.getToolbox().selectItemByPosition
 *   → Blockly swaps the flyout's contents to that category's blocks
 *
 * The Blockly toolbox HTML is hidden via CSS (.applab-merged-toolbox
 * .blocklyToolbox { display: none }) so the kid sees only our React
 * sidebar version. The flyout itself stays in the AppLab area —
 * Blockly renders it as a child of the workspace SVG, not the
 * toolbox HTML, so it survives the hide.
 */

type ToolboxItem =
  | { kind: "category"; name?: string; colour?: string }
  | { kind: "sep" };

const ITEMS = (TOOLBOX as { contents: ToolboxItem[] }).contents;

/**
 * Convert Blockly's two colour formats into a CSS color string:
 *  - HSL hue number string (e.g. "230") → hsl(230, 70%, 60%)
 *  - hex string (e.g. "#FFAB19")        → unchanged
 *  - undefined                          → grey fallback
 */
function toCssColor(c: string | undefined): string {
  if (!c) return "#888";
  if (/^\d+$/.test(c)) return `hsl(${c}, 70%, 60%)`;
  return c;
}

/** Split "🎬 Looks" into [emoji, label] so we can render them in our own layout. */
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
  // Default to first category selected. Blockly itself also auto-selects
  // the first category on mount (in AppLabPanel) so the flyout shows
  // blocks immediately — this state tracks the visual highlight in our
  // sidebar so it stays in sync.
  const [selectedIdx, setSelectedIdx] = useState(0);

  // When the sidebar mounts AND the workspace is already alive (e.g. user
  // toggled the left sidebar shut + open without leaving AppLab), re-apply
  // our visual selection to Blockly so the flyout matches.
  useEffect(() => {
    const ws = workspaceRef.current;
    if (!ws) return;
    const tb = ws.getToolbox?.();
    try {
      (tb as { selectItemByPosition?: (p: number) => void } | null)
        ?.selectItemByPosition?.(selectedIdx);
    } catch {
      /* Blockly may not be ready yet — AppLabPanel's own auto-select runs
         after first paint and will cover this case. */
    }
  }, [selectedIdx, workspaceRef]);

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
          const isSelected = selectedIdx === blocklyIdx;
          const accent = toCssColor(item.colour);
          const { emoji, label } = splitNameEmoji(item.name);
          return (
            <button
              key={`cat-${blocklyIdx}`}
              onClick={() => setSelectedIdx(blocklyIdx)}
              className="flex items-center gap-2 px-3 py-1.5 mx-1 rounded-lg text-left transition-all press-bounce"
              style={{
                background: isSelected
                  ? `linear-gradient(135deg, ${accent}33, ${accent}11)`
                  : "transparent",
                boxShadow: isSelected
                  ? `inset 3px 0 0 ${accent}, inset 0 0 0 1px ${accent}26`
                  : `inset 3px 0 0 ${accent}`,
                color: isSelected ? "var(--ctp-text)" : "var(--ctp-subtext1)",
                fontWeight: isSelected ? 700 : 600,
              }}
              title={label}
            >
              <span style={{ fontSize: 16, lineHeight: 1 }}>{emoji}</span>
              <span style={{ fontSize: 13 }}>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
