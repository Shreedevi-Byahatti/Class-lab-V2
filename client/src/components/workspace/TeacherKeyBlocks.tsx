/**
 * The 🗝️ teacher key's REAL-BLOCKS solution canvas, split out of TeacherKeyCard
 * so the card itself (rendered on every lesson's teaching board) stays free of
 * blockly/core. TeacherKeyCard loads this through React.lazy only when a step
 * actually carries `solutionBlocks`, i.e. only for teachers on block lessons.
 */
import { useEffect, useRef } from "react";
// MUST be evaluated before this module injects a Blockly workspace.
// @blockly/continuous-toolbox calls Blockly.Css.register() at MODULE scope, and
// Blockly throws "CSS already injected" if that runs after any inject(). The
// plugin lives in the lazily-loaded AppLabPanel chunk, so whenever another
// surface injected first (ConceptBeats renders hidden block previews on every
// lesson), opening BlockLab threw and the app ErrorBoundary showed
// "Something didn't load". A side-effect import here pins the order: ES modules
// evaluate imports before the module body, so registration always precedes inject.
import { ensureContinuousToolbox } from "@/lib/blockly/registerContinuousToolbox";
ensureContinuousToolbox();

import * as Blockly from "blockly/core";
import "blockly/blocks";
import { CLASSLAB_THEME } from "@/lib/blockly/theme";
import { installBlocklyLocale } from "@/lib/blockly/locale";
// The canvas must know every block type a lesson can put in a key. These are
// the same registrations AppLabPanel / WebBlockLab perform at module load; a
// module evaluates once, so this costs nothing when the lab is already open and
// keeps the key self-sufficient when it is opened first (e.g. on a teach step).
import "@/lib/blockly/blocks";
import "@/lib/blockly/blocks-movement";
import "@/lib/blockly/blocks-workshop";
import "@/lib/blockly/blocks-shootout";
import "@/lib/blockly/blocks-shootout-events";
import "@/lib/blockly/blocks-archery";
import "@/lib/blockly/blocks-web";

installBlocklyLocale();

/** REAL-BLOCKS solution: a tiny read-only Blockly canvas with the SAME
 *  renderer/theme as the main workspace, loaded with the step's `solutionBlocks`
 *  and zoomed to fit — the finished build a facilitator can eyeball or run. */
export default function TeacherKeyBlocks({ blocks, height = 300 }: { blocks: object; height?: number }) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    const ws = Blockly.inject(host, {
      readOnly: true,
      renderer: "zelos",
      theme: CLASSLAB_THEME,
      zoom: { controls: false, wheel: false, pinch: false, startScale: 0.62 },
      move: { scrollbars: false, drag: false, wheel: false },
      sounds: false,
    });
    let fitTimer: number | undefined;
    // Manual fit — zoomToFit() THROWS on this scrollbar-less readOnly workspace.
    // Scale to the blocks' bounding box and centre the canvas by hand.
    const fit = () => {
      try {
        Blockly.svgResize(ws);
        const box = ws.getBlocksBoundingBox();
        const bw = box.right - box.left;
        const bh = box.bottom - box.top;
        const hw = host.clientWidth - 16;
        const hh = host.clientHeight - 16;
        if (bw <= 0 || bh <= 0 || hw <= 0 || hh <= 0) return;
        const scale = Math.min(0.9, hw / bw, hh / bh);
        ws.setScale(scale);
        ws.translate((host.clientWidth - bw * scale) / 2 - box.left * scale, (host.clientHeight - bh * scale) / 2 - box.top * scale);
      } catch {
        /* leave the canvas as loaded */
      }
    };
    try {
      Blockly.serialization.workspaces.load(blocks as never, ws);
      fitTimer = window.setTimeout(fit, 60);
      fit();
    } catch {
      /* malformed solution JSON → leave the canvas empty */
    }
    return () => { window.clearTimeout(fitTimer); ws.dispose(); };
  }, [blocks]);
  return <div ref={hostRef} style={{ width: "100%", height, borderRadius: 12, overflow: "hidden", background: "var(--ctp-base)" }} />;
}
