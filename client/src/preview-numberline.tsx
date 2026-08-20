/** Local preview of the Duolingo-style NumberLineFill in our palette. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { NumberLineFill } from "@/lib/fractions/FractionDiagrams";

function Phone({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ width: 300, background: "#fff", borderRadius: 26, padding: "18px 16px", boxShadow: "0 10px 30px rgba(30,50,80,.18)", border: "3px solid #2b2b2b" }}>
      <div style={{ height: 5, width: 60, background: "#2b2b2b", borderRadius: 3, margin: "2px auto 14px" }} />
      <div style={{ fontSize: 15, fontWeight: 800, color: "#2a2a33", marginBottom: 14 }}>{title}</div>
      {children}
    </div>
  );
}
function Card({ children }: { children: React.ReactNode }) {
  return <div style={{ border: "1.5px solid #e6dcc6", borderRadius: 12, padding: "12px 12px 8px", marginBottom: 10, background: "#fffdf8" }}>{children}</div>;
}
function Chip({ children }: { children: React.ReactNode }) {
  return <div style={{ border: "1.5px solid #e6dcc6", borderRadius: 12, padding: "10px 14px", fontWeight: 900, fontSize: 20, color: "#5a2d0c", background: "#fffdf8", textAlign: "center" }}>{children}</div>;
}
// mirrors the NumberLineFigure stacked layout in ConceptBeats.tsx
function Stack({ marks }: { marks: { n: number; m: number; label: string }[] }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 10, width: 268, maxWidth: "100%" }}>
      {marks.map((mk, i) => (
        <div key={i} style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}><NumberLineFill n={mk.n} m={mk.m} width={268} /></div>
          <span style={{ minWidth: 42, fontWeight: 900, fontSize: 15, color: "#b45309" }}>{mk.label}</span>
        </div>
      ))}
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 26, fontFamily: "Inter, system-ui, sans-serif" }}>
      <h1 style={{ fontSize: 18, color: "#22463a" }}>NumberLineFill — Duolingo-style, our fraction palette</h1>
      <div style={{ display: "flex", gap: 26, flexWrap: "wrap", alignItems: "flex-start" }}>

        <Phone title="Fill in the amount">
          <div style={{ marginBottom: 8, color: "#6b7280", fontSize: 13, fontWeight: 700 }}>empty prompt (8ths)</div>
          <NumberLineFill n={8} m={0} width={268} />
          <div style={{ height: 14 }} />
          <div style={{ marginBottom: 8, color: "#6b7280", fontSize: 13, fontWeight: 700 }}>Show 4/6 of the pizza</div>
          <NumberLineFill n={6} m={4} width={268} showLabel />
        </Phone>

        <Phone title="Follow the pattern">
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}><NumberLineFill n={5} m={2} width={190} /></div>
              <div style={{ fontWeight: 900, fontSize: 20, color: "#5a2d0c" }}>2/5</div>
            </div>
          </Card>
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}><NumberLineFill n={5} m={3} width={190} /></div>
              <div style={{ fontWeight: 900, fontSize: 20, color: "#5a2d0c" }}>3/5</div>
            </div>
          </Card>
          <Card>
            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
              <div style={{ flex: 1 }}><NumberLineFill n={5} m={4} width={190} /></div>
              <div style={{ fontWeight: 900, fontSize: 20, color: "#2563eb" }}>???</div>
            </div>
          </Card>
          <div style={{ display: "flex", gap: 10, marginTop: 6 }}>
            <div style={{ flex: 1 }}><Chip>4/5</Chip></div>
            <div style={{ flex: 1 }}><Chip>1/5</Chip></div>
          </div>
        </Phone>

        <Phone title="Stacked — real lesson figures">
          <div style={{ marginBottom: 6, color: "#6b7280", fontSize: 12, fontWeight: 700 }}>equivalence: 1/2 = 4/8 (equal length)</div>
          <Stack marks={[{ n: 2, m: 1, label: "1/2" }, { n: 8, m: 4, label: "4/8" }]} />
          <div style={{ height: 12 }} />
          <div style={{ marginBottom: 6, color: "#6b7280", fontSize: 12, fontWeight: 700 }}>compare: 2/3 vs 2/5 (which is longer)</div>
          <Stack marks={[{ n: 3, m: 2, label: "2/3" }, { n: 5, m: 2, label: "2/5" }]} />
          <div style={{ height: 12 }} />
          <div style={{ marginBottom: 6, color: "#6b7280", fontSize: 12, fontWeight: 700 }}>pizza: 1/4 vs 1/8 (bigger denom ≠ bigger)</div>
          <Stack marks={[{ n: 4, m: 1, label: "1/4" }, { n: 8, m: 1, label: "1/8" }]} />
        </Phone>

      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
