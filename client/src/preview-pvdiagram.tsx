/** Standalone LOCAL preview of the new place-value concept diagrams, rendered
 *  in the real ExplainerSlide card (the platform concept-slide house style).
 *  Open /preview-pvdiagram.html. No auth/DB. */
import "./index.css";
import { createRoot } from "react-dom/client";
import { ExplainerSlide } from "@/components/concepts/ConceptBeats";

const SLIDES = [
  { grade: "G1", term: "Make a **ten**", text: "10 ones group into 1 ten.", diagram: "pv-make-a-ten" },
  { grade: "G1", term: "**14** is 1 ten and 4 ones", text: "The 1 is worth ten because of where it sits.", diagram: "pv-num-14" },
  { grade: "G1", term: "**23** is 2 tens and 3 ones", text: "First digit is tens, last digit is ones.", diagram: "pv-num-23" },
  { grade: "G2", term: "Make a **hundred**", text: "10 tens group into 1 hundred.", diagram: "pv-make-a-hundred" },
  { grade: "G2", term: "**234** is 2 hundreds, 3 tens, 4 ones", text: "200 + 30 + 4 = 234.", diagram: "pv-num-234" },
  { grade: "G2", term: "**406** — mind the zero", text: "Zero holds the tens place, so 406 is not 46.", diagram: "pv-num-406" },
  { grade: "G2", term: "Who has **more**?", text: "Compare the biggest place first.", diagram: "pv-compare-340-380" },
  { grade: "G1", term: "Look what you can do now! 🏆", text: "10 ones make 1 ten. A ten is 10 times a one!", diagram: "pv-recap-tens" },
  { grade: "G2", term: "Look what you can do now! 🏆", text: "Each place is 10 times the last. 1 → 10 → 100!", diagram: "pv-recap-hundreds" },
];

function Card({ s }: { s: (typeof SLIDES)[number] }) {
  return (
    <div>
      <div style={{ font: "800 12px ui-rounded,system-ui", color: "#5b4a3a", marginBottom: 6 }}>{s.grade} · {s.diagram}</div>
      <div style={{ position: "relative", width: 640, height: 400, background: "#fff", borderRadius: 20, boxShadow: "0 8px 28px rgba(0,0,0,.16)", overflow: "hidden" }}>
        <ExplainerSlide term={s.term} text={s.text} diagram={s.diagram} />
      </div>
    </div>
  );
}

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", flexWrap: "wrap", gap: 24, alignItems: "flex-start", justifyContent: "center", padding: 32, background: "#e6e8ef", minHeight: "100vh" }}>
    {SLIDES.map((s) => <Card key={s.diagram} s={s} />)}
  </div>,
);
