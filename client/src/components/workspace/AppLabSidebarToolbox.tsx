import { useEffect, useRef, useState } from "react";
// MUST be evaluated before this module injects a Blockly workspace.
// @blockly/continuous-toolbox registers its stylesheet inside
// registerContinuousToolbox() — NOT at module scope — and Blockly throws
// "CSS already injected" once any inject() has run. The plugin lives in the
// lazily-loaded AppLabPanel chunk, so whenever another surface injected first
// (ConceptBeats draws real block figures on lesson beats), opening BlockLab
// threw and the ErrorBoundary showed "Something didn't load".
// A bare `import "@blockly/continuous-toolbox"` here was a NO-OP: importing the
// package registers nothing, and Rollup elided it (byte-identical build).
// So: import the shared module that owns the stylesheet and CALL it. ES modules
// evaluate imports before the module body, which pins registration ahead of the
// inject below, and a call expression is never tree-shaken away.
// scripts/blockly-css-order-check.mjs fails CI if an injector drops this.
import { ensureContinuousToolboxCss } from "@/lib/blockly/continuousToolboxCss";
ensureContinuousToolboxCss();

import * as Blockly from "blockly/core";
import "@/lib/blockly/blocks"; // ensure custom blocks + JS generators are registered
import { TOOLBOX } from "@/lib/blockly/toolbox";

/**
 * AppLab's block library, rendered as an accordion INSIDE the left
 * sidebar (above the Assets section). Each expanded category shows the
 * ACTUAL Blockly-rendered blocks (full visual fidelity, shape, color,
 * inputs, dropdowns), NOT text approximations.
 *
 * How real Blockly blocks end up in our sidebar:
 *
 *   ┌─────────────────────────────────────────────────────────────────┐
 *   │ 1. On mount, useBlockPreviews() injects a hidden offscreen      │
 *   │    Blockly workspace into document.body (left:-99999px).        │
 *   │                                                                 │
 *   │ 2. For every block type referenced in TOOLBOX.contents, we add  │
 *   │    one instance to the hidden workspace, capture its SVG via    │
 *   │    block.getSvgRoot() + getBBox(), then dispose the instance.   │
 *   │                                                                 │
 *   │ 3. Each capture is wrapped in its own <svg> with viewBox set to │
 *   │    the bbox, and Blockly's <defs> (gradients/shadow filters)    │
 *   │    inlined so the visual survives outside the workspace SVG.    │
 *   │                                                                 │
 *   │ 4. The accordion pills render that SVG string via               │
 *   │    dangerouslySetInnerHTML, the kid sees the actual block.     │
 *   │                                                                 │
 *   │ 5. Click on the pill = Blockly.serialization.blocks.append on   │
 *   │    the MAIN workspace, preserving shadow defaults from TOOLBOX. │
 *   └─────────────────────────────────────────────────────────────────┘
 *
 * Click-to-add (not drag) was chosen because:
 *   - Pre-readers / touch users struggle with precise drag from a small
 *     sidebar pill into a large workspace
 *   - Cross-workspace drag in Blockly requires re-wiring its internal
 *     drag manager, significantly more code and brittle to upgrades
 *   - One tap → block appears + is selected at the workspace top-left
 *     → kid drags it around IN the workspace (Blockly's native
 *     well-tested drag affordance still works)
 *
 * Variables + Procedures use Blockly's native dialogs since their flyout
 * contents are dynamic (depend on what variables/procs the kid defined).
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

type BlockPreview = { svg: string; width: number; height: number };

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

/**
 * Spin up an offscreen Blockly workspace once on mount, render every
 * TOOLBOX block in it, capture each block's SVG + bbox, then return the
 * preview map. Hidden workspace + its DOM container are disposed on
 * unmount.
 */
