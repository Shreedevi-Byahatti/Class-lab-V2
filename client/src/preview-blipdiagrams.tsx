/** Every Module 7 diagram on one page, so they can be LOOKED at — the only
 *  way to know a picture teaches what it claims. Open /preview-blipdiagrams.html */
import { createRoot } from "react-dom/client";
import { BLIP_DIAGRAMS as BLIP_ONLY } from "./components/concepts/BlipDiagrams";
import { HATCH_DIAGRAMS } from "./components/concepts/HatchDiagrams";

// The My Hatch slice's pictures (L1-L3 rebuild) are Module 7 diagrams too.
const BLIP_DIAGRAMS = { ...BLIP_ONLY, ...HATCH_DIAGRAMS };
import "./index.css";

function All() {
  const keys = Object.keys(BLIP_DIAGRAMS);
  return (
    <div style={{ padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, margin: "0 0 4px" }}>Module 7 diagrams — {keys.length}</h1>
      <p style={{ fontSize: 13, color: "#6b6786", margin: "0 0 20px" }}>Each is what a Grade 3-5 child sees above the explainer text.</p>
      <div id="grid" style={{ display: "grid", gap: 20 }}>
        {keys.map((k) => {
          const Cmp = BLIP_DIAGRAMS[k];
          return (
            <div key={k} data-diagram={k} style={{ background: "#fff", border: "1px solid #e3ddf2", borderRadius: 14, padding: 14 }}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: "#8839ef", marginBottom: 8 }}>{k}</div>
              <Cmp />
            </div>
          );
        })}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<All />);
