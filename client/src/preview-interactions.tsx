/** Standalone LOCAL preview of the pv-fill discovery panels + the objective/recap board.
 *  Dev scaffolding only. Verifies the clay/teal/purple colour code. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";
import { TowerLearnBoard } from "@/components/concepts/TowerLearnBoard";

const FillFloor = LESSON_INTERACTIONS["pv-fill-floor"];
const FillTower = LESSON_INTERACTIONS["pv-fill-tower"];
const noop = () => {};

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ background: "#fff", borderRadius: 16, padding: 12, boxShadow: "0 6px 18px rgba(40,80,60,.14)" }}>
      <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", marginBottom: 8 }}>{title}</div>
      <div style={{ width: 460, height: 340, borderRadius: 12, overflow: "hidden", background: "#f4f7f4" }}>{children}</div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#eef3ef", display: "flex", flexDirection: "column", gap: 20 }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Maya's Tower Crew — discovery panels + boards (colour code check)</h1>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <Panel title="pv-fill-floor (tap + Add a room x10 → teal floor)"><FillFloor onDone={noop} /></Panel>
        <Panel title="pv-fill-tower (tap + Add a floor x10 → purple tower)"><FillTower onDone={noop} /></Panel>
      </div>
      <div style={{ display: "flex", gap: 20, flexWrap: "wrap" }}>
        <div style={{ width: 660, height: 300, background: "#fff", borderRadius: 16, boxShadow: "0 6px 18px rgba(40,80,60,.14)" }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", padding: "8px 12px 0" }}>objective board (room=clay, floor=teal, tower=purple)</div>
          <TowerLearnBoard variant="objective" />
        </div>
        <div style={{ width: 660, height: 300, background: "#fff", borderRadius: 16, boxShadow: "0 6px 18px rgba(40,80,60,.14)" }}>
          <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", padding: "8px 12px 0" }}>recap board</div>
          <TowerLearnBoard variant="recap" />
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