function useBlockPreviews(): Map<string, BlockPreview> {
  const [previews, setPreviews] = useState<Map<string, BlockPreview>>(new Map());

  useEffect(() => {
    const hiddenDiv = document.createElement("div");
    hiddenDiv.style.cssText =
      "position:absolute; left:-99999px; top:-99999px; width:800px; height:1600px; pointer-events:none;";
    document.body.appendChild(hiddenDiv);

    let ws: Blockly.WorkspaceSvg | null = null;
    const captured = new Map<string, BlockPreview>();

    try {
      ws = Blockly.inject(hiddenDiv, {
        renderer: "zelos",
        readOnly: true,
        sounds: false,
        // Suppress everything except block rendering.
        trashcan: false,
        zoom: { startScale: 1.0 },
        move: { scrollbars: false, drag: false, wheel: false },
      });

      // Gather every block referenced by the TOOLBOX config.
      const blockConfigs: ToolboxBlock[] = [];
      for (const item of ITEMS) {
        if (item.kind !== "category") continue;
        if (!item.contents) continue;
        for (const b of item.contents) {
          if (b.kind === "block") blockConfigs.push(b);
        }
      }
      // Standard Blockly blocks for the Variables category (which uses
      // `custom: "VARIABLE"` and so doesn't list its blocks explicitly).
      // We render previews for the three standard variable-use blocks
      // since kids will want to drop them after creating a variable.
      blockConfigs.push(
        { kind: "block", type: "variables_set" },
        { kind: "block", type: "math_change" },
        { kind: "block", type: "variables_get" },
      );

      // Grab Blockly's workspace-level <defs> (shadow filter, gradients
      // for the Zelos renderer). Inline it into each preview SVG so the
      // block's url(#…) references resolve outside the parent workspace.
      const wsSvg = (ws as unknown as { getParentSvg: () => SVGElement }).getParentSvg();
      const defsEl = wsSvg.querySelector("defs");
      const defsHtml = defsEl ? defsEl.outerHTML : "";

      for (const cfg of blockConfigs) {
        try {
          const state = {
            type: cfg.type,
            ...(cfg.inputs ? { inputs: cfg.inputs } : {}),
            ...(cfg.fields ? { fields: cfg.fields } : {}),
          } as unknown as Blockly.serialization.blocks.State;
          const block = Blockly.serialization.blocks.append(state, ws) as Blockly.BlockSvg | null;
          if (!block) continue;
          const svgRoot = block.getSvgRoot();
          if (!svgRoot) continue;
          // Force a fresh layout pass before measuring.
          (block as Blockly.BlockSvg).render?.();
          const bbox = svgRoot.getBBox();
          if (bbox.width < 1 || bbox.height < 1) {
            block.dispose(false);
            continue;
          }
          // viewBox padding so the stroke/shadow doesn't get clipped.
          const pad = 4;
          const vbX = bbox.x - pad;
          const vbY = bbox.y - pad;
          const vbW = bbox.width + pad * 2;
          const vbH = bbox.height + pad * 2;
          const svgString =
            `<svg xmlns="http://www.w3.org/2000/svg" ` +
            `width="${Math.ceil(vbW)}" height="${Math.ceil(vbH)}" ` +
            `viewBox="${vbX} ${vbY} ${vbW} ${vbH}" ` +
            `style="display:block; max-width:100%; height:auto;">` +
            defsHtml +
            svgRoot.outerHTML +
            `</svg>`;
          captured.set(cfg.type, { svg: svgString, width: vbW, height: vbH });
          block.dispose(false);
        } catch (e) {
          // Skip blocks that fail to render (e.g. ones that need workspace
          // context we don't have offscreen, Procedures dropdowns etc).
          // The accordion will fall back to a text label for those.
          if (typeof console !== "undefined") {
            console.warn("[AppLab preview] failed for", cfg.type, e);
          }
        }
      }
      setPreviews(captured);
    } catch (e) {
      console.warn("[AppLab] preview workspace setup failed:", e);
    }

    return () => {
      try { ws?.dispose(); } catch { /* ignore */ }
      hiddenDiv.remove();
    };
  }, []);

  return previews;
}

