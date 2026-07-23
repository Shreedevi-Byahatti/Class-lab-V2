/** DEV-ONLY: renders the REAL ConceptBeatsPlayer (fill/classicFit — the useFitBox
 *  board-scaling path) for World Cup AND the existing prod lessons (pizza, robo),
 *  to confirm the shared board change doesn't regress them. No auth/DB/network. */
import "../fonts-self-hosted.css";
import "../fonts-noto-emoji.css";
import "../index.css";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import wc from "@/data/projects/world-cup-penalties.json";
import pizza from "@/data/projects/pizza-fractions.json";
import robo from "@/data/projects/robo-big-day-out.json";

/* eslint-disable @typescript-eslint/no-explicit-any */
const allBeats = (p: any) => (p.tasks as any[]).flatMap((t) => t.theory?.beats ?? []);
const wcDiagram = allBeats(wc).find((b: any) => b?.explainer?.diagram);
// pick a rich teaching beat for each prod lesson (explainer or scene), else first beat
const richBeat = (p: any) => allBeats(p).find((b: any) => b?.explainer || b?.scene) ?? allBeats(p)[0];

function Panel({ w, h, beats, pid, label }: { w: number; h: number; beats: any[]; pid: string; label: string }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
      <div style={{ color: "#e5e7eb", font: "600 12px system-ui" }}>{label} · {w}×{h}px</div>
      <div style={{ width: w, height: h, display: "flex", flexDirection: "column", border: "1px dashed #475569", background: "var(--ctp-base)" }}>
        <ConceptBeatsPlayer fill immersive={false} className="flex-1 min-h-0" beats={beats} projectId={pid} taskId="preview" />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexWrap: "wrap", gap: 24, padding: 20, background: "#0b1020", minHeight: "100vh", alignContent: "flex-start" }}>
    <Panel w={560} h={430} beats={[wcDiagram]} pid="world-cup-penalties" label="WORLD CUP diagram (new)" />
    <Panel w={560} h={430} beats={[richBeat(pizza)]} pid="pizza-fractions" label="PIZZA beat (prod — must be unchanged)" />
    <Panel w={560} h={430} beats={[richBeat(robo)]} pid="robo-big-day-out" label="ROBO beat (prod — must be unchanged)" />
  </div>,
);
