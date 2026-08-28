import "./index.css";
import { useEffect } from "react";
import { createRoot } from "react-dom/client";
import { QuestionPanel } from "@/components/concepts/ConceptBeats";
const beat3: any = {
  type: "question",
  caption: "Quick guess: is a **2/4** plank the same length as **1/2**?",
  figure: { kind: "numberLine", ticks: 4, marks: [{ n: 2, m: 1, label: "1/2", tone: "a" }, { n: 4, m: 2, label: "2/4", tone: "b" }] },
  options: [
    { label: "Yes, same length", correct: true, feedback: "Great guess! 1/2 and 2/4 land on the same spot, so they are the same length. You will prove it on the planks soon." },
    { label: "No, 2/4 is longer", correct: false, feedback: "Look again. 2/4 lands right on 1/2." },
    { label: "No, 1/2 is longer", correct: false, feedback: "They land on the same spot." },
  ],
};
function App() {
  useEffect(() => {
    const t = setTimeout(() => {
      const b = [...document.querySelectorAll("button")].find((x) => /Yes, same length/.test(x.textContent || ""));
      (b as HTMLElement | undefined)?.click();
    }, 700);
    return () => clearTimeout(t);
  }, []);
  return <div style={{ padding: 24, background: "#1f232b", minHeight: "100vh", display: "grid", placeItems: "center" }}>
    <div style={{ position: "relative", width: 560, height: 420, background: "#F8FAFC", border: "1px solid #E2E8F0", borderRadius: 16, overflow: "hidden" }}>
      <QuestionPanel beat={beat3} beatIndex={2} saved={null} onAnswer={() => {}} onResolved={() => {}} />
    </div>
  </div>;
}
createRoot(document.getElementById("root")!).render(<App />);
