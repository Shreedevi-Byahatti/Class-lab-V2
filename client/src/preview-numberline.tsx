/** Local preview: the number line rebuilt in the Duolingo state-catalogue
 *  geometry, ClassLab warm palette. Mirrors the doc's Section C plus our real
 *  stacked lesson figures. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { NumberLineFill, FractionBar, CompareRow, EqualPartsPizza } from "@/lib/fractions/FractionDiagrams";

function Row({ label, note, children }: { label: string; note?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: "grid", gridTemplateColumns: "320px 1fr", gap: 28, alignItems: "center", padding: "14px 0", borderBottom: "1px solid #ece7dd" }}>
      <div style={{ width: 300 }}>{children}</div>
      <div style={{ fontSize: 15 }}><strong>{label}</strong>{note ? <span style={{ color: "#6b7280" }}> — {note}</span> : null}</div>
    </div>
  );
}
function ExplainerCard({ term, text, children }: { term: string; text: string; children: React.ReactNode }) {
  return (
    <div style={{
      width: 620, maxWidth: "100%", background: "#fbfcfe", borderRadius: 18, border: "1px solid #e6e9f0",
      padding: "26px 28px", display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center", gap: 14,
      backgroundImage: "linear-gradient(#eef1f7 1px, transparent 1px), linear-gradient(90deg, #eef1f7 1px, transparent 1px)", backgroundSize: "34px 34px",
    }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <span style={{ fontSize: 22 }}>📖</span>
        <span style={{ fontWeight: 800, fontSize: 20, color: "#b45309" }}>{term}</span>
      </div>
      <p style={{ fontWeight: 600, fontSize: 15.5, lineHeight: 1.5, color: "#334155", maxWidth: 560, margin: 0 }}>{text}</p>
      {children}
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 30, fontFamily: "Inter, system-ui, sans-serif", maxWidth: 1000 }}>
      <h1 style={{ fontSize: 18, color: "#22463a", margin: "0 0 6px" }}>Number line — Duolingo state geometry, ClassLab palette</h1>
      <div style={{ fontSize: 13, color: "#6b7280", marginBottom: 18 }}>Section C states + our real lesson figures</div>

      <div style={{ borderTop: "2px solid #201e1d" }}>
        <Row label="C1 · Empty" note="only 0 and 1 numbered, interior ticks unlabelled"><NumberLineFill n={5} m={0} state="empty" /></Row>
        <Row label="C4 · Set" note="tomato fill over track, marker below, value above"><NumberLineFill n={5} m={3} state="set" /></Row>
        <Row label="C5 · Correct" note="whole figure recolours green, then locks"><NumberLineFill n={5} m={3} state="correct" /></Row>
        <Row label="C6 · Incorrect" note="learner's value held in red; banner grades it"><NumberLineFill n={5} m={2} state="incorrect" /></Row>
      </div>

      <h2 style={{ fontSize: 15, letterSpacing: "0.12em", textTransform: "uppercase", margin: "34px 0 10px", color: "#201e1d" }}>Real lesson figures</h2>
      <div style={{ display: "flex", gap: 30, flexWrap: "wrap", alignItems: "flex-start" }}>
        <ExplainerCard term="Same length, cut differently" text="Cut a 1/2 plank into more pieces. It becomes 2/4, then 4/8, but the length never changes. Same length means equal. We call these equivalent.">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", width: 300 }}>
            <NumberLineFill n={2} m={1} label="1/2" width={300} />
            <NumberLineFill n={8} m={4} label="4/8" width={300} />
          </div>
        </ExplainerCard>
        <ExplainerCard term="Which is longer?" text="A bigger bottom number means smaller pieces. 1/4 is longer than 1/8.">
          <div style={{ display: "flex", flexDirection: "column", gap: 8, alignItems: "center", width: 300 }}>
            <NumberLineFill n={3} m={2} label="2/3" width={300} />
            <NumberLineFill n={5} m={2} label="2/5" width={300} />
          </div>
        </ExplainerCard>
      </div>

      <h2 style={{ fontSize: 15, letterSpacing: "0.12em", textTransform: "uppercase", margin: "40px 0 10px", color: "#201e1d" }}>Bar — Section B states</h2>
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", alignItems: "flex-start" }}>
        {([["B1 · Empty", 4, 0, "empty"], ["B3 · Set", 4, 2, "set"], ["B4 · Correct", 4, 3, "correct"], ["B5 · Incorrect", 4, 1, "incorrect"]] as const).map(([lab, n, m, st]) => (
          <div key={lab} style={{ width: 200 }}>
            <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 6 }}>{lab}</div>
            <FractionBar n={n} m={m} state={st} width={200} />
          </div>
        ))}
      </div>

      <h2 style={{ fontSize: 15, letterSpacing: "0.12em", textTransform: "uppercase", margin: "40px 0 10px", color: "#201e1d" }}>Compare (bars) + pizza-beside-bar (model slide)</h2>
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap", alignItems: "center" }}>
        <div style={{ width: 300 }}>
          <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 6 }}>CompareRow — 2/3 vs 2/5</div>
          <CompareRow a={{ n: 3, m: 2 }} b={{ n: 5, m: 2 }} width={300} />
        </div>
        <div>
          <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 6 }}>model slide: pizza (themed) + clean bar</div>
          <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
            <EqualPartsPizza n={4} shaded={3} size={108} labelParts />
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", gap: 6 }}>
              <span style={{ fontSize: 32, fontWeight: 900, color: "#b45309", lineHeight: 1 }}>3/4</span>
              <FractionBar n={4} m={3} showLabel={false} width={210} />
            </div>
          </div>
        </div>
      </div>

      <h2 style={{ fontSize: 15, letterSpacing: "0.12em", textTransform: "uppercase", margin: "40px 0 10px", color: "#201e1d" }}>Singles</h2>
      <div style={{ display: "flex", gap: 40, flexWrap: "wrap" }}>
        {[["3/8", 8, 3], ["5/8", 8, 5], ["7/10", 10, 7], ["9/10", 10, 9]].map(([lab, n, m]) => (
          <div key={lab as string} style={{ width: 300 }}>
            <div style={{ fontSize: 12, color: "#6b7280", fontWeight: 700, marginBottom: 2 }}>{lab as string}</div>
            <NumberLineFill n={n as number} m={m as number} label={lab as string} width={300} />
          </div>
        ))}
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
