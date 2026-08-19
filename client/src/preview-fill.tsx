/** Standalone LOCAL preview of the make-a-ten / make-a-hundred interaction
 *  panels. Open /preview-fill.html. No auth/DB. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { LESSON_INTERACTIONS } from "@/components/concepts/LessonInteractions";

const FillFloor = LESSON_INTERACTIONS["pv-fill-floor"];
const FillTower = LESSON_INTERACTIONS["pv-fill-tower"];

function Frame({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ font: "800 13px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{title}</div>
      <div style={{ width: 500, height: 420, background: "#ffffff", borderRadius: 16, overflow: "hidden", boxShadow: "0 8px 24px rgba(0,0,0,.15)" }}>
        {children}
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", gap: 22, alignItems: "flex-start", padding: 32, fontFamily: "ui-rounded,system-ui", background: "#e6e8ef", minHeight: "100vh", flexWrap: "wrap" }}>
    <Frame title="G1 · pv-fill-floor (10 ones → 1 ten)">
      <FillFloor onDone={() => console.log("floor done")} />
    </Frame>
    <Frame title="G2 · pv-fill-tower (10 tens → 1 hundred)">
      <FillTower onDone={() => console.log("tower done")} />
    </Frame>
  </div>,
);
