import { useEffect, useRef } from "react";
import { mountCoord, mountCoordAmbient, type CoordConfig as EngineConfig } from "./coordEngine";

/** CoordGame — "Treasure Map Builder" (Grade-5 coordinate geometry, CCSS
 *  5.G.A.1/A.2). A coded 2D coordinate-plane treasure game (all four
 *  quadrants). The heavy imperative SVG engine lives in coordEngine.ts; this
 *  thin React surface just mounts it into a host div and reports the win.
 *  See CoordStage.tsx for the MazeStageRef registry wrapper. */

export type CoordSceneConfig = Partial<EngineConfig> & { scene?: "ambient"; ambient?: boolean };

export function CoordGameScene(props: { config: CoordSceneConfig; onWin?: () => void }) {
  const { config, onWin } = props;
  const hostRef = useRef<HTMLDivElement | null>(null);
  const onWinRef = useRef(onWin);
  onWinRef.current = onWin;
  const ambient = config?.scene === "ambient" || !!config?.ambient;
  // Re-mount when ambient flips or the config identity changes (new task).
  const sig = ambient ? "ambient" : JSON.stringify(config);

  useEffect(() => {
    const root = hostRef.current;
    if (!root) return;
    const handle = ambient
      ? mountCoordAmbient(root)
      : mountCoord(root, config as EngineConfig, { onComplete: () => onWinRef.current?.() });
    return () => handle.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ambient, sig]);

  return <div ref={hostRef} className="relative w-full h-full overflow-hidden" />;
}
