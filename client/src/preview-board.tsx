/** Board-FIT preview: reconstructs the real ExplainerSlide layout inside a card
 *  at the true ~420px design height (overflow-hidden, px-6 py-5, gap-3), with
 *  the REAL figure components at the widths NumberLineFigure/model-slide use —
 *  so we can see whether the figures fit the LabConcepts board without clipping
 *  or over-shrinking. The dashed box = the 420px design-height limit. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { NumberLineFill, FractionBar, EqualPartsPizza } from "@/lib/fractions/FractionDiagrams";

// faithful reconstruction of ExplainerSlide's container + header + text
function Board({ w, title, text, children }: { w: number; title: string; text: string; children: React.ReactNode }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: "#64748b", fontWeight: 700, marginBottom: 6 }}>board {w}×420 (design units)</div>
      <div style={{ position: "relative", width: w, height: 420, borderRadius: 16, background: "#fbfbfa", border: "2px dashed #c3b8a0", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", textAlign: "center", gap: 12, padding: "20px 24px", overflow: "hidden" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <span style={{ fontSize: 22 }}>📖</span>
            <span style={{ fontWeight: 800, fontSize: 20, lineHeight: 1.12, color: "#b45309" }}>{title}</span>
          </div>
          <p style={{ fontWeight: 600, fontSize: 15.5, lineHeight: 1.5, color: "#334155", maxWidth: 560, margin: 0 }}>{text}</p>
          {children}
        </div>
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 26, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#22463a", margin: "0 0 4px" }}>Board fit — figures at real size inside the 420px card</h1>
      <div style={{ fontSize: 13, color: "#64748b", marginBottom: 20 }}>Dashed edge = the design-height limit. If content stays inside, it never clips or over-shrinks on the real board.</div>

      <div style={{ display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-start" }}>
        {/* numberLine-only, stacked (equivalence) — the tallest common case */}
        <Board w={560} title="Same length, cut differently" text="Cut a 1/2 plank into more pieces. It becomes 2/4, then 4/8, but the length never changes. Same length means equal. We call these equivalent.">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", width: "100%" }}>
            <NumberLineFill n={2} m={1} label="1/2" width={280} />
            <NumberLineFill n={8} m={4} label="4/8" width={280} />
          </div>
        </Board>

        {/* model + numberLine side by side */}
        <Board w={560} title="Equal parts make a fraction" text="Cut the plank into 4 equal parts. Each part is 1/4. The bottom number is the denominator. It counts the equal parts.">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, flexWrap: "wrap", width: "100%" }}>
            <EqualPartsPizza n={4} shaded={1} size={104} labelParts />
            <div style={{ flex: "0 1 250px", maxWidth: 250 }}><NumberLineFill n={4} m={1} label="1/4" width={250} /></div>
          </div>
        </Board>

        {/* model slide: pizza + big number + clean bar */}
        <Board w={560} title="The numerator: how many parts you took" text="3/4 means three of the four equal parts. The top number counts the parts you have.">
          <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20 }}>
            <EqualPartsPizza n={4} shaded={3} size={108} labelParts />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <span style={{ fontSize: 32, fontWeight: 900, color: "#b45309", lineHeight: 1 }}>3/4</span>
              <FractionBar n={4} m={3} showLabel={false} width={210} />
            </div>
          </div>
        </Board>

        {/* single number line */}
        <Board w={560} title="A fraction is a count of parts" text="3/8 means three 1/8 planks in a row. The top number is the numerator. It counts how many parts you have.">
          <div style={{ display: "flex", justifyContent: "center", width: "100%" }}>
            <NumberLineFill n={8} m={3} label="3/8" width={300} />
          </div>
        </Board>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
