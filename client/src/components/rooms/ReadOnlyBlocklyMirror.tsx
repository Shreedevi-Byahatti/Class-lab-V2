// Read-only Blockly preview of a student's saved workspace. Used in the
// room detail page (overview) and later in the in-workspace peek panel.
// Re-mounts the workspace whenever `blocksJson` changes (the dashboard
// resubscribes to student_progress via realtime, which feeds this).
import { useEffect, useRef } from "react";
import * as Blockly from "blockly/core";
import "blockly/blocks";
import * as En from "blockly/msg/en";
import "@/lib/blockly/blocks"; // ClassLab block definitions
import "@/lib/blockly/blocks-movement";
import "@/lib/blockly/blocks-workshop";

Blockly.setLocale(En as unknown as Record<string, string>);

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

  useEffect(() => {
    if (!containerRef.current) return;
    if (wsRef.current) {
      try { wsRef.current.dispose(); } catch { /* ignore */ }
      wsRef.current = null;
    }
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

    if (blocksJson) {
      try {
        Blockly.serialization.workspaces.load(blocksJson as object, ws);
        // Center the loaded blocks so the kid's stack is visible without
        // the teacher having to pan.
        ws.scrollCenter();
      } catch (e) {
        console.warn("[mirror] failed to load workspace:", e);
      }
    }

    const ro = new ResizeObserver(() => Blockly.svgResize(ws));
    if (containerRef.current) ro.observe(containerRef.current);
    requestAnimationFrame(() => Blockly.svgResize(ws));

    return () => {
      ro.disconnect();
      try { ws.dispose(); } catch { /* ignore */ }
      wsRef.current = null;
    };
  }, [blocksJson]);

  if (!blocksJson) {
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
