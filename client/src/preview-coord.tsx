/**
 * Playable harness for the coord stage, both quadrant modes side by side.
 * Exists to prove, before any lesson content is authored, that:
 *   · quadrants:1 crops to the first quadrant (Grade 5, CCSS 5.G.A.2)
 *   · quadrants:4 shows all four (Grade 6, 6.NS.C.6b/8)
 *   · a WRONG tap says the right thing — especially the (y,x) transposition
 *   open /preview-coord.html
 */
import "./fonts-self-hosted.css";
import "./fonts-noto-emoji.css";
import "./index.css";
import { useRef } from "react";
import { createRoot } from "react-dom/client";
import { CoordStage } from "@/lib/blockly/stages/CoordStage";

function Board({ title, config }: { title: string; config: Record<string, unknown> }) {
  const ref = useRef(null);
  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ color: "#fff", fontSize: 12, fontWeight: 800, margin: "6px 0" }}>
        {title} — {JSON.stringify(config)}
      </div>
      <div style={{ position: "relative", width: 620, height: 400, overflow: "hidden", borderRadius: 12, background: "#fff" }}>
        {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
        <CoordStage ref={ref} config={config as any} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ padding: 14, background: "#111", display: "flex", gap: 16, flexWrap: "wrap" }}>
    <Board
      title="G5 · first quadrant"
      config={{ mode: "solve", quadrants: 1, simpleClues: true, targets: [{ x: 3, y: 2, key: "chest" }] }}
    />
    <Board
      title="G6 · all four quadrants"
      config={{ mode: "solve", quadrants: 4, targets: [{ x: -4, y: 2, key: "coins" }] }}
    />
    <Board
      title="G5 · transposition probe — target (2,6), tap (6,2)"
      config={{ mode: "solve", quadrants: 1, simpleClues: true, targets: [{ x: 2, y: 6, key: "key" }] }}
    />
  </div>,
);
