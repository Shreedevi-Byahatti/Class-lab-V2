// Read-only Blockly preview of a student's saved workspace. Used in the
// room detail page (overview) and the in-workspace peek panel.
//
// The workspace is injected ONCE and refreshed in place on every
// realtime update: re-injecting per update made blocks flash at their
// raw coordinates and then visibly snap to center. Now we center only
// on the first load and preserve the teacher's scroll/zoom afterwards.
import { useEffect, useRef, useState } from "react";
// Blockly latches its stylesheet on the first inject(); injectBlockly() owns that
// ordering (and registers the scoped continuous-toolbox CSS) so no surface can
// inject before it. Never call Blockly.inject() directly — see lib/blockly/inject.ts.
import { injectBlockly } from "@/lib/blockly/inject";

import * as Blockly from "blockly/core";
import "blockly/blocks";
import { installBlocklyLocale } from "@/lib/blockly/locale";
// EVERY block set a lesson can use (the same list as TeacherKeyBlocks, plus
// world). A missing set made the whole mirror blank: World Cup's blocks failed
// with "Invalid block definition for type: shootout_shoot" (staging,
// 2026-10-29), and so would Archery, web, Python and world programs.
import "@/lib/blockly/blocks"; // ClassLab block definitions
import "@/lib/blockly/blocks-movement";
import "@/lib/blockly/blocks-workshop";
import "@/lib/blockly/blocks-shootout";
import "@/lib/blockly/blocks-shootout-events";
import "@/lib/blockly/blocks-archery";
import "@/lib/blockly/blocks-web";
import "@/lib/blockly/blocks-python";
import "@/lib/blockly/blocks-world";
import "@/lib/blockly/blocks-yard"; // the Sorting Yard's ask + put (Teach the Machine code steps)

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
  // A workspace that can't be drawn says so, instead of leaving the teacher a
  // blank box (the teacher must never see an empty preview).
  const [failed, setFailed] = useState(false);

  // Inject once per container mount (the container only renders when
  // there are blocks to show).
  useEffect(() => {
    if (!hasBlocks || !containerRef.current) return;
    const ws = injectBlockly(containerRef.current, {
      readOnly: true,
      theme: READONLY_THEME,
      renderer: "zelos",
      trashcan: false,
      scrollbars: true,
      // first load fits the whole program (wide World Cup / Planner stacks were
      // cut at the edge), never larger than 0.8 and never unreadably small
      zoom: { controls: false, wheel: false, startScale: 0.8, maxScale: 0.8, minScale: 0.2 },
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
      setFailed(false);
      if (centeredRef.current) {
        ws.setScale(scale);
        ws.scroll(scrollX, scrollY);
      } else {
        centeredRef.current = true;
        // fit once the panel has its real size (measuring before layout cut
        // tall programs at the bottom and wide ones at the right)
        const fit = () => { Blockly.svgResize(ws); ws.zoomToFit(); ws.scrollCenter(); };
        fit();
        requestAnimationFrame(() => requestAnimationFrame(fit));
      }
    } catch (e) {
      console.warn("[mirror] failed to load workspace:", e);
      setFailed(true);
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
    <div className="relative" style={{ height }}>
      <div
        ref={containerRef}
        className="rounded-lg overflow-hidden h-full"
        style={{ background: "#1e1e2e", border: "1px solid var(--ctp-surface0)" }}
        data-testid="blocks-mirror"
      />
      {failed && (
        <div
          className="absolute inset-0 rounded-lg flex items-center justify-center text-center text-[12px] px-4"
          style={{ background: "var(--ctp-mantle)", color: "var(--ctp-subtext0)" }}
          data-testid="blocks-mirror-failed"
        >
          The student has blocks here, but this view can't draw them yet. Their step and progress are shown above.
        </div>
      )}
    </div>
  );
}
