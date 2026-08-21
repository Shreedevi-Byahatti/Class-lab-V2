import "./index.css";
import { createRoot } from "react-dom/client";
import { BridgeGameScene } from "@/lib/blockly/stages/BridgeGame";

// the 6 interactive puzzles the bridge lesson actually uses (from stageConfig)
const PUZZLES: { id: string; label: string; cfg: Parameters<typeof BridgeGameScene>[0] }[] = [
  { id: "cut-plank", label: "① CUT — into 4 equal parts (tap the plank)", cfg: { scene: "cut", parts: 4, orderText: "Tap the plank to cut it into 4 equal parts" } },
  { id: "match-planks", label: "② COMPARE — 1/2 vs 2/4 (equivalence → Same)", cfg: { scene: "compare", a: { n: 2, m: 1 }, b: { n: 4, m: 2 }, orderText: "1/2 and 2/4: which plank is longer? (or Same?)" } },
  { id: "longer-plank", label: "③ COMPARE — 2/3 vs 2/5 (which is longer)", cfg: { scene: "compare", a: { n: 3, m: 2 }, b: { n: 5, m: 2 }, orderText: "Which plank is longer? (or Same?)" } },
  { id: "span-5-8", label: "④ SPAN — reach 5/8 (lay 1/8 planks)", cfg: { scene: "span", num: 5, den: 8, orderText: "Lay 1/8 planks to reach 5/8" } },
  { id: "span-7-10", label: "⑤ SPAN — reach 7/10 (lay 1/10 planks)", cfg: { scene: "span", num: 7, den: 10, orderText: "Lay 1/10 planks to reach 7/10" } },
  { id: "span-9-10", label: "⑥ SPAN — reach 9/10 to finish", cfg: { scene: "span", num: 9, den: 10, orderText: "Reach 9/10 to finish the bridge" } },
];

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#20242b", minHeight: "100vh" }}>
      <h1 style={{ fontSize: 20, color: "#f2efe8", margin: "0 0 4px" }}>Bridge lesson — all 6 puzzles (flat-vector, Tower-style)</h1>
      <div style={{ fontSize: 13, color: "#9aa4b2", marginBottom: 18 }}>Every interactive stage the lesson uses. Play each: tap the plank to cut · tap the longer plank / Same · tap "+ lay" to span.</div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 22 }}>
        {PUZZLES.map((p) => (
          <div key={p.id}>
            <div style={{ fontSize: 13, fontWeight: 800, color: "#dfe6ee", margin: "0 0 6px" }}>{p.label}</div>
            <div style={{ width: "100%", aspectRatio: "1200 / 726", borderRadius: 14, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,.4)" }}>
              <BridgeGameScene {...p.cfg} sound={false} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
