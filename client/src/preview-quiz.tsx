/**
 * Local showcase of the "play" quiz look (lesson quizLook, 2026-11-12): every layout (row, list, grid,
 * pictures) and every question format (two answers, a figure, a question picture, Check mode, an unmarked
 * prediction), each played by the REAL quiz player (ConceptBeatsPlayer) inside the play look. Real beats
 * come from preview-quiz-cases.json (copied from lesson JSON); the rest are made up to show a format no
 * lesson uses yet. No auth, no DB.
 *
 *   /preview-quiz.html                 every case, the play look
 *   /preview-quiz.html?look=classic    the same cases in the classic rows (what other lessons show)
 *   /preview-quiz.html?case=grid       one case
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import { QuizLookContext, playLayoutFor } from "@/components/concepts/quizLook";
import real from "./preview-quiz-cases.json";

type Case = { id: string; from: string; beat: Record<string, unknown> };
const opt = (label: string, correct = false, feedback = correct ? "Yes!" : "Look again.") => ({ label, correct, feedback });
const made: Case[] = [
  { id: "pictures", from: "made up: answers with pictures", beat: { type: "question", caption: "Which picture shows children testing their picture AI?", options: [
    { ...opt("Testing it", true), image: "/tiny/doodle/l1-3.webp" }, { ...opt("Drawing"), image: "/tiny/doodle/l1-1.webp" }, { ...opt("Waving hello"), image: "/tiny/doodle/l1-2.webp" }] } },
  { id: "question-picture", from: "made up: a picture with the question", beat: { type: "question", caption: "What are they doing?", image: "/tiny/doodle/l1-4.webp", options: [opt("Making examples", true), opt("Eating lunch"), opt("Going home")] } },
  { id: "check-mode", from: "made up: submit \"confirm\" (tap selects, Check submits)", beat: { type: "question", submit: "confirm", caption: "Which one teaches it the right name?", options: [opt("A circle named “Circle”", true), opt("A circle with no name"), opt("A circle named “Triangle”")] } },
  { id: "prediction", from: "made up: commit (an unmarked prediction)", beat: { type: "question", commit: true, caption: "Before we run it: what will it say?", options: [opt("Circle"), opt("Triangle"), opt("Not sure")] } },
];
const cases: Case[] = [...(real as Case[]), ...made];
const params = new URLSearchParams(location.search);
const look = params.get("look") === "classic" ? "classic" : "play";
const only = params.get("case");
// the lesson panel's size: ?w=780&h=520 is the 1194x834 laptop, the default the 1920x907 screen
const W = Number(params.get("w") ?? 1100), H = Number(params.get("h") ?? 600);

function App() {
  const shown = only ? cases.filter((c) => c.id === only) : cases;
  return (
    <div style={{ padding: 24, display: "flex", flexDirection: "column", gap: 28, alignItems: "center" }}>
      {shown.map((c) => {
        const layout = playLayoutFor((c.beat.options as { label: string; image?: string }[]) ?? [], c.beat.layout as never);
        return (
          <section key={c.id} data-case={c.id} style={{ width: W, display: "flex", flexDirection: "column", gap: 8 }}>
            <header style={{ font: "700 16px system-ui", color: "#334155" }}>
              {c.id} <span style={{ fontWeight: 500, color: "#64748b" }}>· layout {look === "play" ? layout : "classic"} · {c.from}</span>
            </header>
            <div data-box="" style={{ position: "relative", height: H, background: "var(--lc-stage)", border: "1px solid #e2e8f0", borderRadius: 16, overflow: "hidden" }}>
              <QuizLookContext.Provider value={look}>
                <ConceptBeatsPlayer beats={[c.beat as never]} projectId={`preview-quiz-${c.id}`} taskId={`case-${c.id}`} fill className="h-full w-full" />
              </QuizLookContext.Provider>
            </div>
          </section>
        );
      })}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
