/** Local preview: recreate the actual ExplainerSlide card (the one the user
 *  flagged as bloated) with the SLIM number line + trimmed copy, so we judge it
 *  in context. Plus a few standalone singles/stacks. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { NumberLineFill, EqualPartsPizza } from "@/lib/fractions/FractionDiagrams";

// mirrors NumberLineFigure (ConceptBeats) — compact, small labels
function NumberLineFigure({ marks, width = 280 }: { marks: { n: number; m: number; label?: string }[]; width?: number }) {
  if (marks.length <= 1) {
    const mk = marks[0];
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 10, width, maxWidth: "100%" }}>
        <div style={{ flex: 1, minWidth: 0 }}><NumberLineFill n={mk.n} m={mk.m} width={width} /></div>
        {mk.label ? <span style={{ minWidth: 28, fontWeight: 900, fontSize: 13, color: "#b45309" }}>{mk.label}</span> : null}
      </div>
    );
  }
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, width, maxWidth: "100%" }}>
      {marks.map((mk, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}><NumberLineFill n={mk.n} m={mk.m} width={width} /></div>
          <span style={{ minWidth: 28, fontWeight: 900, fontSize: 13, color: "#b45309" }}>{mk.label ?? `${mk.m}/${mk.n}`}</span>
        </div>
      ))}
    </div>
  );
}

// faithful recreation of ExplainerSlide's card
function ExplainerCard({ term, text, children }: { term: string; text: string; children: React.ReactNode }) {
  return (
    <div style={{
      width: 640, maxWidth: "100%", background: "#fbfcfe", borderRadius: 18, border: "1px solid #e6e9f0",
      padding: "26px 28px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 12,
      backgroundImage: "linear-gradient(#eef1f7 1px, transparent 1px), linear-gradient(90deg, #eef1f7 1px, transparent 1px)",
      backgroundSize: "34px 34px",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 22 }}>📖</span>
        <span style={{ fontWeight: 800, fontSize: 20, color: "#7c3aed" }}>{term}</span>
      </div>
      <p style={{ fontWeight: 600, fontSize: 15.5, lineHeight: 1.5, color: "#334155", maxWidth: 560, margin: 0 }}>{text}</p>
      <div style={{ marginTop: 4 }}>{children}</div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 26, fontFamily: "Inter, system-ui, sans-serif", display: "flex", flexDirection: "column", gap: 24, alignItems: "flex-start" }}>
      <h1 style={{ fontSize: 18, color: "#22463a", margin: 0 }}>The flagged card, fixed (slim line + trimmed copy)</h1>

      <ExplainerCard
        term="Same length, cut differently"
        text="Cut a 1/2 plank into more pieces. It becomes 2/4, then 4/8, but the length never changes. Same length means equal. We call these equivalent."
      >
        <NumberLineFigure marks={[{ n: 2, m: 1, label: "1/2" }, { n: 8, m: 4, label: "4/8" }]} />
      </ExplainerCard>

      <ExplainerCard term="Which is longer?" text="A bigger bottom number means smaller pieces. 1/4 is longer than 1/8.">
        <NumberLineFigure marks={[{ n: 4, m: 1, label: "1/4" }, { n: 8, m: 1, label: "1/8" }]} />
      </ExplainerCard>

      <ExplainerCard term="Equal parts = a fraction" text="Cut a pizza into 2 equal parts. One part is 1/2 — the same as halfway along the line.">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 20, flexWrap: "wrap" }}>
          <EqualPartsPizza n={2} shaded={1} size={104} labelParts />
          <NumberLineFigure marks={[{ n: 2, m: 1, label: "1/2" }]} width={250} />
        </div>
      </ExplainerCard>

      <div style={{ display: "flex", gap: 24, flexWrap: "wrap" }}>
        <div style={{ background: "#fff", borderRadius: 14, padding: 18, width: 320, boxShadow: "0 6px 18px rgba(30,50,80,.1)" }}>
          <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 8 }}>single — 3/8</div>
          <NumberLineFigure marks={[{ n: 8, m: 3, label: "3/8" }]} />
        </div>
        <div style={{ background: "#fff", borderRadius: 14, padding: 18, width: 320, boxShadow: "0 6px 18px rgba(30,50,80,.1)" }}>
          <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 8 }}>compare — 2/3 vs 2/5</div>
          <NumberLineFigure marks={[{ n: 3, m: 2, label: "2/3" }, { n: 5, m: 2, label: "2/5" }]} />
        </div>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
