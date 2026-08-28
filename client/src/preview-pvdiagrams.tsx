/** Standalone LOCAL preview of the pv-* concept diagrams used by Maya's Tower Crew.
 *  No auth/DB — open /preview-pvdiagrams.html. Dev scaffolding only. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { LESSON_DIAGRAMS } from "@/components/concepts/LessonDiagrams";

const KEYS = [
  "pv-places",
  "pv-make-a-ten", "pv-make-a-hundred",
  "pv-num-14", "pv-num-32", "pv-num-234", "pv-num-253", "pv-num-340", "pv-num-406",
  "pv-compare-340-380", "pv-recap-hundreds",
];

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#eef3ef" }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>Maya's Tower Crew — pv-* concept diagrams (new illustration style)</h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 560px)", gap: 20 }}>
        {KEYS.map((k) => {
          const Cmp = LESSON_DIAGRAMS[k];
          return (
            <div key={k} style={{ background: "#fff", borderRadius: 16, padding: 16, boxShadow: "0 6px 18px rgba(40,80,60,.14)" }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#3a5a4a", marginBottom: 8 }}>{k}{["pv-num-32","pv-num-253","pv-num-340"].includes(k) ? "  ← NEW" : ""}</div>
              {Cmp ? <Cmp /> : <div style={{ color: "red" }}>MISSING</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
