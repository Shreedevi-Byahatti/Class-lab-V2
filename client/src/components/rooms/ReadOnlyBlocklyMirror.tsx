// Read-only Blockly preview of a student's saved workspace. Used in the
// room detail page (overview) and the in-workspace peek panel.
//
// The workspace is injected ONCE and refreshed in place on every
// realtime update: re-injecting per update made blocks flash at their
// raw coordinates and then visibly snap to center. Now we center only
// on the first load and preserve the teacher's scroll/zoom afterwards.
import { useEffect, useRef } from "react";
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
import "blockly/blocks";
import { installBlocklyLocale } from "@/lib/blockly/locale";
import "@/lib/blockly/blocks"; // ClassLab block definitions
import "@/lib/blockly/blocks-movement";
import "@/lib/blockly/blocks-workshop";

installBlocklyLocale();

const READONLY_THEME = Blockly.Theme.defineTheme("classlab-readonly", {
  name: "classlab-readonly",
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: "#1e1e2e",
    scrollbarColour:           "#45475a",
    scrollbarOpacity:          0.4,
  },
  fontStyle: {
    family: "Inter, -apple-system, BlinkMacSystemFont, system-ui, sans-serif",
    weight: "700",
    size: 13,
  },
});

export function ReadOnlyBlocklyMirror({
  blocksJson,
  height = 380,
}: {
  blocksJson: unknown | null;
  height?: number;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const wsRef = useRef<Blockly.WorkspaceSvg | null>(null);
  const centeredRef = useRef(false);
  const hasBlocks = blocksJson != null;

  // Inject once per container mount (the container only renders when
  // there are blocks to show).
  useEffect(() => {
    if (!hasBlocks || !containerRef.current) return;
    const ws = Blockly.inject(containerRef.current, {
      readOnly: true,
      theme: READONLY_THEME,
      renderer: "zelos",
      trashcan: false,
      scrollbars: true,
      zoom: { controls: false, wheel: false, startScale: 0.8 },
      move: { drag: true, wheel: true, scrollbars: true },
    });
    wsRef.current = ws;
    centeredRef.current = false;

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    ro.observe(containerRef.current);
    requestAnimationFrame(() => Blockly.svgResize(ws));

    return () => {
      ro.disconnect();
      try { ws.dispose(); } catch { /* ignore */ }
      wsRef.current = null;
    };
  }, [hasBlocks]);

  // Load / refresh the blocks in place. First load centers the stack;
  // every later update restores the previous viewport so the picture
  // stays planted while blocks change.
  useEffect(() => {
    const ws = wsRef.current;
    if (!ws || !blocksJson) return;
    const scale = ws.scale;
    const scrollX = ws.scrollX;
    const scrollY = ws.scrollY;
    try {
      ws.clear();
      Blockly.serialization.workspaces.load(blocksJson as object, ws);
      if (centeredRef.current) {
        ws.setScale(scale);
        ws.scroll(scrollX, scrollY);
      } else {
        ws.scrollCenter();
        centeredRef.current = true;
      }
    } catch (e) {
      console.warn("[mirror] failed to load workspace:", e);
    }
  }, [blocksJson]);

  if (!hasBlocks) {
    return (
      <div
        className="rounded-lg flex items-center justify-center text-[12px]"
        style={{ height, background: "var(--ctp-mantle)", color: "var(--ctp-overlay0)" }}
      >
        No blocks placed yet
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="rounded-lg overflow-hidden"
      style={{ height, background: "#1e1e2e", border: "1px solid var(--ctp-surface0)" }}
    />
  );
}
