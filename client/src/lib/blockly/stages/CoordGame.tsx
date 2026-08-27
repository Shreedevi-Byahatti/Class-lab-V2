import { useEffect, useRef, useState } from "react";
import { mountCoord, mountCoordAmbient, type CoordConfig as EngineConfig } from "./coordEngine";

/** CoordGame — "Treasure Map Builder" (Grade-5 coordinate geometry, CCSS
 *  5.G.A.1/A.2). A coded 2D coordinate-plane city-map game (all four quadrants).
 *  The heavy imperative SVG engine lives in coordEngine.ts; this thin React
 *  surface mounts it and reports the win. See CoordStage.tsx for the
 *  MazeStageRef registry wrapper.
 *
 *  Layout: like every ClassLab canvas game (Bridge/Candy/Tower), the interactive
 *  board is laid out in a FIXED design-space and scaled uniformly to fit the
 *  panel — never fluid %, so it can't reflow or break at different panel sizes. */

const DESIGN_W = 1180, DESIGN_H = 760;

export type CoordSceneConfig = Partial<EngineConfig> & { scene?: "ambient"; ambient?: boolean };

export function CoordGameScene(props: { config: CoordSceneConfig; onWin?: () => void }) {
  const { config, onWin } = props;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const outerRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(1);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const ambient = config?.scene === "ambient" || !!config?.ambient;
  // Re-mount when ambient flips or the config identity changes (new task).
  const sig = ambient ? "ambient" : JSON.stringify(config);

  // Uniform fit of the fixed design-stage into the panel (interactive only).
  useEffect(() => {
    if (ambient) return;
    const el = outerRef.current;
    if (!el) return;
    const fit = () => setScale(Math.min((el.clientWidth || 1) / DESIGN_W, (el.clientHeight || 1) / DESIGN_H));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [ambient]);

  useEffect(() => {
    const root = hostRef.current;
    if (!root) return;
    const handle = ambient
      ? mountCoordAmbient(root)
      : mountCoord(root, config as EngineConfig, { onComplete: () => onWinRef.current?.() });
    return () => handle.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambient, sig]);

  // Ambient rail scene: a full-bleed decorative slice, fluid by design.
  if (ambient) return <div ref={hostRef} className="relative w-full h-full overflow-hidden" />;

  // Interactive board: fixed design-stage, scaled uniformly (the ClassLab pattern).
  return (
    <div
      ref={outerRef}
      style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", overflow: "hidden", touchAction: "none", userSelect: "none", background: "#e3d3ad" }}
    >
      <div style={{ position: "relative", flex: "0 0 auto", width: DESIGN_W, height: DESIGN_H, transform: `scale(${scale})`, transformOrigin: "center center", overflow: "hidden" }}>
        <div ref={hostRef} style={{ position: "absolute", inset: 0 }} />
      </div>
    </div>
  );
}
