import "./index.css";
import { createRoot } from "react-dom/client";
import { QuestionPanel } from "@/components/concepts/ConceptBeats";

const beat3: any = {
  type: "question",
  caption: "Quick guess: is **2/4** the same length as **1/2**?",
  figure: { kind: "numberLine", ticks: 4, marks: [{ n: 2, m: 1, label: "1/2", tone: "a" }, { n: 4, m: 2, label: "2/4", tone: "b" }] },
  options: [
    { label: "Yes, same spot", correct: true, feedback: "Great eye!" },
    { label: "No, 2/4 is bigger", correct: false, feedback: "Look again." },
    { label: "No, 1/2 is bigger", correct: false, feedback: "Same spot." },
  ],
};

function Card({ h, w, title }: { h: number; w: number; title: string }) {
  return (
    <div>
      <div style={{ color: "#cbd5e1", fontSize: 12, fontWeight: 700, marginBottom: 6 }}>{title} — card {w}×{h}</div>
      <div style={{ position: "relative", width: w, height: h, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden" }}>
        <QuestionPanel beat={beat3} beatIndex={2} saved={null} onAnswer={() => {}} onResolved={() => {}} />
      </div>
    </div>
  );
}

function App() {
  return (
    <div style={{ padding: 24, fontFamily: "Inter, system-ui, sans-serif", background: "#1f232b", minHeight: "100vh", display: "flex", gap: 28, flexWrap: "wrap", alignItems: "flex-start" }}>
      <Card w={560} h={420} title="design height (420)" />
      <Card w={520} h={360} title="short board (360)" />
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
