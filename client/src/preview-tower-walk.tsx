/** Deterministic Tower walk: mounts ONE TowerStage and drives the engine's window
 *  harness from a rAF poll (rAF runs under headless virtual-time; setTimeout starves).
 *  ?stage=h,f,o instantly builds that lot · ?girder=1 → 406 zero-floor · ?cmp=1 compare
 *  ?s=WxH panel size. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { TowerStage, type TowerStageConfig } from "@/lib/blockly/stages/TowerStage";

const q = new URLSearchParams(location.search);
const [w, h] = (q.get("s") || "440x820").split("x").map(Number);
const compare = q.get("cmp");
const ambient = q.get("ambient");
const create = q.get("create");
const hold = q.get("hold");
const girder = q.get("girder");
const stage = girder ? [4, 0, 6] : (q.get("stage") || "2,3,4").split(",").map(Number);
const target = stage[0] * 100 + stage[1] * 10 + stage[2];

const config: TowerStageConfig = create
  ? { mode: "create", chooseFrom: [124, 213, 250, 305, 342] }
  : ambient
  ? { ambient: true, target }
  : compare
  ? { mode: "compare", compareA: 340, compareB: 380 }
  : { mode: "build", target, ...(hold ? { holdTopOut: true } : {}) };

function App() {
  return (
    <div style={{ width: "100vw", height: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#0b1512" }}>
      <div style={{ width: w, height: h, overflow: "hidden", borderRadius: 14, boxShadow: "0 10px 40px rgba(0,0,0,.5)" }}>
        <TowerStage config={config} />
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

if (!compare && !create) {
  const tick = () => {
    const wn = window as any;
    if (typeof wn.__stage === "function") {
      try { if (girder) wn.__setGirder(true); wn.__stage(stage[0], stage[1], stage[2]); } catch { /* ignore */ }
      return;
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
