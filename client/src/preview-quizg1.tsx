/**
 * Standalone LOCAL preview of the Grade 1 quiz route (schema `submit:
 * "confirm"`, `readAloud`, picture options) inside the real card frame the
 * beats player uses. No auth, no DB, nothing saved beyond this browser.
 *   open /preview-quizg1.html
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { useState } from "react";
import { createRoot } from "react-dom/client";
import { QuestionPanel } from "@/components/concepts/ConceptBeats";
import type { LessonTheoryBeat } from "@/components/workspace/LessonSidebar";

const beats = [
  {
    caption: "Who gave the cards their names?",
    submit: "confirm",
    readAloud: true,
    options: [
      { label: "People", correct: true, feedback: "Yes. People drew the cards and named them." },
      { label: "The guest", feedback: "The guest brought a new drawing. Who named the cards before she came?", misconception: "the test picture taught the learner" },
      { label: "The learner", feedback: "The learner only compares. Who wrote the names?", misconception: "the machine names itself" },
    ],
  },
  {
    caption: "Which one is a new drawing to try?",
    submit: "confirm",
    readAloud: true,
    options: [
      { label: "A teaching card", image: "/tiny/doodle/diagrams/l1n-rule-vs-examples.svg", misconception: "a teaching card is a new test" },
      { label: "The guest's drawing", correct: true, image: "/tiny/doodle/beats/l1-guest-arrives.webp" },
      { label: "A name card alone", misconception: "a name is a picture" },
    ],
  },
];

function Card({ beat, i }: { beat: unknown; i: number }) {
  const [log, setLog] = useState<string[]>([]);
  return (
    <div style={{ marginBottom: 28 }}>
      <div data-testid={`frame-${i}`} style={{ position: "relative", minHeight: 260, maxHeight: 420, height: 420, overflow: "hidden", borderRadius: 18, background: "var(--lc-bg, #f8f6ff)", border: "1px solid #e3daed" }}>
        <QuestionPanel beat={beat as LessonTheoryBeat} beatIndex={i} saved={null} projectId="preview-quizg1"
          onAnswer={(_b, o, c, a, r) => setLog((l) => [...l, `submitted option ${o} · ${c ? "right" : "wrong"} · try ${a}${r ? " · revealed" : ""}`])}
          onResolved={() => {}} />
      </div>
      <pre data-testid={`log-${i}`} style={{ fontSize: 12, color: "#4b3d64" }}>{log.join("\n") || "nothing submitted yet"}</pre>
    </div>
  );
}

function App() {
  return (
    <div style={{ maxWidth: 920, margin: "16px auto", padding: "0 16px", background: "#fff", color: "#2a2340" }}>
      <h1 style={{ fontSize: 18 }}>Grade 1 quiz route · local preview (not saved)</h1>
      {beats.map((b, i) => <Card key={i} beat={b} i={i} />)}
    </div>
  );
}

createRoot(document.getElementById("root")!).render(<App />);