export function AppLabSidebarToolbox({
  workspaceRef,
}: {
  workspaceRef: React.MutableRefObject<Blockly.WorkspaceSvg | null>;
}) {
  // Single-expand accordion. Default to first category (Events) open so
  // the kid immediately sees blocks instead of a stack of closed headers.
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const previews = useBlockPreviews();

  /** Sync Blockly's flyout to the given category. We no longer DISPLAY
   *  the flyout (hidden via CSS) but Blockly still tracks the "current
   *  category", keeping the sidebar selection synced with Blockly is
   *  good hygiene in case other code reads it (e.g. validators). */
  function syncFlyoutToCategory(catIdx: number) {
    const ws = workspaceRef.current;
    const tb = ws?.getToolbox?.();
    try {
      (tb as { selectItemByPosition?: (p: number) => void } | null)
        ?.selectItemByPosition?.(catIdx);
    } catch {
      /* ignore */
    }
  }

  /** Add a block to the MAIN workspace via Blockly's serialization API,
   *  preserving the shadow-block defaults from TOOLBOX (e.g. "Hello!"
   *  text default in looks_say_for_seconds). */
  function addBlock(blockConfig: ToolboxBlock) {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
      const offset = (ws.getAllBlocks(false).length % 6) * 12;
      const blockState = {
        type: blockConfig.type,
        ...(blockConfig.inputs ? { inputs: blockConfig.inputs } : {}),
        ...(blockConfig.fields ? { fields: blockConfig.fields } : {}),
        x: 40 + offset,
        y: 40 + offset,
      } as unknown as Blockly.serialization.blocks.State;
      const block = Blockly.serialization.blocks.append(blockState, ws);
      (block as unknown as { select?: () => void })?.select?.();
    } catch (e) {
      console.warn("[AppLab] failed to add block:", e);
    }
  }

  function makeVariable() {
    const ws = workspaceRef.current;
    if (!ws) return;
    try {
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
              <button
                onClick={() => {
                  const next = isExpanded ? null : blocklyIdx;
                  setExpandedIdx(next);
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
                  {isExpanded ? "▼" : "▸"}
                </span>
              </button>

              {isExpanded && (
                <div className="mx-3 my-2 flex flex-col gap-2 items-start">
                  {item.custom === "VARIABLE" ? (
                    <>
                      <button
                        onClick={makeVariable}
                        className="px-2.5 py-2 rounded-md text-[12px] press-bounce font-extrabold"
                        style={{
                          background: accent,
                          color: "white",
                          border: "2px solid rgba(255,255,255,0.18)",
                          boxShadow: "inset 0 -2px 0 rgba(0,0,0,0.20)",
                          alignSelf: "stretch",
                          textAlign: "left",
                        }}
                      >
                        ➕ Make a Variable
                      </button>
                      <BlockPreview blockType="variables_set" previews={previews} onClick={() => addBlock({ kind: "block", type: "variables_set" })} />
                      <BlockPreview blockType="math_change" previews={previews} onClick={() => addBlock({ kind: "block", type: "math_change" })} />
                      <BlockPreview blockType="variables_get" previews={previews} onClick={() => addBlock({ kind: "block", type: "variables_get" })} />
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
                      <BlockPreview
                        key={`${b.type}-${i}`}
                        blockType={b.type}
                        previews={previews}
                        onClick={() => addBlock(b)}
                      />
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
 * Renders a single Blockly-rendered block (the SVG capture) inside a
 * clickable button. If the preview hasn't been captured yet (slow first
 * paint or render failure), falls back to a tiny placeholder so the
 * accordion never looks empty.
 */
function BlockPreview({
  blockType,
  previews,
  onClick,
}: {
  blockType: string;
  previews: Map<string, BlockPreview>;
  onClick: () => void;
}) {
  const preview = previews.get(blockType);
  return (
    <button
      onClick={onClick}
      className="press-bounce transition-transform"
      style={{
        background: "transparent",
        border: "none",
        padding: 0,
        cursor: "pointer",
        display: "block",
        textAlign: "left",
        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.35))",
      }}
      title="Click to add this block to your workspace"
    >
      {preview ? (
        <div
          style={{ pointerEvents: "none", lineHeight: 0 }}
          dangerouslySetInnerHTML={{ __html: preview.svg }}
        />
      ) : (
        <div
          style={{
            width: 160,
            height: 28,
            background: "rgba(255,255,255,0.05)",
            borderRadius: 4,
          }}
        />
      )}
    </button>
  );
}
