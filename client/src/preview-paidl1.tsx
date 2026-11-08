/**
 * LOCAL preview of the paid-lesson slide grammar (Doodle L1 contract rev 13)
 * in the REAL slide player, at the Learn panel's size with a stand-in right
 * rail. No auth, no DB, no API: the live diagrams run the prepared model in
 * the page.
 *
 *   cd client && npx vite --port 5188 --strictPort
 *   open http://127.0.0.1:5188/preview-paidl1.html            → Learn: stack + held reveal
 *   open http://127.0.0.1:5188/preview-paidl1.html?mode=quiz  → checkpoint intro + purple quiz
 *
 * Fixture beats only: the lesson's own content is authored elsewhere.
 */
import "./fonts-self-hosted.css";
import "./index.css";
import { createRoot } from "react-dom/client";
import { ConceptBeatsPlayer } from "@/components/concepts/ConceptBeats";
import type { LessonTheoryBeat } from "@/components/workspace/LessonSidebar";

const LEARN: LessonTheoryBeat[] = [
  { type: "story", explainer: { layout: "stack", image: "/tiny/doodle/beats/l1-the-invitation.jpg", text: "A guest has brought a drawing to Concy's booth." } },
  { type: "concept", explainer: { layout: "stack", term: "Concy's prepared cards", diagram: "doodle-l1-cards", text: "People gave each card its name." } },
  { type: "concept", explainer: { layout: "stack", term: "Which card is most alike?", diagram: "doodle-l1-match:doodle-l1-tray/l1tray-triangle-1", text: "Point to the card you think Concy will match.", reveal: { label: "Show the card", text: "This is the card Concy found most alike." } } },
] as unknown as LessonTheoryBeat[];

const QUIZ: LessonTheoryBeat[] = [
  { type: "story", assessmentIntro: true, explainer: { term: "Quiz check", text: "One quick question about what we learned." } },
  { type: "question", caption: "Who gave Concy's cards their names?", options: [{ label: "People", correct: true, feedback: "Yes. People named the cards." }, { label: "Magic", feedback: "Look again: people named them." }, { label: "The drawing", feedback: "Look again: people named them." }] },
] as unknown as LessonTheoryBeat[];

const quiz = new URLSearchParams(location.search).get("mode") === "quiz";

createRoot(document.getElementById("root")!).render(
  <div style={{ display: "flex", height: "100vh", background: "var(--ctp-base)" }}>
    {/* the Learn panel; data-assessment exactly as LabConceptsPanel sets it */}
    <div className="flex-1 min-w-0 flex flex-col" data-assessment={quiz ? "" : undefined}>
      <div className="h-12 shrink-0 flex items-center px-5" style={{ background: "var(--lc-bars)", borderBottom: "1px solid var(--lc-hairline)" }}>
        <h2 className="hero-text text-[20px]">{quiz ? "Concy's quick quiz" : "Follow one guess"}</h2>
      </div>
      <ConceptBeatsPlayer beats={quiz ? QUIZ : LEARN} projectId="preview-paid-l1" taskId={quiz ? "quiz" : "learn"} fill className="flex-1 min-h-0" onFinish={() => {}} finishLabel="Done →" />
    </div>
    {/* stand-in for the open right rail (SproutSidebar) so widths are honest */}
    <div style={{ width: 360, flex: "none", background: "#f4f1fb", borderLeft: "1px solid #e4def2" }} />
  </div>,
);
