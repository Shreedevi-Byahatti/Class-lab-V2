/** Standalone LOCAL preview of the m8-* concept figures (module 7).
 *  No auth/DB — open /preview-agentdiagrams.html. Dev scaffolding only.
 *
 *  Exists because the first cut of these ten lessons shipped with no figures
 *  at all, and SVG written blind is SVG that overlaps, clips or lies. Every
 *  figure in PRODUCT_DIAGRAMS renders here, at the width the concepts panel
 *  gives it, so it can be LOOKED at before a child sees it. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { PRODUCT_DIAGRAMS } from "@/components/concepts/ProductDiagrams";

const KEYS = Object.keys(PRODUCT_DIAGRAMS);

function App() {
  return (
    <div style={{ padding: 22, fontFamily: "Inter, system-ui, sans-serif", background: "#eef1f8" }}>
      <h1 style={{ fontSize: 18, color: "#2b3350" }}>
        AI Inside Your Product — m8-* concept figures ({KEYS.length})
      </h1>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(2, 560px)", gap: 20 }}>
        {KEYS.map((k) => {
          const Cmp = PRODUCT_DIAGRAMS[k];
          return (
            <div key={k} data-figure={k} style={{ background: "#fff", borderRadius: 16, padding: 16, boxShadow: "0 6px 18px rgba(43,51,80,.14)" }}>
              <div style={{ fontSize: 12, fontWeight: 800, color: "#475069", marginBottom: 8 }}>{k}</div>
              {Cmp ? <Cmp /> : <div style={{ color: "red" }}>MISSING</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
