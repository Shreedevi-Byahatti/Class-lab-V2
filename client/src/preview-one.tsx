import "./index.css";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { BridgeGameScene } from "@/lib/blockly/stages/BridgeGame";
const q = new URLSearchParams(location.search);
const cfg: any = { scene: q.get("scene") || "span", sound: false };
for (const k of ["num", "den", "parts", "start"]) if (q.get(k)) cfg[k] = Number(q.get(k));
if (q.get("an")) cfg.a = { n: Number(q.get("an")), m: q.get("am") ? Number(q.get("am")) : undefined };
if (q.get("bn")) cfg.b = { n: Number(q.get("bn")), m: q.get("bm") ? Number(q.get("bm")) : undefined };
if (q.get("pick")) cfg.pick = q.get("pick") === "true";
function App() {
  useEffect(() => {
    if (q.get("auto") !== "win") return;
    const iv = setInterval(() => {
      const b = [...document.querySelectorAll("button")].find((x) => /lay|planks/i.test(x.textContent || ""));
      if (b) (b as HTMLElement).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    }, 320);
    const stop = setTimeout(() => clearInterval(iv), 4000);
    return () => { clearInterval(iv); clearTimeout(stop); };
  }, []);
  return <div style={{ width: "100vw", height: "100vh", background: "#0b0b0b", display: "grid", placeItems: "center" }}>
    <div style={{ width: "min(100vw, 177.78vh)", aspectRatio: "16 / 9", boxShadow: "0 0 0 1px #333" }}>
      <BridgeGameScene {...cfg} />
    </div>
  </div>;
}
createRoot(document.getElementById("root")!).render(<App />);
